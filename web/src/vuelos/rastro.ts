export const campos = ["DepTime", "WheelsOff", "WheelsOn", "ArrTime"];
export const tramos = ["Antes de despegar", "En el aire", "Tras aterrizar"];

export function tramoInicial() {
  const indice = Number(new URLSearchParams(location.search).get("tramo"));
  return Number.isInteger(indice) && indice >= 0 && indice < tramos.length ? indice : 0;
}

// Los instantes de dl752.csv ya están en UTC y tienen precisión de minuto.
export function reloj(t: number, j: number, utc: boolean) {
  const zona = utc ? "UTC" : j < 2 ? "America/New_York" : "America/Los_Angeles";
  const partes = new Intl.DateTimeFormat("es-ES", {
    timeZone: zona, day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(t);
  const valor = (tipo: string) => partes.find(p => p.type === tipo)!.value;
  return { hora: valor("hour") + ":" + valor("minute"), dia: valor("day") };
}

export function minutos(tiempos: number[], fase: number) {
  return (tiempos[fase + 1] - tiempos[fase]) / 60_000;
}
