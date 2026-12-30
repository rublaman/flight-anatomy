import { trad, ingles, regionIdioma } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { mostrarPlan } from "../../duckdb/plan";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import { tablaLaboratorio } from "../../ui/tabla";
import { flujoSql } from "../../duckdb/flujo-sql";
import { alTerminarConsulta } from "../../duckdb/editor-sql";
import par from "../../sql/guia/guia-par.sql?raw";
import { practicaMotor } from "./practica-motor";
import cobertura from "../../sql/guia/guia-cobertura.sql?raw";
import metar from "../../sql/guia/guia-metar.sql?raw";
import vector from "../../sql/guia/guia-vector.sql?raw";
import columnas from "../../sql/guia/guia-columnas.sql?raw";
import version from "../../sql/guia/guia-version.sql?raw";

const preguntas = {
  par: {
    sql: par,
    operacion: trad("Filter", "Filtrar"),
    objetivo: trad("How many rows do you expect after selecting the carrier, flight number, and the two dates?", "¿Cuántas filas esperas tras elegir la aerolínea, el número y las dos fechas?"),
    pista: trad("FROM opens the file and WHERE selects the flight. AND requires every condition to hold. IN accepts either date in the list (dof). The tierra_salida_us column stores the time from gate departure to takeoff in microseconds. Divide by 60 million to get minutes and subtract the value for September 18 from the value for September 25.", "FROM abre el archivo y WHERE elige el vuelo. AND exige que se cumplan todas las condiciones. IN acepta cualquiera de las dos fechas de la lista (dof). La columna tierra_salida_us mide la espera en microsegundos. Divide entre 60 millones para leer minutos y resta el resultado del 18 al del 25."),
    lectura: trad("DL752 spent 13 minutes on the ground at JFK on September 18 and 105 minutes on September 25. That’s 92 extra minutes before takeoff. The 6,300,000,000 microseconds in the second row equal 105 minutes.", "El día 18 pasaron 13 minutos y el 25, 105. La diferencia es de 92 minutos antes de despegar. El 25, los 6.300.000.000 microsegundos de la tabla equivalen a esos 105 minutos."),
    plan: trad("Open the Parquet scan. Which columns and filters does it use? A column can appear in a filter without appearing in the result.", "Abre la lectura de Parquet. Busca las columnas que necesita y los filtros que aplica. Una columna puede intervenir en un filtro aunque no aparezca en la tabla de resultados."),
  },
  fases: {
    operacion: trad("Filter", "Filtrar"),
    objetivo: trad("Compare the three phase durations with the gate-to-gate total and the arrival delay.", "Compara las tres fases del viaje con el total y el retraso respecto al horario."),
    pista: trad("WHERE keeps DL and 752. Toggle the dates to add or remove just the condition on dof. ORDER BY keeps the flights in date order.",
      "WHERE conserva DL y 752. La casilla añade o quita solo la condición sobre dof. ORDER BY mantiene los viajes en orden de fecha."),
  },
  cobertura: {
    sql: cobertura,
    operacion: trad("Group by", "Agrupar"),
    objetivo: trad("For which flight statuses will the number of known durations be smaller than the number of flights? Check both counts.", "Predice qué estados tendrán menos duraciones que vuelos. Comprueba los dos recuentos."),
    pista: trad("GROUP BY groups flights by status. Compare the two columns. “vuelos” counts every row with count(*). “con_duracion” uses count(tierra_salida_us) to count only rows with a recorded ground time at JFK. Which statuses have different counts?", "GROUP BY reúne los viajes por estado. Compara las dos columnas. «vuelos» cuenta todas las filas con count(*). «con_duracion» usa count(tierra_salida_us) para contar solo las que tienen una duración de salida. ¿En qué estados difieren?"),
    lectura: trad("The 4 canceled flights and 1 diverted flight have no valid ground time at JFK. All 869 completed flights in this export have valid durations for all three phases. The project checks each phase separately. Replacing NULL with zero would lower the average.", "Hay 4 cancelaciones y 1 desvío sin duración de salida válida. En esta entrega las 869 operaciones completadas tienen las tres fases válidas. Para comparar, el proyecto comprueba las tres por separado. Sustituir NULL por cero rebajaría la media."),
    plan: trad("Find the grouping operator. It takes the whole month as input and returns one row per status. Compare those three rows with the number returned by the Parquet scan.", "Localiza la agrupación. Entra el mes entero y sale una fila por estado. Compara estas tres filas con las que emite el lector de Parquet."),
  },
  vector: {
    sql: vector,
    operacion: trad("Filter", "Filtrar"),
    objetivo: trad("Find the Friday flights, then select which positions to keep in the result.", "Busca los viernes y prueba después una selección de posiciones sobre las filas obtenidas."),
    pista: trad("In DuckDB, dayofweek returns 5 for Friday. The query retrieves the four Fridays in September. Run it and choose which positions to keep in the diagram.", "En DuckDB, dayofweek devuelve 5 para el viernes. La consulta recupera los cuatro viernes de septiembre. Ejecútala y elige qué posiciones conservar en el diagrama."),
    lectura: trad("Positions start at 0. Select “September 18 onward” to keep positions 2 and 3, the last two Fridays. The buttons filter the four rows DuckDB already returned. Their order in memory during execution may differ.", "Las posiciones empiezan en 0. Al pulsar «Desde el 18» quedan las posiciones 2 y 3, los dos últimos viernes. Los botones filtran las cuatro filas ya devueltas por DuckDB. El orden en memoria durante la ejecución puede ser distinto."),
    plan: trad("Locate the weekday filter and the final sorting. Internal vectors from the engine do not appear in the plan. Execute it as a query to see the illustration.", "Localiza el filtro de día de la semana y la ordenación final. Los vectores internos del motor no aparecen en el plan. Ejecútalo como consulta para ver la ilustración."),
  },
  metar: {
    sql: metar,
    operacion: trad("Join", "Unir"),
    objetivo: trad("Find each flight’s takeoff and check whether both weather reports include gust speeds.", "Busca un despegue por viaje y comprueba si hay rachas registradas en ambos días."),
    pista: trad("JOIN uses id_vuelo to connect each trip with its four key moments. The filter already selects the takeoff. Compare the wind and gusts in the two meteorological reports (METAR). Speed is expressed in knots.", "JOIN usa id_vuelo para conectar cada viaje con sus cuatro momentos clave. El filtro ya elige el despegue. Compara el viento y las rachas en los dos partes meteorológicos (METAR). La velocidad se expresa en nudos."),
    lectura: trad("JFK reported winds of 7 knots on September 18 and 26 knots on September 25, with gusts up to 38 knots on the 25th. The BTS value 2218 means 22:18 in New York. A NULL gust speed means no gust speed was recorded. These reports alone can’t tell us whether wind caused the 92-minute difference.", "JFK registró 7 nudos el día 18 y 26 con rachas de 38 el 25. El reloj 2218 significa 22:18 en Nueva York. Un NULL indica que no consta la racha. Estos partes describen el entorno, pero no permiten atribuir los 92 minutos al viento."),
    plan: trad("Find the two scans. Follow the branches from vuelos.parquet and hitos.parquet to the join. Check which branch applies the takeoff filter.", "Hay dos lecturas. Sigue las ramas desde vuelos.parquet e hitos.parquet hasta la unión. Comprueba en qué rama se aplica el filtro de despegue."),
  },
};
type Pregunta = keyof typeof preguntas;
type Fila = Record<string, unknown>;

