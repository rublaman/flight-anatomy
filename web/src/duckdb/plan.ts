import { trad, ingles, regionIdioma, traducirHtml } from "../idioma";
import { elemento, nodo } from "../ui/formato";
import panel from "./plan.html?raw";

export type Operador = {
  operator_name: string;
  operator_type: string;
  operator_cardinality?: number;
  operator_rows_scanned?: number;
  row_groups_scanned?: number;
  total_row_groups_to_scan?: number;
  operator_timing?: number;
  extra_info?: Record<string, unknown>;
  children?: Operador[];
};

const iconos = {
  lectura: "M5 8h14M5 12h14M5 16h14M8 5v14m8-14v14M5 5h14v14H5z",
  columnas: "M4 5h16v14H4zM10 5v14m5-14v14",
  orden: "M4 7h8m-8 5h6m-6 5h4m9-12v14m-3-3 3 3 3-3",
  filtro: "M3 5h18l-7 8v5l-4 2v-7z",
  union: "M4 5v3a4 4 0 0 0 4 4h12m-5-7 5 7-5 7M4 19v-3a4 4 0 0 1 4-4",
  grupo: "M3 6h7v5H3zm11 0h7v5h-7zM8 15h8v5H8z",
  operador: "M4 12h4m8 0h4m-12-4h8v8H8z",
};
type Icono = keyof typeof iconos;

const tipos: Partial<Record<string, readonly [string, Icono]>> = {
  READ_PARQUET: [trad("Parquet scan", "Lectura de Parquet"), "lectura"],
  TABLE_SCAN: [trad("Table scan", "Lectura de tabla"), "lectura"],
  PROJECTION: [trad("Column projection", "Proyección de columnas"), "columnas"],
  ORDER_BY: [trad("Sort", "Ordenación"), "orden"],
  FILTER: [trad("Filter", "Filtro de filas"), "filtro"],
  HASH_JOIN: [trad("Join", "Cruce de datos"), "union"],
  UNION: [trad("Union", "Unión de resultados"), "union"],
  HASH_GROUP_BY: [trad("Group by", "Agrupación"), "grupo"],
  UNGROUPED_AGGREGATE: [trad("Aggregation", "Agregación"), "grupo"],
};

const etiquetas: Partial<Record<string, string>> = {
  Function: trad("Function", "Función"),
  Projections: trad("Columns and expressions", "Columnas y expresiones"),
  Filters: trad("Scan filters", "Filtros de lectura"),
  Expression: trad("Filter expression", "Expresión del filtro"),
  "Order By": trad("Sort keys", "Claves de ordenación"),
  "Total Files Read": trad("Files read", "Archivos leídos"),
  "Join Type": trad("Join type", "Tipo de cruce"),
  Conditions: trad("Conditions", "Condiciones"),
};

const numero = new Intl.NumberFormat(regionIdioma, { maximumFractionDigits: 2 });
const planEstrecho = matchMedia("(max-width: 740px)");

function situarInspector() {
  const visual = elemento("plan-visual");
  const panel = elemento("plan-panel");
  const seleccionado = visual.querySelector<HTMLButtonElement>('.plan-tarjeta[aria-pressed="true"]');
  if (planEstrecho.matches && seleccionado) seleccionado.after(panel);
  else visual.append(panel);
  panel.hidden = !seleccionado;
  if (!seleccionado && !planEstrecho.matches) visual.querySelector<HTMLButtonElement>(".plan-tarjeta")?.click();
}

function tiempo(segundos: number) {
  return segundos > 0 && segundos < .001 ? numero.format(segundos * 1_000_000) + " µs"
    : numero.format(segundos * 1000) + " ms";
}

export function iconoPlan(tipo: Icono) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const trazo = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  trazo.setAttribute("d", iconos[tipo]);
  svg.append(trazo);
  return svg;
}

function ficha(operador: Operador, nombre: string) {
  const titulo = nodo("h5", nombre);
  const codigo = nodo("code", operador.operator_name.trim(), "plan-codigo");
  const metricas = nodo("dl", undefined, "plan-metricas");
  const medidas = nodo("dl", undefined, "plan-propiedades");

  function metrica(etiqueta: string, valor: string) {
    const grupo = nodo("div");
    grupo.append(nodo("dt", etiqueta), nodo("dd", valor));
    metricas.append(grupo);
  }

  const sinDato = trad("No data", "Sin dato");
  const estimacion = operador.extra_info?.["Estimated Cardinality"];
  metrica(trad("Estimated rows", "Filas estimadas"), estimacion == null || estimacion === "" ? sinDato : String(estimacion));
  metrica(trad("Output rows", "Filas de salida"), operador.operator_cardinality == null ? sinDato : numero.format(operador.operator_cardinality));
  metrica(trad("Operator time", "Tiempo del operador"), operador.operator_timing == null ? sinDato : tiempo(operador.operator_timing));
  if (operador.operator_type === "TABLE_SCAN") {
    metrica(trad("Scan counter", "Contador de lectura"), operador.operator_rows_scanned == null ? sinDato : numero.format(operador.operator_rows_scanned));
    metrica(trad("Row groups scanned", "Grupos de filas leídos"), operador.row_groups_scanned == null ? sinDato :
      numero.format(operador.row_groups_scanned) + (operador.total_row_groups_to_scan == null ? "" : " / " + numero.format(operador.total_row_groups_to_scan)));
  }

  for (const [clave, valor] of Object.entries(operador.extra_info ?? {})) {
    if (clave === "Estimated Cardinality") continue;
    const grupo = nodo("div");
    const detalle = nodo("dd");
    const texto = Array.isArray(valor) ? valor.join("\n") : typeof valor === "string" ? valor : JSON.stringify(valor);
    const contenido = nodo("code", texto);
    if (Array.isArray(valor) && valor.length > 5) {
      const lista = nodo("details");
      lista.append(nodo("summary", trad("View ", "Ver ") + numero.format(valor.length) + trad(" expressions", " expresiones")), contenido);
      detalle.append(lista);
    } else detalle.append(contenido);
    grupo.append(nodo("dt", etiquetas[clave] ?? clave), detalle);
    medidas.append(grupo);
  }
  const salida = operador.operator_cardinality;
  const piezas = [titulo, codigo, metricas];
  if (estimacion != null && estimacion !== "" && salida != null && Number(estimacion) !== salida) {
    piezas.push(nodo("p", ingles
      ? `DuckDB expected ${estimacion} rows. This step actually passed ${numero.format(salida)} on.`
      : `DuckDB esperaba ${estimacion} filas. Este paso entregó ${numero.format(salida)} en esta ejecución.`, "nota"));
  }
  return [...piezas, medidas];
}

