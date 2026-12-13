from pathlib import Path
from uuid import uuid4

import duckdb

from flight_anatomy.fuentes import json_estable
from flight_anatomy.modelo import CAMPOS_BTS, ESTADOS_FASE, FASES, TABLAS, exigir, recuentos, validar_total
from flight_anatomy.rutas import VENTANA_PILOTO, Ventana, mes_siguiente

VERSION_CATALOGO = "1.1"


def literal_sql(valor: str) -> str:
    return "'" + valor.replace("'", "''") + "'"


def conectar(conexion: duckdb.DuckDBPyConnection, datos: Path, snapshot: int | None = None) -> None:
    carpeta = datos.resolve() / "lake"
    catalogo = carpeta / "catalog.duckdb"
    instalado, = conexion.execute("""
        SELECT installed FROM duckdb_extensions() WHERE extension_name = 'ducklake'
    """).fetchone()
    if not instalado:
        conexion.execute("INSTALL ducklake")
    conexion.execute("LOAD ducklake")
    enlace = literal_sql(f"ducklake:{catalogo.as_posix()}")
    if snapshot is None:
        carpeta.mkdir(parents=True, exist_ok=True)
        parquet = literal_sql((carpeta / "parquet").as_posix() + "/")
        conexion.execute(
            f"ATTACH {enlace} AS lago (DATA_PATH {parquet}, DATA_INLINING_ROW_LIMIT 0, "
            f"DUCKLAKE_VERSION '{VERSION_CATALOGO}')"
        )
    else:
        if snapshot < 1:
            raise ValueError("Indica un snapshot con datos confirmados")
        conexion.execute(f"ATTACH {enlace} AS lago (READ_ONLY, SNAPSHOT_VERSION {snapshot})")


def crear_modelo(conexion: duckdb.DuckDBPyConnection) -> None:
    conexion.execute("""
        CREATE TABLE lago.identidad (id_catalogo VARCHAR);
        CREATE TABLE lago.lotes (
            id_lote VARCHAR, origen VARCHAR, destino VARCHAR, inicio DATE, fin DATE,
            reglas_sha256 VARCHAR, fuentes VARCHAR, recuentos VARCHAR, activo BOOLEAN
        );
    """)
    conexion.execute("INSERT INTO lago.identidad VALUES (?)", [str(uuid4())])
    for tabla in TABLAS:
        conexion.execute(f"""
            CREATE TABLE lago.{tabla} AS
            SELECT cast(NULL AS VARCHAR) AS id_lote, * FROM piloto_{tabla} LIMIT 0
        """)


def campos_bts_ausentes(conexion: duckdb.DuckDBPyConnection) -> dict[str, str]:
    presentes = {fila[0] for fila in conexion.execute("DESCRIBE lago.vuelos").fetchall()}
    return {columna: tipo for columna, tipo in CAMPOS_BTS.items() if columna not in presentes}


