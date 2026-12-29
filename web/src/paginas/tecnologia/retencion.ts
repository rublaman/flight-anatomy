import { elemento } from "../../ui/formato";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";
import "./retencion.css";

const clave = "vuelo.retencion.v1";
const hoy = 19;
const espera = 48;
const versiones = [
  { id: "S1", dia: 1 }, { id: "S2", dia: 10 }, { id: "S3", dia: 18 },
];
const archivos: { id: string; mib: number; refs: string[]; detalle: string; horas?: number }[] = [
  { id: "A", mib: 8, refs: ["S1"], detalle: "Solo S1 lo utiliza. Al retirar esa versión empezaría el plazo de 48 horas." },
  { id: "B", mib: 12, refs: ["S2", "S3"], detalle: "S2 y S3 comparten la misma copia. Aunque expirase S2, S3 seguiría necesitando B." },
  { id: "C", mib: 4, refs: ["S2"], detalle: "Solo S2 contiene C. Conservar B y leer la versión actual dejaría fuera parte del informe." },
  { id: "D", mib: 6, refs: ["S3"], detalle: "Pertenece a la versión actual. S3 necesita tanto B como D." },
  { id: "E", mib: 3, refs: [], horas: 72, detalle: "Entró en cola el 16 a las 12:00 UTC. Supera el plazo, pero hay que comprobar si quedan lectores." },
  { id: "F", mib: 2, refs: [], horas: 6, detalle: "Entró en cola el 19 a las 06:00 UTC. Faltan 42 horas para poder revisarlo." },
  { id: "G", mib: 1, refs: [], detalle: "Apareció el 19 a las 11:00 UTC fuera del inventario y de la cola. Podría ser un archivo huérfano o una escritura en curso. Investígalo por separado." },
];
const total = archivos.reduce((suma, a) => suma + a.mib, 0);
const candidatos = archivos.filter(a => a.horas !== undefined && a.horas >= espera);
const recuperable = candidatos.reduce((suma, a) => suma + a.mib, 0);
const posicion = (dia: number) => 100 * (dia - 1) / (hoy - 1) + "%";

// En el diagrama cada enlace se calcula desde las mismas referencias que usa el ejercicio.
function dependencias() {
  const enlazados = archivos.filter(a => a.refs.length);
  const cola = archivos.filter(a => !a.refs.length);
  const boton = (a: typeof archivos[number]) => `<button type="button" class="secondary" data-archivo="${a.id}"
      aria-label="Archivo ${a.id}, ${a.mib} MiB, ${a.refs.join(" y ") || (a.horas ? "en cola" : "sin inventariar")}">
      <strong>${a.id} · ${a.mib} MiB</strong>
      <span>${a.refs.join(" + ") || (a.horas ? "Cola · " + a.horas + " h" : "Investigar")}</span>
    </button>`;
  const lineas = enlazados.flatMap((archivo, i) => archivo.refs.map(ref => {
    const desde = (versiones.findIndex(v => v.id === ref) + .5) * 100 / versiones.length;
    const hasta = (i + .5) * 100 / enlazados.length;
    return `<path data-version="${ref}" data-destino="${archivo.id}"
      d="M0 ${desde} C46 ${desde} 54 ${hasta} 100 ${hasta}"/>`;
  }));
  return `<figure class="m6-red">
    <figcaption>Del snapshot al Parquet</figcaption>
    <div class="m6-conexiones">
      <div>${versiones.map(v => `<div data-version="${v.id}"><strong>${v.id} · ${v.dia} dic</strong><span></span></div>`).join("")}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lineas.join("")}</svg>
      <div>${enlazados.map(boton).join("")}</div>
    </div>
    <p class="nota">Las líneas discontinuas indican referencias que se perderían con este corte.</p>
    <h3 class="m6-cola-titulo">Fuera de las tres versiones</h3>
    <div class="m6-cola">${cola.map(boton).join("")}</div>
  </figure>`;
}

