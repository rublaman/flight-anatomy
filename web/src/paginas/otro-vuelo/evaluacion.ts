import { regionIdioma, trad } from "../../idioma";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";
import { elemento, nodo } from "../../ui/formato";
import { mostrarVeredicto } from "../../ui/veredicto";
import { variantes, type Competencia } from "./variantes";

const niveles = [trad("Foundation", "Fundamentos"), trad("Application", "Aplicación"), trad("Transfer", "Transferencia")];
const intervalos = [1, 3, 7];
const dia = 86400000;
interface Caso { nivel: number; semilla: number }
interface Repaso extends Caso { fecha: number; paso: number }
interface Estado extends Caso {
  intentos: number;
  aciertos: number;
  superado: number;
  repasos: Repaso[];
}

function semillaNueva(anterior: number) {
  // Cambia también la tarea conceptual, que depende del resto módulo tres.
  return (anterior + 3 * Math.floor(Math.random() * 30000) + 1 + Math.floor(Math.random() * 2)) % 99999;
}

function recuperar(clave: string): Estado {
  const dato = leerEstadoLocal(clave);
  const natural = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
  if (esRegistro(dato) && natural(dato.nivel) && dato.nivel < niveles.length && natural(dato.semilla)
    && natural(dato.intentos) && natural(dato.aciertos) && natural(dato.superado) && dato.superado <= niveles.length
    && Array.isArray(dato.repasos) && dato.repasos.every(r => esRegistro(r) && natural(r.fecha)
      && natural(r.paso) && r.paso < intervalos.length && natural(r.nivel) && r.nivel < niveles.length && natural(r.semilla))) {
    return dato as unknown as Estado;
  }
  return { nivel: 1, semilla: Math.floor(Math.random() * 99999), intentos: 0, aciertos: 0, superado: 0, repasos: [] };
}

function fecha(fecha: number) {
  return new Date(fecha).toLocaleString(regionIdioma, { dateStyle: "medium", timeStyle: "short" });
}

