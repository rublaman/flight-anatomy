import { trad, ingles, traducirHtml } from "../idioma";
import varianteLargo from "../sql/laboratorio/variante-largo.sql?raw";
import type { AsyncDuckDBConnection } from "@duckdb/duckdb-wasm";
import { abrirMotor } from "../duckdb/motor";
import { elemento, nodo } from "../ui/formato";
import guia from "../datos/practicas/retos-dl752.json";
import consola from "./consola-sql.html?raw";
import { csv as salidas } from "../datos/capturas/laboratorio-ducklake.json";
import dl752 from "../datos/piloto/dl752.csv?raw";
import prepararTaller from "../sql/laboratorio/taller.sql?raw";
import { leerCsv, retos as adicionales } from "./laboratorio-retos";
import contarSalidas from "../sql/laboratorio/lab-contar.sql?raw";
import { resaltarSql } from "../duckdb/resaltado-sql";
import { alTerminarConsulta, mensajeSql, montarEditorSql } from "../duckdb/editor-sql";
import { mostrarVeredicto } from "../ui/veredicto";
import { flujoSql } from "../duckdb/flujo-sql";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "./laboratorio-estado";
import { montarMedidor } from "../ui/medidor";

import { tablaLaboratorio, type Tabla } from "../ui/tabla";
export { tablaLaboratorio };

const ejemplos = [
  {
    titulo: trad("Read the CSV", "Leer el CSV"),
    ayuda: trad("Run the example. Then replace the asterisk with vuelo, minutos and check which columns disappear.", "Ejecuta el ejemplo. Después sustituye el asterisco por «vuelo, minutos» y comprueba qué columnas desaparecen."),
    lectura: trad("read_csv reads the file and header = true takes the names from the first line. The asterisk returns all columns. What flight number repeats in the initial CSV?", "read_csv lee el archivo y header = true toma los nombres de la primera línea. El asterisco devuelve todas las columnas. ¿Qué número de vuelo se repite en el CSV inicial?"),
    sql: `SELECT *\nFROM ${leerCsv}\nORDER BY id;`,
  },
  {
    titulo: trad("Count departures and distinct flight numbers", "Contar viajes y vuelos"),
    ayuda: trad("DL752 appears twice. How many departures are there? How many distinct flight numbers?", "Si el número DL752 aparece dos veces, ¿cuántos viajes hay? ¿Cuántos números de vuelo distintos?"),
    lectura: trad("In the initial CSV, COUNT(*) counts the three rows. COUNT(DISTINCT vuelo) counts two different numbers, DL752 and DL810. Try changing only the flight number for ID 3 to DL900 and run again.", "En el CSV inicial, COUNT(*) cuenta las tres filas. COUNT(DISTINCT vuelo) cuenta dos números diferentes, DL752 y DL810. Prueba a cambiar solo el número del viaje 3 por DL900 y vuelve a ejecutar."),
    sql: contarSalidas.trim().replaceAll("\r\n", "\n"),
  },
  {
    titulo: trad("Group by flight", "Agrupar por vuelo"),
    ayuda: trad("GROUP BY groups departures by flight number. SUM adds up the minutes in each group. How many rows do you expect if the same number appears twice?", "GROUP BY reúne las salidas de cada vuelo y SUM suma sus minutos. ¿Cuántas filas esperas si el mismo número aparece dos veces?"),
    lectura: trad("Now each row represents a flight number. With the initial data, DL752 sums 10 + 6 = 16 minutes and DL810 sums 4. You can verify this in the CSV.", "Ahora cada fila representa un número de vuelo. Con los datos iniciales, DL752 suma 10 + 6 = 16 minutos y DL810 suma 4. Puedes comprobarlo en el CSV."),
    sql: `SELECT vuelo, sum(minutos) AS total_minutos\nFROM ${leerCsv}\nGROUP BY vuelo\nORDER BY vuelo;`,
  },
  {
    titulo: trad("Inspect the types", "Inspeccionar los tipos"),
    ayuda: trad("Use DESCRIBE to see which columns you can sum. Look for minutos and vuelo in column_name.", "Usa DESCRIBE para saber qué columnas puedes sumar. Busca minutos y vuelo en column_name."),
    lectura: trad("Check column_type next to each name. BIGINT means an integer and VARCHAR means text. Replace a duration with “sin dato”, run the query again and check the type of minutos. Restore the original number before continuing.", "Lee column_type junto a cada nombre. BIGINT indica enteros y VARCHAR indica texto. Prueba a sustituir una duración por «sin dato», ejecuta de nuevo y comprueba el tipo de minutos. Recupera el número antes de seguir."),
    sql: `DESCRIBE SELECT * FROM ${leerCsv};`,
  },
  {
    titulo: trad("Create a temporary table", "Crear una tabla temporal"),
    ayuda: trad("CREATE TEMP TABLE creates a temporary table. OR REPLACE lets you replace the copy called salidas when you run it again. You can query the same data even after editing the file.", "CREATE TEMP TABLE crea una tabla temporal. Aquí OR REPLACE permite sustituir la copia llamada salidas al ejecutar de nuevo. Te servirá para consultar los mismos datos aunque edites el archivo."),
    lectura: trad("The last SELECT shows the copy. Try changing the 10 minutes of ID 1 to 14 in \"Edit the CSV\". Then use \"Query the temporary table\" without recreating it.", "El último SELECT muestra la copia. Prueba a cambiar en «Editar el CSV» los 10 minutos del ID 1 por 14. A continuación usa «Consultar la tabla temporal» sin volver a crearla."),
    sql: `CREATE OR REPLACE TEMP TABLE salidas AS\nSELECT * FROM ${leerCsv};\n\nSELECT * FROM salidas ORDER BY id;`,
  },
  {
    titulo: trad("Query the temporary table", "Consultar la tabla temporal"),
    ayuda: trad("Run \"Create a temporary table\" first in this session. If you already did, find ID 1 and compare its minutes with the CSV.", "Ejecuta antes «Crear una tabla temporal» en esta sesión. Si ya lo hiciste, busca el ID 1 y compara sus minutos con el CSV."),
    lectura: trad("The query reads the table salidas as it was when it was created. If you changed 10 to 14 in the CSV after copying it, you still see 10 here. Recreate the table to update it.", "La consulta lee la tabla salidas tal como estaba al crearla. Si cambiaste 10 por 14 en el CSV después de copiarlo, aquí aún ves 10. Crea la tabla otra vez para actualizarla."),
    sql: "SELECT * FROM salidas ORDER BY id;",
  },
  {
    titulo: trad("Write and read a Parquet file", "Escribir y leer un Parquet"),
    ayuda: trad("COPY saves a copy in Parquet format. read_parquet opens it and >= means “greater than or equal to”. Will a departure taking exactly 6 minutes be included?", "COPY guarda una copia en formato Parquet. read_parquet la abre y >= significa «mayor o igual que». ¿Entrará una salida de exactamente 6?"),
    lectura: trad("The >= comparison includes the boundary value. With the original data, the query returns the 10- and 6-minute departures. DL810’s 4 minutes stay in the file but don’t appear in the result.", "El signo >= incluye el límite. Con los datos iniciales aparecen las salidas de 10 y 6 minutos. Los 4 del DL810 siguen en el Parquet y quedan fuera del resultado."),
    sql: `COPY (SELECT * FROM ${leerCsv})\nTO 'salidas.parquet' (FORMAT PARQUET);\n\nSELECT vuelo, minutos\nFROM read_parquet('salidas.parquet')\nWHERE minutos >= 6;`,
  },
  {
    titulo: trad("Parquet read plan", "Plan de lectura de Parquet"),
    ayuda: trad("Run \"Write and read a Parquet file\" first. EXPLAIN shows what steps DuckDB plans to take to read the file.", "Ejecuta antes «Escribir y leer un Parquet». EXPLAIN permite ver qué pasos prevé DuckDB para leer el archivo."),
    lectura: trad("Read the plan from bottom to top. In READ_PARQUET, look for vuelo and minutos in Projections and the 6-minute condition in Filters. To see the rows, remove EXPLAIN and run again.", "Lee el plan desde abajo. En READ_PARQUET busca las columnas vuelo y minutos en Projections y la condición de 6 minutos en Filters. Para ver las filas, quita EXPLAIN y ejecuta de nuevo."),
    sql: "EXPLAIN SELECT vuelo, minutos\nFROM read_parquet('salidas.parquet')\nWHERE minutos >= 6;",
  },
];

