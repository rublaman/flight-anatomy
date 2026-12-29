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
    titulo: "¿Cuántas filas has pedido?", nivel: "Fácil · 3 min",
    lectura: "Busca LIMIT 1 dentro de pedido. Al cambiar de operación, compara el total que devuelve SQL con las filas que ves en pantalla.",
    ejemplo: "SELECT elige columnas. ORDER BY id ordena las tres salidas por su clave. Compara «Solo una en pantalla» con «Pedir una con LIMIT 1». En ambos casos verás una salida. ¿Cuántas filas devuelve la consulta en cada caso?",
    opciones: ["Solo una en pantalla", "Pedir una con LIMIT 1", "Mostrar todo"],
    variante: "Invertir el orden (DESC)", prevision: "Filas que contará el motor", respuestas: ["1", "3"],
    pista: "Lee primero lo que hay entre paréntesis después de pedido. Si ahí aparece LIMIT 1, solo una fila pasa al recuento.",
    solucion: "La pantalla puede ocultar dos filas sin cambiar el resultado. LIMIT 1 dentro de la consulta sí reduce el conjunto. En orden descendente el primer ID pasa de 1 a 3.",
    siguiente: "#m1", paso: "Comparar una vista y una copia", fuente: "sql/query_syntax/limit",
  },
  m1: {
    titulo: "¿Vista o copia?", nivel: "Nivel medio · 7 min",
    lectura: "Sigue el mismo ID en las columnas actual y guardado. La primera lee la vista y la segunda lee la copia. Comprueba en qué momento se creó la copia.",
    ejemplo: "El DL752 suma 10 + 6 = 16 min. La vista vuelve a consultar el origen cada vez. La copia conserva las dos filas del momento en que se creó. Si corriges el ID 1 de 10 a 14 en el origen, ¿qué total leerás en cada una?",
    opciones: ["Corregir el origen", "Regenerar tras corregir", "Estado inicial"],
    variante: "Cambiar solo el ID 2 de 4 a 14", prevision: "Vista y copia, en minutos", respuestas: ["16 y 16", "20 y 16", "20 y 20"],
    pista: "Localiza el ID modificado. ¿Pasa el filtro del DL752? ¿Cuándo se escribió la copia?",
    solucion: "La vista relee 14 + 6. La copia sigue en 10 + 6 hasta regenerarla. El ID 2 pertenece al DL810 y queda fuera de ambas sumas.",
    siguiente: "#f2", paso: "Conservar los ceros de los códigos", fuente: "sql/statements/create_view",
  },
  f2: {
    titulo: "Un código con ceros", nivel: "Fácil · 5 min",
    lectura: "El SQL muestra ambos formatos. La operación elegida determina qué columna se cuenta, lote (texto) o numero (entero). Si dos etiquetas distintas producen el mismo número, ¿podrías saber a cuál pertenece una maleta?",
    ejemplo: "Cada fila de equipajes.csv identifica un lote distinto. Las etiquetas 003 y 03 distinguen dos lotes. Compara «Convertir a entero» con «Conservar como texto». ¿Cuántos códigos distintos quedan? Repite con A03 y observa si el recuento cambia.",
    opciones: ["Convertir a entero", "Conservar como texto"],
    variante: "Añadir el lote A03", prevision: "Valores distintos sin contar NULL", respuestas: ["1", "3", "4"],
    pista: "Compara los caracteres originales con el número. ¿Podrías reconstruir los ceros sin el CSV?",
    solucion: "003, 03 y 3 se convierten en el mismo número. CAST fallaría al convertir A03 a entero. TRY_CAST devuelve NULL, que queda fuera del recuento. Como texto, A03 cuenta como un cuarto código.",
    siguiente: "#m2", paso: "Detectar conflictos entre dos archivos", fuente: "data/csv/overview",
  },
  m2: {
    titulo: "¿Repetición o contradicción?", nivel: "Nivel medio · 8 min",
    lectura: "Al validar, compara las variantes del ID 1 con las del ID 3. Al aplicar la revisión, comprueba los minutos confirmados de septiembre y repite la operación.",
    ejemplo: "Septiembre tiene 3 salidas y 20 min confirmados. Si dos archivos repiten el ID 3 con DL752 y 6 min, representan la misma salida. Compara ahora los minutos del ID 1 en A y B. ¿Qué valor podrías guardar sin tener que adivinar?",
    opciones: ["Validar A y B", "Aplicar revisión autorizada", "Repetir la revisión"],
    variante: "Leer B antes que A", prevision: "Minutos confirmados en septiembre", respuestas: ["20", "24", "40"],
    pista: "Compara mes, vuelo y minutos dentro de cada ID. El nombre del archivo sirve para rastrear la fila.",
    solucion: "El ID 1 tiene dos duraciones incompatibles. Aunque leas B primero, el conflicto sigue ahí y septiembre conserva sus 20 minutos. La revisión autorizada sustituye el mes completo. Al repetirla siguen siendo 24 minutos.",
    siguiente: "#practicar-sql", paso: "Empezar los ejercicios guiados de SQL", fuente: "sql/query_syntax/qualify",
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
  if (id === "f2") return tabla(["Archivo", "Códigos originales"], [
    [variante ? "equipajes-extra.csv" : "equipajes.csv", (variante ? extra : base).trim().split(/\s+/).slice(1).join(" · ")],
  ]);
  if (id === "m2") {
    const b = ["14", "—", "6"];
    return tabla(["ID", "Vuelo", ...(variante ? ["B", "A"] : ["A", "B"]), "Revisión"],
      salidas.map(([clave,,vuelo,min], i) => [clave, vuelo, ...(variante ? [b[i],min] : [min,b[i]]), [14,4,6][i]]))
      + "<p>A y B son archivos candidatos de septiembre. La revisión es un envío completo autorizado aparte. Todas las duraciones se expresan en minutos.</p>"
      + (conAgosto ? "<p>Agosto · ID 4 y 5 · 8 + 12 = 20 min.</p>" : "");
  }
  return tabla(["ID", "Vuelo", "Minutos"], salidas.map(([clave,,vuelo,min]) =>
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
      ["Orden de los ID", variante ? "3 → 2 → 1" : "1 → 2 → 3"],
      ["Consulta", modo === 1 ? "LIMIT 1" : "Sin límite"],
      ["Pantalla", modo === 0 ? "Solo la primera fila" : "Todo el resultado"],
    ],
    m1: [
      ["Origen", modo === 2 ? "Sin cambios" : variante ? "DL810 · 4 → 14 min" : "DL752 · 10 → 14 min"],
      ["Filtro", "Solo DL752"],
      ["Vista y copia", modo === 1 ? "Regenerar copia" : "Usar copia inicial"],
    ],
    f2: [
      ["Códigos del CSV", (variante ? extra : base).trim().split(/\s+/).slice(1).join(" · ")],
      ["Conversión", modo ? "Texto" : "Entero"],
      ["Recuento", "Distintos sin NULL"],
    ],
    m2: [
      ["Entradas", modo ? "Revisión autorizada" : variante ? "Archivo B + A" : "Archivo A + B"],
      ["Acción", ["Comparar por ID", "Sustituir el mes", "Repetir la carga"][modo]],
      ["Ventana", incluir ? "Agosto intacto · septiembre" : "Septiembre"],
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
        throw new Error("La lectura de texto perdió algún código original.");
      }
      const distintos = new Set(filas.map(f => modo ? f.lote : f.numero).filter(v => v != null)).size;
      return {
        valor: String(distintos),
        html: `<p>DESCRIBE indica que DuckDB interpretó el código como <strong>${tipo}</strong> al leer el CSV. ${sql.includes("equipajes-extra") ? "Sin A03 se infería " + tipoBase + "." : ""} Con all_varchar se lee texto. Cada coincidencia cuenta un lote con el mismo entero.</p>`
          + tabla(["Texto", "Entero", "Coinciden"], filas.map(f => [f.lote, f.numero ?? "NULL", Number(f.coincidencias)]))
          + `<p class="${modo ? "" : "aviso aviso-riesgo"}"><strong>${modo ? "Texto recuperable" : "Pérdida de los ceros iniciales"}</strong> ${distintos} ${distintos === 1 ? "valor distinto" : "valores distintos"}. ${filas.some(f => f.numero == null) ? "A03 no se convierte en entero." : ""}</p>`,
      };
    }
    const filas = (await conexion.query(sql)).toArray();
    if (id === "f1") {
      const visibles = modo === 0 ? 1 : filas.length;
      return {
        valor: String(filas[0].total),
        html: tabla(["Origen", "Resultado", "Pantalla"], salidas.map(([clave]) => {
          const pos = filas.findIndex(f => Number(f.id) === clave);
          const celda = "ID " + clave;
          return [celda, pos < 0 ? "Fuera" : `${pos+1}º · ${celda}`, pos < 0 || pos >= visibles ? "—" : `<strong>✓ ${celda}</strong>`];
        })) + `<p>Ves ${visibles} de ${filas.length}. ${modo === 0 ? "La pantalla oculta dos filas." : modo === 1 ? "LIMIT deja una fila antes de contar." : "Se muestran todas las filas."} OVER () cuenta el resultado completo junto a cada fila.</p>`,
      };
    }
    if (id === "m1") {
      const valores = ["actual","guardado"].map(c => filas.map(f => Number(f[c])));
      const totales = valores.map(v => v.reduce((a,b) => a+b, 0));
      const barras = totales.map((total,i) => `<button class="barra-suma" type="button" aria-pressed="${!i}" data-suma="${i}">
        ${i ? "Copia" : "Vista"}<span><i style="width:${total*5}%"></i></span>${total} min</button>`).join("");
      return {
        valor: totales.join(" y "),
        html: `<p>Origen DL752 → <strong>${totales[0]} min</strong>. Copia ${modo === 1 ? "regenerada tras el cambio" : "creada al inicio"}. Elige una barra para seguir la suma de 0 a 20 min.</p>`
          + barras + tabla(["ID", "Vista", "Copia"], filas.map(f => [Number(f.id), Number(f.actual), Number(f.guardado)])),
      };
    }
    if (modo) {
      return {
        valor: String(filas.at(-1).total),
        html: "<h3>Confirmado · versión simulada 2</h3>" + tabla(["Mes", "Filas", "Minutos"], filas.map(f => [f.mes, Number(f.filas), f.total]))
          + (modo === 2 ? "<p>Dos sustituciones producen las mismas filas. El modelo conserva la versión al reconocer el mismo envío.</p>" : ""),
      };
    }
    const cantidad = filas.reduce((n,f) => n + Number(f.filas), 0);
    const diferentes = filas.reduce((n,f) => n + Number(f.variantes), 0);
    const conflictos = filas.filter(f => Number(f.variantes) > 1).length;
    return {
      valor: String(salidas.reduce((n,f) => n + Number(f[3]),0)),
      html: `<ol class="flujo-lotes"><li>${cantidad} filas</li><li>${diferentes} distintas</li><li>${filas.length} IDs</li></ol>
        <p class="${conflictos ? "aviso aviso-riesgo" : ""}"><strong>${conflictos ? "Envío rechazado" : "Sin conflictos"}</strong> ${cantidad-diferentes} repetición exacta · ${conflictos} clave en conflicto. Comprueba las duraciones de A y B antes de sustituir el mes.</p>`
        + tabla(["ID", "A", "B", "Contenido"], filas.map(f => [Number(f.id), Number(f.a), f.b ?? "—",
          Number(f.variantes) > 1 ? "<strong>Contradictorio</strong>" : Number(f.filas) > 1 ? "Idéntico" : "Único"]))
        + "<h3>Confirmado · versión simulada 1</h3><p>Septiembre · 3 filas · 20 min. El borrador se descarta.</p>"
        + (incluir ? `<p>Agosto · ${agosto.length} filas · ${agosto.reduce((n,f) => n + Number(f[3]),0)} min intactos.</p>` : ""),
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
      <p>${ficha.nivel} · ${id === "f2" ? "Equipajes sintéticos" : "Salidas ficticias · septiembre de 2026"} · SQL en vivo${id === "m2" ? " · Publicación simulada" : ""}</p>
      <h2 id="pregunta">${ficha.titulo}</h2><p>${ficha.ejemplo}</p>
      <p>Elige una operación y predice el resultado. Pulsa «Comprobar con SQL» y cambia una sola opción para averiguar qué afecta al cálculo.</p>
    </header>
    <form>
      <ol class="ruta-filas" aria-label="Esquema de la operación seleccionada" id="ruta-filas"></ol>
      <div class="ensayo ejercicio-sql">
        <div>
          <label>Operación<select id="modo-filas">${ficha.opciones.map(o => `<option>${o}</option>`).join("")}</select></label>
          <label><input id="variante-filas" type="checkbox"> ${ficha.variante}</label>
          ${id === "m2" ? '<label><input id="agosto-filas" type="checkbox"> Añadir agosto</label>' : ""}
          <div id="entrada-filas"></div>
          <label>Tu predicción · ${ficha.prevision}
            <select id="prevision" required><option value="">Elige una respuesta</option>${ficha.respuestas.map(r => `<option>${r}</option>`).join("")}</select>
          </label>
          <div class="lab-acciones"><button class="primary">Comprobar con SQL</button>
            <button type="button" class="secondary" id="restaurar-filas">Restaurar</button></div>
        </div>
        <div>
          <h3>Consulta · DuckDB-Wasm</h3>
          <pre class="lab-codigo" tabindex="0"><code id="consulta-filas"></code></pre>
          <p class="lectura-ejemplo">${ficha.lectura}</p>
          <div id="resultado-filas" role="status"></div>
        </div>
      </div>
    </form>
    <details><summary>Pista</summary><p>${ficha.pista}</p></details>
    <details><summary>Solución razonada</summary><p>${ficha.solucion}</p></details>
    ${id === "f1" ? `<details><summary>En local con la CLI</summary>
      <p>En tu terminal, ejecuta <code>duckdb --version</code> para comprobar la instalación. Abre <code>duckdb prueba.duckdb</code> para trabajar en disco.</p>
      <p>Dentro de la CLI, <code>.tables</code> lista tablas y <code>.maxrows</code> controla la presentación en modos compatibles. En el editor web usa SQL, por ejemplo <code>SHOW TABLES;</code>. Puedes consultar un CSV sin crear una tabla.</p>
      <a href="https://duckdb.org/docs/stable/clients/cli/dot_commands">Comandos de la CLI</a></details>` : ""}
    <p class="nota">Cada ejecución empieza con la muestra original y cierra su conexión al terminar. El borrador de SQL libre se guarda aparte. <a href="https://duckdb.org/docs/stable/${ficha.fuente}">Referencia de DuckDB</a></p>
    <div class="paso-guia"><span>Práctica ${Object.keys(fichas).indexOf(id) + 1} de 4 · Filas y tipos</span><a href="${ficha.siguiente}">${ficha.paso}</a></div>`;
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
    salida.textContent = "Ejecutando en DuckDB-Wasm…";
    try {
      const resultado = await calcular(id, modo.selectedIndex, sentencia, !!incluir?.checked);
      if (turno !== revision) return;
      salida.innerHTML = `<p><strong>${respuesta.value === resultado.valor ? "Acertaste" : "Revisa tu predicción"} · ${resultado.valor}</strong></p>` + resultado.html;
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
      if (turno === revision) salida.textContent = "La consulta falló. Vuelve a comprobarla. " + String(error);
    } finally {
      boton.removeAttribute("aria-busy");
    }
  };
}
