import { trad as t } from "../../idioma";
import { elemento } from "../../ui/formato";
import { bloqueSql } from "../../duckdb/resaltado-sql";
import { acciones, control, fallo, firma, practica, pregunta, sha256, valor } from "./evidencia-historial";
import base from "../../datos/capturas/laboratorio-ducklake.json";
import meta from "../../datos/capturas/metadatos.json";
import sello from "../../datos/capturas/ingenieria.json";
import { reproducir, type Captura } from "./resultados-ingenieria";

const raiz = import.meta.env.BASE_URL;
type Ensayo = {
  id: string; numero: string; titulo: string; contexto: string; fuente: string;
  prediccion: string; opciones: string[]; casos: [string, string][];
  razones: string[]; correcta: number; pista: string; limite: string;
  variante: string; respuestas: string[]; solucion: number; siguiente: string; enlace: string;
};
const ensayos: Ensayo[] = [
  {
    id: "avisos", numero: "3.1", titulo: t("Is zero a missing value?", "¿El cero es un dato ausente?"),
    contexto: t("Each fictional alert retains its original JSON. A correction needs a positive integer ID and non-negative integer minutes. Gate and reason are optional. Inspect the types inside VARIANT before casting.",
      "Cada aviso ficticio conserva su JSON original. Una corrección exige un ID entero positivo y minutos enteros no negativos. Puerta y motivo son opcionales. Examina los tipos de VARIANT antes de convertirlos."),
    fuente: "https://duckdb.org/docs/2.0/sql/data_types/variant",
    prediccion: t("What happens to the selected alert?", "¿Qué ocurre con el aviso elegido?"),
    opciones: [t("Accepted", "Aceptado"), t("Missing minutes", "Faltan minutos"), t("Wrong type", "Tipo incorrecto")],
    casos: [
      [t("Alert 2 · zero", "Aviso 2 · cero"), '{"id":2,"minutos":0}'],
      [t("Alert 3 · reason only", "Aviso 3 · solo motivo"), '{"id":3,"motivo":"WX"}'],
      [t("Alert 4 · string", "Aviso 4 · texto"), '{"id":4,"minutos":"0"}'],
      [t("Alert 5 · ID", "Aviso 5 · ID"), '{"id":"5","minutos":6}'],
    ],
    razones: [t("A successful conversion guarantees a valid source type", "Si se convierte, el tipo de origen es válido"),
      t("The original type matters even when a cast works", "El tipo original importa aunque la conversión funcione")],
    correcta: 1, pista: t("Compare the quotes and tipo_min in alerts 2 and 4.", "Compara las comillas y tipo_min en los avisos 2 y 4."),
    limite: t("Three alerts pass the type check. Two still share ID 1.", "Tres avisos pasan el control de tipos. Dos aún comparten el ID 1."),
    variante: '{"id":8,"minutos":2.5}', respuestas: [t("Accept", "Aceptar"), t("Reject", "Rechazar")], solucion: 1,
    siguiente: "#auditoria", enlace: t("Check the keys before MERGE", "Comprobar las claves antes de MERGE"),
  },
  {
    id: "auditoria", numero: "3.2", titulo: t("Which correction survives?", "¿Qué corrección se conserva?"),
    contexto: t("ID 1 starts at 10 min. Alerts 1 and 6 passed the type check but propose 14 and 12. Reject repeated keys before MERGE. DuckDB 2.0.1 rejects MERGE on tables with triggers. Merge into a staging table, then UPDATE the audited table in the same transaction.",
      "El ID 1 parte de 10 min. Los avisos 1 y 6 pasaron el control de tipos y proponen 14 y 12. Rechaza claves repetidas antes de MERGE. DuckDB 2.0.1 rechaza MERGE en tablas con triggers. Combina en una tabla de preparación y aplica UPDATE sobre la tabla auditada dentro de la misma transacción."),
    fuente: "https://duckdb.org/docs/2.0/sql/statements/create_trigger",
    prediccion: t("Final minutes · audit entries", "Minutos finales · registros de auditoría"),
    opciones: ["10 · 0", "14 · 1", "12 · 1", "14 · 2"],
    casos: [
      [t("Alerts 1 and 6", "Avisos 1 y 6"), "14 → 12 · GROUP BY id"],
      [t("Reverse alerts", "Invertir avisos"), "12 → 14 · GROUP BY id"],
      ["ROLLBACK", "10 → 14 · UPDATE + ROLLBACK"],
      ["COMMIT", "10 → 14 · UPDATE + COMMIT"],
      [t("Retry after COMMIT", "Repetir tras COMMIT"), "14 → 14 · s.minutos <> c.minutos"],
    ],
    razones: [t("The last alert wins", "Gana el último aviso"),
      t("Unique keys first. The update and its audit commit together", "Primero claves únicas. El cambio y la auditoría se confirman juntos")],
    correcta: 1, pista: t("Compare the duplicate count and the two reads on either side of the transaction boundary.", "Mira las claves repetidas y compara las lecturas dentro y fuera de la transacción."),
    limite: t("The trigger records a change. It cannot decide which source to trust.", "El trigger registra el cambio. La elección de la fuente fiable queda fuera de su alcance."),
    variante: t("Two identical alerts with the same ID in one batch", "Dos avisos idénticos con el mismo ID en un lote"),
    respuestas: [t("Stop the batch", "Detener el lote"), t("Write twice", "Escribir dos veces")], solucion: 0,
    siguiente: "#esquema", enlace: t("Add weather data", "Añadir meteorología"),
  },
  {
    id: "esquema", numero: "3.3", titulo: t("Did we observe calm wind?", "¿Se observó viento en calma?"),
    contexto: t("M4 added a gate in V6. Predict what a new wind column does to the four fictional departures from V5. This temporary copy has its own numbering. C2 holds the original report. C3 adds wind in knots. C4 records calm wind for ID 1.",
      "M4 añadió una puerta en V6. Predice qué hará una columna de viento en las cuatro salidas ficticias de V5. Esta copia temporal tiene su propia numeración. C2 guarda el informe original. C3 añade viento en nudos. C4 registra calma para el ID 1."),
    fuente: "https://ducklake.select/docs/stable/duckdb/usage/schema_evolution",
    prediccion: t("How many wind observations?", "¿Cuántas mediciones de viento hay?"),
    opciones: ["0", "1", "4", t("Column absent", "Sin columna")],
    casos: [["C3", "ALTER TABLE … ADD COLUMN viento_kt INTEGER"], ["C4", "UPDATE … SET viento_kt = 0 WHERE id = 1"],
      [t("Recover C2", "Recuperar C2"), "AT (VERSION => 2)"]],
    razones: [t("NULL means no observation. Zero records calm wind", "NULL indica falta de medición. Cero registra calma"),
      t("All historical departures had calm wind", "Todas las salidas antiguas tuvieron viento en calma")],
    correcta: 0, pista: t("Check the column list before counting non-NULL values.", "Revisa las columnas antes de contar valores distintos de NULL."),
    limite: t("The recovered report still totals 37 min. This fictional observation leaves public contract 3 unchanged.", "El informe recuperado sigue sumando 37 min. Esta observación ficticia deja intacto el contrato público 3."),
    variante: t("In C4, how many rows lack a wind measurement?", "En C4, ¿cuántas filas carecen de medición del viento?"),
    respuestas: ["0","3","4"], solucion: 1, siguiente: "#compactacion", enlace: t("Check the files", "Comprobar los archivos"),
  },
  {
    id: "compactacion", numero: "3.4", titulo: t("Can we still run yesterday’s report?", "¿Podemos repetir el informe de ayer?"),
    contexto: t("M4 merged two files in V7. Here the copy also contains a wind correction. C4 has three data files and one delete file. C5 compacts eligible files. Preview expiration of C2, then read the preserved versions again.",
      "M4 reunió dos archivos en V7. Aquí la copia incluye además una corrección de viento. C4 tiene tres archivos de datos y uno de borrado. C5 compacta los archivos compatibles. Prevé la expiración de C2 y vuelve a leer las versiones conservadas."),
    fuente: "https://ducklake.select/docs/stable/duckdb/maintenance/expire_snapshots",
    prediccion: t("Data files in the selected read", "Archivos de datos en la lectura elegida"),
    opciones: ["1","2","3","0"],
    casos: [["C5", "ducklake_merge_adjacent_files · C4 → C5"],
      [t("Original C4", "C4 original"), "ducklake_list_files · C4"],
      [t("Read C2 again", "Releer C2"), "dry_run => true · AT (VERSION => 2)"]],
    razones: [t("Compaction deletes history", "Compactar borra el historial"),
      t("Compaction reorganizes files. Expiration retires versions. Cleanup removes eligible files", "Compactar reorganiza archivos. Expirar retira versiones. Limpiar elimina archivos aptos")],
    correcta: 1, pista: t("Count the data column only. Match all four IDs, even when totals agree.", "Cuenta solo la columna de datos. Coteja los cuatro ID aunque coincidan los totales."),
    limite: t("C2 still reads F1 and F5. The preview did not expire any version or delete files.", "C2 aún lee F1 y F5. La previsión conservó todas las versiones y archivos."),
    variante: t("Could we delete F5 while C2 still references it?", "¿Podemos borrar F5 mientras C2 lo referencia?"),
    respuestas: ["No", t("Yes", "Sí")], solucion: 0, siguiente: "#m7", enlace: t("Review a concurrent change", "Revisar un cambio simultáneo"),
  },
  {
    id: "similares", numero: "3.6", titulo: t("Which flight most resembles DL752?", "¿Qué vuelo se parece más al DL752?"),
    contexto: t("One BTS operation per row, JFK → LAX in September 2026. Compare departure, air and arrival durations. Add the absolute differences in microseconds. Exclude the reference flight and incomplete trips. Break ties by flight ID before taking three.",
      "Una operación BTS por fila, JFK → LAX en septiembre de 2026. Compara salida, aire y llegada. Suma las diferencias absolutas en microsegundos. Excluye el propio vuelo y los viajes incompletos. Desempata por ID de vuelo antes de elegir tres."),
    fuente: "https://duckdb.org/docs/2.0/sql/query_syntax/from#nearest-joins",
    prediccion: t("Smallest distance in minutes", "Distancia mínima en minutos"),
    opciones: ["0","3","5","22","97"],
    casos: [["DL752 · 18/09", "13 + 299 + 10 min · B6423 (12, 300, 9) · DL713 (15, 297, 9)"],
      ["DL752 · 25/09", "105 + 306 + 8 min · AA300 (94, 316, 7) · DL713 (117, 311, 15)"]],
    razones: [t("Opposite differences can cancel in the total, but each phase contributes here", "En el total se compensan diferencias de signo contrario. Aquí cada fase aporta distancia"),
      t("The closest flight had the same cause of delay", "El vuelo más cercano tuvo la misma causa de retraso")],
    correcta: 0, pista: t("Subtract phase by phase and take absolute values before adding.", "Resta fase a fase y toma los valores absolutos antes de sumar."),
    limite: t("The ranking depends on the metric. It cannot establish a cause.", "El orden depende de la métrica. La similitud no determina una causa."),
    variante: t("Same total, but 6 min more at departure and 6 fewer in the air. Distance?", "Mismo total, 6 min más en salida y 6 menos en el aire. ¿Distancia?"),
    respuestas: ["0","6","12"], solucion: 2, siguiente: raiz + "tecnologia/?consulta=fases#motor", enlace: t("Check the two DL752 flights", "Comprobar los dos DL752"),
  },
];
async function leer(id: string) {
  async function obtener(ruta: string) {
    const respuesta = await fetch(raiz + ruta, { cache: "no-cache" });
    if (!respuesta.ok) throw new Error();
    return respuesta;
  }
  const datos: Captura = await (await obtener("capturas/ingenieria.json")).json();
  const { copia, similares } = datos;
  if (await firma(datos) !== sello.sha256 || datos.duckdb !== base.duckdb ||
      copia.extension !== meta.extension || copia.entrada !== await firma(base)) throw new Error("incompatible");
  if (id === "similares") {
    const m = await (await obtener("datos/manifest.json")).json();
    if (m.version !== 3 || m.id_catalogo !== similares.catalogo || m.snapshots.id !== similares.snapshot ||
        m.ruta.origen !== "JFK" || m.ruta.destino !== "LAX" ||
        m.ventana.inicio_inclusivo !== "2026-09-01" || m.ventana.fin_exclusivo !== "2026-10-01" ||
        m.archivos["vuelos.parquet"].sha256 !== similares.sha256 ||
        await sha256(await (await obtener("datos/vuelos.parquet")).arrayBuffer()) !== similares.sha256)
      throw new Error("incompatible");
  }
  return datos;
}