// La primera interacción que requiere SQL carga el motor y valida la entrega.
async function conectar() {
  const { abrirDatos } = await import("../../vuelos/datos");
  return abrirDatos({ mes: "2026-09", carpeta: "" });
}
let sesion: ReturnType<typeof conectar> | undefined;
export function datos() {
  return sesion ??= conectar().catch(error => {
    sesion = undefined;
    throw error;
  });
}
function tabla(filas: Fila[], nombre: string) {
  return tablaLaboratorio({
    columnas: Object.keys(filas[0] ?? {}),
    filas: filas.map(fila => Object.values(fila)),
  }, nombre);
}

// Ilustración de una selección de posiciones sobre las filas que devolvió DuckDB.
function dibujarVectores(filas: Fila[], desde: number) {
  const contenedor = elemento("vector-dias");
  const posiciones: number[] = [];
  const minutos: number[] = [];
  contenedor.replaceChildren();
  for (const boton of document.querySelectorAll<HTMLButtonElement>("[data-desde]")) {
    boton.setAttribute("aria-pressed", String(Number(boton.dataset.desde) === desde));
  }
  filas.forEach(({ dia, microsegundos }, i) => {
    const conservar = Number(dia) >= desde;
    const columna = nodo("div", undefined, conservar ? "conservar" : "descartar");
    const us = Number(microsegundos);
    columna.append(nodo("small", trad("Position ", "Posición ") + i), nodo("strong", dia + trad(" Sep", " sept")),
      nodo("span", us.toLocaleString(regionIdioma) + " µs"));
    if (conservar) {
      posiciones.push(i);
      minutos.push(us / 60_000_000);
    }
    columna.append(nodo("b", conservar ? us / 60_000_000 + " min" : trad("Out of range", "Fuera")));
    contenedor.append(columna);
  });
  elemento("vector-seleccion").textContent = trad("The filter dia ≥ ", "El filtro dia ≥ ") + desde + trad(" keeps ", " conserva ")
    + (posiciones.length === 1 ? trad("position ", "la posición ") : trad("positions ", "las posiciones ")) + "[" + posiciones.join(", ")
    + trad("]. Dividing by 60,000,000 gives [", "]. Al dividir por 60.000.000 obtenemos [") + minutos.join(", ") + trad("] minutes.", "] minutos.");
}

