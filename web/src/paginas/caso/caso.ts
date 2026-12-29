import { trad, regionIdioma } from "../../idioma";
import "@fontsource-variable/instrument-sans";
import type { Layout, LayoutAxis } from "plotly.js";
import "../../estilos/estilo.css";
import "../../duckdb/plan.css";
import "../../estilos/laboratorio.css";
import "../../taller/laboratorio-vuelo.css";
import { abrirMotor } from "../../duckdb/motor";
import { montarConsola } from "../../taller/laboratorio-duckdb";
import { montarVuelo } from "../../taller/laboratorio-vuelo";
import { tramoInicial } from "../../vuelos/rastro";
import { montarHorarios } from "./horarios";
import { abrirDatos, fases, nombresHitos, type Detalle, type Fase, type Vuelo } from "../../vuelos/datos";
import { aportes, cronologia, montarInforme, type Medicion } from "./informe";
import { estimaciones, ficha } from "./evidencia";
import { montarFlujo } from "./flujo";
import { diferencia, duracion, elemento, estadoMedicion, estadoOperacion, fechaUtc, minutos, nodo, nombreVuelo, reloj } from "../../ui/formato";
import { icono, iconosFase } from "../../vuelos/iconos";
import periodos from "../../datos/periodos.json";
import { montarLago, montarTecnica } from "./tecnica";
import { montarGuia } from "../../navegacion/guia";
import { montarTema } from "../../navegacion/tema";
import "../../estilos/tema-motherduck.css";

type Datos = Awaited<ReturnType<typeof abrirDatos>>;

const mvp = elemento("mvp");
const carga = elemento("carga");
const reintentar = elemento<HTMLButtonElement>("reintentar");
const selectorA = elemento<HTMLSelectElement>("vuelo-a");
const selectorB = elemento<HTMLSelectElement>("vuelo-b");
const tabla = elemento("fases");
const estado = elemento("estado-detalle");
const detalleVuelos = elemento("detalle-vuelos");
const reintentarDetalle = elemento<HTMLButtonElement>("reintentar-detalle");
const grafico = elemento("grafico");
const estadoGrafico = elemento("estado-grafico");
montarGuia();
const botonTema = montarTema();
const raiz = document.documentElement;
const numero = new Intl.NumberFormat(regionIdioma, { maximumFractionDigits: 2 });
const parametros = new URLSearchParams(location.search);
const interpretando = parametros.get("reto") === "interpretar";
const desdeReto = interpretando || parametros.get("reto") === "1";
const restaurarHorarios = desdeReto ? null : montarHorarios();
if (desdeReto) {
  const volver = elemento<HTMLAnchorElement>("volver-reto");
  volver.hidden = false;
  if (interpretando) {
    volver.href = import.meta.env.BASE_URL + "otro-vuelo/#interpretar";
    volver.textContent = trad("Back to my investigation", "Volver a mi investigación");
  }
  for (const paso of document.querySelectorAll<HTMLElement>("[data-solo-caso]")) paso.hidden = true;
  for (const enlace of document.querySelectorAll<HTMLAnchorElement>("[data-paso-caso]")) {
    enlace.href = import.meta.env.BASE_URL + "caso/" + enlace.hash;
  }
} else {
  montarConsola("retos");
  montarVuelo();
}

const mesSolicitado = parametros.get("mes");
const periodo = periodos.entregas.find(({ mes }) => mes === mesSolicitado)
  ?? periodos.entregas.find(({ mes }) => mes === periodos.predeterminado);
if (periodo) {
  for (const enlace of document.querySelectorAll<HTMLAnchorElement>("[data-comparador], [data-arquitectura]")) {
    const destino = new URL(enlace.href);
    destino.searchParams.set("mes", periodo.mes);
    enlace.href = destino.href;
  }
}
const selectorMes = elemento<HTMLSelectElement>("mes-vuelo");
const formatoMes = new Intl.DateTimeFormat(regionIdioma, { month: "long", year: "numeric", timeZone: "UTC" });
for (const { mes } of periodos.entregas) {
  const opcion = nodo("option", formatoMes.format(new Date(mes + "-01T00:00:00Z")));
  opcion.value = mes;
  opcion.selected = mes === periodo?.mes;
  selectorMes.append(opcion);
}
elemento("periodo").hidden = false;
montarLago(periodo?.mes);
montarFlujo();