def validar(conexion: duckdb.DuckDBPyConnection, id_lote: str, esperados: dict) -> dict:
    exigir(conexion, """
        SELECT (SELECT count(*) FROM lago.lotes WHERE activo AND id_lote = ?) <> 1
            OR (SELECT count(*) FROM lago.identidad) <> 1
            OR EXISTS (SELECT id_lote FROM lago.lotes GROUP BY id_lote HAVING count(*) > 1 OR id_lote IS NULL)
            OR EXISTS (
                SELECT 1 FROM lago.lotes a JOIN lago.lotes b
                  ON a.origen = b.origen AND a.destino = b.destino AND a.id_lote < b.id_lote
                 AND a.inicio < b.fin AND b.inicio < a.fin
                WHERE a.activo AND b.activo
            )
    """, "Identidad, lotes o ventanas activas inválidos", [id_lote])
    filtro = literal_sql(id_lote)
    ausentes = "".join(
        f", NULL::{tipo} AS {columna}" for columna, tipo in campos_bts_ausentes(conexion).items()
    )
    for tabla in TABLAS:
        columnas = "*" + ausentes if tabla == "vuelos" else "*"
        conexion.execute(f"""
            CREATE OR REPLACE TEMP VIEW lote_{tabla} AS
            SELECT {columnas} FROM lago.{tabla} WHERE id_lote = {filtro}
        """)
    perfil = recuentos(conexion, "lote_")
    if any(perfil.get(clave) != valor for clave, valor in esperados.items()):
        raise ValueError("Los recuentos del catálogo difieren del lote preparado")
    if perfil["hitos"] != 4 * perfil["vuelos"] or perfil["duraciones"] != 3 * perfil["vuelos"]:
        raise ValueError("Se esperaban cuatro hitos y tres fases por vuelo")
    exigir(conexion, """
        SELECT EXISTS (
            SELECT 1 FROM lote_vuelos v JOIN lago.lotes l USING (id_lote)
            WHERE v.origen IS DISTINCT FROM l.origen OR v.destino IS DISTINCT FROM l.destino
                OR v.dof IS NULL OR v.dof < l.inicio OR v.dof >= l.fin
                OR v.estado_operacion IS NULL OR v.estado_operacion NOT IN ('completado', 'cancelado', 'desviado')
        )
    """, "Hay vuelos fuera de su ruta, ventana o estado de operación")
    claves = {
        "vuelos": ("id_vuelo",), "hitos": ("id_vuelo", "tipo_hito"),
        "duraciones": ("id_vuelo", "fase"), "detalle_adsb": ("id_vuelo", "fase", "subfase"),
    }
    for tabla, clave in claves.items():
        agrupacion = ", ".join(clave)
        nulos = " OR ".join(f"{columna} IS NULL" for columna in clave)
        exigir(conexion, f"""
            SELECT EXISTS (
                SELECT {agrupacion} FROM lote_{tabla} GROUP BY {agrupacion}
                HAVING count(*) > 1 OR {nulos}
            )
        """, f"Clave inválida en {tabla}")
    for tabla in TABLAS[1:]:
        exigir(conexion, f"""
            SELECT EXISTS (
                SELECT 1 FROM lote_{tabla} t ANTI JOIN lote_vuelos v USING (id_vuelo, id_lote)
            )
        """, f"Hay vuelos huérfanos en {tabla}")
    for tabla, cantidad in (("hitos", 4), ("duraciones", 3)):
        exigir(conexion, f"""
            SELECT EXISTS (
                SELECT 1 FROM lote_vuelos v LEFT JOIN lote_{tabla} t USING (id_vuelo)
                GROUP BY v.id_vuelo HAVING count(t.id_vuelo) <> {cantidad}
            )
        """, "Cada vuelo debe contener cuatro hitos y tres fases")
    fases = ", ".join(
        "(" + ", ".join(literal_sql(fase[clave]) for clave in ("fase", "inicio", "fin")) + ")"
        for fase in FASES
    )
    estados = ", ".join(map(literal_sql, ESTADOS_FASE))
    exigir(conexion, f"""
        SELECT EXISTS (
            SELECT 1 FROM lote_duraciones d
            JOIN lote_vuelos v ON v.id_vuelo = d.id_vuelo
            LEFT JOIN (VALUES {fases}) f(fase, inicio, fin) ON f.fase = d.fase
            LEFT JOIN lote_hitos h1 ON h1.id_vuelo=d.id_vuelo AND h1.tipo_hito=d.hito_inicio
            LEFT JOIN lote_hitos h2 ON h2.id_vuelo=d.id_vuelo AND h2.tipo_hito=d.hito_fin
            WHERE f.fase IS NULL OR h1.id_vuelo IS NULL OR h2.id_vuelo IS NULL
                OR (d.hito_inicio, d.hito_fin) IS DISTINCT FROM (f.inicio, f.fin)
                OR d.estado IS NULL OR d.estado NOT IN ({estados})
                OR (d.estado = 'no_aplica') IS DISTINCT FROM (v.estado_operacion <> 'completado')
                OR (d.estado <> 'ok' AND d.duracion_us IS NOT NULL)
                OR (d.estado = 'ok' AND (
                    d.duracion_us IS NULL OR d.duracion_us < 0 OR h1.estado <> 'ok' OR h2.estado <> 'ok'
                    OR d.duracion_us IS DISTINCT FROM h2.instante_utc_us-h1.instante_utc_us
                ))
        )
    """, "Una fase es incoherente con sus hitos")
    exigir(conexion, """
        SELECT EXISTS (
            SELECT 1 FROM lote_hitos
            WHERE (estado = 'ok') IS DISTINCT FROM (instante_utc_us IS NOT NULL)
                OR (estado_meteo = 'ok') IS DISTINCT FROM (metar_utc_us IS NOT NULL)
                OR metar_utc_us NOT BETWEEN instante_utc_us - 3600000000 AND instante_utc_us
        )
    """, "Un hito es incoherente con su observación METAR")
    exigir(conexion, """
        SELECT EXISTS (
            SELECT a.id_vuelo, a.fase
            FROM lote_detalle_adsb a LEFT JOIN lote_duraciones d USING (id_vuelo, fase)
            GROUP BY a.id_vuelo, a.fase, d.duracion_us
            HAVING sum(a.duracion_us) IS DISTINCT FROM d.duracion_us
                OR min(a.duracion_us) < 0 OR count(a.duracion_us) <> count(*)
        )
    """, "El desglose ADS-B no suma el tiempo de su fase")
    validar_total(conexion, "lote_")
    return perfil


