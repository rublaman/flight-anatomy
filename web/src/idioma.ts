export const ingles = document.documentElement.lang === "en";
export const regionIdioma = ingles ? "en-US" : "es-ES";

export function trad(en: string, es: string) {
  return ingles ? en : es;
}

export { traducirHtml } from "./traducir-html";

export function montarIdioma(boton: HTMLButtonElement) {
  boton.addEventListener("click", () => {
    const url = new URL(location.href);
    try {
      localStorage.setItem("flight-anatomy-idioma", boton.lang);
      url.searchParams.delete("lang");
    } catch {
      // Si no se puede guardar la preferencia, cambiar al menos la página actual.
      url.searchParams.set("lang", boton.lang);
    }
    if (url.href === location.href) location.reload();
    else location.replace(url);
  });
}
