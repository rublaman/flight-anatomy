import { elemento, nodo } from "../ui/formato";
import { iconoGuia, type IconoGuia } from "./iconos-guia";
import { montarBuscador } from "./buscador";
import { montarSeparadores } from "./separadores";
import "./guia.css";

type Capitulo = [id: string, titulo: string, icono: IconoGuia, grupo?: string];
const secciones: Record<string, Capitulo[]> = {
  "aprende/": [
    ["ejemplo", "Tu primera consulta", "sql"], ["vocabulario", "Leer una tabla", "tabla"], ["sesion", "Archivos y sesión", "carpeta"], ["historia", "Corregir un dato", "historial"],
  ],
  "tecnologia/": [
    ["por-que-duckdb", "Por qué usar DuckDB", "datos", "DuckDB"], ["ducklabs", "DuckLabs y AWS", "historial"],
    ["duckdb-2", "Novedades de 2.0", "lista"],
    ["lectura-asincrona", "Hilos y lectura asíncrona", "reloj"],
    ["benchmark", "Benchmark de Parquet", "barras"], ["entornos", "Dónde ejecutarlo", "mapa"],
    ["duckdb", "Motor de consultas", "sql"], ["indices", "Índices y archivos", "buscar"],
    ["ducklake", "Tablas y versiones", "capas", "DuckLake"], ["acid", "Transacciones ACID", "validar"],
    ["filtros-lago", "Filtros AND y OR", "filtro"],
    ["concurrencia", "Escrituras simultáneas", "unir"],
    ["decisiones", "Comparar formatos", "capas", "Elegir tecnología"],
    ["motores", "Comparar motores", "comparar"],
    ["tienda", "Filtrar ventas", "filtro", "Prácticas con ventas"], ["m5", "Ordenar archivos", "orden"],
    ["mantenimiento", "Volcar filas", "guardar"], ["m6", "Simular la retención", "reloj"],
    ["practicas", "Medir una consulta", "barras", "Prácticas con vuelos"], ["f3", "Unir vuelos e hitos", "unir"],
    ["m3", "Evitar duplicados", "validar"], ["parquet", "Medir columnas", "tabla"], ["almacenamiento", "Recuperar un despegue", "historial"],
    ["local", "Crear un catálogo local", "datos"],
  ],
  "laboratorio/": [
    ["sql-libre", "Escribir SQL", "sql", "Consultas"], ["primeros", "Filas y tipos", "tabla"],
    ["practicar-sql", "SQL guiado", "libro"], ["conceptos", "Leer el plan", "mapa"],
    ["conexion", "Conectar el catálogo", "datos", "DuckLake"], ["practicar-cargas", "Validar un lote", "validar"],
    ["historial-practicas", "Seguir una corrección", "historial"], ["m4", "Comparar versiones", "comparar"],
    ["ducklake-nativo", "Rastrear archivos", "carpeta"],
    ["f7", "Asignar puertas", "puerta", "Revisión de datos"], ["m7", "Resolver conflictos", "unir"],
  ],
  "arquitectura/": [
    ["mapa", "Flujo de datos", "mapa"], ["entrega", "Entrega del mes", "archivo"], ["raw", "De raw a DuckDB", "guardar"],
    ["cobertura", "Medir la cobertura", "barras"], ["datos-del-vuelo", "Origen de los datos", "buscar"],
    ["modelo-del-vuelo", "Tablas y relaciones", "tabla"], ["del-dato-al-grafico", "Cálculo y web", "sql"],
  ],
  "otro-vuelo/": [
    ["prueba-sql", "1. Filtrar con SQL", "filtro"], ["practica-reloj", "Practicar con horarios", "reloj"], ["prueba-vuelos", "2. Investigar vuelos", "buscar"],
    ["prueba-historia", "3. Recuperar una versión", "historial"], ["prueba-conceptos", "4. Elegir herramienta", "capas"], ["prueba-fin", "Informe", "archivo"],
  ],
};
// Un mismo orden para el menú, el recorrido de portada y el final de cada página.
const paginas: { ruta: string; nombre: string; icono: IconoGuia; accion?: string; objetivo?: string }[] = [
  { ruta: "", nombre: "Inicio", icono: "inicio" },
  { ruta: "aprende/", nombre: "Desde cero", icono: "libro", accion: "Empezar desde cero",
    objetivo: "Filtra tres salidas, suma los minutos y recupera el total anterior a una corrección." },
  { ruta: "tecnologia/", nombre: "DuckDB y DuckLake", icono: "datos", accion: "Ver cómo funcionan DuckDB y DuckLake",
    objetivo: "Prueba DuckDB, descubre qué cambia en 2.0 y aprende a recuperar una versión con DuckLake." },
  { ruta: "caso/", nombre: "Caso DL752", icono: "vuelo", accion: "Investigar el DL752",
    objetivo: "Calcula los tres tramos con SQL y comprueba los 97 minutos con los horarios reales." },
  { ruta: "arquitectura/", nombre: "Arquitectura", icono: "mapa", accion: "Recorrer la arquitectura",
    objetivo: "Sigue los datos desde los archivos originales hasta el gráfico que ves en el navegador." },
  { ruta: "laboratorio/", nombre: "Laboratorio", icono: "laboratorio", accion: "Practicar en el laboratorio",
    objetivo: "Escribe SQL, pon a prueba la carga de un mes y resuelve dos cambios en conflicto." },
  { ruta: "otro-vuelo/", nombre: "Reto final", icono: "meta", accion: "Resolver el reto final",
    objetivo: "Elige otros dos viajes, contrasta sus horarios y descarga tu informe." },
];

function montarRecorrido(ruta: string, enlaces: HTMLAnchorElement[]) {
  const portada = document.getElementById("etapas-portada");
  if (portada) {
    paginas.forEach(({ nombre, objetivo, icono }, i) => {
      if (!objetivo) return;
      const paso = nodo("li");
      const enlace = nodo("a");
      enlace.href = enlaces[i].href;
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
    anterior.prepend(nodo("span", "Página anterior, ", "sr-only"));
    anterior.href = enlaces[i - 1].href;
    pie.append(anterior);
  } else {
    const reloj = nodo("a", "Volver al reloj del DL752");
    reloj.href = "#dos-vuelos";
    pie.append(reloj);
  }
  const siguiente = nodo("a", paginas[i + 1]?.accion ?? "Volver al inicio", paginas[i + 1] ? "hero-accion" : undefined);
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
  abrir.append(nodo("span", "Páginas"));
  abrir.setAttribute("aria-label", "Páginas");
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
  if (ruta === "caso/") items.push(["ampliacion", "Datos y consola SQL", "datos"]);
  if (items.length) montarIndice(main, items, ruta);
}

function montarIndice(main: HTMLElement, items: Capitulo[], ruta: string) {
  const laboratorio = ruta === "laboratorio/";
  const etiqueta = laboratorio ? "Ejercicios" : "Índice";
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
      referencia = capitulo.destino.id === "prueba-fin" ? "" : "Opcional";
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
