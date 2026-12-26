import "@fontsource-variable/instrument-sans";
import "./estilo.css";
import "./tecnologia.css";
import { montarGuia } from "./guia";
import { montarTema } from "./tema";
import { montarCatalogo } from "./catalogos";
import { montarVentas } from "./ventas";
import { iniciarVolcado } from "./mantenimiento";
import { iniciarRetencion } from "./retencion";
import { montarConcurrencia } from "./concurrencia";
import { montarOrden } from "./orden";
import { montarEsquema } from "./esquemas";
import { elemento, nodo } from "./formato";
import { resaltarSql } from "./resaltado-sql";
import escritura from "./sql/catalogo-practica.sql?raw";
import historia from "./sql/catalogo-historia.sql?raw";

import "./plan.css";
import { montarUniones } from "./uniones";
import { montarConsultas, montarProyeccion } from "./consultas-guia";
import { salida25, minutosHastaDespegue } from "./dl752";
import capturas from "./dl752-ducklake.json";
import guion from "../ejemplos/primer_lago.py?raw";
import descarga from "../ejemplos/primer_lago.py?url&no-inline";

montarGuia();
montarTema();
montarVentas();
montarOrden();
iniciarVolcado();
iniciarRetencion();
montarConcurrencia();
montarCatalogo();
montarConsultas();
montarUniones();
montarProyeccion();

document.querySelectorAll<HTMLElement>(".esquema").forEach(montarEsquema);
document.querySelectorAll<HTMLElement>(".consulta-esquema code").forEach(codigo => resaltarSql(codigo));

elemento("guion-python").textContent = guion;
elemento<HTMLAnchorElement>("descargar-guion").href = descarga;
resaltarSql(elemento("lago-update"), capturas.cambio);

const versiones = document.querySelectorAll<HTMLButtonElement>("[data-instantanea]");
const traza = document.querySelector<HTMLElement>(".traza-lago")!;
function mostrarVersion(indice: number) {
  const { version, filas } = capturas.capturas[indice];
  versiones.forEach((boton, i) => boton.setAttribute("aria-pressed", String(i === indice)));
  const archivos = elemento("lago-archivos");
  const fisico = elemento("lago-fisico");
  const visible = elemento("lago-visible");
  archivos.replaceChildren(nodo("strong", "Snapshot " + version));
  for (const nombre of new Set(filas.map(f => String(f[0])))) archivos.append(nodo("code", nombre));
  fisico.replaceChildren();
  for (const [archivo, posicion, dia, hora, baja] of filas) {
    const fila = nodo("div", undefined, baja ? "fila-excluida" : "fila-vigente");
    fila.append(nodo("small", archivo + " · posición " + posicion),
      nodo(baja ? "del" : "strong", String(dia).slice(-2) + " sept · " + hora + " UTC (+1)"));
    if (baja) fila.append(nodo("small", "Excluida en esta versión"));
    fisico.append(fila);
    if (!baja && dia === "2026-09-25") {
      visible.replaceChildren(nodo("strong", String(minutosHastaDespegue(String(hora))) + " min"), nodo("span", salida25 + " a " + hora + " UTC"));
    }
  }
  resaltarSql(elemento("lago-lectura"), "SELECT dia, (despegue_us - salida_us) / 60000000 AS minutos\n"
    + "FROM lago.vuelos AT (VERSION => " + version + ")\nWHERE dia = DATE '2026-09-25';");
  elemento("lago-comentario").textContent = indice
    ? "El catálogo apunta a dos archivos de datos. Una marca de borrado excluye la posición 1 del primero. Quedan dos filas visibles de las tres que existen en disco."
    : "Un archivo contiene dos filas. El filtro por fecha devuelve solo la segunda. Los nombres de los archivos se han abreviado para poder seguirlos.";
}
versiones.forEach((b, i) => b.addEventListener("click", () => {
  if (b.getAttribute("aria-pressed") === "true") return;
  mostrarVersion(i);
  traza.setAttribute("data-resultado-listo", "");
  for (const animacion of traza.getAnimations({ subtree: true })) animacion.currentTime = 0;
}));
mostrarVersion(0);

// Los enlaces pueden apuntar a la explicación o a un control dentro de un desplegable.
function abrirPractica() {
  const destino = document.getElementById(location.hash.slice(1));
  if (!destino) return;
  const detalle = destino.closest("details");
  if (detalle && !detalle.open) {
    detalle.open = true;
    destino.scrollIntoView();
  }
}
window.addEventListener("hashchange", abrirPractica);
abrirPractica();

resaltarSql(elemento("escribir-tabla"), escritura.trim());
resaltarSql(elemento("consultar-version"), historia.trim());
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

// Ejemplo conceptual independiente de las dos versiones reales del comparador.
function montarVigencia() {
  const eje = document.querySelector<HTMLElement>(".vigencia")!;
  const botones = eje.querySelectorAll("button");
  const archivos = [
    { nombre: "A", inicio: 1, fin: 5 },
    { nombre: "B", inicio: 2, fin: 5 },
    { nombre: "C", inicio: 5, fin: null },
  ].map(({ nombre, inicio, fin }, i) => {
    const etiqueta = document.createElement("span");
    etiqueta.textContent = nombre + ".parquet";
    etiqueta.style.gridArea = (i + 2) + " / 1";
    const banda = document.createElement("span");
    banda.className = "banda";
    banda.style.gridArea = (i + 2) + " / " + (inicio + 1) + " / auto / " + (fin ? fin + 1 : -1);
    banda.textContent = fin ? inicio + " – " + (fin - 1) : inicio + " →";
    eje.append(etiqueta, banda);
    return { nombre, inicio, fin, banda };
  });
  function seleccionar(version: number) {
    botones.forEach((b, i) => b.setAttribute("aria-pressed", String(version === i + 1)));
    eje.style.setProperty("--version", String(version + 1));
    const activos = archivos.filter(({ inicio, fin, banda }) => {
      const visible = version >= inicio && (fin === null || version < fin);
      banda.classList.toggle("vigente", visible);
      return visible;
    });
    const razon = version === 1 ? "B todavía no existe." : version < 5
      ? "B comienza en la versión 2 y termina justo antes de la 5."
      : "C sustituye a A y B desde la versión 5. Los archivos antiguos quedan fuera de esta lectura.";
    elemento("archivos-activos").textContent = "Versión " + version + " · Lectura de " +
      activos.map(a => a.nombre).join(" y ") + ". " + razon;
  }
  botones.forEach((b, i) => b.addEventListener("click", () => seleccionar(i + 1)));
  seleccionar(4);
}
montarVigencia();
