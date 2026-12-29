import { nodo } from "../ui/formato";

const palabras = new Set((
  "ADD ALL ALTER ANALYZE AND AS ASC AT ATTACH BEGIN BETWEEN BY CALL CASE CHECK COLUMN COMMIT CONFLICT " +
  "COPY CREATE CROSS DATABASE DEFAULT DELETE DESC DESCRIBE DETACH DISTINCT DO DROP ELSE END EXCEPT " +
  "EXCLUDE EXISTS EXPLAIN EXPORT FILTER FIRST FOLLOWING FOR FOREIGN FORMAT FROM FULL GROUP HAVING IF " +
  "ILIKE IMPORT IN INNER INSERT INSTALL INTERSECT INTO IS JOIN KEY LAST LEFT LIKE LIMIT LOAD MATERIALIZED " +
  "MERGE NOT NOTHING NULLS OFFSET ON OR ORDER OUTER OVER PARTITION PIVOT PRECEDING PRIMARY QUALIFY " +
  "RANGE RECURSIVE REFERENCES RENAME REPLACE RETURNING RIGHT ROLLBACK ROW ROWS SCHEMA SELECT SET SHOW " +
  "TABLE TEMP TEMPORARY THEN TO TRANSACTION UNION UNIQUE UNPIVOT UPDATE USE USING VALUES VERSION VIEW " +
  "WHEN WHERE WINDOW WITH"
).split(" "));
const tipos = new Set((
  "BIGINT BLOB BOOL BOOLEAN CHAR DATE DECIMAL DOUBLE FLOAT HUGEINT INT INTEGER INTERVAL JSON NUMERIC " +
  "REAL SMALLINT TEXT TIME TIMESTAMP TIMESTAMPTZ TINYINT UBIGINT UUID VARCHAR"
).split(" "));

// Las comillas y los comentarios se consumen enteros, incluso mientras se escriben.
const tokens = /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*'?|"(?:""|[^"])*"?|\$\$[\s\S]*?(?:\$\$|$)|\?|\$[\p{L}\d_]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[\p{L}_][\p{L}\p{N}_$]*|[=<>!+*/%|:~-]+/gu;

function categoria(texto: string, sql: string, fin: number) {
  if (texto.startsWith("--") || texto.startsWith("/*")) return "comentario";
  if (texto.startsWith("'") || texto.startsWith("$$")) return "literal";
  if (texto.startsWith('"')) return "identificador";
  if (texto === "?" || texto.startsWith("$")) return "parametro";
  if (/^[\d.]/.test(texto)) return "numero";
  if (/^[=<>!+*/%|:~-]/.test(texto)) return "operador";
  const clave = texto.toUpperCase();
  if (palabras.has(clave)) return "palabra";
  if (tipos.has(clave)) return "tipo";
  if (["NULL", "TRUE", "FALSE"].includes(clave)) return "numero";
  if (/^\s*\(/.test(sql.slice(fin))) return "funcion";
}

export function resaltarSql(destino: HTMLElement, sql = destino.textContent ?? "") {
  const contenido = document.createDocumentFragment();
  let posicion = 0;
  for (const { 0: texto, index } of sql.matchAll(tokens)) {
    const fin = index + texto.length;
    const clase = categoria(texto, sql, fin);
    if (!clase) continue;
    if (posicion < index) contenido.append(sql.slice(posicion, index));
    contenido.append(nodo("span", texto, "sql-" + clase));
    posicion = fin;
  }
  contenido.append(sql.slice(posicion));
  destino.replaceChildren(contenido);
}

export function bloqueSql(sql: string) {
  const bloque = nodo("pre", undefined, "lab-codigo");
  bloque.tabIndex = 0;
  resaltarSql(bloque, sql);
  return bloque;
}

// Solo los ejemplos estáticos. Las consultas dinámicas se pintan al cambiar de vista.
for (const ejemplo of document.querySelectorAll<HTMLElement>("code[data-sql]")) resaltarSql(ejemplo);
