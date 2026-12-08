import argparse
import json
import sys
from datetime import date
from pathlib import Path
from tempfile import NamedTemporaryFile

import duckdb

from flight_anatomy.opdi import ATRIBUCION, VERSION_OPDI, Fuente, obtener_original

ORIGEN = "LEMD"
DESTINO = "LEBL"
INICIO = date(2026, 9, 17)
FIN = date(2026, 9, 27)
FUENTES = (
    Fuente("flight_list", "flight_list_202609.parquet", "2026-09-01", "2026-10-01"),
    Fuente("flight_events", "flight_events_20260907_20260917.parquet", "2026-09-07", "2026-09-17"),
    Fuente("flight_events", "flight_events_20260917_20260927.parquet", "2026-09-17", "2026-09-27"),
    Fuente("flight_events", "flight_events_20260927_20261007.parquet", "2026-09-27", "2026-10-01"),
)
SQL = Path(__file__).with_name("sql")


def perfilar(
    conexion: duckdb.DuckDBPyConnection, vuelos: Path, eventos: list[Path]
) -> dict:
    conexion.execute(
        (SQL / "vuelos_elegibles.sql").read_text(encoding="utf-8"),
        {
            "archivo": str(vuelos),
            "origen": ORIGEN,
            "destino": DESTINO,
            "inicio": INICIO,
            "fin": FIN,
        },
    )
    resultado = conexion.execute(
        (SQL / "perfil_piloto.sql").read_text(encoding="utf-8"),
        {"archivos": [str(archivo) for archivo in eventos]},
    )
    return dict(zip((columna[0] for columna in resultado.description), resultado.fetchone()))


def generar_informe(datos: Path) -> dict:
    with duckdb.connect() as conexion:
        entradas = [obtener_original(conexion, fuente, datos) for fuente in FUENTES]
        vuelos = next(datos / e["archivo"] for e in entradas if e["tipo"] == "flight_list")
        eventos = [datos / e["archivo"] for e in entradas if e["tipo"] == "flight_events"]
        perfil = perfilar(conexion, vuelos, eventos)
        version_motor = conexion.execute("SELECT version()").fetchone()[0]
    return {
        "version_opdi": VERSION_OPDI,
        "atribucion": ATRIBUCION,
        "version_duckdb": version_motor,
        "ruta": {"origen": ORIGEN, "destino": DESTINO},
        "ventana_dof": {"inicio_inclusivo": INICIO.isoformat(), "fin_exclusivo": FIN.isoformat()},
        "entradas": entradas,
        **perfil,
    }


def escribir_informe(informe: dict, destino: Path) -> None:
    destino.parent.mkdir(parents=True, exist_ok=True)
    temporal = None
    try:
        with NamedTemporaryFile(
            mode="w", encoding="utf-8", newline="\n",
            dir=destino.parent, suffix=".part", delete=False,
        ) as archivo:
            temporal = Path(archivo.name)
            json.dump(informe, archivo, ensure_ascii=False, indent=2)
            archivo.write("\n")
        temporal.replace(destino)
    finally:
        if temporal is not None:
            temporal.unlink(missing_ok=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="Descarga OPDI y mide los candidatos a hitos del piloto.")
    parser.add_argument("--datos", type=Path, default=Path("data"), help="Directorio de datos locales.")
    args = parser.parse_args()
    destino = args.datos / "pilot" / "perfil.json"
    try:
        informe = generar_informe(args.datos)
        escribir_informe(informe, destino)
    except (OSError, ValueError, duckdb.Error) as error:
        print(f"Error en el piloto: {error}", file=sys.stderr)
        return 1
    print(f"Vuelos elegibles: {informe['vuelos_elegibles']}")
    for recuento in informe["candidatos_por_tipo"]:
        print(f"{recuento['tipo']}: {recuento['vuelos']} vuelos con candidatos")
    print(f"Vuelos con los cuatro tipos de hito: {informe['vuelos_con_los_cuatro_tipos']}")
    print(f"Informe: {destino}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