function microsegundos(vuelo: Vuelo, fase: Fase): bigint | null {
  const valor = vuelo[`${fase}_us`];
  return valor === null ? null : BigInt(valor);
}

function total(mediciones: Medicion[], campo: "a" | "b"): bigint | null {
  return mediciones.reduce<bigint | null>((suma, medicion) => {
    const valor = medicion[campo];
    return suma === null || valor === null ? null : suma + valor;
  }, 0n);
}

function resumen(mediciones: Medicion[]): Medicion {
  const totalA = total(mediciones, "a");
  const totalB = total(mediciones, "b");
  const totalDiferencia = totalA === null || totalB === null ? null : totalB - totalA;
  const totales = elemento("totales");
  totales.replaceChildren(
    nodo("span", "A · " + (totalA === null ? "—" : duracion(totalA)), "total marca-a"),
    nodo("span", "B · " + (totalB === null ? "—" : duracion(totalB)), "total marca-b"),
  );
  const validas = mediciones.filter((medicion) => medicion.delta !== null);
  const salida = elemento("resumen");
  let titulares: Medicion[] = [];
  let titulo: string;
  let contexto: string;
  if (totalDiferencia === null) {
    titulo = trad("Incomplete gate-to-gate comparison", "Comparación de puerta a puerta incompleta");
    contexto = validas.length ? trad("The table shows phases with times for both flights.", "La tabla muestra las fases con tiempos en ambos vuelos.") : trad("No phases have times for both flights.", "No hay fases con tiempos en ambos vuelos.");
  } else if (totalDiferencia === 0n) {
    titulo = trad("Both flights took the same time", "Ambos vuelos tardaron lo mismo");
    const cambios = validas.filter(({ delta }) => delta !== 0n);
    contexto = cambios.length
      ? trad("These differences cancel out · ", "Se compensan ") + cambios.map(({ etiqueta, delta }) => etiqueta.toLowerCase() + " (" + diferencia(delta ?? 0n) + ")").join(" · ")
      : trad("Each phase took the same amount of time on both flights.", "Las tres fases duran lo mismo.");
  } else {
    const signo = totalDiferencia > 0n ? 1n : -1n;
    titulo = trad("Flight B took ", "El vuelo B tardó ") + duracion(totalDiferencia * signo) + (signo > 0n ? trad(" longer", " más") : trad(" less", " menos"));
    const maximo = validas.reduce((max, { delta }) => {
      const aporte = (delta ?? 0n) * signo;
      return aporte > max ? aporte : max;
    }, 0n);
    titulares = validas.filter(({ delta }) => delta === maximo * signo);
    const aportes = titulares.map(({ etiqueta, delta }) => etiqueta + " (" + diferencia(delta ?? 0n) + ")");
    contexto = (aportes.length === 1 ? trad("Largest contribution to the difference", "Mayor aporte a la diferencia") : trad("Largest contributions to the difference", "Mayores aportes a la diferencia"))
      + " · " + aportes.join(" · ");
  }
  elemento("balance").textContent = totalDiferencia === null ? titulo :
    mediciones.map(({ delta }, i) => {
      const valor = minutos(delta ?? 0n);
      const signo = valor < 0 ? "− " : i === 0 ? "+" : "+ ";
      return signo + Math.abs(valor);
    }).join(" ") + " = " + diferencia(totalDiferencia);
  elemento("conclusion").textContent = totalDiferencia === null
    ? trad("We’re missing timestamps needed to add up all three phases. You can still practice with the complete September example.", "Faltan tiempos para sumar las tres fases. Puedes seguir practicando con el ejemplo completo de septiembre.")
    : trad("This sum explains the total difference. Check the two milestones of the selected phase and how much evidence exists between them.", "Esta suma explica la diferencia total. Comprueba los dos hitos del tramo seleccionado y cuánta evidencia hay entre ellos.");
  salida.replaceChildren(nodo("strong", titulo), nodo("span", contexto));
  return titulares[0] ?? validas[0] ?? mediciones[0];
}

