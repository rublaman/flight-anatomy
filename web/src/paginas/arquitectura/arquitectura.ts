import { trad, ingles, regionIdioma } from "../../idioma";
import { montarCobertura } from "./cobertura";
import { montarAthena } from "./athena";
import { montarExperimentos } from "./experimentos";
import { mostrarRaw, estadoRaw, type FuenteRaw } from "./raw";
import "@fontsource-variable/instrument-sans";
import "../../estilos/estilo.css";
import "../../estilos/arquitectura.css";
import { elemento, fechaLocal, nodo } from "../../ui/formato";
import perfil from "../../datos/piloto/perfil-lago.json";
import periodos from "../../datos/periodos.json";
import sqlHitos from "../../sql/vuelos/hitos.sql?raw";
import { montarGuia } from "../../navegacion/guia";
import { montarTema } from "../../navegacion/tema";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import { montarSecuencia } from "../../ui/secuencia";
import { vuelos } from "../../vuelos/dl752";
import { campos, minutos, reloj, tramoInicial, tramos } from "../../vuelos/rastro";
import "../../estilos/tema-motherduck.css";

type Manifiesto = {
  version: number;
  id_catalogo: string;
  lote: { id: string };
  snapshots: { id: number };
  versiones: { duckdb: string; ducklake: string };
  ventana: { inicio_inclusivo: string; fin_exclusivo: string };
  recuentos: { vuelos: number; vuelos_comparables: number; cancelados: number; desviados: number };
  archivos: Record<string, { filas: number }>;
  fuentes: FuenteRaw[];
};

montarGuia();
montarTema();
montarAthena();
montarExperimentos();


const mapa = elemento("arquitectura-mapa");
const etapas = Array.from(mapa.querySelectorAll<HTMLAnchorElement>("a[data-transferencia]"), (enlace) => {
  return {
    enlace,
    panel: elemento(enlace.hash.slice(1)),
    nombre: enlace.querySelector("strong")?.textContent ?? "",
    transferencia: enlace.dataset.transferencia ?? "",
    conexion: enlace.closest("li"),
  };
});
const etapaInicial = 0;
const anterior = elemento<HTMLAnchorElement>("etapa-anterior");
const siguiente = elemento<HTMLAnchorElement>("etapa-siguiente");
const detalleActivo = elemento<HTMLAnchorElement>("arquitectura-detalle-activo");
const retroceder = elemento<HTMLButtonElement>("mapa-anterior");
const avanzar = elemento<HTMLButtonElement>("mapa-siguiente");
const progreso = elemento("arquitectura-progreso");
const transferencia = elemento("arquitectura-transferencia");
const reproducir = elemento<HTMLButtonElement>("arquitectura-reproducir");
const textoReproducir = elemento("arquitectura-reproducir-texto");
const textoControl = {
  inicio: trad("Play walkthrough", "Reproducir recorrido"),
  reproduciendo: trad("Pause walkthrough", "Pausar recorrido"),
  pausa: trad("Resume walkthrough", "Continuar recorrido"),
  completo: trad("Replay", "Volver a reproducir"),
};
const duracionPaso = 5000;
mapa.style.setProperty("--duracion-paso", duracionPaso + "ms");
let estadoRecorrido: keyof typeof textoControl = "inicio";
let etapaActual = 0;
let temporizador: number | undefined;
let finPaso = 0;
let restante = duracionPaso;

