import { elemento, nodo } from "../../ui/formato";
import { montarProgreso, type Marcar, type Sesion } from "./progreso";
import { montarInvestigacion } from "./investigacion";
import { alTerminarConsulta, mensajeSql, montarEditorSql } from "../../duckdb/editor-sql";
import { mostrarVeredicto } from "../../ui/veredicto";
import { montarMedidor } from "../../ui/medidor";
import casos from "../../datos/practicas/casos-filtro.json";
import grabacion from "../../datos/capturas/laboratorio-ducklake.json";
import csv from "../../datos/piloto/dl752.csv?raw";
import prepararTaller from "../../sql/laboratorio/taller.sql?raw";

const preguntas = [
  {
    texto: "¿Qué ejecuta el SQL para calcular las duraciones de cientos de vuelos?",
    opciones: ["Parquet", "DuckDB", "DuckLake"], correcta: 1,
    explicacion: "DuckDB ejecuta la pregunta escrita en SQL. Parquet organiza los datos en archivos y DuckLake registra qué datos pertenecen a cada versión de la tabla.",
  },
  {
    texto: "En la grabación del DL752 real, la versión 1 muestra el despegue a las 02:18 UTC y la versión 2 lo adelanta a las 01:58. ¿Cómo repetirías el primer informe conservando la corrección?",
    opciones: ["Consultar el snapshot 1 de DuckLake", "Intercambiar A y B", "Borrar el archivo corregido"], correcta: 0,
    explicacion: "El catálogo conserva ambas versiones. Leer el snapshot 1 recupera las 02:18 UTC. La versión 2 sigue disponible con la hora corregida.",
  },
  {
    texto: "El comparador marca 105 minutos en tierra en JFK. En una tabla temporal del navegador adelantas el despegue 15 minutos, confirmas y recargas la página. ¿Qué ocurre?",
    opciones: ["El comparador pasa a 90 min", "La grabación cambia a 90 min", "La copia se pierde y el comparador sigue en 105 min"], correcta: 2,
    explicacion: "La tabla de la simulación vive en memoria. En la pestaña puede quedar un resumen. La grabación mantiene su adelanto de 20 minutos y los archivos publicados siguen intactos.",
  },
];

const etapas = [
  { id: "sql", titulo: "1. Filtrar por día" },
  { id: "vuelos", titulo: "2. Investigar dos viajes" },
  { id: "historia", titulo: "3. Recuperar una versión" },
  { id: "conceptos", titulo: "4. Elegir la herramienta" },
];

