import { trad } from "../../idioma";
import { vuelos } from "../../vuelos/dl752";
import { elemento, nodo } from "../../ui/formato";
import { iconoGuia, type IconoGuia } from "../../navegacion/iconos-guia";
import { minutos } from "../../vuelos/rastro";
import { montarSecuencia, type Paso } from "../../ui/secuencia";
import "./comparacion-motores.css";

type Etapa = [icono: IconoGuia, titulo: string, detalle: string];
type Ruta = { motor: string; etapas: [Etapa, Etapa, Etapa] };
type Alternativa = Ruta & { explicaciones: [string, string, string] };

const resultado = vuelos.map(v => minutos(v.tiempos, 0) + " min").join(trad(" and ", " y "));
const duckdb: Ruta = {
  motor: "DuckDB",
  etapas: [
    ["archivo", trad("Local Parquet", "Parquet local"), trad("On your laptop", "En tu portátil")],
    ["sql", trad("Embedded SQL", "SQL integrado"), trad("4 of 25 columns", "4 de 25 columnas")],
    ["tabla", trad("2 local rows", "2 filas locales"), resultado],
  ],
};
const alternativas: Record<string, Alternativa> = {
  clickhouse: {
    motor: "ClickHouse",
    etapas: [
      ["datos", trad("Shared table", "Tabla compartida"), trad("On the server", "En el servidor")],
      ["mapa", trad("SQL over the network", "SQL por la red"), trad("Server-side processing", "Calcula el servidor")],
      ["tabla", trad("2 rows over the network", "2 filas por la red"), resultado],
    ],
    explicaciones: [
      trad("With DuckDB you can start with the file you just received. In this ClickHouse example, the team already has the table on a common server.", "Con DuckDB puedes empezar por el archivo que acabas de recibir. En este ejemplo de ClickHouse el equipo ya tiene la tabla en un servidor común."),
      trad("DuckDB uses the CPU on your computer. In this example, ClickHouse filters the data on the server. Both engines can read data by column.", "DuckDB usa la CPU de tu equipo. Con ClickHouse envías la consulta al servidor, que filtra allí mismo. Ambos motores pueden leer por columnas."),
      trad("The server returns only two rows. If many people run the same report, sharing the data and computing resources can outweigh the cost of sending queries over the network.", "El servidor devuelve solo dos filas. Si muchas personas consultan el mismo informe, centralizar los datos y el cálculo puede compensar el viaje por la red."),
    ],
  },
  polars: {
    motor: "Polars",
    etapas: [
      ["archivo", trad("Local Parquet", "Parquet local"), trad("On your laptop", "En tu portátil")],
      ["filtro", trad("DataFrame plan", "Plan de DataFrame"), trad("4 of 25 columns", "4 de 25 columnas")],
      ["tabla", trad("2 local rows", "2 filas locales"), resultado],
    ],
    explicaciones: [
      trad("Both engines read the same local Parquet file. You can explore the data without deploying a service.", "Los dos leen el mismo Parquet en tu equipo. Puedes explorar una entrega con cualquiera de ellos sin desplegar un servicio."),
      trad("In DuckDB you write SQL. In Polars you chain filters and column selections on a LazyFrame. Both engines can push filters and column selection down to the scan.", "En DuckDB escribes una consulta SQL. En Polars encadenas filtros y selección de columnas en un DataFrame diferido. Ambos pueden descartar trabajo al leer."),
      trad("The result stays in your program. DuckDB fits if you want to reuse the SQL from the report. Polars fits if you already transform data with DataFrames.", "El resultado queda en tu programa. DuckDB encaja si quieres reutilizar el SQL del informe. Polars encaja si ya transformas los datos con DataFrames."),
    ],
  },
  sqlite: {
    motor: "SQLite",
    etapas: [
      ["datos", trad("Local database", "Base local"), trad("Flights already loaded", "Vuelos ya cargados")],
      ["buscar", trad("Embedded SQL", "SQL integrado"), trad("Index lookup", "Búsqueda por índice")],
      ["tabla", trad("2 local rows", "2 filas locales"), resultado],
    ],
    explicaciones: [
      trad("Both engines run inside the application. DuckDB reads the Parquet file directly. In this example, SQLite starts with a local table that already contains the flights.", "Ambos se integran en la aplicación. DuckDB abre el Parquet directamente. En este ejemplo, SQLite parte de una tabla local preparada de antemano."),
      trad("DuckDB processes columns in batches. SQLite can find both rows using an index on carrier, flight number and date.", "DuckDB recorre en bloques las columnas del vuelo. SQLite puede localizar las dos filas mediante un índice por aerolínea, número y fecha."),
      trad("For looking up and editing one flight at a time, an indexed SQLite table may be enough. To aggregate several months of Parquet data, DuckDB can query the files directly.", "Para buscar y editar un vuelo cada vez, una tabla indexada en SQLite puede ser suficiente. Para agregar muchos meses de Parquet, DuckDB permite consultar los archivos directamente."),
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
  const secuencia = montarSecuencia(elemento("pasos-motores"), trad("Query execution path per engine", "Recorrido de la consulta en cada motor"));
  const pasos: Omit<Paso, "texto">[] = [
    { nombre: trad("Data", "Datos"), icono: "archivo", titulo: trad("Where are the flights?", "¿Dónde están los vuelos?") },
    { nombre: trad("Calculation", "Cálculo"), icono: "filtro", titulo: trad("Who does the work?", "¿Quién hace el trabajo?") },
    { nombre: trad("Result", "Resultado"), icono: "tabla", titulo: trad("What does the application receive?", "¿Qué recibe la aplicación?") },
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