export function mostrarPlan(fuente: string, captura?: { operadores: Operador[]; version: string }) {
  elemento("sql-plan").innerHTML = traducirHtml(panel, ingles);
  elemento("plan-titulo").textContent = captura
    ? trad("Native profile · DuckDB ", "Perfil nativo grabado · DuckDB ") + captura.version
    : trad("Live profile · DuckDB-Wasm", "Perfil en vivo · DuckDB-Wasm");
  const grafo = elemento("plan-grafo");
  const visual = elemento("plan-visual");
  const inspector = elemento("plan-inspector");
  const recuento = elemento("plan-recuento");
  const sentido = elemento("plan-sentido");
  const seleccion = elemento("plan-seleccion");
  const salida = elemento<HTMLDetailsElement>("plan-fuente");
  elemento("plan-json").textContent = fuente;
  recuento.textContent = "";
  seleccion.textContent = "";
  let operadores: Operador[] = [];

  try {
    const perfil = JSON.parse(fuente) as { children?: Operador[] };
    operadores = captura?.operadores ?? (perfil.children ?? []).flatMap((operador) => operador.operator_type === "EXPLAIN_ANALYZE"
      ? operador.children ?? [] : [operador]);
  } catch { /* La salida de DuckDB sigue disponible en el desplegable. */ }

  salida.open = operadores.length === 0;
  visual.hidden = salida.open;
  sentido.textContent = salida.open ? trad("DuckDB's response does not contain an operator tree.", "La respuesta de DuckDB no contiene un árbol de operadores.")
    : trad("Follow the arrows from the scan to the result. Select an operator to see what it does and how many rows it returns.", "Sigue las flechas desde la lectura hasta el resultado. Elige un operador para ver cuántas filas entrega y qué trabajo hace.");
  visual.append(elemento("plan-panel"));
  grafo.replaceChildren();
  inspector.replaceChildren();
  if (salida.open) return;

  let activo: HTMLButtonElement | undefined;
  let cantidad = 0;

  function ramas(hijos: Operador[]): HTMLUListElement {
    const lista = nodo("ul", undefined, "plan-ramas");
    for (const operador of hijos) {
      cantidad++;
      const codigo = operador.operator_name.trim();
      const [nombre, tipo] = tipos[codigo] ?? tipos[operador.operator_type] ?? [trad("Operator", "Operador"), "operador"];
      const item = nodo("li", undefined, "plan-rama");
      const boton = nodo("button", undefined, "plan-tarjeta");
      boton.type = "button";
      boton.dataset.tipo = tipo;
      boton.setAttribute("aria-controls", inspector.id);
      boton.setAttribute("aria-pressed", "false");

      const icono = nodo("span", undefined, "plan-icono");
      icono.append(iconoPlan(tipo));
      const etiqueta = nodo("span", undefined, "plan-etiqueta");
      etiqueta.append(nodo("strong", nombre), nodo("code", codigo));
      const datos = nodo("span", undefined, "plan-cifra");
      if (operador.operator_cardinality != null) {
        datos.append(nodo("strong", numero.format(operador.operator_cardinality)
          + (operador.operator_cardinality === 1 ? trad(" row", " fila") : trad(" rows", " filas"))));
      }
      if (operador.operator_timing != null) datos.append(nodo("span", tiempo(operador.operator_timing)));
      boton.append(icono, etiqueta, datos);
      boton.addEventListener("click", () => {
        activo?.setAttribute("aria-pressed", "false");
        grafo.querySelectorAll(".plan-ruta").forEach((rama) => rama.classList.remove("plan-ruta"));
        if (planEstrecho.matches && activo === boton) {
          activo = undefined;
          seleccion.textContent = "";
          situarInspector();
          return;
        }
        activo = boton;
        activo.setAttribute("aria-pressed", "true");
        for (let rama: HTMLElement | null = item; rama; rama = rama.parentElement?.closest(".plan-rama") ?? null) {
          rama.classList.add("plan-ruta");
        }
        inspector.replaceChildren(...ficha(operador, nombre));
        seleccion.textContent = trad("Operator details ", "Detalle de ") + nombre + ", " + codigo + ".";
        situarInspector();
      });
      item.append(boton);
      if (operador.children?.length) item.append(ramas(operador.children));
      lista.append(item);
    }
    return lista;
  }

  grafo.append(nodo("span", trad("Result", "Resultado"), "plan-destino"), ramas(operadores));
  recuento.textContent = numero.format(cantidad) + (cantidad === 1 ? trad(" operator", " operador") : trad(" operators", " operadores"));
  planEstrecho.addEventListener("change", situarInspector);
  situarInspector();
}