export function montarVersion() {
  const ejecutar = elemento<HTMLButtonElement>("ejecutar-version");
  const estado = elemento("resultado-version");
  resaltarSql(elemento("sql-version"), version.trim());
  ejecutar.addEventListener("click", async () => {
    const mostrarResultado = alTerminarConsulta(ejecutar);
    ejecutar.disabled = true;
    estado.textContent = trad("Preparing DuckDB-Wasm and verifying the September Parquet…", "Preparando DuckDB-Wasm y verificando el Parquet de septiembre…");
    try {
      const sesion = await datos();
      const resultado = await sesion.ejemplo(version, false, false);
      if (resultado.tipo !== "resultado" || !resultado.muestra.length) throw new Error(trad("The query returned no count.", "Falta el recuento."));
      const { motor, salidas } = resultado.muestra[0];
      estado.replaceChildren(nodo("strong", (ingles ? `DuckDB ${motor} · ${salidas} scheduled departures` : `DuckDB ${motor} · ${salidas} salidas previstas`)),
        trad("The browser counted all scheduled flights, including cancellations.", "El motor del navegador contó todas las filas, incluidas las canceladas."));
    } catch {
      estado.textContent = trad("Couldn’t read the file. Check your connection and select “Run SQL” again.", "No se pudo leer el archivo. Revisa la conexión y vuelve a pulsar «Ejecutar SQL».");
    } finally {
      ejecutar.disabled = false;
      mostrarResultado(estado);
    }
  });
}

