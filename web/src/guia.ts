import { elemento, nodo } from "./formato";
import "./guia.css";

type Capitulo = [id: string, titulo: string];
const secciones: Record<string, Capitulo[]> = {
  "": [],
  "aprende/": [
    ["ejemplo", "Tu primera consulta"], ["vocabulario", "Leer una tabla"], ["historia", "Corregir un dato"],
  ],
  "tecnologia/": [
    ["duckdb", "DuckDB"], ["ducklake", "DuckLake"], ["decisiones", "Comparativa"],
    ["tienda", "Práctica con ventas"], ["practicas", "Ejercicios con vuelos"], ["local", "Práctica local"],
  ],
  "laboratorio/": [
    ["sql-libre", "SQL libre"], ["practicar-sql", "Ejercicios de SQL"], ["conceptos", "Plan de ejecución"], ["conexion", "Conectar DuckLake"],
    ["practicar-cargas", "Cargar un lote"], ["ducklake-nativo", "Historial de archivos"],
  ],
  "arquitectura/": [
    ["mapa", "Flujo de datos"], ["entrega", "Entrega del mes"], ["datos-del-vuelo", "Fuentes"],
    ["modelo-del-vuelo", "Modelo"], ["del-dato-al-grafico", "Cálculo y web"],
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
    if (e.target instanceof Element && (!nav.contains(e.target) || e.target.closest("a"))) cerrar();
  });
  nav.addEventListener("focusout", e => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget as Node)) cerrar();
  });
  nav.addEventListener("keydown", e => {
    if (e.key === "Escape" && boton.getAttribute("aria-expanded") === "true") {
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
  const abrir = nodo("button", "Menú", "abrir-guia");
  const lista = nodo("div");
  lista.id = "paginas";
  plegable(nav, abrir, lista);
  const anclas = paginas.map(({ ruta: pagina, nombre }) => {
    const enlace = nodo("a", nombre);
    enlace.href = base + pagina + (pagina === "laboratorio/" ? "#sql-libre" : "");
    lista.append(enlace);
    return enlace;
  });
  montarRecorrido(ruta, anclas);

  const indice = nodo("nav", undefined, "capitulos");
  indice.setAttribute("aria-label", "En esta página");
  const fila = nodo("div", undefined, "frame");
  fila.id = "lista-capitulos";
  const desplegar = nodo("button", undefined, "indice-movil frame");
  const actual = nodo("strong");
  desplegar.append(actual, nodo("span", "Índice"));
  plegable(indice, desplegar, fila);
  nav.closest("header")!.append(indice);
  const laboratorio = ruta === "laboratorio/";
  const pagina = origenReto ? "otro-vuelo/" : ruta;
  anclas[paginas.findIndex(p => p.ruta === pagina)]?.setAttribute("aria-current", "page");
  // El índice del caso sigue los pasos en el orden en que se leen al bajar.
  const items: Capitulo[] = pagina === "caso/"
    ? Array.from(document.querySelectorAll<HTMLElement>("main [data-capitulo]"),
        (paso, i): Capitulo => [paso.id, (i + 1) + ". " + paso.dataset.capitulo])
    : secciones[pagina] ?? [];
  indice.hidden = !items.length;
  document.documentElement.classList.toggle("con-capitulos", !!items.length);
  if (!items.length) return;
  const capitulos = items.map(([id, nombre]) => {
    const enlace = nodo("a", nombre);
    enlace.href = origenReto ? base + pagina + "#" + id : "#" + id;
    fila.append(enlace);
    return enlace;
  });
  let anterior: HTMLAnchorElement | undefined;
  function actualizar() {
    let posicion = 0;
    if (origenReto) posicion = 1;
    else if (laboratorio) {
      const visible = document.querySelector(".lab-seccion:not([hidden])");
      const id = visible?.id === "sql-libre" && location.hash === "#practicar-sql" ? "practicar-sql" : visible?.id;
      posicion = Math.max(0, items.findIndex(([clave]) => clave === id));
    } else {
      const cabecera = Math.max(0, indice.getBoundingClientRect().bottom);
      const limite = cabecera + Math.min(innerHeight * .2, 130);
      const alFinal = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const destino = alFinal && location.hash ? document.getElementById(location.hash.slice(1)) : null;
      if (alFinal) posicion = items.length - 1;
      items.forEach(([clave], i) => {
        const el = document.getElementById(clave);
        if (!el?.getClientRects().length) return;
        const top = el.getBoundingClientRect().top;
        // Al final pueden caber varios capítulos enteros. Respetar el que se ha pedido.
        if (alFinal ? el.contains(destino) && top >= cabecera : top <= limite) posicion = i;
      });
    }
    const activo = capitulos[posicion];
    if (activo === anterior) return;
    anterior?.removeAttribute("aria-current");
    activo.setAttribute("aria-current", "location");
    anterior = activo;
    actual.textContent = activo.textContent;
  }
  if (laboratorio) {
    const observador = new MutationObserver(actualizar);
    for (const seccion of document.querySelectorAll(".lab-seccion")) {
      observador.observe(seccion, { attributes: true, attributeFilter: ["hidden"] });
    }
  } else if (!origenReto) {
    window.addEventListener("scroll", actualizar, { passive: true });
    new ResizeObserver(actualizar).observe(document.querySelector("main")!);
  }
  window.addEventListener("resize", actualizar);
  window.addEventListener("pageshow", actualizar);
  window.addEventListener("hashchange", actualizar);
  actualizar();
}
