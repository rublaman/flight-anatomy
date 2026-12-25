import varianteLargo from "./sql/variante-largo.sql?raw";
import { AsyncDuckDB, VoidLogger, selectBundle, type AsyncDuckDBConnection } from "@duckdb/duckdb-wasm";
import wasmMvp from "@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url";
import workerMvp from "@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url";
import wasmEh from "@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url";
import workerEh from "@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url";
import { elemento, nodo } from "./formato";
import guia from "./retos-dl752.json";
import consola from "./consola-sql.html?raw";
import { csv as salidas } from "./laboratorio-ducklake.json";
import dl752 from "./dl752.csv?raw";
import prepararTaller from "./sql/taller.sql?raw";
import { leerCsv, retos as adicionales } from "./laboratorio-retos";
import { resaltarSql } from "./resaltado-sql";
import { alTerminarConsulta, montarEditorSql } from "./editor-sql";
import { mostrarVeredicto } from "./veredicto";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "./laboratorio-estado";

import { tablaLaboratorio, type Tabla } from "./tabla";
export { tablaLaboratorio };

const ejemplos = [
  {
    titulo: "Leer el CSV",
    ayuda: "read_csv abre el archivo y header = true indica que la primera línea contiene los nombres de las columnas. Antes de ejecutar, cuenta los viajes del DL752 en el CSV.",
    lectura: "Cada línea de datos se convierte en una fila. En el CSV inicial, los ID 1 y 3 comparten el número DL752. El asterisco conserva todas las columnas.",
    sql: `SELECT *\nFROM ${leerCsv}\nORDER BY id;`,
  },
  {
    titulo: "Agrupar por vuelo",
    ayuda: "GROUP BY reúne las salidas de cada vuelo y SUM suma sus minutos. ¿Cuántas filas esperas si el mismo número aparece dos veces?",
    lectura: "Ahora cada fila representa un número de vuelo. Con los datos iniciales, DL752 suma 10 + 6 = 16 minutos y DL810 suma 4. Puedes comprobarlo en el CSV.",
    sql: `SELECT vuelo, sum(minutos) AS total_minutos\nFROM ${leerCsv}\nGROUP BY vuelo\nORDER BY vuelo;`,
  },
  {
    titulo: "Inspeccionar los tipos",
    ayuda: "Usa DESCRIBE para saber qué columnas puedes sumar. Busca minutos y vuelo en column_name.",
    lectura: "Lee column_type junto a cada nombre. BIGINT indica enteros y VARCHAR indica texto. Prueba a sustituir una duración por «sin dato», ejecuta de nuevo y comprueba el tipo de minutos. Recupera el número antes de seguir.",
    sql: `DESCRIBE SELECT * FROM ${leerCsv};`,
  },
  {
    titulo: "Crear una tabla temporal",
    ayuda: "CREATE TEMP TABLE crea una tabla temporal. Aquí OR REPLACE permite sustituir la copia llamada salidas al ejecutar de nuevo. Te servirá para consultar los mismos datos aunque edites el archivo.",
    lectura: "El último SELECT muestra la copia. Prueba a cambiar en «Editar el CSV» los 10 minutos del ID 1 por 14. A continuación usa «Consultar la tabla temporal» sin volver a crearla.",
    sql: `CREATE OR REPLACE TEMP TABLE salidas AS\nSELECT * FROM ${leerCsv};\n\nSELECT * FROM salidas ORDER BY id;`,
  },
  {
    titulo: "Consultar la tabla temporal",
    ayuda: "Ejecuta antes «Crear una tabla temporal» en esta sesión. Si ya lo hiciste, busca el ID 1 y compara sus minutos con el CSV.",
    lectura: "La consulta lee la tabla salidas tal como estaba al crearla. Si cambiaste 10 por 14 en el CSV después de copiarlo, aquí aún ves 10. Crea la tabla otra vez para actualizarla.",
    sql: "SELECT * FROM salidas ORDER BY id;",
  },
  {
    titulo: "Escribir y leer un Parquet",
    ayuda: "COPY guarda una copia en formato Parquet. read_parquet la abre y >= significa «mayor o igual que». ¿Entrará una salida de exactamente 6?",
    lectura: "El signo >= incluye el límite. Con los datos iniciales aparecen las salidas de 10 y 6 minutos. Los 4 del DL810 siguen en el Parquet y quedan fuera del resultado.",
    sql: `COPY (SELECT * FROM ${leerCsv})\nTO 'salidas.parquet' (FORMAT PARQUET);\n\nSELECT vuelo, minutos\nFROM read_parquet('salidas.parquet')\nWHERE minutos >= 6;`,
  },
  {
    titulo: "Plan de lectura de Parquet",
    ayuda: "Ejecuta antes «Escribir y leer un Parquet». EXPLAIN permite ver qué pasos prevé DuckDB para leer el archivo.",
    lectura: "Lee el plan desde abajo. En READ_PARQUET busca las columnas vuelo y minutos en Projections y la condición de 6 minutos en Filters. Para ver las filas, quita EXPLAIN y ejecuta de nuevo.",
    sql: "EXPLAIN SELECT vuelo, minutos\nFROM read_parquet('salidas.parquet')\nWHERE minutos >= 6;",
  },
];