export function montarEvaluacion() {
  const resumen = elemento("resultados-autonomos");
  const actualizaciones: (() => void)[] = [];
  const registros = new Map<Competencia, () => void>();
  const pendientes = new Set<Competencia>();
  const acceso = nodo("a");
  elemento("aviso-repasos").append(acceso);
  const nombres: Record<Competencia, string> = {
    sql: trad("Filter and count", "Filtrar y contar"),
    vuelos: trad("Compare durations", "Comparar duraciones"),
    historia: trad("Reconstruct versions", "Reconstruir versiones"),
    conceptos: trad("Choose a tool", "Elegir herramienta"),
  };
  for (const id of Object.keys(variantes) as Competencia[]) {
    const clave = "flight-anatomy.autonomia.v1." + id;
    let estado = recuperar(clave);
    const panel = nodo("section", undefined, "autonomia");
    panel.id = "autonomia-" + id;
    const titulo = nodo("h3", trad("Without hints · ", "Sin pistas · ") + nombres[id]);
    const inicio = nodo("button", "", "secondary");
    inicio.type = "button";
    const cuerpo = nodo("div");
    const aviso = nodo("p", "", "nota");
    panel.append(titulo, aviso, inicio, cuerpo);
    elemento("prueba-" + id).after(panel);

    const resultado = nodo("li");
    const enlace = nodo("a", nombres[id]);
    enlace.href = "#" + panel.id;
    const nivel = nodo("strong");
    const registro = nodo("span");
    const agenda = nodo("span");
    resultado.append(enlace, nivel, registro, agenda);
    resumen.append(resultado);

    function actualizar() {
      const repaso = estado.repasos[0];
      const pendiente = repaso && repaso.fecha <= Date.now();
      nivel.textContent = estado.superado ? niveles[estado.superado - 1] : trad("Not yet verified", "Sin acreditar");
      registro.textContent = estado.intentos ? estado.aciertos + " / " + estado.intentos + trad(" correct", " aciertos") :
        trad("No attempts yet", "Sin intentos");
      agenda.textContent = pendiente ? trad("Review due", "Repaso pendiente") :
        repaso ? trad("Review on ", "Repaso el ") + fecha(repaso.fecha) : trad("No reviews due", "Sin repasos pendientes");
      if (pendiente) pendientes.add(id);
      else pendientes.delete(id);
      const primero = pendientes.values().next().value;
      elemento("aviso-repasos").hidden = !primero;
      if (primero) {
        acceso.href = "#autonomia-" + primero;
        acceso.textContent = trad("Review due · ", "Repaso pendiente · ") + nombres[primero];
      }
      if (inicio.hidden) return;
      aviso.textContent = niveles[pendiente ? repaso.nivel : estado.nivel] + " · " + agenda.textContent;
      inicio.textContent = pendiente ? trad("Review a mistake", "Repasar un error") :
        estado.intentos ? trad("Try a new case", "Resolver otro caso") : trad("Start case", "Resolver caso");
    }
    function guardar() {
      estado.repasos.sort((a, b) => a.fecha - b.fecha);
      if (!guardarEstadoLocal(clave, estado)) {
        elemento("aviso-autonomia").textContent = trad("Results are available only while this page stays open.", "Los resultados estarán disponibles mientras mantengas abierta esta página.");
      }
      actualizar();
    }
    function programar(caso: Caso, paso: number) {
      // Un repaso por destreza y nivel. Practicar antes de tiempo conserva la fecha pendiente.
      if (paso >= intervalos.length || estado.repasos.some(r => r.nivel === caso.nivel)) return;
      estado.repasos.push({ nivel: caso.nivel, semilla: caso.semilla, paso, fecha: Date.now() + intervalos[paso] * dia });
    }
    registros.set(id, () => {
      programar({ nivel: 1, semilla: semillaNueva(estado.semilla) }, 0);
      estado.nivel = 0;
      guardar();
    });
    function empezar() {
      const repaso = estado.repasos.find(r => r.fecha <= Date.now());
      const caso = repaso ?? { nivel: estado.nivel, semilla: estado.semilla };
      const ejercicio = variantes[id](caso.nivel, caso.semilla);
      const form = nodo("form");
      form.autocomplete = "off";
      const entrada = nodo("input");
      entrada.type = typeof ejercicio.respuesta === "number" ? "number" : "text";
      entrada.required = true;
      entrada.spellcheck = false;
      const etiqueta = nodo("label", ejercicio.pregunta);
      etiqueta.append(entrada);
      const boton = nodo("button", trad("Submit answer", "Enviar respuesta"), "secondary");
      boton.type = "submit";
      const salida = nodo("p");
      salida.setAttribute("role", "status");
      const origen = repaso ? trad("Review", "Repaso") : trad("New case", "Caso nuevo");
      aviso.textContent = origen + " · " + niveles[caso.nivel] + trad(" · Fictional data", " · Datos ficticios");
      const contexto = nodo(id === "sql" ? "code" : "p", ejercicio.contexto);
      form.append(contexto);
      if (ejercicio.datos.length) form.append(nodo("pre", ejercicio.datos.join("\n")));
      form.append(etiqueta, boton, salida);
      cuerpo.replaceChildren(form);
      inicio.hidden = true;
      entrada.focus();
      form.addEventListener("submit", evento => {
        evento.preventDefault();
        if (entrada.disabled || !entrada.value.trim()) return;
        const esperada = ejercicio.respuesta;
        const valor = entrada.value.trim().toLowerCase();
        const bien = typeof esperada === "number" ? entrada.valueAsNumber === esperada :
          valor === esperada.toLowerCase() || (esperada === "DuckDB" && ["duckdb-wasm", "duckdb wasm"].includes(valor));
        entrada.disabled = true;
        boton.hidden = true;
        estado.intentos++;
        if (repaso) estado.repasos = estado.repasos.filter(r => r !== repaso);
        if (bien) {
          estado.aciertos++;
          estado.superado = Math.max(estado.superado, caso.nivel + 1);
          estado.nivel = Math.min(2, Math.max(estado.nivel, caso.nivel + 1));
          if (repaso) programar({ nivel: caso.nivel, semilla: semillaNueva(caso.semilla) }, repaso.paso + 1);
        } else {
          estado.nivel = Math.max(0, caso.nivel - 1);
          programar(caso, 0);
        }
        estado.semilla = semillaNueva(caso.semilla);
        inicio.hidden = false;
        guardar();
        mostrarVeredicto(salida, bien ? "correcto" : "revisar",
          (bien ? trad("Correct · ", "Correcto · ") : trad("Expected answer · ", "Respuesta esperada · ")) + esperada,
          ejercicio.explicacion);
        cuerpo.after(inicio);
        inicio.focus({ preventScroll: true });
      });
    }
    inicio.addEventListener("click", empezar);
    window.addEventListener("storage", evento => {
      if (evento.key !== clave) return;
      estado = recuperar(clave);
      cuerpo.replaceChildren();
      inicio.hidden = false;
      actualizar();
    });
    actualizaciones.push(actualizar);
    actualizar();
  }
  function refrescar() {
    actualizaciones.forEach(actualizar => actualizar());
  }
  window.addEventListener("focus", refrescar);
  window.setInterval(refrescar, 60000);
  return (id: Competencia) => registros.get(id)?.();
}
