import { trad } from "../../idioma";
import { vuelos } from "../../vuelos/dl752";
import { elemento, nodo } from "../../ui/formato";
import { campos, minutos, reloj, tramoInicial } from "../../vuelos/rastro";
import { icono } from "../../vuelos/iconos";

const hitos = [trad("JFK gate", "Puerta JFK"), trad("JFK takeoff", "Despegue JFK"), trad("LAX landing", "Aterrizaje LAX"), trad("LAX gate", "Puerta LAX")];
const preguntas = [trad("How long from gate to takeoff?", "¿Cuánto tardó en despegar?"), trad("How long was the flight in the air?", "¿Cuánto duró el vuelo en el aire?"), trad("How long did it take to reach the gate?", "¿Cuánto tardó en llegar a la puerta?")];

function extremo(t: number, j: number, utc: boolean) {
  const local = reloj(t, j, false);
  const universal = reloj(t, j, true);
  const bloque = nodo("div", undefined, "extremo");
  const principal = utc ? universal : local;
  const otro = utc ? local : universal;
  const hora = nodo("div", undefined, "hora-principal");
  hora.append(nodo("strong", principal.hora), nodo("small", principal.dia + trad(" Sep ", " sep ") + (utc ? "UTC" : "local")));
  bloque.append(
    nodo("span", hitos[j]),
    nodo("code", campos[j] + " " + local.hora.replace(":", "")),
    hora,
    nodo("small", otro.dia + trad(" Sep · ", " sep · ") + otro.hora + (utc ? " local" : " UTC")),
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
        nodo("b", (i ? "B · " : "A · ") + dia + trad(" Sep", " sep")),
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
      nodo("span", trad("On Sep 25, ", "El día 25, ") + fin + " − " + inicio + (comun ? " UTC" : "") + " = " + b + " min. " + [
        trad("This phase accounts for 92 of the 97 extra minutes. The timestamps alone can’t tell us why.", "Aquí se acumularon 92 de los 97 minutos extra. Las horas por sí solas no explican la causa."),
        trad("JFK and LAX are in different time zones, so we use UTC. On September 25, DL752 spent 7 more minutes in the air.", "Usamos UTC porque JFK y LAX tienen horas locales distintas. El vuelo duró 7 minutos más en el aire."),
        trad("The negative sign means the plane made up 2 minutes on the way to the gate at LAX.", "El signo negativo indica que el avión recuperó 2 minutos de camino a la puerta de LAX."),
      ][fase]),
    );
    enlace.textContent = trad("Trace the ", "Rastrear los ") + b + trad(" min in Architecture", " min en Arquitectura");
    const destino = new URL(enlace.href);
    destino.searchParams.set("tramo", String(fase));
    if (utc.checked) destino.searchParams.set("utc", "1");
    else destino.searchParams.delete("utc");
    enlace.href = destino.href;

    elemento("control-bts").textContent = ["TaxiOut", "AirTime", "TaxiIn"][fase];
    elemento("horarios-nota").textContent = utc.checked ? trad("UTC timestamps", "Instantes en UTC") : trad("Local time at each airport", "Hora local de cada aeropuerto");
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
        celda.append(nodo("small", dia + trad(" Sep", " sep")));
        fila.append(celda);
      });
      return fila;
    }));
    elemento("lectura-tramo").textContent = [
      trad("Both flights were scheduled to depart at 20:35. On Sep 25, the aircraft departed from the gate two minutes early.", "Ambos vuelos tenían prevista la salida a las 20:35. El día 25 el avión salió de la puerta dos minutos antes."),
      trad("Subtracting local times directly would shorten the flight by three hours.", "Restar directamente las horas locales recortaría el vuelo en tres horas."),
      trad("The September 25 flight reached the gate at 00:32 on Saturday, 49 minutes late.", "El día 25 llegó a la puerta a las 00:32 del sábado, 49 minutos después de lo previsto."),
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
