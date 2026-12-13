import "@fontsource-variable/instrument-sans";
import "./estilo.css";
import "./arquitectura.css";
import { elemento, fechaLocal, nodo } from "./formato";
import perfil from "./perfil-lago.json";
import periodos from "./periodos.json";
import sqlHitos from "./sql/hitos.sql?raw";
import { montarGuia } from "./guia";
import { montarTema } from "./tema";
import { resaltarSql } from "./resaltado-sql";

type Manifiesto = {
  version: number;
  id_catalogo: string;
  lote: { id: string };
  snapshots: { id: number };
  versiones: { duckdb: string; ducklake: string };
  ventana: { inicio_inclusivo: string; fin_exclusivo: string };
  recuentos: { vuelos: number; vuelos_comparables: number; cancelados: number; desviados: number };
  archivos: Record<string, { filas: number }>;
};

montarGuia();
montarTema();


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
const progreso = elemento("arquitectura-progreso");
const transferencia = elemento("arquitectura-transferencia");
const reproducir = elemento<HTMLButtonElement>("arquitectura-reproducir");
const textoReproducir = elemento("arquitectura-reproducir-texto");
const textoControl = {
  inicio: "Reproducir recorrido",
  reproduciendo: "Pausar recorrido",
  pausa: "Continuar recorrido",
  completo: "Volver a reproducir",
};
const duracionPaso = 2200;
mapa.style.setProperty("--duracion-paso", duracionPaso + "ms");
let estadoRecorrido: keyof typeof textoControl = "inicio";
let etapaActual = 0;
let temporizador: number | undefined;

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
  progreso.textContent = (indice + 1) + " de " + etapas.length + " · " + actual.nombre;
  transferencia.textContent = actual.transferencia;
  detalleActivo.href = actual.enlace.hash;
  const previa = etapas[indice - 1];
  const posterior = etapas[indice + 1];
  anterior.hidden = !previa;
  siguiente.hidden = !posterior;
  if (previa) {
    anterior.href = previa.enlace.hash;
    anterior.textContent = "← " + previa.nombre;
  }
  if (posterior) {
    siguiente.href = posterior.enlace.hash;
    siguiente.textContent = posterior.nombre + " →";
  }
}

const secciones = document.querySelectorAll<HTMLAnchorElement>(".arquitectura-indice a");
function marcarSeccion(destinoPagina: HTMLElement | null) {
  const actual = [...secciones].find((enlace) => elemento(enlace.hash.slice(1)).contains(destinoPagina)) ?? secciones[0];
  for (const enlace of secciones) {
    if (enlace === actual) enlace.setAttribute("aria-current", "location");
    else enlace.removeAttribute("aria-current");
  }
}

