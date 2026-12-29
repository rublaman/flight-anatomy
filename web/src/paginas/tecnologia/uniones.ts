import { trad } from "../../idioma";
import { datos } from "./consultas-guia";
import { elemento, nodo, reloj } from "../../ui/formato";
import { montarEditorSql, alTerminarConsulta } from "../../duckdb/editor-sql";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import { tablaLaboratorio } from "../../ui/tabla";
import origen from "../../sql/guia/guia-uniones.sql?raw";
import contraste from "../../sql/guia/guia-contraste.sql?raw";
import detalle from "../../sql/guia/guia-hitos.sql?raw";
import inicial from "../../sql/guia/guia-repeticiones.sql?raw";
import solucion from "../../sql/guia/guia-despegues.sql?raw";
import "./uniones.css";

const consultas = {
  vuelos: "SELECT id_vuelo, dia, minutos\nFROM vuelos ORDER BY dia",
  todos: detalle,
  despegue: detalle.replace("ORDER BY", "  AND h.tipo_hito = 'despegue'\nORDER BY"),
};
type Modo = keyof typeof consultas;
type Fila = { id_vuelo: string; dia: number; minutos: number; tipo_hito?: string;
  reloj_local?: string; estado?: string; viento_kt?: number };
const nombres = new Map([["salida_puerta", trad("Gate", "Puerta")], ["despegue", trad("Takeoff", "Despegue")],
  ["aterrizaje", trad("Landing", "Aterrizaje")], ["llegada_puerta", trad("Arrival", "Llegada")]]);
const fecha = (dia: number) => dia === 18 ? trad("A · Sep 18", "A · 18 sep") : trad("B · Sep 25", "B · 25 sep");
const total = (filas: Fila[]) => filas.reduce((s, f) => s + f.minutos, 0);

async function cargar() {
  const motor = await datos();
  if (motor.manifiesto.snapshots.id !== 7) throw new Error(trad("Expected snapshot 7.", "Se esperaba el snapshot 7."));
  async function leer(sql: string) {
    const resultado = await motor.ejemplo(origen + sql, false, true);
    if (resultado.tipo !== "resultado") throw new Error(trad("The query rows are missing.", "Faltan las filas de la consulta."));
    return resultado.muestra as Fila[];
  }
  const vuelos = await leer(consultas.vuelos);
  const todos = await leer(consultas.todos);
  const despegue = await leer(consultas.despegue);
  if (vuelos.length !== 2 || vuelos.some((v, i) => v.dia !== [18, 25][i]
    || v.minutos !== [13, 105][i] || despegue.filter(h => h.id_vuelo === v.id_vuelo).length !== 1
    || [...nombres.keys()].some(tipo => todos.filter(h =>
      h.id_vuelo === v.id_vuelo && h.tipo_hito === tipo).length !== 1))) {
    throw new Error(trad("The export doesn’t match the two flights and their eight milestones.", "La entrega no coincide con las dos operaciones y sus ocho hitos."));
  }
  return { vuelos, todos, despegue };
}
type Muestra = Awaited<ReturnType<typeof cargar>>;

function pulsados(atributo: string, valor: string) {
  document.querySelectorAll(`[data-${atributo}]`).forEach(b =>
    b.setAttribute("aria-pressed", String(b.getAttribute("data-" + atributo) === valor)));
}

