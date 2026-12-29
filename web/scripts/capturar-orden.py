"""M5. Compara los mismos dos lotes en tres tablas DuckLake de ensayo."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb


SALIDA = Path(__file__).resolve().parents[1] / "src" / "datos/capturas/orden.json"
LOTE = 491_520  # 30 días × 16.384 filas, cuatro grupos en el escritor de referencia.
FILTROS = {"fecha": "fecha = DATE '2026-09-18'", "id": "id = 18"}
LIMITES = """
SELECT row_group_id, row_group_num_rows,
       min(day(try_cast(stats_min_value AS DATE))) FILTER (WHERE path_in_schema = 'fecha'),
       max(day(try_cast(stats_max_value AS DATE))) FILTER (WHERE path_in_schema = 'fecha'),
       min(try_cast(stats_min_value AS INTEGER)) FILTER (WHERE path_in_schema = 'id'),
       max(try_cast(stats_max_value AS INTEGER)) FILTER (WHERE path_in_schema = 'id')
FROM parquet_metadata(?)
WHERE path_in_schema IN ('fecha', 'id')
GROUP BY row_group_id, row_group_num_rows ORDER BY row_group_id
"""


def inventario(con, nombre_tabla):
    tabla = f"lago.{nombre_tabla}"
    diferencia, = con.execute(f"""
        SELECT count(*) FROM (
            (FROM original EXCEPT ALL FROM {tabla})
            UNION ALL
            (FROM {tabla} EXCEPT ALL FROM original)
        )
    """).fetchone()
    if diferencia:
        raise ValueError(f"{tabla} difiere en {diferencia} filas de la entrada")

    archivos = con.execute("""
        SELECT data_file FROM ducklake_list_files('lago', ?) ORDER BY data_file
    """, [nombre_tabla]).fetchall()
    limites = []
    for numero, (ruta,) in enumerate(archivos, 1):
        for grupo, filas, inicio, fin, bajo, alto in con.execute(LIMITES, [ruta]).fetchall():
            limites.append(dict(archivo=numero, grupo=grupo, filas=filas,
                                diaMin=inicio, diaMax=fin, idMin=bajo, idMax=alto))
    if sum(g["filas"] for g in limites) != 2 * LOTE or len(limites) <= len(archivos):
        raise ValueError(f"Grupos insuficientes o recuento inesperado en {tabla}")

    def candidatos(clave):
        # Cota por estadísticas. EXPLAIN tampoco mide los grupos efectivamente leídos.
        return sum((g[clave + "Min"] is None or g[clave + "Min"] <= 18)
                   and (g[clave + "Max"] is None or g[clave + "Max"] >= 18) for g in limites)

    planes = {}
    for clave, filtro in FILTROS.items():
        plan = con.execute(f"EXPLAIN (FORMAT JSON) SELECT * FROM {tabla} WHERE {filtro}")
        planes[clave] = json.loads(plan.fetchone()[1])[0]
    filas, = con.execute(f"SELECT count(*) FROM {tabla} WHERE {FILTROS['fecha']}").fetchone()
    if filas != 2 * LOTE // 30:
        raise ValueError(f"Recuento inesperado para el día 18 en {tabla}")
    return dict(archivos=len(archivos), grupos=len(limites), candidatos=candidatos("dia"),
                candidatosId=candidatos("id"), coincidencias=filas, limites=limites, planes=planes)


def grabar():
    with TemporaryDirectory(prefix="orden-") as temporal, duckdb.connect() as con:
        ruta = Path(temporal).as_posix().replace("'", "''")
        con.execute("SET threads = 1")
        con.execute("LOAD ducklake")
        con.execute(f"""ATTACH 'ducklake:{ruta}/catalogo.duckdb' AS lago (
            DATA_PATH '{ruta}/datos/', DUCKLAKE_VERSION '1.1', DATA_INLINING_ROW_LIMIT 0
        )""")
        con.execute("CALL lago.set_option('sort_on_insert', true)")
        con.execute("CALL lago.set_option('target_file_size', '128MB')")
        con.execute(f"""
            CREATE TEMP TABLE original AS
            SELECT i::INTEGER AS id, DATE '2026-09-01' + (i % 30)::INTEGER AS fecha
            FROM range({2 * LOTE}) t(i)
        """)
        casos = []
        for nombre, ordenar_en in [("Sin ordenar por fecha", None), ("Desde el inicio", 0),
                                   ("Tras el primer lote", 1)]:
            tabla = f"ensayo{len(casos)}"
            con.execute(f"CREATE TABLE lago.{tabla} (id INTEGER, fecha DATE)")
            for lote in range(2):
                if lote == ordenar_en:
                    con.execute(f"ALTER TABLE lago.{tabla} SET SORTED BY (fecha)")
                con.execute(f"""
                    INSERT INTO lago.{tabla} SELECT * FROM original
                    WHERE id >= {lote * LOTE} AND id < {(lote + 1) * LOTE}
                """)
            antes = inventario(con, tabla)
            con.execute(f"CALL ducklake_merge_adjacent_files('lago', '{tabla}')")
            despues = inventario(con, tabla)
            if (antes["archivos"], despues["archivos"]) != (2, 1):
                raise ValueError(f"Revisar la compactación de {tabla}")
            casos.append(dict(nombre=nombre, antes=antes, despues=despues))
        opciones = con.execute("""
            SELECT option_name || ' = ' || value FROM lago.options()
            WHERE option_name IN ('sort_on_insert', 'target_file_size') ORDER BY option_name
        """).fetchall()
        extension, = con.execute("""
            SELECT extension_version FROM duckdb_extensions() WHERE extension_name = 'ducklake'
        """).fetchone()
        return dict(duckdb=duckdb.__version__, ducklake="1.1", extension=extension, filas=2 * LOTE, casos=casos,
                    opciones=["1 hilo", "0 particiones", "data_inlining_row_limit = 0",
                              *(valor for valor, in opciones)])


if __name__ == "__main__":
    SALIDA.write_text(json.dumps(grabar(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
