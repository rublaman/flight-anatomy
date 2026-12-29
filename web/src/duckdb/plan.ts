import { elemento, nodo } from "../ui/formato";
import panel from "./plan.html?raw";

type Operador = {
  operator_name: string;
  operator_type: string;
  operator_cardinality?: number;
  operator_rows_scanned?: number;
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
  READ_PARQUET: ["Lectura de Parquet", "lectura"],
  TABLE_SCAN: ["Lectura de tabla", "lectura"],
  PROJECTION: ["Proyección de columnas", "columnas"],
  ORDER_BY: ["Ordenación", "orden"],
  FILTER: ["Filtro de filas", "filtro"],
  HASH_JOIN: ["Cruce de datos", "union"],
  UNION: ["Unión de resultados", "union"],
  HASH_GROUP_BY: ["Agrupación", "grupo"],
  UNGROUPED_AGGREGATE: ["Agregación", "grupo"],
};

const etiquetas: Partial<Record<string, string>> = {
  Function: "Función",
  Projections: "Columnas y expresiones",
  Filters: "Filtros de lectura",
  Expression: "Expresión del filtro",
  "Order By": "Claves de ordenación",
  "Estimated Cardinality": "Filas estimadas",
  "Total Files Read": "Archivos leídos",
  "Join Type": "Tipo de cruce",
  Conditions: "Condiciones",
};

const numero = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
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

  if (operador.operator_cardinality !== undefined) metrica("Filas de salida", numero.format(operador.operator_cardinality));
  if (operador.operator_timing !== undefined) metrica("Tiempo del operador", tiempo(operador.operator_timing));
  if (operador.operator_type === "TABLE_SCAN" && operador.operator_rows_scanned !== undefined) {
    metrica("Filas examinadas", numero.format(operador.operator_rows_scanned));
  }

  for (const [clave, valor] of Object.entries(operador.extra_info ?? {})) {
    const grupo = nodo("div");
    const detalle = nodo("dd");
    const texto = Array.isArray(valor) ? valor.join("\n") : typeof valor === "string" ? valor : JSON.stringify(valor);
    const contenido = nodo("code", texto);
    if (Array.isArray(valor) && valor.length > 5) {
      const lista = nodo("details");
      lista.append(nodo("summary", "Ver " + numero.format(valor.length) + " expresiones"), contenido);
      detalle.append(lista);
    } else detalle.append(contenido);
    grupo.append(nodo("dt", etiquetas[clave] ?? clave), detalle);
    medidas.append(grupo);
  }
  return [titulo, codigo, metricas, medidas];
}

export function mostrarPlan(fuente: string) {
  elemento("sql-plan").innerHTML = panel;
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
    operadores = (perfil.children ?? []).flatMap((operador) => operador.operator_type === "EXPLAIN_ANALYZE"
      ? operador.children ?? [] : [operador]);
  } catch { /* La salida de DuckDB sigue disponible en el desplegable. */ }

  salida.open = operadores.length === 0;
  visual.hidden = salida.open;
  sentido.textContent = salida.open ? "La respuesta de DuckDB no contiene un árbol de operadores."
    : "Sigue las flechas desde la lectura hasta el resultado. Elige un operador para ver cuántas filas entrega y qué trabajo hace.";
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
      const [nombre, tipo] = tipos[codigo] ?? tipos[operador.operator_type] ?? ["Operador", "operador"];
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
      if (operador.operator_cardinality !== undefined) {
        datos.append(nodo("strong", numero.format(operador.operator_cardinality)
          + (operador.operator_cardinality === 1 ? " fila" : " filas")));
      }
      if (operador.operator_timing !== undefined) datos.append(nodo("span", tiempo(operador.operator_timing)));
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
        seleccion.textContent = "Detalle de " + nombre + ", " + codigo + ".";
        situarInspector();
      });
      item.append(boton);
      if (operador.children?.length) item.append(ramas(operador.children));
      lista.append(item);
    }
    return lista;
  }

  grafo.append(nodo("span", "Resultado", "plan-destino"), ramas(operadores));
  recuento.textContent = numero.format(cantidad) + (cantidad === 1 ? " operador" : " operadores");
  planEstrecho.addEventListener("change", situarInspector);
  situarInspector();
}
