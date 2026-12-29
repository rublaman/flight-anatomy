import "./veredicto.css";
import { nodo } from "./formato";

export function mostrarVeredicto(
  destino: HTMLElement,
  tipo: "correcto" | "revisar" | "error",
  titulo: string,
  mensaje: string,
) {
  const veredicto = nodo("span", "", "veredicto");
  veredicto.dataset.tipo = tipo;
  const pista = nodo("span", "", "veredicto-pista");
  pista.setAttribute("aria-hidden", "true");
  const texto = nodo("span", "", "veredicto-texto");
  const detalle = nodo("span", mensaje);
  texto.append(nodo("strong", titulo), detalle);
  veredicto.append(pista, texto);
  destino.replaceChildren(veredicto);
  return detalle;
}
