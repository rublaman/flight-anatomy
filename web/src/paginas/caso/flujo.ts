import { trad, regionIdioma } from "../../idioma";
import { elemento, fechaLocal, nodo } from "../../ui/formato";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import perfil from "../../datos/piloto/perfil-lago.json";

const numero = new Intl.NumberFormat(regionIdioma);
const tablas = {
  identidad: {
    clave: "id_catalogo",
    descripcion: trad("UUID that identifies the catalog to which each snapshot number belongs.", "UUID que identifica el catálogo al que pertenece cada número de snapshot."),
  },
  lotes: {
    clave: "id_lote",
    descripcion: trad("One row per revision of a route and date range. Each row records source files, rule hashes and validation counts.", "Una fila por revisión de una ruta y ventana. Guarda los originales, la huella de las reglas y los recuentos de validación."),
  },
  vuelos: {
    clave: "id_vuelo",
    descripcion: trad("One row per BTS operation, with route, local date, times, and status. Each operation belongs to a batch.", "Una fila por operación BTS, con ruta, fecha local, horarios y estado. Cada operación pertenece a un lote."),
  },
  hitos: {
    clave: "id_vuelo, tipo_hito",
    descripcion: trad("Four milestones per flight, each with the local BTS time, its UTC equivalent and a METAR if available.", "Cuatro hitos por vuelo. Conserva el reloj BTS y su instante UTC, junto con el METAR asociado cuando existe."),
  },
  duraciones: {
    clave: "id_vuelo, fase",
    descripcion: trad("Three phases per flight. The hito_inicio and hito_fin fields link to hitos.tipo_hito for that flight and batch.", "Tres fases por vuelo. Los campos hito_inicio y hito_fin enlazan con hitos.tipo_hito para ese vuelo y lote."),
  },
  detalle_adsb: {
    clave: "id_vuelo, fase, subfase",
    descripcion: trad("Each subphase estimate includes its status, observed bounds and the hash of the source JSON file. It links to the duration of the corresponding phase.", "Estimaciones por subfase, con estado, límites observados y huella del JSON de origen. Se enlazan con la duración de la misma fase."),
  },
} as const;
type NombreTabla = keyof typeof tablas;

export function montarFlujo() {
  const flujo = elemento("flujo-ducklake");
  const pasos = [...flujo.querySelectorAll<HTMLButtonElement>('[role="tab"]')];

  function abrirPaso(activo: HTMLButtonElement) {
    for (const paso of pasos) {
      const seleccionado = paso === activo;
      paso.tabIndex = seleccionado ? 0 : -1;
      paso.setAttribute("aria-selected", String(seleccionado));
      elemento(paso.getAttribute("aria-controls")!).hidden = !seleccionado;
    }
  }

  for (const [indice, paso] of pasos.entries()) {
    paso.addEventListener("click", () => abrirPaso(paso));
    paso.addEventListener("keydown", (evento) => {
      let siguiente: number;
      switch (evento.key) {
        case "ArrowRight": siguiente = (indice + 1) % pasos.length; break;
        case "ArrowLeft": siguiente = (indice + pasos.length - 1) % pasos.length; break;
        case "Home": siguiente = 0; break;
        case "End": siguiente = pasos.length - 1; break;
        default: return;
      }
      evento.preventDefault();
      abrirPaso(pasos[siguiente]);
      pasos[siguiente].focus();
    });
  }

  function abrirEnlace() {
    const paso = pasos.find((boton) => "#" + boton.getAttribute("aria-controls") === location.hash);
    if (paso) abrirPaso(paso);
  }
  window.addEventListener("hashchange", abrirEnlace);
  abrirEnlace();

  const selector = elemento<HTMLSelectElement>("modelo-snapshot");
  const botones = [...flujo.querySelectorAll<HTMLButtonElement>("button[data-tabla]")];
  const campos = elemento("modelo-campos");
  let nombre: NombreTabla = "vuelos";
  for (const modelo of perfil.modelos) {
    const opcion = nodo("option", "Snapshot " + modelo.snapshot);
    opcion.value = String(modelo.snapshot);
    opcion.selected = modelo.snapshot === perfil.snapshot;
    selector.append(opcion);
  }

  function mostrarModelo() {
    const modelo = perfil.modelos.find(({ snapshot }) => snapshot === Number(selector.value));
    const tabla = modelo?.tablas.find((entrada) => entrada.nombre === nombre);
    if (!modelo || !tabla) return;

    const { inicio, fin, rutas } = modelo.cobertura;
    elemento("modelo-cobertura").textContent = inicio && fin
      ? numero.format(rutas) + (rutas === 1 ? trad(" directed route", " ruta dirigida") : trad(" directed routes", " rutas dirigidas"))
        + trad(" from ", " del ") + fechaLocal(inicio) + trad(" to ", " al ") + fechaLocal(fin) + trad(" in ", " de ") + fin.slice(0, 4)
      : trad("Snapshot with no flights", "Snapshot sin vuelos");
    for (const boton of botones) {
      const datos = modelo.tablas.find((entrada) => entrada.nombre === boton.dataset.tabla);
      const cuenta = boton.querySelector("span");
      boton.setAttribute("aria-pressed", String(boton.dataset.tabla === nombre));
      if (cuenta && datos) cuenta.textContent = numero.format(datos.filas) + (datos.filas === 1 ? trad(" row", " fila") : trad(" rows", " filas"));
    }
    elemento("modelo-tabla-titulo").textContent = "lago." + nombre;
    elemento("modelo-recuento").textContent = numero.format(tabla.filas)
      + (tabla.filas === 1 ? trad(" row", " fila") : trad(" rows", " filas")) + trad(" in ", " en ") + numero.format(tabla.parquet)
      + (tabla.parquet === 1 ? trad(" visible Parquet file", " Parquet visible") : trad(" visible Parquet files", " Parquet visibles"));
    elemento("modelo-descripcion").textContent = tablas[nombre].descripcion;
    elemento("modelo-clave").replaceChildren(nodo("strong", trad("Logical key", "Clave lógica")), nodo("code", tablas[nombre].clave));
    elemento("modelo-columnas-resumen").textContent = trad("View columns (", "Ver columnas (") + tabla.columnas.length + ")";
    resaltarSql(elemento("modelo-sql"), [
      "LOAD ducklake;",
      "ATTACH 'ducklake:data/lake/catalog.duckdb' AS lago",
      "  (READ_ONLY, SNAPSHOT_VERSION " + modelo.snapshot + ");",
      "",
      "SELECT count(*) FROM lago." + nombre + ";",
      "SELECT DISTINCT data_file",
      "FROM ducklake_list_files('lago', '" + nombre + "',",
      "  schema => 'main', snapshot_version => " + modelo.snapshot + ");",
    ].join("\n"));
    campos.replaceChildren(...tabla.columnas.map(({ nombre: columna, tipo }) => {
      const fila = nodo("tr");
      const etiqueta = nodo("th", columna);
      etiqueta.scope = "row";
      fila.append(etiqueta, nodo("td", tipo));
      return fila;
    }));
  }

  for (const boton of botones) {
    boton.addEventListener("click", () => {
      nombre = boton.dataset.tabla as NombreTabla;
      mostrarModelo();
    });
  }
  selector.addEventListener("change", mostrarModelo);
  mostrarModelo();
}
