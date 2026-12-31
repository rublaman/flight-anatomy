import { trad as t } from "../../idioma";
import { nodo } from "../../ui/formato";
import { tablaLaboratorio } from "../../ui/tabla";
import { bloqueSql } from "../../duckdb/resaltado-sql";
import { leerCaptura, sha256 } from "../../datos/huella";
import sellos from "../../datos/capturas/arquitecturas.json";
import type { Captura } from "./taller";
import type frozen from "../../../public/capturas/frozen.json";
import type quack from "../../../public/capturas/quack.json";
import type dbt from "../../../public/capturas/dbt.json";

type Registros = { frozen: typeof frozen; quack: typeof quack; dbt: typeof dbt };
export type Experimento = keyof Registros;
const base = import.meta.env.BASE_URL;
async function obtener(ruta: string) {
  const respuesta = await fetch(base + ruta, { cache: "no-cache" });
  if (!respuesta.ok) throw new Error();
  return respuesta;
}

async function leer<K extends Experimento>(id: K): Promise<Registros[K]> {
  const datos = await leerCaptura<Registros[K]>(id, sellos[id]);
  if (datos?.escenario !== id) throw new Error();
  for (const e of datos.entradas) {
    const ruta = "datos/" + e.carpeta;
    const m = await (await obtener(ruta + "manifest.json")).json();
    if (m.version !== 3 || m.id_catalogo !== e.catalogo || m.snapshots.id !== e.snapshot ||
        m.ruta.origen !== "JFK" || m.ruta.destino !== "LAX" || m.ventana.inicio_inclusivo !== e.mes + "-01" ||
        m.ventana.fin_exclusivo !== (e.mes === "2026-08" ? "2026-09-01" : "2026-10-01")) throw new Error();
    for (const [nombre, hash] of Object.entries(e.archivos)) {
      if (m.archivos[nombre]?.sha256 !== hash ||
          await sha256(await (await obtener(ruta + nombre)).arrayBuffer()) !== hash) throw new Error();
    }
  }
  return datos;
}

function procedencia(d: Registros[Experimento], detalle: string, ...sql: string[]) {
  const panel = nodo("details");
  const enlace = nodo("a", t("Recording and SHA-256 hashes", "Captura y huellas SHA-256"));
  enlace.href = base + "capturas/" + d.escenario + ".json";
  panel.append(nodo("summary", t("SQL and provenance", "SQL y procedencia")),
    nodo("p", [d.fecha.slice(0, 10), "DuckDB " + d.duckdb, "Python " + d.python, detalle,
      ...d.entradas.map(e => e.mes + " · snapshot " + e.snapshot)].join(" · "), "nota"),
    ...sql.map(bloqueSql), enlace);
  return panel;
}

async function abrirCopia(indice: number): Promise<Captura> {
  const d = await leer("frozen");
  const [inicio, fin] = d.rangos[0];
  const filas = [
    ["Pages", t("Verified export", "Entrega verificada"), "SHA-256 · snapshot 7"],
    ["HTTP 206", t("Partial read", "Lectura parcial"), `${inicio}–${fin} · ${fin - inicio + 1} bytes`],
    ["LOAD ducklake", t("Loaded", "Cargada"), d.ducklake],
    ["ATTACH", t("Blocked", "Bloqueado"), "999 ∉ 64–67"],
  ];
  const tabla = tablaLaboratorio({ columnas: [t("Check", "Control"), t("Result", "Resultado"), t("Evidence", "Evidencia")], filas },
    "Frozen DuckLake", { enConflicto: [indice ? 3 : 0] });
  const origen = procedencia(d, `DuckLake ${d.formato} · ${d.extension} · Chromium ${d.navegador} · Wasm ${d.wasm} · ${d.motor}`, d.sql, d.sqlWasm);
  origen.append(nodo("pre", d.error));
  const contenido = [tabla,
    nodo("p", t("Wasm loaded DuckLake and read a range. Its DuckDB engine rejects storage version 999 of the metadata file. DuckLake 1.1 is the separate catalog specification.",
      "Wasm cargó DuckLake y leyó un rango. Su motor DuckDB rechaza la versión física 999 del archivo de metadatos. DuckLake 1.1 identifica por separado la especificación del catálogo.")),
    nodo("p", t("Parity and cold/warm timing · no data. Stopped before benchmarking.", "Paridad y tiempos en frío y caliente · sin dato. Se detuvo antes de medir."), "nota"),
    origen];
  return {
    resumen: indice ? t("Frozen copy · Wasm could not open the catalog.", "Copia congelada · Wasm no pudo abrir el catálogo.")
      : t("Current path · September manifest and Parquet verified.", "Ruta actual · manifiesto y Parquet de septiembre verificados."),
    resultado: indice ? "bloqueo" : "ok", razon: "formato", contenido,
    evidencia: t("The export comes from snapshot 7. Native DuckDB opens the isolated copy at its own snapshot ",
      "La entrega procede del snapshot 7. DuckDB nativo abre la copia aislada en su propio snapshot ") + d.snapshot + ".",
  };
}

