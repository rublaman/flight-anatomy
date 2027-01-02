import { montarIdioma, trad } from "../idioma";
import { elemento, nodo } from "../ui/formato";
import { iconoGuia, type IconoGuia } from "./iconos-guia";
import { montarBuscador } from "./buscador";
import { montarSeparadores } from "./separadores";
import "./guia.css";

type Capitulo = [id: string, titulo: string, icono: IconoGuia, grupo?: string];
const secciones: Record<string, Capitulo[]> = {
  "aprende/": [
    ["ejemplo", trad("Your first query", "Tu primera consulta"), "sql"], ["vocabulario", trad("Read a table", "Leer una tabla"), "tabla"], ["sesion", trad("Files and session", "Archivos y sesión"), "carpeta"], ["historia", trad("Correct a value", "Corregir un dato"), "historial"],
  ],
  "tecnologia/": [
    ["por-que-duckdb", trad("Why DuckDB?", "Por qué usar DuckDB"), "datos", "DuckDB"], ["ducklabs", trad("DuckLabs and AWS", "DuckLabs y AWS"), "historial"],
    ["duckdb-2", trad("2.0 updates", "Novedades de 2.0"), "lista"],
    ["lectura-asincrona", trad("Threads and asynchronous reads", "Hilos y lectura asíncrona"), "reloj"],
    ["benchmark", trad("Parquet benchmark", "Benchmark de Parquet"), "barras"], ["entornos", trad("Where to run it", "Dónde ejecutarlo"), "mapa"],
    ["duckdb", trad("Query engine", "Motor de consultas"), "sql"], ["indices", trad("Indexes and files", "Índices y archivos"), "buscar"],
    ["ducklake", trad("Tables and versions", "Tablas y versiones"), "capas", "DuckLake"], ["acid", trad("ACID transactions", "Transacciones ACID"), "validar"],
    ["filtros-lago", trad("AND and OR filters", "Filtros AND y OR"), "filtro"],
    ["concurrencia", trad("Concurrent writes", "Escrituras simultáneas"), "unir"],
    ["decisiones", trad("Compare formats", "Comparar formatos"), "capas", trad("Choose a tool", "Elegir tecnología")],
    ["motores", trad("Compare engines", "Comparar motores"), "comparar"],
    ["tienda", trad("Filter sales", "Filtrar ventas"), "filtro", trad("Practice with sales", "Prácticas con ventas")], ["m5", trad("Sort files", "Ordenar archivos"), "orden"],
    ["mantenimiento", trad("Flush rows", "Volcar filas"), "guardar"], ["m6", trad("Simulate retention", "Simular la retención"), "reloj"],
    ["practicas", trad("Measure a query", "Medir una consulta"), "barras", trad("Practice with flights", "Prácticas con vuelos")], ["f3", trad("Join flights and milestones", "Unir vuelos e hitos"), "unir"],
    ["m3", trad("Avoid duplicates", "Evitar duplicados"), "validar"], ["parquet", trad("Measure columns", "Medir columnas"), "tabla"], ["almacenamiento", trad("Retrieve the original takeoff time", "Recuperar un despegue"), "historial"],
    ["local", trad("Create a local catalog", "Crear un catálogo local"), "datos"],
  ],
  "laboratorio/": [
    ["sql-libre", trad("Write SQL", "Escribir SQL"), "sql", trad("Queries", "Consultas")], ["primeros", trad("Rows and types", "Filas y tipos"), "tabla"],
    ["practicar-sql", trad("Guided SQL", "SQL guiado"), "libro"], ["conceptos", trad("Read the plan", "Leer el plan"), "mapa"],
    ["conexion", trad("Connect the catalog", "Conectar el catálogo"), "datos", "DuckLake"], ["practicar-cargas", trad("Validate a batch", "Validar un lote"), "validar"],
    ["historial-practicas", trad("Follow a correction", "Seguir una corrección"), "historial"], ["m4", trad("Compare versions", "Comparar versiones"), "comparar"],
    ["ducklake-nativo", trad("Track files", "Rastrear archivos"), "carpeta"],
    ["avisos", trad("Inspect alerts", "Inspeccionar avisos"), "tabla", trad("Data engineering", "Ingeniería de datos")],
    ["auditoria", trad("Audit a correction", "Auditar una corrección"), "validar"],
    ["esquema", trad("Add a column", "Añadir una columna"), "capas"],
    ["compactacion", trad("Compact files", "Compactar archivos"), "carpeta"],
    ["similares", trad("Find similar flights", "Buscar vuelos similares"), "vuelo"],
    ["f7", trad("Assign gates", "Asignar puertas"), "puerta", trad("Data review", "Revisión de datos")], ["m7", trad("Resolve conflicts", "Resolver conflictos"), "unir"],
  ],
  "arquitectura/": [
    ["mapa", trad("Data flow", "Flujo de datos"), "mapa"], ["entrega", trad("Monthly export", "Entrega del mes"), "archivo"],
    ["athena", trad("Athena simulator", "Simulador de Athena"), "comparar"], ["coste-athena", trad("Athena calculator", "Calculadora de Athena"), "barras"],
    ["ensayo-athena", trad("Optional AWS test", "Ensayo opcional en AWS"), "archivo"],
    ["frozen", "Frozen DuckLake", "capas"], ["quack", trad("Quack clients", "Clientes Quack"), "comparar"],
    ["dbt", trad("Models with dbt", "Modelos con dbt"), "tabla"], ["raw", trad("From raw files to DuckDB", "De raw a DuckDB"), "guardar"],
    ["cobertura", trad("Measure coverage", "Medir la cobertura"), "barras"], ["datos-del-vuelo", trad("Data sources", "Origen de los datos"), "buscar"],
    ["modelo-del-vuelo", trad("Tables and relationships", "Tablas y relaciones"), "tabla"], ["del-dato-al-grafico", trad("From calculation to chart", "Cálculo y web"), "sql"],
  ],
  "otro-vuelo/": [
    ["prueba-sql", trad("1. Filter with SQL", "1. Filtrar con SQL"), "filtro"], ["practica-reloj", trad("Practice crossing midnight", "Practicar con horarios"), "reloj"], ["prueba-vuelos", trad("2. Investigate flights", "2. Investigar vuelos"), "buscar"],
    ["prueba-historia", trad("3. Retrieve an earlier version", "3. Recuperar una versión"), "historial"], ["prueba-conceptos", trad("4. Choose a tool", "4. Elegir herramienta"), "capas"],
    ["test-motores", trad("DuckDB and DuckLake quiz", "Test de DuckDB y DuckLake"), "libro"], ["prueba-fin", trad("Report", "Informe"), "archivo"],
  ],
};
// Un mismo orden para el menú, el recorrido de portada y el final de cada página.
const paginas: { ruta: string; nombre: string; icono: IconoGuia; accion?: string; objetivo?: string; capitulo?: string }[] = [
  { ruta: "", nombre: trad("Home", "Inicio"), icono: "inicio" },
  { ruta: "aprende/", nombre: trad("SQL basics", "Desde cero"), icono: "libro", accion: trad("Start from scratch", "Empezar desde cero"),
    objetivo: trad("Filter three fictional departures and add up the minutes. Check your sum by hand and with live SQL.", "Filtra tres salidas ficticias y suma los minutos. Comprueba el total a mano y con SQL en vivo.") },
  { ruta: "tecnologia/", nombre: trad("DuckDB and DuckLake", "DuckDB y DuckLake"), icono: "datos", accion: trad("See how DuckDB and DuckLake work", "Ver cómo funcionan DuckDB y DuckLake"),
    objetivo: trad("Read a live query plan for real flights. Compare recorded snapshots to see which rows changed.", "Lee el plan de una consulta en vivo sobre vuelos reales. Compara versiones grabadas e identifica qué filas cambiaron.") },
  { ruta: "caso/", nombre: trad("DL752 case study", "Caso DL752"), icono: "vuelo", accion: trad("Investigate DL752", "Investigar el DL752"),
    capitulo: "duckdb", objetivo: trad("Calculate three phases from real times with live SQL. Explain why 97 minutes and 49 minutes measure different things.", "Calcula tres tramos reales con SQL en vivo. Explica qué miden los 97 minutos y los 49.") },
  { ruta: "arquitectura/", nombre: trad("Architecture", "Arquitectura"), icono: "mapa", accion: trad("Walk through the architecture", "Recorrer la arquitectura"),
    capitulo: "mapa", objetivo: trad("Trace a real flight to its export. In the optional Athena simulation, identify where the filter runs.", "Sigue un vuelo real hasta su exportación. En la simulación opcional de Athena, localiza dónde se aplica el filtro.") },
  { ruta: "laboratorio/", nombre: trad("Lab", "Laboratorio"), icono: "laboratorio", accion: trad("Practice in the lab", "Practicar en el laboratorio"),
    objetivo: trad("Query real flights with live SQL. Spot duplicate IDs in a simulated batch and decide whether to publish it.", "Consulta vuelos reales con SQL en vivo. Detecta duplicados en una carga simulada y decide si publicarla.") },
  { ruta: "otro-vuelo/", nombre: trad("Final challenge", "Reto final"), icono: "meta", accion: trad("Solve the final challenge", "Resolver el reto final"),
    objetivo: trad("Filter rows with live SQL, compare two real flights and recover a fictional total from recorded snapshots. Justify your choices and download your report.", "Filtra con SQL en vivo, compara dos vuelos reales y recupera un total ficticio con capturas. Justifica tus decisiones y descarga el informe.") },
];

