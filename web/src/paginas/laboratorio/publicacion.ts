import { trad } from "../../idioma";
import { elemento } from "../../ui/formato";
import { bloqueSql } from "../../duckdb/resaltado-sql";
import {
  acciones, comprobarEntrega, control, fallo, leerHistorial, opciones, origen, practica,
  pregunta, septiembre, suma, valor, versiones,
} from "./evidencia-historial";

function mostrarSalida(version: number, fisica: boolean) {
  const id = Number(control("f4-id").value);
  const { tabla, archivos } = versiones[version];
  const fisicas = archivos.flatMap(a => a.contenido.filas);
  const excluidas = fisicas.length - tabla!.filas.length;
  const filas = fisica ? fisicas : tabla!.filas;
  const lectura = septiembre(filas);
  const resultado = tabla!.filas.find(f => f[0] === id);
  const lugares = archivos.flatMap(a => a.contenido.filas.flatMap(([clave, , , minutos], pos) => {
    if (clave !== id) return [];
    const baja = a.posiciones.some(p => p === pos);
    return [`<li class="${baja ? "hist-baja" : "hist-alta"}">
      <strong>${minutos} min · ${baja ? trad("Excluded", "Excluida") : "Visible"}</strong>
      <span>${a.datos} ${trad("· position", "· posición")} ${pos}</span>
      <small>${baja ? a.borrados + trad(" marks this position as deleted", " marca esta posición") : trad("No deletion at this position", "Sin marca en esta posición")}</small></li>`];
  }));
  elemento("f4-tabla").innerHTML = `<h3>${fisica ? "Parquet · V" : trad("Departure table · V", "Tabla de salidas · V")}${version}</h3>
    <table aria-label="${fisica ? trad("Physical rows", "Filas físicas") : trad("Visible rows", "Filas visibles")}"><thead><tr><th>Id</th><th>${trad("Month", "Mes")}</th><th>${trad("Flight", "Vuelo")}</th><th>${trad("Minutes", "Minutos")}</th></tr></thead>
    <tbody>${filas.map(([clave, mes, vuelo, min]) => `<tr class="${clave === id ? "hist-elegida" : ""}">
      <th>${clave}</th><td>${mes === "2026-09" ? "Sep" : trad("Aug", "Ago")}</td><td>${vuelo}</td><td>${min}</td></tr>`).join("")}</tbody></table>
    <p><strong>${suma(filas)} ${trad("min</strong> in total · <strong>", "min</strong> en total · <strong>")}${suma(lectura)} min</strong>${trad(" for DL752 in September.", " para DL752 en septiembre.")}</p>`;
  elemento("f4-rastro").innerHTML = `<h3>DuckLake · ID ${id} · ${resultado ? resultado[3] + " min" : trad("No visible row", "Sin fila visible")}</h3>
    <ul class="hist-ficheros">${lugares.join("")}</ul>
    <p>${version > 2 && id === 1 ? trad("The 10-minute row stays on disk. DuckLake skips it. The 14-minute row is also at position 0, in a different file.", "El 10 sigue en el archivo y DuckLake lo excluye. El 14 también ocupa la posición 0, en otro archivo.") :
      trad("Positions start at 0 in each file. To exclude a row, you need the file and the position.", "Las posiciones empiezan en 0 en cada archivo. Para excluir una fila hacen falta el archivo y la posición.")}</p>
    <p class="nota">${fisicas.length} ${trad("data rows (", "filas de datos (")}${suma(fisicas)} min) − ${excluidas} ${trad("excluded =", excluidas === 1 ? "excluida =" : "excluidas =")} ${tabla!.filas.length} ${trad("visible (", "visibles (")}${suma(tabla!.filas)} min).</p>`;
  elemento("f4-sql-id").replaceChildren(bloqueSql(`SELECT * FROM lago.salidas AT (VERSION => ${version})\nWHERE id = ${id};`));
}

const base = import.meta.env.BASE_URL;
const piloto = [7, 13].map((snapshot, i) =>
  `<a href="${base}arquitectura/?mes=2026-0${9 - i}&snapshot=${snapshot}#catalogo">${
    i ? trad("August", "Agosto") : trad("September", "Septiembre")} · ${trad("Inventory", "Inventario")}</a>`).join(" · ");