async function agregar(indice: number): Promise<Captura> {
  const d = await leer("quack");
  const { local, clientes, sql } = d.casos[indice];
  const [[n, total, mayor]] = local;
  const filas = [["Local", n, total, mayor], ...clientes.map((c, i) => ["Quack " + (i + 1), ...c.filas[0]])];
  const red = clientes.map((c, i) => ["Quack " + (i + 1), c.solicitudes, c.envio, c.recibido]);
  return {
    resumen: `${n} × DL752 · ${total} min · ${t("maximum", "máximo")} ${mayor} min`,
    resultado: String(total), razon: "servidor",
    contenido: [
      tablaLaboratorio({ columnas: [t("Session", "Sesión"), t("Flights", "Vuelos"), "Σ min", "Max min"], filas }, "DL752"),
      nodo("p", t("HTTP bodies in bytes · client perspective", "Cuerpos HTTP en bytes · desde cada cliente")),
      tablaLaboratorio({ columnas: [t("Client", "Cliente"), "POST", t("Sent", "Envío"), t("Received", "Recepción")], filas: red }, "HTTP"),
      nodo("p", t("The local baseline uses no network. Counts cover logged HTTP bodies through query completion, excluding headers and transport overhead. The server was stopped.",
        "La referencia local no usa red. Se miden los cuerpos HTTP registrados hasta recibir el resultado, sin cabeceras ni sobrecarga de transporte. El servidor se cerró."), "nota"),
      procedencia(d, "Quack " + d.extension + " · 127.0.0.1", sql, "FROM quack_query(?, ?, token = ?)"),
    ],
    evidencia: t("Both clients started without tables. PREPARE_REQUEST contained the full SUM query. Each received one row matching the local control.",
      "Los dos clientes empezaron sin tablas. PREPARE_REQUEST contenía la consulta con SUM. Cada uno recibió una fila igual a la referencia local."),
  };
}

async function reconstruir(indice: number): Promise<Captura> {
  const d = await leer("dbt");
  const resumen = indice === 0 ? d.inicial : d.repeticion;
  const total = resumen.reduce((suma, mes) => suma + Number(mes[1]), 0);
  const fallos = Object.keys(d.errores).length;
  const contenido: HTMLElement[] = [
    nodo("p", "preparacion → hitos → duraciones", "guia-resultado"),
    nodo("p", t("Direct inputs to duraciones", "Dependencias directas de duraciones") + " · " + d.grafo.duraciones.join(" + ")),
  ];
  if (indice === 1) {
    contenido.push(tablaLaboratorio({ columnas: [t("Failed test", "Prueba fallida"), t("Rows", "Filas")],
      filas: Object.entries(d.errores) }, "dbt test"),
      nodo("p", t("A duplicate flight entered preparacion. A takeoff in hitos had no matching flight. The original Parquet files stayed intact.",
        "Se duplicó un vuelo en preparacion. Un despegue de hitos quedó sin vuelo. Los Parquet originales permanecieron intactos.")));
  } else {
    contenido.push(tablaLaboratorio({
      columnas: [t("Month", "Mes"), t("Flights", "Vuelos"), t("Out", "Salida"), t("Air", "Aire"), t("In", "Llegada")],
      filas: resumen,
    }, "dbt build"), nodo("p", t("The last three columns count measured phases. Only valid endpoints contribute. Durations match the export by flight ID in integer microseconds.",
      "Las tres últimas columnas cuentan fases medidas. Solo se restan extremos válidos. Las duraciones coinciden con la entrega por ID de vuelo en microsegundos enteros.")));
  }
  const sql = d.sql;
  contenido.push(procedencia(d, `dbt-duckdb ${d.adaptador} · dbt Core ${d.core}`,
    sql.preparacion, sql.hitos, sql.duraciones, sql.clave_repetida, sql.hito_huerfano, sql.paridad));
  return {
    resumen: indice === 1 ? `dbt test · ${fallos} ${t("failures", "fallos")}`
      : `dbt build × ${indice === 0 ? 1 : 2} · ${total} ${t("flights", "operaciones")} · 0 ${t("failures", "fallos")}`,
    resultado: indice === 1 ? String(fallos) : "0", razon: "limpia", contenido,
    evidencia: t("The second build replaces all three tables from the same copies. Both runs match by ID, date, NULLs and durations.",
      "La segunda construcción sustituye las tres tablas desde las mismas copias. Ambas coinciden por ID, fecha, nulos y duraciones."),
  };
}

export const reproducir = { frozen: abrirCopia, quack: agregar, dbt: reconstruir };