function montar(e: Ensayo) {
  const { id, casos } = e;
  const campo = (nombre: string) => id + "-" + nombre;
  const el = (nombre: string) => elemento(campo(nombre));
  const elegir = (nombre: string, texto: string, opciones: string[]) =>
    pregunta(campo(nombre), texto, opciones.map((o, i) => [String(i), o]), nombre === "prever" ? "prediccion" : true);
  const origen = id === "esquema" || id === "compactacion"
    ? `DuckLake ${meta.ducklake} · <a href="#m4">M4</a> · <a href="${raiz}tecnologia/#mantenimiento">F6</a> · <a href="${raiz}tecnologia/#m6">M6</a>`
    : id === "similares" ? "BTS · snapshot 7" : `<a href="#practicar-cargas">${t("Validate a batch", "Validar un lote")}</a>`;
  elemento(id).innerHTML = `
    <header class="lab-intro"><strong>${e.numero} · ${t("Native recording", "Captura nativa")} · DuckDB ${base.duckdb}</strong>
      <h2 id="${id}-titulo">1 · ${e.titulo}</h2><p>${e.contexto}</p>
      <p class="nota">${origen} · <a href="${e.fuente}">${t("Documentation", "Documentación")}</a></p>
    </header>
    <form id="${id}-form">
      <div class="hist-par"><div>
        <h3>2 · ${t("Predict", "Predice")}</h3>
        ${elegir("prever", e.prediccion, e.opciones)}
      </div><div>
        <h3>3 · ${t("Change the input", "Cambia la entrada")}</h3>
        <label>${t("Scenario", "Escenario")}<select id="${campo("caso")}">${casos.map(([nombre], i) => `<option value="${i}">${nombre}</option>`).join("")}</select></label>
        <div id="${campo("entrada")}"></div>
      </div></div>
      <h3>4 · ${t("Replay the experiment", "Reproduce el ensayo")}</h3>
      <div class="lab-acciones"><button type="button" class="secondary" id="${campo("leer")}">${t("Replay recording", "Reproducir captura")}</button></div>
      <p role="status" class="hist-marca" id="${campo("estado")}"></p>
      <div class="ingenieria-datos" id="${campo("datos")}"></div>
      <fieldset id="${campo("cierre")}" disabled hidden>
        <h3>5 · ${t("Check the evidence", "Comprueba la evidencia")}</h3>
        <p role="status" id="${campo("contraste")}"></p>
        <ol type="A">${e.razones.map(razon => `<li>${razon}</li>`).join("")}</ol>
        ${elegir("razon", t("Which interpretation fits?", "¿Qué interpretación encaja?"), ["A", "B"])}
        <h3>6 · ${t("Draw a conclusion", "Saca una conclusión")}</h3>
        ${elegir("variante", t("Without hints · ", "Sin pistas · ") + e.variante, e.respuestas)}
        <label>${t("For self-review, cite a number, its evidence and a limit. Justify the new case too.", "Para tu revisión, cita una cifra, su evidencia y un límite. Justifica también la variante.")}
          <textarea id="${campo("nota")}" rows="3" maxlength="500" required></textarea></label>
      </fieldset>
      ${acciones(e.pista)}
    </form>
    <div class="paso-guia"><a href="${e.siguiente}">${e.enlace}</a></div>`;
  const escenario = control(campo("caso"));
  const prever = control(campo("prever"));
  const boton = elemento<HTMLButtonElement>(campo("leer"));
  const cierre = elemento<HTMLFieldSetElement>(campo("cierre"));
  const comprobar = elemento(id).querySelector<HTMLButtonElement>(".primary")!;
  let intento = 0;
  let prediccion: number | undefined;
  function ocultar() {
    intento++;
    prediccion = undefined;
    boton.disabled = false;
    cierre.hidden = cierre.disabled = comprobar.disabled = true;
    el("datos").replaceChildren();
    el("estado").textContent = "";
    el("entrada").replaceChildren(bloqueSql(casos[escenario.selectedIndex][1]));
  }
  function contraste() {
    if (prediccion === undefined) return;
    const correcta = String(prediccion);
    el("contraste").textContent = (!prever.value ? "" : prever.value === correcta ? t("Your prediction matches. ", "Tu predicción coincide. ") :
      t("Your prediction differs. ", "Tu predicción difiere. ")) + e.prediccion + " · " + e.opciones[Number(correcta)];
  }
  prever.onchange = contraste;
  const guardar = practica(id, ocultar, () => {
    if (prediccion === undefined || valor(campo("razon")) !== String(e.correcta)) return [false, e.pista];
    if (valor(campo("variante")) !== String(e.solucion)) return [false, t("Revisit the new case.", "Revisa la variante.")];
    if (!valor(campo("nota")).trim()) return [false, t("Justify the variant.", "Justifica la variante.")];
    return [true, e.limite + t(" Review your written explanation yourself.", " Revisa por tu cuenta la justificación escrita.")];
  });
  escenario.onchange = () => {
    control(campo("razon")).value = control(campo("variante")).value = "";
    elemento<HTMLTextAreaElement>(campo("nota")).value = "";
  };
  boton.onclick = async () => {
    if (!prever.value) {
      ocultar();
      el("estado").textContent = t("Make a prediction first.", "Primero elige una predicción.");
      prever.focus();
      return;
    }
    ocultar();
    guardar();
    const actual = intento;
    boton.disabled = true;
    el("estado").textContent = t("Checking recording…", "Comprobando captura…");
    try {
      const datos = await leer(id);
      if (actual !== intento) return;
      const resultado = reproducir(datos, id, escenario.selectedIndex);
      prediccion = typeof resultado.prediccion === "string" ? e.opciones.indexOf(resultado.prediccion) : resultado.prediccion;
      if (prediccion < 0) throw new Error("incompatible");
      el("datos").replaceChildren(...resultado.contenido);
      el("estado").textContent = resultado.resumen;
      contraste();
      cierre.hidden = cierre.disabled = comprobar.disabled = false;
    } catch (error) {
      if (actual === intento) {
        prediccion = undefined;
        el("estado").textContent = fallo(error);
      }
    } finally {
      if (actual === intento) boton.disabled = false;
    }
  };
}

export function montarIngenieria() {
  ensayos.forEach(montar);
}
