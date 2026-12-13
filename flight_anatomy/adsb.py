import json
from collections import Counter
from dataclasses import dataclass
from datetime import date

import duckdb

from flight_anatomy.fuentes import DIAS_TRAZA, PILOTO, Entrada
from flight_anatomy.rutas import FECHAS_PAR

SEGUNDO_US = 1_000_000
FECHA_VUELO = dict(zip(DIAS_TRAZA, FECHAS_PAR))


@dataclass(frozen=True)
class Punto:
    instante_us: int
    altitud: str | float | None
    velocidad: float | None
    reciente: bool
    indicativo: str


def puntos_validos(entrada: Entrada) -> list[Punto]:
    try:
        traza = json.loads(entrada.archivo.read_bytes())
        if traza["icao"].lower() != "ab649a":
            raise ValueError("La traza no corresponde a N833MH")
        base_us = round(traza["timestamp"] * SEGUNDO_US)
        puntos = [
            Punto(base_us + round(p[0] * SEGUNDO_US), p[3], p[4], not (p[6] & 1),
                  (p[8] or {}).get("flight", "").strip())
            for p in traza["trace"]
        ]
    except (KeyError, IndexError, TypeError, AttributeError) as error:
        raise ValueError(f"{entrada.fuente.nombre}: traza readsb inválida") from error
    if not puntos or any(a.instante_us >= b.instante_us for a, b in zip(puntos, puntos[1:])):
        raise ValueError("Los instantes de la traza deben crecer estrictamente")
    return puntos


def fase_tierra(puntos: list[Punto], inicio: int, fin: int) -> list[tuple]:
    totales = Counter()
    for a, b in zip(puntos, puntos[1:]):
        desde, hasta = max(a.instante_us, inicio), min(b.instante_us, fin)
        if hasta <= desde or b.instante_us - a.instante_us > 30 * SEGUNDO_US:
            continue
        if (
            a.altitud == b.altitud == "ground" and a.reciente and b.reciente
            and a.velocidad is not None and b.velocidad is not None
        ):
            if max(a.velocidad, b.velocidad) <= 2:
                totales["detenido_o_muy_lento"] += hasta - desde
            elif min(a.velocidad, b.velocidad) >= 5:
                totales["en_movimiento"] += hasta - desde
    faltante = fin - inicio - sum(totales.values())
    return [
        ("detenido_o_muy_lento", "estimado", totales["detenido_o_muy_lento"], None, None),
        ("en_movimiento", "estimado", totales["en_movimiento"], None, None),
        ("sin_clasificar", "sin_clasificar", faltante, None, None),
    ]


def fase_aire(puntos: list[Punto], inicio: int, fin: int) -> list[tuple]:
    mantenidos = []
    inicio_nivel = nivel = ultimo = None
    for punto in puntos:
        ts, altitud = punto.instante_us, punto.altitud
        if not inicio <= ts <= fin:
            continue
        candidato = isinstance(altitud, (int, float)) and altitud >= 29000 and punto.reciente
        if inicio_nivel is not None and (
            not candidato or ts - ultimo > 45 * SEGUNDO_US or abs(altitud - nivel) > 250
        ):
            if ultimo - inicio_nivel >= 180 * SEGUNDO_US:
                mantenidos.append((inicio_nivel, ultimo))
            inicio_nivel = nivel = ultimo = None
        if candidato:
            if inicio_nivel is None:
                inicio_nivel, nivel = ts, round(altitud / 100) * 100
            ultimo = ts
    if inicio_nivel is not None and ultimo - inicio_nivel >= 180 * SEGUNDO_US:
        mantenidos.append((inicio_nivel, ultimo))
    if not mantenidos:
        return [("sin_clasificar", "sin_clasificar", fin - inicio, inicio, fin)]
    crucero_inicio, crucero_fin = mantenidos[0][0], mantenidos[-1][1]
    return [
        (subfase, "estimado", derecha - izquierda, izquierda, derecha)
        for subfase, izquierda, derecha in (
            ("ascenso", inicio, crucero_inicio),
            ("crucero", crucero_inicio, crucero_fin),
            ("descenso", crucero_fin, fin),
        )
    ]


def enriquecer(conexion: duckdb.DuckDBPyConnection, trazas: dict[date, Entrada]) -> None:
    for dia, entrada in trazas.items():
        fases = conexion.execute("""
            SELECT d.id_vuelo, d.fase, inicio.instante_utc_us, fin.instante_utc_us
            FROM piloto_vuelos v JOIN piloto_duraciones d USING (id_vuelo)
            JOIN piloto_hitos inicio ON inicio.id_vuelo = d.id_vuelo AND inicio.tipo_hito = d.hito_inicio
            JOIN piloto_hitos fin ON fin.id_vuelo = d.id_vuelo AND fin.tipo_hito = d.hito_fin
            WHERE v.dof = ? AND v.aerolinea = ? AND v.numero = ? AND v.matricula = ?
                AND d.estado = 'ok'
        """, [FECHA_VUELO[dia], *PILOTO]).fetchall()
        if len(fases) != 3 or len({fase[0] for fase in fases}) != 1:
            raise ValueError(f"{dia}: la traza requiere un DL752 con las tres fases válidas")
        puntos = puntos_validos(entrada)
        inicio = min(fase[2] for fase in fases)
        fin = max(fase[3] for fase in fases)
        if not any(inicio <= p.instante_us < fin and p.indicativo == "DAL752" for p in puntos):
            raise ValueError(f"{dia}: falta DAL752 en la ventana horaria de la traza")
        for id_vuelo, fase, desde, hasta in fases:
            calcular = fase_aire if fase == "aire" else fase_tierra
            conexion.executemany(
                "INSERT INTO piloto_detalle_adsb VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                [(id_vuelo, fase, *tramo, entrada.sha256) for tramo in calcular(puntos, desde, hasta)],
            )