function dibujarTabla(mediciones: Medicion[], a: Vuelo, b: Vuelo) {
  tabla.replaceChildren(...mediciones.map(({ fase, etiqueta, inicio, fin, a: tiempoA, b: tiempoB, delta }) => {
    const fila = nodo("tr");
    const cabecera = nodo("th");
    cabecera.scope = "row";
    const boton = nodo("button", undefined, "fase-boton");
    boton.type = "button";
    boton.dataset.fase = fase;
    boton.setAttribute("aria-controls", "detalle");
    boton.setAttribute("aria-pressed", "false");
    const texto = nodo("span");
    texto.append(nodo("strong", etiqueta), nodo("span", nombresHitos[inicio] + " → " + nombresHitos[fin], "fase-intervalo"));
    boton.append(icono(iconosFase[fase]), texto);
    cabecera.append(boton);
    const celda = (valor: bigint | null, vuelo: Vuelo) => nodo("td",
      valor === null ? estadoMedicion(vuelo[`estado_${fase}`]) : duracion(valor), valor === null ? "falta" : undefined);
    fila.append(cabecera, celda(tiempoA, a), celda(tiempoB, b), nodo("td",
      delta === null ? "—" : diferencia(delta), delta === null || delta === 0n ? "delta" : delta > 0n ? "delta positiva" : "delta negativa"));
    return fila;
  }));
}

function dibujarRelojes(a: Vuelo, b: Vuelo, medicion: Medicion, hitos?: Detalle["hitos"]) {
  const vuelos = [{ vuelo: a, lado: "A", valor: medicion.a }, { vuelo: b, lado: "B", valor: medicion.b }];
  const filas = vuelos.map(({ vuelo, lado, valor }) => {
    const fila = nodo("tr");
    const cabecera = nodo("th", lado + " · " + nombreVuelo(vuelo));
    cabecera.scope = "row";
    fila.append(cabecera);
    for (const tipo of [medicion.inicio, medicion.fin]) {
      const hito = hitos?.find(({ id_vuelo, tipo_hito }) => id_vuelo === vuelo.id_vuelo && tipo_hito === tipo);
      const celda = nodo("td");
      if (hito?.reloj_local) {
        celda.append(nodo("span", reloj(hito.reloj_local) + " local · " + hito.aeropuerto));
      }
      if (hito?.instante_utc_us) {
        celda.append(nodo("span", fechaUtc(hito.instante_utc_us), "nota"));
      } else {
        celda.append(nodo("span", hitos ? estadoMedicion(hito?.estado ?? "") : "—", "nota"));
      }
      fila.append(celda);
    }
    fila.append(nodo("td", valor === null ? estadoMedicion(vuelo[`estado_${medicion.fase}`]) : duracion(valor), "recorrido-duracion"));
    return fila;
  });
  elemento("recorrido-relojes").replaceChildren(...filas);
}