type EntradaSql = { sql: string; csv: string };
type BorradorSql = EntradaSql & { anterior?: EntradaSql };
type ModoSql = "retos" | "libre";

const retos = [...guia.map((reto) => ({ ...reto, ...(ingles ? reto.en : {}), csv: dl752.trimEnd() })), ...adicionales];
const claveSql = "flight-anatomy-playground-sql-v2";

function esEntradaSql(valor: unknown): valor is EntradaSql {
  return esRegistro(valor) && typeof valor.sql === "string" && typeof valor.csv === "string";
}

function restaurarBorrador(valor: unknown, porDefecto: EntradaSql): BorradorSql {
  const anterior = esRegistro(valor) ? valor.anterior : undefined;
  if (!esEntradaSql(valor)) return { ...porDefecto };
  const { sql, csv } = valor;
  return { sql, csv, anterior: esEntradaSql(anterior) ? anterior : undefined };
}

export function montarConsola(modoInicial: ModoSql) {
  const enLaboratorio = modoInicial === "libre";
  const clave = enLaboratorio ? claveSql + "-laboratorio" : claveSql;
  let modo = modoInicial;
  elemento("consola-sql").innerHTML = traducirHtml(consola, ingles);
  const csvBase = salidas.trimEnd();
  const csv = elemento<HTMLTextAreaElement>("lab-csv");
  const sql = elemento<HTMLTextAreaElement>("lab-sql");
  const selector = elemento<HTMLSelectElement>("lab-ejemplo");
  const ejecutar = elemento<HTMLButtonElement>("lab-ejecutar");
  const pintarCodigo = montarEditorSql(sql, ejecutar);
  const deshacer = elemento<HTMLButtonElement>("lab-deshacer");
  const reiniciar = elemento<HTMLButtonElement>("lab-reiniciar");
  const restablecer = elemento<HTMLButtonElement>("lab-restablecer");
  const cargarEjemplo = elemento<HTMLButtonElement>("lab-cargar-ejemplo");
  const estado = elemento("lab-sql-estado");
  const resultados = elemento("lab-sql-resultados");
  const salida = resultados.closest<HTMLElement>(".lab-resultado")!;
  const objetivo = elemento("lab-sql-objetivo");
  const errorSql = elemento("lab-error-sql");
  const guardado = elemento("lab-guardado");
  const retoSelector = elemento<HTMLSelectElement>("lab-reto");
  const retoSolucion = elemento<HTMLButtonElement>("lab-usar-solucion");
  const retoSiguiente = elemento<HTMLButtonElement>("lab-reto-siguiente");
  const retoEstado = elemento("lab-reto-estado");
  const panelRetos = elemento("lab-opciones-reto");
  const panelLibre = elemento("lab-opciones-libre");
  const flujo = flujoSql(elemento("lab-flujo-sql"));
  const medirAvance = montarMedidor("lab-progreso", "lab-reto-cuenta");

  const defectoLibre = { sql: ejemplos[0].sql, csv: csvBase };
  const defectosRetos = retos.map((reto) => ({ sql: reto.inicio, csv: reto.csv ?? csvBase }));
  const leido = leerEstadoLocal(clave) ?? leerEstadoLocal(claveSql);
  // Solo la guía del DL752 comparte datos con la versión anterior del taller.
  const antiguo = leido === undefined ? leerEstadoLocal("flight-anatomy-playground-sql-v1") : undefined;
  const previo: Record<string, unknown> = esRegistro(leido) ? leido
    : esRegistro(antiguo) && antiguo.guia ? {
      guia: true, activo: antiguo.activo,
      retos: Array.isArray(antiguo.retos) ? antiguo.retos.slice(0, guia.length) : [],
      comprobados: Array.isArray(antiguo.comprobados)
        ? antiguo.comprobados.filter((i) => typeof i === "number" && i < guia.length) : [],
    } : {};
  const guardados = Array.isArray(previo.retos) ? previo.retos : [];
  const libre = restaurarBorrador(previo.libre, defectoLibre);
  const borradores = defectosRetos.map((defecto, i) => restaurarBorrador(guardados[i], defecto));
  const retoValido = (indice: unknown): indice is number =>
    typeof indice === "number" && Number.isInteger(indice) && indice >= 0 && indice < retos.length;
  const retosVerificados = new Set<number>(
    Array.isArray(previo.comprobados) ? previo.comprobados.filter(retoValido) : [],
  );
  if (!previo.verificoDuraciones) retosVerificados.delete(4);
  let retoActivo = enLaboratorio
    ? retoValido(previo.practica) && previo.practica >= guia.length ? previo.practica : guia.length
    : previo.guia && retoValido(previo.activo) && previo.activo < guia.length ? previo.activo : 0;
  let archivo = "";
  let sesion: Awaited<ReturnType<typeof abrirMotor>> | undefined;
  let csvRegistrado: string | undefined;

  function borradorActual() {
    return modo === "libre" ? libre : borradores[retoActivo];
  }

  function guardar() {
    const disponible = guardarEstadoLocal(clave, {
      guia: true, verificoDuraciones: true, activo: retoActivo, libre, retos: borradores, comprobados: [...retosVerificados],
      practica: enLaboratorio ? retoActivo : undefined,
    });
    guardado.textContent = disponible
      ? trad("This browser saves your queries, the test CSV, and your progress.", "Este navegador guarda tus consultas, el CSV de prueba y tu progreso.")
      : trad("The browser could not save drafts. They remain available as long as this page is open.", "El navegador no pudo guardar los borradores. Permanecen disponibles mientras esta página siga abierta.");
  }

  function editarBorrador() {
    if (!salida.hidden) limpiarResultado("");
    Object.assign(borradorActual(), { sql: sql.value, csv: csv.value });
    guardar();
  }

  function actualizarProgreso() {
    const inicio = retoActivo < guia.length ? 0 : guia.length;
    const grupo = inicio === 0 ? guia : adicionales;
    const comprobados = grupo.filter((_, i) => retosVerificados.has(inicio + i)).length;
    medirAvance(comprobados, grupo.length);
    opcionesRetos.forEach(({ opcion, titulo }, indice) => {
      opcion.text = titulo + (retosVerificados.has(indice) ? trad(" · Verified", " · Comprobado") : "");
    });
    elemento("lab-titulo-reto").textContent = retoSelector.selectedOptions[0].text;
  }

  elemento("lab-ver-tabla").addEventListener("click", () => {
    if (muestra.hidden) edicion.open = true;
    elemento("lab-origen").focus({ preventScroll: true });
    elemento("lab-origen").scrollIntoView({ block: "start" });
  });
  elemento("lab-volver-sql").addEventListener("click", () => {
    sql.focus({ preventScroll: true });
    sql.scrollIntoView({ block: "center" });
  });
  const muestra = elemento("lab-muestra");
  const edicion = elemento<HTMLDetailsElement>("lab-editar-csv");
  const [campos, dia18, dia25] = dl752.trimEnd().split(/\r?\n/).map((fila) => fila.split(","));
  const columnas = ["vuelo", ...campos];
  const filas = [dia18, dia25].map(([fecha, ...horas]) =>
    ["DL752", Number(fecha.slice(-2)), ...horas.map((hora) => hora.slice(11, 16))]);
  muestra.append(nodo("strong", trad("Table vuelos · UTC timestamps", "Tabla vuelos · horas UTC")),
    tablaLaboratorio({ columnas, filas }, trad("Original DL752 reference", "Muestra original del DL752")),
    nodo("p", trad("Each row is a trip. The date is the departure day in New York. Times use UTC, a common clock for both airports. Selected fields are highlighted.", "Cada fila es un viaje. El día es el de salida en Nueva York. Las horas usan UTC, un reloj común para ambos aeropuertos. Se resaltan los campos de SELECT."), "nota"));
  const tablaOrigen = muestra.querySelector<HTMLElement>(".lab-tabla-scroll")!;
  const deslizar = nodo("p", trad("Scroll the table to view other columns.", "Desplaza la tabla para ver las demás columnas."), "nota");
  muestra.append(deslizar);
  new ResizeObserver(() => {
    deslizar.hidden = tablaOrigen.scrollWidth <= tablaOrigen.clientWidth;
  }).observe(tablaOrigen);
  const intermedia = elemento("lab-intermedia");
  intermedia.append(nodo("strong", trad("Reference example · tiempos", "Ejemplo de referencia · tiempos")),
    tablaLaboratorio({ columnas: ["dia", "total"], filas: [dia18, dia25].map((fila) => [
      Number(fila[0].slice(-2)), (Date.parse(fila[4].replace(" ", "T") + "Z") - Date.parse(fila[1].replace(" ", "T") + "Z")) / 60000,
    ]) }, trad("Sample totals", "Totales de la muestra original")),
    nodo("p", trad("In the example, the first SELECT requests dia and total. The second works on these two rows. This reference is fixed.", "En el ejemplo, el primer SELECT pide dia y total. El segundo trabaja sobre estas dos filas. Esta referencia es fija."), "nota"));

  function resaltarColumnas() {
    const aviso = elemento("lab-borrador-aviso");
    aviso.hidden = intermedia.hidden || sql.value === guia[5].inicio || sql.value === guia[5].solucion;
    aviso.textContent = trad("Your draft differs from the example. The example table tiempos stays the same as you edit. Check the columns in the first SELECT or reset the draft under “Draft and SQL engine”.", "Tu borrador difiere del ejemplo. La tabla tiempos de referencia no se recalcula al editar. Compara los campos del primer SELECT o restablece el borrador en «Borrador y motor SQL».");
    const seleccion = sql.value.match(/\bselect\b([\s\S]*?)\bfrom\b/i)?.[1].toLowerCase() ?? "";
    const campos: string[] = seleccion.match(/\w+/g) ?? [];
    for (const celda of muestra.querySelectorAll<HTMLTableCellElement>("td, th")) {
      celda.classList.toggle("campo-sql", seleccion.trim() === "*" || campos.includes(columnas[celda.cellIndex]));
    }
  }
  sql.addEventListener("input", resaltarColumnas);

  function mostrarMuestra() {
    muestra.hidden = modo !== "retos" || retoActivo >= guia.length || csv.value.trimEnd() !== dl752.trimEnd().replaceAll("\r", "");
    intermedia.hidden = muestra.hidden || retoActivo !== guia.length - 1;
    elemento("lab-borrador-aviso").hidden = true;
    if (muestra.hidden) edicion.open = true;
    else resaltarColumnas();
  }

  function cargarBorrador() {
    const enGuia = modo === "retos" && retoActivo < guia.length;
    elemento("lab-archivo").textContent = enGuia ? "dl752.csv" : "salidas.csv";
    elemento("lab-vista").hidden = !enGuia;
    if (!enLaboratorio) {
      elemento("lab-contexto").hidden = !enGuia;
      elemento("lab-extra").hidden = enGuia;
    }
    const actual = borradorActual();
    sql.value = actual.sql;
    if (modo === "libre") {
      const indice = ejemplos.findIndex(e => e.sql === actual.sql.trim());
      if (indice >= 0) {
        selector.selectedIndex = indice;
        mostrarEjemplo();
      }
    }
    sql.rows = Math.min(12, Math.max(5, actual.sql.split("\n").length + 1));
    sql.scrollTop = 0;
    pintarCodigo();
    csv.value = actual.csv;
    edicion.open = false;
    mostrarMuestra();
    deshacer.hidden = actual.anterior === undefined;
  }

  function limpiarResultado(mensaje: string) {
    flujo.limpiar();
    salida.hidden = !mensaje;
    resultados.replaceChildren();
    estado.textContent = mensaje;
    errorSql.hidden = true;
    retoEstado.hidden = true;
    elemento("lab-sql-continuar").hidden = true;
  }

  function textoConCodigo(destino: HTMLElement, texto: string) {
    destino.replaceChildren(...texto.split(/`([^`]+)`/g).map((parte, i) =>
      i % 2 === 0 ? parte : nodo("code", parte)));
  }

  function rellenarReto() {
    const reto = retos[retoActivo];
    retoSelector.value = String(retoActivo);
    actualizarProgreso();
    const aviso = adicionales[retoActivo - guia.length]?.aviso;
    elemento("lab-precaucion").hidden = !aviso;
    elemento("lab-precaucion").textContent = aviso ?? "";
    for (const id of ["lab-reto-pista", "lab-reto-esperado", "lab-reto-solucion"]) {
      elemento<HTMLDetailsElement>(id).open = false;
    }
    textoConCodigo(elemento("lab-pista-texto"), reto.pista);
    resaltarSql(elemento("lab-solucion-sql"), reto.solucion);
    textoConCodigo(elemento("lab-solucion-lectura"), reto.explicacion);
    elemento("lab-reto-resultados").replaceChildren(tablaLaboratorio(
      { columnas: reto.columnas, filas: reto.esperado }, trad("Expected rows for the exercise", "Filas esperadas para el ejercicio"),
    ));
    textoConCodigo(objetivo, reto.objetivo);
    const taller = retoActivo < guia.length;
    flujo.preparar({
      nombre: taller ? trad("Flights", "Vuelos") : "CSV",
      icono: "archivo",
      titulo: taller ? trad("From dl752.csv to vuelos", "De dl752.csv a vuelos") : trad("Read salidas.csv", "Leer salidas.csv"),
      texto: taller
        ? trad("DuckDB creates a temporary table called vuelos from your copy of the CSV. It extracts the departure day and keeps all four UTC timestamps for each flight.", "DuckDB crea la tabla temporal vuelos a partir de tu copia del CSV. Extrae el día y conserva los cuatro instantes UTC de cada operación.")
        : trad("DuckDB-Wasm uses your copy of the fictional departures file. Review the input rows in \"Edit the CSV\".", "DuckDB-Wasm usa tu copia del archivo de salidas ficticias. Revisa las filas de entrada en «Editar el CSV»."),
    }, {
      nombre: reto.operacion, icono: "sql", titulo: trad("Exercise objective", "Objetivo del ejercicio"), texto: reto.proceso,
    }, trad("The exercise asks ", "El ejercicio pide ") + reto.columnas.join(", ") + trad(". Run your draft to compare the columns and row count.", ". Ejecuta tu borrador para contrastar las columnas y el número de filas."));
  }

  function mostrarModo() {
    const conReto = modo === "retos";
    elemento("lab-ver-tabla").textContent = conReto ? trad("Data and hints", "Datos y pistas") : trad("View CSV", "Ver CSV");
    panelRetos.hidden = elemento("lab-ayuda").hidden = !conReto;
    panelLibre.hidden = conReto;
    sql.setAttribute("aria-describedby", conReto ? "lab-sql-objetivo" : "lab-ejemplo-ayuda");
    if (conReto) rellenarReto();
    cargarBorrador();
    limpiarResultado("");
  }

  function abrirReto(indice: number, enfocar = true) {
    if (!retoValido(indice)) return;
    retoActivo = indice;
    rellenarReto();
    cargarBorrador();
    limpiarResultado("");
    guardar();
    if (enfocar) {
      retoSelector.focus({ preventScroll: true });
      panelRetos.scrollIntoView({ block: "start" });
    }
  }

  function sustituirBorrador(entrada: EntradaSql, mensaje: string) {
    const actual = borradorActual();
    if (actual.sql === entrada.sql && actual.csv === entrada.csv) {
      limpiarResultado(trad("The editor already contains that query and that CSV.", "El editor ya contiene esa consulta y ese CSV."));
      sql.focus();
      return;
    }
    actual.anterior = { sql: actual.sql, csv: actual.csv };
    Object.assign(actual, entrada);
    cargarBorrador();
    guardar();
    limpiarResultado(mensaje);
    sql.focus();
  }

  function bloquearEdicion(bloqueado: boolean) {
    ejecutar.setAttribute("aria-busy", String(bloqueado));
    for (const control of [ejecutar, deshacer, reiniciar, restablecer, selector, cargarEjemplo, retoSelector, retoSolucion, retoSiguiente]) {
      control.disabled = bloqueado;
    }
    sql.readOnly = csv.readOnly = bloqueado;
    resultados.setAttribute("aria-busy", String(bloqueado));
  }

  resaltarSql(elemento("lab-vista-sql"), prepararTaller);
  selector.replaceChildren(...ejemplos.map(({ titulo }, indice) => new Option(titulo, String(indice))));
  function mostrarEjemplo() {
    elemento("lab-ejemplo-ayuda").textContent = ejemplos[Number(selector.value)].ayuda;
  }
  mostrarEjemplo();
  selector.addEventListener("change", mostrarEjemplo);
  cargarEjemplo.addEventListener("click", () => {
    sustituirBorrador(
      { sql: ejemplos[Number(selector.value)].sql, csv: csv.value },
      trad("Example ready. You can undo the change to restore your query.", "Ejemplo listo. Puedes deshacer el cambio para recuperar tu consulta."),
    );
  });

  const grupo = nodo("optgroup"), extras = nodo("optgroup");
  grupo.label = trad("DL752 guide", "Guía del DL752");
  extras.label = trad("Additional practice with departures", "Práctica adicional con salidas");
  const opcionesRetos = retos.map(({ titulo }, i) => {
    const principal = i < guia.length;
    const prefijo = principal ? (i + 1) + ". " : (enLaboratorio ? "" : "Extra ") + (i + 1 - guia.length) + ". ";
    const opcion = new Option(prefijo + titulo, String(i));
    (principal ? grupo : extras).append(opcion);
    return { opcion, titulo: opcion.text };
  });
  retoSelector.replaceChildren(...(enLaboratorio ? [extras] : [grupo, extras]));
  if (!enLaboratorio) elemento("lab-modo-retos").addEventListener("click", () => abrirReto(0));
  retoSelector.addEventListener("change", () => abrirReto(Number(retoSelector.value), false));
  retoSiguiente.addEventListener("click", () => abrirReto(retoActivo + 1));
  retoSolucion.addEventListener("click", () => sustituirBorrador(
    { sql: retos[retoActivo].solucion, csv: csv.value },
    trad("Solution in the editor. Run it or undo the change to return to your query.", "Solución en el editor. Ejecútala o deshaz el cambio para volver a tu consulta."),
  ));
  restablecer.addEventListener("click", () => sustituirBorrador(
    modo === "libre" ? defectoLibre : defectosRetos[retoActivo],
    trad("Draft reset to initial values. You can undo the change.", "Borrador restablecido a sus valores iniciales. Puedes deshacer el cambio."),
  ));
  deshacer.addEventListener("click", () => {
    const actual = borradorActual();
    if (!actual.anterior) return;
    Object.assign(actual, actual.anterior);
    actual.anterior = undefined;
    cargarBorrador();
    guardar();
    limpiarResultado(trad("You restored the previous query and CSV.", "Recuperaste la consulta y el CSV anteriores."));
    sql.focus();
  });
  csv.addEventListener("input", mostrarMuestra);
  csv.addEventListener("input", editarBorrador);
  sql.addEventListener("input", editarBorrador);

  ejecutar.addEventListener("click", async () => {
    const consulta = sql.value.trim();
    if (consulta.startsWith(".")) {
      limpiarResultado(trad("Dot commands belong to the DuckDB CLI. Run SHOW TABLES; to see tables and views in this session. Reading a CSV directly does not create a table.", "Los comandos con punto pertenecen a la CLI de DuckDB. Ejecuta SHOW TABLES; para ver las tablas y vistas de esta sesión. Leer un CSV directamente no crea una tabla."));
      sql.focus();
      return;
    }
    if (!consulta) {
      limpiarResultado(modo === "libre" ? trad("Write a query or use a SQL example.", "Escribe una consulta o usa un ejemplo de SQL.") : trad("Write a query or open the exercise hint.", "Escribe una consulta o abre la pista del ejercicio."));
      sql.focus();
      return;
    }
    const entrada = csv.value;
    const retoEjecutado = retoActivo;
    const modoEjecutado = modo;
    const mismoEjercicio = () => modo === modoEjecutado && (modo === "libre" || retoEjecutado === retoActivo);
    const mostrarSalida = alTerminarConsulta(ejecutar, sql);
    bloquearEdicion(true);
    limpiarResultado(sesion ? trad("Running the query...", "Ejecutando la consulta…") : trad("Starting DuckDB in the browser...", "Iniciando DuckDB en el navegador…"));
    try {
      sesion ??= await abrirMotor();
      const { motor, conexion } = sesion;
      const enGuia = modoEjecutado === "retos" && retoEjecutado < guia.length;
      const nombre = enGuia ? "dl752.csv" : "salidas.csv";
      if (entrada !== csvRegistrado || nombre !== archivo) {
        if (csvRegistrado !== undefined) await motor.dropFile(archivo);
        csvRegistrado = undefined;
        await motor.registerFileText(nombre, entrada);
        archivo = nombre;
        csvRegistrado = entrada;
      }
      if (enGuia) await conexion.query(prepararTaller);
      const tabla = await conexion.query(consulta);
      let comparaDuraciones = true;
      if (enGuia && retoEjecutado === 4) {
        // La variante queda aislada en una consulta de lectura. El día 18 dura 442 minutos.
        comparaDuraciones = false;
        const lectura = consulta.replace(/;\s*$/, "");
        if (!lectura.includes(";")) {
          try {
            const variante = await conexion.query(`${varianteLargo} SELECT * FROM (\n${lectura}\n) AS respuesta`);
            const campos = variante.schema.fields;
            const fila = variante.get(0);
            comparaDuraciones = variante.numRows === 1 && campos.length === 2 &&
              Number(fila?.[campos[0].name]) === 18 && Number(fila?.[campos[1].name]) === 442;
          } catch { /* Una sentencia que no sea una consulta no supera la variante. */ }
        }
      }
      if (mismoEjercicio()) {
        mostrarResultado(tabla, comparaDuraciones);
      }
    } catch (error) {
      if (mismoEjercicio()) {
        const { mensaje, detalle } = mensajeSql(error, sesion ? "consulta" : "arranque");
        estado.textContent = "";
        const diagnostico = elemento("lab-error-detalle");
        diagnostico.textContent = detalle;
        errorSql.querySelector("details")!.open = false;
        errorSql.hidden = false;
        mostrarVeredicto(elemento("lab-error-mensaje"), "error", trad("DuckDB could not execute the SQL", "DuckDB no pudo ejecutar el SQL"), mensaje);
        if (modo === "retos") flujo.error();
      }
    } finally {
      bloquearEdicion(false);
      if (mismoEjercicio()) mostrarSalida(salida);
    }
  });

  function comprobarReto(filas: readonly (readonly unknown[])[], total: number, comparaDuraciones = true) {
    if (modo !== "retos") return;
    const reto = retos[retoActivo];
    const resultado = filas.map((fila) => JSON.stringify(fila.map(String))).sort();
    const esperado = reto.esperado.map((fila) => JSON.stringify(fila.map(String))).sort();
    const coincide = total === esperado.length && resultado.length === esperado.length
      && resultado.every((fila, i) => fila === esperado[i]);
    const correcto = coincide && comparaDuraciones;
    let mensaje: string;
    if (correcto) {
      retosVerificados.add(retoActivo);
      actualizarProgreso();
      guardar();
      mensaje = reto.explicacion;
      const fin = retoActivo + 1 === guia.length || retoActivo + 1 === retos.length;
      const continuar = elemento<HTMLAnchorElement>("lab-comparar");
      elemento("lab-sql-continuar").hidden = false;
      retoSiguiente.hidden = fin;
      continuar.hidden = !fin;
      if (fin) {
        continuar.href = enLaboratorio ? import.meta.env.BASE_URL + "otro-vuelo/" : "#comparar";
        continuar.textContent = enLaboratorio ? trad("Start the final challenge", "Empezar el reto final") : trad("View flight comparison", "Ver en el comparador");
      } else {
        retoSiguiente.textContent = trad("Next · ", "Siguiente · ") + retos[retoActivo + 1].titulo;
      }
    } else if (coincide && !comparaDuraciones) {
      retosVerificados.delete(retoActivo);
      actualizarProgreso();
      guardar();
      mensaje = trad("Your query works on the original data. In the second sample, the September 18 flight takes 442 minutes. Write one query that finds the longer flight in either sample.", "Con estos datos aciertas, pero en la segunda muestra el 18 dura 442 minutos. Escribe una única consulta que compare duraciones aunque cambie el día ganador.");
    } else if (csv.value.trimEnd() !== (reto.csv ?? csvBase).replaceAll("\r", "")) {
      mensaje = trad("The CSV has changed. You can return to the exercise data with \"Reset this draft\".", "El CSV ha cambiado. Puedes volver a los datos del ejercicio con «Restablecer este borrador».");
    } else if (retoActivo === 1 && resultado[0] === JSON.stringify(["DL752", "18"]) && total === 1) {
      mensaje = trad("You selected September 18. Now change the condition to select September 25 instead.", "Has aislado el 18. Ahora cambia la condición para que quede solo el 25.");
    } else if (retoActivo === 1 && total === 2) {
      mensaje = trad("Both flights still appear. How can you exclude September 18 and keep only September 25?", "Aún aparecen dos viajes. Queremos una sola fila, la del 25. ¿Qué condición excluirá el día 18?");
    } else if (retoActivo === 2 && total === 2 && filas.every((fila) => Number(fila[1]) === (Number(fila[0]) === 18 ? 322 : 419))) {
      mensaje = trad("You measured the entire flight. AS tierra just names the column. Which timestamp should replace llegada to measure the time from gate departure to takeoff?", "Has medido el viaje completo. AS tierra solo da nombre a la columna. La espera empieza en la puerta y termina al despegar. ¿Qué hora debe sustituir a llegada?");
    } else if (retoActivo === 2 && filas.some((fila) => Number(fila[1]) < 0)) {
      mensaje = trad("The duration is negative. In date_diff, put the start time before the end time.", "Tu duración es negativa. En date_diff escribe primero el instante inicial y después el final.");
    } else if (retoActivo === 3 && filas[0]?.length === 3) {
      mensaje = trad("You have the day and two phases. Which timestamps mark landing and arrival at the gate?", "Ya están el día y dos tramos. ¿Qué dos relojes delimitan el recorrido desde la pista hasta la puerta de llegada?");
    } else if (retoActivo === 4 && total > 1) {
      mensaje = trad("There’s still more than one row. Sort by total in descending order and keep only the first row.", "Aún hay más de un viaje. Ordena por total de mayor a menor y limita el resultado a la primera fila.");
    } else if (retoActivo === 4 && Number(filas[0]?.[0]) === 18) {
      mensaje = trad("You selected the shorter flight. Check the sort order before applying LIMIT.", "Has elegido el viaje corto. Revisa en qué dirección ordenaste los minutos antes de aplicar LIMIT.");
    } else if (retoActivo === 5 && Number(filas[0]?.[0]) === 419) {
      mensaje = trad("The longer flight took 419 minutes. Which value from tiempos do you need to subtract to find the difference?", "419 es el viaje más largo. ¿Qué cifra de la tabla tiempos tienes que restarle para medir la distancia entre ambos?");
    } else if ("lecturaInicial" in reto && sql.value.trim() === reto.inicio.trim()) {
      mensaje = reto.lecturaInicial;
    } else if (total !== esperado.length) {
      mensaje = (ingles ? `The exercise asks for ${esperado.length} ${esperado.length === 1 ? "row" : "rows"} and your query returned ${total}. Compare the table with "Expected result" and open "View hint" to check the missing step.` : `El ejercicio pide ${esperado.length} ${esperado.length === 1 ? "fila" : "filas"} y tu consulta devolvió ${total}. Compara la tabla con «Resultado esperado» y abre «Ver pista» para revisar el paso que falta.`);
    } else {
      mensaje = trad("The number of rows matches. Compare the values and column order with the expected result.", "El número de filas coincide. Compara los valores y el orden de las columnas con el resultado esperado.");
    }
    retoEstado.hidden = false;
    const detalle = mostrarVeredicto(retoEstado, correcto ? "correcto" : "revisar",
      correcto ? trad("Exercise verified", "Ejercicio comprobado") : trad("Adjust the query", "Ajusta la consulta"), mensaje);
    if (!correcto) {
      const ver = nodo("button", trad("View expected result", "Ver resultado esperado"), "lab-enlace-control");
      ver.type = "button";
      ver.addEventListener("click", () => {
        const esperado = elemento<HTMLDetailsElement>("lab-reto-esperado");
        esperado.open = true;
        esperado.querySelector("summary")!.focus({ preventScroll: true });
        esperado.scrollIntoView({ block: "nearest" });
      });
      detalle.append(" ", ver);
    }
  }

  function explicarEjemplo() {
    if (modo !== "libre") return;
    const ejemplo = ejemplos.find(e => e.sql === sql.value.trim());
    if (!ejemplo) return;
    resultados.append(nodo("p", ejemplo.lectura, "lectura-ejemplo"));
    const indice = ejemplos.indexOf(ejemplo) + 1;
    if (indice === ejemplos.length) return;
    const siguiente = nodo("button", trad("Load example · ", "Cargar ejemplo · ") + ejemplos[indice].titulo, "lab-enlace-control");
    siguiente.type = "button";
    siguiente.onclick = () => {
      selector.selectedIndex = indice;
      cargarEjemplo.click();
    };
    resultados.append(siguiente);
  }

  function mostrarResultado(tabla: Awaited<ReturnType<AsyncDuckDBConnection["query"]>>, comparaDuraciones: boolean) {
    const columnas = tabla.schema.fields.map(({ name }) => name);
    if (columnas.includes("explain_value")) {
      if (modo === "retos") flujo.plan();
      if (modo === "libre") mostrarVeredicto(estado, "correcto", trad("Query executed", "Consulta ejecutada"), trad("DuckDB generated the execution plan.", "DuckDB generó el plan de ejecución."));
      else estado.textContent = trad("Execution plan", "Plan de ejecución");
      const plan = nodo("pre", tabla.toArray().map((fila) => String(fila.explain_value)).join("\n"), "lab-codigo");
      plan.tabIndex = 0;
      resultados.append(plan);
      explicarEjemplo();
      comprobarReto([], 0);
      return;
    }
    const filas = tabla.slice(0, 40).toArray().map((fila) => columnas.map((columna) => fila[columna]));
    if (modo === "retos") flujo.filas(tabla.numRows, columnas);
    const resumen = tabla.numRows > filas.length
      ? (ingles ? `Showing ${filas.length} of ${tabla.numRows} rows from the last statement.` : `Mostrando ${filas.length} de ${tabla.numRows} filas de la última sentencia.`)
      : `${tabla.numRows} ${tabla.numRows === 1 ? trad("row returned", "fila devuelta") : trad("rows returned", "filas devueltas")}${trad(" by the last statement.", " por la última sentencia.")}`;
    if (modo === "libre") mostrarVeredicto(estado, "correcto", trad("Query executed", "Consulta ejecutada"), resumen);
    else estado.textContent = resumen;
    resultados.append(tablaLaboratorio({ columnas, filas }, trad("DuckDB result", "Resultado de DuckDB")));
    explicarEjemplo();
    comprobarReto(filas, tabla.numRows, comparaDuraciones);
  }

  reiniciar.addEventListener("click", async () => {
    bloquearEdicion(true);
    try {
      await sesion?.motor.terminate();
      sesion = undefined;
      csvRegistrado = undefined;
      limpiarResultado(trad("Engine restarted. Run the query to reload your files and tables.", "Motor reiniciado. Ejecuta la consulta para volver a cargar sus archivos y tablas."));
    } catch (error) {
      limpiarResultado(trad("Could not restart the SQL engine.", "No se pudo reiniciar el motor de SQL."));
      resultados.replaceChildren(nodo("pre", String(error), "lab-codigo"));
    } finally {
      bloquearEdicion(false);
    }
  });

  mostrarModo();
  guardar();
  return (nuevoModo: ModoSql) => {
    if (modo === nuevoModo) return;
    modo = nuevoModo;
    mostrarModo();
  };
}
