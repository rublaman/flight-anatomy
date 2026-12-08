import hashlib
import os
from dataclasses import dataclass
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import Request, urlopen

import duckdb

VERSION_OPDI = "v0.0.2"
URL_BASE = "https://www.eurocontrol.int/performance/data/download/OPDI/v002"
ATRIBUCION = ("EUROCONTROL OPDI", "OpenSky Network")
TAMANO_BLOQUE = 1024 * 1024

COLUMNAS_REQUERIDAS = {
    "flight_list": {
        "id": "BIGINT",
        "icao24": "VARCHAR",
        "flt_id": "VARCHAR",
        "dof": "VARCHAR",
        "adep": "VARCHAR",
        "ades": "VARCHAR",
        "first_seen": "VARCHAR",
        "last_seen": "VARCHAR",
    },
    "flight_events": {
        "id": "BIGINT",
        "flight_id": "BIGINT",
        "type": "VARCHAR",
        "event_time": "VARCHAR",
        "latitude": "DOUBLE",
        "longitude": "DOUBLE",
        "source": "VARCHAR",
        "version": "VARCHAR",
        "info": "VARCHAR",
    },
}


@dataclass(frozen=True)
class Fuente:
    tipo: str
    nombre: str
    inicio: str
    fin_exclusivo: str

    @property
    def url(self) -> str:
        return f"{URL_BASE}/{self.tipo}/{self.nombre}"


def inspeccionar_parquet(
    conexion: duckdb.DuckDBPyConnection, fuente: Fuente, archivo: Path
) -> int:
    columnas = {
        nombre.lower(): tipo
        for nombre, tipo, *_ in conexion.execute(
            "DESCRIBE FROM read_parquet(?)", [str(archivo)]
        ).fetchall()
    }
    diferencias = [
        f"{nombre} ({columnas.get(nombre, 'ausente')}, se esperaba {tipo})"
        for nombre, tipo in COLUMNAS_REQUERIDAS[fuente.tipo].items()
        if columnas.get(nombre) != tipo
    ]
    if diferencias:
        raise ValueError(f"{fuente.nombre}: esquema incompatible: {', '.join(diferencias)}")
    return conexion.execute(
        "SELECT num_rows FROM parquet_file_metadata(?)", [str(archivo)]
    ).fetchone()[0]


def descargar_original(
    conexion: duckdb.DuckDBPyConnection, fuente: Fuente, directorio: Path
) -> tuple[Path, int]:
    solicitud = Request(fuente.url, headers={"Accept-Encoding": "identity"})
    huella = hashlib.sha256()
    tamano = 0
    temporal = None
    try:
        with urlopen(solicitud, timeout=60) as respuesta:
            if respuesta.status != 200:
                raise ValueError(f"{fuente.nombre}: HTTP {respuesta.status}")
            longitud = respuesta.headers.get("Content-Length")
            with NamedTemporaryFile(dir=directorio, suffix=".part", delete=False) as salida:
                temporal = Path(salida.name)
                for bloque in iter(lambda: respuesta.read(TAMANO_BLOQUE), b""):
                    salida.write(bloque)
                    huella.update(bloque)
                    tamano += len(bloque)
        if longitud is not None and tamano != int(longitud):
            raise ValueError(f"{fuente.nombre}: recibidos {tamano} de {longitud} bytes")
        filas = inspeccionar_parquet(conexion, fuente, temporal)
        destino = directorio / f"{huella.hexdigest()}.parquet"
        os.replace(temporal, destino)
        return destino, filas
    finally:
        if temporal is not None:
            temporal.unlink(missing_ok=True)


def obtener_original(
    conexion: duckdb.DuckDBPyConnection, fuente: Fuente, datos: Path
) -> dict:
    directorio = datos / "raw" / VERSION_OPDI / fuente.nombre
    directorio.mkdir(parents=True, exist_ok=True)
    archivos = sorted(directorio.glob("*.parquet"))
    if len(archivos) > 1:
        raise ValueError(f"{fuente.nombre}: hay varias huellas en {directorio}")
    if archivos:
        archivo = archivos[0]
        with archivo.open("rb") as entrada:
            sha256 = hashlib.file_digest(entrada, "sha256").hexdigest()
        if sha256 != archivo.stem:
            raise ValueError(f"{fuente.nombre}: SHA-256 incorrecto en {archivo}")
        filas = inspeccionar_parquet(conexion, fuente, archivo)
    else:
        archivo, filas = descargar_original(conexion, fuente, directorio)
    return {
        "tipo": fuente.tipo,
        "url": fuente.url,
        "inicio_inclusivo": fuente.inicio,
        "fin_exclusivo": fuente.fin_exclusivo,
        "sha256": archivo.stem,
        "bytes": archivo.stat().st_size,
        "filas": filas,
        "archivo": archivo.relative_to(datos).as_posix(),
    }
