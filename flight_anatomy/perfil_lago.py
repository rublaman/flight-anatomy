import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

import duckdb

from flight_anatomy.lago import conectar
from flight_anatomy.modelo import TABLAS
from flight_anatomy.rutas import VENTANA_PILOTO, Ventana


CONSULTA = "SELECT filename, sum(retraso_salida_min) AS retraso_min\nFROM lago.vuelos"


def operadores(nodos):
    for nodo in nodos:
        yield nodo
        yield from operadores(nodo["children"])


def medir(conexion, nombre: str, sql: str) -> dict:
    sql += "\nGROUP BY filename"
    consulta = "EXPLAIN ANALYZE (FORMAT JSON)\n" + sql + ";"
    _, texto = conexion.execute(consulta).fetchone()
    plan = json.loads(texto)
    lectura = next((op for op in operadores(plan["operator"]) if op["name"] == "DUCKLAKE_SCAN"), None)
    archivos = sorted(Path(ruta).name for ruta, _ in conexion.execute(sql).fetchall())
    metadatos = lectura["extra_info"] if lectura else {}
    if len(archivos) != int(metadatos.get("Total Files Read", 0)):
        raise ValueError(f"El plan y el resultado discrepan en los archivos leídos para {nombre}")
    return {
        "nombre": nombre,
        "sql": consulta,
        "archivos": archivos,
        "filas": lectura["rows_scanned"] if lectura else 0,
        "duracion_ms": plan["query"]["total_time"] * 1000,
        "plan": {
            "operador": lectura["name"] if lectura else "EMPTY_RESULT",
            "filtro": metadatos.get("Filters"),
        },
    }


def inventario(conexion, snapshot: int) -> list[dict]:
    filas = conexion.execute("""
        WITH cobertura AS (
            SELECT filename, min(dof) AS primero, max(dof) AS ultimo, count(*) AS filas,
                   string_agg(DISTINCT origen || ' → ' || destino, ', ' ORDER BY origen || ' → ' || destino) AS ruta
            FROM lago.vuelos
            GROUP BY filename
        )
        SELECT data_file, data_file_size_bytes, primero, ultimo, filas, ruta
        FROM ducklake_list_files('lago', 'vuelos', snapshot_version => ?)
        JOIN cobertura ON filename = data_file
        GROUP BY ALL
        ORDER BY primero, ruta, data_file
    """, [snapshot]).fetchall()
    return [
        {"nombre": Path(archivo).name, "bytes": bytes_, "primero": primero.isoformat(),
         "ultimo": ultimo.isoformat(), "filas": cantidad, "ruta": ruta}
        for archivo, bytes_, primero, ultimo, cantidad, ruta in filas
    ]


def modelo_snapshot(datos: Path, snapshot: int) -> dict:
    tablas = []
    with duckdb.connect() as conexion:
        conectar(conexion, datos, snapshot)
        inicio, fin, rutas = conexion.execute("""
            SELECT min(dof)::VARCHAR, max(dof)::VARCHAR, count(DISTINCT (origen, destino))
            FROM lago.vuelos
        """).fetchone()
        for tabla in ("identidad", "lotes", *TABLAS):
            columnas = conexion.execute(f"DESCRIBE lago.{tabla}").fetchall()
            filas, = conexion.execute(f"SELECT count(*) FROM lago.{tabla}").fetchone()
            parquet, = conexion.execute("""
                SELECT count(DISTINCT data_file)
                FROM ducklake_list_files('lago', ?, snapshot_version => ?)
            """, [tabla, snapshot]).fetchone()
            tablas.append({
                "nombre": tabla,
                "filas": filas,
                "parquet": parquet,
                "columnas": [{"nombre": nombre, "tipo": tipo} for nombre, tipo, *_ in columnas],
            })
    return {"snapshot": snapshot, "cobertura": {"inicio": inicio, "fin": fin, "rutas": rutas}, "tablas": tablas}


def perfil(datos: Path, snapshot: int, meses: list[str], modelos: list[int] | None = None) -> dict:
    ruta = f"{VENTANA_PILOTO.origen}-{VENTANA_PILOTO.destino}"
    consultas = {"todo": CONSULTA}
    for mes in meses:
        ventana = Ventana.mensual(ruta, mes)
        consultas[mes] = CONSULTA + f"\nWHERE dof >= DATE '{ventana.inicio}'\n  AND dof <  DATE '{ventana.fin}'"
    with duckdb.connect() as conexion:
        conectar(conexion, datos, snapshot)
        motor, = conexion.execute("SELECT version()").fetchone()
        catalogo, = conexion.execute("SELECT id_catalogo FROM lago.identidad").fetchone()
        archivos = inventario(conexion, snapshot)
        mediciones = [medir(conexion, nombre, sql) for nombre, sql in consultas.items()]
        if set(mediciones[0]["archivos"]) != {archivo["nombre"] for archivo in archivos}:
            raise ValueError("El inventario y la lectura completa de vuelos no coinciden")
    return {
        "snapshot": snapshot,
        "catalogo": catalogo,
        "motor": motor,
        "medido_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "archivos": archivos,
        "consultas": mediciones,
        "modelos": [modelo_snapshot(datos, version) for version in sorted({snapshot, *(modelos or [])})],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Perfila la lectura mensual y el modelo del lago en solo lectura.")
    parser.add_argument("--datos", type=Path, default=Path("data"))
    parser.add_argument("--snapshot", type=int, required=True)
    parser.add_argument("--mes", action="append", required=True, help="Mes local BTS (AAAA-MM). Se puede repetir.")
    parser.add_argument("--modelo-snapshot", type=int, action="append", help="Snapshot adicional del modelo. Se puede repetir.")
    args = parser.parse_args()
    print(json.dumps(perfil(args.datos, args.snapshot, args.mes, args.modelo_snapshot), indent=2))


if __name__ == "__main__":
    main()
