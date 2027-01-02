import { trad, ingles } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { vuelos } from "../../vuelos/dl752";
import { minutos, reloj } from "../../vuelos/rastro";
import { tablaLaboratorio } from "../../ui/tabla";
import { alTerminarConsulta, mensajeSql, montarEditorSql } from "../../duckdb/editor-sql";
import par from "../../sql/guia/guia-par.sql?raw";
import cobertura from "../../sql/guia/guia-cobertura.sql?raw";
import contar from "../../sql/inicio/inicio-contar.sql?raw";
import muestra from "../../sql/inicio/inicio-muestra.sql?raw";

const horarios = [
  ["2026-09-18", "2116", "2129"],
  ["2026-09-25", "2033", "2218"],
];
const posiciones = [[2255.72, 40.639858, -73.782440, "ground"], [2257.18, 40.639848, -73.782447, "ground"]];
const fuentes = [
  {
    titulo: trad("One scheduled operation per row", "Una operación prevista por fila"),
    pregunta: trad("BTS compresses the monthly CSV into a ZIP. Commas separate values. What time did DL752 leave the gate on Sep 25? Look for DepTime.", "BTS comprime el CSV mensual en un ZIP. Las comas separan los valores. ¿A qué hora salió el DL752 de la puerta el día 25? Busca DepTime."),
    opciones: ["20:20", "20:33", "22:18"],
    respuestas: [
      trad("Look at the last two digits of 2033. They indicate the minutes.", "Fíjate en las dos últimas cifras de 2033. Indican los minutos."),
      trad("Correct. It departed at 20:33 and took off at 22:18. It spent 1 hour and 45 minutes on the ground.", "Exacto. Salió a las 20:33 y despegó a las 22:18. Pasó 1 hora y 45 minutos en tierra."),
      trad("22:18 is takeoff (WheelsOff). For gate departure, look for DepTime.", "22:18 es el despegue (WheelsOff). Para la salida de la puerta, busca DepTime."),
    ],
    autor: trad("Bureau of Transportation Statistics · Download ZIP", "Bureau of Transportation Statistics · Descargar ZIP"),
    url: "https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_2026_9.zip",
    columnas: ["FlightDate", "DepTime", "WheelsOff"],
    campos: [trad("Departure date at JFK", "Fecha de salida en JFK"), trad("Gate departure, local time", "Salida de la puerta, hora local"), trad("Takeoff, local time", "Despegue, hora local")],
    filas: horarios,
  },
  {
    titulo: trad("One report per row", "Un parte por fila"),
    pregunta: trad("This CSV contains the JFK report from 01:51 UTC, 27 minutes before takeoff. What wind gust speed was recorded?", "Este CSV contiene el parte de JFK de las 01:51 UTC, 27 minutos antes del despegue. ¿Qué velocidad alcanzaron las rachas?"),
    opciones: [trad("26 knots", "26 nudos"), trad("38 knots", "38 nudos"), trad("No data", "Sin dato")],
    respuestas: [
      trad("26 is the wind speed in sknt. Look for gusts in the gust field.", "26 es la velocidad del viento en sknt. Busca las rachas en gust."),
      trad("Correct. gust indicates wind gusts of 38 knots. The code −RA indicates light rain.", "Exacto. gust indica rachas de 38 nudos. El código −RA indica lluvia ligera."),
      trad("The gust field does have a value. It's between sknt and wxcodes.", "El campo gust sí tiene un valor. Está entre sknt y wxcodes."),
    ],
    autor: "Iowa Environmental Mesonet (IEM)",
    url: "https://mesonet.agron.iastate.edu/request/download.phtml",
    columnas: ["station", "valid", "sknt", "gust", "wxcodes"],
    campos: [trad("Airport station", "Estación del aeropuerto"), trad("Date and time in UTC", "Fecha y hora en UTC"), trad("Wind in knots", "Viento en nudos"), trad("Gusts in knots", "Rachas en nudos"), trad("Observed phenomenon (−RA indicates light rain)", "Fenómeno observado (−RA indica lluvia ligera)")],
    filas: [["JFK", "2026-09-26 01:51", "26.00", "38.00", "-RA"]],
  },
  {
    titulo: trad("One position per trace entry", "Una posición por registro de la traza"),
    pregunta: trad("In this JSON excerpt, trace contains two aircraft positions at JFK. What can you conclude from these two records?", "En este extracto JSON, trace contiene dos posiciones del avión en JFK. ¿Qué puedes afirmar a partir de esos dos registros?"),
    opciones: [trad("It was on the ground", "Estaba en tierra"), trad("It was in the air", "Estaba en el aire"), trad("It waited 105 min", "Esperó 105 min")],
    respuestas: [
      trad("Correct. Both records show the plane on the ground. They tell us only about those two moments.", "Exacto. Ambos registros indican ground. Solo describen esos dos instantes."),
      trad("The ground state indicates the aircraft was on the ground at both times.", "El estado ground indica que el avión estaba en tierra en ambos instantes."),
      trad("The samples are less than two seconds apart. You need the BTS timestamps to measure the full 105 minutes.", "Las muestras están separadas por menos de dos segundos. Para medir los 105 minutos hacen falta los horarios de BTS."),
    ],
    autor: trad("ADS-B historical file from adsb.lol", "Archivo histórico de adsb.lol"),
    url: "https://www.adsb.lol/docs/open-data/historical",
    columnas: [trad("Seconds", "Segundos"), trad("Latitude", "Latitud"), trad("Longitude", "Longitud"), trad("Status", "Estado")],
    campos: [trad("Seconds since timestamp, start of UTC day", "Segundos desde timestamp, el inicio del día UTC"), trad("Latitude in degrees", "Latitud en grados"), trad("Longitude in degrees", "Longitud en grados"), trad("ground indicates it was on the ground", "ground indica que estaba en tierra")],
    filas: posiciones,
    json: `{
  "r": "N833MH",
  "timestamp": 1790380800,
  "trace": [
    ${posiciones.map(p => JSON.stringify(p)).join(",\n    ")}
  ]
}`,
  },
];

