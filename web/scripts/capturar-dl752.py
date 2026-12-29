"""Graba la carga y la corrección del DL752 en un lago de pruebas aislado."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb

SRC = Path(__file__).resolve().parents[1] / "src"
CARGA = "CREATE TABLE lago.vuelos AS SELECT * FROM vuelos ORDER BY dia;"
CAMBIO = (SRC / "sql/laboratorio/lab-corregir.sql").read_text(encoding="utf-8").strip()
CAMBIO = CAMBIO.replace("UPDATE vuelos", "UPDATE lago.vuelos").replace("$minutos", "85")


def capturar(con, version):
    archivos = con.execute("""
        SELECT data_file, delete_file
        FROM ducklake_list_files('lago', 'vuelos', snapshot_version => ?)
    """, [version]).fetchall()
    fisicas = []
    for ruta, borrados in archivos:
        posiciones = set()
        if borrados:
            posiciones = {p for p, in con.execute("SELECT pos FROM read_parquet(?)", [borrados]).fetchall()}
        filas = con.execute("""
            SELECT file_row_number, dia::VARCHAR, strftime(make_timestamp(despegue_us), '%H:%M')
            FROM read_parquet(?, file_row_number = true)
            ORDER BY file_row_number
        """, [ruta]).fetchall()
        for pos, fecha, hora in filas:
            fisicas.append((ruta, pos, fecha, hora, pos in posiciones))
    visibles = con.execute(f"""
        SELECT dia::VARCHAR, strftime(make_timestamp(despegue_us), '%H:%M')
        FROM lago.vuelos AT (VERSION => {version}) ORDER BY dia
    """).fetchall()
    if sorted((f, h) for _, _, f, h, baja in fisicas if not baja) != visibles:
        raise ValueError("El contenido de los archivos no reproduce la lectura histórica")
    return fisicas, visibles


def grabar(carpeta):
    with duckdb.connect() as con:
        con.execute("SET threads = 1")
        con.execute("LOAD ducklake")
        con.execute(f"""ATTACH 'ducklake:{carpeta}/catalogo.duckdb' AS lago
                        (DATA_PATH '{carpeta}/parquet/', DUCKLAKE_VERSION '1.1',
                         DATA_INLINING_ROW_LIMIT 0)""")
        ingesta = (SRC / "sql/laboratorio/lab-ingesta.sql").read_text(encoding="utf-8")
        con.execute(ingesta.replace("dl752.csv", (SRC / "datos/piloto/dl752.csv").as_posix().replace("'", "''")))
        con.execute(CARGA)
        con.execute(CAMBIO)
        alias = {}
        capturas = []
        for version, hora in [(1, "02:18"), (2, "01:58")]:
            filas, visibles = capturar(con, version)
            if visibles != [("2026-09-18", "01:29"), ("2026-09-25", hora)]:
                raise ValueError(f"Datos inesperados en el snapshot {version}")
            contenido = []
            for ruta, pos, fecha, despegue, baja in filas:
                nombre = alias.setdefault(ruta, f"datos-{len(alias) + 1}.parquet")
                contenido.append([nombre, pos, fecha, despegue, baja])
            capturas.append({"version": version, "filas": sorted(contenido)})
        return {"duckdb": duckdb.__version__, "carga": CARGA, "cambio": CAMBIO, "capturas": capturas}


if __name__ == "__main__":
    with TemporaryDirectory(prefix="dl752-") as carpeta:
        captura = grabar(Path(carpeta).as_posix().replace("'", "''"))
    (SRC / "datos/capturas/dl752-ducklake.json").write_text(json.dumps(captura, indent=2) + "\n", encoding="utf-8")
