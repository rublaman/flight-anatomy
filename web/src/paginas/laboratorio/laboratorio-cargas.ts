import { trad, ingles } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import { tablaLaboratorio } from "../../taller/laboratorio-duckdb";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";

type Salida = { id: number; mes: string; vuelo: string; minutos: number };
type Snapshot = { id: number; etiqueta: string; salidas: Salida[] };
type Borrador = {
  antes: Snapshot;
  salidas: Salida[];
  retiradas: number;
  lote: Salida[];
  mes: string;
  etiqueta: string;
  sql: string;
  validacion: "pendiente" | "rechazado" | "valido";
};
type Configuracion = { mes: keyof typeof meses; lote: typeof tiposLote[number]; modo: "anexar" | "sustituir"; minutos: string };
type Cierre = { mensaje: string; conclusion: string; confirmado: boolean };
type EstadoCaso = {
  historial: Snapshot[];
  config: Configuracion;
  fase: "listo" | "pendiente" | "comprobado";
  version: number;
  cierre?: Cierre;
};

const claveCargas = "flight-anatomy-playground-cargas-v2";
const tiposLote = ["revisado", "nuevo", "duplicado", "fuera"] as const;
const meses = {
  "2026-09": { nombre: trad("September", "septiembre"), anterior: 1, nuevo: 6, adicional: 20, vuelo: "DL752", minutos: 14 },
  "2026-08": { nombre: trad("August", "agosto"), anterior: 4, nuevo: 7, adicional: 30, vuelo: "DL810", minutos: 11 },
} as const;
const casos = [
  {
    titulo: trad("Correct September only", "Corregir solo septiembre"),
    objetivo: trad("First append the September revision and look for the ID that conflicts with the table. Discard the draft, replace September and compare the two versions to see what happened to August.", "Primero añade la revisión de septiembre y busca el ID que choca con la tabla. Descarta el borrador, sustituye septiembre y compara las dos versiones para comprobar qué pasó con agosto."),
    mes: "2026-09", lote: "revisado", modo: "anexar",
  },
  {
    titulo: trad("Repeat a load", "Repetir una carga"),
    objetivo: trad("Add the new August departure and commit. Prepare the same batch again without changing anything. When does the duplicate ID appear?", "Añade la salida nueva de agosto y confirma. Prepara de nuevo el mismo lote sin cambiar nada. Comprueba en qué momento aparece el ID repetido."),
    mes: "2026-08", lote: "nuevo", modo: "anexar",
  },
  {
    titulo: trad("Detect a duplicate ID", "Detectar un ID duplicado"),
    objetivo: trad("Replace September with a batch containing two rows with the same ID. Check whether the problem was present in the source or arose when combining the rows.", "Sustituye septiembre con un lote que contiene dos filas con el mismo ID. Comprueba si el problema ya estaba en el origen o si aparece al juntar las filas."),
    mes: "2026-09", lote: "duplicado", modo: "sustituir",
  },
  {
    titulo: trad("Detect rows from another month", "Detectar filas de otro mes"),
    objetivo: trad("The September revision contains an August departure. Replace September and see which rule flags the row. Discard the batch and try the monthly revision.", "La revisión de septiembre trae una salida de agosto. Sustituye septiembre y comprueba qué regla detecta la fila ajena. Descarta y prueba con «Revisión del mes»."),
    mes: "2026-09", lote: "fuera", modo: "sustituir",
  },
  {
    titulo: trad("Discard a valid batch", "Descartar un lote válido"),
    objetivo: trad("Prepare and check the new departure. Find its ID in the draft and in the committed snapshot. Discard the load and check whether you created another version.", "Prepara y comprueba la salida nueva. Busca su ID en el borrador y en el snapshot confirmado. Descarta la carga y comprueba si llegaste a crear otra versión."),
    mes: "2026-09", lote: "nuevo", modo: "anexar",
  },
] as const;
const columnas = ["ID", trad("Month", "Mes"), trad("Flight", "Vuelo"), trad("Minutes", "Minutos")];
function sqlDuplicados(tabla: string) {
  return `SELECT id, count(*) AS repeticiones
FROM ${tabla}
GROUP BY id
HAVING count(*) > 1;`;
}

