import { trad } from "../idioma";
import { elemento } from "./formato";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../taller/laboratorio-estado";

export function pregunta(id: string, texto: string, valores: (number | string | [string, string])[], tipo: boolean | "prediccion" = true) {
  const atributo = tipo === "prediccion" ? "data-prediccion" : tipo ? "required" : "";
  return `<label>${texto}<select ${atributo} id="${id}"><option value="">${trad("Choose…", "Elige…")}</option>${
    valores.map(v => Array.isArray(v) ? `<option value="${v[0]}">${v[1]}</option>` : `<option>${v}</option>`).join("")
  }</select></label>`;
}

export function acciones(pista: string) {
  return `<details><summary>${trad("Hint", "Pista")}</summary><p>${pista}</p></details>
    <div class="hist-linea lab-acciones"><button class="primary" type="submit">${trad("Verify", "Comprobar")}</button>
    <button class="secondary" type="reset">${trad("Restore", "Restaurar")}</button></div>
    <p role="status" class="lab-estado hist-veredicto"></p><p class="nota hist-guardado"></p>`;
}

export function practica(id: string, mostrar: () => void, corregir: () => [boolean, string], restaurar?: () => void) {
  const form = elemento<HTMLFormElement>(id + "-form");
  const estado = form.querySelector<HTMLElement>(".hist-veredicto")!;
  const aviso = form.querySelector<HTMLElement>(".hist-guardado")!;
  const clave = "historial-" + id + "-v1";
  const campos = Array.from(form.querySelectorAll<HTMLSelectElement | HTMLTextAreaElement | HTMLInputElement>("select, textarea, input"));
  const anterior = leerEstadoLocal(clave);
  if (esRegistro(anterior)) {
    for (const campo of campos) {
      const dato = anterior[campo.id];
      if (typeof dato !== "string") continue;
      if (campo instanceof HTMLSelectElement) {
        const opciones = Array.from(campo.options);
        // Los borradores antiguos de M4 guardaban el texto traducido.
        const opcion = opciones.find(o => o.value === dato) ?? opciones.find(o => o.text === dato);
        if (opcion) campo.value = opcion.value;
      } else campo.value = dato;
    }
  }
  function guardar() {
    const datos = Object.fromEntries(campos.map(c => [c.id, c.value]));
    aviso.textContent = guardarEstadoLocal(clave, datos)
      ? trad("Draft saved in this browser.", "Borrador guardado en este navegador.") : trad("Draft only available on this page.", "Borrador disponible solo en esta página.");
  }
  function invalidar() {
    estado.textContent = "";
    delete estado.dataset.estado;
  }
  form.oninput = e => {
    if (e.target instanceof HTMLElement && !e.target.closest("[data-vista], [data-prediccion]")) invalidar();
    guardar();
  };
  form.onchange = e => {
    if (e.target instanceof HTMLSelectElement && !e.target.required && !e.target.closest("[data-variante], [data-prediccion]")) mostrar();
    guardar();
  };
  form.onsubmit = e => {
    e.preventDefault();
    const [acierto, razon] = corregir();
    estado.dataset.estado = acierto ? "correcto" : "error";
    estado.textContent = (acierto ? trad("Correct. ", "Correcto. ") : trad("Review your answer. ", "Revisa tu respuesta. ")) + razon;
    guardar();
  };
  form.onreset = evento => {
    // Con teclado, una microtarea puede ejecutarse antes del reset nativo.
    evento.preventDefault();
    for (const campo of campos) {
      if (campo instanceof HTMLSelectElement) {
        campo.selectedIndex = Math.max(0, Array.from(campo.options).findIndex(o => o.defaultSelected));
      } else campo.value = campo.defaultValue;
    }
    restaurar?.();
    invalidar();
    form.querySelectorAll("details").forEach(d => d.open = false);
    mostrar();
    guardar();
  };
  mostrar();
  guardar();
  return () => { invalidar(); guardar(); };
}

export function selector(id: string, nombre: string, opciones: [string, string][]) {
  return `<label>${nombre}<select id="${id}">${opciones.map(([v, texto]) =>
    `<option value="${v}">${texto}</option>`).join("")}</select></label>`;
}