function opciones(id: string, elegir: (indice: number) => void) {
  const botones = elemento(id).querySelectorAll("button");
  botones.forEach((boton, i) => boton.addEventListener("click", () => {
    botones.forEach(b => b.setAttribute("aria-pressed", String(b === boton)));
    elegir(i);
  }));
}

let fuente = 0;
let vista = 0;
const elecciones = new Map<number, number>();
function preguntar() {
  const f = fuentes[fuente];
  const respuestas = elemento("respuestas-raw");
  respuestas.replaceChildren(...f.opciones.map((texto, i) => {
    const boton = nodo("button", texto);
    boton.setAttribute("aria-pressed", String(elecciones.get(fuente) === i));
    return boton;
  }));
  const aviso = elemento("respuesta-raw");
  const elegida = elecciones.get(fuente);
  aviso.textContent = elegida === undefined ? "" : f.respuestas[elegida];
  opciones("respuestas-raw", i => {
    elecciones.set(fuente, i);
    aviso.textContent = f.respuestas[i];
  });
}
function explorar() {
  const f = fuentes[fuente];
  elemento("archivo-raw").textContent = f.titulo;
  elemento("pregunta-raw").textContent = f.pregunta;
  const enlace = elemento<HTMLAnchorElement>("origen-raw");
  enlace.href = f.url;
  enlace.textContent = f.autor;
  elemento("licencia-raw").hidden = !f.json;
  const contenido = elemento("contenido-raw");
  if (vista === 0) {
    const pre = nodo("pre", f.json ?? [f.columnas, ...f.filas].map(fila => fila.join(",")).join("\n"));
    pre.tabIndex = 0;
    contenido.replaceChildren(pre);
  } else if (vista === 1) {
    contenido.replaceChildren(tablaLaboratorio(f, f.titulo));
  } else {
    const campos = nodo("dl");
    f.columnas.forEach((c, i) => campos.append(nodo("dt", c), nodo("dd", f.campos[i])));
    if (f.json) campos.prepend(nodo("dt", "r"), nodo("dd", trad("Aircraft registration", "Matrícula del avión")));
    contenido.replaceChildren(campos);
  }
}
opciones("fuentes-raw", i => { fuente = i; explorar(); preguntar(); });
opciones("vistas-raw", i => { vista = i; explorar(); });
explorar();
preguntar();

