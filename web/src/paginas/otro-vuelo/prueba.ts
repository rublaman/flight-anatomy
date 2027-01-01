import { trad, ingles } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { montarProgreso, type Marcar, type Sesion } from "./progreso";
import { montarInvestigacion } from "./investigacion";
import { montarEvaluacion } from "./evaluacion";
import { montarFiltroCompuesto } from "./ampliacion";
import { montarTest } from "./test-motores";
import { alTerminarConsulta, mensajeSql, montarEditorSql } from "../../duckdb/editor-sql";
import { mostrarVeredicto } from "../../ui/veredicto";
import { montarMedidor } from "../../ui/medidor";
import muestras from "../../datos/practicas/casos-filtro.json";
import grabacion from "../../datos/capturas/laboratorio-ducklake.json";
import csv from "../../datos/piloto/dl752.csv?raw";
import prepararTaller from "../../sql/laboratorio/taller.sql?raw";

const casos = muestras.map(caso => ingles ? { ...caso, ...caso.en } : caso);
const preguntas = [
  {
    titulo: trad("Run the analysis", "Ejecutar el análisis"),
    datos: [
      [trad("Data files", "Archivos"), "vuelos.parquet"],
      [trad("Calculation", "Cálculo"), "SELECT …"],
      [trad("Table version", "Versión de tabla"), "Snapshot"],
    ],
    foco: 1,
    texto: trad("Which tool runs the SQL that calculates durations for hundreds of flights?", "¿Qué ejecuta el SQL para calcular las duraciones de cientos de vuelos?"),
    opciones: ["Parquet", "DuckDB", "DuckLake"], correcta: 1,
    pistas: [
      trad("Parquet describes how the records are stored. What reads them and runs the calculation?", "Parquet describe cómo se guardan los registros. ¿Qué los lee y ejecuta el cálculo?"),
      "",
      trad("DuckLake tracks table versions. Which engine ran your filter in part 1?", "DuckLake registra las versiones de la tabla. ¿Qué motor ejecutó tu filtro en la parte 1?"),
    ],
    explicacion: trad("DuckDB runs the query. Parquet is the file format, and DuckLake tracks which data belongs to each version of a table.", "DuckDB ejecuta la pregunta escrita en SQL. Parquet organiza los datos en archivos y DuckLake registra qué datos pertenecen a cada versión de la tabla."),
  },
  {
    titulo: trad("Reproduce a result", "Reproducir un resultado"),
    datos: [
      [trad("Original takeoff", "Despegue original"), "V1 · 02:18 UTC"],
      [trad("Corrected takeoff", "Despegue corregido"), "V2 · 01:58 UTC"],
    ],
    foco: 0,
    texto: trad("How can you reproduce the first recorded DL752 report and keep the correction?", "¿Cómo repetirías el primer informe de la grabación del DL752 conservando la corrección?"),
    opciones: [trad("Read the first snapshot", "Consultar la primera versión"), trad("Reverse the flight order", "Invertir los vuelos comparados"), trad("Delete the corrected file", "Borrar el archivo corregido")], correcta: 0,
    pistas: [
      "",
      trad("Swapping A and B changes the sign of the difference. Where was the original time recorded?", "Invertir A y B cambia el signo de la diferencia. ¿Dónde quedó registrada la hora original?"),
      trad("The correction must remain available. How did you read the earlier report in part 3?", "La corrección debe seguir disponible. ¿Cómo leíste el informe anterior en la parte 3?"),
    ],
    explicacion: trad("The catalog retains both versions. Reading snapshot 1 retrieves 02:18 UTC. Version 2 remains available with the corrected time.", "El catálogo conserva ambas versiones. Leer el snapshot 1 recupera las 02:18 UTC. La versión 2 sigue disponible con la hora corregida."),
  },
  {
    titulo: trad("Identify what persists", "Identificar qué se conserva"),
    datos: [
      [trad("Published JFK time", "Tiempo publicado en JFK"), "105 min"],
      [trad("Temporary copy", "Copia temporal"), "105 − 15 min"],
      [trad("Recorded example", "Ejemplo grabado"), "105 − 20 min"],
    ],
    foco: 0,
    texto: trad("You move takeoff 15 minutes earlier in a temporary table and commit. What happens when you reload?", "Adelantas el despegue 15 minutos en la tabla temporal y confirmas el cambio. ¿Qué ocurre al recargar?"),
    opciones: [trad("The comparison shows 90 minutes", "El comparador muestra 90 minutos"), trad("The recording shows 90 minutes", "La grabación muestra 90 minutos"), trad("The comparison shows 105 minutes", "El comparador muestra 105 minutos")], correcta: 2,
    pistas: [
      trad("Which files does the comparison read when the page loads again?", "¿Qué archivos lee el comparador cuando vuelves a cargar la página?"),
      trad("The recording was made before your edit. Which table received the change?", "La grabación se hizo antes de tu edición. ¿Qué tabla recibió el cambio?"),
      "",
    ],
    explicacion: trad("The temporary table exists only in memory. A summary may remain in the tab. The recording still shows takeoff 20 minutes earlier, and the published files are unchanged.", "La tabla de la simulación vive en memoria. En la pestaña puede quedar un resumen. La grabación mantiene su adelanto de 20 minutos y los archivos publicados siguen intactos."),
  },
];

