import { trad } from "../idioma";
import { elemento, nodo } from "../ui/formato";
import { iconoGuia, type IconoGuia } from "./iconos-guia";
import "./buscador.css";

type Destino = { destino: string; pagina: string; titulo: string; icono: IconoGuia };

// El índice del caso se construye en su propia página. Aquí se incluyen también
// sus accesos directos, los de la portada y las prácticas dentro de un capítulo.
const accesos: [string, string, string, IconoGuia][] = [
  ["tecnologia/?consulta=fases#motor", trad("DuckDB and DuckLake", "DuckDB y DuckLake"), trad("Was DL752 97 minutes late? SQL and query profile", "¿Son 97 minutos de retraso? SQL y perfil del DL752"), "sql"],
  ["#dos-vuelos", trad("Home", "Inicio"), trad("Compare the two Fridays at minute 80", "Comparar los dos viernes en el minuto 80"), "reloj"],
  ["caso/#comparar", trad("DL752 case study", "Caso DL752"), trad("Compare flights in August or September", "Comparador de vuelos de agosto y septiembre"), "barras"],
  ["#datos", trad("Home", "Inicio"), trad("The three phases and the 97 minutes", "Los tres tramos y los 97 minutos"), "vuelo"],
  ["#originales", trad("Home", "Inicio"), trad("Read the original files", "Leer los archivos originales"), "archivo"],
  ["#recorrido", trad("Home", "Inicio"), trad("From local time to the chart", "De la hora local al gráfico"), "reloj"],
  ["#primera-consulta", trad("Home", "Inicio"), trad("Query September with SQL", "Consultar septiembre con SQL"), "sql"],
  ["#stack", trad("Home", "Inicio"), trad("Six-page guide", "Guía de las seis páginas"), "lista"],
  ["caso/#horarios", trad("DL752 case study", "Caso DL752"), trad("Departure and arrival times", "Horarios de salida y llegada"), "reloj"],
  ["caso/#duckdb", trad("DL752 case study", "Caso DL752"), trad("SQL workshop with two real flights", "Taller SQL con los dos vuelos reales"), "sql"],
  ["caso/#experimento", trad("DL752 case study", "Caso DL752"), trad("Simulate a different takeoff time", "Simular otro despegue"), "laboratorio"],
  ["caso/#versiones", trad("DL752 case study", "Caso DL752"), trad("Takeoff versions in DuckLake", "Versiones del despegue en DuckLake"), "historial"],
  ["caso/#resumen-guia", trad("DL752 case study", "Caso DL752"), trad("Case conclusion", "Conclusión del caso"), "validar"],
  ["caso/#ampliacion", trad("DL752 case study", "Caso DL752"), trad("Monthly data sources and files", "Origen de los datos y archivos del mes"), "carpeta"],
  ["caso/#mesa", trad("DL752 case study", "Caso DL752"), trad("SQL console for the flight comparison", "Consola SQL del comparador"), "datos"],
  ["caso/#informe-m8", trad("DL752 case study", "Caso DL752"), trad("Support your conclusion with two rows", "Defender el informe con dos filas"), "archivo"],
  ["laboratorio/#f1", trad("Lab", "Laboratorio"), trad("Count rows and limit the results", "Contar filas con LIMIT"), "tabla"],
  ["laboratorio/#m1", trad("Lab", "Laboratorio"), trad("Compare a view and a copy", "Comparar una vista y una copia"), "comparar"],
  ["laboratorio/#f2", trad("Lab", "Laboratorio"), trad("Preserve leading zeros in codes", "Conservar los ceros de los códigos"), "archivo"],
  ["laboratorio/#m2", trad("Lab", "Laboratorio"), trad("Detect conflicts between two submissions", "Detectar conflictos entre dos envíos"), "validar"],
  ["laboratorio/#incremental", trad("Lab", "Laboratorio"), trad("Apply incremental changes with table_changes", "Aplicar cambios incrementales con table_changes"), "historial"],
  ["tecnologia/#migracion-sql", trad("DuckDB and DuckLake", "DuckDB y DuckLake"), trad("Convert minutes to seconds with lambda in SQL", "Convertir minutos a segundos con lambda en SQL"), "sql"],
  ["tecnologia/#grupos-parquet", trad("DuckDB and DuckLake", "DuckDB y DuckLake"), trad("Parquet row groups, file size and query time on S3", "Grupos de filas en Parquet, tamaño y tiempo en S3"), "barras"],
  ["tecnologia/#f5", trad("DuckDB and DuckLake", "DuckDB y DuckLake"), trad("Filter row groups in Parquet", "Filtrar grupos de filas en Parquet"), "filtro"],
  ["tecnologia/#plan-grupos", trad("DuckDB and DuckLake", "DuckDB y DuckLake"), trad("From SQL to store-level aggregation", "Del SQL a la agregación por tienda"), "barras"],
  ["tecnologia/#flujo-lectura", trad("DuckDB and DuckLake", "DuckDB y DuckLake"), trad("Read Parquet data and apply deletions", "Lectura de Parquet y borrados"), "archivo"],
  ["tecnologia/#flujo-escritura", trad("DuckDB and DuckLake", "DuckDB y DuckLake"), trad("Write and COMMIT a correction", "Escritura y COMMIT de una corrección"), "guardar"],
  ["tecnologia/#flujo-versiones", trad("DuckDB and DuckLake", "DuckDB y DuckLake"), trad("Versions and historical queries", "Versiones y consultas históricas"), "capas"],
  ["tecnologia/#flujo-rollback", trad("DuckDB and DuckLake", "DuckDB y DuckLake"), trad("Discard a correction with ROLLBACK", "Descartar una corrección con ROLLBACK"), "historial"],
  ["arquitectura/#calculo", trad("Architecture", "Arquitectura"), trad("Convert BTS times to UTC", "Pasar los horarios de BTS a UTC"), "reloj"],
  ["arquitectura/#catalogo", trad("Architecture", "Arquitectura"), trad("Query the DuckLake catalog", "Consultar el catálogo de DuckLake"), "capas"],
];