function leerAncla(inicio = false) {
  marcarSeccion(document.getElementById(location.hash.slice(1)));
  const destino = etapas.findIndex(({ enlace }) => enlace.hash === location.hash);
  if (inicio || destino >= 0 || !location.hash) mostrarEtapa(destino >= 0 ? destino : etapaInicial);
  if (location.hash === "#mapa") elemento("arquitectura").scrollIntoView();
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

function programarPaso() {
  history.replaceState(history.state, "", etapas[etapaActual].enlace.hash);
  temporizador = window.setTimeout(() => {
    if (etapaActual === etapas.length - 1) {
      cambiarReproduccion("completo");
      return;
    }
    mostrarEtapa(etapaActual + 1);
    programarPaso();
  }, duracionPaso);
}

function pausarRecorrido() {
  if (estadoRecorrido === "reproduciendo") cambiarReproduccion("pausa");
}

reproducir.addEventListener("click", () => {
  marcarSeccion(mapa);
  if (estadoRecorrido === "reproduciendo") {
    pausarRecorrido();
    return;
  }
  if (estadoRecorrido !== "pausa") mostrarEtapa(0);
  cambiarReproduccion("reproduciendo");
  programarPaso();
});

mapa.addEventListener("focusin", pausarRecorrido);
for (const [indice, { enlace }] of etapas.entries()) {
  enlace.addEventListener("click", (evento) => {
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    marcarSeccion(mapa);
    cambiarReproduccion("inicio");
    mostrarEtapa(indice);
    history.replaceState(history.state, "", enlace.hash);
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
const mesSolicitado = new URLSearchParams(location.search).get("mes");
const mesInicial = periodos.entregas.some(({ mes }) => mes === mesSolicitado) ? mesSolicitado : periodos.predeterminado;
const formatoMes = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric", timeZone: "UTC" });
const numero = new Intl.NumberFormat("es-ES");

function adjuntarSnapshot(snapshot: number) {
  return `LOAD ducklake;
ATTACH 'ducklake:data/lake/catalog.duckdb' AS lago
  (READ_ONLY, SNAPSHOT_VERSION ${snapshot});`;
}

const selectorSnapshot = elemento<HTMLSelectElement>("arquitectura-snapshot");
for (const { snapshot } of perfil.modelos) {
  const opcion = nodo("option", "Snapshot " + snapshot);
  opcion.value = String(snapshot);
  opcion.selected = snapshot === perfil.snapshot;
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
    ? `Fechas locales observadas: ${fechaLocal(cobertura.inicio)}–${fechaLocal(cobertura.fin)} de ${cobertura.fin.slice(0, 4)}.`
    : "Sin operaciones en el snapshot.";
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
  const etiqueta = nombre === "todo" ? "Todas las fechas" : formatoMes.format(new Date(nombre + "-01T00:00:00Z"));
  const opcion = nodo("option", etiqueta);
  opcion.value = nombre;
  opcion.selected = nombre === "2026-08";
  selectorFiltro.append(opcion);
}
elemento("archivos-origen").textContent = `Medición local de lago.vuelos en el snapshot ${perfil.snapshot} con DuckDB ${perfil.motor}.`;

function mostrarLectura() {
  const consulta = perfil.consultas.find(({ nombre }) => nombre === selectorFiltro.value);
  if (!consulta) return;
  elemento("archivos-leidos").textContent = `${numero.format(consulta.archivos.length)} de ${numero.format(perfil.archivos.length)}`;
  elemento("archivos-filas").textContent = numero.format(consulta.filas);
  elemento("archivos-operador").textContent = consulta.plan.operador;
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
      boton.textContent = "Copiado";
      avisoCopia.textContent = "Código copiado al portapapeles.";
    } catch {
      boton.textContent = "Copia manual";
      avisoCopia.textContent = "No se pudo copiar. Selecciona el texto del bloque de código.";
    }
    restablecer = window.setTimeout(() => { boton.textContent = "Copiar"; }, 2500);
  });
}

for (const { mes } of periodos.entregas) {
  const opcion = nodo("option", formatoMes.format(new Date(mes + "-01T00:00:00Z")));
  opcion.value = mes;
  opcion.selected = mes === mesInicial;
  meses.append(opcion);
}
elemento("entrega-controles").hidden = false;

const estado = elemento("entrega-estado");
const datos = elemento("entrega-datos");
const enlaceManifiesto = elemento<HTMLAnchorElement>("entrega-manifiesto");
let lectura: AbortController | undefined;

async function mostrarEntrega() {
  const periodo = periodos.entregas.find(({ mes }) => mes === meses.value);
  if (!periodo) return;
  lectura?.abort();
  lectura = new AbortController();
  const { signal } = lectura;
  const base = import.meta.env.BASE_URL;
  const carpeta = base + "datos/" + (periodo.carpeta ? periodo.carpeta + "/" : "");
  enlaceManifiesto.href = carpeta + "manifest.json";
  for (const enlace of document.querySelectorAll<HTMLAnchorElement>("[data-comparador], [data-arquitectura], [data-playground]")) {
    const destino = new URL(enlace.href);
    destino.searchParams.set("mes", periodo.mes);
    enlace.href = destino.href;
  }
  elemento("entrega-periodo").textContent = "JFK → LAX · " + meses.selectedOptions[0].textContent;
  for (const id of ["fuentes", "calculo", "catalogo", "exportacion", "interfaz"]) {
    elemento("mapa-" + id).textContent = "Sin datos";
  }
  datos.hidden = true;
  estado.hidden = false;
  estado.classList.remove("sr-only");
  estado.textContent = "Leyendo el manifiesto…";
  try {
    const respuesta = await fetch(enlaceManifiesto.href, { signal });
    if (!respuesta.ok) throw new Error("No se pudo leer el manifiesto");
    const manifiesto = await respuesta.json() as Manifiesto;
    if (signal.aborted) return;
    const { recuentos, ventana } = manifiesto;
    elemento("mapa-fuentes").textContent = manifiesto.archivos["adsb.parquet"] ? "BTS, IEM y ADS-B" : "BTS e IEM";
    elemento("resumen-mes").textContent = recuentos.vuelos + " operaciones = " + recuentos.vuelos_comparables
      + " comparables + " + recuentos.cancelados + (recuentos.cancelados === 1 ? " cancelada + " : " canceladas + ")
      + recuentos.desviados + (recuentos.desviados === 1 ? " desviada." : " desviadas.");
    elemento("mapa-calculo").textContent = numero.format(recuentos.vuelos) + " operaciones";
    elemento("mapa-catalogo").textContent = "Snapshot " + manifiesto.snapshots.id;
    elemento("mapa-exportacion").textContent = Object.keys(manifiesto.archivos).length + " Parquet y manifiesto";
    elemento("mapa-interfaz").textContent = numero.format(recuentos.vuelos_comparables) + " comparables";
    elemento("entrega-snapshot").textContent = numero.format(manifiesto.snapshots.id);
    elemento("entrega-cobertura").textContent = numero.format(recuentos.vuelos_comparables) + " / " + numero.format(recuentos.vuelos);
    elemento("entrega-operacion").textContent = [
      numero.format(recuentos.cancelados) + (recuentos.cancelados === 1 ? " cancelación" : " cancelaciones"),
      numero.format(recuentos.desviados) + (recuentos.desviados === 1 ? " desvío" : " desvíos"),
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
    estado.textContent = "Manifiesto del snapshot " + manifiesto.snapshots.id + " cargado.";
    estado.classList.add("sr-only");
  } catch {
    if (signal.aborted) return;
    estado.textContent = "No se pudo abrir esta entrega. Prueba otro mes o vuelve a cargar la página.";
  }
}

meses.addEventListener("change", () => {
  const url = new URL(location.href);
  url.searchParams.set("mes", meses.value);
  history.replaceState(null, "", url);
  void mostrarEntrega();
});
void mostrarEntrega();
