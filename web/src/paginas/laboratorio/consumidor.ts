import { trad } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { tablaLaboratorio } from "../../ui/tabla";
import { bloqueSql } from "../../duckdb/resaltado-sql";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";
import meta from "../../datos/capturas/metadatos.json";
import {
  acciones, control, fallo, leerHistorial, practica, pregunta, septiembre,
  suma, valor, versiones, type Cambio, type Fila,
} from "./evidencia-historial";

const clave = "consumidor/laboratorio/main.salidas";
const completa = (v: number): Fila[] => versiones[v].tabla!.filas;
const iguales = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const total = (filas: Fila[]) => suma(septiembre(filas));

function aplicar(filas: Fila[], cambios: Cambio[]) {
  const copia = new Map(filas.map(f => [f[0], f]));
  // Una sustitución puede retirar y volver a insertar el mismo ID en el mismo commit.
  for (const retirar of [true, false]) {
    for (const [, tipo, , ...fila] of cambios) {
      if ((tipo === "delete" || tipo === "update_preimage") !== retirar) continue;
      const id = fila[0];
      if (retirar) {
        if (!iguales(copia.get(id), fila)) throw new Error("incompatible");
        copia.delete(id);
      } else {
        if (copia.has(id)) throw new Error("incompatible");
        copia.set(id, fila);
      }
    }
  }
  return [...copia.values()].sort((a, b) => Number(a[0]) - Number(b[0]));
}

