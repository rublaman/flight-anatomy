import { trad } from "../../idioma";
import "./historial.css";
import { mapaVersiones } from "./mapa-versiones";
import { elemento } from "../../ui/formato";
import { bloqueSql } from "../../duckdb/resaltado-sql";
import meta from "../../datos/capturas/metadatos.json";
import { acciones, control, opciones, origen, practica, pregunta, suma, versiones } from "./evidencia-historial";
import { montarCorreccion } from "./publicacion";
import { montarConsumidor } from "./consumidor";

const comparaciones = [
  { a: 2, b: 3, clase: trad("Correction", "Corrección"), razon: trad("ID 1 goes from 10 to 14. The table retains five rows and the sum rises to 44 min.", "El id 1 pasa de 10 a 14. La tabla conserva cinco filas y la suma sube a 44 min.") },
  { a: 1, b: 2, clase: trad("Batch addition", "Alta de un lote"), razon: trad("August adds IDs 4 and 5 in another file. The three September departures are preserved.", "Agosto aporta los ids 4 y 5 en otro archivo. Las tres salidas de septiembre se conservan.") },
  { a: 2, b: 4, clase: trad("Correction and removal", "Corrección y baja"), razon: trad("ID 1 gains 4 minutes and deleting ID 2 removes 4 minutes. The total stays at 40 minutes across four rows instead of five. The next load rolls back because of a duplicate, so it creates no new snapshot.", "El id 1 gana 4 min y el id 2 desaparece con sus 4 min. La suma sigue en 40 min con cuatro filas en vez de cinco. La carga duplicada posterior se revierte sin crear versión.") },
  { a: 3, b: 4, clase: trad("Removal", "Baja"), razon: trad("ID 2 is removed. Its 4 min explain why the total drops from 44 to 40.", "Se retira el id 2. Sus 4 min explican que el total baje de 44 a 40.") },
  { a: 4, b: 5, clase: trad("September replacement", "Sustitución de septiembre"), razon: trad("The replacement keeps August and the 14 min value for ID 1. When one 6-min departure is replaced by a 3-min one, the sum drops to 37.", "La sustitución mantiene agosto y el valor de 14 min del id 1. Al cambiar una salida de 6 min por otra de 3, la suma baja a 37.") },
  { a: 5, b: 6, clase: trad("Schema change", "Cambio de esquema"), razon: trad("Adding the gate column brings the number of text columns to three. All four gate values are NULL. DuckLake reuses both files.", "La columna puerta añade un tercer texto. Sus cuatro valores son NULL. Se reutilizan ambos archivos.") },
  { a: 6, b: 7, clase: trad("Compaction", "Compactación"), razon: trad("DuckLake combines two files into one. It retains four rows, five columns, and 37 minutes.", "DuckLake reúne dos archivos en uno. Conserva las cuatro filas, las cinco columnas y los 37 min.") },
];

function parActual() {
  return comparaciones[control("m4-par").selectedIndex];
}

