export async function sha256(bytes: ArrayBuffer) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}

// Conservar la representación original de las métricas decimales. Git puede cambiar los saltos de línea.
export async function leerCaptura<T>(nombre: string, sello: string): Promise<T | undefined> {
  const respuesta = await fetch(import.meta.env.BASE_URL + "capturas/" + nombre + ".json", { cache: "no-cache" });
  if (!respuesta.ok) throw new Error();
  const texto = (await respuesta.text()).replaceAll("\r\n", "\n");
  if (await sha256(new TextEncoder().encode(texto).buffer) !== sello) return;
  return JSON.parse(texto) as T;
}
