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
    titulo: "Un viaje por fila",
    pregunta: "BTS comprime el CSV mensual en un ZIP. Las comas separan los valores. ¿A qué hora salió el DL752 de la puerta el día 25? Busca DepTime.",
    opciones: ["20:20", "20:33", "22:18"],
    respuestas: [
      "Fíjate en las dos últimas cifras de 2033. Indican los minutos.",
      "Exacto. Salió a las 20:33 y despegó a las 22:18. Pasó 1 hora y 45 minutos en tierra.",
      "22:18 es el despegue (WheelsOff). Para la salida de la puerta, busca DepTime.",
    ],
    autor: "Bureau of Transportation Statistics · Descargar ZIP",
    url: "https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_2026_9.zip",
    columnas: ["FlightDate", "DepTime", "WheelsOff"],
    campos: ["Fecha de salida en JFK", "Salida de la puerta, hora local", "Despegue, hora local"],
    filas: horarios,
  },
  {
    titulo: "Un parte por fila",
    pregunta: "Este CSV contiene el parte de JFK de las 01:51 UTC, 27 minutos antes del despegue. ¿Qué velocidad alcanzaron las rachas?",
    opciones: ["26 nudos", "38 nudos", "Sin dato"],
    respuestas: [
      "26 es la velocidad del viento en sknt. Busca las rachas en gust.",
      "Exacto. gust indica rachas de 38 nudos. El código −RA indica lluvia ligera.",
      "El campo gust sí tiene un valor. Está entre sknt y wxcodes.",
    ],
    autor: "Iowa Environmental Mesonet (IEM)",
    url: "https://mesonet.agron.iastate.edu/request/download.phtml",
    columnas: ["station", "valid", "sknt", "gust", "wxcodes"],
    campos: ["Estación del aeropuerto", "Fecha y hora en UTC", "Viento en nudos", "Rachas en nudos", "Fenómeno observado (−RA indica lluvia ligera)"],
    filas: [["JFK", "2026-09-26 01:51", "26.00", "38.00", "-RA"]],
  },
  {
    titulo: "Una lista de posiciones",
    pregunta: "En este extracto JSON, trace contiene dos posiciones del avión en JFK. ¿Qué puedes afirmar a partir de esos dos registros?",
    opciones: ["Estaba en tierra", "Estaba en el aire", "Esperó 105 min"],
    respuestas: [
      "Exacto. Ambos registros indican ground. Solo describen esos dos instantes.",
      "El estado ground indica que el avión estaba en tierra en ambos instantes.",
      "Las muestras están separadas por menos de dos segundos. Para medir los 105 minutos hacen falta los horarios de BTS.",
    ],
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
    if (f.json) campos.prepend(nodo("dt", "r"), nodo("dd", "Matrícula del avión"));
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
  [contar, "Lee primero FROM para encontrar el archivo. SELECT pide un resultado, COUNT(*) cuenta las filas y AS llama operaciones a esa cifra.", "Ver cinco filas"],
  [muestra, "ORDER BY ordena las salidas y LIMIT 5 muestra solo las cinco primeras. Cambia el 5 por un 3 y vuelve a ejecutar.", "Comparar los recuentos"],
  [cobertura, "GROUP BY separa las operaciones por estado. COUNT(*) cuenta todas las filas y COUNT(tierra_salida_us) solo las que tienen duración en JFK.", "Medir los dos DL752"],
  [par, "WHERE selecciona el DL752 de los dos viernes. Cada minuto contiene 60 millones de microsegundos. La división convierte los tiempos a minutos.", ""],
];
const editor = elemento<HTMLTextAreaElement>("sql-inicio");
const selector = elemento<HTMLSelectElement>("ejemplo-inicio");
const ejecutar = elemento<HTMLButtonElement>("ejecutar-inicio");
const restaurar = elemento<HTMLButtonElement>("restaurar-inicio");
const estado = elemento("estado-inicio");
const resultado = elemento("resultado-inicio");
const siguiente = elemento<HTMLButtonElement>("siguiente-inicio");
const resaltar = montarEditorSql(editor, ejecutar);
const borradores = new Map<number, string>();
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
    estado.textContent = "Escribe una sola consulta SELECT o restaura el ejemplo.";
    return;
  }
  const terminar = alTerminarConsulta(ejecutar, editor);
  ejecutar.disabled = selector.disabled = restaurar.disabled = editor.readOnly = true;
  estado.textContent = datos ? "Consultando septiembre…" : "Iniciando DuckDB y verificando el archivo de septiembre…";
  try {
    datos ??= await (await import("../../vuelos/datos")).abrirDatos({ mes: "2026-09", carpeta: "" });
    const tabla = await datos.lectura(sql);
    const columnas = tabla.schema.fields.map(c => c.name);
    const filas = tabla.toArray().map(f => columnas.map(c => f[c]));
    estado.textContent = filas.length > 10 ? "Mostramos las primeras 10 filas." : "Consulta ejecutada en tu navegador.";
    resultado.append(tablaLaboratorio({ columnas, filas: filas.slice(0, 10) }, "Resultado de DuckDB"));
    const [original, , paso] = ejemplos[selector.selectedIndex];
    // Los textarea normalizan los saltos de línea, también si Git descargó CRLF.
    if (sql === original.trim().replaceAll("\r\n", "\n").replace(/;$/, "")) {
      if (original === contar) estado.textContent = `Hay ${filas[0][0]} operaciones previstas. La única fila del resultado resume todo el mes.`;
      if (original === muestra) estado.textContent = "Cada fila es una salida. LIMIT acorta el resultado y conserva el archivo completo.";
      if (original === cobertura) {
        const operaciones = filas.reduce((n, fila) => n + Number(fila[1]), 0);
        const medidas = filas.reduce((n, fila) => n + Number(fila[2]), 0);
        estado.textContent = `Hay ${medidas} duraciones en JFK para ${operaciones} operaciones. Las otras ${operaciones - medidas} filas siguen en el archivo. Una duración ausente no equivale a cero minutos.`;
      }
      if (original === par && filas.length === 2) {
        const [a, b] = filas.map(fila => Number(fila[1]));
        estado.textContent = `De la puerta al despegue, ${b} − ${a} = ${b - a} minutos más el día 25. El resultado coincide con el reloj.`;
        const taller = nodo("a", "Calcular los tres tramos en el taller");
        taller.href = import.meta.env.BASE_URL + "caso/#duckdb";
        resultado.append(taller);
      }
    }
    siguiente.textContent = paso;
    siguiente.hidden = !paso;
  } catch (error) {
    estado.textContent = datos ? mensajeSql(error, "vista-previa").mensaje : "No se pudo abrir septiembre. Comprueba la conexión y vuelve a ejecutar.";
    const detalle = nodo("details");
    detalle.append(nodo("summary", "Ver el diagnóstico de DuckDB"), nodo("pre", String(error)));
    resultado.append(detalle);
  } finally {
    ejecutar.disabled = selector.disabled = restaurar.disabled = editor.readOnly = false;
    terminar(resultado);
  }
};
