import { trad } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";
import "./puertas.css";

type Puertas = Record<number, string | null>;
const nombre = (valor: string | null) => valor ?? trad("No gate", "Sin puerta");

function barra(titulo: string, datos: Puertas) {
  const fila = nodo("div", undefined, "puertas-barra");
  const valores = Object.values(datos);
  const n = valores.filter(Boolean).length;
  fila.append(nodo("strong", titulo));
  for (const valor of valores) fila.append(nodo("span", nombre(valor), valor ? "asignada" : "vacia"));
  fila.append(nodo("b", n + "/2 · " + n * 50 + " %"));
  return fila;
}

function rotular(cuerpo: HTMLTableSectionElement) {
  const titulos = cuerpo.closest("table")!.tHead!.rows[0].cells;
  for (const fila of cuerpo.rows) {
    for (const celda of fila.cells) celda.dataset.columna = titulos[celda.cellIndex].textContent;
  }
}

function tabla(destino: string, columnas: string[]) {
  const t = nodo("table");
  const cabecera = t.createTHead().insertRow();
  for (const titulo of columnas) {
    const th = nodo("th", titulo);
    th.scope = "col";
    cabecera.append(th);
  }
  elemento(destino).replaceChildren(t);
  return t.createTBody();
}

export function montarPuertas(filas: (string | number | null)[][]) {
  const base: Puertas = {};
  for (const [id, mes, , , puerta] of filas) {
    if (mes === "2026-09") base[Number(id)] = puerta === null ? null : String(puerta);
  }
  const referencia = { 1: "A12", 6: "B04" };
  const informe = { ...base };
  const ids = Object.keys(base).map(Number);
  const prediccion = elemento<HTMLSelectElement>("prever-f7");
  const pendientes = elemento<HTMLInputElement>("pendientes-f7");

  let completa = false;
  function previa(copia: Puertas, mensaje: string) {
    completa = copia === referencia;
    elemento("barras-f7").replaceChildren(barra("Base", base), barra(trad("Draft", "Borrador"), copia), barra(trad("Report", "Informe"), informe));
    const cuerpo = tabla("tabla-f7", ["Id", "Base", trad("Draft", "Borrador"), trad("Report", "Informe")]);
    for (const id of ids) {
      const fila = cuerpo.insertRow();
      fila.append(nodo("th", String(id)));
      for (const fuente of [base, copia, informe]) {
        const celda = fila.insertCell();
        celda.textContent = nombre(fuente[id]);
        celda.className = fuente[id] ? "asignada" : "vacia";
      }
    }
    rotular(cuerpo);
    elemento("respuesta-f7").textContent = mensaje;
  }

  pendientes.onchange = () => elemento("f7").classList.toggle("resaltar", pendientes.checked);
  elemento("aplicar-f7").onclick = () => {
    if (!prediccion.value) {
      elemento("respuesta-f7").textContent = trad("Predict how many gates the previous report will show.", "Primero predice cuántas puertas tendrá el informe anterior.");
      prediccion.focus();
      return;
    }
    previa(referencia, (prediccion.value === "0" ? trad("Correct. ", "Correcto. ") : trad("Check the report row. ", "Revisa la fila del informe. ")) +
      trad("The draft shows 2 out of 2 assignments. The report still shows 0. What evidence supports B04?", "Solo el borrador tiene 2 de 2. El informe conserva 0. ¿Qué prueba que B04 sea correcta?"));
  };
  elemento("descartar-f7").onclick = () => {
    prediccion.value = "";
    pendientes.checked = false;
    elemento("f7").classList.remove("resaltar");
    previa(base, trad("Proposal discarded. Both departures remain pending in the base and in the report.", "Propuesta descartada. Las dos salidas siguen pendientes en la base y en el informe."));
  };
  previa(base, trad("Make a prediction and complete the draft to compare all three versions.", "Predice el resultado y completa la copia para comparar las tres lecturas."));

  const claveF7 = "flight-anatomy-puertas-f7-v1";
  elemento("f7").addEventListener("change", guardarPrevia);
  elemento("aplicar-f7").addEventListener("click", guardarPrevia);
  elemento("descartar-f7").addEventListener("click", guardarPrevia);
  function guardarPrevia() {
    guardarEstadoLocal(claveF7, {
      prevision: prediccion.value, pendientes: pendientes.checked,
      completa,
    });
  }
  const anterior = leerEstadoLocal(claveF7);
  if (esRegistro(anterior)) {
    if (typeof anterior.prevision === "string") prediccion.value = anterior.prevision;
    pendientes.checked = anterior.pendientes === true;
    elemento("f7").classList.toggle("resaltar", pendientes.checked);
    if (anterior.completa === true) previa(referencia, trad("Draft restored. Both gate assignments are still blank in the report.", "Borrador recuperado. El informe conserva las dos puertas pendientes."));
  }

  const escenario = elemento<HTMLSelectElement>("caso-m7");
  const vista = elemento<HTMLSelectElement>("lectura-m7");
  const motivo = elemento<HTMLTextAreaElement>("motivo-m7");
  const publicar = elemento<HTMLButtonElement>("publicar-m7");
  const exportar = elemento<HTMLButtonElement>("exportar-m7");
  const aviso = elemento<HTMLButtonElement>("aviso-m7");
  const cancelar = elemento<HTMLButtonElement>("cancelar-m7");
  const prevision = elemento<HTMLSelectElement>("prediccion-m7");
  const variante = elemento<HTMLSelectElement>("variante-m7");
  const conclusion = elemento<HTMLTextAreaElement>("conclusion-m7");
  const resultadoFinal = elemento("resultado-m7");
  let version = 7;
  let obsoleta = 0;
  const revisar = elemento<HTMLButtonElement>("revisar-m7");
  const respuesta = elemento("respuesta-m7");
  const controles = new Map<number, HTMLSelectElement>();
  let propuesta: Puertas;
  let actual: Puertas;
  let publicada: Puertas | undefined;
  let nueva: Puertas | undefined;
  let seleccionado = 6;
  let revision: { proponente: string; revisor: string; base: number; motivo: string; resultado: Puertas } | undefined;

  const claveM7 = "flight-anatomy-puertas-m7-v1";
  function guardarBorrador() {
    guardarEstadoLocal(claveM7, {
      version, obsoleta, prediccion: prevision.value, variante: variante.value, conclusion: conclusion.value,
      escenario: escenario.value, aviso: actual[6], motivo: motivo.value,
      decisiones: Object.fromEntries([...controles].map(([id, control]) => [id, control.value])),
    });
  }

  function versiones() {
    const acierto = prevision.value === "no";
    const contraste = !prevision.value ? "" : acierto ? trad("Prediction confirmed. ", "Predicción correcta. ") :
      trad("Check the two version numbers. ", "Compara los dos números de versión. ");
    elemento("version-m7").textContent =
      (obsoleta ? contraste + trad("Stale review · v", "Revisión obsoleta · v") + obsoleta + " → v" + (obsoleta + 1) + ". " : "") +
      trad("Operations · v", "Operaciones · v") + version + " · ID 6 → " + actual[6] +
      (publicada ? trad(" · Published v", " · Publicada v") + (version + 1) : "");
  }

  for (const campo of [prevision, variante, conclusion]) campo.oninput = () => {
    guardarBorrador();
    if (campo !== prevision || !prevision.value) resultadoFinal.textContent = "";
    versiones();
  };
  elemento("cierre-m7").onsubmit = evento => {
    evento.preventDefault();
    resultadoFinal.textContent = !obsoleta || !prevision.value ?
      trad("Predict, review, then simulate another alert before publishing.", "Predice, revisa y simula otro aviso antes de publicar.") :
      variante.value === "leer" && conclusion.value.trim() ?
        trad("Correct. A new review must use the current version. Check your written justification.", "Correcto. La nueva revisión debe partir de la versión vigente. Revisa tu justificación escrita.") :
        trad("Check which version the reviewer saw.", "Comprueba qué versión vio quien revisaba.");
  };

  function conflicto(id: number) {
    return propuesta[id] !== base[id] && actual[id] !== base[id] && propuesta[id] !== actual[id];
  }

  function lectura() {
    versiones();
    const datos = [publicada ?? actual, informe, nueva][vista.selectedIndex] ?? actual;
    elemento("salida-m7").replaceChildren(
      barra(trad("Proposal", "Propuesta"), propuesta),
      ...(revision && !publicada ? [barra(trad("Revised proposal", "Propuesta revisada"), revision.resultado)] : []),
      barra(vista.selectedOptions[0].text, datos),
      nodo("p", [trad("The query follows the last published state.", "La consulta sigue el último estado publicado."), trad("The initial export retains the two blanks.", "La exportación inicial conserva los dos huecos."),
        trad("The new copy captures the approved result. The previous report remains available.", "La copia nueva recoge el resultado aprobado. El informe anterior sigue disponible.")][vista.selectedIndex]),
    );
  }

  function detalle(id: number) {
    seleccionado = id;
    const origen = propuesta[id] === "C09" ? trad("updated reference", "referencia actualizada") : trad("initial reference", "referencia inicial");
    const vigente = actual[id] ? actual[id] + trad(" from a verified alert", " por aviso verificado") : trad("no change from base", "sin cambio desde la base");
    const detalle = elemento("detalle-m7");
    detalle.classList.toggle("aviso", conflicto(id));
    detalle.classList.toggle("aviso-riesgo", conflicto(id));
    detalle.textContent = (conflicto(id) ? trad("Gate conflict · ", "Conflicto de puertas · ") : "") + "ID " + id + trad(" · Planning proposes ", " · Planificación propone ") + propuesta[id] +
      " (" + origen + trad("). Operations · ", "). Operaciones · ") + vigente + ". " +
      (conflicto(id) ? trad("The gates differ although both count as assigned.", "Las puertas difieren aunque ambas cuentan como asignadas.") :
        actual[id] === propuesta[id] ? trad("Both sources agree.", "Ambas fuentes coinciden.") : trad("Only the proposal changed.", "Solo cambió la propuesta."));
    for (const [clave, control] of controles) {
      control.closest("tr")!.querySelector("button")!.setAttribute("aria-pressed", String(clave === id));
    }
  }

  function invalidar(mensaje: string) {
    revision = undefined;
    publicar.disabled = true;
    respuesta.textContent = mensaje;
    lectura();
  }

  function comparar(decisiones: Record<string, unknown> = {}) {
    elemento("lineas-m7").replaceChildren(
      nodo("strong", "Base v6 · 0/2"),
      barra(trad("↗ Planning", "↗ Planificación"), propuesta), barra(trad("↘ Operations", "↘ Operaciones"), actual),
    );
    const cuerpo = tabla("tabla-m7", ["Id", "Base", trad("Proposal", "Propuesta"), trad("Current", "Actual"), trad("Conflict", "Conflicto"), trad("Decision", "Decisión"), trad("Result", "Resultado")]);
    controles.clear();
    for (const id of ids) {
      const fila = cuerpo.insertRow();
      const boton = nodo("button", String(id), "secondary");
      boton.setAttribute("aria-label", trad("View sources for ID ", "Ver procedencia del id ") + id);
      boton.onclick = () => detalle(id);
      const clave = nodo("th");
      clave.append(boton);
      fila.append(clave);
      for (const datos of [base, propuesta, actual]) {
        const celda = fila.insertCell();
        celda.textContent = nombre(datos[id]);
        if (datos[id] !== base[id]) celda.className = conflicto(id) ? "discrepancia" : "asignada";
      }
      fila.insertCell().textContent = conflicto(id) ? trad("Yes", "Sí") : "No";
      const control = nodo("select");
      control.setAttribute("aria-label", trad("Decision for ID ", "Decisión para el id ") + id);
      control.add(new Option(trad("Pending", "Pendiente"), ""));
      control.add(new Option(trad("Proposal · ", "Propuesta · ") + propuesta[id], "propuesta"));
      control.add(new Option(trad("Current · ", "Actual · ") + nombre(actual[id]), "actual"));
      control.disabled = conflicto(id) && escenario.value === "libre";
      controles.set(id, control);
      fila.insertCell().append(control);
      const resultado = fila.insertCell();
      resultado.textContent = trad("Pending", "Pendiente");
      const decision = decisiones[id];
      if (!control.disabled && (decision === "actual" || decision === "propuesta")) {
        control.value = decision;
        resultado.textContent = nombre(decision === "actual" ? actual[id] : propuesta[id]);
      }
      control.onchange = () => {
        guardarBorrador();
        invalidar(trad("Recheck decisions before publishing.", "Vuelve a revisar las decisiones antes de publicar."));
        detalle(id);
        resultado.textContent = control.value ? nombre(control.value === "actual" ? actual[id] : propuesta[id]) : trad("Pending", "Pendiente");
      };
    }
    rotular(cuerpo);
    detalle(seleccionado);
    lectura();
  }

  function iniciar(borrador?: Record<string, unknown>) {
    version = typeof borrador?.version === "number" && Number.isSafeInteger(borrador.version) && borrador.version >= 7 ? borrador.version : borrador?.aviso === "D02" ? 8 : 7;
    obsoleta = typeof borrador?.obsoleta === "number" && borrador.obsoleta >= 7 && borrador.obsoleta < version ? borrador.obsoleta : 0;
    prevision.value = typeof borrador?.prediccion === "string" ? borrador.prediccion : "";
    variante.value = typeof borrador?.variante === "string" ? borrador.variante : "";
    conclusion.value = typeof borrador?.conclusion === "string" ? borrador.conclusion.slice(0, 300) : "";
    resultadoFinal.textContent = "";
    cancelar.disabled = false;
    revisar.textContent = trad("Review decisions", "Revisar decisiones");
    propuesta = { ...referencia, 6: escenario.value === "igual" ? "C09" : "B04" };
    actual = { ...base, 6: borrador?.aviso === "D02" ? "D02" : "C09" };
    motivo.value = typeof borrador?.motivo === "string" ? borrador.motivo.slice(0, 300) : "";
    publicada = nueva = undefined;
    vista.selectedIndex = 0;
    vista.options[2].hidden = true;
    exportar.disabled = true;
    aviso.disabled = revisar.disabled = motivo.disabled = false;
    seleccionado = 6;

    invalidar(trad("Choose a source for each departure and explain your decision. Select an ID to compare sources.", "Elige una fuente por salida y justifica tu decisión. Selecciona un id para comparar las fuentes."));
    comparar(esRegistro(borrador?.decisiones) ? borrador.decisiones : {});
    if (borrador && (motivo.value || [...controles.values()].some(c => c.value))) {
      respuesta.textContent = trad("Draft recovered. Recheck sources before publishing.", "Borrador recuperado. Revisa las fuentes de nuevo antes de publicar.");
    }
    if (escenario.value === "libre") respuesta.textContent = trad("Without a policy, the conflict for ID 6 remains unresolved. Switch scenarios to resolve it.", "Sin política, el conflicto del id 6 queda pendiente. Cambia de escenario para resolverlo.");
  }

  escenario.onchange = () => { iniciar(); guardarBorrador(); };
  elemento("reiniciar-m7").onclick = () => {
    escenario.selectedIndex = 0;
    iniciar();
    guardarBorrador();
  };
  elemento("orden-m7").onclick = () => {
    const cuerpo = elemento("tabla-m7").querySelector("tbody")!;
    cuerpo.prepend(cuerpo.lastElementChild!);
  };
  cancelar.onclick = () => {
    motivo.value = "";
    invalidar(trad("Proposal cancelled. Operations keeps ", "Propuesta cancelada. Operaciones conserva ") + actual[6] + ".");
    comparar();
    guardarBorrador();
  };
  aviso.onclick = () => {
    obsoleta = revision?.base ?? obsoleta;
    version++;
    variante.value = conclusion.value = resultadoFinal.textContent = "";
    actual[6] = actual[6] === "C09" ? "D02" : "C09";
    motivo.value = "";
    seleccionado = 6;
    revisar.textContent = trad("Retry review", "Reintentar revisión");
    invalidar(trad("Operations has changed the gate to ", "Operaciones ha cambiado la puerta a ") + actual[6] +
      (revision ? trad(". The previous review is out of date. Compare again.", ". La revisión anterior ya no vale. Compara de nuevo.")
        : trad(". Compare sources before reviewing.", ". Compara las fuentes antes de revisar.")));
    comparar();
    guardarBorrador();
  };
  motivo.oninput = () => {
    guardarBorrador();
    if (revision) invalidar(trad("Review decisions with the updated reason.", "Revisa las decisiones con el motivo actualizado."));
  };
  elemento("revision-m7").onsubmit = evento => {
    evento.preventDefault();
    const resultado: Puertas = {};
    for (const [id, control] of controles) {
      if (conflicto(id) && escenario.value === "libre") {
        return invalidar(trad("Without a policy, the conflict for ID ", "Sin política, el conflicto del id ") + id + trad(" remains unresolved. Select a policy to continue.", " queda pendiente. Selecciona una política para continuar."));
      }
      if (!control.value) return invalidar(trad("Choose a gate for ID ", "Falta decidir la puerta del id ") + id + ".");
      resultado[id] = control.value === "actual" ? actual[id] : propuesta[id];
      if (resultado[id] !== (actual[id] === base[id] ? propuesta[id] : actual[id])) {
        return invalidar(conflicto(id) ? trad("The verified alert from Operations takes precedence over the old reference.", "El aviso verificado de Operaciones prevalece sobre la referencia antigua.") :
          trad("For ID ", "En el id ") + id + trad(" only Planning provides a gate. Keep that assignment.", " solo Planificación aporta una puerta. Conserva su cambio."));
      }
    }
    if (!motivo.value.trim()) return invalidar(trad("Explain which source supports your choice.", "Explica qué fuente respalda tu elección."));
    revision = { proponente: trad("Planning", "Planificación"), revisor: trad("You", "Tú"), base: version, motivo: motivo.value.trim(), resultado };
    revisar.textContent = trad("Review decisions", "Revisar decisiones");
    publicar.disabled = false;
    respuesta.textContent = conflicto(6)
      ? trad("Both proposals reach 100% coverage. The first lists ", "Las dos propuestas cubren el 100 %. La inicial contiene ") + propuesta[6] + trad(", but the alert confirms ", ", pero el aviso confirma ") + resultado[6] + "."
      : trad("Both proposals match. You can publish the revised result.", "Las dos propuestas coinciden. Puedes publicar el resultado revisado.");
    lectura();
  };
  publicar.onclick = () => {
    if (!revision || revision.base !== version) return;
    cancelar.disabled = true;
    publicada = revision.resultado;
    for (const control of controles.values()) control.disabled = true;
    aviso.disabled = revisar.disabled = publicar.disabled = motivo.disabled = true;
    exportar.disabled = false;
    vista.selectedIndex = 0;
    respuesta.textContent = trad("Published in the simulation. Base v", "Publicado en la simulación. Base v") + revision.base + trad(" · Proposer · ", " · Proponente · ") +
      revision.proponente + trad(" · Reviewer · ", " · Revisor · ") + revision.revisor + trad(" · Reason · ", " · Motivo · ") + revision.motivo;
    lectura();
  };
  vista.onchange = lectura;
  exportar.onclick = () => {
    nueva = { ...publicada };
    vista.options[2].hidden = false;
    vista.selectedIndex = 2;
    lectura();
  };
  const guardado = leerEstadoLocal(claveM7);
  if (esRegistro(guardado) && typeof guardado.escenario === "string" &&
      ["conflicto", "igual", "libre"].includes(guardado.escenario)) {
    escenario.value = guardado.escenario;
    iniciar(guardado);
  } else iniciar();
}