export function montarPrueba() {
  const sesion = montarProgreso();
  for (const boton of elemento("prueba").querySelectorAll<HTMLButtonElement>(".ver-solucion")) {
    const solucion = elemento(boton.getAttribute("aria-controls")!);
    boton.addEventListener("click", () => {
      solucion.hidden = !solucion.hidden;
      boton.setAttribute("aria-expanded", String(!solucion.hidden));
      boton.textContent = solucion.hidden ? "Ver solución" : "Ocultar solución";
    });
  }
  const partes = new Map(Object.entries(sesion.estado.partes).filter(([id]) => id !== "vuelos"));
  const informe = elemento("informe-reto");
  const descarga = elemento<HTMLAnchorElement>("descargar-reto");
  const medirAvance = montarMedidor("progreso-reto", "cuenta-reto");
  const continuar = elemento<HTMLAnchorElement>("continuar-reto");
  const pasos = etapas.map(({ id }) => {
    const avance = nodo("div", undefined, "paso-guia");
    const estado = nodo("span");
    const enlace = nodo("a");
    avance.hidden = true;
    avance.append(estado, enlace);
    elemento("prueba-" + id).append(avance);
    return { id, avance, estado, enlace };
  });
  function marcar(parte: string, acierto: boolean, contenido = "") {
    if (acierto) {
      partes.set(parte, contenido);
      sesion.estado.partes[parte] = contenido;
    } else {
      partes.delete(parte);
      delete sesion.estado.partes[parte];
    }
    sesion.guardar();
    actualizarInforme();
  }
  function actualizarInforme() {
    if (descarga.hasAttribute("href")) {
      URL.revokeObjectURL(descarga.href);
      descarga.removeAttribute("href");
    }
    const pendientes = etapas.filter(etapa => !partes.has(etapa.id));
    const resueltas = etapas.length - pendientes.length;
    const progreso = `${resueltas} de ${etapas.length} partes resueltas.`;
    medirAvance(resueltas, etapas.length);
    const destino = pendientes.length ? "#prueba-" + pendientes[0].id : "#prueba-fin";
    continuar.href = destino;
    continuar.textContent = pendientes[0]?.titulo ?? "Revisar y descargar el informe";
    for (const { id, avance, estado, enlace } of pasos) {
      avance.hidden = !partes.has(id);
      estado.textContent = progreso;
      enlace.href = destino;
      enlace.textContent = continuar.textContent;
    }
    informe.hidden = pendientes.length > 0;
    if (!informe.hidden) {
      const texto = [
        "Anatomía de un vuelo · Investigación de JFK a LAX · Septiembre de 2026",
        "1. Práctica independiente · Filtro del 18 en cuatro muestras\n" + partes.get("sql"),
        "2. Investigación reproducible · Vuelos elegidos y consultas DuckDB\n" + partes.get("vuelos"),
        "3. DuckLake · Comparación de los snapshots 2 y 3 de salidas (datos ficticios)\n" + partes.get("historia"),
        "4. Decisiones sobre el DL752\n" + partes.get("conceptos"),
      ].join("\n\n");
      elemento("informe-texto").textContent = texto;
      descarga.href = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
    }
    const fin = elemento("prueba-fin");
    fin.textContent = informe.hidden ? progreso : "Has resuelto las cuatro partes. Revisa tu interpretación y descarga el informe.";
    if (pendientes.length) {
      const enlace = nodo("a", pendientes[0].titulo);
      enlace.href = "#prueba-" + pendientes[0].id;
      fin.append(" ", enlace);
    }
  }

  const sql = elemento<HTMLTextAreaElement>("consulta-final");
  const respuesta = elemento("respuesta-sql");
  const formulario = elemento<HTMLFormElement>("prueba-sql");
  const boton = formulario.querySelector("button")!;
  const resultados = elemento("casos-sql");
  const muestras = elemento<HTMLDetailsElement>("detalle-muestras");
  function reiniciarSql() {
    muestras.open = false;
    muestras.hidden = true;
    respuesta.textContent = "";
    resultados.replaceChildren();
    marcar("sql", false);
  }
  sql.addEventListener("input", reiniciarSql);
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (boton.disabled) return;
    reiniciarSql();
    const consulta = sql.value.trim().replace(/;\s*$/, "");
    if (!consulta || consulta.includes(";")) {
      mostrarVeredicto(respuesta, "revisar", "Ajusta la consulta",
        "Escribe una sola consulta. Si usas punto y coma, déjalo al final.");
      return;
    }
    const mostrarSalida = alTerminarConsulta(boton, sql);
    boton.disabled = sql.readOnly = true;
    respuesta.textContent = "Abriendo la muestra en DuckDB…";
    try {
      const { abrirMotor } = await import("../../duckdb/motor");
      const { motor, conexion } = await abrirMotor();
      try {
        await motor.registerFileText("dl752.csv", csv);
        for (const caso of casos) {
          await conexion.query(prepararTaller);
          if (caso.cambio) await conexion.query(caso.cambio);
          const tabla = await conexion.query("SELECT * FROM (\n" + consulta + "\n) AS respuesta;");
          const columnas = tabla.schema.fields.map((campo) => campo.name);
          const filas = tabla.slice(0, 3).toArray().map((f) => columnas.map((c) => String(f[c])).join(" · "));
          const esperado = caso.esperado.map((f) => f.join(" · "));
          const valores = [...esperado].sort();
          const correcto = columnas.length === 2 && tabla.numRows === esperado.length &&
            [...filas].sort().every((fila, i) => fila === valores[i]);
          const detalle = nodo("li", caso.nombre + " — " + (correcto ? "Correcto" : "Revisa este caso"));
          detalle.dataset.estado = correcto ? "bien" : "revisar";
          detalle.append(nodo("span", "Tu consulta devuelve " + (filas.join(", ") || "cero filas") +
            (tabla.numRows > filas.length ? "…" : "") + (correcto ? "." : ". Esperamos " + (esperado.join(", ") || "cero filas") + ".")));
          resultados.append(detalle);
          if (!correcto) {
            muestras.open = true;
            mostrarVeredicto(respuesta, "revisar", "Ajusta la consulta",
              columnas.length !== 2 ? "Devuelve únicamente el número de vuelo y el día, en ese orden." : caso.pista);
            return;
          }
        }
        mostrarVeredicto(respuesta, "correcto", "Cuatro muestras superadas",
          "Tu filtro selecciona las filas del día pedido aunque cambien el orden y la cantidad de viajes.");
        marcar("sql", true, sql.value.trim());
      } catch (error) {
        mostrarVeredicto(respuesta, "error", "DuckDB no pudo ejecutar el SQL", mensajeSql(error).mensaje);
      } finally {
        await motor.terminate();
      }
    } catch {
      mostrarVeredicto(respuesta, "error", "No se pudo abrir DuckDB", "Vuelve a intentarlo.");
    } finally {
      boton.disabled = sql.readOnly = false;
      muestras.hidden = !resultados.childElementCount;
      mostrarSalida(muestras.hidden ? respuesta : muestras);
    }
  });

  const [minA, minB, resta] = ["practica-min-a", "practica-min-b", "practica-delta"].map(id => elemento<HTMLInputElement>(id));
  const respuestaReloj = elemento("respuesta-reloj");
  const practicaReloj = elemento("practica-reloj");
  practicaReloj.addEventListener("input", () => { respuestaReloj.textContent = ""; });
  practicaReloj.addEventListener("submit", evento => {
    evento.preventDefault();
    const pista = minA.valueAsNumber !== 23 ? "Para A, suma los minutos hasta medianoche y los que pasan desde las 00:00."
      : minB.valueAsNumber !== 18 ? "A está bien. Para B, resta los minutos de los dos horarios de las 22."
      : resta.valueAsNumber !== -5 ? "Las duraciones están bien. Resta A a B y conserva el signo del resultado." : "";
    mostrarVeredicto(respuestaReloj, pista ? "revisar" : "correcto",
      pista ? "Revisa el cálculo" : "Minutos comprobados",
      pista || "B tardó 5 minutos menos que A desde la salida de la puerta hasta el despegue. Usa el mismo orden, B − A, para comparar los viajes reales de la parte 2.");
  });

  const conceptos = elemento<HTMLFormElement>("prueba-conceptos");
  elemento("solucion-conceptos").append(...preguntas.map(({ correcta, opciones, explicacion }) =>
    nodo("li", opciones[correcta] + ". " + explicacion)));
  const grupos = preguntas.map(({ texto, opciones }, i) => {
    const grupo = nodo("fieldset");
    grupo.append(nodo("legend", texto));
    for (const [j, opcion] of opciones.entries()) {
      const etiqueta = nodo("label");
      const radio = nodo("input");
      radio.type = "radio";
      radio.name = "pregunta-" + i;
      radio.value = String(j);
      radio.required = true;
      etiqueta.append(radio, opcion);
      grupo.append(etiqueta);
    }
    const nota = nodo("p");
    grupo.append(nota);
    grupo.addEventListener("change", () => {
      nota.textContent = elemento("respuesta-conceptos").textContent = "";
      marcar("conceptos", false);
    });
    elemento("preguntas").append(grupo);
    return { grupo, nota };
  });
  conceptos.addEventListener("submit", (evento) => {
    evento.preventDefault();
    let aciertos = 0;
    grupos.forEach(({ grupo, nota }, i) => {
      const pregunta = preguntas[i];
      const bien = grupo.querySelector<HTMLInputElement>(":checked")?.value === String(pregunta.correcta);
      if (bien) aciertos++;
      nota.textContent = (bien ? "Correcto. " : "Inténtalo de nuevo. ") + pregunta.explicacion;
    });
    const completo = aciertos === preguntas.length;
    mostrarVeredicto(elemento("respuesta-conceptos"), completo ? "correcto" : "revisar",
      completo ? "Decisiones comprobadas" : "Revisa las explicaciones",
      aciertos + " de " + preguntas.length + " respuestas correctas.");
    marcar("conceptos", aciertos === preguntas.length,
      preguntas.map((p) => p.texto + "\n" + p.opciones[p.correcta]).join("\n\n"));
  });
  sesion.recuperar();
  montarEditorSql(sql, boton);
  montarEditorSql(elemento("sql-fechas"), elemento("consultar-fechas"));
  montarEditorSql(elemento("sql-fases"), elemento("consultar-fases"));
  if (partes.has("sql")) respuesta.textContent = "Consulta comprobada en las cuatro muestras. Puedes volver a ejecutarla.";
  if (partes.has("conceptos")) conceptos.requestSubmit();
  montarHistorial(marcar, sesion);
  actualizarInforme();
  void montarInvestigacion(marcar, sesion).then(() => {
    const destino = location.hash.slice(1);
    if (destino === "prueba-fin" || destino === "interpretar") {
      const ancla = elemento(destino);
      const visible = ancla.hidden ? elemento("prueba-vuelos") : ancla;
      visible.scrollIntoView();
      visible.focus({ preventScroll: true });
    }
  });
}