export function montarConsultas() {
  const flujo = flujoSql(elemento("guia-pista"));
  const opciones = document.querySelectorAll<HTMLButtonElement>("[data-consulta]");
  const ejecutar = elemento<HTMLButtonElement>("guia-ejecutar");
  const medir = elemento<HTMLButtonElement>("guia-plan");
  const estado = elemento("guia-estado");
  const panel = elemento("sql-plan");
  const salida = elemento("guia-tabla");
  let muestraVisible = "";
  const lectura = elemento("guia-lectura");
  const vectores = elemento("vectores");
  let viernes: Fila[] = [];
  for (const boton of document.querySelectorAll<HTMLButtonElement>("[data-desde]")) {
    boton.addEventListener("click", () => dibujarVectores(viernes, Number(boton.dataset.desde)));
  }
  let seleccion: Pregunta = "par";
  const practica = practicaMotor(datos, () => elegir("fases"));
  const consulta = () => seleccion === "fases" ? practica.sql() : preguntas[seleccion].sql;
  const controles = [...opciones, ejecutar, medir, elemento<HTMLInputElement>("fases-fechas"),
    elemento<HTMLButtonElement>("fases-restaurar")];
  function elegir(clave: Pregunta) {
    seleccion = clave;
    practica.mostrar(clave === "fases");
    for (const boton of opciones) {
      const activa = boton.dataset.consulta === clave;
      boton.setAttribute("aria-pressed", String(activa));
    }
    const { pista, operacion, objetivo } = preguntas[clave];
    const codigo = elemento("guia-sql");
    const lineas = consulta().trim().split(/\r?\n/).map(linea => {
      const tramo = nodo("span");
      resaltarSql(tramo, linea);
      return tramo;
    });
    codigo.replaceChildren(...lineas.flatMap((linea, i) => i ? ["\n", linea] : [linea]));
    const hitos = clave === "metar";
    flujo.preparar({
      icono: "archivo", nombre: hitos ? "2 Parquet" : "Parquet",
      titulo: trad("September 2026 · snapshot 7", "Septiembre de 2026 · snapshot 7"),
      texto: hitos
        ? trad("The website verifies vuelos.parquet and hitos.parquet. DuckDB-Wasm reads the two copies in the browser worker.", "La web verifica vuelos.parquet e hitos.parquet. DuckDB-Wasm lee las dos copias en el worker del navegador.")
        : trad("DuckDB-Wasm reads vuelos.parquet in the browser. The published file contains the 874 JFK to LAX operations. The query does not open the local catalog.", "DuckDB-Wasm lee vuelos.parquet en el navegador. El archivo publicado contiene las 874 operaciones de JFK a LAX. La consulta no abre el catálogo local."),
    }, {
      icono: hitos ? "unir" : clave === "cobertura" ? "capas" : "sql",
      nombre: operacion, titulo: operacion + trad(" in DuckDB-Wasm", " en DuckDB-Wasm"), texto: pista,
    }, objetivo, paso => {
      for (const linea of lineas) {
        const origen = linea.textContent.includes("read_parquet");
        const salida = /^(SELECT| {7}|ORDER BY)/.test(linea.textContent);
        const operacion = /^(WHERE|GROUP BY|JOIN|  USING|  AND)/.test(linea.textContent);
        linea.classList.toggle("linea-activa", [origen, operacion, salida][paso]);
      }
    });
    vectores.hidden = panel.hidden = lectura.hidden = true;
    salida.replaceChildren();
    muestraVisible = "";
    estado.textContent = trad("The query uses real data from September 2026.", "La consulta usa los datos reales de septiembre de 2026.");
  }
  async function consultar(plan: boolean) {
    const accion = plan ? medir : ejecutar;
    const conFoco = document.activeElement === accion;
    for (const boton of controles) boton.disabled = true;
    lectura.hidden = true;
    if (seleccion !== "fases") panel.hidden = true;
    flujo.limpiar();
    estado.textContent = trad("Preparing files and running the query in DuckDB-Wasm…", "Preparando los archivos y ejecutando la consulta en DuckDB-Wasm…");
    try {
      const motor = await datos();
      const resultado = await motor.ejemplo(consulta(), plan, seleccion === "metar");
      if (resultado.tipo === "plan") {
        if (seleccion === "fases") practica.medir(resultado.plan);
        else {
          panel.hidden = false;
          mostrarPlan(resultado.plan);
        }
        flujo.plan();
        estado.textContent = muestraVisible + trad("Live profile measured with EXPLAIN ANALYZE in DuckDB-Wasm.", "Perfil en vivo medido con EXPLAIN ANALYZE en DuckDB-Wasm.");
        if (seleccion !== "fases") lectura.textContent = preguntas[seleccion].plan;
      } else {
        if (seleccion === "vector") {
          viernes = resultado.muestra;
          dibujarVectores(viernes, 18);
          vectores.hidden = false;
        } else {
          salida.replaceChildren(tabla(resultado.muestra, trad("Query result", "Resultado de la consulta")));
          if (seleccion === "fases") practica.registrar(resultado.totalFilas, resultado.muestra);
        }
        const muestra = resultado.muestra.length < resultado.totalFilas
          ? resultado.muestra.length + trad(" of ", " de ") : "";
        estado.textContent = muestra + resultado.totalFilas + trad(" rows returned by DuckDB-Wasm.", " filas devueltas por DuckDB-Wasm.");
        muestraVisible = muestra ? estado.textContent + " " : "";
        flujo.filas(resultado.totalFilas, Object.keys(resultado.muestra[0] ?? {}));
        if (seleccion !== "fases") lectura.textContent = preguntas[seleccion].lectura;
      }
      lectura.hidden = seleccion === "fases";
    } catch (error) {
      flujo.error();
      estado.textContent = trad("Couldn’t query the published files. Check your connection and try again. ", "No se pudo consultar la entrega. Revisa la conexión y vuelve a intentarlo. ") + String(error);
    } finally {
      for (const boton of controles) boton.disabled = false;
      if (conFoco && document.activeElement === document.body) accion.focus({ preventScroll: true });
    }
  }
  opciones.forEach(b => b.addEventListener("click", () => {
    if (b.dataset.consulta === seleccion) return;
    elegir(b.dataset.consulta as Pregunta);
    const url = new URL(location.href);
    if (seleccion === "fases") url.searchParams.set("consulta", seleccion);
    else url.searchParams.delete("consulta");
    history.replaceState(history.state, "", url);
  }));
  ejecutar.addEventListener("click", () => consultar(false));
  medir.addEventListener("click", () => consultar(true));
  elemento("ejemplo-vector").addEventListener("click", e => {
    e.preventDefault();
    if (ejecutar.disabled) return;
    elegir("vector");
    ejecutar.focus({ preventScroll: true });
    elemento("guia-sql").scrollIntoView({ block: "center" });
  });
  elemento("plan-m3").addEventListener("click", () => {
    if (medir.disabled) return;
    elegir("metar");
    medir.focus({ preventScroll: true });
    void consultar(true);
  });
  elegir(new URLSearchParams(location.search).get("consulta") === "fases" ? "fases" : "par");
}