function montarRecorrido(ruta: string, enlaces: HTMLAnchorElement[]) {
  const portada = document.getElementById("etapas-portada");
  if (portada) {
    paginas.forEach(({ nombre, objetivo, icono, capitulo }, i) => {
      if (!objetivo) return;
      const paso = nodo("li");
      const enlace = nodo("a");
      enlace.href = enlaces[i].href;
      if (capitulo) enlace.hash = capitulo;
      const titulo = nodo("strong", nombre);
      titulo.prepend(iconoGuia(icono));
      enlace.append(titulo, nodo("span", objetivo));
      paso.append(enlace);
      portada.append(paso);
    });
  }
  const pie = document.querySelector(".continuacion");
  const i = paginas.findIndex(pagina => pagina.ruta === ruta);
  if (!pie || i < 0) return;
  if (i > 0) {
    const anterior = nodo("a", paginas[i - 1].nombre);
    anterior.rel = "prev";
    anterior.prepend(nodo("span", trad("Previous page, ", "Página anterior, "), "sr-only"));
    anterior.href = enlaces[i - 1].href;
    pie.append(anterior);
  } else {
    const editor = nodo("a", trad("Back to the live SQL editor", "Volver al editor de SQL en vivo"));
    editor.href = "#primera-consulta";
    pie.append(editor);
  }
  const siguiente = nodo("a", paginas[i + 1]?.accion ?? trad("Back to home", "Volver al inicio"), paginas[i + 1] ? "hero-accion" : undefined);
  if (paginas[i + 1]) siguiente.rel = "next";
  siguiente.href = (enlaces[i + 1] ?? enlaces[0]).href;
  pie.append(siguiente);
}

