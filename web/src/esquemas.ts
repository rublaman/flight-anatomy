import { elemento } from "./formato";
import "./esquemas.css";

const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");

export function montarEsquema(figura: HTMLElement) {
  const opciones = figura.querySelectorAll<HTMLButtonElement>("button[aria-controls]");
  const reproducir = figura.querySelector<HTMLButtonElement>(".ver-flujo")!;
  const panel = (boton: HTMLButtonElement) => elemento(boton.getAttribute("aria-controls")!);
  let actual = panel(figura.querySelector("button[aria-pressed=true]")!);

  // El trazo de fondo permanece visible incluso en mitad de una reproducción.
  for (const linea of figura.querySelectorAll(".enlace-flujo path")) {
    const pulso = linea.cloneNode() as SVGPathElement;
    pulso.classList.add("envio");
    linea.after(pulso);
  }

  function detener() {
    for (const animacion of actual.getAnimations({ subtree: true })) animacion.cancel();
  }

  function recorrer() {
    detener();
    const titulos = actual.querySelectorAll("li strong");
    const pasos = actual.querySelectorAll(".paso");
    const enlaces = actual.querySelectorAll(".enlace-flujo");
    const tinta = getComputedStyle(figura).getPropertyValue("--tinta");
    pasos.forEach((paso, i) => {
      const inicio = i * 760;
      // Con movimiento reducido se conserva la correspondencia entre rótulo y texto.
      for (const titulo of [paso.querySelector("span")!, titulos[i]]) {
        titulo.animate([{}, { color: tinta, offset: .15 }, { color: tinta, offset: .8 }, {}],
          { delay: inicio, duration: 840 });
      }
      if (reducir.matches) return;
      for (const valor of paso.querySelectorAll("b, .simbolo-flujo")) {
        valor.animate([{ transform: "scale(.92)" }, { transform: "scale(1)" }],
          { delay: inicio, duration: 320, easing: "cubic-bezier(.16,1,.3,1)" });
      }
      for (const envio of enlaces[i]?.querySelectorAll(".envio") ?? []) {
        envio.animate([
          { strokeDashoffset: ".28", opacity: 0 },
          { opacity: 1, offset: .18 },
          { opacity: 1, offset: .84 },
          { strokeDashoffset: "-1", opacity: 0 },
        ], { delay: inicio + 180, duration: 600 });
      }
    });
  }

  for (const opcion of opciones) {
    opcion.addEventListener("click", () => {
      if (panel(opcion) !== actual) {
        detener();
        actual = panel(opcion);
      }
      for (const boton of opciones) {
        boton.setAttribute("aria-pressed", String(opcion === boton));
        panel(boton).hidden = boton !== opcion;
      }
      recorrer();
    });
  }
  reproducir.hidden = false;
  reproducir.addEventListener("click", recorrer);
  reducir.addEventListener("change", detener);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) detener();
  });
}
