"""Genera o comprueba las dos capturas de la práctica del motor, sin abrir DuckLake."""

import argparse
import hashlib
import json
import os
from datetime import UTC, datetime
from pathlib import Path

import duckdb

WEB = Path(__file__).resolve().parents[1]
DATOS = WEB / "public/datos"
DESTINO = WEB / "public/capturas/motor-dl752.json"
SELLO = WEB / "src/datos/capturas/motor-dl752.json"
PERFIL = "EXPLAIN (ANALYZE, FORMAT JSON)\n"


def operadores(nodos):
    """Adapta los operadores al inspector sin deducir métricas ausentes."""
    for nodo in nodos:
        hijos = list(operadores(nodo.get("children", [])))
        if nodo["type"] in ("RESULT_COLLECTOR", "EXPLAIN_ANALYZE"):
            yield from hijos
            continue
        campos = {
            "operator_name": "name",
            "operator_type": "type",
            "operator_cardinality": "intermediate_rows",
            "operator_timing": "timing",
            "operator_rows_scanned": "rows_scanned",
            "row_groups_scanned": "row_groups_scanned",
            "total_row_groups_to_scan": "total_row_groups_to_scan",
            "extra_info": "extra_info",
        }
        yield {dest: nodo[src] for dest, src in campos.items() if src in nodo} | {"children": hijos}


def resultado(con, sql):
    consulta = con.execute(sql)
    esquema = [(campo[0], str(campo[1])) for campo in consulta.description]
    return esquema, consulta.fetchall()


def procesar(con, comprobar):
    manifiesto = json.loads(Path("manifest.json").read_text(encoding="utf-8"))
    huella = hashlib.sha256(Path("vuelos.parquet").read_bytes()).hexdigest()
    assert huella == manifiesto["archivos"]["vuelos.parquet"]["sha256"]
    origen = {
        "escenario": "JFK-LAX/2026-09/DL752",
        "duckdb": con.execute("SELECT version()").fetchone()[0],
        "catalogo": manifiesto["id_catalogo"],
        "snapshot": manifiesto["snapshots"]["id"],
        "sha256": huella,
    }
    if comprobar:
        texto = DESTINO.read_text(encoding="utf-8")
        assert hashlib.sha256(texto.encode()).hexdigest() == json.loads(SELLO.read_text(encoding="utf-8"))["sha256"]
        captura = json.loads(texto)
        assert captura["origen"] == origen, "Regenera las capturas del motor para esta entrega"
        datetime.fromisoformat(captura["fecha"])
    else:
        captura = {"origen": origen, "fecha": datetime.now(UTC).isoformat()}

    for clave, sufijo, dias, total in [("par", "", [18, 25], 2), ("mes", "-mes", [], 30)]:
        ruta = WEB / f"src/sql/guia/guia-fases{sufijo}.sql"
        sql = ruta.read_text(encoding="utf-8").strip()
        parametros = {"aerolinea": "DL", "numero": "752", "dias": dias}
        original = resultado(con, sql)
        assert len(original[1]) == total
        reescritura = con.execute("EXPLAIN (SQL)\n" + sql).fetchone()[1]
        assert resultado(con, reescritura) == original, f"Cambió el esquema o las filas de {clave}"
        if comprobar:
            ficha = captura[clave]
            assert ficha["sql"] == sql and ficha["parametros"] == parametros
            assert resultado(con, ficha["reescritura"]) == original
            fuente = ficha["perfil"]
        else:
            fuente = con.execute(PERFIL + sql).fetchone()[1]
        perfil = json.loads(fuente)
        assert perfil["query"]["sql"].strip() == PERFIL + sql
        arbol = list(operadores(perfil["operator"]))
        assert arbol and arbol[0]["operator_cardinality"] == total
        if comprobar:
            assert ficha["operadores"] == arbol
        else:
            captura[clave] = dict(sql=sql, parametros=parametros, reescritura=reescritura,
                                  perfil=fuente, operadores=arbol)
    if not comprobar:
        DESTINO.parent.mkdir(exist_ok=True)
        texto = json.dumps(captura, indent=2, ensure_ascii=False) + "\n"
        DESTINO.write_text(texto, encoding="utf-8", newline="\n")
        SELLO.write_text(json.dumps({"sha256": hashlib.sha256(texto.encode()).hexdigest()}) + "\n", encoding="utf-8")
    print(f"DuckDB {origen['duckdb']} · DL752 · SQL original y optimizado coinciden en esquema y filas ordenadas (2 y 30).")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--comprobar", action="store_true")
    args = parser.parse_args()
    os.chdir(DATOS)
    with duckdb.connect() as conexion:
        procesar(conexion, args.comprobar)
