from dataclasses import dataclass
from datetime import date


ZONAS = {
    "ATL": "America/New_York",
    "JFK": "America/New_York",
    "LAX": "America/Los_Angeles",
    "ORD": "America/Chicago",
    "SFO": "America/Los_Angeles",
}


def mes_siguiente(inicio: date) -> date:
    if inicio.month == 12:
        return date(inicio.year + 1, 1, 1)
    return date(inicio.year, inicio.month + 1, 1)


@dataclass(frozen=True)
class Ventana:
    origen: str
    destino: str
    inicio: date
    fin: date

    @classmethod
    def mensual(cls, ruta: str, mes: str) -> "Ventana":
        origen, _, destino = ruta.strip().upper().partition("-")
        if origen == destino or origen not in ZONAS or destino not in ZONAS:
            raise ValueError(f"Indica una ruta dirigida entre aeropuertos admitidos: {', '.join(ZONAS)}")
        try:
            inicio = date.fromisoformat(mes + "-01")
            return cls(origen, destino, inicio, mes_siguiente(inicio))
        except ValueError as error:
            raise ValueError("Indica el mes como AAAA-MM") from error

    @property
    def clave(self) -> tuple[str, str, date, date]:
        return self.origen, self.destino, self.inicio, self.fin


VENTANA_PILOTO = Ventana("JFK", "LAX", date(2026, 9, 17), date(2026, 9, 27))
FECHAS_PAR = (date(2026, 9, 18), date(2026, 9, 25))


def incluye_par_piloto(ventana: Ventana) -> bool:
    return (
        ventana.clave[:2] == VENTANA_PILOTO.clave[:2]
        and ventana.inicio <= FECHAS_PAR[0] <= FECHAS_PAR[1] < ventana.fin
    )