function tablaSalidas(salidas: Salida[], nombre: string, idsEnConflicto: number[] = []) {
  return tablaLaboratorio({
    columnas,
    filas: salidas.map(({ id, mes, vuelo, minutos }) => [id, mes, vuelo, minutos]),
  }, nombre, { enConflicto: salidas.flatMap(({ id }, posicion) => idsEnConflicto.includes(id) ? [posicion] : []) });
}

function idsDuplicados(salidas: Salida[]): number[] {
  const vistos = new Set<number>();
  const duplicados = new Set<number>();
  for (const { id } of salidas) {
    if (vistos.has(id)) duplicados.add(id);
    vistos.add(id);
  }
  return [...duplicados].sort((a, b) => a - b);
}

function comparar(antes: Snapshot, despues: Snapshot) {
  const originales = new Map(antes.salidas.map((salida) => [salida.id, salida]));
  const nuevas = new Map(despues.salidas.map((salida) => [salida.id, salida]));
  const ids = [...new Set([...originales.keys(), ...nuevas.keys()])].sort((a, b) => a - b);
  return ids.flatMap((id) => {
    const previa = originales.get(id);
    const actual = nuevas.get(id);
    if (previa?.minutos === actual?.minutos && previa?.vuelo === actual?.vuelo) return [];
    return [[id, (actual ?? previa)?.vuelo, previa?.minutos ?? "—", actual?.minutos ?? "—",
      previa && actual ? trad("Corrected", "Corregida") : actual ? trad("Added", "Añadida") : trad("Removed", "Retirada")]];
  });
}

function mismaSalida(a: Salida, b: Salida) {
  return a.id === b.id && a.mes === b.mes && a.vuelo === b.vuelo && a.minutos === b.minutos;
}

function comprobar(borrador: Borrador) {
  const { lote, mes } = borrador;
  return {
    fueraDeMes: lote.filter((salida) => salida.mes !== mes).map(({ id }) => id),
    duplicadosEnOrigen: idsDuplicados(lote),
    duplicadosEnTabla: idsDuplicados(borrador.salidas),
  };
}

function conclusionDeCaso(caso: number, config: Configuracion, borrador: Borrador, confirmado: boolean): string {
  const revision = confirmado && config.mes === "2026-09" && config.lote === "revisado" && config.modo === "sustituir";
  const agostoAntes = borrador.antes.salidas.filter(({ mes }) => mes === "2026-08");
  const agostoDespues = borrador.salidas.filter(({ mes }) => mes === "2026-08");
  const agostoIgual = agostoAntes.length === agostoDespues.length
    && agostoAntes.every((salida) => agostoDespues.some((otra) => mismaSalida(salida, otra)));
  if ((caso === 0 || caso === 3) && revision && agostoIgual) {
    return agostoAntes.length === 2 ? trad("September corrected. August keeps its two departures.", "Septiembre corregido. Agosto conserva sus dos salidas.")
      : (ingles ? `September corrected. August departures are the same as before (${agostoAntes.length}).` : `Septiembre corregido. Las salidas de agosto son las mismas que antes (${agostoAntes.length}).`);
  }
  if (confirmado || borrador.validacion === "pendiente") return "";
  const { fueraDeMes, duplicadosEnOrigen, duplicadosEnTabla } = comprobar(borrador);
  if (caso === 1 && config.modo === "anexar" && duplicadosEnTabla.length
      && borrador.lote.every((salida) => borrador.antes.salidas.some((otra) => mismaSalida(salida, otra)))) {
    return trad("The first load saved the departure. On retry, the check detected the existing ID and you were able to discard the second attempt.", "La primera carga guardó la salida. Al repetirla, la comprobación detectó el ID existente y pudiste descartar el segundo intento.");
  }
  if (caso === 2 && duplicadosEnOrigen.length) {
    return trad("The ID was already duplicated in the input file. Replacing the month couldn't fix it.", "El ID ya venía repetido en el archivo de entrada. Sustituir el mes tampoco podía resolverlo.");
  }
  if (caso === 3 && fueraDeMes.length) {
    return trad("You found the row from the wrong month. Now choose “Monthly revision” and commit the corrected batch.", "Detectaste la fila del otro mes. Prueba ahora con «Revisión del mes» y confirma la entrega corregida.");
  }
  if (caso === 4 && borrador.validacion === "valido") {
    return (ingles ? `You discarded the batch after it passed all checks. Snapshot ${borrador.antes.id} is still current.` : `El lote pasó las comprobaciones y lo descartaste. El snapshot ${borrador.antes.id} sigue siendo el último confirmado.`);
  }
  return "";
}

