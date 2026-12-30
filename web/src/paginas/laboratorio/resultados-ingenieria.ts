import { trad as t } from "../../idioma";
import { nodo } from "../../ui/formato";
import { tablaLaboratorio } from "../../ui/tabla";
import { bloqueSql } from "../../duckdb/resaltado-sql";
import { suma } from "./evidencia-historial";
import type grabacion from "../../../public/capturas/ingenieria.json";

export type Captura = typeof grabacion;

const min = (us: number) => us / 60_000_000;
const tabla = (columnas: string[], filas: unknown[][], titulo: string) => {
  const panel = nodo("div");
  if (columnas.length >= 5) panel.classList.add("ingenieria-tabla");
  panel.append(nodo("h4", titulo), tablaLaboratorio({ columnas, filas }, titulo));
  for (const celda of panel.querySelectorAll<HTMLTableCellElement>("td")) {
    celda.dataset.columna = columnas[celda.cellIndex];
  }
  return panel;
};

function avisos({ avisos }: Captura, indice: number) {
  const n = indice + 2;
  const estados: Record<string, string> = {
    OK: t("Accepted", "Aceptado"), NULL: t("Missing minutes", "Faltan minutos"),
    tipo: t("Minutes as text", "Minutos en texto"), id: t("ID as text", "ID en texto"),
  };
  const originales = avisos.parametros[0];
  const [numero, original, , , , , estado] = avisos.filas[indice + 1];
  const json = JSON.parse(originales[indice + 1]);
  const esperado = typeof json.id !== "number" ? "id" : !("minutos" in json) ? "NULL" : typeof json.minutos !== "number" ? "tipo" : "OK";
  if (numero !== n || originales[indice + 1] !== original || estado !== esperado) throw new Error("incompatible");
  const contenido: HTMLElement[] = [nodo("p", t("Compare each original message with the two extracted fields. n is the arrival order, id identifies the departure.",
    "Compara cada original con los dos campos extraídos. n indica el orden de entrada e id identifica la salida."))];
  for (const ok of [true, false]) {
    const registros = avisos.filas.filter(f => (f[6] === "OK") === ok);
    contenido.push(tabla(["n", "JSON", "tipo_id", "tipo_min", "id", "minutos", t("Check", "Control")],
      registros.map(f => [...f.slice(0,6), estados[String(f[6])]]),
      ok ? t("Valid types", "Tipos válidos") : t("Rejected alerts", "Rechazos")));
  }
  return { prediccion: estado === "OK" ? 0 : estado === "NULL" ? 1 : 2, resumen: `${n} · ${original} → ${estados[String(estado)]}`, contenido, sql: avisos.sql };
}

function auditoria(datos: Captura, indice: number) {
  const { casos, sql } = datos.avisos.auditoria;
  const caso = casos[indice];
  const [preparar, lote, claves, corregir, leer] = sql;
  const [id, minutos, antes, despues] = caso.despues[0];
  const duplicado = caso.duplicados.length > 0;
  const contenido: HTMLElement[] = [
    nodo("p", t("Alert numbers", "Números de aviso") + " · " + caso.orden.join(" → ") + " · " +
      (duplicado ? t("ID 1 appeared twice. MERGE was skipped.", "ID 1 aparece dos veces. Se omitió MERGE.") :
      t("One row for ID 1. Only a different value triggers UPDATE.", "Una fila para el ID 1. Solo un valor distinto provoca UPDATE."))),
    tabla([t("Read", "Lectura"), "id", "minutos", "OLD", "NEW"],
      [[t("Inside", "Dentro"), ...caso.durante[0]], [caso.fin, id, minutos, antes, despues]], "salidas LEFT JOIN cambios"),
    nodo("p", t("Compare the two input orders with the transaction that was rolled back. NULL in both audit columns means there is no entry.",
      "Contrasta los dos órdenes con la transacción revertida. NULL en ambas columnas de auditoría indica que no hay registro.")),
    tabla(["n", t("Repeated IDs", "ID repetidos"), "min", "OLD", "NEW"],
      casos.map(c => [c.orden.join(" → ") + " · " + c.fin, c.duplicados.length, ...c.despues[0].slice(1)]),
      t("Five runs in order", "Cinco ejecuciones en orden")),
  ];
  const registros = antes === null ? 0 : caso.despues.length;
  const transaccion = [lote, "BEGIN;", claves, duplicado ? "" : corregir, leer, caso.fin + ";", leer].join("\n");
  return { prediccion: minutos + " · " + registros,
    resumen: `${caso.fin} · ID ${id} · ${minutos} min · ${registros} ${t("audit entries", "registros de auditoría")}`,
    contenido, sql: [datos.avisos.sql, preparar, "-- ? = [" + caso.orden.join(", ") + "]",
      ...(indice === 4 ? [transaccion] : []), transaccion].join("\n") };
}