async function dibujarGrafico(mediciones: Medicion[], activa: Fase, vigente: () => boolean) {
  const hayMediciones = mediciones.some(({ a, b }) => a !== null || b !== null);
  grafico.hidden = !hayMediciones;
  estadoGrafico.hidden = hayMediciones;
  if (!hayMediciones) {
    estadoGrafico.textContent = trad("No times available to graph.", "Sin tiempos disponibles para graficar.");
    return;
  }
  const { default: Plotly } = await import("plotly.js-basic-dist-min");
  if (!vigente()) return;
  const estilos = getComputedStyle(raiz);
  const color = (variable: string) => estilos.getPropertyValue(variable).trim();
  const fasesGrafico = mediciones.map(({ fase }) => fase);
  const etiquetas = mediciones.map(({ fase, etiqueta, delta }) =>
    "<b>" + (fase === activa ? "▸ " : "") + etiqueta + "</b>" + (delta === null ? "" : "<br>" + diferencia(delta)));
  const disposicion = {
    barmode: "group",
    barcornerradius: 4,
    bargap: 0.43,
    bargroupgap: 0.24,
    showlegend: false,
    height: 252,
    font: { family: "Instrument Sans Variable, sans-serif", size: 12, color: color("--muted") },
    margin: { t: 6, l: 8, r: 36, b: 44 },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    xaxis: {
      fixedrange: true, rangemode: "tozero", gridcolor: color("--line"), nticks: 4, zerolinecolor: color("--control"),
      title: { text: trad("Minutes", "Minutos"), font: { size: 12 }, standoff: 8 },
    },
    yaxis: {
      fixedrange: true, automargin: true, autorange: "reversed", categoryorder: "array", categoryarray: fasesGrafico,
      tickmode: "array", tickvals: fasesGrafico, ticktext: etiquetas, ticklabelstandoff: 14,
    },
  } satisfies Partial<Layout> & { barcornerradius: number; yaxis: Partial<LayoutAxis> & { ticklabelstandoff: number } };
  await Plotly.react(grafico, (["a", "b"] as const).map((lado) => {
    const valores = mediciones.map((medicion) => medicion[lado] === null ? NaN : minutos(medicion[lado]));
    return {
      type: "bar",
      orientation: "h",
      name: trad("Flight ", "Vuelo ") + lado.toUpperCase(),
      marker: { color: color("--" + lado + "-bar") },
      y: fasesGrafico,
      x: valores,
      text: valores.map(valor => Number.isFinite(valor) ? numero.format(valor) : ""),
      textposition: "outside",
      textangle: 0,
      textfont: { size: 12, color: color("--ink") },
      cliponaxis: false,
      hovertemplate: "%{text} min<extra>%{fullData.name}</extra>",
    };
  }), disposicion, { displayModeBar: false, responsive: true });
}

