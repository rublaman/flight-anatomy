import { trad, ingles } from "../../idioma";
import { elemento } from "../../ui/formato";
import { tablaLaboratorio } from "../../ui/tabla";
import { campos } from "../../vuelos/rastro";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";
import { vistasMotor, type Sesion } from "./perfil-motor";
import par from "../../sql/guia/guia-fases.sql?raw";
import mes from "../../sql/guia/guia-fases-mes.sql?raw";

type Filas = Record<string, unknown>[];
const campo = (nombre: string) => elemento<HTMLInputElement>("fases-" + nombre);
const tramos = ["salida", "aire", "llegada"] as const;
const minuto = 60_000_000;
const clave = "motor-dl752-v1";

// Recalcular desde los instantes UTC. El día del vuelo es el local de BTS.
async function contrastar(sesion: Sesion, mensual: number, pareja: Filas) {
  const vuelos = sesion.vuelos.filter(v => v.aerolinea === "DL" && v.numero === "752");
  const elegidos = vuelos.filter(v => ["2026-09-18", "2026-09-25"].includes(v.dof));
  if (sesion.vuelos.length !== 874 || vuelos.length !== mensual || elegidos.length !== 2 || pareja.length !== 2) return;
  const { hitos } = await sesion.detalle(elegidos[0].id_vuelo, elegidos[1].id_vuelo);
  const relojes: string[][] = [];
  const duraciones: number[][] = [];
  for (const [i, vuelo] of elegidos.entries()) {
    const fila = pareja[i];
    const dia = Number(vuelo.dof.slice(-2));
    const marcas = hitos.filter(h => h.id_vuelo === vuelo.id_vuelo);
    if (dia !== [18, 25][i] || Number(fila.dia) !== dia || marcas.length !== 4
      || marcas.some((h, j) => h.campo_bts !== campos[j] || h.estado !== "ok" || !h.instante_utc_us)) return;
    const us = marcas.map(h => Number(h.instante_utc_us));
    if (!us.every(Number.isSafeInteger)) return;
    const fases = tramos.map((_, j) => us[j + 1] - us[j]);
    if (fases.some((valor, j) => valor < 0 || fila[tramos[j]] == null || valor / minuto !== Number(fila[tramos[j]]))
      || fila.total == null || (us[3] - us[0]) / minuto !== Number(fila.total)
      || fila.retraso == null || Number(fila.retraso) !== vuelo.retraso_llegada_min) return;
    duraciones.push(fases);
    relojes.push(us.map(t => new Date(t / 1000).toISOString().slice(8, 16).replace("T", " · ")));
  }
  const cambios = tramos.map((_, j) => (duraciones[1][j] - duraciones[0][j]) / minuto);
  // La pregunta y las referencias horarias de esta práctica pertenecen al par publicado.
  if (Number(pareja[0].total) !== 322 || Number(pareja[1].total) !== 419
    || Number(pareja[0].retraso) !== -5 || Number(pareja[1].retraso) !== 49) return;
  const filas = [
    ...campos.map((nombre, i) => [nombre, relojes[0][i], relojes[1][i]]),
    ...[...tramos, "total", "retraso"].map(nombre => [nombre, pareja[0][nombre], pareja[1][nombre]]),
  ];
  return { filas, cambios };
}