function plegable(nav: HTMLElement, boton: HTMLButtonElement, lista: HTMLElement) {
  boton.type = "button";
  boton.setAttribute("aria-expanded", "false");
  boton.setAttribute("aria-controls", lista.id);
  const cerrar = () => boton.setAttribute("aria-expanded", "false");
  boton.addEventListener("click", () => {
    boton.setAttribute("aria-expanded", String(boton.getAttribute("aria-expanded") !== "true"));
  });
  document.addEventListener("click", e => {
    if (!(e.target instanceof Element)) return;
    if (!nav.contains(e.target) || (e.target.closest("a") && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey)) cerrar();
  });
  nav.addEventListener("focusout", e => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget as Node)) cerrar();
  });
  nav.addEventListener("keydown", e => {
    if (e.key === "Escape" && boton.getAttribute("aria-expanded") === "true") {
      e.preventDefault();
      cerrar();
      boton.focus({ preventScroll: true });
    }
  });
  nav.append(boton, lista);
}

export function montarGuia() {
  montarIdioma(elemento<HTMLButtonElement>("idioma"));
  const base = import.meta.env.BASE_URL;
  const nav = elemento("guia");
  const ruta = location.pathname.slice(base.length).replace(/index\.html$/, "");
  const parametros = new URLSearchParams(location.search);
  const origenReto = ruta === "caso/" && ["1","interpretar"].includes(parametros.get("reto") ?? "");
  // Mantener los enlaces compartidos antes de separar las páginas.
  const hash = location.hash.slice(1);
  if (!ruta && ((hash && !document.getElementById(hash)) || parametros.has("mes"))) {
    location.replace(base + "caso/" + location.search + location.hash);
    return;
  }
  if (["aprende/", "tecnologia/"].includes(ruta) && hash === "historial-real") {
    location.replace(base + "tecnologia/#almacenamiento");
    return;
  }
  if (ruta === "tecnologia/" && ["ejemplo","historia"].includes(hash)) {
    location.replace(base + "aprende/" + location.hash);
    return;
  }
  if (ruta === "arquitectura/" && /^(prueba|interpretar|resumen-guia)/.test(hash)) {
    location.replace(base + (hash === "resumen-guia" ? "caso/" : "otro-vuelo/") + location.hash);
    return;
  }
  const abrir = nodo("button", undefined, "abrir-guia");
  abrir.append(nodo("span", trad("Pages", "Páginas")));
  abrir.setAttribute("aria-label", trad("Pages", "Páginas"));
  const lista = nodo("div");
  lista.id = "paginas";
  plegable(nav, abrir, lista);
  const anclas = paginas.map(({ ruta: pagina, nombre, icono }) => {
    const enlace = nodo("a", nombre);
    enlace.prepend(iconoGuia(icono));
    enlace.href = base + pagina + (pagina === "laboratorio/" ? "#sql-libre" : "");
    if (pagina === ruta) enlace.setAttribute("aria-current", "page");
    lista.append(enlace);
    return enlace;
  });
  montarBuscador(paginas.flatMap(({ ruta: pagina, nombre }) =>
    (secciones[pagina] ?? []).map(([id, titulo, icono]) => ({
      destino: pagina + "#" + id, pagina: nombre, titulo, icono,
    }))
  ), origenReto);
  const main = document.querySelector("main")!;
  montarSeparadores(main);
  if (origenReto) return;
  montarRecorrido(ruta, anclas);

  const iconosCaso: Record<string, IconoGuia> = {
    horarios: "reloj", duckdb: "sql", comparar: "barras", experimento: "laboratorio",
    versiones: "historial", "resumen-guia": "validar",
  };
  const items: Capitulo[] = ruta === "caso/"
    ? Array.from(main.querySelectorAll<HTMLElement>("[data-capitulo]"),
        (paso, i) => [paso.id, `${i + 1}. ${paso.dataset.capitulo}`, iconosCaso[paso.id] ?? "archivo"])
    : secciones[ruta] ?? [];
  if (ruta === "caso/") items.push(["ampliacion", trad("Data and SQL console", "Datos y consola SQL"), "datos"]);
  if (items.length) montarIndice(main, items, ruta);
}