function esSalida(valor: unknown): valor is Salida {
  return esRegistro(valor) && Number.isInteger(valor.id) && typeof valor.mes === "string"
    && typeof valor.vuelo === "string" && Number.isInteger(valor.minutos);
}

function esSnapshot(valor: unknown): valor is Snapshot {
  return esRegistro(valor) && Number.isInteger(valor.id) && typeof valor.etiqueta === "string"
    && Array.isArray(valor.salidas) && valor.salidas.every(esSalida);
}

function esConfiguracion(valor: unknown): valor is Configuracion {
  return esRegistro(valor) && (valor.mes === "2026-09" || valor.mes === "2026-08")
    && tiposLote.some((tipo) => tipo === valor.lote) && (valor.modo === "anexar" || valor.modo === "sustituir")
    && typeof valor.minutos === "string";
}

function esEstadoCaso(valor: unknown): valor is EstadoCaso {
  if (!esRegistro(valor) || !Array.isArray(valor.historial) || !valor.historial.length
      || !valor.historial.every(esSnapshot) || !esConfiguracion(valor.config)
      || !Number.isInteger(valor.version)
      || (valor.fase !== "listo" && valor.fase !== "pendiente" && valor.fase !== "comprobado")) return false;
  const cierre = valor.cierre;
  return cierre === undefined || (esRegistro(cierre) && typeof cierre.mensaje === "string"
    && typeof cierre.conclusion === "string" && typeof cierre.confirmado === "boolean");
}

