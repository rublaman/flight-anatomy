import { trad, regionIdioma } from "../idioma";
import type { Vuelo } from "../vuelos/datos";

const minutoUs = 60_000_000;
const numero = new Intl.NumberFormat(regionIdioma, { maximumFractionDigits: 2 });
const salida = new Intl.DateTimeFormat(regionIdioma, { day: "numeric", month: "short", timeZone: "UTC" });
const instante = new Intl.DateTimeFormat(regionIdioma, {
  day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  hourCycle: "h23", timeZone: "UTC",
});

export function minutos(valor: bigint): number {
  return Number(valor) / minutoUs;
}

export function duracion(valor: bigint): string {
  return numero.format(minutos(valor)) + " min";
}

export function diferencia(valor: bigint): string {
  return (valor > 0n ? "+" : valor < 0n ? "−" : "") + duracion(valor < 0n ? -valor : valor);
}

export function reloj(valor: string): string {
  const hora = valor.padStart(4, "0");
  return hora.slice(0, 2) + ":" + hora.slice(2);
}

export function fechaLocal(fecha: string): string {
  return salida.format(new Date(fecha + "T00:00:00Z"));
}

export function fechaUtc(valor: string): string {
  return instante.format(new Date(Number(BigInt(valor) / 1000n))) + " UTC";
}

export function nombreVuelo(vuelo: Vuelo): string {
  return vuelo.aerolinea + vuelo.numero + " · " + fechaLocal(vuelo.dof);
}

export function estadoOperacion(estado: string): string {
  if (estado === "cancelado") return trad("canceled", estado);
  if (estado === "desviado") return trad("diverted", estado);
  return estado;
}

export function estadoMedicion(estado: string): string {
  switch (estado) {
    case "inconsistente": return trad("Inconsistent data", "Datos inconsistentes");
    case "orden_invalido": return trad("Timestamps out of order", "Orden temporal inválido");
    case "ambiguo": return trad("Ambiguous data", "Datos ambiguos");
    case "no_aplica": return trad("Not applicable", "No aplicable");
    default: return trad("No data", "Sin datos");
  }
}

export function nodo<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K, texto?: string, clase?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(etiqueta);
  if (texto) element.textContent = texto;
  if (clase) element.className = clase;
  return element;
}

export function elemento<T extends HTMLElement = HTMLElement>(id: string): T {
  const encontrado = document.getElementById(id);
  if (!encontrado) throw new Error(trad("Missing #", "Falta #") + id);
  return encontrado as T;
}