function montarIndice(main: HTMLElement, items: Capitulo[], ruta: string) {
  const laboratorio = ruta === "laboratorio/";
  const etiqueta = laboratorio ? trad("Exercises", "Ejercicios") : trad("Contents", "Índice");
  const nombreIndice = paginas.find(p => p.ruta === ruta)!.nombre;
  const indice = nodo("nav", undefined, "capitulos");
  indice.setAttribute("aria-label", nombreIndice);
  const titulo = nodo("p", nombreIndice, "capitulos-titulo");
  const posicion = nodo("span", undefined, "capitulos-posicion");
  const trayecto = nodo("span", undefined, "capitulos-trayecto");
  trayecto.append(iconoGuia("avion"));
  titulo.append(posicion);
  indice.append(titulo, trayecto);
  const lista = nodo("div", undefined, "capitulos-lista");
  lista.id = "lista-capitulos";
  const desplegar = nodo("button", undefined, "capitulos-abrir");
  const actual = nodo("span", undefined, "capitulos-actual");
  actual.id = "capitulo-actual";
  desplegar.setAttribute("aria-label", etiqueta);
  const contador = nodo("span", undefined, "capitulos-posicion");
  contador.id = "posicion-capitulo";
  desplegar.setAttribute("aria-describedby", actual.id + " " + contador.id);
  desplegar.append(iconoGuia("lista"), nodo("span", etiqueta), actual, contador);
  plegable(indice, desplegar, lista);

  const marco = nodo("div", undefined, "marco-lectura");
  main.before(marco);
  marco.append(indice, main);
  const raiz = document.documentElement;
  raiz.classList.add(laboratorio ? "con-actividades" : "con-capitulos");
  const capitulos = items.map(([id, nombre, icono, grupo], i) => {
    if (grupo) lista.append(nodo("span", grupo, "capitulos-grupo"));
    const destino = elemento(id);
    const enlace = nodo("a", nombre);
    enlace.prepend(iconoGuia(icono));
    enlace.href = "#" + id;
    destino.tabIndex = -1;
    lista.append(enlace);
    return { destino, enlace, nombre, i };
  });
  // El índice incluye también prácticas opcionales y el informe final.
  const numerados = capitulos.filter(c => /^\d+\. /.test(c.nombre));
  let anterior: typeof capitulos[number] | undefined;
  // Al desplegar el índice o cambiar de tamaño, desplazar solo la lista.
  function mostrarActual() {
    if (!anterior || !lista.clientHeight) return;
    const enlace = anterior.enlace.getBoundingClientRect();
    const panel = lista.getBoundingClientRect();
    if (enlace.bottom > panel.bottom || enlace.top < panel.top) {
      lista.scrollTop += enlace.top - panel.top - (panel.height - enlace.height) / 2;
    }
  }
  // Al reabrir el índice con el teclado puede no haber un cambio de tamaño entre dos fotogramas.
  desplegar.addEventListener("click", mostrarActual);
  new ResizeObserver(mostrarActual).observe(lista);
  function marcar(capitulo: typeof capitulos[number]) {
    if (capitulo === anterior) return;
    anterior?.enlace.removeAttribute("aria-current");
    capitulo.enlace.setAttribute("aria-current", "location");
    anterior = capitulo;
    const numero = numerados.indexOf(capitulo) + 1;
    actual.textContent = numero ? capitulo.nombre.replace(/^\d+\. /, "") : capitulo.nombre;
    let referencia = `${capitulo.i + 1} / ${items.length}`;
    if (numerados.length) {
      referencia = capitulo.destino.id === "prueba-fin" ? "" : trad("Optional", "Opcional");
      if (numero) referencia = `${numero} / ${numerados.length}`;
    }
    posicion.textContent = contador.textContent = referencia;
    indice.style.setProperty("--posicion", (capitulo.i + 1) / items.length * 100 + "%");
    mostrarActual();
  }

  if (laboratorio) {
    const ejercicios = elemento("practicar-sql");
    const historial = elemento("historial-practicas");
    const comparacion = elemento("m4");
    function actualizar() {
      const visible = main.querySelector(".lab-seccion:not([hidden])");
      let id = visible?.id === "sql-libre" && !ejercicios.hidden ? ejercicios.id : visible?.id;
      if (visible === historial && comparacion.getBoundingClientRect().top <= innerHeight / 3) id = comparacion.id;
      marcar(capitulos.find(({ destino }) => destino.id === id) ?? capitulos[0]);
    }
    window.addEventListener("scroll", () => { if (!historial.hidden) actualizar(); }, { passive: true });
    window.addEventListener("resize", actualizar);
    const observador = new MutationObserver(actualizar);
    for (const { destino } of capitulos) {
      observador.observe(destino, { attributes: true, attributeFilter: ["hidden"] });
    }
    actualizar();
    return;
  }

  function actualizar() {
    const cabecera = parseFloat(getComputedStyle(raiz).scrollPaddingBlockStart) || 0;
    const limite = cabecera + Math.min(innerHeight * .12, 72);
    const alFinal = scrollY > 0 && innerHeight + scrollY >= raiz.scrollHeight - 2;
    const ancla = alFinal ? document.getElementById(location.hash.slice(1)) : null;
    let visible = alFinal ? capitulos[capitulos.length - 1] : capitulos[0];
    for (const capitulo of capitulos) {
      const { destino } = capitulo;
      const top = destino.getBoundingClientRect().top;
      // Si el último tramo no llena la pantalla, respetar el ancla elegida.
      if (alFinal ? destino.contains(ancla) && top >= cabecera : top <= limite) visible = capitulo;
    }
    marcar(visible);
  }
  let cuadro = 0;
  function programar() {
    if (cuadro) return;
    cuadro = requestAnimationFrame(() => {
      cuadro = 0;
      actualizar();
    });
  }
  window.addEventListener("scroll", programar, { passive: true });
  window.addEventListener("resize", programar);
  window.addEventListener("pageshow", programar);
  window.addEventListener("hashchange", programar);
  new ResizeObserver(programar).observe(main);
  actualizar();
}
