import { trad, ingles, regionIdioma } from "../../idioma";
import "@fontsource-variable/instrument-sans";
import "../../estilos/estilo.css";
import "./inicio.css";
import "./inicio-datos";
import { montarGuia } from "../../navegacion/guia";
import { montarTema } from "../../navegacion/tema";
import { elemento, nodo } from "../../ui/formato";
import { vuelos } from "../../vuelos/dl752";
import { reloj as horaHito, tramos as nombresTramos } from "../../vuelos/rastro";
import { iconoGuia } from "../../navegacion/iconos-guia";
import "../../estilos/tema-motherduck.css";

montarGuia();
montarTema();

const reloj = elemento<HTMLInputElement>("minutero");
const mando = elemento<HTMLButtonElement>("reproducir");
const barras = elemento("barras");
const marcaTiempo = nodo("div", undefined, "marca-tiempo");
marcaTiempo.append(iconoGuia("avion"));
barras.append(marcaTiempo);
elemento("ir-reloj").prepend(iconoGuia("reloj"));
document.querySelector(".ruta-avion")!.append(iconoGuia("avion"));
const anterior = elemento<HTMLButtonElement>("anterior-hito");
const siguiente = elemento<HTMLButtonElement>("siguiente-hito");
const volver80 = elemento<HTMLButtonElement>("volver-80");
anterior.prepend(iconoGuia("salto"));
siguiente.append(iconoGuia("salto"));
const lectura = elemento("lectura");
const estados = [trad("At JFK", "En JFK"), trad("In the air", "En el aire"), trad("At LAX", "En LAX"), trad("At the gate", "En puerta")];
const filas = vuelos.map(({ dia, tiempos }, i) => {
  const [, despegue, aterrizaje, total] = tiempos.map(t => (t - tiempos[0]) / 60_000);
  const marca = i ? "marca-b" : "marca-a";
  const nombre = (i ? "B · " : "A · ") + dia + trad(" Sep", " sep");
  const fila = nodo("div", undefined, "franja " + marca);
  const titulo = nodo("strong", nombre);
  const pista = nodo("div", undefined, "pista");
  const estado = nodo("span");
  titulo.append(estado);
  const tramos = [despegue, aterrizaje - despegue, total - aterrizaje];
  tramos.forEach((minutos, j) => {
    const tramo = nodo("i");
    tramo.style.flex = String(minutos);
    if (j === 1) tramo.append(nodo("span", minutos + trad(" min in the air", " min en el aire")));
    else if (minutos > 70) tramo.append(nodo("span", minutos + " min"));
    tramo.setAttribute("aria-hidden", "true");
    pista.append(tramo);
  });
  pista.append(nodo("span", trad("Before takeoff, in the air and after landing, ", "Antes de despegar, en el aire y tras aterrizar, ") + tramos.join(", ") + trad(" minutes.", " minutos."), "sr-only"));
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
    nodo("td", diferencia.toLocaleString(regionIdioma, { signDisplay: "exceptZero" }).replace("-", "−")));
  return fila;
}
nombresTramos.forEach((nombre, i) => {
  elemento("fases-portada").append(compararTramo(nombre, campos[i + 1] + " − " + campos[i], a.tramos[i], b.tramos[i]));
});
elemento("total-portada").append(compararTramo(trad("Gate to gate", "Puerta a puerta"), "llegada − salida", a.total, b.total));
elemento("resta-salida").textContent = `${b.despegue} − ${a.despegue} = ${b.despegue - a.despegue} min`;
reloj.max = String(b.total);
a.pista.style.width = 100 * a.total / b.total + "%";

