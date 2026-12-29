import { elemento, nodo } from "../../ui/formato";
import { mostrarPlan } from "../../duckdb/plan";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import { tablaLaboratorio } from "../../ui/tabla";
import { flujoSql } from "../../duckdb/flujo-sql";
import { alTerminarConsulta } from "../../duckdb/editor-sql";
import par from "../../sql/guia/guia-par.sql?raw";
import fases from "../../sql/guia/guia-fases.sql?raw";
import cobertura from "../../sql/guia/guia-cobertura.sql?raw";
import metar from "../../sql/guia/guia-metar.sql?raw";
import vector from "../../sql/guia/guia-vector.sql?raw";
import columnas from "../../sql/guia/guia-columnas.sql?raw";
import version from "../../sql/guia/guia-version.sql?raw";

const preguntas = {
  par: {
    sql: par,
    operacion: "Filtrar",
    objetivo: "¿Cuántas filas esperas tras elegir la aerolínea, el número y las dos fechas?",
    pista: "FROM abre el archivo y WHERE elige el vuelo. AND exige que se cumplan todas las condiciones. IN acepta cualquiera de las dos fechas de la lista (dof). La columna tierra_salida_us mide la espera en microsegundos. Divide entre 60 millones para leer minutos y resta el resultado del 18 al del 25.",
    lectura: "El día 18 pasaron 13 minutos y el 25, 105. La diferencia es de 92 minutos antes de despegar. El 25, los 6.300.000.000 microsegundos de la tabla equivalen a esos 105 minutos.",
    plan: "Abre la lectura de Parquet. Busca las columnas que necesita y los filtros que aplica. Una columna puede intervenir en un filtro aunque no aparezca en la tabla de resultados.",
  },
  fases: {
    sql: fases,
    operacion: "Calcular",
    objetivo: "Compara las tres fases del viaje con el total y el retraso respecto al horario.",
    pista: "Suma salida, aire y llegada en cada fila y comprueba el total. Resta el total del día 18 al del 25. Compara la diferencia con retraso, que mide cuántos minutos antes o después de lo previsto llegó cada viaje.",
    lectura: "419 − 322 = 97 minutos más de viaje. La llegada del 25 fue 49 minutos más tarde de lo previsto. El −5 del día 18 significa que llegó cinco minutos antes. Cada cifra usa una referencia distinta.",
    plan: "Busca las proyecciones, los pasos que eligen o calculan columnas. Al pedir más columnas aparecen nuevas expresiones, aunque se seleccionen las mismas dos fechas.",
  },
  cobertura: {
    sql: cobertura,
    operacion: "Agrupar",
    objetivo: "Predice qué estados tendrán menos duraciones que vuelos. Comprueba los dos recuentos.",
    pista: "GROUP BY reúne los viajes por estado. Compara las dos columnas. «vuelos» cuenta todas las filas con count(*). «con_duracion» usa count(tierra_salida_us) para contar solo las que tienen una duración de salida. ¿En qué estados difieren?",
    lectura: "Hay 4 cancelaciones y 1 desvío sin duración de salida válida. En esta entrega las 869 operaciones completadas tienen las tres fases válidas. Para comparar, el proyecto comprueba las tres por separado. Sustituir NULL por cero rebajaría la media.",
    plan: "Localiza la agrupación. Entra el mes entero y sale una fila por estado. Compara estas tres filas con las que emite el lector de Parquet.",
  },
  vector: {
    sql: vector,
    operacion: "Filtrar",
    objetivo: "Busca los viernes y prueba después una selección de posiciones sobre las filas obtenidas.",
    pista: "En DuckDB, dayofweek devuelve 5 para el viernes. La consulta recupera los cuatro viernes de septiembre. Ejecútala y elige qué posiciones conservar en el diagrama.",
    lectura: "Las posiciones empiezan en 0. Al pulsar «Desde el 18» quedan las posiciones 2 y 3, los dos últimos viernes. Los botones filtran las cuatro filas ya devueltas por DuckDB. El orden en memoria durante la ejecución puede ser distinto.",
    plan: "Localiza el filtro de día de la semana y la ordenación final. Los vectores internos del motor no aparecen en el plan. Ejecútalo como consulta para ver la ilustración.",
  },
  metar: {
    sql: metar,
    operacion: "Unir",
    objetivo: "Busca un despegue por viaje y comprueba si hay rachas registradas en ambos días.",
    pista: "JOIN usa id_vuelo para conectar cada viaje con sus cuatro momentos clave. El filtro ya elige el despegue. Compara el viento y las rachas en los dos partes meteorológicos (METAR). La velocidad se expresa en nudos.",
    lectura: "JFK registró 7 nudos el día 18 y 26 con rachas de 38 el 25. El reloj 2218 significa 22:18 en Nueva York. Un NULL indica que no consta la racha. Estos partes describen el entorno, pero no permiten atribuir los 92 minutos al viento.",
    plan: "Hay dos lecturas. Sigue las ramas desde vuelos.parquet e hitos.parquet hasta la unión. Comprueba en qué rama se aplica el filtro de despegue.",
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
    columna.append(nodo("small", "Posición " + i), nodo("strong", dia + " sept"),
      nodo("span", us.toLocaleString("es-ES") + " µs"));
    if (conservar) {
      posiciones.push(i);
      minutos.push(us / 60_000_000);
    }
    columna.append(nodo("b", conservar ? us / 60_000_000 + " min" : "Fuera"));
    contenedor.append(columna);
  });
  elemento("vector-seleccion").textContent = "El filtro dia ≥ " + desde + " conserva "
    + (posiciones.length === 1 ? "la posición " : "las posiciones ") + "[" + posiciones.join(", ")
    + "]. Al dividir por 60.000.000 obtenemos [" + minutos.join(", ") + "] minutos.";
}

