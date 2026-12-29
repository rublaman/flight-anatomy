import { elemento, nodo } from "../ui/formato";
import { iconoGuia, type IconoGuia } from "./iconos-guia";
import "./buscador.css";

type Destino = { destino: string; pagina: string; titulo: string; icono: IconoGuia };

// El índice del caso se construye en su propia página. Aquí se incluyen también
// sus accesos directos, los de la portada y las prácticas dentro de un capítulo.
const accesos: [string, string, string, IconoGuia][] = [
  ["#dos-vuelos", "Inicio", "Comparar los dos viernes en el minuto 80", "reloj"],
  ["caso/#comparar", "Caso DL752", "Comparador de vuelos de agosto y septiembre", "barras"],
  ["#datos", "Inicio", "Los tres tramos y los 97 minutos", "vuelo"],
  ["#originales", "Inicio", "Leer los archivos originales", "archivo"],
  ["#recorrido", "Inicio", "De la hora local al gráfico", "reloj"],
  ["#primera-consulta", "Inicio", "Consultar septiembre con SQL", "sql"],
  ["#stack", "Inicio", "Guía de las seis páginas", "lista"],
  ["caso/#horarios", "Caso DL752", "Horarios de salida y llegada", "reloj"],
  ["caso/#duckdb", "Caso DL752", "Taller SQL con los dos vuelos reales", "sql"],
  ["caso/#experimento", "Caso DL752", "Simular otro despegue", "laboratorio"],
  ["caso/#versiones", "Caso DL752", "Versiones del despegue en DuckLake", "historial"],
  ["caso/#resumen-guia", "Caso DL752", "Conclusión del caso", "validar"],
  ["caso/#ampliacion", "Caso DL752", "Origen de los datos y archivos del mes", "carpeta"],
  ["caso/#mesa", "Caso DL752", "Consola SQL del comparador", "datos"],
  ["caso/#informe-m8", "Caso DL752", "Defender el informe con dos filas", "archivo"],
  ["laboratorio/#f1", "Laboratorio", "Contar filas con LIMIT", "tabla"],
  ["laboratorio/#m1", "Laboratorio", "Comparar una vista y una copia", "comparar"],
  ["laboratorio/#f2", "Laboratorio", "Conservar los ceros de los códigos", "archivo"],
  ["laboratorio/#m2", "Laboratorio", "Detectar conflictos entre dos envíos", "validar"],
  ["tecnologia/#migracion-sql", "DuckDB y DuckLake", "Convertir minutos a segundos con lambda en SQL", "sql"],
  ["tecnologia/#grupos-parquet", "DuckDB y DuckLake", "Grupos de filas en Parquet, tamaño y tiempo en S3", "barras"],
  ["tecnologia/#f5", "DuckDB y DuckLake", "Filtrar grupos de filas en Parquet", "filtro"],
  ["tecnologia/#plan-grupos", "DuckDB y DuckLake", "Del SQL a la agregación por tienda", "barras"],
  ["tecnologia/#flujo-lectura", "DuckDB y DuckLake", "Lectura de Parquet y borrados", "archivo"],
  ["tecnologia/#flujo-escritura", "DuckDB y DuckLake", "Escritura y COMMIT de una corrección", "guardar"],
  ["tecnologia/#flujo-versiones", "DuckDB y DuckLake", "Versiones y consultas históricas", "capas"],
  ["tecnologia/#flujo-rollback", "DuckDB y DuckLake", "Descartar una corrección con ROLLBACK", "historial"],
  ["arquitectura/#calculo", "Arquitectura", "Pasar los horarios de BTS a UTC", "reloj"],
  ["arquitectura/#catalogo", "Arquitectura", "Consultar el catálogo de DuckLake", "capas"],
];