function comparar() {
  const { a, b } = parActual();
  const estados = [a, b].map(v => {
    const { tabla, archivos } = versiones[v];
    const { columnas, tabla: tablaId } = meta.versiones.find(m => m.version === v)!;
    return { v, archivos, columnas, tablaId, filas: tabla!.filas };
  });
  const [antes, despues] = estados;
  mapaVersiones(elemento("m4-mapa"), a, b);
  const ids = [...new Set(estados.flatMap(e => e.filas.map(f => Number(f[0]))))].sort();
  const filas = ids.map(id => {
    const [x, y] = estados.map(e => e.filas.find(f => f[0] === id)?.[3]);
    const cambio = x === undefined ? trad("Addition", "Alta") : y === undefined ? trad("Removal", "Baja") : x !== y ? trad("Update", "Modificación") : trad("Unchanged", "Igual");
    return `<tr class="${x !== y ? "hist-elegida" : ""}"><th>${id}</th><td>${x ?? "—"}</td><td>${y ?? "—"}</td><td>${cambio}</td></tr>`;
  });
  elemento("m4-filas").innerHTML = `<h3>${trad("Minutes per ID", "Minutos por id")}</h3>
    <table aria-label="${trad("Changes by ID", "Cambios por id")}"><thead><tr><th>Id</th><th>V${a}</th><th>V${b}</th><th>${trad("Change", "Cambio")}</th></tr></thead>
    <tbody>${filas.join("")}<tr><th>Total</th><td>${suma(antes.filas)}</td><td>${suma(despues.filas)}</td><td>min</td></tr>
    <tr><th>${trad("Rows", "Filas")}</th><td>${antes.filas.length}</td><td>${despues.filas.length}</td><td>${trad("visible", "visibles")}</td></tr></tbody></table>
    <p class="nota">${trad("A dash means the ID is missing from that version. We compare rows by business key. Reloading a batch can rewrite a departure even if its values stay the same.", "El guion indica que el id está ausente. Comparamos claves de negocio. Una recarga puede volver a escribir incluso una salida idéntica.")}</p>`;
  elemento("m4-catalogo").innerHTML = `<h3>${trad("Departure schema · table", "Esquema de salidas · tabla")} ${antes.tablaId}</h3>
    <table aria-label="${trad("User columns by type", "Columnas de usuario por tipo")}"><thead><tr><th>${trad("Version", "Versión")}</th><th>${trad("Integers", "Enteros")}</th><th>${trad("Text columns", "Textos")}</th><th>Total</th></tr></thead>
    <tbody>${estados.map(e => `<tr><th>V${e.v}</th><td>${e.columnas.filter(c => c.tipo === "int32").length}</td>
      <td>${e.columnas.filter(c => c.tipo === "varchar").length}</td><td>${e.columnas.length}</td></tr>`).join("")}</tbody></table>
    <p class="nota">${trad("Columns in V", "Columnas en V")}${b} · ${despues.columnas.map(c => c.nombre).join(", ")}.${b >= 6 ? trad(" The four gates are NULL.", " Las cuatro puertas son NULL.") : ""}</p>
    <h3>${trad("Data files at each step", "Archivos de datos en cada paso")}</h3>
    ${estados.map(e => `<div class="hist-banda"><strong>V${e.v}</strong>${e.archivos.map(ar => `<span>${ar.datos.replace(".parquet", "")}${ar.borrados ? " *" : ""}</span>`).join("")}</div>`).join("")}
    <p class="nota">${trad("* A delete file marks some rows in this file as deleted.", "* Archivo con posiciones excluidas por un archivo de borrado.")}</p>`;
  elemento("m4-sql").replaceChildren(
    bloqueSql(estados.map(e => `SELECT * FROM lago.salidas AT (VERSION => ${e.v}) ORDER BY id;`).join("\n")),
    bloqueSql(meta.sqlColumnas),
    bloqueSql(meta.sqlCambios),
  );
}