export function montarPracticaCargas(filasIniciales: readonly (readonly unknown[])[]) {
  const inicial: Snapshot = {
    id: 2,
    etiqueta: trad("Starting data for September and August", "Base de septiembre y agosto"),
    salidas: filasIniciales.map(([id, mes, vuelo, minutos]) => ({
      id: Number(id), mes: String(mes), vuelo: String(vuelo), minutos: Number(minutos),
    })),
  };
  function casoInicial(indice: number): EstadoCaso {
    const { mes, lote, modo } = casos[indice];
    return { historial: [inicial], config: { mes, lote, modo, minutos: String(meses[mes].minutos) }, fase: "listo", version: inicial.id };
  }

  const leido = leerEstadoLocal(claveCargas);
  const previo = esRegistro(leido) ? leido : {};
  const guardados = Array.isArray(previo.casos) ? previo.casos : [];
  const reinicios = Array.isArray(previo.reinicios) ? previo.reinicios : [];
  const estados = casos.map((_, i) => {
    const guardado: unknown = guardados[i];
    return esEstadoCaso(guardado) ? guardado : casoInicial(i);
  });
  const anteriores = casos.map((_, i) => {
    const anterior: unknown = reinicios[i];
    return esEstadoCaso(anterior) ? anterior : undefined;
  });
  let activo = typeof previo.activo === "number" && Number.isInteger(previo.activo)
    && previo.activo >= 0 && previo.activo < casos.length ? previo.activo : 0;

  const formulario = elemento<HTMLFormElement>("carga-form");
  const radios = [...formulario.querySelectorAll<HTMLInputElement>("[name=carga-modo]")];
  const configuracion = elemento<HTMLFieldSetElement>("carga-config");
  const selectorCaso = elemento<HTMLSelectElement>("carga-caso");
  const selectorMes = elemento<HTMLSelectElement>("carga-mes");
  const selectorLote = elemento<HTMLSelectElement>("carga-lote");
  const minutos = elemento<HTMLInputElement>("carga-minutos");
  const preparar = elemento<HTMLButtonElement>("carga-preparar");
  const validar = elemento<HTMLButtonElement>("carga-validar");
  const confirmar = elemento<HTMLButtonElement>("carga-confirmar");
  const revertir = elemento<HTMLButtonElement>("carga-revertir");
  const deshacerReinicio = elemento<HTMLButtonElement>("carga-deshacer-reinicio");
  const selectorVersion = elemento<HTMLSelectElement>("carga-version");
  const estado = elemento("carga-estado");
  const conclusion = elemento("carga-conclusion");
  const diferencias = elemento("carga-diferencias");
  const comprobaciones = elemento("carga-comprobaciones");
  const sqlDetalle = elemento<HTMLDetailsElement>("carga-sql-detalle");
  const sql = elemento("carga-sql");
  selectorCaso.replaceChildren(...casos.map(({ titulo }, indice) => new Option(titulo, String(indice))));
  let borrador: Borrador | undefined;

  function actual() {
    return estados[activo];
  }

  function guardar(aviso?: string) {
    const disponible = guardarEstadoLocal(claveCargas, { activo, casos: estados, reinicios: anteriores });
    const texto = disponible
      ? aviso ?? trad("You can switch cases and return to your draft and its versions.", "Puedes cambiar de caso y volver a su borrador y sus versiones.")
      : trad("The browser could not save the versions. You can continue practicing while the page remains open.", "El navegador no pudo guardar las versiones. Puedes seguir practicando mientras la página siga abierta.");
    const nota = elemento("carga-guardado");
    if (nota.textContent !== texto) nota.textContent = texto;
  }

  function ultimoSnapshot() {
    return actual().historial.at(-1)!;
  }

  function salidasDeEntrada(config: Configuracion): Salida[] {
    const { mes, lote, minutos } = config;
    const { anterior, nuevo, adicional, vuelo } = meses[mes];
    const primera = { id: lote === "nuevo" ? adicional : anterior, mes, vuelo, minutos: Number(minutos) };
    if (lote === "nuevo") return [primera];
    if (lote === "fuera") return [primera, {
      id: 90, mes: mes === "2026-09" ? "2026-08" : "2026-09", vuelo: "DL810", minutos: 3,
    }];
    return [primera, {
      id: lote === "duplicado" ? anterior : nuevo, mes, vuelo: vuelo === "DL752" ? "DL810" : "DL752", minutos: 3,
    }];
  }

  function mostrarEntrada() {
    const config = actual().config;
    const mes = meses[config.mes].nombre;
    const metodo = config.modo === "sustituir" ? (ingles ? `Replace ${mes}` : `Sustituir ${mes}`) : (ingles ? `Append the ${mes} batch to the lake` : `Añadir al lago el lote de ${mes}`);
    const salidas = salidasDeEntrada(config);
    const nombreLote = selectorLote.selectedOptions[0].textContent;
    elemento("carga-config-resumen").textContent = `${metodo}. ${nombreLote} (${salidas.length} ${salidas.length === 1 ? trad("row", "fila") : trad("rows", "filas")}).`;
    elemento("carga-entrada").replaceChildren(minutos.validity.valid
      ? tablaSalidas(salidas, trad("Rows from the input batch", "Filas del lote de entrada"))
      : nodo("p", trad("Enter an integer between 1 and 999 to view the batch.", "Escribe un número entero entre 1 y 999 para ver el lote."), "nota"));
    elemento("carga-modo-ayuda").textContent = config.modo === "sustituir"
      ? (ingles ? `Choose this option to replace all the data for ${mes}. Other months stay unchanged.` : `Elige esta opción si la entrega corrige todo ${mes}. Las filas del lote reemplazan solo ese mes.`)
      : trad("Choose this option to add new departures. If you load the same batch again, the checks will flag duplicate IDs.", "Elige esta opción si el lote trae salidas nuevas. Si repites una entrega, la validación detecta los IDs que ya existen.");
  }

  function cambiosDeFormulario() {
    actual().config = {
      mes: selectorMes.value as Configuracion["mes"], lote: selectorLote.value as Configuracion["lote"],
      modo: radios.some((radio) => radio.checked && radio.value === "sustituir") ? "sustituir" : "anexar",
      minutos: minutos.value,
    };
    mostrarEntrada();
    guardar();
  }

  function mostrarPaso(paso: "abrir" | "validar" | "cerrar") {
    for (const clave of ["abrir", "validar", "cerrar"]) {
      const elementoPaso = elemento(`carga-paso-${clave}`);
      if (clave === paso) elementoPaso.setAttribute("aria-current", "step");
      else elementoPaso.removeAttribute("aria-current");
    }
  }

  function mostrarEstado(mensaje: string, tipo: "neutro" | "correcto" | "error" = "neutro") {
    estado.textContent = mensaje;
    estado.dataset.estado = tipo;
  }

  function mostrarConclusion(texto = "") {
    conclusion.textContent = texto;
    conclusion.hidden = !texto;
    estado.classList.toggle("lab-estado-contextual", Boolean(texto));
  }

  function actualizarControles() {
    configuracion.disabled = preparar.disabled = Boolean(borrador);
    deshacerReinicio.hidden = !anteriores[activo] || Boolean(borrador);
    elemento("carga-acciones").hidden = !borrador;
    elemento("carga-propuesta").hidden = !borrador;
    validar.disabled = borrador?.validacion !== "pendiente";
    validar.hidden = validar.disabled;
    confirmar.disabled = borrador?.validacion !== "valido";
    const mostrarReversion = borrador?.validacion === "rechazado";
    revertir.classList.toggle("primary", mostrarReversion);
    revertir.classList.toggle("secondary", !mostrarReversion);
    const ultimo = ultimoSnapshot();
    elemento("carga-contexto").textContent = borrador
      ? (ingles ? `Draft based on snapshot ${borrador.antes.id}, which still contains ${borrador.antes.salidas.length} departures.` : `Borrador sobre el snapshot ${borrador.antes.id}, que conserva ${borrador.antes.salidas.length} salidas confirmadas.`)
      : (ingles ? `Snapshot ${ultimo.id} · ${ultimo.salidas.length} departures.` : `Snapshot ${ultimo.id} · ${ultimo.salidas.length} salidas confirmadas.`);
  }

  function leerVersion() {
    const { historial } = actual();
    const version = historial.find(({ id }) => id === Number(selectorVersion.value)) ?? ultimoSnapshot();
    elemento("carga-tabla-version").replaceChildren(tablaSalidas(version.salidas, (ingles ? `Departures from snapshot ${version.id}` : `Salidas del snapshot ${version.id}`)));
    const ultima = ultimoSnapshot();
    const anterior = version === ultima ? historial.at(-2) : version;
    diferencias.hidden = !anterior;
    if (!anterior) return;
    elemento("carga-diferencias-titulo").textContent = (ingles ? `Compare snapshot ${anterior.id} with ${ultima.id}` : `Comparar el snapshot ${anterior.id} con el ${ultima.id}`);
    const filas = comparar(anterior, ultima);
    const comparacion = filas.length ? tablaLaboratorio({
      columnas: ["ID", trad("Flight", "Vuelo"), `Snapshot ${anterior.id}`, `Snapshot ${ultima.id}`, trad("Change", "Cambio")],
      filas,
    }, trad("Minute differences between snapshots", "Diferencias en minutos entre snapshots")) : nodo("p", trad("The two versions contain the same departures and durations.", "Las dos versiones contienen las mismas salidas y duraciones."));
    elemento("carga-tabla-diferencias").replaceChildren(comparacion);
  }

  function actualizarHistorial() {
    const { historial, version } = actual();
    const ultima = ultimoSnapshot();
    selectorVersion.replaceChildren(...historial.map(({ id, etiqueta }) => new Option(`${id} · ${etiqueta}`, String(id))));
    selectorVersion.value = String(historial.some(({ id }) => id === version) ? version : ultima.id);
    elemento("carga-confirmada").textContent = (ingles ? `The latest snapshot is ${ultima.id}. It contains ${ultima.salidas.length} departures.` : `El último snapshot es el ${ultima.id}. Contiene ${ultima.salidas.length} salidas.`);
    leerVersion();
  }

  function cerrar(confirmado: boolean) {
    if (!borrador || (confirmado && borrador.validacion !== "valido")) return;
    const actualCaso = actual();
    const cierre: Cierre = {
      confirmado, conclusion: conclusionDeCaso(activo, actualCaso.config, borrador, confirmado),
      mensaje: (ingles ? `Draft discarded. Snapshot ${borrador.antes.id} is still current.` : `Borrador descartado. El snapshot ${borrador.antes.id} sigue siendo el último confirmado.`),
    };
    resaltarSql(sql, sql.textContent + (confirmado ? "\n\nCOMMIT;" : "\n\nROLLBACK;"));
    if (confirmado) {
      const version = { id: borrador.antes.id + 1, etiqueta: borrador.etiqueta, salidas: borrador.salidas };
      actualCaso.historial.push(version);
      actualCaso.version = version.id;
      actualizarHistorial();
      cierre.mensaje = cierre.conclusion
        ? (ingles ? `Select snapshot ${borrador.antes.id} under “Committed versions” to see the earlier data.` : `Elige el snapshot ${borrador.antes.id} en «Versiones confirmadas» para consultar los datos anteriores.`)
        : (ingles ? `Changes saved in snapshot ${version.id}. You can choose ${borrador.antes.id} to view prior data.` : `Cambios guardados en el snapshot ${version.id}. Puedes elegir el ${borrador.antes.id} para consultar los datos anteriores.`);
    }
    actualCaso.cierre = cierre;
    actualCaso.fase = "listo";
    borrador = undefined;
    mostrarConclusion(cierre.conclusion);
    mostrarEstado(cierre.mensaje, confirmado ? "correcto" : "neutro");
    mostrarPaso("cerrar");
    actualizarControles();
    guardar();
    if (cierre.conclusion) conclusion.focus();
    else if (confirmado) selectorVersion.focus();
    else preparar.focus();
  }

  function prepararBorrador() {
    const antes = ultimoSnapshot();
    const config = actual().config;
    const { mes, modo } = config;
    const lote = salidasDeEntrada(config);
    const sustituir = modo === "sustituir";
    const conservadas = sustituir ? antes.salidas.filter((salida) => salida.mes !== mes) : antes.salidas;
    const reemplazo = sustituir ? `DELETE FROM lago.salidas WHERE mes = '${mes}';\n\n` : "";
    const valores = lote.map(({ id, mes, vuelo, minutos }) => `  (${id}, '${mes}', '${vuelo}', ${minutos})`);
    borrador = {
      antes, salidas: [...conservadas, ...lote].sort((a, b) => a.id - b.id),
      retiradas: antes.salidas.length - conservadas.length, lote, mes,
      etiqueta: sustituir ? (ingles ? `${meses[mes].nombre} revision` : `Revisión de ${meses[mes].nombre}`) : (ingles ? `Departures added to ${meses[mes].nombre}` : `Salidas añadidas a ${meses[mes].nombre}`),
      sql: `CREATE OR REPLACE TEMP TABLE lote_entrada AS
SELECT * FROM (VALUES
${valores.join(",\n")}
) AS filas(id, mes, vuelo, minutos);

BEGIN;

${reemplazo}INSERT INTO lago.salidas
SELECT id, mes, vuelo, minutos FROM lote_entrada;`,
      validacion: "pendiente",
    };
    comprobaciones.hidden = true;
    mostrarConclusion();
    elemento("carga-resumen").textContent =
      (ingles ? `The draft removes ${borrador.retiradas} and adds ${lote.length} ${lote.length === 1 ? "row" : "rows"}.` : `El borrador retira ${borrador.retiradas} y añade ${lote.length} ${lote.length === 1 ? "fila" : "filas"}.`);
    elemento("carga-tabla-borrador").replaceChildren(tablaSalidas(borrador.salidas, trad("Proposed departures within the transaction", "Salidas propuestas dentro de la transacción")));
    resaltarSql(sql, borrador.sql);
    sqlDetalle.hidden = false;
    mostrarEstado(trad("Verify the batch month and that each departure has a unique ID.", "Comprueba el mes del lote y que cada salida tenga un ID único."));
    mostrarPaso("validar");
    actualizarControles();
  }

  function validarBorrador() {
    if (!borrador || borrador.validacion !== "pendiente") return;
    const { fueraDeMes, duplicadosEnOrigen, duplicadosEnTabla } = comprobar(borrador);
    const conflictos = [...new Set([...fueraDeMes, ...duplicadosEnTabla])];
    borrador.validacion = conflictos.length ? "rechazado" : "valido";
    const sqlValidarMes = `SELECT id, mes FROM lote_entrada
WHERE mes IS DISTINCT FROM '${borrador.mes}';`;
    resaltarSql(sql, [borrador.sql, sqlValidarMes, sqlDuplicados("lote_entrada"), sqlDuplicados("lago.salidas")].join("\n\n"));
    const controles = [
      { titulo: trad("Month of the batch rows", "Mes de las filas del lote"), problemas: fueraDeMes },
      { titulo: trad("Unique IDs in the batch", "IDs únicos en el lote"), problemas: duplicadosEnOrigen },
      { titulo: trad("Unique IDs in the resulting table", "IDs únicos en la tabla resultante"), problemas: duplicadosEnTabla },
    ];
    comprobaciones.replaceChildren(...controles.map(({ titulo, problemas }) => {
      const item = nodo("li");
      item.dataset.resultado = problemas.length ? "error" : "correcto";
      item.append(nodo("span", titulo), nodo("strong", problemas.length ? (ingles ? `Review ID ${problemas.join(", ")}` : `Revisar ID ${problemas.join(", ")}`) : trad("Correct", "Correcto")));
      return item;
    }));
    comprobaciones.hidden = false;
    if (borrador.validacion === "rechazado") {
      elemento("carga-tabla-borrador").replaceChildren(
        tablaSalidas(borrador.salidas, trad("Proposed departures with conflicting rows", "Salidas propuestas con las filas en conflicto"), conflictos),
      );
      let explicacion = trad("An ID in this batch already exists in the table. Discard the draft. If the batch corrects the entire month, choose “Replace that month”.", "El lote repite un ID presente en la tabla. Descarta el borrador. Si la entrega corrige el mes completo, usa «Sustituir ese mes».");
      if (fueraDeMes.length) {
        explicacion = trad("The batch contains a row from another month. Discard the draft and load a batch for the selected month only.", "El lote incluye una fila de otro mes. Descarta el borrador y carga una entrega que solo contenga el mes seleccionado.");
      } else if (duplicadosEnOrigen.length) {
        explicacion = trad("The ID repeats in the input data. Discard the draft and correct the batch before reloading it.", "El ID se repite en los datos de entrada. Descarta el borrador y corrige el lote antes de cargarlo otra vez.");
      }
      mostrarEstado(explicacion, "error");
    } else {
      mostrarEstado(trad("All rows match the selected month and all IDs are unique. Commit the changes to save a snapshot or discard the draft.", "El lote corresponde al mes elegido y los IDs son únicos. Confirma los cambios para guardar un snapshot o descarta el borrador."), "correcto");
    }
    mostrarPaso("cerrar");
    actualizarControles();
  }

  function abrirCaso() {
    borrador = undefined;
    const caso = actual();
    selectorCaso.value = String(activo);
    selectorMes.value = caso.config.mes;
    selectorLote.value = caso.config.lote;
    minutos.value = caso.config.minutos;
    for (const radio of radios) radio.checked = radio.value === caso.config.modo;
    elemento("carga-caso-meta").textContent = casos[activo].objetivo;
    comprobaciones.hidden = true;
    sqlDetalle.hidden = true;
    sqlDetalle.open = false;
    mostrarPaso(caso.cierre ? "cerrar" : "abrir");
    mostrarConclusion(caso.cierre?.conclusion);
    mostrarEstado(caso.cierre?.mensaje ?? trad("Prepare the load to compare the draft with the latest committed version.", "Prepara la carga para ver el borrador junto a la última versión confirmada."),
      caso.cierre?.confirmado ? "correcto" : "neutro");
    actualizarControles();
    actualizarHistorial();
    mostrarEntrada();
    if (caso.fase !== "listo" && minutos.validity.valid) {
      prepararBorrador();
      if (caso.fase === "comprobado") validarBorrador();
    }
  }

  selectorMes.addEventListener("change", () => {
    minutos.value = String(meses[selectorMes.value as Configuracion["mes"]].minutos);
    cambiosDeFormulario();
  });
  for (const radio of radios) radio.addEventListener("change", cambiosDeFormulario);
  selectorLote.addEventListener("change", cambiosDeFormulario);
  minutos.addEventListener("input", cambiosDeFormulario);
  selectorVersion.addEventListener("change", () => {
    actual().version = Number(selectorVersion.value);
    leerVersion();
    guardar();
  });
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    if (borrador || !minutos.validity.valid) return;
    actual().fase = "pendiente";
    actual().cierre = undefined;
    prepararBorrador();
    guardar();
    validar.focus();
  });
  validar.addEventListener("click", () => {
    validarBorrador();
    actual().fase = "comprobado";
    guardar();
    (borrador?.validacion === "valido" ? confirmar : revertir).focus();
  });
  confirmar.addEventListener("click", () => cerrar(true));
  revertir.addEventListener("click", () => cerrar(false));
  selectorCaso.addEventListener("change", () => {
    const elegido = Number(selectorCaso.value);
    if (!casos[elegido] || elegido === activo) return;
    const borradorAnterior = Boolean(borrador);
    activo = elegido;
    abrirCaso();
    const aviso = borrador
      ? trad("You can continue with this case's draft.", "Puedes continuar con el borrador de este caso.")
      : trad("Scenario ready. Select “Prepare the load” to start.", "Caso abierto. Pulsa «Preparar la carga» cuando quieras empezar.");
    guardar(borradorAnterior ? aviso + trad(" You can return to the draft of the previous case.", " Puedes volver al borrador del caso anterior.") : aviso);
  });
  elemento("carga-reiniciar").addEventListener("click", () => {
    anteriores[activo] = actual();
    estados[activo] = casoInicial(activo);
    abrirCaso();
    mostrarEstado(trad("Case reset to the original five departures. You can undo the reset.", "Caso restablecido a las cinco salidas originales. Puedes deshacer el reinicio."));
    guardar();
    deshacerReinicio.focus();
  });
  deshacerReinicio.addEventListener("click", () => {
    const anterior = anteriores[activo];
    if (!anterior) return;
    estados[activo] = anterior;
    anteriores[activo] = undefined;
    abrirCaso();
    guardar();
    const foco = !borrador ? preparar : borrador.validacion === "pendiente" ? validar
      : borrador.validacion === "valido" ? confirmar : revertir;
    foco.focus();
  });
  abrirCaso();
  guardar();
}