export function montarCorreccion() {
  const lugares = ["datos-01 · pos. 0", "datos-01 · pos. 1", "datos-03 · pos. 0"];
  elemento("f4").innerHTML = `
    <header class="lab-intro"><strong>F4 · ${trad("Native recording", "Captura nativa")}</strong>
      <h2 id="f4-titulo">1 · ${trad("One correction, three totals", "Una corrección, tres totales")}</h2>
      <p>${trad("September’s DL752 departures took 10 + 6 minutes before takeoff in V2. In V3 we correct ID 1 from 10 to 14. Which total would you share if the old row is still on disk?",
        "En V2, las salidas del DL752 de septiembre suman 10 + 6 minutos antes del despegue. En V3 corregimos el ID 1 de 10 a 14. Si el 10 sigue en disco, ¿qué total compartirías?")}</p>
      <p class="nota">${origen}</p></header>
    <form id="f4-form">
      <h3>2 · ${trad("Predict V3", "Predice la lectura de V3")}</h3>
      <div class="hist-linea" data-prediccion>
        ${pregunta("f4-vuelo", "DL752 · DuckLake (min)", [16, 20, 30], false)}
        ${pregunta("f4-crudo", "DL752 · Parquet (min)", [16, 20, 30], false)}
        ${pregunta("f4-datos", trad("All physical rows", "Filas físicas en total"), [4, 5, 6], false)}
        ${pregunta("f4-visibles", trad("Visible rows", "Filas visibles"), [4, 5, 6], false)}
        ${pregunta("f4-total", trad("Visible total (min)", "Total visible (min)"), [40, 44, 54], false)}
      </div>
      <h3>3 · ${trad("Change the source, keep the filter", "Cambia el origen y conserva el filtro")}</h3>
      <div class="hist-linea">
        <label>${trad("Read from", "Leer de")}<select id="f4-version" data-vista>
          <option value="2">DuckLake · V2</option><option value="3">DuckLake · V3</option>
          <option value="archivos">Parquet · V3</option><option value="4">DuckLake · V4</option>
        </select></label>
        <label>${trad("Trace ID", "Seguir ID")}<select id="f4-id" data-vista>${opciones([1, 2, 3, 4, 5])}</select></label>
        <button type="button" class="ejecutar-sql" id="f4-leer">4 · ${trad("Replay reads", "Reproducir lecturas")}</button>
      </div>
      <div id="f4-sql"></div>
      <p class="lab-estado" role="status" id="f4-estado"></p>
      <fieldset id="f4-resultado" disabled hidden>
        <div class="hist-par"><div id="f4-tabla"></div><div id="f4-rastro"></div></div>
        <details><summary>${trad("Logical query for this ID", "Consulta lógica de este ID")}</summary><div id="f4-sql-id"></div></details>
        <h3>5 · ${trad("Check the rows against the files", "Contrasta las filas con los archivos")}</h3>
        <p id="f4-contraste" role="status"></p>
        <p>${trad("The catalog tells us which data and delete files to read. A position starts at zero in each file. Compare the two entries for ID 1 in V3.",
          "El catálogo indica qué archivos de datos y de borrado consultar. Las posiciones empiezan en cero en cada archivo. Compara las dos entradas del ID 1 en V3.")}
          <a href="https://ducklake.select/docs/stable/specification/queries">${trad("Visibility specification", "Especificación de visibilidad")}</a></p>
        <div class="hist-linea">
          ${pregunta("f4-excluir", trad("Which location is excluded?", "¿Qué ubicación queda excluida?"), lugares)}
          ${pregunta("f4-incluir", trad("Where is the correction?", "¿Dónde está la corrección?"), lugares)}
          ${pregunta("f4-clave", trad("What is the business key?", "¿Cuál es la clave de negocio?"), ["ID", "rowid", ["pos", trad("Position", "Posición")]])}
        </div>
        <h3>6 · ${trad("Share the corrected report", "Comparte el informe corregido")}</h3>
        <div class="hist-linea">
          ${pregunta("f4-publicar", trad("Which file would you send?", "¿Qué archivo enviarías?"), [
            ["v2", "V2 · 16 min"], ["v3", "V3 · 20 min"], ["todos", "Parquet · 30 min"]])}
          ${pregunta("f4-limite", trad("When does the raw sum apply?", "¿Cuándo vale la suma física?"), [
            ["siempre", trad("Every V3 read", "En toda lectura de V3")],
            ["captura", trad("For these specific files", "Para estos archivos concretos")]])}
        </div>
        <p>${trad("Real pilot · Check which snapshot each monthly export uses.", "Piloto real · Averigua de qué snapshot procede cada entrega mensual.")} ${piloto}</p>
        <div class="hist-linea">
          ${pregunta("f4-septiembre", trad("September", "Septiembre"), [3, 7, 13])}
          ${pregunta("f4-agosto", trad("August", "Agosto"), [3, 7, 13])}
        </div>
      </fieldset>
      ${acciones(trad("Look at the same position in two different files. Check the delete file linked to each one.",
        "Busca la misma posición en dos archivos distintos. Comprueba qué archivo de borrado se asocia a cada uno."))}
      <div id="f4-entrega" data-vista data-variante hidden>
        <div id="f4-copy"></div>
        <a download="salidas-v3.parquet">${trad("Download the lab export", "Descargar la exportación del Laboratorio")} · salidas-v3.parquet</a>
        <p class="nota" id="f4-firma"></p>
        <h3>${trad("Without hints · V4", "Sin pistas · V4")}</h3>
        <div class="hist-linea">
          ${pregunta("f4-baja", trad("Which ID disappears?", "¿Qué ID desaparece?"), [1, 2, 3], false)}
          ${pregunta("f4-resto", "DL752 · V4 (min)", [16, 20, 30], false)}
        </div>
        <label>${trad("Explain using the month and flight.", "Justifícalo con el mes y el vuelo.")}<textarea id="f4-razon" rows="2"></textarea></label>
        <button type="button" class="secondary" id="f4-variante">${trad("Check V4", "Comprobar V4")}</button>
        <p id="f4-revision" role="status"></p>
      </div>
    </form>
    <div class="paso-guia"><span>${trad("Follow the same ID on the version map.", "Sigue el mismo ID en el mapa de versiones.")}</span>
      <a href="#m4">M4 · ${trad("Reconstruct what changed", "Reconstruir qué cambió")}</a></div>`;

  const boton = elemento<HTMLButtonElement>("f4-leer");
  const resultado = elemento<HTMLFieldSetElement>("f4-resultado");
  const comprobar = document.querySelector<HTMLButtonElement>("#f4-form .primary")!;
  comprobar.disabled = true;
  const estado = elemento("f4-estado");
  const entrega = elemento("f4-entrega");
  const descarga = entrega.querySelector("a")!;
  const revision = elemento("f4-revision");
  const archivos = versiones[3].archivos;
  const fisicas = archivos.flatMap(a => a.contenido.filas);
  const visibles = archivos.flatMap(a => a.contenido.filas.filter((_, i) => !a.posiciones.some(p => p === i)));
  let evidencia: Awaited<ReturnType<typeof leerHistorial>> | undefined;
  let intento = 0;

  function mostrar() {
    const modo = valor("f4-version");
    const fisica = modo === "archivos";
    const version = fisica ? 3 : Number(modo);
    const fuente = fisica ? "read_parquet(?)" : `lago.salidas AT (VERSION => ${version})`;
    const sql = evidencia?.lecturas.find(l => l.version === version && l.fisica === fisica)?.sql ??
      `SELECT sum(minutos) AS minutos\nFROM ${fuente}\nWHERE mes = '2026-09' AND vuelo = 'DL752';`;
    elemento("f4-sql").replaceChildren(bloqueSql(sql + (fisica ? "\n-- ? = [" + archivos.map(a => a.datos).join(", ") + "]" : "")));
    if (!evidencia) return;
    mostrarSalida(version, fisica);
    const [v2, v3, crudo] = evidencia.lecturas;
    estado.textContent = `DL752 · 2026-09 · V2 → ${v2.total} min · V3 → ${v3.total} min · Parquet V3 → ${crudo.total} min`;
    const valores = [v3.total, crudo.total, fisicas.length, visibles.length, suma(visibles)];
    const previos = ["vuelo", "crudo", "datos", "visibles", "total"].map(c => valor("f4-" + c));
    const aciertos = previos.filter((v, i) => Number(v) === valores[i]).length;
    elemento("f4-contraste").textContent = (previos.some(Boolean) ? trad("Predictions matched", "Predicciones acertadas") +
      ` · ${aciertos}/${previos.filter(Boolean).length}. ` : "") + `V3 · DL752 · ${septiembre(fisicas).map(f => f[3]).join(" + ")} − 10 = ${suma(septiembre(visibles))} min. ` +
      trad("All flights", "Todos los vuelos") + ` · ${suma(fisicas)} − 10 = ${suma(visibles)} min.`;
  }

  function restaurar() {
    intento++;
    boton.disabled = false;
    evidencia = undefined;
    if (descarga.hasAttribute("href")) URL.revokeObjectURL(descarga.href);
    descarga.removeAttribute("href");
    entrega.hidden = resultado.hidden = resultado.disabled = comprobar.disabled = true;
    revision.textContent = estado.textContent = "";
  }
  const invalidar = practica("f4", mostrar, () => {
    if (!evidencia) return [false, trad("Replay the reads first.", "Reproduce primero las lecturas.")];
    if (valor("f4-excluir") !== lugares[0] || valor("f4-incluir") !== lugares[2] || valor("f4-clave") !== "ID")
      return [false, trad("Check ID 1 in V3. The marker applies to just one file.", "Sigue el ID 1 en V3. La marca solo afecta a uno de los archivos.")];
    if (valor("f4-publicar") !== "v3" || valor("f4-limite") !== "captura")
      return [false, trad("Use the corrected snapshot. Compaction can change the physical sum.", "Busca la versión corregida. La compactación puede cambiar la suma física.")];
    if (valor("f4-septiembre") !== "7" || valor("f4-agosto") !== "13")
      return [false, trad("Check the pilot inventory for each month.", "Revisa el inventario del piloto para cada mes.")];
    entrega.hidden = false;
    elemento("f4-copy").replaceChildren(bloqueSql(evidencia.exportacion.sql));
    elemento("f4-firma").textContent = evidencia.fecha.slice(0, 10) + " · SHA-256 " + evidencia.exportacion.sha256;
    return [true, trad("The V3 export contains five departures (44 min). September’s DL752 accounts for 20 min. The raw files also contain the excluded 10.",
      "El Parquet de V3 contiene cinco salidas (44 min). El DL752 de septiembre suma 20 min. Los archivos físicos de esta captura también cuentan los 10 excluidos.")];
  }, restaurar);
  boton.onclick = async () => {
    restaurar();
    invalidar();
    const turno = intento;
    boton.disabled = true;
    estado.textContent = trad("Verifying recording…", "Verificando captura…");
    try {
      const datos = await leerHistorial();
      const parquet = await comprobarEntrega(datos);
      if (turno !== intento) return;
      const totales = [versiones[2].tabla!.filas, visibles, fisicas].map(f => suma(septiembre(f)));
      if (datos.lecturas.some((l, i) => l.total !== totales[i])) throw new Error("incompatible");
      evidencia = datos;
      descarga.href = URL.createObjectURL(parquet);
      resultado.hidden = resultado.disabled = comprobar.disabled = false;
      mostrar();
    } catch (error) {
      if (turno !== intento) return;
      restaurar();
      invalidar();
      estado.textContent = fallo(error);
    } finally {
      if (turno === intento) boton.disabled = false;
    }
  };
  elemento("f4-form").addEventListener("input", e => {
    if (!(e.target instanceof HTMLElement)) return;
    if (entrega.contains(e.target)) revision.textContent = "";
    else if (e.target.closest("[data-prediccion]")) mostrar();
    else if (!e.target.hasAttribute("data-vista")) { entrega.hidden = true; revision.textContent = ""; }
  });
  elemento("f4-variante").onclick = () => {
    revision.textContent = valor("f4-baja") === "2" && valor("f4-resto") === "20" && valor("f4-razon").trim()
      ? trad("Correct numbers. Review your explanation against ID 2, a September DL810 departure.", "Cifras correctas. Contrasta tu explicación con el ID 2, una salida del DL810 de septiembre.")
      : trad("Review both answers and your explanation.", "Revisa ambas respuestas y la justificación.");
  };
}
