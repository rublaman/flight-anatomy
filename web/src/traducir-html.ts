// Compartido por Vite y los dos fragmentos HTML que monta el taller.
export function traducirHtml(html: string, ingles: boolean) {
  const resultado = html.replace(/\{\{(.*?)\|\|(.*?)\}\}/gs, (_, en, es) => ingles ? en : es);
  if (resultado.includes("{{") || resultado.includes("}}")) {
    throw new Error("Traducción HTML incompleta");
  }
  return resultado;
}