function montarFilas(muestra: Muestra) {
  const lineas = elemento("lineas-f3");
  const tabla = elemento("tabla-f3");
  function destacar(dia: number) {
    pulsados("fecha-f3", String(dia));
    const vuelo = muestra.vuelos.find(v => v.dia === dia)!;
    elemento("clave-f3").textContent = vuelo.id_vuelo;
    tabla.querySelectorAll("tbody tr").forEach(tr =>
      tr.classList.toggle("destacada", tr.firstChild?.textContent === fecha(dia)));
  }
  for (const v of muestra.vuelos) {
    const boton = nodo("button", fecha(v.dia));
    boton.dataset.fechaF3 = String(v.dia);
    boton.append(nodo("strong", v.minutos + " min"));
    boton.addEventListener("click", () => destacar(v.dia));
    const linea = nodo("div", "", "linea-f3");
    linea.append(boton);
    for (const h of muestra.todos.filter(h => h.id_vuelo === v.id_vuelo)) {
      const marca = nodo("div", nombres.get(h.tipo_hito!));
      marca.dataset.tipo = h.tipo_hito;
      marca.append(nodo("strong", h.reloj_local ? reloj(h.reloj_local) : trad("Time unavailable", "Sin hora")), nodo("small", h.estado));
      linea.append(marca);
    }
    lineas.append(linea);
  }
  function mostrar(modo: Modo) {
    pulsados("union", modo);
    lineas.dataset.modo = modo;
    resaltarSql(elemento("sql-f3"), consultas[modo].trim());
    const filas = muestra[modo];
    const ids = new Set(filas.map(f => f.id_vuelo));
    elemento("estado-f3").textContent = filas.length + trad(" rows · ", " filas · ") + ids.size + trad(" operations · ", " operaciones · ")
      + total(filas) + trad(" min in total", " min al sumar");
    tabla.replaceChildren(tablaLaboratorio({
      columnas: modo === "vuelos" ? [trad("Flight", "Vuelo"), "Min"] : [trad("Flight", "Vuelo"), "Min", trad("Milestone", "Hito"), trad("Wind (kt)", "Viento (kt)")],
      filas: filas.map(f => f.tipo_hito ? [fecha(f.dia), f.minutos, nombres.get(f.tipo_hito), f.viento_kt]
        : [fecha(f.dia), f.minutos]),
    }, trad("Rows from the join by date", "Filas de la unión por fecha")));
    destacar(Number(lineas.querySelector<HTMLButtonElement>("[aria-pressed=true]")?.dataset.fechaF3 ?? 18));
  }
  document.querySelectorAll<HTMLButtonElement>("[data-union]").forEach(b =>
    b.onclick = () => mostrar(b.dataset.union as Modo));
  const prevision = elemento<HTMLSelectElement>("prevision-f3");
  prevision.onchange = () => {
    elemento("respuesta-f3").textContent = ["", trad("Each matching pair produces a row. Try “All milestones”.", "Cada pareja crea una fila. Prueba Todos los hitos."),
      trad("Correct. Each flight matches four milestones, including one takeoff.", "Correcto. Cuatro parejas por vuelo y solo un despegue por fecha."),
      trad("How many milestones remain when you select one type?", "¿Cuántas marcas quedan al elegir un solo tipo?")][prevision.selectedIndex];
  };
  elemento("reiniciar-f3").onclick = () => {
    elemento("f3").querySelectorAll("details").forEach(d => d.open = false);
    prevision.selectedIndex = 0;
    elemento("respuesta-f3").textContent = "";
    mostrar("vuelos");
    destacar(18);
  };
  mostrar("vuelos");
}