function iniciar(datos: Datos) {
  const informe = montarInforme(datos);
  if (desdeReto) {
    const volver = elemento<HTMLAnchorElement>("m8-siguiente");
    volver.href = elemento<HTMLAnchorElement>("volver-reto").href;
    volver.textContent = trad("Go back to the final challenge", "Volver al reto final");
  }
  const indice = new Map(datos.vuelos.map((vuelo) => [vuelo.id_vuelo, vuelo]));
  const actualizarTecnica = montarTecnica(datos);
  const manifiesto = elemento<HTMLAnchorElement>("recorrido-manifiesto");
  manifiesto.href = datos.baseDatos + "manifest.json";
  manifiesto.textContent = trad("View the snapshot manifest ", "Ver el manifiesto del snapshot ") + datos.manifiesto.snapshots.id;
  manifiesto.hidden = false;
  const estadoRecorrido = elemento("recorrido-estado");
  const { vuelos_comparables, cancelados, desviados } = datos.manifiesto.recuentos;
  elemento("ruta-recuento").textContent = [
    vuelos_comparables + trad(" comparable flights", " vuelos comparables"),
    cancelados + (cancelados === 1 ? trad(" canceled", " cancelado") : trad(" canceled", " cancelados")),
    desviados + (desviados === 1 ? trad(" diverted", " desviado") : trad(" diverted", " desviados")),
  ].join(" · ");
  const filtro = elemento<HTMLInputElement>("buscar-mes");
  elemento("buscador-mes").hidden = false;
  function filtrar() {
    const texto = filtro.value.trim().toUpperCase().replace(/\s/g, "");
    const encontrados = datos.vuelos.filter((v) => (v.aerolinea + v.numero).includes(texto));
    elemento("estado-buscar").textContent = !texto ? "" : encontrados.length
      ? encontrados.length + trad(" flights. Choose dates for A and B. Your current selection stays in place.", " viajes. Elige fechas en A y B. La selección actual se conserva.")
      : trad("No matches. Try another number or clear the search.", "Sin coincidencias. Prueba otro número o borra la búsqueda.");
    for (const selector of [selectorA, selectorB]) {
      const actual = selector.value;
      const opciones = datos.vuelos.filter(v => !texto || v.id_vuelo === actual ||
        v.id_vuelo === (selector === selectorA ? selectorB : selectorA).value || (v.aerolinea + v.numero).includes(texto));
      selector.replaceChildren(...opciones.map((vuelo) => {
        const estado = vuelo.estado_operacion === "completado" ? "" : " · " + estadoOperacion(vuelo.estado_operacion);
        const opcion = new Option(nombreVuelo(vuelo) + " · " + reloj(vuelo.programada) + estado, vuelo.id_vuelo);
        opcion.disabled = vuelo.id_vuelo === (selector === selectorA ? selectorB : selectorA).value;
        return opcion;
      }));
      if (actual) selector.value = actual;
    }
  }
  filtro.addEventListener("input", filtrar);

  let revisionGrafico = 0;
  let faseActiva: Fase;
  let seleccion: { a: Vuelo; b: Vuelo; mediciones: Medicion[]; detalle: Promise<Detalle>; trazas?: ReturnType<Datos["trazas"]> };

  // El taller y Horarios pueden usarse sin descargar Plotly. Al acercarse
  // al gráfico se dibuja la selección vigente, incluso desde un enlace directo.
  let graficoProximo = false;
  const observadorGrafico = new IntersectionObserver(([entrada]) => {
    if (!entrada.isIntersecting) return;
    observadorGrafico.disconnect();
    graficoProximo = true;
    actualizarGrafico();
  }, { rootMargin: "400px 0px" });
  observadorGrafico.observe(grafico);

  function actualizarGrafico() {
    if (!graficoProximo || !seleccion) return;
    const actual = ++revisionGrafico;
    estadoGrafico.hidden = true;
    void dibujarGrafico(seleccion.mediciones, faseActiva, () => actual === revisionGrafico).catch((error: unknown) => {
      if (actual !== revisionGrafico) return;
      console.error(error);
      grafico.hidden = true;
      estadoGrafico.textContent = trad("The chart is not available. Flight times can be viewed in the table.", "El gráfico no está disponible. Los tiempos se pueden consultar en la tabla.");
      estadoGrafico.hidden = false;
    });
  }

  function esParDl752({ a, b }: typeof seleccion) {
    return periodo?.mes === "2026-09" && a.id_vuelo === datos.manifiesto.par_inicial[0]
      && b.id_vuelo === datos.manifiesto.par_inicial[1];
  }

  async function verTrazas(actual: typeof seleccion, m: Medicion) {
    const disponible = Boolean(datos.manifiesto.archivos["adsb.parquet"]);
    estado.textContent = disponible ? trad("Fetching ADS-B…", "Consultando ADS-B…") : trad("This month does not include ADS-B traces.", "Este mes no incluye trazas ADS-B.");
    reintentarDetalle.hidden = true;
    const consulta = disponible ? actual.trazas ??= datos.trazas(actual.a.id_vuelo, actual.b.id_vuelo) : undefined;
    const filas = consulta ? await consulta.catch(() => null) : [];
    if (seleccion !== actual || faseActiva !== m.fase || consulta !== actual.trazas) return;
    if (!filas) {
      estado.textContent = trad("Could not verify ADS-B. BTS and METAR data are retained.", "No se pudo verificar ADS-B. Se conservan BTS y METAR.");
      reintentarDetalle.textContent = trad("Retry ADS-B", "Reintentar ADS-B");
      reintentarDetalle.hidden = false;
    } else if (disponible) estado.textContent = "";
    detalleVuelos.querySelectorAll(".estimaciones").forEach((bloque, i) => {
      const vuelo = i ? actual.b : actual.a;
      const registros = filas?.filter(r => r.id_vuelo === vuelo.id_vuelo && r.fase === m.fase);
      bloque.replaceWith(estimaciones(registros ?? [], i ? m.b : m.a, filas ? undefined : trad("Unverified trace.", "Traza no verificada.")));
    });
  }

  async function verDetalle(fase: Fase, enfocar = false) {
    faseActiva = fase;
    actualizarGrafico();
    const actual = seleccion;
    const medicion = actual.mediciones.find((m) => m.fase === fase);
    if (!medicion) return;
    for (const boton of mvp.querySelectorAll<HTMLButtonElement>("button[data-fase]")) {
      boton.setAttribute("aria-pressed", String(boton.dataset.fase === fase));
    }
    const mapa = elemento<HTMLAnchorElement>("recorrido-mapa");
    const destino = new URL(mapa.href);
    const ejemplo = esParDl752(actual);
    destino.searchParams.set("tramo", String(actual.mediciones.indexOf(medicion)));
    destino.searchParams.set("a", actual.a.id_vuelo);
    destino.searchParams.set("b", actual.b.id_vuelo);
    destino.hash = ejemplo ? "mapa" : "entrega";
    mapa.href = destino.href;
    mapa.textContent = ejemplo ? trad("Track the phase in Architecture", "Rastrear el tramo en Arquitectura") : trad("View the monthly export in Architecture", "Ver la entrega del mes en Arquitectura");
    elemento("seguir-dato").textContent = medicion.delta === null ? "" : trad("How we calculated ", "Cómo salen los ") + duracion(medicion.delta < 0n ? -medicion.delta : medicion.delta);
    elemento("seguir-dato").hidden = medicion.delta === null;
    elemento("recorrido-fase").textContent = medicion.etiqueta + (medicion.delta === null
      ? trad(" · Incomplete comparison", " · Comparación incompleta") : " · " + minutos(medicion.b!) + " − " + minutos(medicion.a!) + " = " + diferencia(medicion.delta) + " (B − A)");
    elemento("recorrido-inicio").textContent = nombresHitos[medicion.inicio];
    elemento("recorrido-fin").textContent = nombresHitos[medicion.fin];
    elemento("cronologia").replaceChildren();
    informe([actual.a, actual.b], medicion);
    dibujarRelojes(actual.a, actual.b, medicion);
    estadoRecorrido.textContent = trad("Loading BTS timestamps…", "Abriendo los relojes BTS…");
    estadoRecorrido.hidden = false;
    elemento("recorrido-ejemplo").hidden = false;
    const titulo = elemento("detalle-titulo");
    titulo.replaceChildren(icono(iconosFase[fase]), trad("Milestones · ", "Hitos · ") + medicion.etiqueta);
    elemento("detalle-intervalo").textContent = nombresHitos[medicion.inicio] + " → " + nombresHitos[medicion.fin];
    if (enfocar) titulo.focus();
    estado.textContent = trad("Loading milestones for the two flights…", "Cargando los hitos de los dos vuelos…");
    reintentarDetalle.hidden = true;
    detalleVuelos.replaceChildren();
    try {
      const detalle = await actual.detalle;
      if (seleccion !== actual || faseActiva !== fase) return;
      dibujarRelojes(actual.a, actual.b, medicion, detalle.hitos);
      cronologia([actual.a, actual.b], medicion, detalle);
      informe([actual.a, actual.b], medicion, detalle);
      estadoRecorrido.hidden = true;
      detalleVuelos.replaceChildren(
        ficha(actual.a, "A", medicion, medicion.a, detalle),
        ficha(actual.b, "B", medicion, medicion.b, detalle),
      );
      void verTrazas(actual, medicion);
    } catch (error) {
      if (seleccion !== actual || faseActiva !== fase) return;
      console.error(error);
      estadoRecorrido.textContent = trad("Couldn’t load the timestamps for these flights.", "No se pudieron abrir los relojes de estos vuelos.");
      estadoRecorrido.hidden = false;
      estado.textContent = elemento("m8-estado").textContent = trad("Couldn’t load the evidence for this phase. Try reloading the details.", "No se pudo abrir la evidencia de esta fase. Reintenta el detalle.");
      reintentarDetalle.textContent = trad("Reload details", "Reintentar detalle");
      reintentarDetalle.hidden = false;
    }
  }

  function guardarSeleccion() {
    // El enlace del informe identifica siempre la pareja que se investigó.
    if (desdeReto || !periodo) return;
    const url = new URL(location.href);
    url.searchParams.set("mes", periodo.mes);
    url.searchParams.set("a", seleccion.a.id_vuelo);
    url.searchParams.set("b", seleccion.b.id_vuelo);
    url.searchParams.set("tramo", String(fases.findIndex(f => f.fase === faseActiva)));
    url.hash = "comparar";
    history.replaceState(history.state, "", url);
    restaurarHorarios?.();
  }

  function restaurarSeleccion() {
    const busqueda = new URLSearchParams(location.search);
    const a = busqueda.get("a"), b = busqueda.get("b");
    const [idA, idB] = a && b && a !== b && indice.has(a) && indice.has(b)
      ? [a, b] : datos.manifiesto.par_inicial;
    const tramo = busqueda.has("tramo") && !desdeReto ? tramoInicial() : undefined;
    if (seleccion && seleccion.a.id_vuelo === idA && seleccion.b.id_vuelo === idB) {
      if (tramo !== undefined && fases[tramo].fase !== faseActiva) void verDetalle(fases[tramo].fase);
      return;
    }
    filtro.value = "";
    filtrar();
    selectorA.value = indice.has(idA) ? idA : datos.vuelos[0].id_vuelo;
    selectorB.value = indice.has(idB) && idB !== selectorA.value
      ? idB : datos.vuelos.find(({ id_vuelo }) => id_vuelo !== selectorA.value)!.id_vuelo;
    comparar(tramo);
  }

  function comparar(tramoElegido?: number) {
    const a = indice.get(selectorA.value);
    const b = indice.get(selectorB.value);
    if (!a || !b || a.id_vuelo === b.id_vuelo) return;
    actualizarTecnica([a.id_vuelo, b.id_vuelo]);
    for (const [selector, otro] of [[selectorA, b], [selectorB, a]] as const) {
      for (const opcion of selector.options) opcion.disabled = opcion.value === otro.id_vuelo;
    }
    const mediciones = fases.map((fase) => {
      const tiempoA = microsegundos(a, fase.fase);
      const tiempoB = microsegundos(b, fase.fase);
      return { ...fase, a: tiempoA, b: tiempoB, delta: tiempoA === null || tiempoB === null ? null : tiempoB - tiempoA };
    });
    const mismoPar = seleccion && ((seleccion.a === a && seleccion.b === b) || (seleccion.a === b && seleccion.b === a));
    const recorrido = resumen(mediciones);
    if (desdeReto) {
      const titulo = elemento("comparar");
      titulo.setAttribute("aria-level", "1");
      const codigo = (v: Vuelo) => v.aerolinea + v.numero;
      titulo.textContent = trad("Your investigation · ", "Tu investigación · ") + [...new Set([codigo(a), codigo(b)])].join(trad(" and ", " y "));
      document.title = titulo.textContent;
    }
    elemento("ver-hitos-reto").hidden = !desdeReto;
    elemento("paso-simular").hidden = desdeReto;
    if (desdeReto) {
      elemento("conclusion").textContent = a.id_vuelo === parametros.get("a") && b.id_vuelo === parametros.get("b")
        ? trad("Check the start and end times for the highlighted phase. Note which observations might help explain the difference.", "Comprueba los dos relojes del tramo destacado y fíjate en qué observaciones hay para explicar la diferencia.")
        : trad("You changed the chart selection. Your investigation retains the original pair.", "Has cambiado la selección del gráfico. Tu investigación conserva la pareja original.");
    }
    seleccion = {
      a, b, mediciones, trazas: mismoPar ? seleccion.trazas : undefined,
      detalle: mismoPar ? seleccion.detalle : datos.detalle(a.id_vuelo, b.id_vuelo),
    };
    dibujarTabla(mediciones, a, b);
    aportes(mediciones, a, b);
    elemento("leyenda").replaceChildren(
      nodo("span", "A · " + nombreVuelo(a), "marca-a"),
      nodo("span", "B · " + nombreVuelo(b), "marca-b"),
    );
    const tramo = tramoElegido !== undefined
      ? mediciones[tramoElegido] : mismoPar ? mediciones.find(m => m.fase === faseActiva)! : recorrido;
    void verDetalle(tramo.fase);
  }

  function cambiarPareja() {
    comparar();
    guardarSeleccion();
  }
  selectorA.addEventListener("change", cambiarPareja);
  selectorB.addEventListener("change", cambiarPareja);
  elemento("intercambiar").addEventListener("click", () => {
    [selectorA.value, selectorB.value] = [selectorB.value, selectorA.value];
    cambiarPareja();
  });
  mvp.addEventListener("click", (evento) => {
    const boton = (evento.target as HTMLElement).closest<HTMLButtonElement>("button[data-fase]");
    if (!boton) return;
    void verDetalle(boton.dataset.fase as Fase, true);
    guardarSeleccion();
  });
  document.querySelectorAll(".tramos button").forEach((boton, i) => {
    boton.addEventListener("click", () => {
      if (esParDl752(seleccion)) void verDetalle(fases[i].fase);
    });
  });
  reintentarDetalle.addEventListener("click", () => {
    if (seleccion.trazas) {
      seleccion.trazas = undefined;
      void verTrazas(seleccion, seleccion.mediciones.find(m => m.fase === faseActiva)!);
      return;
    }
    seleccion.detalle = datos.detalle(seleccion.a.id_vuelo, seleccion.b.id_vuelo);
    estadoRecorrido.textContent = trad("Loading BTS timestamps…", "Abriendo los relojes BTS…");
    void verDetalle(faseActiva);
  });
  const descargas = elemento("archivos");
  for (const nombre of ["manifest.json", "vuelos.parquet", "hitos.parquet", "adsb.parquet"]) {
    const archivo = datos.manifiesto.archivos[nombre];
    if (nombre !== "manifest.json" && !archivo) continue;
    const item = nodo("li");
    const enlace = nodo("a", nombre);
    enlace.href = datos.baseDatos + nombre;
    enlace.download = nombre;
    item.append(enlace, document.createTextNode(archivo ? " (" + numero.format(archivo.filas) + trad(" rows)", " filas)") : trad(" (SHA-256 hashes)", " (huellas SHA‑256)")));
    descargas.append(item);
  }

  elemento("selectores").hidden = false;
  mvp.hidden = false;
  restaurarSeleccion();
  if (!desdeReto) window.addEventListener("popstate", restaurarSeleccion);
  botonTema.addEventListener("tema", actualizarGrafico);
}

