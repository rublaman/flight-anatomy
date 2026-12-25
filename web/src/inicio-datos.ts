import { elemento, nodo } from "./formato";
import { vuelos } from "./dl752";
import { minutos, reloj } from "./rastro";
import { tablaLaboratorio } from "./tabla";
import par from "./sql/guia-par.sql?raw";
import cobertura from "./sql/guia-cobertura.sql?raw";
import contar from "./sql/inicio-contar.sql?raw";
import muestra from "./sql/inicio-muestra.sql?raw";

const horarios = [
  ["2026-09-18", "2116", "2129"],
  ["2026-09-25", "2033", "2218"],
];
const posiciones = [[2255.72, 40.639858, -73.782440, "ground"], [2257.18, 40.639848, -73.782447, "ground"]];
const fuentes = [
  {
    titulo: "Un viaje por fila · ZIP con CSV",
    pregunta: "El BTS comprime el archivo mensual en un ZIP. Dentro, las comas separan los valores del CSV. Estas dos filas corresponden al DL752. ¿Qué hora representa 2033 en la columna DepTime?",
    autor: "Bureau of Transportation Statistics · Descargar ZIP",
    url: "https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_2026_9.zip",
    columnas: ["FlightDate", "DepTime", "WheelsOff"],
    campos: ["Fecha de salida en JFK", "Salida de la puerta, hora local", "Despegue, hora local"],
    filas: horarios,
  },
  {
    titulo: "Un parte por fila · CSV",
    pregunta: "El parte de JFK de las 01:51 UTC se registró 27 minutos antes del despegue. ¿Qué rachas había? Busca gust. El parte describe el tiempo, pero por sí solo no explica la espera.",
    autor: "Iowa Environmental Mesonet (IEM)",
    url: "https://mesonet.agron.iastate.edu/request/download.phtml",
    columnas: ["station", "valid", "sknt", "gust", "wxcodes"],
    campos: ["Estación del aeropuerto", "Fecha y hora en UTC", "Viento en nudos", "Rachas en nudos", "Fenómeno observado (−RA indica lluvia ligera)"],
    filas: [["JFK", "2026-09-26 01:51", "26.00", "38.00", "-RA"]],
  },
  {
    titulo: "Una lista de posiciones · JSON",
    pregunta: "En JSON, cada nombre se asocia a un valor. Aquí trace contiene una lista de posiciones del día 25 en JFK. Compara las coordenadas. Dos puntos cercanos no bastan para reconstruir toda la espera.",
    autor: "Archivo histórico de adsb.lol",
    url: "https://www.adsb.lol/docs/open-data/historical",
    columnas: ["Segundos", "Latitud", "Longitud", "Estado"],
    campos: ["Segundos desde timestamp, el inicio del día UTC", "Latitud en grados", "Longitud en grados", "ground indica que estaba en tierra"],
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
function explorar() {
  const f = fuentes[fuente];
  elemento("archivo-raw").textContent = f.titulo;
  elemento("pregunta-raw").textContent = f.pregunta;
  const enlace = elemento<HTMLAnchorElement>("origen-raw");
  enlace.href = f.url;
  enlace.textContent = f.autor;
  elemento("reto-raw").hidden = fuente !== 0;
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
    if (f.json) campos.prepend(nodo("dt", "r"), nodo("dd", "Matrícula del avión"));
    contenido.replaceChildren(campos);
  }
}
opciones("respuestas-raw", i => {
  elemento("respuesta-raw").textContent = [
    "Revisa las dos últimas cifras. 33 indica los minutos, no una fracción de hora.",
    "Exacto. Salió a las 20:33 y despegó a las 22:18. Pasó 1 hora y 45 minutos en tierra.",
    "22:18 es el despegue (WheelsOff). Busca la salida de la puerta en DepTime.",
  ][i];
});
opciones("fuentes-raw", i => { fuente = i; explorar(); });
opciones("vistas-raw", i => { vista = i; explorar(); });
explorar();

const duraciones = vuelos.map(v => minutos(v.tiempos, 0));
function recorrido(i: number) {
  const { tiempos } = vuelos[i];
  const local = reloj(tiempos[0], 0, false).hora;
  const utc = reloj(tiempos[0], 0, true);
  const despegue = reloj(tiempos[1], 1, true).hora;
  const pasos = [
    ["Archivo BTS", horarios[i][1], "DepTime guarda la hora y los minutos juntos."],
    ["Hora de JFK", local, "Los dos últimos dígitos son los minutos."],
    ["Hora UTC", utc.hora, "Ya es día " + utc.dia + " en UTC. Usamos el mismo reloj para ambos aeropuertos."],
    ["Hasta despegar", duraciones[i] + " min", "De " + utc.hora + " a " + despegue + " UTC. Restamos la hora de salida a la de despegue."],
  ];
  elemento("ruta-dato").replaceChildren(...pasos.map(([titulo, valor, texto]) => {
    const paso = nodo("li", titulo);
    paso.append(nodo("strong", valor), nodo("span", texto));
    return paso;
  }));
  elemento("grafico-jfk").replaceChildren(...vuelos.map(({ dia }, j) => {
    const fila = nodo("div", dia + " sept", j ? "marca-b" : "marca-a");
    if (i === j) fila.setAttribute("aria-current", "true");
    const barra = nodo("span");
    barra.style.width = 100 * duraciones[j] / Math.max(...duraciones) + "%";
    fila.append(barra, nodo("strong", duraciones[j] + " min"));
    return fila;
  }));
  const [a, b] = duraciones;
  elemento("conclusion-jfk").textContent = `El día 25 el avión pasó ${b} − ${a} = ${b - a} minutos más en JFK. Las barras solo miden el tiempo desde la puerta hasta el despegue.`;
  elemento("volver-reloj").onclick = () => {
    const control = elemento<HTMLInputElement>("minutero");
    control.value = String(duraciones[i]);
    control.dispatchEvent(new Event("input"));
  };
}
opciones("dias-raw", recorrido);
recorrido(1);

const ejemplos = [
  [contar, "SELECT indica qué quieres obtener. COUNT(*) cuenta todas las filas y FROM señala el archivo que debe leer DuckDB. AS da nombre al resultado. Pulsa «Ejecutar SQL»."],
  [muestra, "Cada columna aporta una pista. ORDER BY ordena los viajes y LIMIT 5 muestra cinco filas. Cambia el 5 por un 3 y vuelve a ejecutar."],
  [cobertura, "GROUP BY separa los vuelos por estado. COUNT(*) cuenta las filas y COUNT(tierra_salida_us) solo las que tienen una duración. ¿Qué grupos se quedan sin medida?"],
  [par, "WHERE selecciona el DL752 de los dos viernes. Dividimos los microsegundos por 60 millones para obtener minutos. Compara el resultado con las barras."],
];
const editor = elemento<HTMLTextAreaElement>("sql-inicio");
const selector = elemento<HTMLSelectElement>("ejemplo-inicio");
const ejecutar = elemento<HTMLButtonElement>("ejecutar-inicio");
const restaurar = elemento<HTMLButtonElement>("restaurar-inicio");
const estado = elemento("estado-inicio");
const resultado = elemento("resultado-inicio");
function limpiar() {
  estado.textContent = "";
  resultado.replaceChildren();
}
function cargar() {
  const [sql, ayuda] = ejemplos[selector.selectedIndex];
  editor.value = sql.trim();
  editor.rows = Math.max(4, editor.value.split("\n").length + 1);
  elemento("ayuda-inicio").textContent = ayuda;
  limpiar();
}
selector.onchange = cargar;
editor.oninput = limpiar;
restaurar.onclick = cargar;
cargar();

let datos: Awaited<ReturnType<typeof import("./datos").abrirDatos>> | undefined;
ejecutar.onclick = async () => {
  limpiar();
  const sql = editor.value.trim().replace(/;$/, "");
  if (!sql || sql.includes(";")) {
    estado.textContent = "Escribe una sola consulta SELECT o restaura el ejemplo.";
    return;
  }
  const devolverFoco = document.activeElement === ejecutar;
  ejecutar.disabled = selector.disabled = restaurar.disabled = editor.readOnly = true;
  estado.textContent = datos ? "Consultando septiembre…" : "Iniciando DuckDB y verificando el archivo de septiembre…";
  try {
    datos ??= await (await import("./datos")).abrirDatos({ mes: "2026-09", carpeta: "" });
    const tabla = await datos.lectura(sql);
    const columnas = tabla.schema.fields.map(c => c.name);
    const filas = tabla.toArray().map(f => columnas.map(c => f[c]));
    estado.textContent = filas.length > 10 ? "Mostramos las primeras 10 filas." : "Consulta ejecutada en tu navegador.";
    resultado.append(tablaLaboratorio({ columnas, filas: filas.slice(0, 10) }, "Resultado de DuckDB"));
    if (sql === contar.trim().replace(/;$/, "")) {
      estado.textContent = `DuckDB ha contado ${filas[0][0]} operaciones. ¿Cuántas tienen duración medida? Prueba esa pregunta en el menú.`;
    }
  } catch (error) {
    estado.textContent = datos ? "Revisa los nombres y las comas o restaura la consulta para volver a probar." : "No se pudo abrir septiembre. Comprueba la conexión y vuelve a ejecutar.";
    const detalle = nodo("details");
    detalle.append(nodo("summary", "Ver el error"), nodo("pre", String(error)));
    resultado.append(detalle);
  } finally {
    ejecutar.disabled = selector.disabled = restaurar.disabled = editor.readOnly = false;
    if (devolverFoco && document.activeElement === document.body) ejecutar.focus({ preventScroll: true });
  }
};
