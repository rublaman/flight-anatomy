import "@fontsource-variable/instrument-sans";
import "./estilo.css";
import "./tecnologia.css";
import { montarGuia } from "./guia";
import { montarTema } from "./tema";
import { montarCatalogo } from "./catalogos";
import { elemento } from "./formato";
import { resaltarSql } from "./resaltado-sql";
import escritura from "./sql/catalogo-practica.sql?raw";
import historia from "./sql/catalogo-historia.sql?raw";

montarGuia();
montarTema();
montarCatalogo();
resaltarSql(elemento("escribir-tabla"), escritura.trim());
resaltarSql(elemento("consultar-version"), historia.trim());
for (const codigo of document.querySelectorAll<HTMLElement>("[data-sql]")) {
  resaltarSql(codigo, codigo.textContent ?? "");
}
for (const boton of document.querySelectorAll<HTMLButtonElement>("[data-copiar]")) {
  boton.addEventListener("click", async () => {
    const codigo = elemento(boton.dataset.copiar!);
    try {
      await navigator.clipboard.writeText(codigo.textContent ?? "");
      boton.textContent = "Copiado";
    } catch {
      const rango = document.createRange();
      rango.selectNodeContents(codigo);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(rango);
      boton.textContent = "Usa Ctrl+C";
    }
    setTimeout(() => { boton.textContent = "Copiar SQL"; }, 2000);
  });
}