function mantenimiento({ copia }: Captura, esquema: boolean, indice: number) {
  const { versiones, relectura } = copia;
  const i = (esquema ? [1,2,0] : [3,2,0])[indice];
  const seleccion = versiones[i];
  const inicio = versiones[0];
  const archivos = i === 0 ? relectura[0] : seleccion.archivos;
  const campos = (v: typeof inicio) => v.columnas.map(([nombre, tipo]) => nombre + " " + tipo).join(", ");
  const par = nodo("div", undefined, "hist-par");
  const resumen = `C${seleccion.version} · ${seleccion.filas.length} ID · ${suma(seleccion.filas)} min`;
  const contenido: HTMLElement[] = [par];
  if (esquema) {
    for (const v of i === 0 ? [versiones[2], inicio] : [inicio, seleccion]) {
      const lado = nodo("div");
      lado.append(nodo("h3", "C" + v.version), nodo("p", campos(v), "nota"),
        tablaLaboratorio({ columnas: v.columnas.map(c => c[0]), filas: v.filas }, "C" + v.version));
      par.append(lado);
    }
    const mediciones = seleccion.filas.filter(f => f[4] != null).length;
    const cantidad = i === 0 ? t("No wind column", "Sin columna de viento") :
      `${mediciones} / 4 · viento_kt`;
    contenido.push(nodo("p", t("Compare ID 1 with the recovered C2 report. Its 14 minutes are unchanged across versions.",
      "Contrasta el ID 1 con el informe recuperado de C2. Sus 14 minutos se mantienen entre versiones.")));
    return { prediccion: seleccion.columnas.length === 4 ? 3 : String(mediciones), resumen: resumen + " · " + cantidad, contenido, sql: [...copia.sql.slice(0,5), inicio.sql, versiones[1].sql, versiones[2].sql].join("\n") };
  }
  const [a,b] = versiones.slice(2);
  if (JSON.stringify(a.filas) !== JSON.stringify(b.filas)) throw new Error("incompatible");
  const borrado = b.archivos.find(([, baja]) => baja);
  if (!borrado) throw new Error("incompatible");
  const columnas = [t("Data", "Datos"), t("Delete file", "Borrados")];
  par.append(tabla(columnas, a.archivos, t("Original C4", "C4 original")), tabla(columnas, b.archivos, "C5"));
  contenido.push(tabla(["ID", "mes", "vuelo", "C4 min", "C5 min", "C4 kt", "C5 kt"],
    a.filas.map(([id, mes, vuelo, m, kt], j) => [id,mes,vuelo,m,b.filas[j][3],kt,b.filas[j][4]]),
    t("Visible values by key", "Valores visibles por clave")),
    nodo("p", t(`In C5, ${borrado[0]} still needs ${borrado[1]} to exclude the old row. The compacted F5 also serves C2. The dry run lists C2. All four IDs remain available.`,
      `En C5, ${borrado[0]} aún necesita ${borrado[1]} para excluir la fila antigua. El archivo compactado F5 también sirve a C2. La previsión enumera C2 y conserva su informe con los cuatro ID.`)),
    tabla([t("Read again", "Relectura"), ...columnas],
      relectura.flatMap((lista, j) => lista.map(f => ["C" + (j+2), ...f])), "ducklake_list_files · dry_run"),
    tabla(inicio.columnas.map(c => c[0]), inicio.filas, t("Recovered C2 report", "Informe recuperado de C2")));
  return { prediccion: String(archivos.length), resumen: resumen + " · " + archivos.length + t(" data files", " archivos de datos"), contenido,
    sql: [...copia.sql, ...versiones.map(v => v.sql)].join("\n") };
}

function similares({ similares }: Captura, indice: number) {
  const { objetivo, vecinos } = similares.casos[indice];
  const dif = vecinos.map(f => [3,4,5].map(j => Math.abs(Number(f[j])-Number(objetivo[j]))));
  const distancias = dif.map(f => min(f.reduce((a,b) => a+b, 0)));
  const fases = [t("Departure", "Salida"), t("Air", "Aire"), t("Arrival", "Llegada")];
  const nombre = (f: (string|number)[]) => f[2] + " · " + f[1] + "/09";
  const contenido: HTMLElement[] = [
    nodo("p", `${similares.elegibles} − 1 = ${similares.elegibles-1} ${t("candidates. Each difference below is an absolute value.", "candidatos. Cada diferencia es un valor absoluto.")}`),
    tabla([t("Flight", "Vuelo"), ...fases.map(f => "Δ " + f), "Σ min"],
      vecinos.map((f,i) => [nombre(f), ...dif[i].map(min), distancias[i]]), t("Contribution by phase", "Aportación por fase")),
    tabla([t("Flight", "Vuelo"), ...fases, "id_vuelo"],
      [objetivo, ...vecinos].map(f => [nombre(f), ...f.slice(3,6).map(v => min(Number(v))), f[0]]),
      t("Check against durations in minutes", "Contrasta con las duraciones en minutos")),
    nodo("p", t("The SQL scales distance by the candidate count plus one, then adds the ID rank. Only ties depend on that rank. The displayed distance excludes this adjustment.",
      "El SQL multiplica la distancia por el número de candidatos más uno y suma la posición del ID. Esa posición solo decide empates. La distancia mostrada excluye ese ajuste.")),
  ];
  if (vecinos.some((f, i) => f[0] === objetivo[0] || dif[i].some((d,j) => d !== f[6+j]))) throw new Error("incompatible");
  return { prediccion: String(distancias[0]), resumen: `${nombre(objetivo)} → ${nombre(vecinos[0])} · ${dif[0].map(min).join(" + ")} = ${distancias[0]} min`, contenido, sql: "-- ? = " + objetivo[1] + "\n" + similares.sql };
}

export function reproducir(datos: Captura, id: string, indice: number) {
  const resultado = id === "avisos" ? avisos(datos, indice) : id === "auditoria" ? auditoria(datos, indice) :
    id === "similares" ? similares(datos, indice) : mantenimiento(datos, id === "esquema", indice);
  const detalle = nodo("details");
  detalle.append(nodo("summary", t("Recorded SQL and provenance", "SQL grabado y procedencia")),
    nodo("p", `DuckDB ${datos.duckdb} · ${datos.fecha}`), bloqueSql(resultado.sql));
  const enlace = nodo("a", t("Parameters and SHA-256 hashes · JSON", "Parámetros y huellas SHA-256 · JSON"));
  enlace.href = import.meta.env.BASE_URL + "capturas/ingenieria.json";
  detalle.append(enlace);
  resultado.contenido.push(detalle);
  return resultado;
}
