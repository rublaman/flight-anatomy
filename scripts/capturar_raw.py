"""Desde la raíz: uv run --locked --no-python-downloads python -m scripts.capturar_raw

Reproduce la preparación local de los lotes publicados, sin descargar, cargar
DuckLake ni escribir en data/. Solo se exportan los ejemplos de Arquitectura.
"""

import csv
import json
from pathlib import Path
from zipfile import ZipFile

import duckdb

from flight_anatomy import adsb
from flight_anatomy.fuentes import Entrada, Fuente, extraer_bts, huella
from flight_anatomy.modelo import preparar
from flight_anatomy.rutas import Ventana

RAIZ = Path(__file__).resolve().parents[1]
WEB = RAIZ / "web"


def original(registro):
    fuente = Fuente(**{k: registro[k] for k in Fuente.__annotations__})
    ruta = RAIZ / "data/raw" / fuente.tipo / fuente.nombre
    archivo = ruta / (registro["sha256"] + Path(fuente.nombre).suffix)
    if huella(archivo) != registro["sha256"]:
        raise ValueError(f"No coincide la huella de {archivo}")
    return Entrada(fuente, archivo, registro["sha256"])


def cabecera(ruta):
    with ruta.open(encoding="utf-8-sig", newline="") as archivo:
        return [col for col in next(csv.reader(archivo)) if col]


def muestra_adsb(con, entrada, vuelo, inicio, fin):
    traza = json.loads(entrada.archivo.read_bytes())
    puntos = adsb.puntos_validos(entrada)
    i = next(i for i, p in enumerate(puntos)
             if inicio <= p.instante_us < fin and p.indicativo == "DAL752")
    punto = traza["trace"][i]
    filas = con.execute("""
        SELECT subfase, duracion_us FROM piloto_detalle_adsb
        WHERE id_vuelo = ? AND fase = 'tierra_salida' ORDER BY subfase
    """, [vuelo]).fetchall()
    if sum(us for _, us in filas) != fin - inicio:
        raise ValueError(f"Las estimaciones no cubren la fase de {vuelo}")
    return {
        "sha256": entrada.sha256, "icao": traza["icao"], "timestamp": traza["timestamp"],
        "cantidad": len(puntos), "indice": i, "segundos": punto[0], "altitud": punto[3],
        "velocidad": punto[4], "flags": punto[6], "flight": punto[8]["flight"],
        "instante": puntos[i].instante_us, "subfases": dict(filas),
    }


def ejemplo(con, fila, metar, trazas):
    fecha = fila["FlightDate"]
    consulta = con.execute("""
        SELECT id_vuelo, dof, salida_local, despegue_local, aterrizaje_local, llegada_local
        FROM piloto_bts
        WHERE dof = ? AND aerolinea = 'DL' AND numero = '752' AND programada = ?
    """, [fecha, fila["CRSDepTime"]])
    valores, = consulta.fetchall()
    clave = valores[0]
    columnas = {nombre: [str(tipo), str(valor)]
                for (nombre, tipo, *_), valor in zip(consulta.description[1:], valores[1:], strict=True)}
    hitos = dict(con.execute("""
        SELECT campo_bts, instante_utc_us FROM piloto_hitos
        WHERE id_vuelo = ? AND estado = 'ok' ORDER BY instante_utc_us
    """, [clave]).fetchall())
    fases = dict(con.execute("""
        SELECT fase, duracion_us FROM piloto_duraciones
        WHERE id_vuelo = ? AND estado = 'ok' ORDER BY fase
    """, [clave]).fetchall())
    if len(hitos) != 4 or len(fases) != 3:
        raise ValueError(f"Ejemplo incompleto para {clave}")
    texto, instante, viento, racha = con.execute("""
        SELECT metar, metar_utc_us, viento_kt, racha_kt FROM piloto_hitos
        WHERE id_vuelo = ? AND tipo_hito = 'despegue' AND estado_meteo = 'ok'
    """, [clave]).fetchone()
    with metar.archivo.open(encoding="utf-8-sig", newline="") as archivo:
        informe = next(r for r in csv.DictReader(archivo) if r["metar"].strip() == texto)
    entrada = trazas.get(fecha)
    return {
        "vuelo": clave, "bts": fila, "columnas": columnas, "hitos": hitos, "fases": fases,
        "metar": {k: informe[k] for k in ("station", "valid", "drct", "sknt", "vsby", "gust", "metar")},
        "observacion": {"instante": instante, "viento": viento, "racha": racha},
        "adsb": muestra_adsb(con, entrada, clave, hitos["DepTime"], hitos["WheelsOff"]) if entrada else None,
    }


def contrastar(con, carpeta, muestra):
    clave = muestra["vuelo"]
    hitos = con.execute("""
        SELECT campo_bts, instante_utc_us, metar, metar_utc_us, viento_kt, racha_kt
        FROM read_parquet(?) WHERE id_vuelo = ? ORDER BY instante_utc_us
    """, [str(carpeta / "hitos.parquet"), clave]).fetchall()
    fases = con.execute("""
        SELECT tierra_salida_us, aire_us, tierra_llegada_us
        FROM read_parquet(?) WHERE id_vuelo = ?
    """, [str(carpeta / "vuelos.parquet"), clave]).fetchall()
    obs = muestra["observacion"]
    esperadas = tuple(muestra["fases"][k] for k in ("tierra_salida", "aire", "tierra_llegada"))
    if ([(h[0], h[1]) for h in hitos] != list(muestra["hitos"].items())
            or hitos[1][2:] != (muestra["metar"]["metar"].strip(), obs["instante"], obs["viento"], obs["racha"])
            or fases != [esperadas]):
        raise ValueError(f"El ejemplo de {clave} difiere de la entrega")
    if traza := muestra["adsb"]:
        detalle = con.execute("""
            SELECT subfase, duracion_us FROM read_parquet(?)
            WHERE id_vuelo = ? AND fase = 'tierra_salida' AND fuente_sha256 = ? ORDER BY subfase
        """, [str(carpeta / "adsb.parquet"), clave, traza["sha256"]]).fetchall()
        if detalle != list(traza["subfases"].items()):
            raise ValueError(f"El detalle de {clave} difiere de la entrega")