export async function abrirMotor() {
  const { mainModule, mainWorker } = await selectBundle({
    mvp: { mainModule: wasmMvp, mainWorker: workerMvp },
    eh: { mainModule: wasmEh, mainWorker: workerEh },
  });
  if (!mainWorker) throw new Error("No se encontró un worker compatible con este navegador.");
  const motor = new AsyncDuckDB(new VoidLogger(), new Worker(mainWorker));
  try {
    await motor.instantiate(mainModule);
    return { motor, conexion: await motor.connect() };
  } catch (error) {
    await motor.terminate();
    throw error;
  }
}

type EntradaSql = { sql: string; csv: string };
type BorradorSql = EntradaSql & { anterior?: EntradaSql };
type ModoSql = "retos" | "libre";

const retos = [...guia.map((reto) => ({ ...reto, csv: dl752.trimEnd() })), ...adicionales];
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

export function mensajeSql(error: unknown, motorIniciado: boolean) {
  const detalle = error instanceof Error ? error.message : String(error);
  if (!motorIniciado) return { mensaje: "DuckDB no pudo iniciarse. Pulsa «Ejecutar SQL» para reintentar.", detalle };
  const numeroLinea = detalle.match(/\bLINE (\d+):/)?.[1];
  const ubicacion = numeroLinea ? ` en la línea ${numeroLinea}` : "";
  let mensaje = "DuckDB no pudo ejecutar esta consulta. Revisa las tablas y expresiones que usas o abre el diagnóstico.";
  if (detalle.includes("Parser Error")) {
    mensaje = `Hay un error de sintaxis${ubicacion}. Revisa la expresión, las comas y las comillas cerca del punto indicado.`;
  } else if (detalle.includes("Catalog Error") || detalle.includes("IO Error")) {
    mensaje = `DuckDB no encuentra una tabla, un archivo o una función${ubicacion}. Revisa el nombre. Si es una tabla temporal o un Parquet de esta sesión, ejecuta primero la sentencia que lo crea.`;
  } else if (detalle.includes("Binder Error")) {
    mensaje = `DuckDB no reconoce una columna o el tipo de una expresión${ubicacion}. Comprueba los nombres, alias y tipos de la consulta.`;
  } else if (detalle.includes("Conversion Error") || detalle.includes("Invalid Input Error")) {
    mensaje = `Hay un valor o un formato que DuckDB no puede leer${ubicacion}. Revisa el CSV y las conversiones de la consulta.`;
  }
  return { mensaje, detalle };
}