def lote_a_reemplazar(conexion: duckdb.DuckDBPyConnection, ventana: Ventana) -> str | None:
    solapados = conexion.execute("""
        SELECT id_lote, inicio, fin FROM lago.lotes
        WHERE activo AND origen = ? AND destino = ? AND fin > ? AND inicio < ?
    """, ventana.clave).fetchall()
    if not solapados:
        return None
    if len(solapados) == 1:
        id_lote, inicio, fin = solapados[0]
        if (inicio, fin) == (ventana.inicio, ventana.fin):
            return id_lote
        if (ventana.clave[:2] == VENTANA_PILOTO.clave[:2]
                and (inicio, fin) == (VENTANA_PILOTO.inicio, VENTANA_PILOTO.fin)
                and ventana.inicio == VENTANA_PILOTO.inicio.replace(day=1)
                and ventana.fin == mes_siguiente(ventana.inicio)):
            return id_lote
    raise ValueError("La ventana se solapa con una carga activa. Repite la misma ruta y mes")


def publicar(conexion: duckdb.DuckDBPyConnection, datos: Path, id_lote: str,
             reglas_sha: str, fuentes: list[dict], ventana: Ventana = VENTANA_PILOTO) -> dict:
    conectar(conexion, datos)
    esperados = recuentos(conexion, "piloto_")
    if not esperados["vuelos"]:
        raise ValueError("El ZIP BTS no contiene operaciones para la ruta y ventana solicitadas")
    conexion.execute("BEGIN")
    try:
        existe, = conexion.execute("""
            SELECT EXISTS (
                SELECT 1 FROM information_schema.tables WHERE table_catalog = 'lago' AND table_name = 'lotes'
            )
        """).fetchone()
        if not existe:
            crear_modelo(conexion)
        anterior = lote_a_reemplazar(conexion, ventana)
        reutilizado = anterior == id_lote
        if not reutilizado:
            for columna, tipo in campos_bts_ausentes(conexion).items():
                conexion.execute(f"ALTER TABLE lago.vuelos ADD COLUMN {columna} {tipo}")
            if anterior is not None:
                for tabla in reversed(TABLAS):
                    conexion.execute(f"DELETE FROM lago.{tabla} WHERE id_lote = ?", [anterior])
                conexion.execute("UPDATE lago.lotes SET activo = false WHERE id_lote = ?", [anterior])
            conexion.execute("DELETE FROM lago.lotes WHERE id_lote = ?", [id_lote])
            conexion.execute("""
                INSERT INTO lago.lotes VALUES (?, ?, ?, ?, ?, ?, ?, ?, true)
            """, [id_lote, *ventana.clave, reglas_sha,
                  json_estable(fuentes), json_estable(esperados)])
            for tabla in TABLAS:
                conexion.execute(f"""
                    INSERT INTO lago.{tabla} BY NAME SELECT ? AS id_lote, * FROM piloto_{tabla}
                """, [id_lote])
            conexion.execute("CALL lago.set_commit_message('flight-anatomy', ?)", [id_lote])
        validar(conexion, id_lote, esperados)
        if reutilizado:
            snapshot, = conexion.execute("SELECT id FROM lago.current_snapshot()").fetchone()
        conexion.execute("COMMIT")
    except BaseException:
        conexion.execute("ROLLBACK")
        raise
    if not reutilizado:
        snapshot, = conexion.execute("""
            SELECT max(snapshot_id) FROM ducklake_snapshots('lago') WHERE commit_message = ?
        """, [id_lote]).fetchone()
    return {
        "id_lote": id_lote, "snapshot": snapshot, "reutilizado": reutilizado,
        "ruta": {"origen": ventana.origen, "destino": ventana.destino},
        "ventana": {"inicio_inclusivo": ventana.inicio.isoformat(), "fin_exclusivo": ventana.fin.isoformat()},
        **esperados,
    }
