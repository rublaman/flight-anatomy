import { elemento, nodo } from "./formato";
import "./guia.css";

type Capitulo = [id: string, titulo: string];
const secciones: Record<string, Capitulo[]> = {
  "": [],
  "aprende/": [
    ["ejemplo", "Tu primera consulta"], ["vocabulario", "Leer una tabla"], ["historia", "Corregir un dato"],
    ["historial-real", "El despegue del DL752"],
  ],
  "tecnologia/": [
    ["motor", "DuckDB"], ["parquet", "Parquet"], ["almacenamiento", "DuckLake"],
    ["catalogos", "Práctica local"], ["escritura", "Historial en SQL"], ["decisiones", "Decisiones"],
  ],
  "laboratorio/": [
    ["sql-libre", "SQL libre"], ["conceptos", "Plan de ejecución"], ["conexion", "Conectar DuckLake"],
    ["practicar-cargas", "Cargar un lote"], ["ducklake-nativo", "Historial de archivos"],
  ],
  "arquitectura/": [
    ["mapa", "Flujo de datos"], ["entrega", "Entrega del mes"], ["datos-del-vuelo", "Fuentes"],
    ["modelo-del-vuelo", "Modelo"], ["del-dato-al-grafico", "Cálculo y web"],
  ],
  "otro-vuelo/": [
    ["prueba-sql", "1. Filtrar con SQL"], ["prueba-vuelos", "2. Investigar vuelos"],
    ["prueba-historia", "3. Recuperar una versión"], ["prueba-conceptos", "4. Elegir herramienta"], ["prueba-fin", "Informe"],
  ],
};
const paginas = [
  ["", "Inicio"], ["aprende/", "Desde cero"], ["caso/", "Caso DL752"],
  ["tecnologia/", "DuckDB y DuckLake"], ["laboratorio/", "Laboratorio"],
  ["arquitectura/", "Arquitectura"], ["otro-vuelo/", "Reto final"],
];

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
  if (ruta === "tecnologia/" && ["ejemplo","historia","historial-real"].includes(hash)) {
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
  const anclas = paginas.map(([pagina, nombre]) => {
    const enlace = nodo("a", nombre);
    enlace.href = base + pagina + (pagina === "laboratorio/" ? "#sql-libre" : "");
    lista.append(enlace);
    return { pagina, enlace };
  });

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
  anclas.find(ancla => ancla.pagina === pagina)?.enlace.setAttribute("aria-current", "page");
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
  const alias: Record<string, string> = {
    corregir: "ducklake-nativo", prestaciones: "ducklake-nativo", ducklake: "practicar-cargas",
  };
  let anterior: HTMLAnchorElement | undefined;
  function actualizar() {
    let posicion = 0;
    if (origenReto) posicion = 1;
    else if (laboratorio) {
      const hash = location.hash.slice(1);
      const id = Object.hasOwn(alias, hash) ? alias[hash] : hash;
      posicion = items.findIndex(([clave]) => clave === id);
      if (posicion < 0) posicion = 1;
    } else {
      const limite = Math.max(0, indice.getBoundingClientRect().bottom) + Math.min(innerHeight * .2, 130);
      items.forEach(([clave], i) => {
        const el = document.getElementById(clave);
        if (el?.getClientRects().length && el.getBoundingClientRect().top <= limite) posicion = i;
      });
      if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) posicion = items.length - 1;
    }
    const activo = capitulos[posicion];
    if (activo === anterior) return;
    anterior?.removeAttribute("aria-current");
    activo.setAttribute("aria-current", "location");
    anterior = activo;
    actual.textContent = activo.textContent;
  }
  if (!laboratorio && !origenReto) {
    window.addEventListener("scroll", actualizar, { passive: true });
    new ResizeObserver(actualizar).observe(document.querySelector("main")!);
  }
  window.addEventListener("resize", actualizar);
  window.addEventListener("pageshow", actualizar);
  window.addEventListener("hashchange", actualizar);
  actualizar();
}
