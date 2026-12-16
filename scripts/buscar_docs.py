"""Consulta los índices de duckdb-docs desde PowerShell con el DuckDB del proyecto."""

import argparse
import time
from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb

CACHE = Path(__file__).resolve().parents[1] / "output" / "duckdb-docs"
FUENTES = {
    "duckdb": ("https://duckdb.org", "2.0"),
    "ducklake": ("https://ducklake.select", "stable"),
}


def actualizar(indice, sitio, config):
    if indice.exists() and time.time() - indice.stat().st_mtime < 48 * 3600:
        return
    with TemporaryDirectory(dir=CACHE) as carpeta:
        copia = Path(carpeta) / indice.name
        with duckdb.connect(config=config) as con:
            con.execute("INSTALL httpfs; INSTALL fts; LOAD httpfs; LOAD fts")
            con.execute(f"ATTACH '{sitio}/data/docs-search.duckdb' AS remoto (READ_ONLY)")
            ruta = copia.as_posix().replace("'", "''")
            con.execute(f"ATTACH '{ruta}' AS copia")
            con.execute("COPY FROM DATABASE remoto TO copia")
        copia.replace(indice)


def buscar(fuente, consulta):
    sitio, version = FUENTES[fuente]
    CACHE.mkdir(parents=True, exist_ok=True)
    config = {"extension_directory": (CACHE / "extensions").as_posix()}
    indice = CACHE / f"{fuente}-docs.duckdb"
    actualizar(indice, sitio, config)
    with duckdb.connect(indice, read_only=True, config=config) as con:
        con.execute("LOAD fts")
        # DuckDB 2.0 exige materializar la puntuación antes de filtrarla.
        resultados = con.execute("""
            WITH paginas AS MATERIALIZED (
                SELECT page_title, section, url, text,
                       fts_main_docs_chunks.match_bm25(chunk_id, ?) AS score
                FROM docs_chunks WHERE version = ?
            )
            SELECT page_title, section, url, text
            FROM paginas WHERE score IS NOT NULL
            ORDER BY score DESC, url LIMIT 8
        """, [consulta, version]).fetchall()
    if not resultados:
        print(f"Sin resultados para {fuente} ({version}). Prueba con menos términos en inglés.")
    for titulo, seccion, url, texto in resultados:
        nombre = f"{seccion} — {titulo}" if seccion else titulo
        print(f"### {nombre} ({version})\n{sitio}{url}\n\n{texto}\n---")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fuente", choices=FUENTES)
    parser.add_argument("consulta", help="Términos técnicos en inglés")
    args = parser.parse_args()
    buscar(args.fuente, args.consulta)