function mostrarEtapa(indice: number) {
  etapaActual = indice;
  for (const [posicion, { enlace, panel, conexion }] of etapas.entries()) {
    const activa = posicion === indice;
    panel.hidden = !activa;
    if (activa) enlace.setAttribute("aria-current", "location");
    else enlace.removeAttribute("aria-current");
    conexion?.toggleAttribute("data-conexion-recorrida", posicion < indice);
    conexion?.toggleAttribute("data-conexion-activa", activa);
  }
  const actual = etapas[indice];
  progreso.textContent = (indice + 1) + trad(" of ", " de ") + etapas.length + " · " + actual.nombre;
  retroceder.setAttribute("aria-disabled", String(indice === 0));
  avanzar.setAttribute("aria-disabled", String(indice === etapas.length - 1));
  transferencia.textContent = actual.transferencia;
  detalleActivo.href = actual.enlace.hash;
  const previa = etapas[indice - 1];
  const posterior = etapas[indice + 1];
  anterior.hidden = !previa;

  if (previa) {
    anterior.href = previa.enlace.hash;
    anterior.textContent = "← " + previa.nombre;
  }
  siguiente.href = posterior?.enlace.hash ?? "#entrega";
  siguiente.textContent = (posterior?.nombre ?? trad("Inspect the export", "Inspeccionar la entrega")) + " →";
}

function leerAncla(inicio = false) {
  const destino = etapas.findIndex(({ enlace }) => enlace.hash === location.hash);
  if (inicio || destino >= 0 || !location.hash) mostrarEtapa(destino >= 0 ? destino : etapaInicial);
  if (location.hash === "#mapa") elemento("mapa").scrollIntoView();
  if (destino >= 0) {
    const panel = etapas[destino].panel;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: "start" });
  }
}

function cambiarReproduccion(estado: keyof typeof textoControl) {
  window.clearTimeout(temporizador);
  estadoRecorrido = estado;
  mapa.dataset.reproduccion = estado;
  reproducir.dataset.reproduccion = estado;
  textoReproducir.textContent = textoControl[estado];
}

function programarPaso(duracion = duracionPaso) {
  history.replaceState(history.state, "", etapas[etapaActual].enlace.hash);
  finPaso = performance.now() + duracion;
  temporizador = window.setTimeout(() => {
    if (etapaActual === etapas.length - 1) {
      cambiarReproduccion("completo");
      return;
    }
    mostrarEtapa(etapaActual + 1);
    programarPaso();
  }, duracion);
}

function pausarRecorrido() {
  if (estadoRecorrido !== "reproduciendo") return;
  restante = Math.max(0, finPaso - performance.now());
  cambiarReproduccion("pausa");
}

reproducir.addEventListener("click", () => {
  if (estadoRecorrido === "reproduciendo") {
    pausarRecorrido();
    return;
  }
  const continuar = estadoRecorrido === "pausa";
  if (!continuar) mostrarEtapa(0);
  const lectura = elemento("arquitectura-lectura");
  if (lectura.getBoundingClientRect().bottom > innerHeight) reproducir.scrollIntoView({ block: "start" });
  cambiarReproduccion("reproduciendo");
  programarPaso(continuar ? restante : duracionPaso);
});

new IntersectionObserver(([entrada]) => {
  if (!entrada.isIntersecting) pausarRecorrido();
}).observe(elemento("arquitectura-lectura"));
mapa.addEventListener("focusin", pausarRecorrido);
elemento("arquitectura-lectura").addEventListener("focusin", pausarRecorrido);
function seleccionarEtapa(indice: number) {
  if (!etapas[indice]) return;
  cambiarReproduccion("inicio");
  mostrarEtapa(indice);
  history.replaceState(history.state, "", etapas[indice].enlace.hash);
}
retroceder.onclick = () => seleccionarEtapa(etapaActual - 1);
avanzar.onclick = () => seleccionarEtapa(etapaActual + 1);
for (const [indice, { enlace }] of etapas.entries()) {
  enlace.addEventListener("click", (evento) => {
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    seleccionarEtapa(indice);
  });
}
document.querySelector(".arquitectura-inspector")?.addEventListener("focusin", pausarRecorrido);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pausarRecorrido();
});
window.addEventListener("hashchange", () => {
  cambiarReproduccion("inicio");
  leerAncla();
});

leerAncla(true);
reproducir.hidden = false;
elemento("arquitectura-lectura").hidden = false;
elemento("arquitectura-pasos").hidden = false;

