import json
from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb

from flight_anatomy.fuentes import PILOTO, huella
from flight_anatomy.lago import VERSION_CATALOGO, conectar, literal_sql, validar
from flight_anatomy.modelo import FASES, SQL, exigir
from flight_anatomy.rutas import FECHAS_PAR, Ventana, incluye_par_piloto

VERSION_CONTRATO = 3


def exportar(datos: Path, snapshot: int, ventana: Ventana | None = None) -> Path:
    with duckdb.connect() as conexion:
        conectar(conexion, datos, snapshot)
        filtro = "" if ventana is None else " AND origen = ? AND destino = ? AND inicio = ? AND fin = ?"
        activos = conexion.execute("""
            SELECT id_lote, origen, destino, inicio, fin, reglas_sha256, fuentes, recuentos
            FROM lago.lotes WHERE activo
        """ + filtro, ventana.clave if ventana is not None else []).fetchall()
        if len(activos) != 1:
            raise ValueError(f"No se pudo seleccionar un lote del snapshot {snapshot}. Indica --ruta y --mes")
        id_lote, origen, destino, inicio, fin, reglas, inventario, recuentos = activos[0]
        esperados = validar(conexion, id_lote, json.loads(recuentos))
        id_catalogo, = conexion.execute("SELECT id_catalogo FROM lago.identidad").fetchone()
        version_motor, = conexion.execute("SELECT version()").fetchone()
        revision_extension, = conexion.execute("""
            SELECT extension_version FROM duckdb_extensions() WHERE extension_name = 'ducklake'
        """).fetchone()
        par = []
        if incluye_par_piloto(Ventana(origen, destino, inicio, fin)):
            par = conexion.execute("""
                SELECT v.id_vuelo FROM lote_vuelos v JOIN lote_duraciones d USING (id_vuelo, id_lote)
                WHERE v.dof IN (?, ?) AND v.aerolinea = ? AND v.numero = ? AND v.matricula = ?
                    AND d.estado = 'ok'
                GROUP BY v.id_vuelo, v.dof HAVING count(*) = 3 ORDER BY v.dof, v.id_vuelo
            """, [*FECHAS_PAR, *PILOTO]).fetchall()
        if len(par) != 2:
            par = conexion.execute("""
                SELECT v.id_vuelo FROM lote_vuelos v JOIN lote_duraciones d USING (id_vuelo, id_lote)
                WHERE d.estado = 'ok'
                GROUP BY v.id_vuelo, v.dof, v.programada HAVING count(*) = 3
                ORDER BY v.dof, v.programada, v.id_vuelo LIMIT 2
            """).fetchall()
        consultas = {
            "vuelos.parquet": ((SQL / "exportar_vuelos.sql").read_text(encoding="utf-8"), esperados["vuelos"]),
            "hitos.parquet": ("""
                SELECT id_vuelo, tipo_hito, campo_bts, reloj_local, aeropuerto, instante_utc_us,
                    estado, id_evento, estado_meteo, metar_utc_us, metar, viento_direccion_grados,
                    viento_kt, racha_kt, visibilidad_mi, techo_ft, fenomenos, metar_sha256
                FROM lote_hitos ORDER BY id_vuelo, tipo_hito
            """, esperados["hitos"]),
        }
        if esperados["detalle_adsb"]:
            consultas["adsb.parquet"] = ("""
                SELECT id_vuelo, fase, subfase, estado, duracion_us,
                    inicio_utc_us, fin_utc_us, fuente_sha256
                FROM lote_detalle_adsb ORDER BY id_vuelo, fase, subfase
            """, esperados["detalle_adsb"])
        manifiesto = {
            "version": VERSION_CONTRATO,
            "ruta": {"origen": origen, "destino": destino},
            "ventana": {"inicio_inclusivo": inicio.isoformat(), "fin_exclusivo": fin.isoformat(),
                        "criterio": "fecha local BTS"},
            "unidad_temporal": "microsegundos UTC",
            "id_catalogo": id_catalogo,
            "snapshots": {"id": snapshot},
            "versiones": {"duckdb": version_motor, "ducklake": VERSION_CATALOGO,
                          "revision_extension_ducklake": revision_extension},
            "lote": {"id": id_lote, "reglas_sha256": reglas},
            "fuentes": json.loads(inventario),
            "fases": FASES,
            "par_inicial": [fila[0] for fila in par] if len(par) == 2 else [],
            "recuentos": esperados,
            "archivos": {},
        }
        if "adsb.parquet" in consultas:
            manifiesto["adsb"] = {
                "atribucion": "adsb.lol",
                "licencia": "ODbL 1.0",
                "licencia_url": "https://opendatacommons.org/licenses/odbl/1-0/",
                "archivo": "adsb.parquet",
            }
        return escribir_entrega(conexion, datos, manifiesto, consultas)


def escribir_entrega(conexion, datos: Path, manifiesto: dict, consultas: dict) -> Path:
    entregas = datos / "pilot" / "entregas"
    entregas.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=entregas, prefix=".exportacion-") as temporal:
        directorio = Path(temporal)
        for nombre, (consulta, filas) in consultas.items():
            archivo = directorio / nombre
            conexion.execute(f"COPY ({consulta}) TO {literal_sql(archivo.as_posix())} (FORMAT PARQUET, COMPRESSION ZSTD)")
            exigir(conexion, "SELECT count(*) <> ? FROM read_parquet(?)",
                   f"{nombre}: recuento incorrecto", [filas, str(archivo)])
            exigir(conexion, f"""
                SELECT EXISTS (
                    SELECT * FROM read_parquet(?) EXCEPT ALL SELECT * FROM ({consulta}) nativo
                )
            """, f"{nombre}: contenido distinto del snapshot", [str(archivo)])
            manifiesto["archivos"][nombre] = {"filas": filas, "sha256": huella(archivo)}
        manifest_path = directorio / "manifest.json"
        manifest_path.write_text(json.dumps(manifiesto, indent=2, ensure_ascii=False) + "\n",
                                 encoding="utf-8", newline="\n")
        destino = entregas / huella(manifest_path)
        if destino.exists():
            for archivo in directorio.iterdir():
                if huella(destino / archivo.name) != huella(archivo):
                    raise ValueError(f"La entrega existente fue modificada: {destino}")
        else:
            directorio.rename(destino)
        return destino