const etapas = [
  { id: "sql", titulo: trad("1. Filter by departure day", "1. Filtrar por día"), logro: trad("4 samples passed", "4 muestras superadas") },
  { id: "vuelos", titulo: trad("2. Investigate two flights", "2. Investigar dos viajes"), logro: trad("3 phases verified", "3 fases verificadas") },
  { id: "historia", titulo: trad("3. Retrieve an earlier version", "3. Recuperar una versión"), logro: trad("2 totals verified", "2 totales verificados") },
  { id: "conceptos", titulo: trad("4. Defend your decisions", "4. Defender tus decisiones"), logro: trad("3 decisions verified", "3 decisiones verificadas") },
];

export function montarPrueba() {
  const sesion = montarProgreso();
  const repasar = montarEvaluacion();
  for (const boton of elemento("prueba").querySelectorAll<HTMLButtonElement>(".ver-solucion")) {
    const solucion = elemento(boton.getAttribute("aria-controls")!);
    function mostrar(visible: boolean) {
      solucion.hidden = !visible;
      boton.setAttribute("aria-expanded", String(!solucion.hidden));
      boton.textContent = solucion.hidden ? trad("View solution", "Ver solución") : trad("Hide solution", "Ocultar solución");
    }
    boton.addEventListener("click", () => mostrar(Boolean(solucion.hidden)));
    const pista = boton.closest("details");
    pista?.addEventListener("toggle", () => {
      if (!pista.open) mostrar(false);
    });
  }
  const partes = new Map(Object.entries(sesion.estado.partes).filter(([id]) => id !== "vuelos"));
  const informe = elemento("informe-reto");
  const descarga = elemento<HTMLAnchorElement>("descargar-reto");
  const medirAvance = montarMedidor("progreso-reto", "cuenta-reto");
  const continuar = elemento<HTMLAnchorElement>("continuar-reto");
  const pasos = etapas.map(({ id, titulo, logro }) => {
    const acceso = nodo("a");
    acceso.href = "#prueba-" + id;
    const situacion = nodo("span");
    acceso.append(nodo("strong", titulo), situacion);
    elemento("ruta-reto").append(acceso);
    const avance = nodo("div", undefined, "paso-guia");
    const estado = nodo("span");
    const enlace = nodo("a");
    avance.hidden = true;
    avance.append(estado, enlace);
    elemento("prueba-" + id).append(avance);
    return { id, avance, estado, enlace, situacion, logro };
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
    const progreso = `${resueltas}${trad(" of ", " de ")}${etapas.length}${trad(" parts complete.", " partes resueltas.")}`;
    medirAvance(resueltas, etapas.length);
    const destino = pendientes.length ? "#prueba-" + pendientes[0].id : "#prueba-fin";
    continuar.href = destino;
    continuar.textContent = pendientes[0]?.titulo ?? trad("Review and download the report", "Revisar y descargar el informe");
    for (const { id, avance, estado, enlace, situacion, logro } of pasos) {
      avance.hidden = !partes.has(id);
      situacion.dataset.completo = String(!avance.hidden);
      situacion.textContent = avance.hidden ? trad("Pending", "Pendiente") : "✓ " + logro;
      estado.textContent = progreso;
      enlace.href = destino;
      enlace.textContent = continuar.textContent;
    }
    informe.hidden = pendientes.length > 0;
    if (!informe.hidden) {
      const texto = [
        trad("Anatomy of a Flight · JFK to LAX Investigation · September 2026", "Anatomía de un vuelo · Investigación de JFK a LAX · Septiembre de 2026"),
        trad("1. Independent exercise · Filter for September 18 in four samples\n", "1. Práctica independiente · Filtro del 18 en cuatro muestras\n") + partes.get("sql"),
        trad("2. Selected flights and the DuckDB queries to reproduce the results\n", "2. Investigación reproducible · Vuelos elegidos y consultas DuckDB\n") + partes.get("vuelos"),
        trad("3. DuckLake · Compare departures in snapshots 2 and 3 (fictional data)\n", "3. DuckLake · Comparación de los snapshots 2 y 3 de salidas (datos ficticios)\n") + partes.get("historia"),
        trad("4. Choosing tools for the DL752 analysis\n", "4. Decisiones sobre el DL752\n") + partes.get("conceptos"),
      ].join("\n\n");
      elemento("informe-texto").textContent = texto;
      descarga.href = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
    }
    const fin = elemento("prueba-fin");
    fin.textContent = informe.hidden ? progreso : trad("You've completed all four parts. Review your interpretation and download the report.", "Has resuelto las cuatro partes. Revisa tu interpretación y descarga el informe.");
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
  const previsiones = casos.map((caso, i) => {
    const escenario = nodo("section");
    const titulo = nodo("h3", caso.nombre);
    titulo.id = "escenario-filtro-" + i;
    escenario.setAttribute("aria-labelledby", titulo.id);
    const tabla = nodo("table");
    tabla.setAttribute("aria-labelledby", titulo.id);
    const cabecera = tabla.createTHead().insertRow();
    for (const nombre of ["vuelo", "dia", trad("Filter", "Filtro")]) {
      const campo = nodo("th", nombre);
      campo.scope = "col";
      cabecera.append(campo);
    }
    const cuerpo = tabla.createTBody();
    const filas = caso.filas.map(([vuelo, dia]) => {
      const fila = cuerpo.insertRow();
      fila.append(nodo("td", String(vuelo)), nodo("td", String(dia)), nodo("td"));
      return { fila, cumple: dia === 18 };
    });
    const etiqueta = nodo("label", trad("How many rows have dia = 18?", "¿Cuántas filas cumplen dia = 18?"));
    const cantidad = nodo("select");
    cantidad.id = "prevision-filtro-" + i;
    cantidad.add(new Option(trad("Choose", "Elige"), ""));
    const unidades = (n: number) => n + (n === 1 ? trad(" row", " fila") : trad(" rows", " filas"));
    for (let n = 0; n <= filas.length; n++) cantidad.add(new Option(unidades(n), String(n)));
    etiqueta.append(cantidad);
    const nota = nodo("p");
    nota.setAttribute("role", "status");
    escenario.append(titulo, nodo("p", caso.descripcion), tabla, etiqueta, nota);
    elemento("predicciones-filtro").append(escenario);
    function comprobar() {
      const respondida = cantidad.value !== "";
      for (const { fila, cumple } of filas) {
        fila.classList.toggle("coincide", respondida && cumple);
        fila.classList.toggle("descartada", respondida && !cumple);
        fila.cells[2].textContent = !respondida ? "—" : cumple ? trad("✓ Keep", "✓ Pasa") : trad("× Skip", "× Fuera");
      }
      nota.replaceChildren();
      if (!respondida) return;
      const total = caso.esperado.length;
      const bien = Number(cantidad.value) === total;
      mostrarVeredicto(nota, bien ? "correcto" : "revisar",
        (bien ? trad("Correct · ", "Correcto · ") : trad("Result · ", "Resultado · ")) + unidades(total),
        caso.explicacion);
    }
    cantidad.addEventListener("change", () => {
      comprobar();
      resumirFiltro();
    });
    return { comprobar, cantidad };
  });
  function resumirFiltro() {
    const total = previsiones.filter(({ cantidad }, i) => cantidad.value === String(casos[i].esperado.length)).length;
    elemento("lectura-filtro").textContent = total + trad(" of 4 predictions correct.", " de 4 predicciones correctas.");
  }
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
      mostrarVeredicto(respuesta, "revisar", trad("Adjust the query", "Ajusta la consulta"),
        trad("Write a single query. If you use a semicolon, leave it at the end.", "Escribe una sola consulta. Si usas punto y coma, déjalo al final."));
      return;
    }
    const mostrarSalida = alTerminarConsulta(boton, sql);
    boton.disabled = sql.readOnly = true;
    respuesta.textContent = trad("Opening the sample in DuckDB…", "Abriendo la muestra en DuckDB…");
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
          const detalle = nodo("li", caso.nombre + " — " + (correcto ? trad("Correct", "Correcto") : trad("Review this case", "Revisa este caso")));
          detalle.dataset.estado = correcto ? "bien" : "revisar";
          detalle.append(nodo("span", trad("Your query returns ", "Tu consulta devuelve ") + (filas.join(", ") || trad("zero rows", "cero filas")) +
            (tabla.numRows > filas.length ? "…" : "") + (correcto ? "." : trad(". We expected ", ". Esperamos ") + (esperado.join(", ") || trad("zero rows", "cero filas")) + ".")));
          resultados.append(detalle);
          if (!correcto) {
            repasar("sql");
            muestras.open = true;
            mostrarVeredicto(respuesta, "revisar", trad("Adjust the query", "Ajusta la consulta"),
              columnas.length !== 2 ? trad("Return only the flight number and the day, in that order.", "Devuelve únicamente el número de vuelo y el día, en ese orden.") : caso.pista);
            return;
          }
        }
        mostrarVeredicto(respuesta, "correcto", trad("All four checks passed", "Cuatro muestras superadas"),
          trad("Your filter selects every flight on the requested day even when the row order and number of flights change.", "Tu filtro selecciona las filas del día pedido aunque cambien el orden y la cantidad de viajes."));
        marcar("sql", true, sql.value.trim());
      } catch (error) {
        mostrarVeredicto(respuesta, "error", trad("DuckDB could not execute the SQL", "DuckDB no pudo ejecutar el SQL"), mensajeSql(error).mensaje);
      } finally {
        await motor.terminate();
      }
    } catch {
      mostrarVeredicto(respuesta, "error", trad("Could not open DuckDB", "No se pudo abrir DuckDB"), trad("Try again.", "Vuelve a intentarlo."));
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
    const pista = minA.valueAsNumber !== 23 ? trad("For A, add the minutes before midnight to the minutes after 00:00.", "Para A, suma los minutos hasta medianoche y los que pasan desde las 00:00.")
      : minB.valueAsNumber !== 18 ? trad("A is correct. Both times for B fall in the hour starting at 22:00, so subtract 10 from 28.", "A está bien. Para B, resta los minutos de los dos horarios de las 22.")
      : resta.valueAsNumber !== -5 ? trad("The durations are correct. Subtract A from B and preserve the sign of the result.", "Las duraciones están bien. Resta A a B y conserva el signo del resultado.") : "";
    mostrarVeredicto(respuestaReloj, pista ? "revisar" : "correcto",
      pista ? trad("Review the calculation", "Revisa el cálculo") : trad("Minutes verified", "Minutos comprobados"),
      pista || trad("Flight B spent 5 fewer minutes on the ground before takeoff. Use the same order, B − A, to compare the real flights in part 2.", "B tardó 5 minutos menos que A desde la salida de la puerta hasta el despegue. Usa el mismo orden, B − A, para comparar los viajes reales de la parte 2."));
  });

  const recuentos = elemento("practica-recuentos");
  const respuestaRecuentos = elemento("respuesta-recuentos");
  recuentos.addEventListener("input", () => respuestaRecuentos.replaceChildren());
  recuentos.addEventListener("submit", evento => {
    evento.preventDefault();
    const [filasNull, medidasNull, filasCero, medidasCero] = Array.from(
      recuentos.querySelectorAll("input"), campo => campo.valueAsNumber,
    );
    let pista = "";
    if (filasNull !== 2 || filasCero !== 2) {
      pista = trad("Count the rows for A and B. Does changing a cell remove a departure?", "Cuenta las filas de A y B. ¿Cambiar una celda elimina una salida?");
    } else if (medidasNull !== 1) {
      pista = trad("In the first pair, which trip has a known duration?", "En la primera pareja, ¿de qué viaje conoces la duración?");
    } else if (medidasCero !== 2) {
      pista = trad("Zero is a recorded duration. Count every known value, including zero.", "El cero es una duración registrada. Cuenta cada valor conocido, incluido el cero.");
    }
    mostrarVeredicto(respuestaRecuentos, pista ? "revisar" : "correcto",
      pista ? trad("Try again", "Vuelve a intentarlo") : trad("Both predictions verified", "Ambas predicciones comprobadas"),
      pista || trad("COUNT(*) gives 2 both times. COUNT(minutos) rises from 1 to 2. With NULL you cannot calculate B − A. For the real flights, check that both have all three durations.",
        "COUNT(*) da 2 en ambos casos. COUNT(minutos) pasa de 1 a 2. Con NULL no puedes calcular B − A. Para los vuelos reales, comprueba que ambos tengan las tres duraciones."));
  });

  const conceptos = elemento<HTMLFormElement>("prueba-conceptos");
  elemento("solucion-conceptos").append(...preguntas.map(({ correcta, opciones, explicacion }) =>
    nodo("li", opciones[correcta] + ". " + explicacion)));
  const grupos = preguntas.map(({ titulo, datos, foco, texto, opciones, correcta, explicacion, pistas }, i) => {
    const tarjeta = nodo("section");
    const encabezado = nodo("h3", titulo);
    encabezado.id = "decision-" + i;
    tarjeta.setAttribute("aria-labelledby", encabezado.id);
    const tabla = nodo("table");
    tabla.setAttribute("aria-labelledby", encabezado.id);
    const cuerpo = tabla.createTBody();
    for (const [nombre, valor] of datos) {
      const fila = cuerpo.insertRow();
      const rotulo = nodo("th", nombre);
      rotulo.scope = "row";
      fila.append(rotulo, nodo("td", valor));
    }
    const grupo = nodo("fieldset");
    grupo.append(nodo("legend", texto));
    tarjeta.append(encabezado, tabla, grupo);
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
    nota.setAttribute("role", "status");
    grupo.append(nota);
    function revisar() {
      const marcada = grupo.querySelector<HTMLInputElement>(":checked");
      if (!marcada) return false;
      const seleccion = Number(marcada.value);
      const bien = seleccion === correcta;
      const clave = cuerpo.rows[foco];
      clave.className = bien ? "coincide" : "dato-revisado";
      clave.cells[0].textContent = (bien ? "✓ " : "→ ") + datos[foco][0];
      mostrarVeredicto(nota, bien ? "correcto" : "revisar",
        bien ? trad("Correct", "Correcto") : trad("Try again", "Vuelve a intentarlo"),
        bien ? explicacion : pistas[seleccion]);
      return bien;
    }
    grupo.addEventListener("change", () => {
      elemento("respuesta-conceptos").replaceChildren();
      if (!revisar()) repasar("conceptos");
      marcar("conceptos", false);
    });
    elemento("preguntas").append(tarjeta);
    return revisar;
  });
  conceptos.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const aciertos = grupos.filter(revisar => revisar()).length;
    const completo = aciertos === preguntas.length;
    mostrarVeredicto(elemento("respuesta-conceptos"), completo ? "correcto" : "revisar",
      completo ? trad("Decisions verified", "Decisiones comprobadas") : trad("Review the explanations", "Revisa las explicaciones"),
      aciertos + trad(" of ", " de ") + preguntas.length + trad(" correct answers.", " respuestas correctas."));
    marcar("conceptos", aciertos === preguntas.length,
      preguntas.map(p => [
        p.titulo, ...p.datos.map(fila => fila.join(" · ")), p.texto, p.opciones[p.correcta], p.explicacion,
      ].join("\n")).join("\n\n"));
  });
  montarFiltroCompuesto();
  montarTest(sesion);
  sesion.recuperar();
  previsiones.forEach(prevision => prevision.comprobar());
  resumirFiltro();
  montarEditorSql(sql, boton);
  montarEditorSql(elemento("sql-fechas"), elemento("consultar-fechas"));
  montarEditorSql(elemento("sql-fases"), elemento("consultar-fases"));
  if (partes.has("sql")) respuesta.textContent = trad("Query verified in all four samples. You can run it again.", "Consulta comprobada en las cuatro muestras. Puedes volver a ejecutarla.");
  if (partes.has("conceptos")) conceptos.requestSubmit();
  else grupos.forEach(revisar => revisar());
  montarHistorial(marcar, sesion, () => repasar("historia"));
  actualizarInforme();
  void montarInvestigacion(marcar, sesion, () => repasar("vuelos")).then(() => {
    const destino = location.hash.slice(1);
    if (destino === "prueba-fin" || destino === "interpretar") {
      const ancla = elemento(destino);
      const visible = ancla.hidden ? elemento("prueba-vuelos") : ancla;
      visible.scrollIntoView();
      visible.focus({ preventScroll: true });
    }
  });
}