function montarBarras(muestra: Muestra) {
  const grafico = elemento("barras-m3");
  const maximo = Math.max(...muestra.vuelos.map(v => total(muestra.todos.filter(h => h.id_vuelo === v.id_vuelo))));
  function mostrar(modo: "todos" | "despegue") {
    pulsados("suma", modo);
    const filas = muestra[modo];
    resaltarSql(elemento("clausula-m3"), consultas[modo].split("FROM vuelos v")[1].split("ORDER BY")[0].trim());
    elemento("suma-m3").textContent = trad("Contribution in minutes · ", "Aportación en minutos · ") + filas.length + trad(" rows · ", " filas · ")
      + total(filas) + trad(" total min", " min en total");
    const eje = nodo("div", "", "eje-m3");
    for (const valor of [0, maximo / 2, maximo]) eje.append(nodo("span", String(valor)));
    grafico.replaceChildren(eje);
    for (const v of muestra.vuelos) {
      const grupo = nodo("div", "", "grupo-m3");
      const hitos = filas.filter(h => h.id_vuelo === v.id_vuelo);
      grupo.append(nodo("strong", fecha(v.dia) + " · " + hitos.length + " × " + v.minutos + " = " + total(hitos) + " min"));
      for (const serie of [[v], hitos]) {
        const pista = nodo("div", "", "pista-m3");
        pista.append(nodo("span", serie === hitos ? trad("After joining", "Tras unir") : "Original"));
        const barra = nodo("div");
        for (const fila of serie) {
          const tramo = nodo("i");
          tramo.style.width = 100 * fila.minutos / maximo + "%";
          barra.append(tramo);
        }
        pista.append(barra, nodo("b", String(total(serie))));
        grupo.append(pista);
      }
      grupo.append(nodo("small", hitos.map(h => nombres.get(h.tipo_hito!) + " " + h.minutos).join(" + ")));
      grafico.append(grupo);
    }
    grafico.append(tablaLaboratorio({
      columnas: [trad("Date", "Fecha"), trad("Min/flight", "Min/vuelo"), trad("Rows", "Filas"), trad("Sum (min)", "Suma (min)")],
      filas: muestra.vuelos.map(v => {
        const grupo = filas.filter(h => h.id_vuelo === v.id_vuelo);
        return [fecha(v.dia), v.minutos, grupo.length, total(grupo)];
      }),
    }, trad("Contribution per flight", "Aportación de cada vuelo")));
  }
  document.querySelectorAll<HTMLButtonElement>("[data-suma]").forEach(b =>
    b.onclick = () => mostrar(b.dataset.suma as "todos" | "despegue"));
  mostrar("todos");
  return mostrar;
}

