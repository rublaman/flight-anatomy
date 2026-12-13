import { elemento } from "./formato";

export function montarTema(): HTMLButtonElement {
  const boton = elemento<HTMLButtonElement>("tema");
  const raiz = document.documentElement;
  const sistemaOscuro = matchMedia("(prefers-color-scheme: dark)");
  let temaManual = false;
  try {
    const guardado = localStorage.getItem("flight-anatomy-tema");
    temaManual = guardado === "claro" || guardado === "oscuro";
  } catch { /* El tema funciona durante la visita aunque el almacenamiento esté bloqueado. */ }

  function aplicarTema(oscuro: boolean) {
    const tema = oscuro ? "oscuro" : "claro";
    raiz.dataset.tema = tema;
    boton.setAttribute("aria-pressed", String(oscuro));
    boton.dispatchEvent(new Event("tema"));
    return tema;
  }

  boton.setAttribute("aria-pressed", String(raiz.dataset.tema === "oscuro"));
  boton.addEventListener("click", () => {
    temaManual = true;
    const tema = aplicarTema(raiz.dataset.tema !== "oscuro");
    try { localStorage.setItem("flight-anatomy-tema", tema); } catch { /* Tema solo para esta visita. */ }
  });
  sistemaOscuro.addEventListener("change", ({ matches }) => {
    if (!temaManual) aplicarTema(matches);
  });
  return boton;
}
