import { trad } from "../idioma";
import { nodo } from "./formato";
import { iconoGuia, type IconoGuia } from "../navegacion/iconos-guia";
import "./secuencia.css";

export type Paso = {
  icono: IconoGuia;
  nombre: string;
  titulo: string;
  texto: string;
};

const movimientoReducido = matchMedia("(prefers-reduced-motion: reduce)");
const duracion = 6500;

export function montarSecuencia(raiz: HTMLElement, nombre: string) {
  const camino = nodo("ol", undefined, "secuencia-pasos");
  camino.setAttribute("aria-label", nombre);
  const detalle = nodo("div", undefined, "secuencia-detalle");
  const explicacion = nodo("div");
  explicacion.setAttribute("role", "status");
  explicacion.setAttribute("aria-atomic", "true");
  const mandos = nodo("div", undefined, "secuencia-mandos");
  mandos.setAttribute("role", "group");
  mandos.setAttribute("aria-label", nombre);
  const cuenta = nodo("span");
  const reproducir = nodo("button", undefined, "secuencia-reproducir");
  const anterior = nodo("button");
  const siguiente = nodo("button");
  for (const boton of [anterior, siguiente, reproducir]) boton.type = "button";
  anterior.setAttribute("aria-label", trad("Previous step", "Paso anterior"));
  siguiente.setAttribute("aria-label", trad("Next step", "Paso siguiente"));
  anterior.append(iconoGuia("salto"));
  siguiente.append(iconoGuia("salto"));
  mandos.append(reproducir, anterior, cuenta, siguiente);
  detalle.append(explicacion, mandos);
  raiz.classList.add("secuencia");
  raiz.prepend(camino);
  raiz.append(detalle);

  let pasos: Paso[] = [];
  let botones: HTMLButtonElement[] = [];
  let pintar: (indice: number) => void;
  let actual = 0;
  let temporizador: number | undefined;

  function pausa() {
    window.clearTimeout(temporizador);
    temporizador = undefined;
    reproducir.textContent = actual === pasos.length - 1 ? trad("Repeat", "Repetir") : actual ? trad("Continue", "Continuar") : trad("Play", "Reproducir");
    reproducir.removeAttribute("data-pausa");
  }

  function mostrar(indice: number) {
    actual = indice;
    botones.forEach((boton, i) => {
      if (i === actual) boton.setAttribute("aria-current", "step");
      else boton.removeAttribute("aria-current");
      boton.parentElement!.toggleAttribute("data-hecho", i < actual);
    });
    const paso = pasos[actual];
    cuenta.textContent = (actual + 1) + trad(" of ", " de ") + pasos.length;
    anterior.setAttribute("aria-disabled", String(actual === 0));
    siguiente.setAttribute("aria-disabled", String(actual === pasos.length - 1));
    explicacion.replaceChildren(nodo("span", cuenta.textContent + ". ", "sr-only"),
      nodo("strong", paso.titulo), nodo("span", paso.texto));
    pintar(actual);
  }

  function elegir(indice: number) {
    if (!pasos[indice]) return;
    mostrar(indice);
    pausa();
  }

  function programar() {
    if (actual === pasos.length - 1) return pausa();
    reproducir.textContent = trad("Pause", "Pausar");
    reproducir.setAttribute("data-pausa", "");
    temporizador = window.setTimeout(() => {
      mostrar(actual + 1);
      programar();
    }, duracion);
  }

  anterior.onclick = () => elegir(actual - 1);
  siguiente.onclick = () => elegir(actual + 1);
  reproducir.onclick = () => {
    if (temporizador !== undefined) return pausa();
    if (actual === pasos.length - 1) mostrar(0);
    programar();
  };
  camino.addEventListener("keydown", evento => {
    const i = botones.indexOf(evento.target as HTMLButtonElement);
    if (i < 0) return;
    const destino: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: pasos.length - 1 };
    const indice = destino[evento.key];
    if (indice === undefined) return;
    evento.preventDefault();
    if (botones[indice]) {
      elegir(indice);
      botones[indice].focus();
    }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pausa(); });
  movimientoReducido.addEventListener("change", pausa);
  new IntersectionObserver(([entrada]) => {
    if (!entrada.isIntersecting) pausa();
  }).observe(raiz);

  return {
    cargar(nuevos: Paso[], dibujar: (indice: number) => void = () => {}, inicio = 0) {
      pasos = [...nuevos];
      pintar = dibujar;
      camino.replaceChildren();
      botones = pasos.map(({ icono, nombre }, i) => {
        const item = nodo("li");
        const boton = nodo("button");
        boton.type = "button";
        boton.append(iconoGuia(icono), nodo("span", nombre));
        boton.onclick = () => elegir(i);
        item.append(boton);
        camino.append(item);
        return boton;
      });
      elegir(inicio);
    },
    cambiarSalida(paso: Paso, seleccionar = false) {
      const ultimo = pasos.length - 1;
      pasos[ultimo] = paso;
      botones[ultimo].replaceChildren(iconoGuia(paso.icono), nodo("span", paso.nombre));
      if (seleccionar || actual === ultimo) elegir(ultimo);
    },
  };
}