def validar_sql_web(con, csv_bts, metar, ventana):
    sql = WEB / "src/sql/fuentes"
    con.execute((sql / "raw-bts.sql").read_text(encoding="utf-8"), {
        "bts": str(csv_bts), "origen": ventana.origen, "destino": ventana.destino,
        "inicio": ventana.inicio, "fin": ventana.fin,
    })
    con.execute((sql / "raw-metar.sql").read_text(encoding="utf-8"), {
        "archivos": [str(metar.archivo)],
    })
    # DISTINCT necesita la clave de operación incluso en la versión didáctica.
    diferencias = con.execute("""
        WITH modelo AS (
            SELECT dof, origen, destino, aerolinea_dot, numero, programada,
                   salida_local, despegue_local, aterrizaje_local, llegada_local
            FROM piloto_bts
        )
        (FROM modelo EXCEPT ALL FROM ejemplo_bts)
        UNION ALL
        (FROM ejemplo_bts EXCEPT ALL FROM modelo)
    """).fetchone()
    if diferencias:
        raise ValueError(f"El SQL abreviado de BTS difiere de piloto_bts en {diferencias}")
    if con.execute("""
        SELECT aeropuerto, instante, viento_kt, racha_kt FROM piloto_metar
        EXCEPT FROM ejemplo_metar
    """).fetchone():
        raise ValueError("El SQL abreviado de METAR no reproduce las mediciones")


def capturar(periodo):
    carpeta = WEB / "public/datos" / periodo["carpeta"]
    manifiesto = json.loads((carpeta / "manifest.json").read_bytes())
    entradas = [original(f) for f in manifiesto["fuentes"]]
    bts, = [e for e in entradas if e.fuente.tipo == "bts"]
    metar, = [e for e in entradas if e.fuente.tipo == "metar"]
    trazas = {dia: e for dia in adsb.DIAS_TRAZA for e in entradas
              if e.fuente.tipo == "adsb" and e.fuente.inicio_inclusivo.startswith(dia.isoformat())}
    ventana = Ventana.mensual("JFK-LAX", periodo["mes"])
    with ZipFile(bts.archivo) as comprimido:
        miembro, = [n for n in comprimido.namelist() if n.lower().endswith(".csv")]
    with extraer_bts(bts) as csv_bts, duckdb.connect() as con:
        preparar(con, csv_bts, [metar], ventana)
        adsb.enriquecer(con, trazas)
        validar_sql_web(con, csv_bts, metar, ventana)
        total, = con.execute("SELECT count(*) FROM read_csv(?, header=true, all_varchar=true)",
                             [str(csv_bts)]).fetchone()
        operaciones, = con.execute("SELECT count(*) FROM piloto_bts").fetchone()
        if operaciones != manifiesto["recuentos"]["vuelos"]:
            raise ValueError("El lote preparado difiere del manifiesto")
        consulta = con.execute("""
            SELECT FlightDate, Reporting_Airline, DOT_ID_Reporting_Airline,
                Flight_Number_Reporting_Airline, Tail_Number,
                Origin, Dest, CRSDepTime, DepTime, WheelsOff, WheelsOn, ArrTime, TaxiOut, AirTime, TaxiIn
            FROM read_csv(?, header=true, all_varchar=true)
            WHERE Origin = 'JFK' AND Dest = 'LAX' AND Reporting_Airline = 'DL'
              AND Flight_Number_Reporting_Airline = '752' AND day(FlightDate::DATE) IN (18, 25)
            ORDER BY FlightDate
        """, [str(csv_bts)])
        columnas = [c[0] for c in consulta.description]
        filas = [dict(zip(columnas, f, strict=True)) for f in consulta.fetchall()]
        if len(filas) != 2:
            raise ValueError("Se esperaban dos salidas del DL752")
        por_fecha = {adsb.FECHA_VUELO[d].isoformat(): e for d, e in trazas.items()}
        ejemplos = [ejemplo(con, f, metar, por_fecha) for f in filas]
        for muestra in ejemplos:
            contrastar(con, carpeta, muestra)
        return {
            "mes": periodo["mes"], "lote": manifiesto["lote"]["id"], "motor": duckdb.__version__,
            "huellas": sorted(e.sha256 for e in entradas),
            "miembro": miembro, "total": total, "operaciones": operaciones,
            "camposBts": len(cabecera(csv_bts)), "camposMetar": len(cabecera(metar.archivo)),
            "ejemplos": ejemplos,
        }


if __name__ == "__main__":
    periodos = json.loads((WEB / "src/datos/periodos.json").read_bytes())
    datos = [capturar(p) for p in periodos["entregas"]]
    (WEB / "src/datos/piloto/raw-ejemplos.json").write_text(
        json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n",
    )
