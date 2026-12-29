import { nodo } from "../ui/formato";
import { iconoGuia } from "./iconos-guia";

const capitulosSeparados = `
  .tec-cuerpo > section + section, #indices, #filtros-lago, #concurrencia, #practicas > article + article,
  .contenido > #duckdb, .contenido > .seleccion, #experimento, #versiones, .cierre-caso, #ampliacion,
  #raw, #cobertura, .guia-arquitectura, #prueba > form, #m4, .lab-guia > h3,
  .datos-portada, .ingenieria .frame, .autor
`;

export function montarSeparadores(main: HTMLElement) {
  const separadores = Array.from(main.querySelectorAll(capitulosSeparados), (capitulo) => {
    const separador = nodo("span", undefined, "separador-capitulo");
    separador.setAttribute("aria-hidden", "true");
    const avion = nodo("span", undefined, "separador-avion");
    avion.append(iconoGuia("avion"));
    separador.append(avion);
    capitulo.classList.add("con-separador");
    capitulo.prepend(separador);
    return separador;
  });
  if (!separadores.length) return;

  const reducirMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  let cuadro = 0;
  function actualizar() {
    cuadro = 0;
    if (reducirMovimiento.matches) return;
    const cabecera = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0;
    const salida = window.innerHeight * .9;
    const recorrido = Math.max(1, salida - cabecera - 24);
    const posiciones = separadores.map(separador => separador.getBoundingClientRect());
    separadores.forEach((separador, i) => {
      const { top, width } = posiciones[i];
      if (!width) return;
      const avance = Math.min(1, Math.max(0, (salida - top) / recorrido)).toFixed(4);
      if (avance !== separador.style.getPropertyValue("--avance-lectura")) {
        separador.style.setProperty("--avance-lectura", avance);
      }
    });
  }
  function programar() {
    if (!cuadro && !reducirMovimiento.matches) cuadro = requestAnimationFrame(actualizar);
  }
  window.addEventListener("scroll", programar, { passive: true });
  window.addEventListener("resize", programar);
  window.addEventListener("pageshow", programar);
  reducirMovimiento.addEventListener("change", programar);
  new ResizeObserver(programar).observe(main);
  programar();
}
