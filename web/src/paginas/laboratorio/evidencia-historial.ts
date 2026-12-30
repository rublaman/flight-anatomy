import { trad } from "../../idioma";
import { elemento } from "../../ui/formato";
import captura from "../../datos/capturas/laboratorio-ducklake.json";
import meta from "../../datos/capturas/metadatos.json";
import { sha256 } from "../../datos/huella";
export { sha256 };
export { acciones, practica, pregunta } from "../../ui/practica";

export type Fila = (string | number | null)[];
export const versiones = Object.values(captura.versiones);
export const suma = (filas: Fila[]) => filas.reduce((n, fila) => n + Number(fila[3]), 0);
export const septiembre = (filas: Fila[]) => filas.filter(([, mes, vuelo]) => mes === "2026-09" && vuelo === "DL752");
export const control = (id: string) => elemento<HTMLSelectElement>(id);
export const valor = (id: string) => elemento<HTMLSelectElement | HTMLTextAreaElement>(id).value;
export const origen = trad("Lab catalog · Fictional departures. Each ID identifies one departure.",
  "Catálogo del Laboratorio · Salidas ficticias. Cada ID identifica una salida.") +
  ` DuckDB ${captura.duckdb} · DuckLake ${captura.ducklake} · ${meta.extension}.`;

export type Cambio = [number, "insert" | "delete" | "update_preimage" | "update_postimage", number, number, string, string, number];
type Historial = {
  fecha: string; entrada: string; catalogo: string; tabla: string; extension: string;
  lecturas: { version: number; fisica: boolean; total: number; sql: string }[];
  cambios: { version: number; sql: string; columnas: string[]; filas: Cambio[] }[];
  exportacion: { snapshot: number; sql: string; sha256: string };
};

export const firma = (objeto: unknown) => sha256(new TextEncoder().encode(JSON.stringify(objeto)).buffer);

export async function leerHistorial() {
  const respuesta = await fetch(import.meta.env.BASE_URL + "capturas/historial.json", { cache: "no-cache" });
  if (!respuesta.ok) throw new Error();
  const datos: Historial = await respuesta.json();
  if (await firma(datos) !== meta.historial || datos.entrada !== await firma(captura) ||
      datos.extension !== meta.extension || datos.catalogo !== "laboratorio" || datos.tabla !== "main.salidas") {
    throw new Error("incompatible");
  }
  return datos;
}

export async function comprobarEntrega(datos: Historial) {
  const base = import.meta.env.BASE_URL;
  const respuesta = await fetch(base + "capturas/salidas-v3.parquet", { cache: "no-cache" });
  if (!respuesta.ok) throw new Error();
  const bytes = await respuesta.arrayBuffer();
  if (await sha256(bytes) !== datos.exportacion.sha256) throw new Error("incompatible");
  const meses = await Promise.all(["", "2026-08/"].map(async (ruta, i) => {
    const respuesta = await fetch(base + "datos/" + ruta + "manifest.json", { cache: "no-cache" });
    if (!respuesta.ok) throw new Error();
    const m = await respuesta.json();
    if (m.version !== 3 || m.ruta.origen !== "JFK" || m.ruta.destino !== "LAX" ||
        m.ventana.inicio_inclusivo !== ["2026-09-01", "2026-08-01"][i] ||
        m.ventana.fin_exclusivo !== ["2026-10-01", "2026-09-01"][i] ||
        m.snapshots.id !== [7, 13][i] || !m.id_catalogo) throw new Error("incompatible");
    return m.id_catalogo;
  }));
  if (meses[0] !== meses[1]) throw new Error("incompatible");
  return new Blob([bytes], { type: "application/octet-stream" });
}

export function fallo(error: unknown) {
  return error instanceof Error && error.message === "incompatible"
    ? trad("Evidence does not match the capture or the export. Retry.", "La evidencia no coincide con la captura o la entrega. Vuelve a intentarlo.")
    : trad("Capture unavailable. Retry.", "Captura no disponible. Vuelve a intentarlo.");
}

export function opciones(valores: (number | string)[]) {
  return valores.map(v => `<option>${v}</option>`).join("");
}