export function montarProyeccion() {
  const mapa = elemento("mapa-columnas");
  const estado = elemento("columnas-medida");
  const opciones = document.querySelectorAll<HTMLButtonElement>("[data-proyeccion]");
  const medir = elemento<HTMLButtonElement>("medir-columnas");
  const grupos = {
    par: ["dof", "aerolinea", "numero", "tierra_salida_us"],
    cobertura: ["estado_operacion", "tierra_salida_us"],
    todo: [],
  };
  let activa: keyof typeof grupos = "par";
  let medidas: Fila[] = [];
  function pintar() {
    opciones.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.proyeccion === activa)));
    const nombres: readonly string[] = grupos[activa];
    const todas = activa === "todo";
    const cantidad = todas ? 25 : nombres.length;
    mapa.replaceChildren(...Array.from({ length: 25 }, (_, i) =>
      nodo("span", String(i + 1), i < cantidad ? "necesaria" : "")));
    elemento("columnas-uso").textContent = todas
      ? trad("SELECT * returns all 25 columns in the file.", "SELECT * devuelve las 25 columnas del archivo.")
      : cantidad + trad(" of 25 columns needed, grouped on the left. The query uses ", " de 25 columnas necesarias, agrupadas a la izquierda. Se usan ") + nombres.join(", ") + ".";
    if (!medidas.length) return;
    const sumar = (filas: Fila[]) => filas.reduce((suma, f) => suma + Number(f.bytes), 0);
    const usadas = medidas.filter(f => todas || nombres.includes(String(f.columna)));
    const formato = new Intl.NumberFormat(regionIdioma);
    estado.textContent = trad("The compressed blocks of these columns occupy ", "Los bloques comprimidos de estas columnas ocupan ") + formato.format(sumar(usadas))
      + trad(" of ", " de ") + formato.format(sumar(medidas)) + trad(" bytes. This is the column data size based on metadata. The download also includes the file structure.", " bytes. Es el tamaño de los datos de columna según los metadatos. La descarga incluye también la estructura del archivo.");
    elemento("columnas-tabla").replaceChildren(tabla(usadas, trad("Row groups and bytes per selected column", "Grupos y bytes por columna seleccionada")));
  }
  opciones.forEach(b => b.addEventListener("click", () => {
    activa = b.dataset.proyeccion as keyof typeof grupos;
    pintar();
  }));
  resaltarSql(elemento("columnas-sql"), columnas.trim());
  medir.addEventListener("click", async () => {
    medir.disabled = true;
    estado.textContent = trad("Querying Parquet metadata…", "Consultando los metadatos del Parquet…");
    try {
      const resultado = await (await datos()).ejemplo(columnas, false, false);
      if (resultado.tipo !== "resultado" || resultado.totalFilas !== 25) throw new Error(trad("Unexpected schema.", "Esquema inesperado."));
      medidas = resultado.muestra;
      pintar();
      medir.hidden = true;
    } catch (error) {
      estado.textContent = trad("Could not read the sizes. Try again. ", "No se pudieron leer los tamaños. Vuelve a intentarlo. ") + String(error);
    } finally {
      medir.disabled = false;
    }
  });
  pintar();
}