const meses = elemento<HTMLSelectElement>("entrega-mes");
const origen = new URLSearchParams(location.search);
const mesSolicitado = origen.get("mes");
const mesInicial = periodos.entregas.some(({ mes }) => mes === mesSolicitado) ? mesSolicitado : periodos.predeterminado;
const formatoMes = new Intl.DateTimeFormat(regionIdioma, { month: "long", year: "numeric", timeZone: "UTC" });
const numero = new Intl.NumberFormat(regionIdioma);

function adjuntarSnapshot(snapshot: number) {
  return `LOAD ducklake;
ATTACH 'ducklake:data/lake/catalog.duckdb' AS lago
  (READ_ONLY, SNAPSHOT_VERSION ${snapshot});`;
}

const selectorSnapshot = elemento<HTMLSelectElement>("arquitectura-snapshot");
const solicitado = Number(new URLSearchParams(location.search).get("snapshot"));
const inicial = perfil.modelos.find(m => m.snapshot === solicitado)?.snapshot ?? perfil.snapshot;
for (const { snapshot } of perfil.modelos) {
  const opcion = nodo("option", "Snapshot " + snapshot);
  opcion.value = String(snapshot);
  opcion.selected = snapshot === inicial;
  selectorSnapshot.append(opcion);
}

function mostrarSnapshot() {
  const modelo = perfil.modelos.find(({ snapshot }) => String(snapshot) === selectorSnapshot.value);
  const vuelos = modelo?.tablas.find(({ nombre }) => nombre === "vuelos");
  if (!modelo || !vuelos) return;
  const { snapshot, cobertura } = modelo;
  elemento("snapshot-vuelos").textContent = numero.format(vuelos.filas);
  elemento("snapshot-archivos").textContent = numero.format(vuelos.parquet);
  elemento("snapshot-rutas").textContent = numero.format(cobertura.rutas);
  elemento("snapshot-fechas").textContent = cobertura.inicio && cobertura.fin
    ? (ingles ? `Local dates in this snapshot: ${fechaLocal(cobertura.inicio)}–${fechaLocal(cobertura.fin)}, ${cobertura.fin.slice(0, 4)}.` : `Fechas locales observadas: ${fechaLocal(cobertura.inicio)}–${fechaLocal(cobertura.fin)} de ${cobertura.fin.slice(0, 4)}.`)
    : trad("No operations in the snapshot.", "Sin operaciones en el snapshot.");
  resaltarSql(elemento("snapshot-sql"), `${adjuntarSnapshot(snapshot)}
SET TimeZone = 'UTC';

SELECT snapshot_id, snapshot_time::VARCHAR AS hora_utc, commit_message
FROM ducklake_snapshots('lago')
WHERE snapshot_id <= ${snapshot}
ORDER BY snapshot_id;

SELECT count(*) AS operaciones FROM lago.vuelos;

SELECT data_file, data_file_size_bytes
FROM ducklake_list_files('lago', 'vuelos',
  schema => 'main', snapshot_version => ${snapshot})
ORDER BY data_file;`);
}

selectorSnapshot.addEventListener("change", mostrarSnapshot);
mostrarSnapshot();
elemento("snapshot-control").hidden = false;
elemento("snapshot-resultado").hidden = false;

const selectorFiltro = elemento<HTMLSelectElement>("arquitectura-filtro");
for (const { nombre } of perfil.consultas) {
  const etiqueta = nombre === "todo" ? trad("All dates", "Todas las fechas") : formatoMes.format(new Date(nombre + "-01T00:00:00Z"));
  const opcion = nodo("option", etiqueta);
  opcion.value = nombre;
  opcion.selected = nombre === "2026-08";
  selectorFiltro.append(opcion);
}
elemento("archivos-origen").textContent = (ingles ? `Query results recorded for lago.vuelos at snapshot ${perfil.snapshot} with DuckDB ${perfil.motor}. Changing the filter switches between recorded results.` : `Captura de lago.vuelos en el snapshot ${perfil.snapshot} con DuckDB ${perfil.motor}. El filtro cambia la consulta grabada.`);