const duraciones = vuelos.map(v => minutos(v.tiempos, 0));
function recorrido(i: number) {
  const { tiempos } = vuelos[i];
  const local = reloj(tiempos[0], 0, false).hora;
  const utc = reloj(tiempos[0], 0, true);
  const despegue = reloj(tiempos[1], 1, true).hora;
  const pasos = [
    [trad("BTS file", "Archivo BTS"), horarios[i][1], trad("DepTime stores the hour and minutes together.", "DepTime guarda la hora y los minutos juntos.")],
    [trad("JFK time", "Hora de JFK"), local, trad("The last two digits are the minutes.", "Los dos últimos dígitos son los minutos.")],
    [trad("UTC time", "Hora UTC"), utc.hora, trad("It's already September ", "Ya es día ") + utc.dia + trad(" in UTC. We use the same clock at both airports.", " en UTC. Usamos el mismo reloj para ambos aeropuertos.")],
    [trad("Until takeoff", "Hasta despegar"), duraciones[i] + " min", trad("From ", "De ") + utc.hora + trad(" to ", " a ") + despegue + trad(" UTC. Subtract departure time from takeoff time.", " UTC. Restamos la hora de salida a la de despegue.")],
  ];
  elemento("ruta-dato").replaceChildren(...pasos.map(([titulo, valor, texto]) => {
    const paso = nodo("li", titulo);
    paso.append(nodo("strong", valor), nodo("span", texto));
    return paso;
  }));
  elemento("grafico-jfk").replaceChildren(...vuelos.map(({ dia }, j) => {
    const fila = nodo("div", dia + trad(" Sep", " sept"), j ? "marca-b" : "marca-a");
    if (i === j) fila.setAttribute("aria-current", "true");
    const barra = nodo("span");
    barra.style.width = 100 * duraciones[j] / Math.max(...duraciones) + "%";
    fila.append(barra, nodo("strong", duraciones[j] + " min"));
    return fila;
  }));
  const [a, b] = duraciones;
  elemento("conclusion-jfk").textContent = (ingles ? `On September 25, the aircraft spent ${b} − ${a} = ${b - a} minutes more at JFK. The bars only measure time from gate to takeoff.` : `El día 25 el avión pasó ${b} − ${a} = ${b - a} minutos más en JFK. Las barras solo miden el tiempo desde la puerta hasta el despegue.`);
  elemento("volver-reloj").onclick = () => {
    const control = elemento<HTMLInputElement>("minutero");
    control.value = String(duraciones[i]);
    control.dispatchEvent(new Event("input"));
  };
}
opciones("dias-raw", recorrido);
recorrido(1);

