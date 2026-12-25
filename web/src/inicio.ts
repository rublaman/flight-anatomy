import "@fontsource-variable/instrument-sans";
import "./estilo.css";
import "./inicio.css";
import "./inicio-datos";
import { montarGuia } from "./guia";
import { montarTema } from "./tema";
import { elemento, nodo } from "./formato";
import { vuelos } from "./dl752";
import { reloj as horaHito, tramos as nombresTramos } from "./rastro";
import { iconoGuia } from "./iconos-guia";

montarGuia();
montarTema();

const reloj = elemento<HTMLInputElement>("minutero");
const mando = elemento<HTMLButtonElement>("reproducir");
const barras = elemento("barras");
const marcaTiempo = nodo("div", undefined, "marca-tiempo");
marcaTiempo.append(iconoGuia("avion"));
barras.append(marcaTiempo);
elemento("ir-reloj").prepend(iconoGuia("reloj"));
const lectura = elemento("lectura");
const estados = ["En JFK", "En el aire", "En LAX", "En puerta"];
const filas = vuelos.map(({ dia, tiempos }, i) => {
  const [, despegue, aterrizaje, total] = tiempos.map(t => (t - tiempos[0]) / 60_000);
  const marca = i ? "marca-b" : "marca-a";
  const nombre = (i ? "B · " : "A · ") + dia + " sept";
  const fila = nodo("div", undefined, "franja " + marca);
  const titulo = nodo("strong", nombre);
  const pista = nodo("div", undefined, "pista");
  const estado = nodo("span");
  titulo.append(estado);
  const tramos = [despegue, aterrizaje - despegue, total - aterrizaje];
  tramos.forEach((minutos, j) => {
    const tramo = nodo("i");
    tramo.style.flex = String(minutos);
    if (j === 1) tramo.append(nodo("span", minutos + " min en el aire"));
    else if (minutos > 70) tramo.append(nodo("span", minutos + " min"));
    tramo.setAttribute("aria-hidden", "true");
    pista.append(tramo);
  });
  pista.append(nodo("span", "Antes de despegar, en el aire y tras aterrizar, " + tramos.join(", ") + " minutos.", "sr-only"));
  fila.append(titulo, pista, nodo("b", total + " min"));
  barras.append(fila);

  const salida = nodo("tr", undefined, marca);
  const fecha = nodo("th", nombre);
  fecha.scope = "row";
  salida.append(fecha, nodo("td", horaHito(tiempos[0], 0, false).hora),
    nodo("td", horaHito(tiempos[1], 1, false).hora), nodo("td", despegue + " min"));
  elemento("salidas").append(salida);
  return { estado, pista, despegue, aterrizaje, total, tramos };
});
const [a, b] = filas;
const campos = ["salida", "despegue", "aterrizaje", "llegada"];
function compararTramo(nombre: string, calculo: string, primero: number, segundo: number) {
  const fila = nodo("tr");
  const titulo = nodo("th", nombre);
  titulo.scope = "row";
  titulo.append(nodo("code", calculo));
  const diferencia = segundo - primero;
  fila.append(titulo, nodo("td", String(primero), "marca-a"), nodo("td", String(segundo), "marca-b"),
    nodo("td", diferencia.toLocaleString("es-ES", { signDisplay: "exceptZero" }).replace("-", "−")));
  return fila;
}
nombresTramos.forEach((nombre, i) => {
  elemento("fases-portada").append(compararTramo(nombre, campos[i + 1] + " − " + campos[i], a.tramos[i], b.tramos[i]));
});
elemento("total-portada").append(compararTramo("Puerta a puerta", "llegada − salida", a.total, b.total));
elemento("resta-salida").textContent = `${b.despegue} − ${a.despegue} = ${b.despegue - a.despegue} min`;
reloj.max = String(b.total);
a.pista.style.width = 100 * a.total / b.total + "%";

const momentos: [number, string][] = [
  [0, "Los dos aviones están en tierra. El primer despegue llega en el minuto " + a.despegue + "."],
  [a.despegue, "El día 18 ya está en el aire. El día 25 sigue en tierra en JFK. Al despegar habrá pasado 92 minutos más en tierra que el viernes anterior."],
  [b.despegue, "Los dos están en el aire. Este tramo dura 299 minutos el primer viernes y 306 el segundo. La diferencia aumenta otros 7 minutos."],
  [a.aterrizaje, "El vuelo del 18 ya ha aterrizado en Los Ángeles. Tardará 10 minutos en llegar a la puerta."],
  [a.total, "El día 18 el avión ya está en la puerta de LAX. El vuelo del 25 sigue en el aire."],
  [b.aterrizaje, "El vuelo del 25 ya ha aterrizado. En los últimos 8 minutos recupera 2 respecto al primer viernes."],
  [b.total, "El segundo viaje duró 97 minutos más (92 + 7 − 2). Llegó 49 minutos tarde respecto al horario previsto."],
];
// Reservar la altura del mensaje más largo evita que el control se mueva al arrastrar.
const mensaje = nodo("span");
lectura.append(mensaje, ...momentos.map(([, texto]) => nodo("span", texto)));
let fotograma = 0;
function pintar() {
  const minuto = reloj.valueAsNumber;
  const texto = minuto + " min";
  elemento("minuto").textContent = texto;
  barras.style.setProperty("--instante", 100 * minuto / b.total + "%");
  const nombres = filas.map(({ estado, despegue, aterrizaje, total }) => {
    const fase = [despegue, aterrizaje, total].filter(t => t <= minuto).length;
    if (estado.textContent !== estados[fase]) estado.textContent = estados[fase];
    return estados[fase];
  });
  reloj.setAttribute("aria-valuetext", texto + ". Día 18, " + nombres[0] + ". Día 25, " + nombres[1]);
  const explicacion = momentos.filter(([desde]) => desde <= minuto).at(-1)![1];
  if (mensaje.textContent !== explicacion) mensaje.textContent = explicacion;
}

function pausar() {
  cancelAnimationFrame(fotograma);
  fotograma = 0;
  delete mando.dataset.reproduccion;
  mando.textContent = reloj.valueAsNumber === b.total ? "Repetir" : "Reproducir";
}
mando.addEventListener("click", () => {
  if (fotograma) return pausar();
  if (reloj.valueAsNumber === b.total) reloj.value = "0";
  const inicial = reloj.valueAsNumber;
  const inicio = performance.now();
  mando.dataset.reproduccion = "reproduciendo";
  mando.textContent = "Pausar";
  function avanzar(ahora: number) {
    const nuevo = Math.min(b.total, inicial + Math.max(0, Math.floor((ahora - inicio) / 55)));
    if (nuevo !== reloj.valueAsNumber) {
      reloj.valueAsNumber = nuevo;
      pintar();
    }
    if (nuevo === b.total) pausar();
    else fotograma = requestAnimationFrame(avanzar);
  }
  pintar();
  fotograma = requestAnimationFrame(avanzar);
});
reloj.addEventListener("input", () => { pausar(); pintar(); });
elemento("ir-reloj").addEventListener("click", () => {
  reloj.value = reloj.defaultValue;
  pausar();
  pintar();
});
document.addEventListener("visibilitychange", () => { if (document.hidden) pausar(); });
pintar();
