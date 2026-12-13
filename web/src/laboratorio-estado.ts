export function leerEstadoLocal(clave: string): unknown {
  try {
    const texto = localStorage.getItem(clave);
    return texto === null ? undefined : JSON.parse(texto);
  } catch {
    return undefined;
  }
}

export function guardarEstadoLocal(clave: string, datos: unknown): boolean {
  try {
    localStorage.setItem(clave, JSON.stringify(datos));
    return true;
  } catch {
    return false;
  }
}

export function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return valor !== null && typeof valor === "object" && !Array.isArray(valor);
}
