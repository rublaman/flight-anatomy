"""Reproduce los grupos de Parquet y el historial de la tienda de la guía."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb

SALIDA = Path(__file__).resolve().parents[1] / "src" / "datos/capturas/ventas.json"
VENTAS = """CREATE TEMP TABLE ventas AS
SELECT i + 1 AS id, i % 3 + 1 AS mes, 10 AS importe, 'papel' AS producto
FROM range(12288) AS serie(i);"""
CONSULTA = "SELECT sum(importe) AS total\nFROM {}\nWHERE mes = 2;"
CAMBIOS = [
    "CREATE TABLE lago.ventas AS SELECT * FROM ventas ORDER BY id;",
    "UPDATE lago.ventas SET importe = 15 WHERE id = 2;",
    "ALTER TABLE lago.ventas ADD COLUMN canal VARCHAR;",
]


def parquet(con, carpeta, orden):
    nombre = f"ventas-{orden}.parquet"
    ruta = f"{carpeta}/{nombre}"
    escritura = f"""COPY (SELECT * FROM ventas ORDER BY {orden})
TO '{nombre}' (FORMAT PARQUET, ROW_GROUP_SIZE 4096);"""
    limites = f"""SELECT stats_min_value::INTEGER AS minimo, stats_max_value::INTEGER AS maximo
FROM parquet_metadata('{nombre}')
WHERE path_in_schema = 'mes'
ORDER BY row_group_id;"""
    con.execute(escritura.replace(nombre, ruta))
    grupos = con.execute(limites.replace(nombre, ruta)).fetchall()
    sql = CONSULTA.format(f"'{nombre}'")
    total, = con.execute(sql.replace(nombre, ruta)).fetchone()
    intervalos = [(1, 1), (2, 2), (3, 3)] if orden == "mes" else [(1, 3)] * 3
    if grupos != intervalos or total != 40960:
        raise ValueError(f"Grupos o suma inesperados en {nombre}")
    return dict(escritura=escritura, limites=limites, sql=sql, grupos=grupos, total=total)


def historial(con, carpeta):
    con.execute("LOAD ducklake")
    con.execute(f"""ATTACH 'ducklake:{carpeta}/catalogo.duckdb' AS lago (
        DATA_PATH '{carpeta}/datos/', DUCKLAKE_VERSION '1.1', DATA_INLINING_ROW_LIMIT 0
    )""")
    for sql in CAMBIOS:
        con.execute(sql)
    versiones = []
    anteriores = set()
    for version, cambio in enumerate(CAMBIOS, 1):
        # Leer todas las versiones después del ALTER permite comprobar la historia.
        tabla = f"lago.ventas AT (VERSION => {version})"
        sql = CONSULTA.format(tabla)
        total, = con.execute(sql).fetchone()
        pedido = con.execute(f"SELECT * FROM {tabla} WHERE id = 2")
        columnas = [campo[0] for campo in pedido.description]
        fila = pedido.fetchone()
        referencias = set(con.execute("""
            SELECT data_file, delete_file
            FROM ducklake_list_files('lago', 'ventas', snapshot_version => ?)
        """, [version]).fetchall())
        datos = {ruta for ruta, _ in referencias}
        bajas = {ruta for _, ruta in referencias if ruta}
        if version == 2 and not ({ruta for ruta, _ in anteriores} < datos):
            raise ValueError("La corrección no conservó el archivo original")
        if version == 3 and (referencias != anteriores or fila[-1] is not None):
            raise ValueError("La columna nueva debe leerse como NULL sobre los mismos archivos")
        esperado = (40960, 10, 1, 0) if version == 1 else (40965, 15, 2, 1)
        if (total, fila[2], len(datos), len(bajas)) != esperado or ("canal" in columnas) != (version == 3):
            raise ValueError(f"Lectura inesperada del snapshot {version}")
        versiones.append(dict(version=version, cambio=cambio, sql=sql, total=total,
                              importe=fila[2], columnas=columnas, datos=len(datos), bajas=len(bajas)))
        anteriores = referencias
    return versiones


def grabar():
    with TemporaryDirectory(prefix="ventas-") as temporal, duckdb.connect() as con:
        carpeta = Path(temporal).as_posix().replace("'", "''")
        con.execute("SET threads = 1")
        con.execute(VENTAS)
        return {
            "duckdb": duckdb.__version__, "ducklake": "1.1", "ventas": VENTAS,
            "archivos": [parquet(con, carpeta, orden) for orden in ("mes", "id")],
            "versiones": historial(con, carpeta),
        }


if __name__ == "__main__":
    SALIDA.write_text(json.dumps(grabar(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
