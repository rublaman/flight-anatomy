import { trad } from "../../idioma";
import "./primeros.css";
import { elemento } from "../../ui/formato";
import { motorVuelo } from "../../taller/laboratorio-motor";
import { guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import datos from "../../datos/capturas/laboratorio-ducklake.json";
import base from "../../datos/practicas/equipajes.csv?raw";
import extra from "../../datos/practicas/equipajes-extra.csv?raw";
import crear from "../../sql/laboratorio/lab-vista.sql?raw";
import sumandos from "../../sql/laboratorio/lab-sumandos.sql?raw";
import codigos from "../../sql/laboratorio/lab-codigos.sql?raw";
import sustituir from "../../sql/laboratorio/lab-revision.sql?raw";
import lotes from "../../sql/laboratorio/lab-lotes.sql?raw";

const fichas = {
  f1: {
    titulo: trad("How many rows did you request?", "¿Cuántas filas has pedido?"), nivel: trad("Easy · 3 min", "Fácil · 3 min"),
    lectura: trad("Find LIMIT 1 in the query. Switch between options and compare the number of rows SQL returns with the number displayed.", "Busca LIMIT 1 dentro de pedido. Al cambiar de operación, compara el total que devuelve SQL con las filas que ves en pantalla."),
    ejemplo: trad("SELECT picks columns. ORDER BY id sorts the three departures by key. Compare showing just one row on screen with requesting one row using LIMIT 1. You see one departure in both cases. How many rows does each query return?", "SELECT elige columnas. ORDER BY id ordena las tres salidas por su clave. Compara «Solo una en pantalla» con «Pedir una con LIMIT 1». En ambos casos verás una salida. ¿Cuántas filas devuelve la consulta en cada caso?"),
    opciones: [trad("Only one on screen", "Solo una en pantalla"), trad("Request one with LIMIT 1", "Pedir una con LIMIT 1"), trad("Show all", "Mostrar todo")],
    variante: trad("Reverse the order (DESC)", "Invertir el orden (DESC)"), prevision: trad("Rows the engine will count", "Filas que contará el motor"), respuestas: ["1", "3"],
    pista: trad("Look inside the parentheses. If the inner query includes LIMIT 1, the outer query counts just one row.", "Lee primero lo que hay entre paréntesis después de pedido. Si ahí aparece LIMIT 1, solo una fila pasa al recuento."),
    solucion: trad("The screen may hide two rows without changing the result. LIMIT 1 inside the query does reduce the set. In descending order, the first ID goes from 1 to 3.", "La pantalla puede ocultar dos filas sin cambiar el resultado. LIMIT 1 dentro de la consulta sí reduce el conjunto. En orden descendente el primer ID pasa de 1 a 3."),
    siguiente: "#m1", paso: trad("Compare a view and a copy", "Comparar una vista y una copia"), fuente: "sql/query_syntax/limit",
  },
  m1: {
    titulo: trad("View or copy?", "¿Vista o copia?"), nivel: trad("Intermediate level · 7 min", "Nivel medio · 7 min"),
    lectura: trad("Follow the same ID in the current and saved columns. The first reads the view and the second reads the copy. Check when the copy was created.", "Sigue el mismo ID en las columnas actual y guardado. La primera lee la vista y la segunda lee la copia. Comprueba en qué momento se creó la copia."),
    ejemplo: trad("DL752 totals 10 + 6 = 16 min. The view reads the source each time. The copy keeps the two original rows. If you change ID 1 from 10 to 14 in the source, what total will each show?", "El DL752 suma 10 + 6 = 16 min. La vista vuelve a consultar el origen cada vez. La copia conserva las dos filas del momento en que se creó. Si corriges el ID 1 de 10 a 14 en el origen, ¿qué total leerás en cada una?"),
    opciones: [trad("Fix the source", "Corregir el origen"), trad("Regenerate after correction", "Regenerar tras corregir"), trad("Initial state", "Estado inicial")],
    variante: trad("Change only ID 2 from 4 to 14", "Cambiar solo el ID 2 de 4 a 14"), prevision: trad("View and copy, in minutes", "Vista y copia, en minutos"), respuestas: ["16 y 16", "20 y 16", "20 y 20"],
    pista: trad("Find the row you changed. Does it match the DL752 filter? When did you make the copy?", "Localiza el ID modificado. ¿Pasa el filtro del DL752? ¿Cuándo se escribió la copia?"),
    solucion: trad("The view re-reads 14 + 6. The copy stays at 10 + 6 until regenerated. ID 2 belongs to DL810 and is excluded from both sums.", "La vista relee 14 + 6. La copia sigue en 10 + 6 hasta regenerarla. El ID 2 pertenece al DL810 y queda fuera de ambas sumas."),
    siguiente: "#f2", paso: trad("Preserve leading zeros in codes", "Conservar los ceros de los códigos"), fuente: "sql/statements/create_view",
  },
  f2: {
    titulo: trad("A code with zeros", "Un código con ceros"), nivel: trad("Easy · 5 min", "Fácil · 5 min"),
    lectura: trad("The query shows both forms of the code. Your choice determines whether it counts lote (text) or numero (integer). If two labels become the same number, can you still tell which batch a bag belongs to?", "El SQL muestra ambos formatos. La operación elegida determina qué columna se cuenta, lote (texto) o numero (entero). Si dos etiquetas distintas producen el mismo número, ¿podrías saber a cuál pertenece una maleta?"),
    ejemplo: trad("Each row in equipajes.csv identifies a different batch. Labels 003 and 03 distinguish two batches. Compare \"Convert to integer\" with \"Keep as text\". How many distinct codes remain? Repeat with A03 and observe if the count changes.", "Cada fila de equipajes.csv identifica un lote distinto. Las etiquetas 003 y 03 distinguen dos lotes. Compara «Convertir a entero» con «Conservar como texto». ¿Cuántos códigos distintos quedan? Repite con A03 y observa si el recuento cambia."),
    opciones: [trad("Convert to integer", "Convertir a entero"), trad("Keep as text", "Conservar como texto")],
    variante: trad("Add batch A03", "Añadir el lote A03"), prevision: trad("Distinct values excluding NULL", "Valores distintos sin contar NULL"), respuestas: ["1", "3", "4"],
    pista: trad("Compare original characters with the number. Could you reconstruct the zeros without the CSV?", "Compara los caracteres originales con el número. ¿Podrías reconstruir los ceros sin el CSV?"),
    solucion: trad("003, 03, and 3 become the same number. CAST would fail to convert A03 to integer. TRY_CAST returns NULL, which is excluded from the count. As text, A03 counts as a fourth code.", "003, 03 y 3 se convierten en el mismo número. CAST fallaría al convertir A03 a entero. TRY_CAST devuelve NULL, que queda fuera del recuento. Como texto, A03 cuenta como un cuarto código."),
    siguiente: "#m2", paso: trad("Detect conflicts between two files", "Detectar conflictos entre dos archivos"), fuente: "data/csv/overview",
  },
  m2: {
    titulo: trad("Duplicate or conflict?", "¿Repetición o contradicción?"), nivel: trad("Intermediate level · 8 min", "Nivel medio · 8 min"),
    lectura: trad("When you validate the files, compare the values for ID 1 with those for ID 3. Apply the revision, check September’s total and repeat the load.", "Al validar, compara las variantes del ID 1 con las del ID 3. Al aplicar la revisión, comprueba los minutos confirmados de septiembre y repite la operación."),
    ejemplo: trad("September starts with 3 departures totaling 20 minutes. Both files list ID 3 as DL752 with 6 minutes, so the two rows describe the same departure. Compare the values for ID 1 in files A and B. Can you tell which value to keep?", "Septiembre tiene 3 salidas y 20 min confirmados. Si dos archivos repiten el ID 3 con DL752 y 6 min, representan la misma salida. Compara ahora los minutos del ID 1 en A y B. ¿Qué valor podrías guardar sin tener que adivinar?"),
    opciones: [trad("Validate A and B", "Validar A y B"), trad("Apply approved revision", "Aplicar revisión autorizada"), trad("Repeat the revision", "Repetir la revisión")],
    variante: trad("Read B before A", "Leer B antes que A"), prevision: trad("Confirmed minutes in September", "Minutos confirmados en septiembre"), respuestas: ["20", "24", "40"],
    pista: trad("Compare month, flight, and minutes within each ID. The file name serves to track the row.", "Compara mes, vuelo y minutos dentro de cada ID. El nombre del archivo sirve para rastrear la fila."),
    solucion: trad("ID 1 has two incompatible durations. Even if you read B first, the conflict remains and September retains its 20 minutes. The approved revision replaces the entire month. Repeating it still results in 24 minutes.", "El ID 1 tiene dos duraciones incompatibles. Aunque leas B primero, el conflicto sigue ahí y septiembre conserva sus 20 minutos. La revisión autorizada sustituye el mes completo. Al repetirla siguen siendo 24 minutos."),
    siguiente: "#practicar-sql", paso: trad("Start guided SQL exercises", "Empezar los ejercicios guiados de SQL"), fuente: "sql/query_syntax/qualify",
  },
};
type Id = keyof typeof fichas;
const panel = elemento("practica-filas");
const salidas = datos.versiones[1].tabla.filas;
const agosto = datos.versiones[2].tabla.filas.filter(f => f[1] === "2026-08");
let actual: Id | undefined;
let revision = 0;

// Solo las muestras internas y los números calculados entran en estas tablas.
function tabla(cabecera: string[], filas: (string | number)[][]) {
  return `<table><thead><tr>${cabecera.map(c => `<th scope="col">${c}</th>`).join("")}</tr></thead>
    <tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

function entrada(id: Id, variante: boolean, modo: number, conAgosto: boolean) {
  if (id === "f2") return tabla([trad("File", "Archivo"), trad("Original codes", "Códigos originales")], [
    [variante ? "equipajes-extra.csv" : "equipajes.csv", (variante ? extra : base).trim().split(/\s+/).slice(1).join(" · ")],
  ]);
  if (id === "m2") {
    const b = ["14", "—", "6"];
    return tabla(["ID", trad("Flight", "Vuelo"), ...(variante ? ["B", "A"] : ["A", "B"]), trad("Revision", "Revisión")],
      salidas.map(([clave,,vuelo,min], i) => [clave, vuelo, ...(variante ? [b[i],min] : [min,b[i]]), [14,4,6][i]]))
      + trad("<p>A and B are candidate files for September. The approved revision comes in a separate file. All durations are in minutes.</p>", "<p>A y B son archivos candidatos de septiembre. La revisión es un envío completo autorizado aparte. Todas las duraciones se expresan en minutos.</p>")
      + (conAgosto ? trad("<p>August · IDs 4 and 5 · 8 + 12 = 20 min.</p>", "<p>Agosto · ID 4 y 5 · 8 + 12 = 20 min.</p>") : "");
  }
  return tabla(["ID", trad("Flight", "Vuelo"), trad("Minutes", "Minutos")], salidas.map(([clave,,vuelo,min]) =>
    [clave, vuelo, id === "m1" && modo !== 2 && clave === (variante ? 2 : 1) ? `<strong>${min} → 14</strong>` : min]));
}

// Este esquema representa la operación elegida. El resultado solo llega del motor.
const trazos = {
  origen: "M3 4h18v16H3zM3 9h18M3 14h18M10 4v16",
  filtro: "M2 4h20l-8 9v6l-4 2v-8z",
  ramas: "M4 12h4q4 0 4-4t4-4h5M8 12q4 0 4 4t4 4h5M18 1l3 3-3 3M18 17l3 3-3 3",
  final: "M3 3h18v14H3zM8 21h8M12 17v4M7 12l3-3 3 2 4-5",
};

function recorrido(id: Id, modo: number, variante: boolean, incluir: boolean) {
  const pasos: Record<Id, string[][]> = {
    f1: [
      [trad("Order of IDs", "Orden de los ID"), variante ? "3 → 2 → 1" : "1 → 2 → 3"],
      [trad("Query", "Consulta"), modo === 1 ? "LIMIT 1" : trad("No limit", "Sin límite")],
      [trad("Screen", "Pantalla"), modo === 0 ? trad("Only the first row", "Solo la primera fila") : trad("Entire result", "Todo el resultado")],
    ],
    m1: [
      [trad("Source", "Origen"), modo === 2 ? trad("No changes", "Sin cambios") : variante ? "DL810 · 4 → 14 min" : "DL752 · 10 → 14 min"],
      [trad("Filter", "Filtro"), trad("Only DL752", "Solo DL752")],
      [trad("View and copy", "Vista y copia"), modo === 1 ? trad("Regenerate copy", "Regenerar copia") : trad("Use initial copy", "Usar copia inicial")],
    ],
    f2: [
      [trad("CSV codes", "Códigos del CSV"), (variante ? extra : base).trim().split(/\s+/).slice(1).join(" · ")],
      [trad("Conversion", "Conversión"), modo ? trad("Text", "Texto") : trad("Integer", "Entero")],
      [trad("Count", "Recuento"), trad("Distinct non-NULL values", "Distintos sin NULL")],
    ],
    m2: [
      [trad("Entries", "Entradas"), modo ? trad("Approved revision", "Revisión autorizada") : variante ? trad("Files B + A", "Archivo B + A") : trad("Files A + B", "Archivo A + B")],
      [trad("Action", "Acción"), [trad("Compare by ID", "Comparar por ID"), trad("Replace the month", "Sustituir el mes"), trad("Repeat the load", "Repetir la carga")][modo]],
      [trad("Window", "Ventana"), incluir ? trad("August intact · September", "Agosto intacto · septiembre") : trad("September", "Septiembre")],
    ],
  };
  const iconos = [trazos.origen, id === "m1" ? trazos.ramas : trazos.filtro, trazos.final];
  return pasos[id].map(([titulo, dato], i) => `<li>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${iconos[i]}"/></svg>
    <span>${titulo}<strong>${dato}</strong></span></li>`).join("");
}

let archivos: Promise<void> | undefined;
async function conectar() {
  const { motor } = await motorVuelo();
  archivos ??= (async () => {
    await motor.registerFileText("salidas.csv", datos.csv);
    await motor.registerFileText("equipajes.csv", base);
    await motor.registerFileText("equipajes-extra.csv", extra);
  })().catch(error => { archivos = undefined; throw error; });
  await archivos;
  return motor.connect();
}

function consulta(id: Id, modo: number, variante: boolean, incluir: boolean) {
  switch (id) {
    case "f1": {
      const interior = "SELECT id, vuelo, minutos FROM 'salidas.csv'\nORDER BY id" + (variante ? " DESC" : "") + (modo === 1 ? " LIMIT 1" : "");
      return `WITH pedido AS (\n  ${interior.replace("\n","\n  ")}\n)\nSELECT *, count(*) OVER () AS total\nFROM pedido ORDER BY id${variante ? " DESC" : ""};`;
    }
    case "m1":
      return crear + (modo === 2 ? "" : `\nUPDATE origen SET minutos = 14 WHERE id = ${variante ? 2 : 1};\n`)
        + (modo === 1 ? "CREATE OR REPLACE TEMP TABLE copia AS SELECT * FROM vista;\n" : "") + sumandos;
    case "f2": {
      const archivo = variante ? "equipajes-extra.csv" : "equipajes.csv";
      return `DESCRIBE SELECT * FROM read_csv('${archivo}', header = true);\n` + codigos.replace("equipajes.csv", archivo);
    }
    case "m2": {
      if (!modo) {
        return variante ? lotes.replace(/FROM (primero|segundo)/g, (_, nombre) => nombre === "primero" ? "FROM segundo" : "FROM primero") : lotes;
      }
      return "CREATE TEMP TABLE activa AS SELECT * FROM 'salidas.csv';\n"
        + (incluir ? "INSERT INTO activa VALUES (4,'2026-08','DL810',8), (5,'2026-08','DL752',12);\n" : "")
        + (sustituir.trim() + "\n").repeat(modo) + "SELECT mes, count(*) AS filas, sum(minutos)::INT AS total FROM activa GROUP BY mes ORDER BY mes;";
    }
  }
}

async function calcular(id: Id, modo: number, sql: string, incluir: boolean) {
  const conexion = await conectar();
  try {
    if (id === "f2") {
      const corte = sql.indexOf(";") + 1;
      const tipo = (await conexion.query(sql.slice(0,corte))).get(0)?.column_type;
      const tipoBase = sql.includes("equipajes-extra")
        ? (await conexion.query(sql.slice(0,corte).replace("equipajes-extra.csv", "equipajes.csv"))).get(0)?.column_type
        : tipo;
      const originales = (sql.includes("equipajes-extra") ? extra : base).trim().split(/\s+/).slice(1);
      const filas = (await conexion.query(sql.slice(corte))).toArray();
      if (filas.length !== originales.length || filas.some((f,i) => f.lote !== originales[i])) {
        throw new Error(trad("Reading the codes as text failed to preserve the original values.", "La lectura de texto perdió algún código original."));
      }
      const distintos = new Set(filas.map(f => modo ? f.lote : f.numero).filter(v => v != null)).size;
      return {
        valor: String(distintos),
        html: `<p>${trad("DESCRIBE indicates DuckDB interpreted the code as ", "DESCRIBE indica que DuckDB interpretó el código como ")}<strong>${tipo}</strong>${trad(" when reading the CSV.", " al leer el CSV.")} ${sql.includes("equipajes-extra") ? trad("Without A03, DuckDB would infer ", "Sin A03 se infería ") + tipoBase + "." : ""} ${trad("With all_varchar, DuckDB reads every field as text. The match count shows how many batch codes map to the same integer.", "Con all_varchar se lee texto. Cada coincidencia cuenta un lote con el mismo entero.")}</p>`
          + tabla([trad("Text", "Texto"), trad("Integer", "Entero"), trad("Match", "Coinciden")], filas.map(f => [f.lote, f.numero ?? "NULL", Number(f.coincidencias)]))
          + `<p class="${modo ? "" : "aviso aviso-riesgo"}"><strong>${modo ? trad("Recoverable text", "Texto recuperable") : trad("Loss of leading zeros", "Pérdida de los ceros iniciales")}</strong> ${distintos} ${distintos === 1 ? trad("distinct value", "valor distinto") : trad("distinct values", "valores distintos")}. ${filas.some(f => f.numero == null) ? trad("A03 does not convert to integer.", "A03 no se convierte en entero.") : ""}</p>`,
      };
    }
    const filas = (await conexion.query(sql)).toArray();
    if (id === "f1") {
      const visibles = modo === 0 ? 1 : filas.length;
      return {
        valor: String(filas[0].total),
        html: tabla([trad("Source", "Origen"), trad("Result", "Resultado"), trad("Screen", "Pantalla")], salidas.map(([clave]) => {
          const pos = filas.findIndex(f => Number(f.id) === clave);
          const celda = "ID " + clave;
          return [celda, pos < 0 ? trad("Out of range", "Fuera") : `${pos+1}º · ${celda}`, pos < 0 || pos >= visibles ? "—" : `<strong>✓ ${celda}</strong>`];
        })) + `<p>${trad("You see", "Ves")} ${visibles}${trad(" of ", " de ")}${filas.length}. ${modo === 0 ? trad("The screen hides two rows.", "La pantalla oculta dos filas.") : modo === 1 ? trad("LIMIT leaves one row before counting.", "LIMIT deja una fila antes de contar.") : trad("All rows are displayed.", "Se muestran todas las filas.")} ${trad("OVER () counts the full result alongside each row.", "OVER () cuenta el resultado completo junto a cada fila.")}</p>`,
      };
    }
    if (id === "m1") {
      const valores = ["actual","guardado"].map(c => filas.map(f => Number(f[c])));
      const totales = valores.map(v => v.reduce((a,b) => a+b, 0));
      const barras = totales.map((total,i) => `<button class="barra-suma" type="button" aria-pressed="${!i}" data-suma="${i}">
        ${i ? trad("Copy", "Copia") : trad("View", "Vista")}<span><i style="width:${total*5}%"></i></span>${total} min</button>`).join("");
      return {
        valor: totales.join(" y "),
        html: `<p>${trad("DL752 source total → ", "Origen DL752 → ")}<strong>${totales[0]} min</strong>${trad(". Copy", ". Copia")} ${modo === 1 ? trad("regenerated after change", "regenerada tras el cambio") : trad("created at start", "creada al inicio")}${trad(". Select a bar to follow the sum from 0 to 20 min.", ". Elige una barra para seguir la suma de 0 a 20 min.")}</p>`
          + barras + tabla(["ID", trad("View", "Vista"), trad("Copy", "Copia")], filas.map(f => [Number(f.id), Number(f.actual), Number(f.guardado)])),
      };
    }
    if (modo) {
      return {
        valor: String(filas.at(-1).total),
        html: trad("<h3>Confirmed · simulated version 2</h3>", "<h3>Confirmado · versión simulada 2</h3>") + tabla([trad("Month", "Mes"), trad("Rows", "Filas"), trad("Minutes", "Minutos")], filas.map(f => [f.mes, Number(f.filas), f.total]))
          + (modo === 2 ? trad("<p>Replacing the month twice produces the same rows. The simulation recognizes the batch and keeps the existing version.</p>", "<p>Dos sustituciones producen las mismas filas. El modelo conserva la versión al reconocer el mismo envío.</p>") : ""),
      };
    }
    const cantidad = filas.reduce((n,f) => n + Number(f.filas), 0);
    const diferentes = filas.reduce((n,f) => n + Number(f.variantes), 0);
    const conflictos = filas.filter(f => Number(f.variantes) > 1).length;
    return {
      valor: String(salidas.reduce((n,f) => n + Number(f[3]),0)),
      html: `<ol class="flujo-lotes"><li>${cantidad} ${trad("rows", "filas")}</li><li>${diferentes} ${trad("distinct", "distintas")}</li><li>${filas.length} IDs</li></ol>
        <p class="${conflictos ? "aviso aviso-riesgo" : ""}"><strong>${conflictos ? trad("Batch rejected", "Envío rechazado") : trad("No conflicts", "Sin conflictos")}</strong> ${cantidad-diferentes} ${trad("exact duplicate ·", "repetición exacta ·")} ${conflictos} ${trad("conflicting key. Compare the durations in A and B before replacing the month.", "clave en conflicto. Comprueba las duraciones de A y B antes de sustituir el mes.")}</p>`
        + tabla(["ID", "A", "B", trad("Content", "Contenido")], filas.map(f => [Number(f.id), Number(f.a), f.b ?? "—",
          Number(f.variantes) > 1 ? trad("<strong>Contradictory</strong>", "<strong>Contradictorio</strong>") : Number(f.filas) > 1 ? trad("Identical", "Idéntico") : trad("Unique", "Único")]))
        + trad("<h3>Confirmed · simulated version 1</h3><p>September · 3 rows · 20 min. The draft is discarded.</p>", "<h3>Confirmado · versión simulada 1</h3><p>Septiembre · 3 filas · 20 min. El borrador se descarta.</p>")
        + (incluir ? `<p>${trad("August ·", "Agosto ·")} ${agosto.length} ${trad("rows ·", "filas ·")} ${agosto.reduce((n,f) => n + Number(f[3]),0)} ${trad("min intact.", "min intactos.")}</p>` : ""),
    };
  } finally {
    await conexion.close();
  }
}


export function abrirPractica(destino: string, reiniciar = false) {
  const id: Id = destino === "m1" || destino === "f2" || destino === "m2" ? destino : "f1";
  if (actual === id && !reiniciar) return;
  actual = id;
  const ficha = fichas[id];
  const clave = "flight-anatomy-filas-" + id;
  for (const enlace of document.querySelectorAll(".primeros nav a")) {
    if (enlace.id === id) enlace.setAttribute("aria-current", "step");
    else enlace.removeAttribute("aria-current");
  }
  panel.innerHTML = `
    <header class="lab-intro">
      <p>${ficha.nivel} · ${id === "f2" ? trad("Fictional baggage records", "Equipajes sintéticos") : trad("Fictional departures · September 2026", "Salidas ficticias · septiembre de 2026")} ${trad("· Live SQL", "· SQL en vivo")}${id === "m2" ? trad(" · Simulated publication", " · Publicación simulada") : ""}</p>
      <h2 id="pregunta">${ficha.titulo}</h2><p>${ficha.ejemplo}</p>
      <p>${trad("Choose an operation and predict the result. Press \"Check with SQL\" and change a single option to discover what affects the calculation.", "Elige una operación y predice el resultado. Pulsa «Comprobar con SQL» y cambia una sola opción para averiguar qué afecta al cálculo.")}</p>
    </header>
    <form>
      <ol class="ruta-filas" aria-label="${trad("Schema of the selected operation", "Esquema de la operación seleccionada")}" id="ruta-filas"></ol>
      <div class="ensayo ejercicio-sql">
        <div>
          <label>${trad("Operation", "Operación")}<select id="modo-filas">${ficha.opciones.map(o => `<option>${o}</option>`).join("")}</select></label>
          <label><input id="variante-filas" type="checkbox"> ${ficha.variante}</label>
          ${id === "m2" ? trad("<label><input id=\"agosto-filas\" type=\"checkbox\"> Add August</label>", '<label><input id="agosto-filas" type="checkbox"> Añadir agosto</label>') : ""}
          <div id="entrada-filas"></div>
          <label>${trad("Your prediction ·", "Tu predicción ·")} ${ficha.prevision}
            <select id="prevision" required><option value="">${trad("Choose an answer", "Elige una respuesta")}</option>${ficha.respuestas.map(r => `<option value="${r}">${r.replace(" y ", trad(" and ", " y "))}</option>`).join("")}</select>
          </label>
          <div class="lab-acciones"><button class="primary">${trad("Check with SQL", "Comprobar con SQL")}</button>
            <button type="button" class="secondary" id="restaurar-filas">${trad("Restore", "Restaurar")}</button></div>
        </div>
        <div>
          <h3>${trad("Query · DuckDB-Wasm", "Consulta · DuckDB-Wasm")}</h3>
          <pre class="lab-codigo" tabindex="0"><code id="consulta-filas"></code></pre>
          <p class="lectura-ejemplo">${ficha.lectura}</p>
          <div id="resultado-filas" role="status"></div>
        </div>
      </div>
    </form>
    <details><summary>${trad("Hint", "Pista")}</summary><p>${ficha.pista}</p></details>
    <details><summary>${trad("Worked solution", "Solución razonada")}</summary><p>${ficha.solucion}</p></details>
    ${id === "f1" ? `<details><summary>${trad("Run locally with the CLI", "En local con la CLI")}</summary>
      <p>${trad("In your terminal, run <code>duckdb --version</code> to check the installation. Run <code>duckdb prueba.duckdb</code> to open a database file on disk.", "En tu terminal, ejecuta <code>duckdb --version</code> para comprobar la instalación. Abre <code>duckdb prueba.duckdb</code> para trabajar en disco.")}</p>
      <p>${trad("Inside the CLI, <code>.tables</code> lists tables and <code>.maxrows</code> controls display in compatible modes. In the web editor use SQL, for example <code>SHOW TABLES;</code>. You can query a CSV without creating a table.", "Dentro de la CLI, <code>.tables</code> lista tablas y <code>.maxrows</code> controla la presentación en modos compatibles. En el editor web usa SQL, por ejemplo <code>SHOW TABLES;</code>. Puedes consultar un CSV sin crear una tabla.")}</p>
      <a href="https://duckdb.org/docs/stable/clients/cli/dot_commands">${trad("CLI commands", "Comandos de la CLI")}</a></details>` : ""}
    <p class="nota">${trad("Each run starts with the original sample and closes its connection when it finishes. The SQL playground saves your draft separately. ", "Cada ejecución empieza con la muestra original y cierra su conexión al terminar. El borrador de SQL libre se guarda aparte. ")}<a href="https://duckdb.org/docs/stable/${ficha.fuente}">${trad("DuckDB reference", "Referencia de DuckDB")}</a></p>
    <div class="paso-guia"><span>${trad("Practice", "Práctica")} ${Object.keys(fichas).indexOf(id) + 1} ${trad("of 4 · Rows and types", "de 4 · Filas y tipos")}</span><a href="${ficha.siguiente}">${ficha.paso}</a></div>`;
  const modo = elemento<HTMLSelectElement>("modo-filas");
  const variante = elemento<HTMLInputElement>("variante-filas");
  const incluir = panel.querySelector<HTMLInputElement>("#agosto-filas");
  const respuesta = elemento<HTMLSelectElement>("prevision");
  const salida = elemento("resultado-filas");
  let sentencia: string;
  const form = panel.querySelector("form")!;
  const previo = leerEstadoLocal(clave);
  if (!reiniciar && Array.isArray(previo)) {
    if (Number.isInteger(previo[0]) && modo.options[previo[0]]) modo.selectedIndex = previo[0];
    variante.checked = previo[1] === true;
    if (incluir) incluir.checked = previo[2] === true;
    if (ficha.respuestas.includes(previo[3])) respuesta.value = previo[3];
  }
  function preparar() {
    revision++;
    const conAgosto = !!incluir?.checked;
    const indice = modo.selectedIndex;
    elemento("ruta-filas").innerHTML = recorrido(id, indice, variante.checked, conAgosto);
    elemento("entrada-filas").innerHTML = entrada(id, variante.checked, indice, conAgosto);
    sentencia = consulta(id, indice, variante.checked, conAgosto);
    resaltarSql(elemento("consulta-filas"), sentencia);
    salida.textContent = "";
    guardarEstadoLocal(clave, [indice, variante.checked, conAgosto, respuesta.value]);
  }
  preparar();
  form.addEventListener("change", e => {
    if (e.target === respuesta) {
      salida.textContent = "";
      revision++;
      guardarEstadoLocal(clave, [modo.selectedIndex, variante.checked, !!incluir?.checked, respuesta.value]);
    } else {
      respuesta.value = "";
      preparar();
    }
  });
  elemento("restaurar-filas").onclick = () => {
    abrirPractica(id, true);
    elemento("modo-filas").focus();
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const boton = form.querySelector("button")!;
    if (boton.hasAttribute("aria-busy")) return;
    const turno = ++revision;
    boton.setAttribute("aria-busy", "true");
    salida.textContent = trad("Running in DuckDB-Wasm…", "Ejecutando en DuckDB-Wasm…");
    try {
      const resultado = await calcular(id, modo.selectedIndex, sentencia, !!incluir?.checked);
      if (turno !== revision) return;
      salida.innerHTML = `<p><strong>${respuesta.value === resultado.valor ? trad("You got it", "Acertaste") : trad("Check your prediction", "Revisa tu predicción")} · ${resultado.valor.replace(" y ", trad(" and ", " y "))}</strong></p>` + resultado.html;
      function destacar(indice: number) {
        salida.querySelectorAll("button").forEach((b,i) => b.setAttribute("aria-pressed", String(i === indice)));
        salida.querySelectorAll("tr").forEach(f => Array.from(f.cells).forEach((c,i) => c.classList.toggle("sumando", i === indice+1)));
      }
      if (id === "m1") {
        salida.querySelectorAll("button").forEach((b,i) => b.onclick = () => destacar(i));
        destacar(0);
      }
      if (salida.getBoundingClientRect().bottom > window.innerHeight) salida.scrollIntoView({ block: "center" });
      if (id === "f2") salida.querySelectorAll("tr").forEach(f => f.cells[modo.selectedIndex ? 0 : 1].classList.add("sumando"));
    } catch (error) {
      if (turno === revision) salida.textContent = trad("The query failed. Recheck it. ", "La consulta falló. Vuelve a comprobarla. ") + String(error);
    } finally {
      boton.removeAttribute("aria-busy");
    }
  };
}