async function cargar() {
  reintentar.hidden = true;
  carga.hidden = false;
  carga.textContent = trad("Opening the month's data…", "Abriendo los datos del mes…");
  try {
    if (!periodo) throw new Error(trad("Missing default period", "Falta el periodo predeterminado"));
    iniciar(await abrirDatos(periodo));
    carga.hidden = true;
    const destino = document.getElementById(location.hash.slice(1));
    if (destino?.closest("#ampliacion, #mvp")) destino.scrollIntoView();
  } catch (error) {
    console.error(error);
    carga.textContent = trad("Could not open the month's data.", "No se pudieron abrir los datos del mes.");
    reintentar.hidden = false;
  }
}

reintentar.addEventListener("click", () => void cargar());
void cargar();

const dosFechas = elemento<HTMLInputElement>("dos-fechas");
const ejemplo = elemento("consulta-ensayo");
const filasEnsayo = elemento("filas-ensayo");
const ejecutarEnsayo = elemento<HTMLButtonElement>("ejecutar-ensayo");
function actualizarEnsayo() {
  ejemplo.textContent = "SELECT vuelo, dia FROM viajes\nWHERE vuelo = 'DL752'" +
    (dosFechas.checked ? " AND dia IN (18, 25)" : "") + "\nORDER BY dia;";
  filasEnsayo.textContent = "";
}
dosFechas.addEventListener("change", actualizarEnsayo);
actualizarEnsayo();
ejecutarEnsayo.addEventListener("click", async () => {
  ejecutarEnsayo.disabled = dosFechas.disabled = true;
  filasEnsayo.textContent = trad("Opening the sample…", "Abriendo la muestra…");
  try {
    const { motor, conexion } = await abrirMotor();
    try {
      const datos = await conexion.query("WITH viajes(vuelo, dia) AS (VALUES ('DL752',11), ('DL752',18), ('DL752',25), ('DL810',18)) " + ejemplo.textContent);
      filasEnsayo.textContent = datos.numRows + trad(" rows. ", " filas. ") + datos.toArray().map(f => f.vuelo + trad(" on September ", " del día ") + f.dia).join(", ") + ".";
    } finally { await motor.terminate(); }
  } catch {
    filasEnsayo.textContent = trad("Could not execute the query. Check the connection and try again.", "No se pudo ejecutar la consulta. Comprueba la conexión e inténtalo otra vez.");
  } finally { ejecutarEnsayo.disabled = dosFechas.disabled = false; }
});
