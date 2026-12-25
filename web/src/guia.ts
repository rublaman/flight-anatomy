import { elemento, nodo } from "./formato";
import "./guia.css";

type Capitulo = [id: string, titulo: string, grupo?: string];
const secciones: Record<string, Capitulo[]> = {
  "aprende/": [
    ["ejemplo", "Tu primera consulta"], ["vocabulario", "Leer una tabla"], ["sesion", "Archivos y sesión"], ["historia", "Corregir un dato"],
  ],
  "tecnologia/": [
    ["duckdb", "Motor de consultas", "DuckDB"], ["indices", "Índices y archivos"],
    ["ducklake", "Tablas y versiones", "DuckLake"], ["concurrencia", "Escrituras simultáneas"],
    ["decisiones", "Comparar formatos"],
    ["tienda", "Filtrar ventas", "Prácticas con ventas"], ["m5", "Ordenar archivos"],
    ["mantenimiento", "Volcar filas"], ["m6", "Simular la retención"],
    ["practicas", "Medir una consulta", "Prácticas con vuelos"], ["f3", "Unir vuelos e hitos"],
    ["m3", "Evitar duplicados"], ["parquet", "Medir columnas"], ["almacenamiento", "Recuperar un despegue"],
    ["local", "Crear un catálogo local"],
  ],
  "laboratorio/": [
    ["sql-libre", "Escribir SQL", "Consultas"], ["primeros", "Filas y tipos"],
    ["practicar-sql", "SQL guiado"], ["conceptos", "Leer el plan"],
    ["conexion", "Conectar el catálogo", "DuckLake"], ["practicar-cargas", "Validar un lote"],
    ["historial-practicas", "Seguir una corrección"], ["m4", "Comparar versiones"],
    ["ducklake-nativo", "Rastrear archivos"],
    ["f7", "Asignar puertas", "Revisión de datos"], ["m7", "Resolver conflictos"],
  ],
  "arquitectura/": [
    ["mapa", "Flujo de datos"], ["entrega", "Entrega del mes"], ["raw", "De raw a DuckDB"],
    ["cobertura", "Medir la cobertura"], ["datos-del-vuelo", "Origen de los datos"],
    ["modelo-del-vuelo", "Tablas y relaciones"], ["del-dato-al-grafico", "Cálculo y web"],
  ],
  "otro-vuelo/": [
    ["prueba-sql", "1. Filtrar con SQL"], ["practica-reloj", "Practicar con horarios"], ["prueba-vuelos", "2. Investigar vuelos"],
    ["prueba-historia", "3. Recuperar una versión"], ["prueba-conceptos", "4. Elegir herramienta"], ["prueba-fin", "Informe"],
  ],
};
// Un mismo orden para el menú, el recorrido de portada y el final de cada página.
const paginas = [
  { ruta: "", nombre: "Inicio" },
  { ruta: "aprende/", nombre: "Desde cero", accion: "Empezar desde cero",
    objetivo: "Filtra tres salidas, suma los minutos y recupera el total anterior a una corrección." },
  { ruta: "tecnologia/", nombre: "DuckDB y DuckLake", accion: "Ver cómo funcionan DuckDB y DuckLake",
    objetivo: "Explora el motor de DuckDB y compara el catálogo de DuckLake con Iceberg, Delta Lake y Hudi." },
  { ruta: "caso/", nombre: "Caso DL752", accion: "Investigar el DL752",
    objetivo: "Calcula los tres tramos con SQL y comprueba los 97 minutos con los horarios reales." },
  { ruta: "arquitectura/", nombre: "Arquitectura", accion: "Recorrer la arquitectura",
    objetivo: "Sigue los datos desde los archivos originales hasta el gráfico que ves en el navegador." },
  { ruta: "laboratorio/", nombre: "Laboratorio", accion: "Practicar en el laboratorio",
    objetivo: "Escribe SQL libremente y prueba qué pasa si una carga contiene un duplicado." },
  { ruta: "otro-vuelo/", nombre: "Reto final", accion: "Resolver el reto final",
    objetivo: "Elige otros dos viajes, contrasta sus horarios y descarga tu informe." },
];

