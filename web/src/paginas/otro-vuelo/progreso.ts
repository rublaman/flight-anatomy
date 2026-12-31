import { trad } from "../../idioma";
import { elemento } from "../../ui/formato";

const clave = "flight-anatomy.reto.v4";

export interface Progreso {
  campos: Record<string, string>;
  partes: Record<string, string>;
  versiones: number[];
  entrega?: string;
  numeros?: string[];
  calculado?: boolean;
  testGuiaCorregido?: boolean;
  ordenTest?: number;
}

export function montarProgreso() {
  const panel = elemento("prueba");
  const aviso = elemento("aviso-reto");
  const estado: Progreso = { campos: {}, partes: {}, versiones: [] };
  let restaurado = false;
  try {
    const guardado = JSON.parse(sessionStorage.getItem(clave) ?? "null");
    if (guardado?.campos && guardado.partes && Array.isArray(guardado.versiones)) {
      Object.assign(estado, guardado);
      restaurado = true;
    }
  } catch {
    aviso.textContent = trad("This browser couldn’t restore your answers. Download your report before leaving.", "Este navegador no permite recuperar el reto. Descarga el informe antes de salir.");
  }

  type Campo = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  for (const form of panel.querySelectorAll("form")) form.autocomplete = "off";
  function recuperar() {
    for (const campo of panel.querySelectorAll<Campo>("input,textarea,select")) {
      const valor = estado.campos[campo.id || campo.name];
      if (valor === undefined) continue;
      if (campo instanceof HTMLInputElement && campo.type === "radio") campo.checked = campo.value === valor;
      else campo.value = valor;
    }
  }
  function guardar() {
    try {
      sessionStorage.setItem(clave, JSON.stringify(estado));
    } catch {
      aviso.textContent = trad("This tab can’t save your answers. Download your report before leaving.", "El guardado en esta pestaña no está disponible. Descarga el informe antes de salir.");
    }
  }
  function anotar(evento: Event) {
    const campo = evento.target as Campo;
    if (!campo.matches("input,textarea,select") || campo.closest(".autonomia")) return;
    estado.campos[campo.id || campo.name] = campo.value;
    guardar();
  }
  panel.addEventListener("input", anotar);
  panel.addEventListener("change", anotar);
  if (restaurado) aviso.textContent = trad("Your answers have been restored in this tab.", "Hemos recuperado tus respuestas de esta pestaña.");
  return { estado, recuperar, guardar };
}

export type Sesion = ReturnType<typeof montarProgreso>;
export type Marcar = (parte: string, acierto: boolean, contenido?: string) => void;
