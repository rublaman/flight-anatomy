import { trad, ingles } from "../idioma";
import { nodo } from "../ui/formato";
import { resaltarSql } from "./resaltado-sql";
import "./editor-sql.css";

export function mensajeSql(error: unknown, contexto: "arranque" | "consulta" | "vista-previa" = "consulta") {
  const detalle = error instanceof Error ? error.message : String(error);
  if (contexto === "arranque") return { mensaje: trad("DuckDB could not start. Press \"Run SQL\" to retry.", "DuckDB no pudo iniciarse. Pulsa «Ejecutar SQL» para reintentar."), detalle };
  if (detalle.includes("_setThrew is not defined")) {
    return { mensaje: trad("DuckDB didn’t return an error message. Check the names and commas, or restore the example.", "Esta versión del motor no ha devuelto el motivo del error. Comprueba los nombres y las comas o restaura el ejemplo."), detalle };
  }
  // La vista previa encierra el SELECT en una subconsulta. Sus líneas no coinciden con el editor.
  const numeroLinea = contexto === "consulta" && detalle.match(/\bLINE (\d+):/)?.[1];
  const ubicacion = numeroLinea ? (ingles ? ` on line ${numeroLinea}` : ` en la línea ${numeroLinea}`) : "";
  let mensaje = trad("DuckDB couldn’t run this query. Check the tables and expressions or open the diagnostics.", "DuckDB no pudo ejecutar esta consulta. Revisa las tablas y expresiones que usas o abre el diagnóstico.");
  if (detalle.includes("Parser Error")) {
    mensaje = (ingles ? `There is a syntax error${ubicacion}. Check the expression, commas, and quotes near the indicated point.` : `Hay un error de sintaxis${ubicacion}. Revisa la expresión, las comas y las comillas cerca del punto indicado.`);
  } else if (detalle.includes("Catalog Error") || detalle.includes("IO Error")) {
    mensaje = contexto === "vista-previa"
      ? trad("Check the file or function name. The file for this question is 'vuelos.parquet'.", "Revisa el nombre del archivo o de la función. El archivo de esta pregunta es 'vuelos.parquet'.")
      : (ingles ? `DuckDB cannot find a table, file, or function${ubicacion}. Check the name. If it's a temporary table or a Parquet file from this session, run the statement that creates it first.` : `DuckDB no encuentra una tabla, un archivo o una función${ubicacion}. Revisa el nombre. Si es una tabla temporal o un Parquet de esta sesión, ejecuta primero la sentencia que lo crea.`);
  } else if (detalle.includes("Binder Error")) {
    const columna = detalle.match(/Referenced column "([^"]+)" not found/)?.[1];
    mensaje = columna
      ? (ingles ? `DuckDB couldn’t find column «${columna}»${ubicacion}. Check its name in the source table.` : `DuckDB no encuentra la columna «${columna}»${ubicacion}. Comprueba cómo se llama en la tabla de origen.`)
      : (ingles ? `DuckDB does not recognize a column or the type of an expression${ubicacion}. Check the names, aliases, and types in the query.` : `DuckDB no reconoce una columna o el tipo de una expresión${ubicacion}. Comprueba los nombres, alias y tipos de la consulta.`);
  } else if (detalle.includes("Conversion Error") || detalle.includes("Invalid Input Error")) {
    mensaje = (ingles ? `There is a value or format that DuckDB cannot read${ubicacion}. Check the data types and conversions in the query.` : `Hay un valor o un formato que DuckDB no puede leer${ubicacion}. Comprueba los tipos de los datos y las conversiones de la consulta.`);
  }
  return { mensaje, detalle };
}

// Deshabilitar el botón durante la consulta puede mandar el foco al documento.
// Al terminar, respetamos a quien haya seguido navegando mientras tanto.
export function alTerminarConsulta(boton: HTMLButtonElement, sql?: HTMLTextAreaElement) {
  const desdeBoton = document.activeElement === boton;
  return (salida: HTMLElement) => {
    if (desdeBoton && document.activeElement === document.body) boton.focus({ preventScroll: true });
    if (document.activeElement !== boton && document.activeElement !== sql) return;
    const fin = salida.getBoundingClientRect().bottom;
    const cabecera = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0;
    const margen = boton.getBoundingClientRect().top - cabecera - 12;
    if (fin > innerHeight && margen > 0) window.scrollBy(0, Math.min(fin - innerHeight + 16, margen));
  };
}

export function montarEditorSql(sql: HTMLTextAreaElement, ejecutar: HTMLButtonElement) {
  // El textarea mantiene la edición nativa, el cursor y la selección.
  const editor = nodo("div", "", "edicion-sql");
  const color = nodo("pre");
  color.setAttribute("aria-hidden", "true");
  sql.before(editor);
  editor.append(color, sql);

  function alinearCodigo() {
    color.style.width = sql.clientWidth + "px";
    color.style.height = sql.clientHeight + "px";
    color.scrollTop = sql.scrollTop;
    color.scrollLeft = sql.scrollLeft;
  }
  function pintarCodigo() {
    resaltarSql(color, sql.value);
    alinearCodigo();
  }
  new ResizeObserver(alinearCodigo).observe(sql);
  sql.addEventListener("scroll", alinearCodigo);
  sql.addEventListener("input", pintarCodigo);
  pintarCodigo();

  ejecutar.setAttribute("aria-keyshortcuts", "Control+Enter Meta+Enter");
  const atajo = nodo("span", "", "atajo-sql");
  atajo.append(nodo("kbd", "Ctrl"), trad(" or ", " o "), nodo("kbd", "⌘"), " + ", nodo("kbd", "Enter"));
  ejecutar.after(atajo);
  sql.addEventListener("keydown", evento => {
    if (evento.key === "Enter" && (evento.ctrlKey || evento.metaKey) && !evento.isComposing) {
      evento.preventDefault();
      if (!evento.repeat) ejecutar.click();
    }
  });
  return pintarCodigo;
}