const pasosArchivos = montarSecuencia(elemento("pasos-archivos"), trad("Inventory read from DuckLake", "Lectura del inventario de DuckLake"));
const inventario = elemento<HTMLTableElement>("inventario-lectura");
const periodosPerfil = [...new Set(perfil.archivos.map(a => a.primero.slice(0, 7)))];
const maximo = Math.max(...perfil.archivos.map(a => a.filas));
const cabecera = inventario.tHead!.insertRow();
for (const titulo of [trad("Route", "Ruta"), ...periodosPerfil.map(m => formatoMes.format(new Date(m + "-01T00:00:00Z")))]) {
  const campo = nodo("th", titulo);
  campo.scope = "col";
  cabecera.append(campo);
}
const celdas = new Map<string, HTMLTableCellElement>();
for (const ruta of new Set(perfil.archivos.map(a => a.ruta))) {
  const fila = inventario.tBodies[0].insertRow();
  const etiqueta = nodo("th", ruta);
  etiqueta.scope = "row";
  fila.append(etiqueta);
  for (const mes of periodosPerfil) {
    const archivo = perfil.archivos.find(a => a.ruta === ruta && a.primero.startsWith(mes));
    const celda = fila.insertCell();
    if (!archivo) continue;
    celda.style.setProperty("--filas", 100 * archivo.filas / maximo + "%");
    celda.append(nodo("span", numero.format(archivo.filas)), nodo("span", "", "sr-only"));
    celdas.set(archivo.nombre, celda);
  }
}

function mostrarLectura() {
  const consulta = perfil.consultas.find(({ nombre }) => nombre === selectorFiltro.value);
  if (!consulta) return;
  elemento("archivos-leidos").textContent = `${numero.format(consulta.archivos.length)}${trad(" of ", " de ")}${numero.format(perfil.archivos.length)}`;
  elemento("archivos-filas").textContent = numero.format(consulta.filas);
  elemento("archivos-operador").textContent = consulta.plan.operador;
  for (const [nombre, celda] of celdas) {
    const leido = consulta.archivos.includes(nombre);
    celda.toggleAttribute("data-leido", leido);
    celda.lastElementChild!.textContent = leido ? trad(" rows, file read", " filas, archivo leído") : trad(" rows, file skipped", " filas, archivo descartado");
  }
  pasosArchivos.cargar([
    { nombre: trad("Catalog", "Catálogo"), icono: "datos", titulo: "Snapshot " + perfil.snapshot + trad(" from DuckLake", " de DuckLake"),
      texto: trad("The catalog identifies ", "El catálogo identifica ") + perfil.archivos.length + trad(" flight files. Each batch was written by route and month. The table has no declared partitions.", " archivos de vuelos. Cada lote se escribió por ruta y mes. La tabla no tiene particiones declaradas.") },
    { nombre: trad("Filter", "Filtro"), icono: "filtro", titulo: selectorFiltro.selectedOptions[0].text,
      texto: consulta.nombre === "todo" ? trad("The query does not limit the date. No file is excluded by its date range.", "La consulta no limita la fecha. Ningún archivo queda fuera por su intervalo.")
        : trad("DuckLake compares the dof filter with local date intervals. It may skip ", "DuckLake compara el filtro sobre dof con los intervalos de fecha local. Puede omitir ") +
          (perfil.archivos.length - consulta.archivos.length) + trad(" files whose dates fall outside the month.", " archivos cuyas fechas quedan fuera del mes.") },
    { nombre: trad("Reading", "Lectura"), icono: "archivo", titulo: consulta.plan.operador,
      texto: trad("DuckDB examined ", "DuckDB examinó ") + numero.format(consulta.filas) + trad(" rows across ", " filas de ") + consulta.archivos.length +
        trad(" files. The query groups by file name and sums the departure delay for each.", " archivos. La consulta agrupa por nombre de archivo y suma el retraso de salida en cada uno.") },
  ], paso => { inventario.dataset.paso = String(paso); });
  resaltarSql(elemento("archivos-sql"), adjuntarSnapshot(perfil.snapshot) + "\n\n" + consulta.sql);
}

