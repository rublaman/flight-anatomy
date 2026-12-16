import { vuelos } from "./dl752";
import { elemento, nodo } from "./formato";

function hora(instante: number, zona: string) {
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: zona, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(instante);
}

export function montarHorarios() {
  const utc = elemento<HTMLInputElement>("hora-utc");
  const botones = document.querySelectorAll<HTMLButtonElement>(".tramos button");
  let fase = 0;
  function pintar() {
    const comun = utc.checked || fase === 1;
    elemento("horarios-nota").textContent = fase === 1
      ? "Cada par muestra el mismo instante. En estas fechas, suma 4 horas en Nueva York y 7 en Los Ángeles para pasar a UTC, el reloj común que usamos en la resta. +1 indica el día siguiente al de salida."
      : utc.checked
      ? "UTC es una hora de referencia común. El +1 indica que en UTC ya es el día siguiente. La fecha del vuelo sigue siendo la de Nueva York."
      : "Horas locales de Nueva York y Los Ángeles. +1 indica el día siguiente. Para restar horas de ciudades distintas usamos UTC, una referencia común.";
    const cuenta = elemento("cuenta");
    cuenta.replaceChildren();
    botones.forEach((boton, i) => boton.setAttribute("aria-pressed", String(fase === i)));
    const minutos: number[] = [];
    elemento("horarios-filas").replaceChildren(...vuelos.map(({ dia, tiempos }, i) => {
      const fila = nodo("tr", undefined, i ? "marca-b" : "marca-a");
      const titulo = nodo("th", dia + " sept");
      titulo.scope = "row";
      fila.append(titulo);
      const zonas = tiempos.map((_, j) => utc.checked ? "UTC" : j < 2 ? "America/New_York" : "America/Los_Angeles");
      tiempos.forEach((t, j) => {
        const zona = zonas[j];
        const celda = nodo("td", hora(t, zona));
        const fecha = new Intl.DateTimeFormat("es-ES", { timeZone: zona, day: "2-digit" }).format(t);
        if (fecha !== dia) celda.append(nodo("sup", "+1"));
        if (j === fase || j === fase + 1) {
          celda.className = "reloj-activo";
          if (fase === 1) {
            const local = j === 1 ? "America/New_York" : "America/Los_Angeles";
            const ciudad = j === 1 ? "JFK" : "LAX";
            celda.append(nodo("small", utc.checked ? "UTC" : ciudad));
            const otro = utc.checked ? local : "UTC";
            const par = nodo("span", hora(t, otro));
            if (new Intl.DateTimeFormat("es-ES", { timeZone: otro, day: "2-digit" }).format(t) !== dia) {
              par.append(nodo("sup", "+1"));
            }
            par.append(nodo("small", utc.checked ? ciudad : "UTC"));
            celda.append(par);
          }
        }
        fila.append(celda);
      });
      const inicio = tiempos[fase], fin = tiempos[fase + 1];
      const zona = comun ? "UTC" : zonas[fase];
      const valor = (fin - inicio) / 60000;
      minutos.push(valor);
      const resta = nodo("p");
      resta.append(nodo("strong", dia + " sept"), " " + hora(fin, zona) + " − " + hora(inicio, zona)
        + (comun ? " UTC" : "") + " = " + valor + " min");
      cuenta.append(resta);
      return fila;
    }));
    elemento("lectura-tramo").textContent = [
      "El día 25 salió de la puerta dos minutos antes de lo previsto. Después pasó 105 minutos en JFK. Aquí se acumularon 92 de los 97 minutos de diferencia.",
      "Entre Nueva York y Los Ángeles hay tres horas de diferencia en septiembre. Restar las horas locales recortaría el vuelo en 180 minutos. Compara los dos relojes en UTC.",
      "El día 25 llegó a la puerta a las 00:32 del sábado, 49 minutos después de lo previsto. Los 97 minutos comparan la duración de dos viajes distintos.",
    ][fase];
    const delta = minutos[1] - minutos[0];
    cuenta.append(nodo("strong", minutos[1] + " − " + minutos[0] + " = " + (delta < 0 ? "−" : "") + Math.abs(delta) + " min"));
  }
  botones.forEach((boton, i) => boton.addEventListener("click", () => {
    fase = i;
    pintar();
  }));
  utc.addEventListener("change", pintar);
  pintar();
}