const pistas: Record<string, string> = {
  "tecnologia/?consulta=fases#motor": trad("1.1 · Optimizer and EXPLAIN (SQL). 1.2 · Profiler, estimated and output rows.", "1.1 · Optimizador y EXPLAIN (SQL). 1.2 · Perfilador, estimación y filas de salida."),
  "#originales": trad("BTS reports flight times. IEM collects METAR weather reports. ADS-B provides aircraft positions.", "BTS publica horarios. IEM recoge partes METAR del tiempo. ADS-B aporta posiciones."),
  "#datos": trad("Milestones divide time at JFK, in the air, and at LAX. Duration and delay measure different things.", "Los hitos separan el tiempo en JFK, en el aire y en LAX. La duración y el retraso miden cosas distintas."),
  "#recorrido": trad("UTC is the common time reference for New York and Los Angeles.", "UTC es la referencia horaria común para Nueva York y Los Ángeles."),
  "#primera-consulta": trad("Count scheduled departures, cancellations, and times at JFK using the September Parquet file.", "Cuenta salidas previstas, cancelaciones y tiempos en JFK con el Parquet de septiembre."),
  "aprende/#ejemplo": trad("Filter three fictional departures and replace sum with average.", "Filtra tres salidas ficticias y cambia la suma por la media."),
  "aprende/#vocabulario": trad("SELECT, FROM, and WHERE. Group with GROUP BY and compare COUNT(*) with COUNT(minutos) when there are NULLs.", "SELECT, FROM y WHERE. Agrupa con GROUP BY y compara COUNT(*) con COUNT(minutos) cuando hay NULL."),
  "aprende/#sesion": trad("CSV, JSON, views, and temporary tables in DuckDB-Wasm.", "CSV, JSON, vistas y tablas temporales en DuckDB-Wasm."),
  "tecnologia/#por-que-duckdb": trad("Why use DuckDB and how to query Parquet files directly.", "Por qué se populariza este motor de SQL y cómo consultar Parquet sin importar los datos."),
  "tecnologia/#ducklabs": trad("Amazon's acquisition of DuckLabs, Athena, and DuckDB Foundation's role in the MIT license.", "La compra de DuckLabs por Amazon, Athena y el papel de DuckDB Foundation en la licencia MIT."),
  "tecnologia/#duckdb-2": trad("DuckDB 2.0 LTS, asynchronous reads, VARIANT, Quack, CONNECT, EXPLAIN (SQL), CREATE TRIGGER, and migrating .duckdb files.", "DuckDB 2.0 LTS, lecturas asíncronas, VARIANT, Quack, CONNECT, EXPLAIN (SQL), CREATE TRIGGER y migración de archivos .duckdb."),
  "tecnologia/#benchmark": trad("Asynchronous read performance in DuckDB 2.0.0-dev versus 1.5.5 with TPC-H on Amazon S3 and local SSD.", "Rendimiento de la lectura asíncrona en DuckDB 2.0.0-dev frente a 1.5.5 con TPC-H en Amazon S3 y SSD local."),
  "tecnologia/#lectura-asincrona": trad("Synchronous and asynchronous reads in DuckDB 2.0. Simulates CPU wait, I/O threads, and latency.", "Lectura síncrona y asíncrona en DuckDB 2.0. Simula la espera de la CPU, los hilos de E/S y la latencia."),
  "tecnologia/#motores": trad("DuckDB versus ClickHouse, Polars, and SQLite. Local SQL, DataFrames, and shared server.", "DuckDB frente a ClickHouse, Polars y SQLite. SQL local, DataFrames y servidor compartido."),
  "tecnologia/#entornos": trad("DuckDB locally with Python, DuckDB-Wasm, and Frozen DuckLake in the browser, AWS Lambda with S3, or a server.", "DuckDB en local con Python, DuckDB-Wasm y Frozen DuckLake en el navegador, AWS Lambda con S3 o un servidor."),
  "tecnologia/#duckdb": trad("Follow a running total across batches with and without GROUP BY.", "Sigue una suma por bloques con y sin GROUP BY."),
  "tecnologia/#ducklake": trad("From data lake to lakehouse. The catalog tracks which files belong to each version or snapshot.", "Del data lake al lakehouse. El catálogo registra qué archivos pertenecen a cada versión o snapshot."),
  "tecnologia/#acid": trad("Atomicity, consistency, isolation, and durability when correcting a flight in DuckLake.", "Atomicidad, consistencia, aislamiento y durabilidad al corregir un vuelo en DuckLake."),
  "tecnologia/#filtros-lago": trad("DuckLake 1.1, catalog migration and Parquet file pruning by date and origin in snapshot 13.", "DuckLake 1.1, migración del catálogo y descarte de archivos Parquet por fecha y origen en el snapshot 13."),
  "tecnologia/#decisiones": trad("Compare DuckLake, Iceberg, Delta Lake, and Hudi.", "Compara DuckLake, Iceberg, Delta Lake y Hudi."),
  "tecnologia/#f3": trad("A JOIN links rows from different tables. Test with two trips and eight milestones.", "Un JOIN relaciona filas de distintas tablas. Prueba con dos viajes y ocho hitos."),
  "tecnologia/#concurrencia": trad("What happens when two writers try to commit changes at the same time.", "Qué pasa cuando dos escritores intentan confirmar cambios a la vez."),
  "tecnologia/#m6": trad("Check which versions a report needs before snapshots expire.", "Comprueba qué versiones necesita un informe antes de caducar snapshots."),
  "tecnologia/#parquet": trad("Parquet organizes data by columns. Examine what the query reads.", "Parquet organiza los datos por columnas. Examina qué lee la consulta."),
  "tecnologia/#local": trad("Set up a catalog with DuckDB, PostgreSQL, or SQLite.", "Configura un catálogo con DuckDB, PostgreSQL o SQLite."),
  "arquitectura/#mapa": trad("Track data from BTS to GitHub Pages and the browser.", "Sigue los datos desde BTS hasta GitHub Pages y el navegador."),
  "arquitectura/#entrega": trad("The manifest identifies the version, sources, and SHA-256 hashes of the files.", "El manifiesto identifica la versión, las fuentes y las huellas SHA-256 de los archivos."),
  "arquitectura/#athena": trad("4.1 · DuckLake, S3, Glue and ASOF JOIN. Local or distributed execution.", "4.1 · DuckLake, S3, Glue y ASOF JOIN. Ejecución local o distribuida."),
  "arquitectura/#coste-athena": trad("4.2 · Compute cost in USD from DpuConsumedInMillis. Peak DpuCount.", "4.2 · Coste de cómputo en USD con DpuConsumedInMillis. Pico DpuCount."),
  "arquitectura/#ensayo-athena": trad("4.3 · Check September parity before testing Athena.", "4.3 · Verificar la paridad de septiembre antes de probar Athena."),
  "arquitectura/#frozen": trad("5.1 · Read-only catalog, Wasm, HTTP range requests.", "5.1 · Catálogo congelado de solo lectura, Wasm y rangos HTTP."),
  "arquitectura/#quack": trad("5.2 · Local server, aggregation and network transfers.", "5.2 · Servidor local, agregación y transferencia por red."),
  "arquitectura/#dbt": trad("5.3 · dbt-duckdb dependencies, duplicates and orphan milestones.", "5.3 · Dependencias de dbt-duckdb, duplicados e hitos huérfanos."),
  "arquitectura/#cobertura": trad("Compare operations, milestones, and trips with the three phases measured.", "Compara operaciones, hitos y viajes con los tres tramos medidos."),
  "laboratorio/#sql-libre": trad("Edit the CSV and compare COUNT(*) with COUNT(DISTINCT vuelo) in the browser.", "Edita el CSV y compara COUNT(*) con COUNT(DISTINCT vuelo) en el navegador."),
  "laboratorio/#historial-practicas": trad("2.1 · Explore versions. 2.2 · Compare three totals and choose a Parquet export.", "2.1 · Explorar versiones. 2.2 · Comparar tres totales y elegir qué Parquet publicar."),
  "laboratorio/#incremental": trad("2.3 · Retry, skip versions and recover missing history.", "2.3 · Reintentos, saltos de versión y recuperación del historial."),
  "laboratorio/#avisos": trad("3.1 · VARIANT, JSON and missing fields.", "3.1 · VARIANT, JSON y campos ausentes."),
  "laboratorio/#auditoria": trad("3.2 · MERGE, trigger and rollback.", "3.2 · MERGE, trigger y reversión."),
  "laboratorio/#esquema": trad("3.3 · Schema evolution, NULL and calm wind.", "3.3 · Evolución de esquema, NULL y viento en calma."),
  "laboratorio/#compactacion": trad("3.4 · Compaction, expiration and cleanup.", "3.4 · Compactación, expiración y limpieza."),
  "laboratorio/#m7": trad("3.5 · Concurrent changes and stale gate reviews.", "3.5 · Concurrencia y revisión de puertas obsoleta."),
  "laboratorio/#similares": trad("3.6 · NEAREST JOIN with three durations.", "3.6 · NEAREST JOIN con tres duraciones."),
  "laboratorio/#practicar-cargas": trad("Simulate batch validation, duplicates, and rollback.", "Simula la validación de un lote, los duplicados y la vuelta atrás con rollback."),
  "caso/#horarios": trad("Compare local time and UTC for all four BTS events.", "Compara la hora local y UTC en los cuatro relojes de BTS."),
  "caso/#comparar": trad("Investigate durations, ADS-B estimates, and METAR reports.", "Investiga las duraciones, las estimaciones ADS-B y los partes METAR."),
  "caso/#experimento": trad("Test COMMIT and ROLLBACK on a temporary table.", "Prueba COMMIT y ROLLBACK en una tabla temporal."),
  "caso/#mesa": trad("Run queries and examine the plan with EXPLAIN.", "Ejecuta consultas y examina el plan con EXPLAIN."),
};