function montarHistorial(marcar: Marcar, sesion: Sesion, repasar: () => void) {
  const selector = elemento<HTMLSelectElement>("version-reto");
  const historial = grabacion.versiones;

  const respuesta = elemento("respuesta-historia");
  const campos = ["id-cambio", "antes-lago", "ahora-lago", "id-estable", "total-antes", "total-ahora"].map((id) => elemento<HTMLInputElement>(id));
  function mostrar() {
    const version = Number(selector.value) as 2 | 3;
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
  const alcance = elemento<HTMLSelectElement>("alcance-reto");
  function cotejar() {
    const porMes = ["mes", "ambos"].includes(alcance.value);
    const porVuelo = ["vuelo", "ambos"].includes(alcance.value);
    const seleccion = Boolean(alcance.value);
    const lectura = elemento("lectura-alcance");
    lectura.replaceChildren();
    const cambio = elemento("lectura-cambio");
    cambio.replaceChildren();
    let incluidas = 0;
    elemento("pares-historia").replaceChildren(...historial[2].tabla.filas.map(([id, mes, vuelo, antes]) => {
      const fila = nodo("tr");
      const ahora = leer(3, Number(id));
      const entra = (!porMes || mes === "2026-09") && (!porVuelo || vuelo === "DL752");
      const marca = nodo("td", "—");
      if (seleccion) {
        if (entra) incluidas++;
        fila.className = entra ? "coincide" : "descartada";
        marca.textContent = entra ? trad("✓ Add", "✓ Suma") : trad("× Skip", "× Fuera");
      }
      fila.append(nodo("th", String(id)), nodo("td", String(vuelo)), nodo("td", String(mes).slice(5)),
        nodo("td", String(antes)), nodo("td", String(ahora)), marca);
      if (Number(id) === campos[0].valueAsNumber) {
        const distinto = antes !== ahora;
        fila.cells[3].className = fila.cells[4].className = "dato-revisado";
        mostrarVeredicto(cambio, distinto ? "correcto" : "revisar",
          "ID " + id + " · " + antes + " → " + ahora + " min",
          distinto ? trad("This departure changed. Read V2 first, then V3.", "Esta salida cambió. Lee primero V2 y después V3.") :
            trad("Both versions show the same time. Look for different values.", "Las dos versiones muestran los mismos minutos. Busca valores distintos."));
      }
      return fila;
    }));
    if (campos[0].value && !cambio.hasChildNodes()) {
      mostrarVeredicto(cambio, "revisar", trad("Unknown ID", "ID desconocido"),
        trad("Choose an ID from the first column.", "Elige un ID de la primera columna."));
    }
    if (!seleccion) return;
    const pista = !porMes && !porVuelo ? trad("This includes August and other flights.", "Has incluido agosto y otros vuelos.")
      : !porMes ? trad("ID 5 is in August. Check the month too.", "El ID 5 es de agosto. Filtra también por mes.")
      : !porVuelo ? trad("ID 2 belongs to DL810. Check the flight number too.", "El ID 2 corresponde al DL810. Filtra también por vuelo.")
      : trad("Only September DL752 departures remain in the sum. Add V2 and V3 separately.", "Solo suman los DL752 de septiembre. Suma por separado V2 y V3.");
    mostrarVeredicto(lectura, porMes && porVuelo ? "correcto" : "revisar",
      incluidas + trad(" departures selected", " salidas seleccionadas"), pista);
  }
  alcance.addEventListener("change", cotejar);
  campos[0].addEventListener("input", cotejar);
  cotejar();
  function sumar(version: 2 | 3) {
    return historial[version].tabla.filas.reduce((total, f) =>
      f[1] === "2026-09" && f[2] === "DL752" ? total + Number(f[3]) : total, 0);
  }
  const ids = historial[2].tabla.filas.map(([id]) => Number(id));
  const corregido = ids.find(id => leer(3, id) !== undefined && leer(2, id) !== leer(3, id));
  const sinCambios = ids.find(id => leer(2, id) === leer(3, id));
  if (corregido !== undefined && sinCambios !== undefined) {
    elemento("solucion-cambio").textContent = (ingles ? `ID ${corregido} went from ${leer(2, corregido)} to ${leer(3, corregido)} minutes. In contrast, ID ${sinCambios} stayed at ${leer(2, sinCambios)} minutes.` : `El ID ${corregido} pasó de ${leer(2, corregido)} a ${leer(3, corregido)} minutos. El ID ${sinCambios}, por ejemplo, mantuvo ${leer(2, sinCambios)} minutos.`);
  }
  elemento("solucion-totales").textContent = (ingles ? `Adding only the DL752 departures in September gives ${sumar(2)} minutes in snapshot 2 and ${sumar(3)} minutes in snapshot 3.` : `Al sumar solo las salidas del DL752 de septiembre obtienes ${sumar(2)} minutos en el snapshot 2 y ${sumar(3)} minutos en el snapshot 3.`);
  const form = elemento<HTMLFormElement>("prueba-historia");
  form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const [id, antes, ahora, estable, previo, actual] = campos.map((campo) => campo.valueAsNumber);
    let pista = "";
    if (leer(2, id) === leer(3, id)) pista = trad("Find an ID whose ground time changed between snapshots 2 and 3.", "Busca un ID que tenga minutos distintos entre la versión 2 y la 3.");
    else if (antes !== leer(2, id) || ahora !== leer(3, id)) pista = trad("You found the right row. Compare its minutes in the previous and current snapshots.", "Has encontrado el registro. Compara los minutos de ese ID en el orden anterior y actual.");
    else if (leer(2, estable) === undefined || leer(2, estable) !== leer(3, estable)) pista = trad("You found the correction. Now find an ID whose minutes stayed the same.", "La corrección es correcta. Busca otro ID que conserve sus minutos.");
    else if (previo !== sumar(2) || actual !== sumar(3)) pista = trad("Keep only rows for month 2026-09 and flight DL752. Add up the minutes separately for each snapshot.", "Filtra las filas que cumplen a la vez mes 2026-09 y vuelo DL752. Suma sus minutos por separado en cada versión.");
    const resumen = trad("ID ", "El ID ") + id + trad(" went from ", " pasó de ") + antes + trad(" to ", " a ") + ahora + trad(" minutes. ID ", " minutos. El ID ") + estable +
      trad(" stayed at ", " conserva sus ") + leer(2, estable) + trad(" minutes. Reading the earlier snapshot lets you reproduce the report without undoing the correction.", " minutos. Consultar el snapshot anterior permite repetir el informe sin deshacer la corrección.") +
      trad("\nDL752 in September · ", "\nDL752 de septiembre · ") + previo + trad(" min in snapshot 2 and ", " min en el snapshot 2 y ") + actual + trad(" min in snapshot 3.", " min en el snapshot 3.");
    if (pista) repasar();
    marcar("historia", !pista, resumen);
    mostrarVeredicto(respuesta, pista ? "revisar" : "correcto",
      pista ? trad("Review the snapshots", "Revisa los snapshots") : trad("Change verified", "Cambio reconstruido"), pista || resumen);
  });
  if (sesion.estado.partes.historia) form.requestSubmit();
}
