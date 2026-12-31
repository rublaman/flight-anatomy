import { trad as t } from "../../idioma";
import { elemento } from "../../ui/formato";
import { acciones, practica, pregunta } from "../../ui/practica";

export type Opciones = [string, string][];
export type Ejercicio = {
  id: string;
  prediccion: string;
  opciones: Opciones;
  entradas: string;
  ejecutar: string;
  pista: string;
  interpretacion: string;
  variante: string;
  respuestas: Opciones;
  solucion: string;
  siguiente: string;
  enlace: string;
  decision?: string;
  iniciar: () => Simulacion;
};

export type Resultado = { resultado: string; razon: string; evidencia: string };
export type Captura = Resultado & { resumen: string; contenido: Node[] };
export type Simulacion = {
  preparar: () => void;
  ejecutar: (estado: HTMLElement) => Resultado | Promise<Captura> | undefined;
  restaurar?: () => void;
};

export function montar(e: Ejercicio) {
  const { id } = e;
  const form = elemento<HTMLFormElement>(id + "-form");
  form.innerHTML = `
    <h3>2 · ${t("Predict", "Predice")}</h3>
    ${pregunta(id + "-prever", e.prediccion, e.opciones, "prediccion")}
    <div class="athena-entradas">
      <h3>3 · ${t("Change the inputs", "Cambia las entradas")}</h3>
      <div class="athena-campos">${e.entradas}</div>
      <div id="${id}-modelo"></div>
    </div>
    <h3>4 · ${e.decision ? t("Replay the local test", "Reproduce el ensayo local") : t("Run the simulation", "Ejecuta la simulación")}</h3>
    <div class="lab-acciones"><button type="button" class="primary" id="${id}-ejecutar">${e.ejecutar}</button></div>
    <p role="status" id="${id}-estado"></p>
    <div id="${id}-salida" hidden></div>
    <fieldset id="${id}-cierre" disabled hidden>
      <h3>5 · ${t("Check the evidence", "Comprueba la evidencia")}</h3>
      <p role="status" id="${id}-contraste"></p>
      ${e.interpretacion}
      <h3>6 · ${t("Draw a conclusion", "Saca una conclusión")}</h3>
      ${e.decision ? pregunta(id + "-decision", t("What would you do for this pilot?", "¿Qué harías en este piloto?"),
        [["adoptar", t("Adopt", "Adoptar")], ["aplazar", t("Defer", "Aplazar")], ["descartar", t("Reject", "Descartar")]]) : ""}
      ${pregunta(id + "-variante", t("Without hints · ", "Sin pistas · ") + e.variante, e.respuestas)}
      <label>${t("Answer the initial question with a figure, evidence and a limit. Justify the new case too.", "Responde a la pregunta inicial con una cifra, su evidencia y un límite. Justifica también la variante.")}
        <textarea id="${id}-nota" required rows="3" maxlength="600"></textarea></label>
    </fieldset>
    ${acciones(e.pista)}
    <a href="#${e.siguiente}">${e.enlace} →</a>`;
  const prever = elemento<HTMLSelectElement>(id + "-prever");
  const boton = elemento<HTMLButtonElement>(id + "-ejecutar");
  const estado = elemento(id + "-estado");
  const salida = elemento(id + "-salida");
  const cierre = elemento<HTMLFieldSetElement>(id + "-cierre");
  const comprobar = form.querySelector<HTMLButtonElement>("[type=submit]")!;
  const modelo = e.iniciar();
  let respuesta: Resultado | undefined;
  function contrastar() {
    if (!respuesta) return;
    const { resultado, evidencia } = respuesta;
    const opcion = e.opciones.find(([v]) => v === resultado)!;
    const contraste = !prever.value ? "" : prever.value === resultado
      ? t("Your prediction matches. ", "Tu predicción coincide. ")
      : t("Your prediction differs. ", "Tu predicción difiere. ");
    elemento(id + "-contraste").textContent = contraste + opcion[1] + ". " + evidencia;
  }
  prever.onchange = contrastar;
  let intento = 0;
  function ocultar() {
    intento++;
    boton.disabled = false;
    if (e.decision) salida.replaceChildren();
    respuesta = undefined;
    cierre.hidden = cierre.disabled = comprobar.disabled = salida.hidden = true;
    estado.textContent = "";
    boton.textContent = e.ejecutar;
    modelo.preparar();
  }
  const guardar = practica(id, ocultar, () => {
    if (!respuesta || elemento<HTMLSelectElement>(id + "-razon").value !== respuesta.razon) return [false, e.pista];
    if (elemento<HTMLSelectElement>(id + "-variante").value !== e.solucion) return [false, t("Revisit the new case.", "Revisa la variante.")];
    if (!elemento<HTMLTextAreaElement>(id + "-nota").value.trim()) return [false, t("Justify the new case.", "Justifica la variante.")];
    const decision = e.decision ? elemento<HTMLSelectElement>(id + "-decision").selectedOptions[0].text : "";
    return [true, (e.decision ? t("Only the interpretation and the new case were graded. Your decision · ", "Solo se evalúan la interpretación y la variante. Tu decisión · ") +
      decision + ". " + t("Pilot decision · ", "Decisión del piloto · ") + e.decision + " " : "") +
      t("Review your written explanation yourself.", "Revisa por tu cuenta la justificación escrita.")];
  }, modelo.restaurar);
  // Borrar las conclusiones antes de que la práctica guarde los nuevos valores.
  form.querySelector(".athena-entradas")!.addEventListener("input", evento => {
    for (const campo of cierre.querySelectorAll<HTMLSelectElement | HTMLTextAreaElement>("select,textarea")) campo.value = "";
    if (evento.target instanceof HTMLInputElement) ocultar();
  });
  boton.onclick = async () => {
    if (!prever.value) {
      estado.textContent = t("Make a prediction first.", "Primero elige una predicción.");
      prever.focus();
      return;
    }
    if (e.decision) ocultar();
    const actual = intento;
    const resultado = modelo.ejecutar(estado);
    guardar();
    if (!resultado) return;
    let datos: Resultado;
    if (resultado instanceof Promise) {
      boton.disabled = true;
      estado.textContent = t("Checking the recording and export…", "Verificando la captura y la entrega…");
      try {
        const captura = await resultado;
        if (actual !== intento) return;
        datos = captura;
        salida.replaceChildren(...captura.contenido);
        estado.textContent = captura.resumen;
      } catch {
        if (actual === intento) estado.textContent = t("Recording or export missing or incompatible. Retry.", "Falta la captura o la entrega, o son incompatibles. Vuelve a intentarlo.");
        return;
      } finally {
        if (actual === intento) boton.disabled = false;
      }
    } else datos = resultado;
    respuesta = datos;
    contrastar();
    cierre.hidden = cierre.disabled = comprobar.disabled = salida.hidden = false;
  };
}