export function montarConsumidor() {
  const limites = [2, 3, 4, 5].map(v => `<option${v === 3 ? " selected" : ""}>${v}</option>`).join("");
  elemento("incremental").innerHTML = `
    <header class="lab-intro"><strong>M4 · ${trad("Simulation using native recordings", "Simulación con capturas nativas")}</strong>
      <h2>1 · ${trad("What if a change arrives twice?", "¿Qué pasa si un cambio llega dos veces?")}</h2>
      <p>${trad("Your report keeps a local copy of each departure and the last version applied. Start at V2. Request only the correction in V3, then repeat. Both ends of the interval are included.",
        "Tu informe guarda una copia de cada salida y la última versión aplicada. Parte de V2. Pide solo la corrección de V3 y repite la petición. El intervalo incluye ambos extremos.")}</p>
      <p class="nota">${trad("Lab catalog", "Catálogo del Laboratorio")} · main.salidas ·
        <a href="https://ducklake.select/docs/stable/duckdb/advanced_features/data_change_feed">DuckLake 1.1 · table_changes</a></p>
    </header>
    <form id="cambios-form">
      <h3>2 · ${trad("Predict the result after a retry", "Predice qué quedará tras repetir")}</h3>
      ${pregunta("cambios-prediccion", "DL752 · 2026-09 · V3 (min)", [16, 20, 24, 30], "prediccion")}
      <h3>3 · ${trad("Request a range", "Pide un intervalo")}</h3>
      <p class="hist-marca" id="cambios-marca"></p>
      <div class="hist-linea">
        <label>${trad("From", "Desde")}<select id="cambios-desde">${limites}</select></label>
        <label>${trad("Through", "Hasta")}<select id="cambios-hasta">${limites}</select></label>
        <label>${trad("History", "Historial")}<select id="cambios-historia">
          <option value="completo">${trad("Available", "Disponible")}</option>
          <option value="falta">${trad("First change missing", "Falta el primer cambio")}</option>
        </select></label>
      </div>
      <div id="cambios-sql"></div>
      <div class="lab-acciones">
        <button type="button" class="primary" id="cambios-aplicar">4 · ${trad("Apply changes", "Aplicar cambios")}</button>
        <button type="button" class="secondary" id="cambios-reconstruir" hidden>${trad("Rebuild from full snapshot", "Reconstruir desde la versión completa")}</button>
        <button type="button" class="secondary" id="cambios-inicio">${trad("Start from V1", "Partir de V1")}</button>
      </div>
      <p id="cambios-estado" role="status" class="lab-estado"></p>
      <div id="cambios-eventos"></div>
      <h3>5 · ${trad("Compare every ID against the full read", "Contrasta cada ID con la lectura completa")}</h3>
      <div id="cambios-tabla"></div>
      <p id="cambios-prueba" role="status"></p>
      <p>${trad("Try V1 → V2 for additions, V3 → V4 for a removal, or V2 → V5 in one request. Simulate missing history and recover.",
        "Prueba V1 → V2 para las altas, V3 → V4 para una baja o V2 → V5 en una sola petición. Simula la pérdida de historial y recupera la copia.")}</p>
      <h3>6 · ${trad("Explain the retry", "Explica el reintento")}</h3>
      <div class="hist-linea">
        ${pregunta("cambios-repetir", "DL752 · 2026-09 · V3 × 2 (min)", [16, 20, 24, 30])}
        ${pregunta("cambios-clave", trad("Where do you track progress?", "¿Dónde guardas el avance?"), [
          ["global", trad("One global number", "Un número global")], ["tabla", trad("Per catalog and table", "Por catálogo y tabla")]])}
        ${pregunta("cambios-hueco", trad("If history is missing…", "Si falta historial…"), [
          ["saltar", trad("Skip the missing version", "Saltar la versión")], ["completa", trad("Read a full snapshot", "Leer una versión completa")]])}
      </div>
      ${acciones(trad("The last applied version belongs to this table. Start at the following version and check each ID before saving.",
        "La marca pertenece a esta tabla. Empieza por la versión siguiente y comprueba cada ID antes de guardar."))}
      <details id="cambios-variante" data-vista data-variante>
        <summary>${trad("Without hints · V2 → V5", "Sin pistas · V2 → V5")}</summary>
        <div class="hist-linea">
          ${pregunta("cambios-salto", "DL752 · 2026-09 · V5 (min)", [14, 16, 20, 37], false)}
          ${pregunta("cambios-sale", trad("Which DL752 ID disappears?", "¿Qué ID del DL752 desaparece?"), [1, 3, 5], false)}
        </div>
        <label>${trad("Explain why ID 1 counts once.", "Explica por qué el ID 1 cuenta una sola vez.")}
          <textarea id="cambios-razon" rows="2"></textarea></label>
        <button type="button" class="secondary" id="cambios-ver-salto">${trad("Check V5", "Comprobar V5")}</button>
        <p id="cambios-revision" role="status"></p>
      </details>
    </form>`;

  const anterior = leerEstadoLocal(clave);
  let version = 2;
  if (esRegistro(anterior) && anterior.firma === meta.historial && typeof anterior.version === "number"
      && [1, 2, 3, 4, 5].includes(anterior.version) && iguales(anterior.filas, completa(anterior.version))) {
    version = anterior.version;
  }
  let filas = completa(version);
  let turno = 0;
  let repetida = false;
  let verificada = false;
  const boton = elemento<HTMLButtonElement>("cambios-aplicar");
  const reconstruir = elemento<HTMLButtonElement>("cambios-reconstruir");
  const estado = elemento("cambios-estado");
  const prueba = elemento("cambios-prueba");
  const eventos = elemento("cambios-eventos");
  const desde = () => Number(valor("cambios-desde"));
  const hasta = () => Number(valor("cambios-hasta"));

  function pintar() {
    const guardado = guardarEstadoLocal(clave, { firma: meta.historial, version, filas });
    elemento("cambios-marca").textContent = `laboratorio / main.salidas · V${version} · DL752 · 2026-09 · ${total(filas)} min` +
      (guardado ? "" : trad(" · Session only", " · Solo en esta página"));
    const referencia = completa(version);
    elemento("cambios-tabla").replaceChildren(tablaLaboratorio({
      columnas: ["ID", trad("Month", "Mes"), trad("Flight", "Vuelo"), trad("Copy", "Copia"), `V${version}`],
      filas: filas.map(([id, mes, vuelo, min], i) => [id, mes, vuelo, min, referencia[i][3]]),
    }, trad("Minutes per ID", "Minutos por ID")));
  }

  function preparar() {
    turno++;
    verificada = repetida = false;
    revision.textContent = "";
    boton.disabled = false;
    reconstruir.hidden = true;
    reconstruir.disabled = false;
    estado.textContent = prueba.textContent = "";
    eventos.replaceChildren();
    elemento("cambios-sql").replaceChildren(bloqueSql(
      `SELECT snapshot_id, change_type, rowid, id, mes, vuelo, minutos\nFROM lago.table_changes('salidas', ${desde()}, ${hasta()})\nORDER BY snapshot_id, id, change_type DESC;`));
    pintar();
  }

  const revision = elemento("cambios-revision");
  function contrastar() {
    const prediccion = valor("cambios-prediccion");
    prueba.textContent = `V${version} · ${filas.length} IDs · ${suma(filas)} min · ` +
      trad("All fields match the full read.", "Todos los campos coinciden con la lectura completa.") +
      (version === 3 && repetida && prediccion ? (Number(prediccion) === total(filas)
        ? trad(" Prediction confirmed.", " Predicción confirmada.") : trad(" Review your prediction.", " Revisa tu predicción.")) : "");
  }
  control("cambios-prediccion").onchange = () => { if (verificada) contrastar(); };
  elemento("cambios-variante").oninput = () => { revision.textContent = ""; };
  elemento("cambios-ver-salto").onclick = () => {
    if (version !== 5 || !verificada) {
      revision.textContent = trad("Verify V5 first.", "Comprueba primero V5.");
      return;
    }
    revision.textContent = valor("cambios-salto") === "14" && valor("cambios-sale") === "3" && valor("cambios-razon").trim()
      ? trad("Correct numbers. Check your reasoning against the removal and reinsertion of ID 1 in V5.",
        "Cifras correctas. Contrasta tu explicación con la baja y el alta del ID 1 en V5.")
      : trad("Review the minutes, the ID and your explanation.", "Revisa los minutos, el ID y tu explicación.");
  };

  function iniciar(v: number) {
    revision.textContent = "";
    version = v;
    filas = completa(v);
    repetida = false;
    control("cambios-desde").value = control("cambios-hasta").value = String(v + 1);
    control("cambios-historia").value = "completo";
  }

  const invalidar = practica("cambios", preparar, () => {
    if (!repetida || !verificada) return [false, trad("From V2 apply 3…3, then request it again.", "Desde V2 aplica 3…3 y vuelve a pedirlo.")];
    if (valor("cambios-repetir") !== "20") return [false, trad("Check what was already applied.", "Fíjate en qué versión ya se aplicó.")];
    if (valor("cambios-clave") !== "tabla" || valor("cambios-hueco") !== "completa")
      return [false, trad("Consider two catalogs with the same version number and a missing update.", "Piensa en dos catálogos con el mismo número de versión y una corrección ausente.")];
    return [true, trad("16 − 10 + 14 = 20 min. The checkpoint prevents double counting. If history is missing, rebuild and verify each ID.",
      "16 − 10 + 14 = 20 min. La marca impide contar dos veces. Si falta historial, reconstruye y contrasta cada ID.")];
  }, () => iniciar(2));

  elemento("cambios-inicio").onclick = () => { iniciar(1); preparar(); invalidar(); };
  async function ejecutar(completaEnDestino: boolean) {
    preparar();
    invalidar();
    const solicitud = turno;
    const inicio = desde(), fin = hasta();
    if (inicio > fin) {
      estado.textContent = trad("The interval is reversed.", "El inicio debe ser menor o igual que el final.");
      return;
    }
    const primerDisponible = inicio + (valor("cambios-historia") === "falta" ? 1 : 0);
    if (!completaEnDestino && fin > version && primerDisponible > version + 1) {
      estado.textContent = trad("Gap in history. Nothing applied. Request the missing change or rebuild.", "Falta historial. La copia sigue intacta. Pide el cambio pendiente o reconstruye.");
      reconstruir.hidden = false;
      return;
    }
    boton.disabled = reconstruir.disabled = true;
    estado.textContent = trad("Checking recording…", "Verificando captura…");
    try {
      const datos = await leerHistorial();
      if (solicitud !== turno) return;
      let copia = filas;
      const previo = version;
      const pasos: string[] = [];
      if (fin <= version) {
        if (version === 3 && inicio === 3 && fin === 3) repetida = true;
        pasos.push(trad("Already applied. No changes.", "Ya aplicado. Sin cambios."));
      } else if (completaEnDestino) {
        copia = versiones[fin].archivos.flatMap(a =>
          a.contenido.filas.filter((_, i) => !a.posiciones.some(p => p === i))
        ).sort((a, b) => Number(a[0]) - Number(b[0]));
        pasos.push(trad("Rebuilt from ", "Reconstruida desde ") + "V" + fin);
        eventos.append(bloqueSql(`FROM lago.salidas AT (VERSION => ${fin}) ORDER BY id;`));
      } else {
        for (let v = version + 1; v <= fin; v++) {
          const lote = datos.cambios.find(c => c.version === v);
          if (!lote) throw new Error("incompatible");
          const antes = total(copia);
          copia = aplicar(copia, lote.filas);
          if (!iguales(copia, completa(v))) throw new Error("incompatible");
          const detalle = lote.filas.filter(f => f[4] === "2026-09" && f[5] === "DL752")
            .map(f => (f[1] === "delete" || f[1] === "update_preimage" ? " − " : " + ") + f[6]).join("");
          pasos.push(`V${v} · ${antes}${detalle} = ${total(copia)} min`);
          eventos.append(nodo("h4", `V${v} · table_changes`),
            tablaLaboratorio(lote, `table_changes · V${v}`));
          const detalleSql = nodo("details");
          detalleSql.append(nodo("summary", trad("Recorded SQL", "SQL de la captura")), bloqueSql(lote.sql));
          eventos.append(detalleSql);
        }
      }
      const destino = Math.max(previo, fin);
      if (!iguales(copia, completa(destino))) throw new Error("incompatible");
      version = destino;
      filas = copia;
      verificada = true;
      pintar();
      estado.textContent = pasos.join(" · ") + ` · DL752 · 2026-09 · ${total(filas)} min`;
      contrastar();
    } catch (error) {
      if (solicitud !== turno) return;
      eventos.replaceChildren();
      repetida = false;
      estado.textContent = fallo(error);
      invalidar();
      reconstruir.hidden = !completaEnDestino;
    } finally {
      if (solicitud === turno) boton.disabled = reconstruir.disabled = false;
    }
  }
  boton.onclick = () => ejecutar(false);
  reconstruir.onclick = () => ejecutar(true);
}
