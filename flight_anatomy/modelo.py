from pathlib import Path

import duckdb

from flight_anatomy.fuentes import COLUMNAS_METAR, Entrada, validar_csv
from flight_anatomy.rutas import VENTANA_PILOTO, ZONAS, Ventana

SQL = Path(__file__).with_name("sql")
TABLAS = ("vuelos", "hitos", "duraciones", "detalle_adsb")
CAMPOS_BTS = {
    "retraso_aerolinea_min": "INTEGER",
    "retraso_avion_anterior_min": "INTEGER",
    "primera_salida_puerta_local": "VARCHAR",
    "tiempo_adicional_tierra_min": "INTEGER",
    "mayor_tramo_adicional_tierra_min": "INTEGER",
    "total_reportado_min": "INTEGER",
}
FASES = [
    {"fase": "tierra_salida", "inicio": "salida_puerta", "fin": "despegue"},
    {"fase": "aire", "inicio": "despegue", "fin": "aterrizaje"},
    {"fase": "tierra_llegada", "inicio": "aterrizaje", "fin": "llegada_puerta"},
]
ESTADOS_FASE = ("ok", "ausente", "inconsistente", "orden_invalido", "no_aplica")


def ejecutar_sql(conexion: duckdb.DuckDBPyConnection, nombre: str, parametros=None):
    return conexion.execute((SQL / nombre).read_text(encoding="utf-8"), parametros)


def exigir(conexion: duckdb.DuckDBPyConnection, consulta: str, mensaje: str, parametros=None):
    if conexion.execute(consulta, parametros).fetchone()[0]:
        raise ValueError(mensaje)


def preparar(conexion: duckdb.DuckDBPyConnection, bts: Path, metar: list[Entrada],
             ventana: Ventana = VENTANA_PILOTO) -> None:
    conexion.execute("SET TimeZone = 'UTC'")
    conexion.execute("""
        CREATE TEMP TABLE piloto_metar (
            aeropuerto VARCHAR, instante TIMESTAMPTZ, texto VARCHAR,
            viento_direccion_grados INTEGER, viento_kt DOUBLE, racha_kt DOUBLE,
            visibilidad_mi DOUBLE, techo_ft INTEGER, fenomenos VARCHAR, fuente_sha256 VARCHAR
        );
        CREATE TEMP TABLE piloto_detalle_adsb (
            id_vuelo VARCHAR, fase VARCHAR, subfase VARCHAR, estado VARCHAR, duracion_us BIGINT,
            inicio_utc_us BIGINT, fin_utc_us BIGINT, fuente_sha256 VARCHAR
        );
    """)
    if metar:
        entradas = {
            entrada.archivo.resolve().as_posix(): entrada.sha256
            for entrada in metar
        }
        for archivo in entradas:
            validar_csv(Path(archivo), COLUMNAS_METAR)
        conexion.execute("CREATE TEMP TABLE piloto_metar_fuentes (archivo VARCHAR, sha256 VARCHAR)")
        conexion.executemany("INSERT INTO piloto_metar_fuentes VALUES (?, ?)", list(entradas.items()))
        ejecutar_sql(conexion, "metar.sql", {
            "archivos": list(entradas), "origen": ventana.origen, "destino": ventana.destino,
        })
        exigir(
            conexion, "SELECT count(*) = 0 FROM piloto_metar",
            "Los CSV METAR no contienen informes válidos de los aeropuertos de la ruta",
        )
    ejecutar_sql(conexion, "bts_relojes.sql")
    ejecutar_sql(conexion, "bts_preparar.sql", {
        "bts": str(bts), "origen": ventana.origen, "destino": ventana.destino,
        "inicio": ventana.inicio, "fin": ventana.fin,
        "zona_origen": ZONAS[ventana.origen], "zona_destino": ZONAS[ventana.destino],
    })
    exigir(conexion, """
        SELECT EXISTS (
            SELECT id_vuelo FROM piloto_bts GROUP BY id_vuelo HAVING id_vuelo IS NULL OR count(*) > 1
        )
    """, "La clave BTS identifica filas contradictorias")
    ejecutar_sql(conexion, "bts_modelo.sql")
    validar_total(conexion, "piloto_")


def validar_total(conexion: duckdb.DuckDBPyConnection, prefijo: str) -> None:
    exigir(conexion, f"""
        SELECT EXISTS (
            SELECT b.id_vuelo, b.total_reportado_min
            FROM {prefijo}vuelos b JOIN {prefijo}duraciones f USING (id_vuelo)
            WHERE b.total_reportado_min IS NOT NULL
            GROUP BY b.id_vuelo, b.total_reportado_min
            HAVING count(f.duracion_us) = 3
                AND sum(f.duracion_us) <> cast(b.total_reportado_min AS BIGINT) * 60000000
        )
    """, "La suma de fases difiere del total informado por BTS")


def recuentos(conexion: duckdb.DuckDBPyConnection, prefijo: str) -> dict:
    resultado = conexion.execute(f"""
        SELECT
            (SELECT count(*) FROM {prefijo}vuelos) AS vuelos,
            (SELECT count(*) FROM {prefijo}vuelos WHERE estado_operacion = 'completado') AS operados,
            (SELECT count(*) FROM {prefijo}vuelos WHERE estado_operacion = 'cancelado') AS cancelados,
            (SELECT count(*) FROM {prefijo}vuelos WHERE estado_operacion = 'desviado') AS desviados,
            (SELECT count(*) FROM {prefijo}hitos) AS hitos,
            (SELECT count(*) FROM {prefijo}hitos WHERE estado_meteo = 'ok') AS hitos_con_meteo,
            (SELECT count(*) FROM {prefijo}duraciones) AS duraciones,
            (SELECT count(*) FROM (
                SELECT id_vuelo FROM {prefijo}duraciones WHERE estado = 'ok'
                GROUP BY id_vuelo HAVING count(*) = 3
            )) AS vuelos_comparables,
            (SELECT count(*) FROM {prefijo}detalle_adsb) AS detalle_adsb
    """)
    perfil = dict(zip((columna[0] for columna in resultado.description), resultado.fetchone()))
    conteos = {(fase, estado): cantidad for fase, estado, cantidad in conexion.execute(f"""
        SELECT fase, estado, count(*) FROM {prefijo}duraciones GROUP BY fase, estado
    """).fetchall()}
    perfil["cobertura_fases"] = {
        nombre: {
            "elegibles": perfil["operados"], "validas": conteos.get((nombre, "ok"), 0),
            "estados": {estado: conteos.get((nombre, estado), 0) for estado in ESTADOS_FASE},
        }
        for nombre in (fase["fase"] for fase in FASES)
    }
    return perfil