selectorFiltro.addEventListener("change", mostrarLectura);
mostrarLectura();
elemento("archivos-control").hidden = false;
elemento("archivos-resultado").hidden = false;
resaltarSql(elemento("wasm-sql"), sqlHitos.trim());
elemento("wasm-ejemplo").hidden = false;

const avisoCopia = elemento("arquitectura-copia");
for (const boton of document.querySelectorAll<HTMLButtonElement>("[data-copiar]")) {
  const codigo = elemento(boton.dataset.copiar!);
  let restablecer: number | undefined;
  boton.hidden = false;
  boton.addEventListener("click", async () => {
    window.clearTimeout(restablecer);
    avisoCopia.textContent = "";
    try {
      await navigator.clipboard.writeText(codigo.textContent ?? "");
      boton.textContent = trad("Copied", "Copiado");
      avisoCopia.textContent = trad("Code copied to clipboard.", "Código copiado al portapapeles.");
    } catch {
      boton.textContent = trad("Manual copy", "Copia manual");
      avisoCopia.textContent = trad("Copy failed. Select the text from the code block.", "No se pudo copiar. Selecciona el texto del bloque de código.");
    }
    restablecer = window.setTimeout(() => { boton.textContent = trad("Copy", "Copiar"); }, 2500);
  });
}

for (const { mes } of periodos.entregas) {
  const opcion = nodo("option", formatoMes.format(new Date(mes + "-01T00:00:00Z")));
  opcion.value = mes;
  opcion.selected = mes === mesInicial;
  meses.append(opcion);
}
elemento("entrega-controles").hidden = false;
const elegirCobertura = montarCobertura(meses);

const estado = elemento("entrega-estado");
const datos = elemento("entrega-datos");
const enlaceManifiesto = elemento<HTMLAnchorElement>("entrega-manifiesto");
let lectura: AbortController | undefined;

const selectorTramo = elemento<HTMLSelectElement>("tramo-dl752");
const tiempos = vuelos[1].tiempos;
const locales = tiempos.map((t, i) => reloj(t, i, false));
const utc = tiempos.map((t, i) => reloj(t, i, true));
const aeropuertos = ["JFK", "JFK", "LAX", "LAX"];
const eventos = [trad("Gate departure", "Salida de puerta"), trad("Takeoff", "Despegue"), trad("Landing", "Aterrizaje"), trad("Arrival at gate", "Llegada a puerta")];
for (const [i, nombre] of tramos.entries()) {
  selectorTramo.add(new Option(nombre + " · " + minutos(tiempos, i) + " min", String(i)));
}
selectorTramo.selectedIndex = tramoInicial();