export function iniciarRetencion() {
  const panel = elemento("simulador-m6");
  const base = import.meta.env.BASE_URL;
  panel.innerHTML = `
    <p>El 19 de diciembre a las 12:00 UTC tienes que decidir cuánto historial conservar en un lago ficticio.
      Debes poder regenerar el informe del día 10 y consultar la versión actual. ¿Bastan siete días?</p>
    <p>Busca el día 10 en la línea de tiempo. Elige tu respuesta y pulsa «Prever». Repite con 14 días. Comprueba en qué caso sigues teniendo acceso a la versión que se usó para el informe.</p>
    <p><a href="https://ducklake.select/docs/stable/duckdb/maintenance/expire_snapshots">Expirar un snapshot</a> impide volver a consultar esa versión. Para la limpieza física de este ensayo,
      cada archivo retirado espera al menos 48 horas desde su entrada en cola. Solo simulamos la decisión.</p>
    <div class="m6-controles">
      <label>Conservar los últimos <select id="m6-dias"><option value="7">7 días</option><option value="14">14 días</option></select></label>
      <span id="m6-corte" aria-live="polite"></span>
    </div>
    <div id="m6-eje">
      ${versiones.map(v => `<span style="left:${posicion(v.dia)}"><strong>${v.id}</strong> · ${v.dia} dic</span>`).join("")}
      <b></b>
    </div>
    <p id="m6-informe">Para regenerar el informe necesitas <strong>S2</strong> y sus archivos <strong>B y C</strong>.
      La versión actual, S3, usa B y D. Por ejemplo, B ocupa 12 MiB aunque aparezca en dos versiones.</p>
    <div class="m6-inventario">
      ${dependencias()}
      <div>
        <h3>${total} MiB ocupados</h3>
        <div id="m6-barra" aria-hidden="true">${archivos.map(a =>
          `<span style="flex:${a.mib}" title="${a.id} · ${a.mib} MiB">${a.mib >= 3 ? a.id : ""}</span>`).join("")}</div>
        <p class="nota">Cada tramo representa un archivo, de A a G. Elige un archivo en el diagrama para ver qué pasaría con él.</p>
        <p id="m6-archivo" role="status"></p>
        <div id="m6-balance" role="status"></div>
        <p class="nota">E y F esperan en la cola. G queda fuera del inventario. Puede ser un archivo huérfano tras un fallo o una escritura en curso. Comprueba su origen antes de intervenir.</p>
      </div>
    </div>
    <form id="m6-form">
      <div class="m6-controles">
        <label>¿Podrías regenerar el informe con este corte?
          <select id="m6-prediccion"><option value="">Tu predicción</option><option value="si">Sí</option><option value="no">No</option></select>
        </label>
        <button class="hero-accion" type="submit">Prever</button>
        <button class="secondary" type="reset">Restablecer</button>
      </div>
      <div id="m6-resultado" role="status"></div>
      <details class="lectura-tecnica"><summary>Pista para decidir</summary>
        <p>Busca el día 10 en la línea. Si queda antes del corte, aún podrías abrir una copia exportada del informe, pero perderías el acceso a la versión que lo originó.</p>
      </details>
      <p class="nota" id="m6-aviso"></p>
    </form>
    <h3>¿Qué protege las entregas reales?</h3>
    <p>Una copia exportada puede seguir abriéndose después de perder el snapshot. Para recuperar el lago desde una copia de seguridad necesitas el catálogo y los archivos que referencia en el mismo estado. Comprueba la restauración en un entorno aislado antes de planificar la <a href="https://ducklake.select/docs/stable/duckdb/maintenance/cleanup_of_files">limpieza física</a>.</p>
    <p>En el piloto conservamos el historial completo y no programamos limpiezas. El manifiesto identifica qué versión consultar, pero no bloquea la expiración.
      En el catálogo <code>1f1b4b6b-4685-4281-86c2-2c15582a40ff</code> necesitamos
      <a href="${base}datos/manifest.json">septiembre de 2026 · snapshot 7</a> y
      <a href="${base}datos/2026-08/manifest.json">agosto de 2026 · snapshot 13</a>.
      Otras <a href="${base}arquitectura/#entrega">entregas mensuales</a> pueden requerir más versiones.</p>
    <a href="#formatos">Comparar cómo conservan el historial los cuatro formatos →</a>`;

  const dias = elemento<HTMLSelectElement>("m6-dias");
  const respuesta = elemento<HTMLSelectElement>("m6-prediccion");
  const eje = elemento("m6-eje");
  const botones = panel.querySelectorAll<HTMLButtonElement>("[data-archivo]");
  const conexiones = panel.querySelectorAll<SVGPathElement>("path[data-destino]");
  const barra = elemento("m6-barra").children;
  const resultado = elemento("m6-resultado");
  let actual = archivos[0];
  let previsto = false;
  const previo = leerEstadoLocal(clave);
  if (esRegistro(previo)) {
    if (previo.dias === "14") dias.value = previo.dias;
    if (previo.respuesta === "si" || previo.respuesta === "no") respuesta.value = previo.respuesta;
    actual = archivos.find(a => a.id === previo.archivo) ?? actual;
    previsto = previo.previsto === true;
  }

  function guardar() {
    const ok = guardarEstadoLocal(clave, { dias: dias.value, respuesta: respuesta.value, archivo: actual.id, previsto });
    elemento("m6-aviso").textContent = ok ? "" : "El navegador no permite guardar esta práctica.";
  }

  function seleccionar(archivo: typeof actual) {
    actual = archivo;
    botones.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.archivo === actual.id)));
    archivos.forEach((a, i) => barra[i].classList.toggle("activo", a === actual));
    conexiones.forEach(linea => linea.classList.toggle("resaltada", linea.dataset.destino === actual.id));
    elemento("m6-informe").classList.toggle("activo", actual.refs.includes("S2"));
    elemento("m6-archivo").textContent = `${actual.id} · ${actual.mib} MiB. ${actual.detalle}`;
    guardar();
  }

  function prever(mostrar: boolean) {
    previsto = mostrar;
    const corte = hoy - Number(dias.value);
    const fuera = versiones.filter(v => v.dia < corte).map(v => v.id);
    const bloqueo = fuera.includes("S2");
    eje.style.setProperty("--corte", posicion(corte));
    eje.querySelector("b")!.textContent = "Corte · " + corte + " dic";
    versiones.forEach((v, i) => eje.children[i].classList.toggle("fuera", fuera.includes(v.id)));
    elemento("m6-corte").textContent = `Desde el ${corte} de diciembre a las 12:00 UTC. Quedaría${bloqueo ? "n" : ""} fuera ${fuera.join(" y ")}.`;
    panel.querySelectorAll<HTMLElement | SVGPathElement>(".m6-red [data-version]").forEach(nodo => {
      const expira = fuera.includes(nodo.dataset.version!);
      nodo.classList.toggle("expira", expira);
      if (nodo instanceof HTMLDivElement) nodo.querySelector("span")!.textContent = expira ? "Caducaría" : "Se conserva";
    });
    const liberados = archivos.filter(a => a.refs.length && a.refs.every(ref => fuera.includes(ref)));
    const enEspera = liberados.reduce((suma, a) => suma + a.mib, 0);
    elemento("m6-balance").innerHTML = `
      <h4>Si se aplicara este corte</h4>
      <strong>${enEspera} MiB</strong> perderían su última referencia (${liberados.map(a => a.id).join(" y ")}).
      Empezarían a contar las 48 horas de espera. <strong>Se liberan 0 MiB al instante.</strong>`;
    resultado.replaceChildren();
    resultado.classList.toggle("aviso", mostrar && bloqueo);
    resultado.classList.toggle("aviso-riesgo", mostrar && bloqueo);
    if (mostrar) {
      const acierto = respuesta.value === (bloqueo ? "no" : "si");
      const comentario = !respuesta.value ? "" : acierto ? "Acertaste. " : "Revisa tu predicción. ";
      resultado.innerHTML = `
        <strong>${comentario}${bloqueo ? "Plan bloqueado" : "El informe se podría regenerar"} · ${dias.value} días</strong>
        <p>${bloqueo
          ? "Expirarían S1 y S2. Aunque S3 conserva B, faltaría la versión con C. El simulador bloquea este plan para proteger el informe. Prueba con 14 días."
          : "Solo expiraría S1. S2 conserva B y C. Si se retirase S1 ahora, los 8 MiB de A empezarían sus propias 48 horas de espera. Compara con 7 días."}</p>
        <strong>${total} MiB ocupados · ${recuperable} MiB potencialmente recuperables</strong>
        <p>Solo ${candidatos.map(a => a.id).join(", ")} supera las ${espera} horas en cola. Revisa los lectores activos antes de autorizar una limpieza. F sigue en espera y G requiere investigación. La previsión deja intactos los archivos y la cola.</p>`;
    }
    guardar();
  }

  botones.forEach(b => b.addEventListener("click", () => seleccionar(archivos.find(a => a.id === b.dataset.archivo)!)));
  dias.addEventListener("change", () => { respuesta.value = ""; prever(false); });
  respuesta.addEventListener("change", () => prever(false));
  const form = elemento("m6-form");
  form.addEventListener("submit", e => { e.preventDefault(); prever(true); });
  form.addEventListener("reset", () => {
    dias.value = "7";
    respuesta.value = "";
    form.querySelector("details")!.open = false;
    seleccionar(archivos[0]);
    prever(false);
  });
  seleccionar(actual);
  prever(previsto);
}
