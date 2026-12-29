import { vuelos } from "../../vuelos/dl752";
import { elemento, nodo } from "../../ui/formato";
import { campos, minutos, reloj, tramoInicial } from "../../vuelos/rastro";
import { icono } from "../../vuelos/iconos";

const hitos = ["Puerta JFK", "Despegue JFK", "Aterrizaje LAX", "Puerta LAX"];
const preguntas = ["¿Cuánto tardó en despegar?", "¿Cuánto duró el vuelo en el aire?", "¿Cuánto tardó en llegar a la puerta?"];

function extremo(t: number, j: number, utc: boolean) {
  const local = reloj(t, j, false);
  const universal = reloj(t, j, true);
  const bloque = nodo("div", undefined, "extremo");
  const principal = utc ? universal : local;
  const otro = utc ? local : universal;
  const hora = nodo("div", undefined, "hora-principal");
  hora.append(nodo("strong", principal.hora), nodo("small", principal.dia + " sep " + (utc ? "UTC" : "local")));
  bloque.append(
    nodo("span", hitos[j]),
    nodo("code", campos[j] + " " + local.hora.replace(":", "")),
    hora,
    nodo("small", otro.dia + " sep · " + otro.hora + (utc ? " local" : " UTC")),
  );
  return bloque;
}

export function montarHorarios() {
  const utc = elemento<HTMLInputElement>("hora-utc");
  const botones = document.querySelectorAll<HTMLButtonElement>(".tramos button");
  const enlace = elemento<HTMLAnchorElement>("rastrear");
  let fase: number;
  const trayectos = elemento("trayectos");
  botones.forEach((boton, i) => {
    const [a, b] = vuelos.map(v => minutos(v.tiempos, i));
    const delta = b - a;
    const signo = delta > 0 ? "+" : delta < 0 ? "−" : "";
    boton.append(nodo("strong", signo + Math.abs(delta) + " min"));
  });

  function pintar() {
    // La escala cambia con el tramo. Pasar a UTC solo actualiza los relojes.
    const cambiaTramo = trayectos.dataset.tramo !== String(fase);
    trayectos.dataset.tramo = String(fase);
    const valores = vuelos.map(v => minutos(v.tiempos, fase));
    const [a, b] = valores;
    const paso = Math.max(a, b) > 60 ? 60 : 5;
    const escala = Math.ceil(Math.max(a, b) / paso) * paso;
    elemento("titulo-tramo").textContent = preguntas[fase];
    botones.forEach((boton, i) => boton.setAttribute("aria-pressed", String(fase === i)));
    trayectos.replaceChildren(...vuelos.map(({ dia, tiempos }, i) => {
      const fila = nodo("div", undefined, "trayecto " + (i ? "marca-b" : "marca-a"));
      const pista = nodo("div", undefined, "pista-tiempo");
      const barra = nodo("div");
      const tramo = nodo("i");
      tramo.append(icono("avion"));
      if (cambiaTramo) tramo.classList.add("tramo-nuevo");
      tramo.style.width = 100 * valores[i] / escala + "%";
      barra.append(tramo);
      const eje = nodo("div", undefined, "eje-tiempo");
      eje.append(nodo("span", "0"), nodo("span", String(escala / 2)), nodo("span", escala + " min"));
      pista.append(barra, eje);
      pista.setAttribute("aria-hidden", "true");
      fila.append(
        nodo("b", (i ? "B · " : "A · ") + dia + " sep"),
        extremo(tiempos[fase], fase, utc.checked),
        extremo(tiempos[fase + 1], fase + 1, utc.checked),
        pista, nodo("strong", valores[i] + " min"),
      );
      return fila;
    }));
    const delta = b - a;
    const comun = utc.checked || fase === 1;
    const [inicio, fin] = [fase, fase + 1].map(j => reloj(vuelos[1].tiempos[j], j, comun).hora);
    elemento("cuenta").replaceChildren(
      nodo("strong", b + " − " + a + " = " + (delta < 0 ? "−" : "") + Math.abs(delta) + " min"),
      nodo("span", "El día 25, " + fin + " − " + inicio + (comun ? " UTC" : "") + " = " + b + " min. " + [
        "Aquí se acumularon 92 de los 97 minutos extra. Las horas por sí solas no explican la causa.",
        "Usamos UTC porque JFK y LAX tienen horas locales distintas. El vuelo duró 7 minutos más en el aire.",
        "El signo negativo indica que el avión recuperó 2 minutos de camino a la puerta de LAX.",
      ][fase]),
    );
    enlace.textContent = "Rastrear los " + b + " min en Arquitectura";
    const destino = new URL(enlace.href);
    destino.searchParams.set("tramo", String(fase));
    if (utc.checked) destino.searchParams.set("utc", "1");
    else destino.searchParams.delete("utc");
    enlace.href = destino.href;

    elemento("control-bts").textContent = ["TaxiOut", "AirTime", "TaxiIn"][fase];
    elemento("horarios-nota").textContent = utc.checked ? "Instantes en UTC" : "Hora local de cada aeropuerto";
    elemento("horarios-filas").replaceChildren(...campos.map((campo, j) => {
      const fila = nodo("tr");
      const cabecera = nodo("th", hitos[j]);
      cabecera.scope = "row";
      cabecera.append(nodo("code", campo));
      fila.append(cabecera);
      if (j === fase || j === fase + 1) fila.className = "reloj-activo";
      vuelos.forEach(({ tiempos }, i) => {
        const { dia, hora } = reloj(tiempos[j], j, utc.checked);
        const celda = nodo("td", hora, i ? "marca-b" : "marca-a");
        celda.append(nodo("small", dia + " sep"));
        fila.append(celda);
      });
      return fila;
    }));
    elemento("lectura-tramo").textContent = [
      "Ambos vuelos tenían prevista la salida a las 20:35. El día 25 el avión salió de la puerta dos minutos antes.",
      "Restar directamente las horas locales recortaría el vuelo en tres horas.",
      "El día 25 llegó a la puerta a las 00:32 del sábado, 49 minutos después de lo previsto.",
    ][fase];
  }

  function cambiar() {
    const url = new URL(location.href);
    url.searchParams.set("tramo", String(fase));
    if (utc.checked) url.searchParams.set("utc", "1");
    else url.searchParams.delete("utc");
    history.replaceState(history.state, "", url);
    pintar();
  }
  botones.forEach((boton, i) => boton.addEventListener("click", () => {
    fase = i;
    cambiar();
  }));
  utc.addEventListener("change", cambiar);
  function restaurar() {
    fase = tramoInicial();
    utc.checked = new URLSearchParams(location.search).get("utc") === "1";
    pintar();
  }
  window.addEventListener("popstate", restaurar);
  restaurar();
  return restaurar;
}
