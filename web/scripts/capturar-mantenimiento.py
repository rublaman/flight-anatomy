"""F6. Captura ubicación y contenido de cinco tablas ficticias de DuckLake 1.1."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb


SALIDA = Path(__file__).resolve().parents[1] / "src" / "datos/capturas/mantenimiento.json"
CASOS = [
    ("tres", 0, [3]),
    ("diez", 10, [10]),
    ("once", 10, [11]),
    ("partida", 10, [5, 6]),
    ("mixta", 10, [11, 3]),
]


def inventario(con, tabla, total):
    cantidad, filas = con.execute(f"SELECT count(*), list(id ORDER BY id) FROM lago.{tabla}").fetchone()
    if cantidad != total or filas != list(range(1, total + 1)):
        raise ValueError(f"Lectura lógica inesperada en {tabla}")

    # Ensayo sin borrados ni actualizaciones. Solo se leen archivos activos.
    archivos = con.execute("SELECT data_file FROM ducklake_list_files('lago', ?)", [tabla]).fetchall()
    parquet = []
    for ruta, in archivos:
        parquet.extend(i for i, in con.execute("SELECT id FROM read_parquet(?)", [ruta]).fetchall())

    # Las tablas internas se crean bajo demanda. Sus nombres dependen de la versión.
    internas = con.execute("""
        SELECT i.table_name
        FROM __ducklake_metadata_lago.ducklake_inlined_data_tables i
        JOIN __ducklake_metadata_lago.ducklake_table t USING (table_id)
        WHERE t.table_name = ?
    """, [tabla]).fetchall()
    catalogo = []
    for nombre, in internas:
        catalogo.extend(i for i, in con.execute(f"""
            SELECT id FROM __ducklake_metadata_lago."{nombre}" WHERE _ducklake_end_snapshot IS NULL
        """).fetchall())
    if sorted(catalogo + parquet) != filas:
        raise ValueError(f"El inventario físico de {tabla} difiere de la lectura lógica")
    return dict(catalogo=len(catalogo), parquet=len(parquet), archivos=len(archivos), filas=filas)


def capturar(con, tabla, limite, inserciones):
    con.execute(f"CALL lago.set_option('data_inlining_row_limit', {limite})")
    opciones = dict(con.execute("SELECT option_name, value FROM lago.options()").fetchall())
    if opciones["auto_compact"] != "true" or int(opciones["data_inlining_row_limit"]) != limite:
        raise ValueError(f"Revisar las opciones de {tabla}")

    con.execute(f"CREATE TABLE lago.{tabla} (id INTEGER)")
    total = 0
    for cantidad in inserciones:
        con.execute(f"INSERT INTO lago.{tabla} SELECT * FROM range(?, ?)", [total + 1, total + cantidad + 1])
        total += cantidad
    confirmado = inventario(con, tabla, total)
    resultado = con.execute("CALL ducklake_flush_inlined_data('lago', table_name => ?)", [tabla]).fetchall()
    volcado = inventario(con, tabla, total)
    if sum(filas for _, _, filas in resultado) != confirmado["catalogo"] or volcado["catalogo"]:
        raise ValueError(f"Volcado incompleto en {tabla}")
    return dict(id=tabla, limite=limite, compactacion=True, inserciones=inserciones,
                confirmado=confirmado, volcado=volcado)


def grabar():
    with TemporaryDirectory(prefix="f6-") as temporal, duckdb.connect() as con:
        ruta = Path(temporal).as_posix().replace("'", "''")
        con.execute("SET threads = 1")
        con.execute("LOAD ducklake")
        con.execute(f"""ATTACH 'ducklake:{ruta}/catalogo.duckdb' AS lago (
            DATA_PATH '{ruta}/datos/', DUCKLAKE_VERSION '1.1'
        )""")
        con.execute("CALL lago.set_option('auto_compact', true)")
        version, = con.execute("SELECT value FROM lago.options() WHERE option_name = 'version'").fetchone()
        extension, = con.execute("""
            SELECT extension_version FROM duckdb_extensions() WHERE extension_name = 'ducklake'
        """).fetchone()
        return dict(duckdb=duckdb.__version__, ducklake=version, extension=extension,
                    casos=[capturar(con, *caso) for caso in CASOS])


if __name__ == "__main__":
    SALIDA.write_text(json.dumps(grabar(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