export function montarVersion() {
  const ejecutar = elemento<HTMLButtonElement>("ejecutar-version");
  const estado = elemento("resultado-version");
  resaltarSql(elemento("sql-version"), version.trim());
  ejecutar.addEventListener("click", async () => {
    const mostrarResultado = alTerminarConsulta(ejecutar);
    ejecutar.disabled = true;
    estado.textContent = "Preparando DuckDB-Wasm y verificando el Parquet de septiembre…";
    try {
      const sesion = await datos();
      const resultado = await sesion.ejemplo(version, false, false);
      if (resultado.tipo !== "resultado" || !resultado.muestra.length) throw new Error("Falta el recuento.");
      const { motor, salidas } = resultado.muestra[0];
      estado.replaceChildren(nodo("strong", `DuckDB ${motor} · ${salidas} salidas previstas`),
        "El motor del navegador contó todas las filas, incluidas las canceladas.");
    } catch {
      estado.textContent = "No se pudo leer el archivo. Revisa la conexión y vuelve a pulsar «Ejecutar SQL».";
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
  const lectura = elemento("guia-lectura");
  const vectores = elemento("vectores");
  let viernes: Fila[] = [];
  for (const boton of document.querySelectorAll<HTMLButtonElement>("[data-desde]")) {
    boton.addEventListener("click", () => dibujarVectores(viernes, Number(boton.dataset.desde)));
  }
  let seleccion: Pregunta = "par";
  function elegir(clave: Pregunta) {
    seleccion = clave;
    for (const boton of opciones) {
      const activa = boton.dataset.consulta === clave;
      boton.setAttribute("aria-pressed", String(activa));
    }
    const { sql, pista, operacion, objetivo } = preguntas[clave];
    const codigo = elemento("guia-sql");
    // Las cinco consultas son fijas. El resaltado conserva el texto que se copia.
    const lineas = sql.trim().split(/\r?\n/).map(linea => {
      const tramo = nodo("span");
      resaltarSql(tramo, linea);
      return tramo;
    });
    codigo.replaceChildren(...lineas.flatMap((linea, i) => i ? ["\n", linea] : [linea]));
    const hitos = clave === "metar";
    flujo.preparar({
      icono: "archivo", nombre: hitos ? "2 Parquet" : "Parquet",
      titulo: "Septiembre de 2026 · snapshot 7",
      texto: hitos
        ? "La web verifica vuelos.parquet e hitos.parquet. DuckDB-Wasm lee las dos copias en el worker del navegador."
        : "DuckDB-Wasm lee vuelos.parquet en el navegador. El archivo publicado contiene las 874 operaciones de JFK a LAX. La consulta no abre el catálogo local.",
    }, {
      icono: hitos ? "unir" : clave === "cobertura" ? "capas" : "sql",
      nombre: operacion, titulo: operacion + " en DuckDB-Wasm", texto: pista,
    }, objetivo, paso => {
      for (const linea of lineas) {
        const origen = linea.textContent.includes("read_parquet");
        const salida = /^(SELECT| {7}|ORDER BY)/.test(linea.textContent);
        const operacion = clave === "fases" ? linea.textContent.includes("60000000")
          : /^(WHERE|GROUP BY|JOIN|  USING|  AND)/.test(linea.textContent);
        linea.classList.toggle("linea-activa", [origen, operacion, salida][paso]);
      }
    });
    vectores.hidden = panel.hidden = lectura.hidden = true;
    salida.replaceChildren();
    estado.textContent = "La consulta usa los datos reales de septiembre de 2026.";
  }
  async function consultar(plan: boolean) {
    const pregunta = preguntas[seleccion];
    const accion = plan ? medir : ejecutar;
    const conFoco = document.activeElement === accion;
    for (const boton of [...opciones, ejecutar, medir]) boton.disabled = true;
    vectores.hidden = panel.hidden = lectura.hidden = true;
    salida.replaceChildren();
    flujo.limpiar();
    estado.textContent = "Preparando los archivos y ejecutando la consulta en DuckDB-Wasm…";
    try {
      const motor = await datos();
      const resultado = await motor.ejemplo(pregunta.sql, plan, seleccion === "metar");
      if (resultado.tipo === "plan") {
        panel.hidden = false;
        mostrarPlan(resultado.plan);
        flujo.plan();
        estado.textContent = "Plan medido con EXPLAIN ANALYZE. Puedes inspeccionarlo debajo.";
        lectura.textContent = pregunta.plan;
      } else {
        if (seleccion === "vector") {
          viernes = resultado.muestra;
          dibujarVectores(viernes, 18);
          vectores.hidden = false;
        } else {
          salida.append(tabla(resultado.muestra, "Resultado de la consulta"));
        }
        estado.textContent = resultado.totalFilas + " filas devueltas por DuckDB-Wasm.";
        flujo.filas(resultado.totalFilas, Object.keys(resultado.muestra[0] ?? {}));
        lectura.textContent = pregunta.lectura;
      }
      lectura.hidden = false;
    } catch (error) {
      flujo.error();
      panel.hidden = true;
      estado.textContent = "No se pudo consultar la entrega. Revisa la conexión y vuelve a intentarlo. " + String(error);
    } finally {
      for (const boton of [...opciones, ejecutar, medir]) boton.disabled = false;
      if (conFoco && document.activeElement === document.body) accion.focus({ preventScroll: true });
    }
  }
  opciones.forEach(b => b.addEventListener("click", () => {
    elegir(b.dataset.consulta as Pregunta);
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
  elegir("par");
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
      ? "SELECT * devuelve las 25 columnas del archivo."
      : cantidad + " de 25 columnas necesarias, agrupadas a la izquierda. Se usan " + nombres.join(", ") + ".";
    if (!medidas.length) return;
    const sumar = (filas: Fila[]) => filas.reduce((suma, f) => suma + Number(f.bytes), 0);
    const usadas = medidas.filter(f => todas || nombres.includes(String(f.columna)));
    const formato = new Intl.NumberFormat("es-ES");
    estado.textContent = "Los bloques comprimidos de estas columnas ocupan " + formato.format(sumar(usadas))
      + " de " + formato.format(sumar(medidas)) + " bytes. Es el tamaño de los datos de columna según los metadatos. La descarga incluye también la estructura del archivo.";
    elemento("columnas-tabla").replaceChildren(tabla(usadas, "Grupos y bytes por columna seleccionada"));
  }
  opciones.forEach(b => b.addEventListener("click", () => {
    activa = b.dataset.proyeccion as keyof typeof grupos;
    pintar();
  }));
  resaltarSql(elemento("columnas-sql"), columnas.trim());
  medir.addEventListener("click", async () => {
    medir.disabled = true;
    estado.textContent = "Consultando los metadatos del Parquet…";
    try {
      const resultado = await (await datos()).ejemplo(columnas, false, false);
      if (resultado.tipo !== "resultado" || resultado.totalFilas !== 25) throw new Error("Esquema inesperado.");
      medidas = resultado.muestra;
      pintar();
      medir.hidden = true;
    } catch (error) {
      estado.textContent = "No se pudieron leer los tamaños. Vuelve a intentarlo. " + String(error);
    } finally {
      medir.disabled = false;
    }
  });
  pintar();
}