const pistas: Record<string, string> = {
  "#originales": "BTS publica horarios. IEM recoge partes METAR del tiempo. ADS-B aporta posiciones.",
  "#datos": "Los hitos separan el tiempo en JFK, en el aire y en LAX. La duración y el retraso miden cosas distintas.",
  "#recorrido": "UTC es la referencia horaria común para Nueva York y Los Ángeles.",
  "#primera-consulta": "Cuenta salidas previstas, cancelaciones y tiempos en JFK con el Parquet de septiembre.",
  "aprende/#ejemplo": "Filtra tres salidas ficticias y cambia la suma por la media.",
  "aprende/#vocabulario": "SELECT, FROM y WHERE. Agrupa con GROUP BY y compara COUNT(*) con COUNT(minutos) cuando hay NULL.",
  "aprende/#sesion": "CSV, JSON, vistas y tablas temporales en DuckDB-Wasm.",
  "tecnologia/#por-que-duckdb": "Por qué se populariza este motor de SQL y cómo consultar Parquet sin importar los datos.",
  "tecnologia/#ducklabs": "La compra de DuckLabs por Amazon, Athena y el papel de DuckDB Foundation en la licencia MIT.",
  "tecnologia/#duckdb-2": "DuckDB 2.0 LTS, lecturas asíncronas, VARIANT, Quack, CONNECT, EXPLAIN (SQL), CREATE TRIGGER y migración de archivos .duckdb.",
  "tecnologia/#benchmark": "Rendimiento de la lectura asíncrona en DuckDB 2.0.0-dev frente a 1.5.5 con TPC-H en Amazon S3 y SSD local.",
  "tecnologia/#lectura-asincrona": "Lectura síncrona y asíncrona en DuckDB 2.0. Simula la espera de la CPU, los hilos de E/S y la latencia.",
  "tecnologia/#motores": "DuckDB frente a ClickHouse, Polars y SQLite. SQL local, DataFrames y servidor compartido.",
  "tecnologia/#entornos": "DuckDB en local con Python, DuckDB-Wasm y Frozen DuckLake en el navegador, AWS Lambda con S3 o un servidor.",
  "tecnologia/#duckdb": "Sigue una suma por bloques con y sin GROUP BY.",
  "tecnologia/#ducklake": "Del data lake al lakehouse. El catálogo registra qué archivos pertenecen a cada versión o snapshot.",
  "tecnologia/#acid": "Atomicidad, consistencia, aislamiento y durabilidad al corregir un vuelo en DuckLake.",
  "tecnologia/#filtros-lago": "DuckLake 1.1, migración del catálogo y descarte de archivos Parquet por fecha y origen en el snapshot 13.",
  "tecnologia/#decisiones": "Compara DuckLake, Iceberg, Delta Lake y Hudi.",
  "tecnologia/#f3": "Un JOIN relaciona filas de distintas tablas. Prueba con dos viajes y ocho hitos.",
  "tecnologia/#concurrencia": "Qué pasa cuando dos escritores intentan confirmar cambios a la vez.",
  "tecnologia/#m6": "Comprueba qué versiones necesita un informe antes de caducar snapshots.",
  "tecnologia/#parquet": "Parquet organiza los datos por columnas. Examina qué lee la consulta.",
  "tecnologia/#local": "Configura un catálogo con DuckDB, PostgreSQL o SQLite.",
  "arquitectura/#mapa": "Sigue los datos desde BTS hasta GitHub Pages y el navegador.",
  "arquitectura/#entrega": "El manifiesto identifica la versión, las fuentes y las huellas SHA-256 de los archivos.",
  "arquitectura/#cobertura": "Compara operaciones, hitos y viajes con los tres tramos medidos.",
  "laboratorio/#sql-libre": "Edita el CSV y compara COUNT(*) con COUNT(DISTINCT vuelo) en el navegador.",
  "laboratorio/#practicar-cargas": "Simula la validación de un lote, los duplicados y la vuelta atrás con rollback.",
  "caso/#horarios": "Compara la hora local y UTC en los cuatro relojes de BTS.",
  "caso/#comparar": "Investiga las duraciones, las estimaciones ADS-B y los partes METAR.",
  "caso/#experimento": "Prueba COMMIT y ROLLBACK en una tabla temporal.",
  "caso/#mesa": "Ejecuta consultas y examina el plan con EXPLAIN.",
};

const alias: Record<string, string> = {
  "laboratorio/#historial-practicas": "F4",
  "tecnologia/#mantenimiento": "F6",
  "tecnologia/#filtros-lago": "file pruning",
  "arquitectura/#cobertura": "F8",
  "caso/#ampliacion": "descargas Parquet manifiesto",
  "caso/#comparar": "retraso viento lluvia",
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
  abrir.title = "Buscar en la guía (Ctrl o ⌘ + K)";
  abrir.setAttribute("aria-label", "Buscar en la guía");
  abrir.append(iconoGuia("buscar"), nodo("span", "Buscar"));
  elemento("tema").before(abrir);

  const dialogo = nodo("dialog", undefined, "busqueda");
  dialogo.setAttribute("closedby", "any");
  dialogo.setAttribute("aria-label", "Buscar en la guía");
  const cabecera = nodo("div");
  const campo = nodo("input");
  campo.type = "search";
  campo.autofocus = true;
  campo.placeholder = "SQL, UTC, Parquet…";
  campo.setAttribute("aria-label", "Buscar conceptos, páginas y ejercicios");
  const cerrar = nodo("button", "Cerrar");
  cerrar.type = "button";
  cerrar.onclick = () => dialogo.close();
  cabecera.append(iconoGuia("buscar"), campo, cerrar);
  const recuento = nodo("p");
  recuento.setAttribute("role", "status");
  const lista = nodo("nav");
  lista.setAttribute("aria-label", "Resultados de búsqueda");
  dialogo.append(cabecera, recuento, lista);
  document.body.append(dialogo);

  function buscar() {
    const termino = normalizar(campo.value.trim()).replace(/^que es (un |una |el |la )?/, "").trim();
    const palabras = termino.split(/\s+/);
    const relevancia = (item: Destino) => item.destino.endsWith("#" + termino) ? 2 : Number(normalizar(item.titulo).includes(termino));
    const resultados = termino
      ? entradas.filter(item => palabras.every(p => item.texto.includes(p)))
          .sort((a, b) => relevancia(b) - relevancia(a))
      : sugerencias.map(id => entradas.find(item => item.destino === id)!);
    recuento.textContent = !termino ? "Por dónde empezar" : resultados.length === 0
      ? "No hay coincidencias. Prueba con «vuelo», «catálogo» o «SQL»."
      : resultados.length === 1 ? "1 resultado" : resultados.length + " resultados";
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
