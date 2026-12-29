import { trad, regionIdioma } from "../../idioma";
import "@fontsource-variable/instrument-sans";
import "../../estilos/estilo.css";
import "../../estilos/tecnologia.css";
import { montarGuia } from "../../navegacion/guia";
import { montarTema } from "../../navegacion/tema";
import { montarCatalogo } from "../../taller/catalogos";
import { montarVentas } from "./ventas";
import { iniciarVolcado } from "./mantenimiento";
import { iniciarRetencion } from "./retencion";
import { montarConcurrencia } from "./concurrencia";
import { montarFiltrosLago } from "./filtros-lago";
import { montarLecturaAsincrona } from "./lectura-asincrona";
import { montarComparacionMotores } from "./comparacion-motores";
import { montarOrden } from "./orden";
import { montarEsquemas } from "./esquemas";
import { elemento, nodo } from "../../ui/formato";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import escritura from "../../sql/catalogos/catalogo-practica.sql?raw";
import historia from "../../sql/catalogos/catalogo-historia.sql?raw";

import "../../duckdb/plan.css";
import { montarUniones } from "./uniones";
import { montarConsultas, montarProyeccion, montarVersion } from "./consultas-guia";
import { salida25, minutosHastaDespegue } from "../../vuelos/dl752";
import capturas from "../../datos/capturas/dl752-ducklake.json";
import guion from "../../../ejemplos/primer_lago.py?raw";
import descarga from "../../../ejemplos/primer_lago.py?url&no-inline";
import "../../estilos/tema-motherduck.css";

montarGuia();
montarTema();
montarVentas();
montarOrden();
iniciarVolcado();
iniciarRetencion();
montarConcurrencia();
montarFiltrosLago();
montarLecturaAsincrona();
montarComparacionMotores();
montarGruposParquet();
montarCatalogo();
montarVersion();
montarConsultas();
montarUniones();
montarProyeccion();

montarEsquemas();
document.querySelectorAll<HTMLElement>("#pasos-motor .consulta-esquema code").forEach(codigo => resaltarSql(codigo));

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
    fila.append(nodo("small", archivo + trad(" · position ", " · posición ") + posicion),
      nodo(baja ? "del" : "strong", String(dia).slice(-2) + trad(" Sep · ", " sept · ") + hora + " UTC (+1)"));
    if (baja) fila.append(nodo("small", trad("Excluded in this version", "Excluida en esta versión")));
    fisico.append(fila);
    if (!baja && dia === "2026-09-25") {
      visible.replaceChildren(nodo("strong", String(minutosHastaDespegue(String(hora))) + " min"), nodo("span", salida25 + trad(" to ", " a ") + hora + " UTC"));
    }
  }
  resaltarSql(elemento("lago-lectura"), "SELECT dia, (despegue_us - salida_us) / 60000000 AS minutos\n"
    + "FROM lago.vuelos AT (VERSION => " + version + ")\nWHERE dia = DATE '2026-09-25';");
  elemento("lago-comentario").textContent = indice
    ? trad("The catalog points to two data files. A deletion mark excludes position 1 from the first. Two visible rows remain from the three that exist on disk.", "El catálogo apunta a dos archivos de datos. Una marca de borrado excluye la posición 1 del primero. Quedan dos filas visibles de las tres que existen en disco.")
    : trad("One file contains two rows. The date filter returns only the second. File names have been abbreviated to track them.", "Un archivo contiene dos filas. El filtro por fecha devuelve solo la segunda. Los nombres de los archivos se han abreviado para poder seguirlos.");
}
versiones.forEach((b, i) => b.addEventListener("click", () => {
  if (b.getAttribute("aria-pressed") === "true") return;
  mostrarVersion(i);
  traza.setAttribute("data-resultado-listo", "");
  for (const animacion of traza.getAnimations({ subtree: true })) animacion.currentTime = 0;
}));
mostrarVersion(0);

// Ensayo de grupos de filas en S3, https://duckdb.org/2026/07/31/asynchronous-io#large-row-groups
function montarGruposParquet() {
  const muestras = [
    { grupos: 4886, mb: 21600, ms: 2740 },
    { grupos: 306, mb: 21400, ms: 2110 },
    { grupos: 64, mb: 20500, ms: 2270 },
    { grupos: 10, mb: 14700, ms: 3690 },
    { grupos: 4, mb: 12800, ms: 8010 },
    { grupos: 1, mb: 12300, ms: 25260 },
  ];
  const entero = new Intl.NumberFormat(regionIdioma, { useGrouping: true }).format;
  const segundos = new Intl.NumberFormat(regionIdioma, { minimumFractionDigits: 2 }).format;
  const barras = muestras.map(muestra => {
    const fila = nodo("div");
    const etiqueta = nodo("dt", entero(muestra.grupos));
    etiqueta.append(nodo("span", muestra.grupos === 1 ? trad(" group", " grupo") : trad(" groups", " grupos"), "sr-only"));
    const barra = nodo("dd");
    fila.append(etiqueta, barra);
    elemento("barras-grupos").append(fila);
    return { muestra, barra };
  });
  const tiempo = elemento<HTMLInputElement>("grupos-tiempo");
  function actualizar() {
    const medida = tiempo.checked ? "ms" : "mb";
    const maximo = Math.max(...muestras.map(muestra => muestra[medida]));
    for (const { muestra, barra } of barras) {
      barra.style.setProperty("--barra", 100 * muestra[medida] / maximo + "%");
      barra.textContent = tiempo.checked ? segundos(muestra.ms / 1000) + " s" : entero(muestra.mb) + " MB";
    }
    elemento("lectura-grupos").textContent = tiempo.checked
      ? trad("With a single group, the query took 25.26 s. With 306 groups, it took 2.11 s.", "Con un solo grupo la consulta tardó 25,26 s. Con 306 grupos tardó 2,11 s.")
      : trad("The file with a single group occupied about 12,300 MB, the smallest size among the six.", "El archivo con un solo grupo ocupó unos 12.300 MB, el menor tamaño de los seis.");
  }
  tiempo.closest("fieldset")!.addEventListener("change", actualizar);
  actualizar();
}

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
      boton.textContent = trad("Copied", "Copiado");
    } catch {
      const rango = document.createRange();
      rango.selectNodeContents(codigo);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(rango);
      boton.textContent = trad("Use Ctrl+C", "Usa Ctrl+C");
    }
    setTimeout(() => { boton.textContent = trad("Copy SQL", "Copiar SQL"); }, 2000);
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
    const razon = version === 1 ? trad("B does not exist yet.", "B todavía no existe.") : version < 5
      ? trad("B begins in version 2 and ends just before version 5.", "B comienza en la versión 2 y termina justo antes de la 5.")
      : trad("C replaces A and B starting from version 5. Old files are excluded from this read.", "C sustituye a A y B desde la versión 5. Los archivos antiguos quedan fuera de esta lectura.");
    elemento("archivos-activos").textContent = trad("Version ", "Versión ") + version + trad(" · Reading ", " · Lectura de ") +
      activos.map(a => a.nombre).join(trad(" and ", " y ")) + ". " + razon;
  }
  botones.forEach((b, i) => b.addEventListener("click", () => seleccionar(i + 1)));
  seleccionar(4);
}
montarVigencia();