function mostrarTramo() {
  const i = selectorTramo.selectedIndex;
  const a = minutos(vuelos[0].tiempos, i);
  const b = minutos(tiempos, i);
  const diferencia = b < a ? "−" + (a - b) : String(b - a);
  const intervalo = utc[i].hora + "–" + utc[i + 1].hora;
  const horario = new URL(import.meta.env.BASE_URL + "caso/", location.href);
  horario.searchParams.set("tramo", String(i));
  if (origen.get("utc") === "1") horario.searchParams.set("utc", "1");
  horario.hash = "horarios";
  elemento<HTMLAnchorElement>("mapa-horarios").href = horario.href;
  elemento<HTMLAnchorElement>("guia-mapa").href = meses.value === "2026-09"
    ? "#mapa" : import.meta.env.BASE_URL + "arquitectura/?mes=2026-09&tramo=" + i + "#mapa";
  elemento<HTMLAnchorElement>("guia-comparar").href =
    import.meta.env.BASE_URL + "caso/?mes=2026-09&tramo=" + i + "#recorrido";
  elemento("guia-hitos").replaceChildren(...eventos.map((nombre, j) => {
    const fila = nodo("tr");
    const titulo = nodo("th", nombre);
    titulo.scope = "row";
    titulo.append(nodo("code", campos[j]));
    const local = nodo("td", locales[j].hora + " " + aeropuertos[j]);
    local.append(nodo("small", locales[j].dia + trad(" Sep.", " sep.")));
    fila.append(titulo, local, nodo("td", utc[j].hora));
    fila.toggleAttribute("data-extremo", j === i || j === i + 1);
    return fila;
  }));
  elemento("guia-resultado").replaceChildren(nodo("strong", tramos[i] + " · " + intervalo + " UTC. "),
    trad("On September 25 this phase took ", "El 25 fueron ") + b + trad(" min. On September 18 it took ", " min y el 18, ") + a + " min. ",
    nodo("strong", b + " − " + a + " = " + diferencia + " min."));

  const grafico = mapa.querySelector<HTMLAnchorElement>(".mapa-destino")!;
  const destino = new URL(grafico.href);
  if (meses.value === "2026-09") destino.searchParams.set("tramo", String(i));
  else destino.searchParams.delete("tramo");
  grafico.href = destino.href;
  if (meses.value !== "2026-09") return;
  const celda = (j: number) => campos[j] + " " + locales[j].hora + " " + aeropuertos[j];
  elemento("mapa-fuentes").textContent = celda(i) + "\n" + celda(i + 1);
  elemento("mapa-calculo").textContent = trad("Sep 26 · ", "26 sep. · ") + b + " min\n" + intervalo + " UTC";
  elemento("mapa-exportacion").textContent = "vuelos.parquet\n" + numero.format(b * 60_000_000) + " µs";
  elemento("mapa-publicacion").textContent = trad("Static copy\nParquet and manifest", "Copia estática\nParquet y manifiesto");
  elemento("mapa-consultas").textContent = trad("A · Sep 18 · ", "A · 18 sep. · ") + a + trad(" min\nB · Sep 25 · ", " min\nB · 25 sep. · ") + b + " min";
  elemento("mapa-interfaz").textContent = trad("Difference B − A\n", "Diferencia B − A\n") + b + " − " + a + " = " + diferencia + " min";
}

selectorTramo.addEventListener("change", () => {
  cambiarReproduccion("inicio");
  mostrarEtapa(0);
  const url = new URL(location.href);
  url.searchParams.set("tramo", selectorTramo.value);
  url.hash = "mapa";
  history.replaceState(history.state, "", url);
  mostrarTramo();
});

function mostrarOriginales(fuentes: Manifiesto["fuentes"]) {
  for (const { tipo, nombre, url, inicio_inclusivo, fin_exclusivo } of fuentes) {
    if (!["bts", "metar", "adsb"].includes(tipo) || !url.startsWith("https://")) continue;
    const enlace = nodo("a", tipo === "adsb" ? trad("ADS-B data for ", "Publicación del ") + inicio_inclusivo.slice(0, 10) + " UTC" :
      tipo === "bts" ? trad("Download BTS ZIP", "Descargar ZIP de BTS") : trad("View IEM CSV", "Consultar CSV de IEM"));
    enlace.href = url;
    const linea = nodo("p");
    linea.append(enlace, " · ", nodo("code", nombre));
    if (tipo !== "adsb") linea.append(trad(" · From ", " · Desde el ") + inicio_inclusivo.slice(0, 10)
      + trad(" up to but excluding ", " hasta antes del ") + fin_exclusivo.slice(0, 10) + (tipo === "bts" ? trad(" (local dates).", " en fecha local.") : " UTC."));
    elemento("fuente-" + tipo).append(linea);
  }
  if (!elemento("fuente-adsb").childElementCount) elemento("fuente-adsb").textContent = trad("No traces this month.", "Sin trazas este mes.");
}