function montarRecorrido(ruta: string, enlaces: HTMLAnchorElement[]) {
  const portada = document.getElementById("etapas-portada");
  if (portada) {
    paginas.forEach(({ nombre, objetivo }, i) => {
      if (!objetivo) return;
      const paso = nodo("li");
      const enlace = nodo("a");
      enlace.href = enlaces[i].href;
      enlace.append(nodo("strong", nombre), nodo("span", objetivo));
      paso.append(enlace);
      portada.append(paso);
    });
  }
  const pie = document.querySelector(".continuacion");
  const i = paginas.findIndex(pagina => pagina.ruta === ruta);
  if (!pie || i <= 0 || i === paginas.length - 1) return;
  const anterior = nodo("a", paginas[i - 1].nombre);
  anterior.rel = "prev";
  anterior.prepend(nodo("span", "Página anterior, ", "sr-only"));
  anterior.href = enlaces[i - 1].href;
  const siguiente = nodo("a", paginas[i + 1].accion, "hero-accion");
  siguiente.rel = "next";
  siguiente.href = enlaces[i + 1].href;
  pie.append(anterior, siguiente);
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
      boton.focus();
    }
  });
  nav.append(boton, lista);
}

export function montarGuia() {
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
  const abrir = nodo("button", "Páginas", "abrir-guia");
  const lista = nodo("div");
  lista.id = "paginas";
  plegable(nav, abrir, lista);
  const anclas = paginas.map(({ ruta: pagina, nombre }) => {
    const enlace = nodo("a", nombre);
    enlace.href = base + pagina + (pagina === "laboratorio/" ? "#sql-libre" : "");
    if (pagina === ruta) enlace.setAttribute("aria-current", "page");
    lista.append(enlace);
    return enlace;
  });
  montarRecorrido(ruta, anclas);
  if (origenReto) return;

  const main = document.querySelector("main")!;
  const items: Capitulo[] = ruta === "caso/"
    ? Array.from(main.querySelectorAll<HTMLElement>("[data-capitulo]"),
        (paso, i) => [paso.id, `${i + 1}. ${paso.dataset.capitulo}`])
    : secciones[ruta] ?? [];
  if (ruta === "caso/") items.push(["ampliacion", "Datos y consola SQL"]);
  if (items.length) montarIndice(main, items, ruta);
}

function montarIndice(main: HTMLElement, items: Capitulo[], ruta: string) {
  const laboratorio = ruta === "laboratorio/";
  const etiqueta = laboratorio ? "Ejercicios" : "Índice";
  const nombreIndice = paginas.find(p => p.ruta === ruta)!.nombre;
  const indice = nodo("nav", undefined, "capitulos");
  indice.setAttribute("aria-label", nombreIndice);
  indice.append(nodo("p", nombreIndice, "capitulos-titulo"));
  const lista = nodo("div", undefined, "capitulos-lista");
  lista.id = "lista-capitulos";
  const desplegar = nodo("button", undefined, "capitulos-abrir");
  const actual = nodo("span", undefined, "capitulos-actual");
  actual.id = "capitulo-actual";
  desplegar.setAttribute("aria-label", etiqueta);
  desplegar.setAttribute("aria-describedby", actual.id);
  desplegar.append(nodo("span", etiqueta), actual);
  plegable(indice, desplegar, lista);

  const marco = nodo("div", undefined, "marco-lectura");
  main.before(marco);
  marco.append(indice, main);
  const raiz = document.documentElement;
  raiz.classList.add(laboratorio ? "con-actividades" : "con-capitulos");
  const capitulos = items.map(([id, nombre, grupo]) => {
    if (grupo) lista.append(nodo("span", grupo, "capitulos-grupo"));
    const destino = elemento(id);
    const enlace = nodo("a", nombre);
    enlace.href = "#" + id;
    destino.tabIndex = -1;
    lista.append(enlace);
    return { destino, enlace, nombre };
  });
  let anterior: typeof capitulos[number] | undefined;
  function marcar(capitulo: typeof capitulos[number]) {
    if (capitulo === anterior) return;
    anterior?.enlace.removeAttribute("aria-current");
    capitulo.enlace.setAttribute("aria-current", "location");
    anterior = capitulo;
    actual.textContent = capitulo.nombre;
    if (desplegar.offsetWidth === 0) {
      const enlace = capitulo.enlace.getBoundingClientRect();
      const panel = lista.getBoundingClientRect();
      if (enlace.bottom > panel.bottom) lista.scrollTop += enlace.bottom - panel.bottom;
      if (enlace.top < panel.top) lista.scrollTop -= panel.top - enlace.top;
    }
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