function montarHistorial(marcar: Marcar, sesion: Sesion) {
  const selector = elemento<HTMLSelectElement>("version-reto");
  const historial = grabacion.versiones;
  const vistas = new Set<number>(sesion.estado.versiones);
  const respuesta = elemento("respuesta-historia");
  const campos = ["id-cambio", "antes-lago", "ahora-lago", "id-estable", "total-antes", "total-ahora"].map((id) => elemento<HTMLInputElement>(id));
  function mostrar() {
    const version = Number(selector.value) as 2 | 3;
    vistas.add(version);
    sesion.estado.versiones = [...vistas];
    sesion.guardar();
    elemento("sql-historia").textContent = "SELECT * FROM lago.salidas AT (VERSION => " + version + ") ORDER BY id;";
    elemento("filas-historia").replaceChildren(...historial[version].tabla.filas.map((fila) => {
      const tr = nodo("tr");
      fila.forEach((v) => tr.append(nodo("td", String(v))));
      return tr;
    }));
  }
  selector.addEventListener("change", mostrar);
  mostrar();
  campos.forEach((campo) => campo.addEventListener("input", () => {
    respuesta.textContent = "";
    marcar("historia", false);
  }));
  function leer(version: 2 | 3, id: number) {
    return historial[version].tabla.filas.find((fila) => fila[0] === id)?.[3];
  }
  function sumar(version: 2 | 3) {
    return historial[version].tabla.filas.reduce((total, f) =>
      f[1] === "2026-09" && f[2] === "DL752" ? total + Number(f[3]) : total, 0);
  }
  const ids = historial[2].tabla.filas.map(([id]) => Number(id));
  const corregido = ids.find(id => leer(3, id) !== undefined && leer(2, id) !== leer(3, id));
  const sinCambios = ids.find(id => leer(2, id) === leer(3, id));
  if (corregido !== undefined && sinCambios !== undefined) {
    elemento("solucion-cambio").textContent = `El ID ${corregido} pasó de ${leer(2, corregido)} a ${leer(3, corregido)} minutos. El ID ${sinCambios}, por ejemplo, mantuvo ${leer(2, sinCambios)} minutos.`;
  }
  elemento("solucion-totales").textContent = `Al sumar solo las salidas del DL752 de septiembre obtienes ${sumar(2)} minutos en el snapshot 2 y ${sumar(3)} minutos en el snapshot 3.`;
  const form = elemento<HTMLFormElement>("prueba-historia");
  form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const [id, antes, ahora, estable, previo, actual] = campos.map((campo) => campo.valueAsNumber);
    let pista = "";
    if (vistas.size < 2) pista = "Consulta también el informe anterior y sigue el mismo ID en los dos estados.";
    else if (leer(2, id) === leer(3, id)) pista = "Busca un ID que tenga minutos distintos entre la versión 2 y la 3.";
    else if (antes !== leer(2, id) || ahora !== leer(3, id)) pista = "Has encontrado el registro. Compara los minutos de ese ID en el orden anterior y actual.";
    else if (leer(2, estable) === undefined || leer(2, estable) !== leer(3, estable)) pista = "La corrección es correcta. Busca otro ID que conserve sus minutos.";
    else if (previo !== sumar(2) || actual !== sumar(3)) pista = "Filtra las filas que cumplen a la vez mes 2026-09 y vuelo DL752. Suma sus minutos por separado en cada versión.";
    const resumen = "El ID " + id + " pasó de " + antes + " a " + ahora + " minutos. El ID " + estable +
      " conserva sus " + leer(2, estable) + " minutos. Consultar el snapshot anterior permite repetir el informe sin deshacer la corrección." +
      "\nDL752 de septiembre · " + previo + " min en el snapshot 2 y " + actual + " min en el snapshot 3.";
    marcar("historia", !pista, resumen);
    mostrarVeredicto(respuesta, pista ? "revisar" : "correcto",
      pista ? "Revisa los snapshots" : "Cambio reconstruido", pista || resumen);
  });
  if (sesion.estado.partes.historia) form.requestSubmit();
}
