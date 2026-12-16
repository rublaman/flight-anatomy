# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = ["duckdb==2.0.1"]
# ///
"""Ejecutar con uv run --no-python-downloads primer_lago.py."""

from pathlib import Path
from tempfile import mkdtemp

import duckdb


def practicar():
    # Una carpeta por ejecución. Se conserva para inspeccionar el resultado.
    carpeta = Path(mkdtemp(prefix="practica-", dir=Path.cwd()))
    ruta = carpeta.as_posix().replace("'", "''")
    print("Archivos de la práctica en", carpeta)
    with duckdb.connect() as con:
        con.execute("INSTALL ducklake")
        con.execute("LOAD ducklake")
        con.execute(f"""
            ATTACH 'ducklake:{ruta}/catalogo.duckdb' AS lago (
                DATA_PATH '{ruta}/parquet/',
                DATA_INLINING_ROW_LIMIT 0
            )
        """)
        # La primera transacción crea la tabla y carga tres viajes ficticios.
        con.execute("""
            BEGIN;
            CREATE TABLE lago.salidas (
                id INTEGER, vuelo VARCHAR, minutos INTEGER
            );
            INSERT INTO lago.salidas VALUES
                (1, 'DL752', 10), (2, 'DL810', 4), (3, 'DL752', 6);
            COMMIT;
        """)
        # Una segunda transacción corrige solo la primera salida.
        con.execute("BEGIN")
        try:
            con.execute("UPDATE lago.salidas SET minutos = 14 WHERE id = 1")
            resumen = con.execute("""
                SELECT count(*), count(DISTINCT id),
                       count(*) FILTER (WHERE minutos IS NULL OR minutos < 0)
                FROM lago.salidas
            """).fetchone()
            if resumen != (3, 3, 0):
                raise ValueError("Revisa las filas de la carga")
            con.execute("COMMIT")
        except Exception:
            con.execute("ROLLBACK")
            raise

        # El catálogo nuevo empieza en 0. Cada confirmación añade una versión.
        print(con.execute("SELECT snapshot_id FROM lago.snapshots() ORDER BY 1").fetchall())
        for version, esperado in [(1, 16), (2, 20)]:
            total = con.execute(f"""
                SELECT sum(minutos)
                FROM lago.salidas AT (VERSION => {version})
                WHERE vuelo = 'DL752'
            """).fetchone()[0]
            print(f"Versión {version} del DL752, {total} minutos")
            if total != esperado:
                raise ValueError(f"Se esperaban {esperado} minutos")


if __name__ == "__main__":
    practicar()
