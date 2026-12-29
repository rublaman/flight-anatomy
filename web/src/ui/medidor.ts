import { trad } from "../idioma";
import { elemento } from "./formato";
import "./medidor.css";

export function montarMedidor(id: string, idCuenta: string) {
  const medidor = elemento<HTMLProgressElement>(id);
  const cuenta = elemento(idCuenta);

  return (completados: number, total: number) => {
    const texto = `${completados}${trad(" of ", " de ")}${total}`;
    medidor.max = total;
    medidor.value = completados;
    medidor.style.setProperty("--total-segmentos", String(total));
    medidor.setAttribute("aria-valuetext", texto);
    cuenta.textContent = texto;
  };
}
