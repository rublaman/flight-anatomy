import { elemento, nodo } from "./formato";

type Pagina = [nombre: string, ruta: string, enlaces: [string, string, string?][]];
const paginas: Pagina[] = [
  ["Inicio", "", [
    ["inicio", "El proyecto"], ["dos-vuelos", "Los 97 minutos"], ["stack", "Tecnologías del proyecto"],
  ]],
  ["Tecnología", "tecnologia/", [
    ["tecnologia", "DuckDB y DuckLake"], ["motor", "Ejecución de SQL"], ["almacenamiento", "Tablas y versiones"],
    ["catalogos", "Conectar el catálogo"], ["escritura", "Crear y consultar tablas"], ["decisiones", "Cuándo usar cada uno"],
  ]],
  ["Aprende", "aprende/", [
    ["ejemplo", "1. Consultar tres filas"], ["historia", "2. Recuperar un informe"], ["historial-real", "Del ejemplo al DL752"],
  ]],
  ["Caso DL752", "caso/", [
    ["horarios", "1. Horarios"], ["duckdb", "2. Taller de SQL", "laboratorio/"],
    ["comparar", "3. Comparar vuelos", "caso/?mes=2026-09"], ["experimento", "4. Simular una corrección", "laboratorio/"],
    ["versiones", "5. Historial de DuckLake", "laboratorio/"], ["resumen-guia", "6. Resumen del DL752"],
  ]],
  ["Otro vuelo", "otro-vuelo/", [
    ["prueba", "Investiga otro vuelo"], ["prueba-sql", "1. Filtrar con SQL"], ["prueba-vuelos", "2. Comparar dos vuelos"],
    ["prueba-historia", "3. Recuperar una versión"], ["prueba-conceptos", "4. Elegir herramienta"], ["prueba-fin", "Progreso e informe"],
  ]],
  ["Laboratorio", "laboratorio/", [
    ["conceptos", "Motor y extensiones"], ["conexion", "Conexión nativa"], ["sql-libre", "SQL libre"],
    ["practicar-cargas", "Cargar un lote"], ["ducklake-nativo", "Comparar versiones"],
  ]],
  ["Arquitectura", "arquitectura/", [
    ["arquitectura", "Flujo de datos"], ["datos-del-vuelo", "Fuentes"], ["modelo-del-vuelo", "Modelo"],
    ["del-dato-al-grafico", "Cálculo y web"],
  ]],
];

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
  abrir.type = "button";
  abrir.setAttribute("aria-expanded", "false");
  abrir.setAttribute("aria-controls", "paginas");
  const lista = nodo("div");
  lista.id = "paginas";
  nav.append(abrir, lista);
  const enlaces = new Map<string, HTMLAnchorElement>();
  const grupos = paginas.map(([titulo, pagina, items]) => {
    const grupo = nodo("details");
    const panel = nodo("div");
    grupo.append(nodo("summary", titulo), panel);
    for (const [id, nombre, destino = pagina] of items) {
      const enlace = nodo("a", nombre);
      enlace.href = base + destino + "#" + id;
      enlaces.set(id, enlace);
      panel.append(enlace);
    }
    lista.append(grupo);
    return grupo;
  });
  function cerrar() {
    grupos.forEach(g => g.open = false);
    abrir.setAttribute("aria-expanded", "false");
  }
  abrir.addEventListener("click", () => {
    if (abrir.getAttribute("aria-expanded") === "true") cerrar();
    else abrir.setAttribute("aria-expanded", "true");
  });
  document.addEventListener("click", e => {
    const objetivo = e.target as Element;
    if (!nav.contains(objetivo) || objetivo.closest("a")) cerrar();
    else if (objetivo.closest("summary")) grupos.forEach(g => { if (!g.contains(objetivo)) g.open = false; });
  });
  nav.addEventListener("focusout", e => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget as Node)) cerrar();
  });
  // Un toque debe terminar antes de replegar el grupo anterior y mover su destino.
  nav.addEventListener("focusin", e => {
    if (e.target instanceof Element && e.target.matches(":focus-visible")) {
      grupos.forEach(g => { if (!g.contains(e.target as Node)) g.open = false; });
    }
  });
  nav.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const abierto = grupos.find(g => g.open);
    if (abierto) {
      abierto.open = false;
      abierto.querySelector("summary")!.focus();
    } else {
      cerrar();
      abrir.focus();
    }
  });
  const items = paginas.find(([,p]) => p === ruta)?.[2] ?? [];
  function seccion() {
    const id = location.hash.slice(1);
    if (ruta === "laboratorio/") {
      const alias: Record<string,string> = { corregir:"ducklake-nativo", prestaciones:"ducklake-nativo", ducklake:"practicar-cargas" };
      return alias[id] ?? (enlaces.has(id) && id !== "inicio" ? id : "conceptos");
    }
    if (origenReto) return "prueba-vuelos";
    const limite = Math.max(nav.getBoundingClientRect().bottom + 110, innerHeight * .3);
    const visibles = items.filter(([key]) => {
      const el = document.getElementById(key);
      return el && el.getClientRects().length && el.getBoundingClientRect().top <= limite;
    });
    if (window.scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) {
      return items.find(([key]) => key === id && (document.getElementById(key)?.getBoundingClientRect().top ?? -1) >= 0)?.[0] ?? items.at(-1)?.[0];
    }
    return (visibles.at(-1) ?? items[0])?.[0];
  }
  let anterior: HTMLAnchorElement | undefined;
  function actualizar() {
    const activo = enlaces.get(seccion() ?? "");
    if (activo === anterior) return;
    anterior?.removeAttribute("aria-current");
    activo?.setAttribute("aria-current", "location");
    anterior = activo;
  }
  window.addEventListener("scroll", actualizar, { passive: true });
  window.addEventListener("resize", actualizar);
  window.addEventListener("pageshow", actualizar);
  window.addEventListener("hashchange", actualizar);
  actualizar();
}
