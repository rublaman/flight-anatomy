import { trad } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { mostrarVeredicto } from "../../ui/veredicto";
import type { Sesion } from "./progreso";

const preguntas = [
  {
    tema: "DuckDB",
    texto: trad("You open the guide on your laptop and count September departures. Where does this site calculate the answer?", "Abres la guía en tu portátil y cuentas las salidas de septiembre. ¿Dónde calcula esta web el resultado?"),
    opciones: [
      trad("On the hosting server", "En el servidor web"),
      trad("Inside your web browser", "En tu navegador web"),
      trad("At the data provider", "En servidores de BTS"),
    ],
    correcta: 1,
    motivo: trad("The site downloads the data. DuckDB runs in your browser, so you can change the question and calculate a new answer there.", "La web descarga los datos. DuckDB se ejecuta en tu navegador, así que puedes cambiar la pregunta y calcular allí el nuevo resultado."),
    capitulo: "por-que-duckdb",
    repaso: trad("Count departures in the browser", "Contar salidas en el navegador"),
  },
  {
    tema: "DuckLake",
    texto: trad("A folder contains the original DL752 record and a correction for the same departure. Which source would you use to count each trip once in today's report?", "En una carpeta están el registro original del DL752 y una corrección de la misma salida. ¿Qué consultarías para contar cada viaje una sola vez en el informe de hoy?"),
    opciones: [
      trad("The current table version", "La versión vigente de la tabla"),
      trad("The entire file collection", "Todos los archivos de la carpeta"),
      trad("The latest file alone", "El archivo con la última corrección"),
    ],
    correcta: 0,
    motivo: trad("The catalog identifies the records that belong together today. Reading every file can count the same trip twice. Reading just the correction can miss other trips.", "El catálogo indica qué registros forman la tabla actual. Leer toda la carpeta puede duplicar un viaje. Leer solo la corrección puede dejar fuera los demás."),
    capitulo: "ducklake",
    repaso: trad("Follow a flight correction", "Seguir una corrección del DL752"),
  },
  {
    tema: "DuckDB",
    texto: trad("Six sales across two stores add up to €33. Each manager wants to know how much their own store sold. How would you organize the calculation?", "Seis ventas de dos tiendas suman 33 €. Cada responsable quiere saber cuánto vendió su tienda. ¿Cómo organizarías el cálculo?"),
    opciones: [
      trad("Split the total equally", "Repartir el total por igual"),
      trad("Average each store’s sales", "Calcular la media por tienda"),
      trad("Sum each store’s sales", "Sumar las ventas por tienda"),
    ],
    correcta: 2,
    motivo: trad("Group the sales by store and add the amounts in each group. Store A sold €24 and store B sold €9. Together they account for all €33.", "Agrupa las ventas por tienda y suma los importes de cada grupo. La tienda A vendió 24 € y la B, 9 €. Juntas suman los 33 €."),
    capitulo: "esquema-motor",
    repaso: trad("Switch from one total to two", "Pasar del total a la suma por tienda"),
  },
  {
    tema: "DuckLake",
    texto: trad("In the guide’s test copy, you change the ground time from 105 to 85 minutes. You spot a mistake and cancel the change before confirming it. What will a colleague see when they open the table?", "En la copia de prueba cambias la espera de 105 a 85 minutos. Detectas un error y cancelas el cambio antes de confirmarlo. ¿Qué verá una compañera al abrir la tabla?"),
    opciones: [
      trad("The proposed 85 minutes", "Los 85 minutos propuestos"),
      trad("Both times listed together", "Los dos tiempos juntos"),
      trad("The original 105 minutes", "Los 105 minutos originales"),
    ],
    correcta: 2,
    motivo: trad("The correction was cancelled. The published value in the test copy is still 105 minutes. Try confirming the change to see when 85 becomes visible.", "Al cancelar la corrección, la copia conserva los 105 minutos. Prueba a confirmar el cambio en la guía para ver cuándo aparecen los 85."),
    capitulo: "esquema-lago",
    repaso: trad("Compare confirming and cancelling", "Comparar la escritura y la cancelación"),
  },
  {
    tema: "DuckDB",
    texto: trad("Your query returns 322 minutes from gate to gate for flight A and 419 for B. Which headline can you support with these two numbers?", "Tu consulta devuelve 322 minutos de puerta a puerta para A y 419 para B. ¿Qué titular puedes defender con esas dos cifras?"),
    opciones: [
      trad("B took 97 minutes longer", "B duró 97 minutos más"),
      trad("B arrived 97 minutes late", "B llegó 97 minutos tarde"),
      trad("B departed 97 minutes late", "B salió 97 minutos tarde"),
    ],
    correcta: 0,
    motivo: trad("419 − 322 compares two travel times. To measure a delay, compare the actual time with the schedule. B arrived 49 minutes late.", "419 − 322 compara dos duraciones. Para medir un retraso hay que consultar el horario previsto. En el caso real, B llegó 49 minutos tarde."),
    capitulo: "practicas",
    repaso: trad("Investigate the 97 minutes", "Investigar los 97 minutos"),
  },
  {
    tema: "DuckLake",
    texto: trad("It’s December 19. You must still be able to recreate the December 10 report and read today’s figures. Which policy in the simulation meets both needs?", "Es 19 de diciembre. Necesitas poder repetir el informe del día 10 y consultar las cifras actuales. ¿Qué opción de la simulación permite hacer ambas cosas?"),
    opciones: [
      trad("Keep only today’s version", "Guardar solo la versión actual"),
      trad("Keep fourteen days’ history", "Guardar catorce días de historial"),
      trad("Keep seven days’ history", "Guardar siete días de historial"),
    ],
    correcta: 1,
    motivo: trad("Seven days takes you back to December 12. Fourteen days includes December 10 and keeps the version used for that report available.", "Con siete días, el historial empieza el 12 de diciembre. Con catorce, también se conserva la versión que se usó para el informe del día 10."),
    capitulo: "m6",
    repaso: trad("Try both retention periods", "Probar los dos plazos de conservación"),
  },
] as const;

