import { vuelos } from "../../vuelos/dl752";
import { elemento, nodo } from "../../ui/formato";
import { iconoGuia, type IconoGuia } from "../../navegacion/iconos-guia";
import { minutos } from "../../vuelos/rastro";
import { montarSecuencia, type Paso } from "../../ui/secuencia";
import "./comparacion-motores.css";

type Etapa = [icono: IconoGuia, titulo: string, detalle: string];
type Ruta = { motor: string; etapas: [Etapa, Etapa, Etapa] };
type Alternativa = Ruta & { explicaciones: [string, string, string] };

const resultado = vuelos.map(v => minutos(v.tiempos, 0) + " min").join(" y ");
const duckdb: Ruta = {
  motor: "DuckDB",
  etapas: [
    ["archivo", "Parquet local", "En tu portátil"],
    ["sql", "SQL integrado", "4 de 25 columnas"],
    ["tabla", "2 filas locales", resultado],
  ],
};
const alternativas: Record<string, Alternativa> = {
  clickhouse: {
    motor: "ClickHouse",
    etapas: [
      ["datos", "Tabla compartida", "En el servidor"],
      ["mapa", "SQL por la red", "Calcula el servidor"],
      ["tabla", "2 filas por la red", resultado],
    ],
    explicaciones: [
      "Con DuckDB puedes empezar por el archivo que acabas de recibir. En este ejemplo de ClickHouse el equipo ya tiene la tabla en un servidor común.",
      "DuckDB usa la CPU de tu equipo. Con ClickHouse envías la consulta al servidor, que filtra allí mismo. Ambos motores pueden leer por columnas.",
      "El servidor devuelve solo dos filas. Si muchas personas consultan el mismo informe, centralizar los datos y el cálculo puede compensar el viaje por la red.",
    ],
  },
  polars: {
    motor: "Polars",
    etapas: [
      ["archivo", "Parquet local", "En tu portátil"],
      ["filtro", "Plan de DataFrame", "4 de 25 columnas"],
      ["tabla", "2 filas locales", resultado],
    ],
    explicaciones: [
      "Los dos leen el mismo Parquet en tu equipo. Puedes explorar una entrega con cualquiera de ellos sin desplegar un servicio.",
      "En DuckDB escribes una consulta SQL. En Polars encadenas filtros y selección de columnas en un DataFrame diferido. Ambos pueden descartar trabajo al leer.",
      "El resultado queda en tu programa. DuckDB encaja si quieres reutilizar el SQL del informe. Polars encaja si ya transformas los datos con DataFrames.",
    ],
  },
  sqlite: {
    motor: "SQLite",
    etapas: [
      ["datos", "Base local", "Vuelos ya cargados"],
      ["buscar", "SQL integrado", "Búsqueda por índice"],
      ["tabla", "2 filas locales", resultado],
    ],
    explicaciones: [
      "Ambos se integran en la aplicación. DuckDB abre el Parquet directamente. En este ejemplo, SQLite parte de una tabla local preparada de antemano.",
      "DuckDB recorre en bloques las columnas del vuelo. SQLite puede localizar las dos filas mediante un índice por aerolínea, número y fecha.",
      "Para buscar y editar un vuelo cada vez, una tabla indexada en SQLite puede ser suficiente. Para agregar muchos meses de Parquet, DuckDB permite consultar los archivos directamente.",
    ],
  },
};

function recorrido({ motor, etapas }: Ruta) {
  const camino = nodo("div", undefined, "ruta-motor");
  camino.append(nodo("strong", motor));
  for (const [icono, titulo, detalle] of etapas) {
    const etapa = nodo("div");
    etapa.append(iconoGuia(icono), nodo("b", titulo), nodo("span", detalle));
    camino.append(etapa);
  }
  return camino;
}

export function montarComparacionMotores() {
  const botones = document.querySelectorAll<HTMLButtonElement>("[data-rival]");
  const rutas = elemento("rutas-motores");
  const secuencia = montarSecuencia(elemento("pasos-motores"), "Recorrido de la consulta en cada motor");
  const pasos: Omit<Paso, "texto">[] = [
    { nombre: "Datos", icono: "archivo", titulo: "¿Dónde están los vuelos?" },
    { nombre: "Cálculo", icono: "filtro", titulo: "¿Quién hace el trabajo?" },
    { nombre: "Resultado", icono: "tabla", titulo: "¿Qué recibe la aplicación?" },
  ];
  let actual = 0;
  function comparar(clave: string) {
    const rival = alternativas[clave];
    botones.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.rival === clave)));
    rutas.replaceChildren(recorrido(duckdb), recorrido(rival));
    const etapas = pasos.map((paso, i) => ({ ...paso, texto: rival.explicaciones[i] }));
    secuencia.cargar(etapas, i => {
      actual = i;
      for (const camino of rutas.children) {
        Array.from(camino.children).forEach((celda, j) => celda.toggleAttribute("data-activa", j === i + 1));
      }
    }, actual);
  }
  botones.forEach(b => b.addEventListener("click", () => comparar(b.dataset.rival!)));
  comparar("clickhouse");
}