export function practicaMotor(datos: () => Promise<Sesion>, elegir: () => void) {
  const fechas = campo("fechas");
  const prediccion = campo("prediccion");
  const observadas = elemento<HTMLSelectElement>("fases-observadas");
  const contrastePlan = elemento("fases-contraste-plan");
  const verificar = elemento<HTMLButtonElement>("fases-verificar");
  const informe = elemento<HTMLFormElement>("fases-informe");
  const variante = elemento<HTMLFormElement>("fases-variante");
  const prueba = elemento("fases-prueba");
  const interpretacion = elemento("fases-interpretacion");
  const revision = elemento("fases-revision");
  const sql = () => fechas.checked ? par : mes;
  const vistas = vistasMotor(datos, () => fechas.checked, sql);
  const borrador = [prediccion, ...document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    "#fases-cierre input, #fases-cierre select, #fases-cierre textarea")];
  const previo = leerEstadoLocal(clave);
  if (esRegistro(previo)) {
    fechas.checked = previo.fechas !== false;
    for (const control of borrador) {
      const dato = previo[control.id];
      if (typeof dato === "string") control.value = dato;
    }
  }
  function guardar() {
    const valores = Object.fromEntries(borrador.map(c => [c.id, c.value]));
    elemento("fases-guardado").textContent = guardarEstadoLocal(clave, { ...valores, fechas: fechas.checked })
      ? trad("Draft saved locally. Run both queries again after reloading.", "Borrador guardado en este navegador. Al recargar, vuelve a ejecutar las dos consultas.")
      : trad("Could not save this draft locally.", "No se pudo guardar el borrador local.");
  }
  let mensual: number | undefined;
  let pareja: Filas | undefined;
  let cambios: number[] = [];
  let intento = 0;

  function recuentos() {
    const dos = pareja?.length ?? "—";
    const todos = mensual ?? "—";
    elemento("fases-recuentos").textContent = ingles
      ? `September · 874 BTS operations → DL752 · ${todos} → September 18 and 25 · ${dos}`
      : `Septiembre · 874 operaciones BTS → DL752 · ${todos} → 18 y 25 de septiembre · ${dos}`;
    verificar.disabled = mensual === undefined || !pareja;
    if (verificar.disabled) prueba.textContent = trad("Run SQL with and without the dates to compare both counts.",
      "Ejecuta el SQL con y sin fechas para contrastar ambos recuentos.");
  }

  function predecir() {
    const estado = elemento("fases-acierto");
    if (mensual === undefined) estado.textContent = "";
    else if (!prediccion.value) estado.textContent = trad("Enter a prediction to check it.", "Escribe una predicción para contrastarla.");
    else estado.textContent = prediccion.valueAsNumber === mensual
      ? trad("Correct. Your prediction matches the full result.", "Correcto. Tu predicción coincide con el resultado completo.")
      : trad("Try again. Count all DL752 departures, including days beyond the 25-row sample.", "Prueba otra vez. Cuenta todas las salidas del DL752, también las que quedan fuera de la muestra de 25 filas.");
  }

  function invalidar() {
    intento++;
    prueba.textContent = interpretacion.textContent = revision.textContent = "";
    informe.hidden = variante.hidden = true;
    elemento("fases-hitos").replaceChildren();
    recuentos();
  }

  verificar.onclick = async () => {
    if (!pareja || mensual === undefined) return;
    const actual = ++intento;
    verificar.disabled = true;
    prueba.textContent = trad("Checking UTC timestamps…", "Comprobando instantes UTC…");
    try {
      const contraste = await contrastar(await datos(), mensual, pareja);
      if (actual !== intento) return;
      if (!contraste) throw new Error();
      cambios = contraste.cambios;
      prueba.textContent = trad("Counts match the full file. The eight timestamps confirm the durations. Columns use the departure date at JFK. Read the four clocks in UTC (day · time), then compare the minutes.",
        "Los recuentos coinciden con el archivo completo. Los ocho hitos confirman las duraciones. Cada columna identifica el día de salida en JFK. Lee los cuatro relojes en UTC (día · hora) y compara los minutos.");
      elemento("fases-hitos").replaceChildren(tablaLaboratorio({
        columnas: ["BTS", "A · 18", "B · 25"], filas: contraste.filas,
      }, trad("BTS timestamps in UTC", "Relojes BTS en UTC")));
      informe.hidden = false;
    } catch {
      if (actual !== intento) return;
      invalidar();
      prueba.textContent = trad("Could not confirm counts or timestamps. Check the files and retry.", "No se han podido confirmar los recuentos o los hitos. Revisa los archivos y reinténtalo.");
    } finally {
      if (actual === intento) verificar.disabled = false;
    }
  };

  informe.onsubmit = e => {
    e.preventDefault();
    const error = tramos.findIndex((t, i) => campo(t).valueAsNumber !== cambios[i]);
    if (error >= 0) {
      interpretacion.textContent = trad("Check B − A in row ", "Revisa B − A en la fila ") + tramos[error] + ".";
    } else if (elemento<HTMLSelectElement>("fases-significado").value !== "duracion") {
      interpretacion.textContent = trad("Compare the sum of the three changes with total and retraso. Each delay uses its own schedule.",
        "Contrasta la suma de las tres diferencias con total y retraso. Cada retraso usa su propio horario.");
    } else if (elemento<HTMLSelectElement>("fases-limite").value !== "contexto") {
      interpretacion.textContent = trad("A METAR describes the weather. Can it explain an operational decision?",
        "Un METAR describe el tiempo. ¿Permite explicar una decisión operativa?");
    } else {
      const desglose = cambios.map(n => n < 0 ? "−" + Math.abs(n) : "+" + n).join(", ");
      interpretacion.textContent = ingles
        ? `Correct. B took 419 − 322 = 97 extra minutes (${desglose}). A arrived 5 minutes early (−5), B arrived 49 minutes late (+49). Weather alone cannot establish the cause.`
        : `Correcto. B duró 419 − 322 = 97 minutos más (${desglose}). A llegó 5 minutos antes (−5) y B, 49 minutos tarde (+49). El tiempo meteorológico por sí solo no demuestra la causa.`;
      variante.hidden = false;
    }
  };
  variante.onsubmit = e => {
    e.preventDefault();
    revision.textContent = campo("inversa").valueAsNumber === -97 && elemento<HTMLTextAreaElement>("fases-razon").value.trim()
      ? trad("Correct number. Check your reasoning against 322 − 419 and state what the clocks cannot tell you.",
        "Cifra correcta. Revisa tu explicación con 322 − 419 e indica qué no explican los relojes.")
      : trad("Review the number and your explanation.", "Revisa la cifra y tu explicación.");
  };
  for (const control of borrador) control.oninput = () => {
    if (control === prediccion) predecir();
    else if (control === observadas) {
      contrastePlan.textContent = !control.value ? "" : control.value === "2"
        ? trad("Correct. The filter returned 2 rows. The estimate helped plan the query.", "Correcto. El filtro devolvió 2 filas. La estimación ayudó a planificar la consulta.")
        : trad("Look at output rows for that filter. The estimate is made before execution.", "Busca las filas de salida de ese filtro. El motor calcula la estimación antes de ejecutar.");
    } else {
      revision.textContent = "";
      if (informe.contains(control)) {
        interpretacion.textContent = "";
        variante.hidden = true;
      }
    }
    guardar();
  };
  fechas.onchange = () => {
    invalidar();
    guardar();
    elegir();
  };
  elemento("fases-restaurar").onclick = () => {
    fechas.checked = true;
    mensual = pareja = undefined;
    borrador.forEach(c => c.value = "");
    contrastePlan.textContent = "";
    invalidar();
    predecir();
    guardar();
    elegir();
    prediccion.focus();
  };
  recuentos();

  return {
    sql,
    mostrar(activa: boolean) {
      for (const id of ["inicio", "ejecutar", "vistas", "cierre"]) elemento("fases-" + id).hidden = !activa;
      vistas.limpiar();
    },
    medir: vistas.medir,
    registrar(total: number, filas: Filas) {
      if (fechas.checked) pareja = total === filas.length ? filas : undefined;
      else mensual = total;
      predecir();
      recuentos();
      if (!verificar.disabled && informe.hidden) prueba.textContent = "";
    },
  };
}