export function montarTest({ estado, guardar }: Sesion) {
  const form = elemento<HTMLFormElement>("test-motores");
  const lista = elemento("items-test");
  const nota = elemento("nota-test");
  const acciones = elemento("acciones-test");
  const corregir = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
  const grupos = preguntas.map((pregunta, i) => {
    const tarjeta = nodo("section");
    const grupo = nodo("fieldset");
    const titulo = nodo("legend");
    titulo.append(nodo("span", (i + 1) + " · " + pregunta.tema), pregunta.texto);
    grupo.append(titulo);
    const nombre = "test-guia-" + i;
    const opciones = pregunta.opciones.map((texto, j) => {
      const radio = nodo("input");
      radio.type = "radio";
      radio.name = nombre;
      radio.value = String(j);
      radio.required = true;
      radio.checked = estado.campos[nombre] === radio.value;
      const etiqueta = nodo("label");
      etiqueta.append(radio, texto);
      return etiqueta;
    });
    const respuestas = nodo("div", "", "opciones-test");
    const inicio = estado.ordenTest ?? 0;
    respuestas.append(...opciones.slice(inicio), ...opciones.slice(0, inicio));
    grupo.append(respuestas);
    const detalle = nodo("div");
    tarjeta.append(grupo, detalle);
    lista.append(tarjeta);
    return { grupo, detalle, nombre, respuestas };
  });

  function evaluar() {
    const puntos = { DuckDB: 0, DuckLake: 0 };
    grupos.forEach(({ grupo, detalle }, i) => {
      const pregunta = preguntas[i];
      const eleccion = grupo.querySelector<HTMLInputElement>(":checked");
      const bien = eleccion?.value === String(pregunta.correcta);
      const tema = pregunta.tema;
      if (bien) puntos[tema]++;
      grupo.disabled = true;
      mostrarVeredicto(detalle, bien ? "correcto" : "revisar",
        (bien ? trad("Correct · ", "Correcto · ") : trad("Answer · ", "Respuesta · ")) + pregunta.opciones[pregunta.correcta], pregunta.motivo);
      const fuente = nodo("a", pregunta.repaso);
      fuente.href = import.meta.env.BASE_URL + "tecnologia/#" + pregunta.capitulo;
      detalle.append(fuente);
    });
    nota.textContent = (puntos.DuckDB + puntos.DuckLake) + "/6 · DuckDB " + puntos.DuckDB + "/3 · DuckLake " + puntos.DuckLake + "/3";
    acciones.hidden = false;
    corregir.hidden = true;
  }
  form.addEventListener("submit", evento => {
    evento.preventDefault();
    evaluar();
    estado.testGuiaCorregido = true;
    guardar();
    nota.focus();
  });
  acciones.querySelector("button")!.addEventListener("click", () => {
    grupos.forEach(({ grupo, detalle, nombre, respuestas }) => {
      delete estado.campos[nombre];
      grupo.disabled = false;
      grupo.querySelectorAll("input").forEach(radio => radio.checked = false);
      detalle.replaceChildren();
      respuestas.append(respuestas.firstElementChild!);
    });
    estado.ordenTest = ((estado.ordenTest ?? 0) + 1) % 3;
    estado.testGuiaCorregido = false;
    guardar();
    nota.replaceChildren();
    acciones.hidden = true;
    corregir.hidden = false;
    lista.querySelector("input")!.focus();
  });
  if (estado.testGuiaCorregido && grupos.every(({ nombre }) => estado.campos[nombre] !== undefined)) evaluar();
}