function montarComparacion() {
  const seis = meta.versiones.find(m => m.version === 6)!;
  elemento("m4").innerHTML = `
    <header class="lab-intro"><strong>${trad("M4 · Native recording", "M4 · Captura nativa")}</strong><h2 id="m4-titulo">${trad("Reconstruct what changed", "Reconstruir qué cambió")}</h2>
      <p>${trad("Follow ID 1 from V2 to V3. Then try V2 → V4, where both totals are 40 minutes. Compare each ID and its minutes to discover what changed. Then test the other pairs. If the rows match, review the columns and files.", "Sigue el ID 1 de V2 a V3. Luego prueba V2 → V4, donde ambas versiones suman 40 minutos. Compara cada ID y sus minutos para descubrir qué ha cambiado. Después prueba las otras parejas. Si las filas coinciden, revisa las columnas y los archivos.")}</p>
      <p class="nota">${origen}</p>
      <a href="#incremental">${trad("Simulate incremental updates", "Simular cambios incrementales")}</a> ·
      <a href="#esquema">${trad("Test a schema change and compaction", "Ensayar un cambio de esquema y compactar")}</a></header>
    <form id="m4-form">
      <div class="hist-linea">
        <label>${trad("Compare with", "Comparar con")} <select id="m4-par">${opciones(comparaciones.map(p => `V${p.a} → V${p.b}`))}</select></label>
        ${pregunta("m4-clase", trad("Which change explains these clues?", "¿Qué cambio explica estas pistas?"),
          comparaciones.map((p, i): [string, string] => [String(i), p.clase]).sort((a, b) => a[1].localeCompare(b[1])))}
      </div>
      <div id="m4-mapa"></div>
      <p>${trad("For the corrected report, compare V2 → V3 and follow ID 1. Check the file and position in ", "Para el informe corregido, elige V2 → V3 y sigue el ID 1. Comprueba el archivo y la posición en ")}
        <a href="#f4">F4 · ${trad("Choose an export", "Elegir una exportación")}</a> ·
        <a href="${import.meta.env.BASE_URL}arquitectura/#catalogo">${trad("Real pilot inventory", "Inventario del piloto real")}</a></p>
      <div class="hist-par"><div id="m4-filas"></div><div id="m4-catalogo"></div></div>
      <h3>${trad("Diff · from V4 to V5", "Contraste · de V4 a V5")}</h3>
      <p>${trad("Always answer these two questions using the V4 and V5 lists, regardless of the previous pair. Find an ID that appears only in V5 and one that has disappeared.", "Responde estas dos preguntas siempre con las listas de V4 y V5, sea cual sea la pareja anterior. Busca un ID que solo aparezca en V5 y otro que haya dejado de aparecer.")}</p>
      <div class="hist-linea">${[4, 5].map(v => `<span><strong>V${v} ${trad("· IDs", "· ids")}</strong> ${versiones[v].tabla!.filas.map(f => f[0]).join(", ")}</span>`).join("")}</div>
      <div class="hist-linea">${pregunta("m4-entra", trad("ID added", "Id que entra"), [1, 2, 3, 4, 5, 6])}
      ${pregunta("m4-sale", trad("ID removed", "Id que sale"), [1, 2, 3, 4, 5, 6])}</div>
      ${acciones(trad("Look for a dash in each column. A dash in the first column only means the ID is new. Compare V6 with V7 to see a change in storage alone.", "Busca el guion en cada columna. Si solo aparece en la primera, el id es nuevo. Prueba también V6 → V7 para aislar un cambio físico."))}
    </form>
    <div class="hist-par">
      <div><h3>${trad("Before and after the update in snapshot 3", "Las dos imágenes del cambio 3")}</h3>
        <p>${trad("V3 returns 14 min for ID 1. The change log includes both ends of the requested range, so requesting 3 through 3 shows the row before and after the update.", "La lectura de V3 devuelve 14 min para el id 1. El registro de cambios de 3 a 3 incluye ambos extremos y muestra el antes y el después.")}</p>
        ${meta.cambios.map(c => `<p><code>${c.tipo}</code> · rowid ${c.row_id} ${trad("· ID", "· id")} ${c.id} · <strong>${c.minutos} min</strong></p>`).join("")}
        <p class="nota">${trad("The engine identifies a row by its rowid. The row’s position can change when a Parquet file is rewritten.", "El rowid identifica la fila en el motor. La posición dentro de un Parquet puede cambiar al reescribirlo.")}</p></div>
      <div><h3>${trad("One version, two reads", "Una versión, dos lecturas")}</h3>
        <p>${trad("V6 originally used", "En V6 había")} ${versiones[6].archivos.length} ${trad("files. After compaction, re-reading V6 uses", "archivos. Tras compactar, la relectura de V6 usa")} ${seis.archivosTrasCompactar} ${trad("file and still returns 37 min. The strip above shows the original file inventory.", "archivo y mantiene los 37 min. La banda de arriba conserva el inventario original.")}</p>
        <p class="nota">${trad("The V7 Parquet file records provenance in", "El Parquet de V7 registra la procedencia con")} ${meta.internas.map(c => `<code>${c}</code>`).join(trad(" and ", " y "))}${trad(". These internal columns are outside the user schema.", ". Estas columnas internas quedan fuera del esquema de usuario.")}</p></div>
    </div>
    <details><summary>${trad("SQL used to record the historical query, catalog and changes", "SQL de la captura · lectura histórica, catálogo y cambios")}</summary>
      <p>${trad("The catalog links schema, table, and columns via their keys. Each entry applies from the initial snapshot inclusive to the end exclusive. If the end is NULL, it remains in effect.", "El catálogo enlaza esquema, tabla y columnas por sus claves. Cada entrada rige desde el snapshot inicial incluido hasta el final excluido. Si el final es NULL, sigue vigente.")}</p>
      <div id="m4-sql"></div>
    </details>
    <section id="incremental" tabindex="-1" aria-label="${trad("Incremental updates", "Cambios incrementales")}"></section>
    <div class="paso-guia"><span>${trad("Replay the recording from the first load to see how each version was created.", "Para ver cómo se creó cada versión, recorre la grabación desde la primera carga.")}</span>
      <a href="#ducklake-nativo">${trad("Replay the nine operations", "Reproducir las nueve operaciones")}</a></div>
    <p>${trad("Optional exercise · ", "Ampliación opcional · ")}<a href="${import.meta.env.BASE_URL}tecnologia/#f5">${trad("Predict which Parquet row groups will be read", "Predecir qué grupos se abren en Parquet")}</a></p>`;
  control("m4-par").onchange = () => { control("m4-clase").value = ""; };
  practica("m4", comparar, () => {
    const { clase, razon } = parActual();
    const acierto = control("m4-clase").value === String(control("m4-par").selectedIndex) &&
      control("m4-entra").value === "6" && control("m4-sale").value === "3";
    return [acierto, `${clase}. ${razon} ${trad("From V4 to V5, ID 6 is added and ID 3 is removed.", "De V4 a V5 entra el id 6 y sale el 3.")}`];
  });
}

export function montarHistorial() {
  elemento("historial-practicas").innerHTML = `
    <section id="f4" aria-labelledby="f4-titulo" tabindex="-1"></section>
    <section id="m4" aria-labelledby="m4-titulo" tabindex="-1"></section>`;
  montarCorreccion();
  montarComparacion();
  montarConsumidor();
}
