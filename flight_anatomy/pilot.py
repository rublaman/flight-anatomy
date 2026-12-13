import argparse
import hashlib
import json
import sys
from datetime import date
from pathlib import Path
from zipfile import BadZipFile

import duckdb

from flight_anatomy import adsb
from flight_anatomy.exportar import exportar
from flight_anatomy.fuentes import (
    DIAS_TRAZA, extraer_bts, fuente_bts, fuente_metar, fuente_traza, json_estable,
    metar_importado, original, original_archivado,
)
from flight_anatomy.lago import publicar
from flight_anatomy.modelo import SQL, preparar
from flight_anatomy.rutas import VENTANA_PILOTO, ZONAS, Ventana, incluye_par_piloto


VENTANA_PREDETERMINADA = Ventana.mensual(
    f"{VENTANA_PILOTO.origen}-{VENTANA_PILOTO.destino}", VENTANA_PILOTO.inicio.strftime("%Y-%m"),
)


def revision_reglas() -> str:
    directorio = Path(__file__).parent
    rutas = [directorio / nombre for nombre in ("adsb.py", "fuentes.py", "modelo.py", "rutas.py")]
    rutas.extend(SQL / nombre for nombre in ("bts_relojes.sql", "bts_preparar.sql", "bts_modelo.sql", "metar.sql"))
    huella = hashlib.sha256()
    for archivo in sorted(rutas):
        contenido = archivo.read_text(encoding="utf-8")
        huella.update(archivo.name.encode("utf-8") + b"\0" + contenido.encode("utf-8") + b"\0")
    return huella.hexdigest()


def cargar(
    datos: Path, bts: Path | None, metar: list[Path] | None, trazas: dict[date, Path] | None,
    ventana: Ventana = VENTANA_PILOTO,
) -> dict:
    dias_traza = DIAS_TRAZA if incluye_par_piloto(ventana) else ()
    if trazas and not trazas.keys() <= set(dias_traza):
        raise ValueError("Las trazas archivadas corresponden al par DL752 de JFK–LAX de septiembre de 2026")
    entrada_bts = original(datos, fuente_bts(ventana), bts)
    entradas_meteo = (
        [original(datos, fuente_metar(ventana))] if metar is None
        else [original(datos, metar_importado(archivo), archivo) for archivo in metar]
    )
    if trazas is None:
        entradas_traza = {
            dia: archivada for dia in dias_traza
            if (archivada := original_archivado(datos, fuente_traza(dia)))
        }
    else:
        entradas_traza = {
            dia: original(datos, fuente_traza(dia), archivo)
            for dia, archivo in sorted(trazas.items())
        }
    entradas = [entrada_bts, *entradas_meteo, *entradas_traza.values()]
    # El orden de los argumentos y repetir la misma entrada no alteran la identidad del lote.
    fuentes = [json.loads(valor) for valor in sorted({json_estable(e.inventario()) for e in entradas})]
    reglas = revision_reglas()
    identidad = json_estable([
        ventana.origen, ventana.destino, ventana.inicio.isoformat(), ventana.fin.isoformat(),
        ZONAS[ventana.origen], ZONAS[ventana.destino], reglas, fuentes,
    ])
    id_lote = hashlib.sha256(identidad.encode("utf-8")).hexdigest()
    with extraer_bts(entrada_bts) as csv_bts, duckdb.connect() as conexion:
        preparar(conexion, csv_bts, entradas_meteo, ventana)
        adsb.enriquecer(conexion, entradas_traza)
        return publicar(conexion, datos, id_lote, reglas, fuentes, ventana)


def argumento_traza(valor: str) -> tuple[date, Path]:
    try:
        dia_texto, archivo = valor.split("=", 1)
        dia = date.fromisoformat(dia_texto)
    except ValueError as error:
        raise argparse.ArgumentTypeError("Usa AAAA-MM-DD=archivo.json") from error
    if dia not in DIAS_TRAZA or not archivo:
        raise argparse.ArgumentTypeError("El piloto admite trazas de los días UTC 2026-09-19 y 2026-09-26")
    return dia, Path(archivo)


def main() -> int:
    parser = argparse.ArgumentParser(description="Carga y exportación de vuelos BTS por ruta dirigida y mes.")
    comandos = parser.add_subparsers(dest="comando", required=True)
    ingesta = comandos.add_parser(
        "cargar", help="Prepara y confirma una ventana en DuckLake. Por defecto, JFK-LAX 2026-09.",
    )
    ingesta.add_argument("--datos", type=Path, default=Path("data"), help="Directorio de datos locales.")
    ingesta.add_argument("--bts", type=Path, help="ZIP original de BTS para importar.")
    opciones_metar = ingesta.add_mutually_exclusive_group()
    opciones_metar.add_argument("--metar", action="append", type=Path, help="CSV IEM en UTC. Se puede repetir.")
    opciones_metar.add_argument("--sin-metar", action="store_true", help="Carga el lote sin contexto METAR.")
    opciones_adsb = ingesta.add_mutually_exclusive_group()
    opciones_adsb.add_argument("--traza", type=argumento_traza, action="append",
                              help="Traza nativa de adsb.lol en formato AAAA-MM-DD=archivo.json.")
    opciones_adsb.add_argument("--sin-adsb", action="store_true", help="Carga el lote sin estimaciones ADS-B.")
    entrega = comandos.add_parser("exportar", help="Genera una entrega local desde un snapshot fijo.")
    entrega.add_argument("--datos", type=Path, default=Path("data"), help="Directorio de datos locales.")
    entrega.add_argument("--snapshot", type=int, required=True, help="ID de snapshot confirmado en DuckLake.")
    for comando in (ingesta, entrega):
        comando.add_argument("--ruta", help="Ruta dirigida con formato JFK-LAX.")
        comando.add_argument("--mes", help="Mes por fecha local BTS, en formato AAAA-MM.")
    args = parser.parse_args()
    try:
        if (args.ruta is None) != (args.mes is None):
            raise ValueError("Indica --ruta y --mes juntos")
        ventana = Ventana.mensual(args.ruta, args.mes) if args.ruta is not None else None
        if args.comando == "exportar":
            print(exportar(args.datos, args.snapshot, ventana))
        else:
            trazas = {} if args.sin_adsb else (dict(args.traza) if args.traza else None)
            if args.traza and len(trazas) != len(args.traza):
                raise ValueError("Indica una sola traza por fecha UTC")
            metar = [] if args.sin_metar else args.metar
            print(json.dumps(cargar(
                args.datos, args.bts, metar, trazas, ventana or VENTANA_PREDETERMINADA,
            ), ensure_ascii=False))
    except (OSError, ValueError, BadZipFile, duckdb.Error) as error:
        print(f"Error en el piloto: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