async function mostrarEntrega() {
  const periodo = periodos.entregas.find(({ mes }) => mes === meses.value);
  if (!periodo) return;
  elegirCobertura(periodo.mes);
  estadoRaw(trad("Checking the monthly batch…", "Comprobando el lote del mes…"));
  lectura?.abort();
  lectura = new AbortController();
  const { signal } = lectura;
  const base = import.meta.env.BASE_URL;
  const carpeta = base + "datos/" + (periodo.carpeta ? periodo.carpeta + "/" : "");
  enlaceManifiesto.href = carpeta + "manifest.json";
  for (const enlace of document.querySelectorAll<HTMLAnchorElement>("[data-comparador], [data-arquitectura], [data-playground]")) {
    const destino = new URL(enlace.href);
    destino.searchParams.set("mes", periodo.mes);
    if (enlace.matches("#entrega [data-comparador]")) {
      const regresar = periodo.mes === mesInicial && origen.has("a") && origen.has("b");
      for (const clave of ["a", "b", "tramo"]) {
        const valor = origen.get(clave);
        if (regresar && valor) destino.searchParams.set(clave, valor);
        else destino.searchParams.delete(clave);
      }
      enlace.textContent = regresar ? trad("Go back to selected phase", "Volver al par seleccionado") : trad("Compare this month", "Comparar este mes");
    }
    enlace.href = destino.href;
  }
  elemento("entrega-periodo").textContent = "JFK → LAX · " + meses.selectedOptions[0].textContent;
  elemento("resumen-mes").textContent = trad("Reading the manifest…", "Leyendo el manifiesto…");
  elemento("mapa-tramo").hidden = periodo.mes !== "2026-09";
  elemento("mapa-estimaciones").hidden = true;
  for (const tipo of ["bts", "metar", "adsb"]) elemento("fuente-" + tipo).replaceChildren();
  for (const id of ["fuentes", "calculo", "catalogo", "exportacion", "publicacion", "consultas", "interfaz"]) {
    elemento("mapa-" + id).textContent = trad("No data", "Sin datos");
  }
  mostrarTramo();
  datos.hidden = true;
  estado.hidden = false;
  estado.classList.remove("sr-only");
  estado.textContent = trad("Reading the manifest…", "Leyendo el manifiesto…");
  try {
    const respuesta = await fetch(enlaceManifiesto.href, { signal });
    if (!respuesta.ok) throw new Error(trad("Could not read the manifest", "No se pudo leer el manifiesto"));
    const manifiesto = await respuesta.json() as Manifiesto;
    if (signal.aborted) return;
    const { recuentos, ventana } = manifiesto;
    mostrarOriginales(manifiesto.fuentes);
    mostrarRaw(periodo.mes, manifiesto.lote.id, manifiesto.fuentes);
    elemento("mapa-estimaciones").hidden = !manifiesto.archivos["adsb.parquet"];
    elemento("resumen-mes").textContent = recuentos.vuelos + trad(" operations = ", " operaciones = ") + recuentos.vuelos_comparables
      + trad(" comparable flights + ", " comparables + ") + recuentos.cancelados + (recuentos.cancelados === 1 ? trad(" canceled + ", " cancelada + ") : trad(" canceled + ", " canceladas + "))
      + recuentos.desviados + (recuentos.desviados === 1 ? trad(" diverted.", " desviada.") : trad(" diverted.", " desviadas."));
    elemento("mapa-catalogo").textContent = trad("Local catalog\nSnapshot ", "Catálogo local\nSnapshot ") + manifiesto.snapshots.id;
    if (periodo.mes !== "2026-09") {
      elemento("mapa-fuentes").textContent = trad("Monthly ZIP", "ZIP mensual");
      elemento("mapa-calculo").textContent = numero.format(recuentos.vuelos) + trad(" operations", " operaciones");
      elemento("mapa-exportacion").textContent = Object.keys(manifiesto.archivos).length + trad(" Parquet files and manifest", " Parquet y manifiesto");
      elemento("mapa-publicacion").textContent = trad("Static publishing", "Publicación estática");
      elemento("mapa-consultas").textContent = trad("Browser worker", "Worker del navegador");
      elemento("mapa-interfaz").textContent = numero.format(recuentos.vuelos_comparables) + trad(" comparable flights", " comparables");
    }
    elemento("entrega-snapshot").textContent = numero.format(manifiesto.snapshots.id);
    elemento("entrega-cobertura").textContent = numero.format(recuentos.vuelos_comparables) + " / " + numero.format(recuentos.vuelos);
    elemento("entrega-operacion").textContent = [
      numero.format(recuentos.cancelados) + (recuentos.cancelados === 1 ? trad(" cancellation", " cancelación") : trad(" cancellations", " cancelaciones")),
      numero.format(recuentos.desviados) + (recuentos.desviados === 1 ? trad(" diversion", " desvío") : trad(" diversions", " desvíos")),
    ].join(" · ");
    elemento("entrega-ventana").textContent = "[" + ventana.inicio_inclusivo + ", " + ventana.fin_exclusivo + ")";
    elemento("entrega-version").textContent = numero.format(manifiesto.version);
    elemento("entrega-motores").textContent = "DuckDB " + manifiesto.versiones.duckdb + " · DuckLake " + manifiesto.versiones.ducklake;
    elemento("entrega-catalogo").textContent = manifiesto.id_catalogo;
    elemento("entrega-lote").textContent = manifiesto.lote.id;
    elemento("entrega-adsb").hidden = Boolean(manifiesto.archivos["adsb.parquet"]);
    elemento("entrega-archivos").replaceChildren(...Object.entries(manifiesto.archivos).map(([nombre, archivo]) => {
      const fila = nodo("tr");
      const cabecera = nodo("th");
      cabecera.scope = "row";
      const enlace = nodo("a", nombre);
      enlace.href = carpeta + nombre;
      enlace.download = nombre;
      cabecera.append(enlace);
      fila.append(cabecera, nodo("td", numero.format(archivo.filas)));
      return fila;
    }));
    datos.hidden = false;
    estado.textContent = trad("Snapshot manifest ", "Manifiesto del snapshot ") + manifiesto.snapshots.id + trad(" loaded.", " cargado.");
    estado.classList.add("sr-only");
  } catch {
    if (signal.aborted) return;
    estadoRaw(trad("Could not verify the batch. Reload the page to see the originals.", "No se pudo verificar el lote. Recarga la página para ver sus originales."));
    elemento("resumen-mes").textContent = trad("Manifest not available. Try another month or reload the page.", "Manifiesto no disponible. Prueba otro mes o recarga la página.");
    estado.textContent = trad("Couldn’t open this export. Try another month or reload the page.", "No se pudo abrir esta entrega. Prueba otro mes o vuelve a cargar la página.");
  }
}

