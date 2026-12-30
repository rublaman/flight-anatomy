import { iconoGuia, type IconoGuia } from "../navegacion/iconos-guia";
import { nodo } from "./formato";
import "./recorrido-motor.css";

type Etapa = [icono: IconoGuia, titulo: string, detalle: string];
export type Ruta = { motor: string; etapas: [Etapa, Etapa, Etapa] };

export function recorrido({ motor, etapas }: Ruta) {
  const camino = nodo("div", undefined, "ruta-motor");
  camino.append(nodo("strong", motor));
  for (const [icono, titulo, detalle] of etapas) {
    const etapa = nodo("div");
    etapa.append(iconoGuia(icono), nodo("b", titulo), nodo("span", detalle));
    camino.append(etapa);
  }
  return camino;
}
