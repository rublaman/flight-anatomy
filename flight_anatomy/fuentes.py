import csv
import hashlib
import json
import shutil
from contextlib import contextmanager
from dataclasses import asdict, dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile, TemporaryDirectory
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zipfile import ZipFile

from flight_anatomy.rutas import VENTANA_PILOTO, Ventana, mes_siguiente


PILOTO = ("DL", "752", "N833MH")
DIAS_TRAZA = (date(2026, 9, 19), date(2026, 9, 26))
IEM = "https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py"


@dataclass(frozen=True)
class Fuente:
    tipo: str
    nombre: str
    url: str
    inicio_inclusivo: str
    fin_exclusivo: str
    atribucion: str
    licencia: str | None = None


@dataclass(frozen=True)
class Entrada:
    fuente: Fuente
    archivo: Path
    sha256: str

    def inventario(self) -> dict:
        return {**asdict(self.fuente), "sha256": self.sha256, "bytes": self.archivo.stat().st_size}


def fuente_bts(ventana: Ventana) -> Fuente:
    inicio = ventana.inicio.replace(day=1)
    return Fuente(
        "bts", f"bts-{inicio:%Y-%m}.zip",
        "https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_"
        f"{inicio.year}_{inicio.month}.zip",
        inicio.isoformat(), mes_siguiente(inicio).isoformat(),
        "U.S. DOT Bureau of Transportation Statistics (BTS)",
    )

COLUMNAS_BTS = {
    "FlightDate", "Reporting_Airline", "DOT_ID_Reporting_Airline",
    "Flight_Number_Reporting_Airline", "Tail_Number", "Origin", "Dest",
    "CRSDepTime", "CRSArrTime", "CRSElapsedTime", "DepTime", "WheelsOff", "WheelsOn",
    "ArrTime", "DepDelay", "ArrDelay", "Cancelled", "Diverted", "TaxiOut", "AirTime",
    "TaxiIn", "ActualElapsedTime", "WeatherDelay", "NASDelay", "CarrierDelay", "LateAircraftDelay",
    "FirstDepTime", "TotalAddGTime", "LongestAddGTime",
}
COLUMNAS_METAR = {
    "station", "valid", "drct", "sknt", "gust", "vsby", "wxcodes", "metar",
    *(f"skyc{i}" for i in range(1, 5)), *(f"skyl{i}" for i in range(1, 5)),
}


def huella(archivo: Path) -> str:
    with archivo.open("rb") as datos:
        return hashlib.file_digest(datos, "sha256").hexdigest()


