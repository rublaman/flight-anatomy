import { trad } from "../idioma";
import { nodo } from "./formato";

export type Tabla = { columnas: readonly string[]; filas: readonly (readonly unknown[])[] };

export function tablaLaboratorio(
  { columnas, filas }: Tabla, nombre: string,
  marcas: { borradas?: readonly number[]; enConflicto?: readonly number[] } = {},
): HTMLElement {
  const region = nodo("div", undefined, "lab-tabla-scroll");
  if (!columnas.length || !filas.length) {
    region.append(nodo("p", trad("Query returned no rows.", "La consulta no devolvió filas."), "nota"));
    return region;
  }
  region.tabIndex = 0;
  region.setAttribute("role", "region");
  region.setAttribute("aria-label", nombre);
  const tabla = nodo("table");
  const cabecera = tabla.createTHead().insertRow();
  for (const columna of columnas) {
    const celda = nodo("th", columna);
    celda.scope = "col";
    cabecera.append(celda);
  }
  const cuerpo = tabla.createTBody();
  for (const [posicion, fila] of filas.entries()) {
    const tr = cuerpo.insertRow();
    if (marcas.borradas?.includes(posicion)) tr.className = "lab-fila-borrada";
    if (marcas.enConflicto?.includes(posicion)) tr.className = "lab-fila-conflicto";
    for (const valor of fila) {
      const celda = tr.insertCell();
      celda.textContent = valor == null ? "NULL" : String(valor);
      if (valor == null) celda.className = "nota";
    }
  }
  region.append(tabla);
  return region;
}
