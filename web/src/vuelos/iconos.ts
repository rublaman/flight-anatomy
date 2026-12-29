import type { Fase, TipoHito } from "./datos";

export const iconosFase = {
  tierra_salida: "despegue",
  aire: "avion",
  tierra_llegada: "aterrizaje",
} as const satisfies Record<Fase, string>;

export const iconosHito = {
  salida_puerta: "puerta",
  despegue: "despegue",
  aterrizaje: "aterrizaje",
  llegada_puerta: "puerta",
} as const satisfies Record<TipoHito, string>;

export function icono(nombre: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  svg.classList.add("icono");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", "#icono-" + nombre);
  svg.append(use);
  return svg;
}