export function montarConsola(modoInicial: ModoSql) {
  const enLaboratorio = modoInicial === "libre";
  const clave = enLaboratorio ? claveSql + "-laboratorio" : claveSql;
  let modo = modoInicial;
  elemento("consola-sql").innerHTML = consola;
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
      ? "Este navegador guarda tus consultas, el CSV de prueba y tu progreso."
      : "El navegador no pudo guardar los borradores. Permanecen disponibles mientras esta página siga abierta.";
  }

  function editarBorrador() {
    if (!salida.hidden) limpiarResultado("");
    Object.assign(borradorActual(), { sql: sql.value, csv: csv.value });
    guardar();
  }

  function actualizarProgreso() {
    const inicio = retoActivo < guia.length ? 0 : guia.length;
    const grupo = inicio === 0 ? guia : adicionales;
    const comprobados = grupo.map((_, i) => retosVerificados.has(inicio + i));
    elemento("lab-reto-cuenta").textContent = comprobados.filter(Boolean).length + " de " + grupo.length + " comprobados";
    opcionesRetos.forEach(({ opcion, titulo }, indice) => {
      opcion.text = titulo + (retosVerificados.has(indice) ? " · Comprobado" : "");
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
  muestra.append(nodo("strong", "Tabla vuelos · horas UTC"),
    tablaLaboratorio({ columnas, filas }, "Muestra original del DL752"),
    nodo("p", "Cada fila es un viaje. El día es el de salida en Nueva York. Las horas usan UTC, un reloj común para ambos aeropuertos. Se resaltan los campos de SELECT.", "nota"));
  const tablaOrigen = muestra.querySelector<HTMLElement>(".lab-tabla-scroll")!;
  const deslizar = nodo("p", "Desplaza la tabla para ver las demás columnas.", "nota");
  muestra.append(deslizar);
  new ResizeObserver(() => {
    deslizar.hidden = tablaOrigen.scrollWidth <= tablaOrigen.clientWidth;
  }).observe(tablaOrigen);
  const intermedia = elemento("lab-intermedia");
  intermedia.append(nodo("strong", "Ejemplo de referencia · tiempos"),
    tablaLaboratorio({ columnas: ["dia", "total"], filas: [dia18, dia25].map((fila) => [
      Number(fila[0].slice(-2)), (Date.parse(fila[4].replace(" ", "T") + "Z") - Date.parse(fila[1].replace(" ", "T") + "Z")) / 60000,
    ]) }, "Totales de la muestra original"),
    nodo("p", "En el ejemplo, el primer SELECT pide dia y total. El segundo trabaja sobre estas dos filas. Esta referencia es fija.", "nota"));

  function resaltarColumnas() {
    const aviso = elemento("lab-borrador-aviso");
    aviso.hidden = intermedia.hidden || sql.value === guia[5].inicio || sql.value === guia[5].solucion;
    aviso.textContent = "Tu borrador difiere del ejemplo. La tabla tiempos de referencia no se recalcula al editar. Compara los campos del primer SELECT o restablece el borrador en «Borrador y motor SQL».";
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
      { columnas: reto.columnas, filas: reto.esperado }, "Filas esperadas para el ejercicio",
    ));
    textoConCodigo(objetivo, reto.objetivo);
  }

  function mostrarModo() {
    const conReto = modo === "retos";
    elemento("lab-ver-tabla").textContent = conReto ? "Datos y pistas" : "Ver CSV";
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
      limpiarResultado("El editor ya contiene esa consulta y ese CSV.");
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
      "Ejemplo listo. Puedes deshacer el cambio para recuperar tu consulta.",
    );
  });

  const grupo = nodo("optgroup"), extras = nodo("optgroup");
  grupo.label = "Guía del DL752";
  extras.label = "Práctica adicional con salidas";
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
    "Solución en el editor. Ejecútala o deshaz el cambio para volver a tu consulta.",
  ));
  restablecer.addEventListener("click", () => sustituirBorrador(
    modo === "libre" ? defectoLibre : defectosRetos[retoActivo],
    "Borrador restablecido a sus valores iniciales. Puedes deshacer el cambio.",
  ));
  deshacer.addEventListener("click", () => {
    const actual = borradorActual();
    if (!actual.anterior) return;
    Object.assign(actual, actual.anterior);
    actual.anterior = undefined;
    cargarBorrador();
    guardar();
    limpiarResultado("Recuperaste la consulta y el CSV anteriores.");
    sql.focus();
  });
  csv.addEventListener("input", mostrarMuestra);
  csv.addEventListener("input", editarBorrador);
  sql.addEventListener("input", editarBorrador);

  ejecutar.addEventListener("click", async () => {
    const consulta = sql.value.trim();
    if (consulta.startsWith(".")) {
      limpiarResultado("Los comandos con punto pertenecen a la CLI de DuckDB. Ejecuta SHOW TABLES; para ver las tablas y vistas de esta sesión. Leer un CSV directamente no crea una tabla.");
      sql.focus();
      return;
    }
    if (!consulta) {
      limpiarResultado(modo === "libre" ? "Escribe una consulta o usa un ejemplo de SQL." : "Escribe una consulta o abre la pista del ejercicio.");
      sql.focus();
      return;
    }
    const entrada = csv.value;
    const retoEjecutado = retoActivo;
    const modoEjecutado = modo;
    const mismoEjercicio = () => modo === modoEjecutado && (modo === "libre" || retoEjecutado === retoActivo);
    const mostrarSalida = alTerminarConsulta(ejecutar, sql);
    bloquearEdicion(true);
    limpiarResultado(sesion ? "Ejecutando la consulta…" : "Iniciando DuckDB en el navegador…");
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
        const { mensaje, detalle } = mensajeSql(error, Boolean(sesion));
        estado.textContent = "";
        const diagnostico = elemento("lab-error-detalle");
        diagnostico.textContent = detalle;
        errorSql.querySelector("details")!.open = false;
        errorSql.hidden = false;
        mostrarVeredicto(elemento("lab-error-mensaje"), "error", "DuckDB no pudo ejecutar el SQL", mensaje);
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
        continuar.textContent = enLaboratorio ? "Empezar el reto final" : "Ver en el comparador";
      } else {
        retoSiguiente.textContent = "Siguiente · " + retos[retoActivo + 1].titulo;
      }
    } else if (coincide && !comparaDuraciones) {
      retosVerificados.delete(retoActivo);
      actualizarProgreso();
      guardar();
      mensaje = "Con estos datos aciertas, pero en la segunda muestra el 18 dura 442 minutos. Escribe una única consulta que compare duraciones aunque cambie el día ganador.";
    } else if (csv.value.trimEnd() !== (reto.csv ?? csvBase).replaceAll("\r", "")) {
      mensaje = "El CSV ha cambiado. Puedes volver a los datos del ejercicio con «Restablecer este borrador».";
    } else if (retoActivo === 1 && resultado[0] === JSON.stringify(["DL752", "18"]) && total === 1) {
      mensaje = "Has aislado el 18. Ahora cambia la condición para que quede solo el 25.";
    } else if (retoActivo === 1 && total === 2) {
      mensaje = "Aún aparecen dos viajes. Queremos una sola fila, la del 25. ¿Qué condición excluirá el día 18?";
    } else if (retoActivo === 2 && total === 2 && filas.every((fila) => Number(fila[1]) === (Number(fila[0]) === 18 ? 322 : 419))) {
      mensaje = "Has medido el viaje completo. AS tierra solo da nombre a la columna. La espera empieza en la puerta y termina al despegar. ¿Qué hora debe sustituir a llegada?";
    } else if (retoActivo === 2 && filas.some((fila) => Number(fila[1]) < 0)) {
      mensaje = "Tu duración es negativa. En date_diff escribe primero el instante inicial y después el final.";
    } else if (retoActivo === 3 && filas[0]?.length === 3) {
      mensaje = "Ya están el día y dos tramos. ¿Qué dos relojes delimitan el recorrido desde la pista hasta la puerta de llegada?";
    } else if (retoActivo === 4 && total > 1) {
      mensaje = "Aún hay más de un viaje. Ordena por total de mayor a menor y limita el resultado a la primera fila.";
    } else if (retoActivo === 4 && Number(filas[0]?.[0]) === 18) {
      mensaje = "Has elegido el viaje corto. Revisa en qué dirección ordenaste los minutos antes de aplicar LIMIT.";
    } else if (retoActivo === 5 && Number(filas[0]?.[0]) === 419) {
      mensaje = "419 es el viaje más largo. ¿Qué cifra de la tabla tiempos tienes que restarle para medir la distancia entre ambos?";
    } else if ("lecturaInicial" in reto && sql.value.trim() === reto.inicio.trim()) {
      mensaje = reto.lecturaInicial;
    } else if (total !== esperado.length) {
      mensaje = `El ejercicio pide ${esperado.length} ${esperado.length === 1 ? "fila" : "filas"} y tu consulta devolvió ${total}. Compara la tabla con «Resultado esperado» y abre «Ver pista» para revisar el paso que falta.`;
    } else {
      mensaje = "El número de filas coincide. Compara los valores y el orden de las columnas con el resultado esperado.";
    }
    retoEstado.hidden = false;
    const detalle = mostrarVeredicto(retoEstado, correcto ? "correcto" : "revisar",
      correcto ? "Ejercicio comprobado" : "Ajusta la consulta", mensaje);
    if (!correcto) {
      const ver = nodo("button", "Ver resultado esperado", "lab-enlace-control");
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
    const siguiente = nodo("button", "Cargar ejemplo · " + ejemplos[indice].titulo, "lab-enlace-control");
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
      if (modo === "libre") mostrarVeredicto(estado, "correcto", "Consulta ejecutada", "DuckDB generó el plan de ejecución.");
      else estado.textContent = "Plan de ejecución";
      const plan = nodo("pre", tabla.toArray().map((fila) => String(fila.explain_value)).join("\n"), "lab-codigo");
      plan.tabIndex = 0;
      resultados.append(plan);
      explicarEjemplo();
      comprobarReto([], 0);
      return;
    }
    const filas = tabla.slice(0, 40).toArray().map((fila) => columnas.map((columna) => fila[columna]));
    const resumen = tabla.numRows > filas.length
      ? `Mostrando ${filas.length} de ${tabla.numRows} filas de la última sentencia.`
      : `${tabla.numRows} ${tabla.numRows === 1 ? "fila devuelta" : "filas devueltas"} por la última sentencia.`;
    if (modo === "libre") mostrarVeredicto(estado, "correcto", "Consulta ejecutada", resumen);
    else estado.textContent = resumen;
    resultados.append(tablaLaboratorio({ columnas, filas }, "Resultado de DuckDB"));
    explicarEjemplo();
    comprobarReto(filas, tabla.numRows, comparaDuraciones);
  }

  reiniciar.addEventListener("click", async () => {
    bloquearEdicion(true);
    try {
      await sesion?.motor.terminate();
      sesion = undefined;
      csvRegistrado = undefined;
      limpiarResultado("Motor reiniciado. Ejecuta la consulta para volver a cargar sus archivos y tablas.");
    } catch (error) {
      limpiarResultado("No se pudo reiniciar el motor de SQL.");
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