function montarReto(muestra: Muestra) {
  const mostrarBarras = montarBarras(muestra);
  const editor = elemento<HTMLTextAreaElement>("editor-m3");
  const ejecutar = elemento<HTMLButtonElement>("ejecutar-m3");
  const salida = elemento("tabla-m3");
  const estado = elemento("estado-m3");
  const clave = "flight-anatomy-m3-v1";
  const etiquetas = new Map(muestra.vuelos.map(v => [v.id_vuelo, fecha(v.dia)]));
  editor.placeholder = trad("Write the query that joins flights and milestones…", "Escribe la consulta que une vuelos e hitos…");
  editor.value = inicial.trim();
  try { editor.value = sessionStorage.getItem(clave) ?? editor.value; } catch { /* Sin almacenamiento */ }
  montarEditorSql(editor, ejecutar);
  let revision = 0;
  editor.addEventListener("input", () => {
    revision++;
    salida.replaceChildren();
    estado.textContent = "";
    try { sessionStorage.setItem(clave, editor.value); } catch { /* El editor sigue disponible */ }
  });
  elemento("reiniciar-m3").onclick = () => {
    elemento("m3").querySelectorAll("details").forEach(d => d.open = false);
    editor.value = inicial.trim();
    editor.dispatchEvent(new Event("input"));
    mostrarBarras("todos");
  };
  ejecutar.onclick = async () => {
    const actual = ++revision;
    const fin = alTerminarConsulta(ejecutar, editor);
    ejecutar.disabled = true;
    salida.replaceChildren();
    estado.textContent = trad("Checking the two samples…", "Comprobando las dos muestras…");
    try {
      const motor = await datos();
      const sql = editor.value.trim().replace(/;$/, "");
      if (!sql || sql.includes(";")) throw new Error(trad("Enter a single read-only query.", "Escribe una sola consulta de lectura."));
      let aviso = "";
      for (const [titulo, fuente] of [[trad("September", "Septiembre"), origen], [trad("Fictional flights", "Variante ficticia"), contraste]]) {
        const resultado = await motor.ejemplo(fuente + "SELECT * FROM (\n" + sql + "\n) AS prueba LIMIT 9", false, true);
        if (actual !== revision || resultado.tipo !== "resultado") return;
        const filas = resultado.muestra.map(f => Object.values(f));
        const esperadas = fuente === origen
          ? muestra.despegue.map(h => [h.id_vuelo, h.minutos, h.tipo_hito, h.viento_kt])
          : [["X", 13, "despegue", 9], ["Y", 13, null, null]];
        const valida = filas.length === esperadas.length && esperadas.every(ref =>
          filas.some(f => f.length === ref.length && f.every((dato, i) =>
            typeof dato === "bigint" ? Number(dato) === ref[i] : dato === ref[i])));
        if (!valida && !aviso) {
          if (filas.length > 2) aviso = trad("There are more than two rows. How many pairs does each flight have?", "Hay más de dos filas. ¿Cuántas parejas tiene cada vuelo?");
          else if (filas.length < 2) aviso = trad("One flight is missing. What happens when the right-hand table has no matching takeoff?", "Falta una operación. ¿Qué ocurre si no hay despegue a la derecha?");
          else if (fuente === contraste && filas.some(f => f[0] === "Y" && f[3] === 6)) {
            aviso = trad("Y’s minutes count toward the total, but the 6-knot wind was recorded at landing.", "Y suma sus minutos, pero los 6 nudos corresponden al aterrizaje.");
          } else aviso = trad("Check the four columns, each flight’s key and the wind speed at takeoff.", "Revisa las cuatro columnas, la clave de cada vuelo y el viento del despegue.");
        }
        const medidos = filas.length && filas.every(f => typeof f[1] === "number" || typeof f[1] === "bigint");
        const suma = medidos ? filas.reduce((s, f) => s + Number(f[1]), 0) : NaN;
        const resumen = filas.length > 8 ? trad("More than 8 rows", "más de 8 filas") : filas.length + (filas.length === 1 ? trad(" row", " fila") : trad(" rows", " filas"))
          + (Number.isFinite(suma) ? " · " + suma + " min" : "");
        salida.append(nodo("strong", titulo + " · " + resumen + (valida ? " ✓" : trad(" · Review", " · Revisa"))),
          tablaLaboratorio({ columnas: Object.keys(resultado.muestra[0] ?? {}),
            filas: filas.slice(0, 8).map(([id, ...resto]) =>
              [typeof id === "string" ? etiquetas.get(id) ?? id : id, ...resto]) }, titulo));
      }
      if (!aviso) mostrarBarras("despegue");
      estado.textContent = aviso || trad("Correct. Both samples return two flights. Y keeps its 13 minutes and has no recorded wind speed at takeoff.", "Correcto. Dos vuelos en cada muestra. Y conserva sus 13 min con viento desconocido.");
    } catch (error) {
      if (actual === revision) estado.textContent = trad("Review the query. ", "Revisa la consulta. ") + String(error);
    } finally {
      ejecutar.disabled = false;
      if (actual === revision) fin(estado);
    }
  };
}

export function montarUniones() {
  for (const [id, sql] of [["origen-f3", origen], ["variante-m3", contraste], ["solucion-m3", solucion]]) {
    resaltarSql(elemento(id), sql.trim());
  }
  const estados = [elemento("estado-f3"), elemento("suma-m3")];
  const controles = document.querySelectorAll<HTMLButtonElement | HTMLSelectElement | HTMLTextAreaElement>(
    ".uniones :is(button, select, textarea)",
  );
  async function iniciar() {
    estados.forEach(e => e.textContent = trad("Verifying September Parquet files…", "Verificando los Parquet de septiembre…"));
    try {
      const muestra = await cargar();
      montarFilas(muestra);
      montarReto(muestra);
      controles.forEach(b => b.disabled = false);
    } catch (error) {
      for (const estado of estados) {
        const boton = nodo("button", trad("Retry", "Reintentar"), "secondary");
        boton.onclick = iniciar;
        estado.replaceChildren(trad("Flights could not be read. ", "No se pudieron leer los vuelos. ") + String(error) + " ", boton);
      }
    }
  }
  controles.forEach(b => b.disabled = true);
  const observador = new IntersectionObserver(entradas => {
    if (!entradas.some(e => e.isIntersecting)) return;
    observador.disconnect();
    void iniciar();
  }, { rootMargin: "400px" });
  observador.observe(elemento("f3"));
  observador.observe(elemento("m3"));
}
