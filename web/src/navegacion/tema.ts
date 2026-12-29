import { elemento } from "../ui/formato";

export function montarTema(): HTMLButtonElement {
  const boton = elemento<HTMLButtonElement>("tema");
  boton.querySelector(".tema-icono")!.innerHTML = `
    <svg class="icono luna" viewBox="0 0 24 24"><path d="M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z"/></svg>
    <svg class="icono sol" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>`;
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