const ejemplos = [
  [contar, trad("Before you run the query, does every departure have a recorded time at JFK? COUNT(*) counts rows. COUNT(tierra_salida_us) counts recorded times from gate departure to takeoff.", "Antes de ejecutar, ¿crees que todas las salidas tienen un tiempo registrado en JFK? COUNT(*) cuenta filas. COUNT(tierra_salida_us) cuenta duraciones desde la puerta hasta el despegue."), trad("View five rows", "Ver cinco filas")],
  [muestra, trad("ORDER BY sorts the departures and LIMIT 5 shows only the first five. Change 5 to 3 and run again.", "ORDER BY ordena las salidas y LIMIT 5 muestra solo las cinco primeras. Cambia el 5 por un 3 y vuelve a ejecutar."), trad("Compare counts by status", "Comparar recuentos por estado")],
  [cobertura, trad("GROUP BY groups flights by status. COUNT(*) counts every row. COUNT(tierra_salida_us) counts only flights with a recorded ground time at JFK.", "GROUP BY separa las operaciones por estado. COUNT(*) cuenta todas las filas y COUNT(tierra_salida_us) solo las que tienen duración en JFK."), trad("Measure the two DL752 flights", "Medir los dos DL752")],
  [par, trad("Which rows are the two Fridays? WHERE filters by airline, flight number and date. Divide by 60 million to convert microseconds to minutes.", "¿Qué filas corresponden a los dos viernes? WHERE filtra por compañía, número de vuelo y fecha. Divide entre 60 millones para pasar de microsegundos a minutos."), ""],
];
const editor = elemento<HTMLTextAreaElement>("sql-inicio");
const selector = elemento<HTMLSelectElement>("ejemplo-inicio");
const ejecutar = elemento<HTMLButtonElement>("ejecutar-inicio");
const restaurar = elemento<HTMLButtonElement>("restaurar-inicio");
const estado = elemento("estado-inicio");
const resultado = elemento("resultado-inicio");
const siguiente = elemento<HTMLButtonElement>("siguiente-inicio");
const resaltar = montarEditorSql(editor, ejecutar);
// Cambiar el idioma recarga la página. Recuperar una sola vez el estado
// de esta entrada del historial, sin guardar consultas en localStorage.
const minutero = elemento<HTMLInputElement>("minutero");
const previo = history.state?.inicio;
const borradores = new Map<number, string>(previo?.borradores);
if (previo) {
  selector.selectedIndex = previo.ejemplo;
  minutero.value = previo.minuto;
  history.replaceState({ ...history.state, inicio: undefined }, "");
}
elemento("idioma").addEventListener("click", () => {
  const inicio = { borradores, ejemplo: selector.selectedIndex, minuto: minutero.value };
  history.replaceState({ ...history.state, inicio }, "");
});
function limpiar() {
  estado.textContent = "";
  resultado.replaceChildren();
  siguiente.hidden = true;
}
function cargar() {
  const [sql, ayuda] = ejemplos[selector.selectedIndex];
  editor.value = borradores.get(selector.selectedIndex) ?? sql.trim();
  editor.rows = Math.max(4, editor.value.split("\n").length + 1);
  resaltar();
  elemento("ayuda-inicio").textContent = ayuda;
  limpiar();
}
selector.onchange = cargar;
editor.oninput = () => {
  borradores.set(selector.selectedIndex, editor.value);
  limpiar();
};
restaurar.onclick = () => {
  borradores.delete(selector.selectedIndex);
  cargar();
  editor.focus();
};
siguiente.onclick = () => {
  selector.selectedIndex++;
  cargar();
  selector.focus();
};
cargar();