def json_estable(valor: object) -> str:
    return json.dumps(valor, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def original_archivado(datos: Path, fuente: Fuente) -> Entrada | None:
    directorio = datos / "raw" / fuente.tipo / fuente.nombre
    extension = Path(fuente.nombre).suffix
    copias = sorted(directorio.glob(f"*{extension}"))
    if len(copias) > 1:
        raise ValueError(f"{fuente.nombre}: indica el original que quieres utilizar")
    if not copias:
        return None
    archivo = copias[0]
    sha = huella(archivo)
    if sha != archivo.stem:
        raise ValueError(f"SHA-256 incorrecto: {archivo}")
    return Entrada(fuente, archivo, sha)


def original(datos: Path, fuente: Fuente, importado: Path | None = None) -> Entrada:
    if importado is None and (archivado := original_archivado(datos, fuente)):
        return archivado
    directorio = datos / "raw" / fuente.tipo / fuente.nombre
    extension = Path(fuente.nombre).suffix
    directorio.mkdir(parents=True, exist_ok=True)
    temporal = None
    try:
        with NamedTemporaryFile(dir=directorio, suffix=".part", delete=False) as salida:
            temporal = Path(salida.name)
            if importado is not None:
                with importado.open("rb") as lectura:
                    shutil.copyfileobj(lectura, salida)
            else:
                solicitud = Request(fuente.url, headers={"Accept-Encoding": "identity"})
                with urlopen(solicitud, timeout=60) as respuesta:
                    if respuesta.status != 200:
                        raise ValueError(f"{fuente.nombre}: HTTP {respuesta.status}")
                    shutil.copyfileobj(respuesta, salida, 1024 * 1024)
                    longitud = respuesta.headers.get("Content-Length")
                    if longitud is not None and salida.tell() != int(longitud):
                        raise ValueError(f"{fuente.nombre}: descarga incompleta")
        sha = huella(temporal)
        archivo = directorio / f"{sha}{extension}"
        if archivo.exists() and huella(archivo) != sha:
            raise ValueError(f"SHA-256 incorrecto: {archivo}")
        if not archivo.exists():
            temporal.replace(archivo)
        return Entrada(fuente, archivo, sha)
    finally:
        if temporal is not None:
            temporal.unlink(missing_ok=True)


def validar_csv(archivo: Path, esperadas: set[str]) -> None:
    with archivo.open(encoding="utf-8-sig", newline="") as datos:
        columnas = next(csv.reader(datos), [])
    faltantes = esperadas.difference(columnas)
    if faltantes:
        raise ValueError(f"{archivo.name}: faltan columnas {', '.join(sorted(faltantes))}")


@contextmanager
def extraer_bts(entrada: Entrada):
    with TemporaryDirectory(prefix="flight-anatomy-bts-") as temporal:
        archivo = Path(temporal) / "bts.csv"
        with ZipFile(entrada.archivo) as zip:
            miembros = [n for n in zip.namelist() if n.lower().endswith(".csv")]
            if len(miembros) != 1:
                raise ValueError("Se esperaba un CSV en el ZIP de BTS")
            with zip.open(miembros[0]) as csv_bts, archivo.open("wb") as salida:
                shutil.copyfileobj(csv_bts, salida, 1024 * 1024)
        validar_csv(archivo, COLUMNAS_BTS)
        yield archivo


def fuente_metar(ventana: Ventana) -> Fuente:
    estaciones = sorted((ventana.origen, ventana.destino))
    inicio = ventana.inicio
    nombre = "metar-piloto.csv"
    if ventana != VENTANA_PILOTO:
        inicio -= timedelta(days=1)
        nombre = f"metar-{'-'.join(estaciones)}-{ventana.inicio:%Y-%m}.csv"
    hasta = ventana.fin + timedelta(days=2)
    parametros = [
        *(("station", estacion) for estacion in estaciones), ("data", "all"), ("tz", "Etc/UTC"),
        ("format", "onlycomma"), ("missing", "empty"), ("trace", "empty"),
        ("report_type", "3"), ("report_type", "4"),
    ]
    for lado, fecha in (("1", inicio), ("2", hasta)):
        parametros.extend((
            (f"year{lado}", fecha.year), (f"month{lado}", fecha.month), (f"day{lado}", fecha.day),
        ))
    return Fuente("metar", nombre, f"{IEM}?{urlencode(parametros)}",
                  f"{inicio}T00:00:00Z", f"{hasta}T00:00:00Z", "Iowa Environmental Mesonet (IEM)")


def metar_importado(archivo: Path) -> Fuente:
    validar_csv(archivo, COLUMNAS_METAR)
    with archivo.open(encoding="utf-8-sig", newline="") as datos:
        instantes = [
            datetime.fromisoformat(fila["valid"]).replace(tzinfo=timezone.utc)
            for fila in csv.DictReader(datos) if fila["valid"]
        ]
    if not instantes:
        raise ValueError(f"{archivo.name}: el CSV METAR está vacío")
    return Fuente("metar", archivo.name, IEM, min(instantes).isoformat(),
                  (max(instantes) + timedelta(minutes=1)).isoformat(), "Iowa Environmental Mesonet (IEM)")


def fuente_traza(dia: date) -> Fuente:
    tag = f"v{dia:%Y.%m.%d}-planes-readsb-prod-0"
    return Fuente(
        "adsb", f"DL752-traza-nativa-{dia}.json",
        f"https://github.com/adsblol/globe_history_2026/releases/tag/{tag}",
        f"{dia}T00:00:00Z", f"{dia + timedelta(days=1)}T00:00:00Z", "adsb.lol", "ODbL 1.0",
    )