const alias: Record<string, string> = {
  "laboratorio/#historial-practicas": "F4",
  "tecnologia/#mantenimiento": "F6",
  "tecnologia/#filtros-lago": "file pruning",
  "arquitectura/#cobertura": "F8",
  "caso/#ampliacion": trad("download Parquet manifest", "descargas Parquet manifiesto"),
  "caso/#comparar": trad("wind and rain delay", "retraso viento lluvia"),
  "#datos": "retraso",
};

function normalizar(texto: string) {
  return texto.toLowerCase().normalize("NFD").replace(/[\p{M}¿?-]/gu, "");
}

export function montarBuscador(capitulos: Destino[], origenReto: boolean) {
  const base = import.meta.env.BASE_URL;
  const entradas = [
    ...accesos.map(([destino, pagina, titulo, icono]) => ({ destino, pagina, titulo, icono })),
    ...capitulos,
  ].map(item => ({
    ...item, texto: normalizar([item.titulo, item.pagina, item.destino, pistas[item.destino], alias[item.destino]].join(" ")),
  }));
  const sugerencias = ["aprende/#ejemplo", "#dos-vuelos", "caso/#comparar", "arquitectura/#mapa", "laboratorio/#sql-libre"];
  const abrir = nodo("button", undefined, "abrir-busqueda");
  abrir.type = "button";
  abrir.setAttribute("aria-haspopup", "dialog");
  abrir.setAttribute("aria-keyshortcuts", "Control+k Meta+k");
  abrir.title = trad("Search the guide (Ctrl or ⌘ + K)", "Buscar en la guía (Ctrl o ⌘ + K)");
  abrir.setAttribute("aria-label", trad("Search the guide", "Buscar en la guía"));
  abrir.append(iconoGuia("buscar"), nodo("span", trad("Search", "Buscar")));
  elemento("selector-idioma").before(abrir);

  const dialogo = nodo("dialog", undefined, "busqueda");
  dialogo.setAttribute("closedby", "any");
  dialogo.setAttribute("aria-label", trad("Search the guide", "Buscar en la guía"));
  const cabecera = nodo("div");
  const campo = nodo("input");
  campo.type = "search";
  campo.autofocus = true;
  campo.placeholder = "SQL, UTC, Parquet…";
  campo.setAttribute("aria-label", trad("Search for concepts, pages, and exercises", "Buscar conceptos, páginas y ejercicios"));
  const cerrar = nodo("button", trad("Close", "Cerrar"));
  cerrar.type = "button";
  cerrar.onclick = () => dialogo.close();
  cabecera.append(iconoGuia("buscar"), campo, cerrar);
  const recuento = nodo("p");
  recuento.setAttribute("role", "status");
  const lista = nodo("nav");
  lista.setAttribute("aria-label", trad("Search results", "Resultados de búsqueda"));
  dialogo.append(cabecera, recuento, lista);
  document.body.append(dialogo);

  function buscar() {
    const termino = normalizar(campo.value.trim()).replace(/^(?:que es (?:un |una |el |la )?|what is (?:a |an |the )?)/, "").trim();
    const palabras = termino.split(/\s+/);
    function relevancia(item: Destino) {
      if (item.destino.endsWith("#" + termino)) return 3;
      if (normalizar(item.titulo).includes(termino)) return 2;
      // «DuckLake 1.1» debe priorizar la versión sobre la práctica 1.1 de la misma página.
      return Number(normalizar(pistas[item.destino] ?? "").includes(termino));
    }
    const resultados = termino
      ? entradas.filter(item => palabras.every(p => item.texto.includes(p)))
          .sort((a, b) => relevancia(b) - relevancia(a))
      : sugerencias.map(id => entradas.find(item => item.destino === id)!);
    recuento.textContent = !termino ? trad("Where to start", "Por dónde empezar") : resultados.length === 0
      ? trad("No matches. Try “flight”, “catalog” or “SQL”.", "No hay coincidencias. Prueba con «vuelo», «catálogo» o «SQL».")
      : resultados.length === 1 ? trad("1 result", "1 resultado") : resultados.length + trad(" results", " resultados");
    lista.replaceChildren(...resultados.map(({ destino, pagina, titulo, icono }) => {
      const enlace = nodo("a");
      const [ruta, id] = destino.split("#");
      enlace.href = !origenReto && location.pathname === base + ruta ? "#" + id : base + destino;
      const texto = nodo("span");
      texto.append(nodo("small", pagina), nodo("strong", titulo));
      if (pistas[destino]) texto.append(nodo("span", pistas[destino]));
      enlace.append(iconoGuia(icono), texto);
      enlace.onclick = () => dialogo.close();
      return enlace;
    }));
    lista.scrollTop = 0;
  }
  function mostrar() {
    campo.value = "";
    buscar();
    dialogo.showModal();
  }
  abrir.onclick = mostrar;
  campo.oninput = buscar;
  dialogo.addEventListener("keydown", e => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === "Escape") {
      e.preventDefault();
      dialogo.close();
      return;
    }
    if (e.key === "Enter" && e.target === campo) {
      e.preventDefault();
      lista.querySelector("a")?.click();
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const opciones = [campo, ...lista.querySelectorAll("a")];
    const indice = opciones.findIndex(opcion => opcion === document.activeElement);
    if (indice < 0) return;
    e.preventDefault();
    opciones.at((indice + (e.key === "ArrowDown" ? 1 : -1)) % opciones.length)?.focus();
  });
  document.addEventListener("keydown", e => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k" || e.isComposing || e.altKey || e.shiftKey) return;
    e.preventDefault();
    if (dialogo.open) campo.select();
    else mostrar();
  });
}