let datos: Awaited<ReturnType<typeof import("../../vuelos/datos").abrirDatos>> | undefined;
ejecutar.onclick = async () => {
  limpiar();
  const sql = editor.value.trim().replace(/;$/, "");
  if (!sql || sql.includes(";")) {
    estado.textContent = trad("Write a single SELECT query or restore the example.", "Escribe una sola consulta SELECT o restaura el ejemplo.");
    return;
  }
  const terminar = alTerminarConsulta(ejecutar, editor);
  let finVisible = resultado;
  ejecutar.disabled = selector.disabled = restaurar.disabled = editor.readOnly = true;
  estado.textContent = datos ? trad("Querying September…", "Consultando septiembre…") : trad("Starting DuckDB and verifying the September file…", "Iniciando DuckDB y verificando el archivo de septiembre…");
  try {
    datos ??= await (await import("../../vuelos/datos")).abrirDatos({ mes: "2026-09", carpeta: "" });
    const tabla = await datos.lectura(sql);
    const columnas = tabla.schema.fields.map(c => c.name);
    const filas = tabla.toArray().map(f => columnas.map(c => f[c]));
    estado.textContent = filas.length > 10 ? trad("We show the first 10 rows.", "Mostramos las primeras 10 filas.") : trad("Query executed in your browser.", "Consulta ejecutada en tu navegador.");
    resultado.append(tablaLaboratorio({ columnas, filas: filas.slice(0, 10) }, trad("DuckDB result", "Resultado de DuckDB")));
    const [original, , paso] = ejemplos[selector.selectedIndex];
    // Los textarea normalizan los saltos de línea, también si Git descargó CRLF.
    if (sql === original.trim().replaceAll("\r\n", "\n").replace(/;$/, "")) {
      if (original === contar) {
        const [previstas, medidas] = filas[0];
        const { cancelados, desviados, vuelos_comparables } = datos.manifiesto.recuentos;
        estado.textContent = ingles
          ? `Of ${previstas} scheduled departures, ${medidas} have a time at JFK. Counting the column skips missing values (NULL) but includes zero minutes.`
          : `De ${previstas} salidas previstas, ${medidas} tienen duración en JFK. COUNT sobre la columna omite los valores ausentes (NULL) y sí cuenta los ceros.`;
        const nota = nodo("p", ingles
          ? `The file includes ${cancelados} cancellations and ${desviados} diversion with no time at JFK. The manifest also lists ${vuelos_comparables} comparable flights. That check requires all three phases to be valid (ok).`
          : `El archivo conserva ${cancelados} cancelaciones y ${desviados} desvío sin duración en JFK. El manifiesto también registra ${vuelos_comparables} vuelos comparables. Esa comprobación exige los tres tramos válidos (ok).`);
        const enlace = nodo("a", trad("Check coverage", "Comprobar la cobertura"));
        enlace.href = import.meta.env.BASE_URL + "arquitectura/#cobertura";
        nota.append(" ", enlace);
        resultado.append(nota);
      }
      if (original === muestra) estado.textContent = trad("Each row represents one scheduled departure. LIMIT restricts the number of rows you see without changing the file.", "Cada fila es una salida. LIMIT acorta el resultado y conserva el archivo completo.");
      if (original === cobertura) {
        const operaciones = filas.reduce((n, fila) => n + Number(fila[1]), 0);
        const medidas = filas.reduce((n, fila) => n + Number(fila[2]), 0);
        estado.textContent = ingles
          ? `Compare the last two columns. Of ${operaciones} scheduled departures, ${medidas} have recorded times. The gap of ${operaciones - medidas} comes from cancellations and diversions.`
          : `Compara las dos últimas columnas. Hay ${medidas} duraciones para ${operaciones} salidas previstas. Las ${operaciones - medidas} que faltan corresponden a cancelaciones y desvíos.`;
      }
      if (original === par && filas.length === 2) {
        const [a, b] = filas.map(fila => Number(fila[1]));
        finVisible = elemento("pregunta-versiones");
        estado.textContent = ingles
          ? `From gate to takeoff on September 25, the plane spent ${b} − ${a} = ${b - a} more minutes at JFK. How much of the 97-minute difference does that leave?`
          : `De la puerta al despegue, el día 25 tardó ${b} − ${a} = ${b - a} minutos más en JFK. ¿Cuántos de los 97 minutos quedan por explicar?`;
      }
    }
    siguiente.textContent = paso;
    siguiente.hidden = !paso;
    if (paso) finVisible = siguiente;
  } catch (error) {
    estado.textContent = datos ? mensajeSql(error, "vista-previa").mensaje : trad("Couldn’t load the September data. Check your connection and try again.", "No se pudo abrir septiembre. Comprueba la conexión y vuelve a ejecutar.");
    const detalle = nodo("details");
    detalle.append(nodo("summary", trad("View DuckDB diagnostics", "Ver el diagnóstico de DuckDB")), nodo("pre", String(error)));
    resultado.append(detalle);
  } finally {
    ejecutar.disabled = selector.disabled = restaurar.disabled = editor.readOnly = false;
    terminar(finVisible);
  }
};