meses.addEventListener("change", () => {
  cambiarReproduccion("inicio");
  mostrarEtapa(0);
  const url = new URL(location.href);
  url.searchParams.set("mes", meses.value);
  for (const clave of ["a", "b"]) {
    const valor = origen.get(clave);
    if (meses.value === mesInicial && valor) url.searchParams.set(clave, valor);
    else url.searchParams.delete(clave);
  }
  url.hash = "mapa";
  history.replaceState(null, "", url);
  void mostrarEntrega();
});
window.addEventListener("popstate", () => {
  const mes = new URLSearchParams(location.search).get("mes") ?? periodos.predeterminado;
  const tramo = tramoInicial();
  if (mes === meses.value && tramo === selectorTramo.selectedIndex) return;
  selectorTramo.selectedIndex = tramo;
  if (mes === meses.value) mostrarTramo();
  else {
    meses.value = periodos.entregas.some(entrega => entrega.mes === mes) ? mes : periodos.predeterminado;
    void mostrarEntrega();
  }
});
// Al llegar con un enlace directo, el manifiesto añade la tabla por encima del destino.
const anclaInicial = location.hash;
void mostrarEntrega().then(() => {
  if (!anclaInicial || location.hash !== anclaInicial) return;
  const destino = document.getElementById(anclaInicial.slice(1));
  if (destino && elemento("entrega").compareDocumentPosition(destino) & Node.DOCUMENT_POSITION_FOLLOWING) {
    destino.scrollIntoView({ block: "start" });
  }
});