const momentos: [number, string][] = [
  [0, trad("Both planes have left the gate. The September 18 flight takes off at minute ", "Los dos aviones han dejado la puerta. El del día 18 despega en el minuto ") + a.despegue + "."],
  [a.despegue, trad("The September 18 flight is airborne. The September 25 flight stays at JFK until minute ", "El avión del 18 ya ha despegado. El del 25 sigue en JFK hasta el minuto ") + b.despegue + "."],
  [b.despegue, trad("Both planes are airborne. On September 25 it took ", "Ambos están en el aire. El vuelo del 25 ha tardado ") + (b.despegue - a.despegue) + trad(" more minutes to take off.", " minutos más en despegar.")],
  [a.aterrizaje, trad("The September 18 flight has landed in Los Angeles. It takes ", "El avión del 18 ya ha aterrizado en Los Ángeles. Tarda ") + a.tramos[2] + trad(" minutes to reach the gate.", " minutos en llegar a la puerta.")],
  [a.total, trad("The September 18 flight is at the gate at LAX. The September 25 flight is still airborne.", "El avión del 18 ya está en la puerta de LAX. El del 25 sigue en el aire.")],
  [b.aterrizaje, trad("The September 25 flight has landed. It makes up ", "El avión del 25 ya ha aterrizado. Recupera ") + (a.tramos[2] - b.tramos[2]) + trad(" minutes on the way to the gate.", " minutos de camino a la puerta.")],
  [b.total, trad("Both planes have arrived. Gate to gate, the September 25 flight took ", "Los dos han llegado. De puerta a puerta, el 25 tardó ") + (b.total - a.total) + trad(" minutes longer than the September 18 flight.", " minutos más que el 18.")],
];
const marcas = document.querySelector(".marcas-reloj")!;
for (const minuto of [0, 100, 200, 300, b.total]) {
  const marca = nodo("span", String(minuto));
  marca.style.left = 100 * minuto / b.total + "%";
  marcas.append(marca);
}
const minutoInicial = Number(reloj.defaultValue);
const lecturaInicial = (ingles ? `The September 18 flight has been airborne for ${minutoInicial - a.despegue} minutes. The September 25 flight still has ${b.despegue - minutoInicial} minutes until takeoff.` : `El avión del 18 lleva ${minutoInicial - a.despegue} minutos en el aire. Al del 25 aún le faltan ${b.despegue - minutoInicial} para despegar.`);
// Reservar la altura del mensaje más largo evita que el control se mueva al arrastrar.
const mensaje = nodo("span");
lectura.append(mensaje, ...[lecturaInicial, ...momentos.map(([, texto]) => texto)].map(texto => nodo("span", texto)));
let fotograma = 0;
function pintar() {
  const minuto = reloj.valueAsNumber;
  const texto = minuto + " min";
  elemento("minuto").textContent = texto;
  anterior.setAttribute("aria-disabled", String(minuto === 0));
  siguiente.setAttribute("aria-disabled", String(minuto === b.total));
  volver80.setAttribute("aria-disabled", String(minuto === minutoInicial));
  barras.style.setProperty("--instante", 100 * minuto / b.total + "%");
  const nombres = filas.map(({ estado, despegue, aterrizaje, total }) => {
    const fase = [despegue, aterrizaje, total].filter(t => t <= minuto).length;
    if (estado.textContent !== estados[fase]) estado.textContent = estados[fase];
    return estados[fase];
  });
  reloj.setAttribute("aria-valuetext", texto + trad(". September 18, ", ". Día 18, ") + nombres[0] + trad(". September 25, ", ". Día 25, ") + nombres[1]);
  const explicacion = minuto === minutoInicial ? lecturaInicial : momentos.filter(([desde]) => desde <= minuto).at(-1)![1];
  if (mensaje.textContent !== explicacion) mensaje.textContent = explicacion;
}

function pausar() {
  cancelAnimationFrame(fotograma);
  fotograma = 0;
  delete mando.dataset.reproduccion;
  mando.textContent = reloj.valueAsNumber === b.total ? trad("Repeat", "Repetir") : trad("Play", "Reproducir");
}
mando.addEventListener("click", () => {
  if (fotograma) return pausar();
  if (reloj.valueAsNumber === b.total) reloj.value = "0";
  const inicial = reloj.valueAsNumber;
  const inicio = performance.now();
  mando.dataset.reproduccion = "reproduciendo";
  mando.textContent = trad("Pause", "Pausar");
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
function saltar(minuto: number) {
  reloj.valueAsNumber = minuto;
  pausar();
  pintar();
}
anterior.addEventListener("click", () => {
  const previo = momentos.filter(([min]) => min < reloj.valueAsNumber).at(-1);
  if (previo) saltar(previo[0]);
});
siguiente.addEventListener("click", () => {
  const proximo = momentos.find(([min]) => min > reloj.valueAsNumber);
  if (proximo) saltar(proximo[0]);
});
for (const boton of [elemento("ir-reloj"), volver80]) boton.addEventListener("click", () => saltar(minutoInicial));
document.addEventListener("visibilitychange", () => { if (document.hidden) pausar(); });
pintar();
