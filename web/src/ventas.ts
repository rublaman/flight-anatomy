import { elemento, nodo } from "./formato";
import { resaltarSql } from "./resaltado-sql";
import catalogoLocal from "./sql/catalogo-duckdb.sql?raw";
import captura from "./ventas.json";

const euros = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const meses = ["enero", "febrero", "marzo"];

function mostrarOrden(indice: number) {
  const { sql, grupos, total } = captura.archivos[indice];
  resaltarSql(elemento("ventas-consulta"), sql);
  const mapa = elemento("ventas-grupos");
  mapa.replaceChildren();
  let candidatos = 0;
  for (const [i, [minimo, maximo]] of grupos.entries()) {
    const candidato = minimo <= 2 && maximo >= 2;
    if (candidato) candidatos++;
    const grupo = nodo("div", undefined, candidato ? "candidato" : "omitido");
    const rango = minimo === maximo ? meses[minimo - 1] : meses[minimo - 1] + " a " + meses[maximo - 1];
    grupo.append(nodo("span", "Grupo " + (i + 1)), nodo("strong", rango), nodo("span", candidato ? "Candidato" : "Se omite"));
    mapa.append(grupo);
  }
  const lectura = candidatos === 1 ? "Solo el segundo grupo contiene ventas de febrero."
    : "Cada grupo mezcla ventas de enero a marzo. Hay que comprobar los tres.";
  elemento("ventas-lectura").replaceChildren(nodo("strong", euros.format(total)), nodo("span", lectura));
}

function mostrarCierre(indice: number) {
  const { sql, importe, datos, bajas, columnas, total } = captura.versiones[indice];
  resaltarSql(elemento("cierre-consulta"), sql);
  elemento("cierre-pedido").textContent = euros.format(importe);
  elemento("cierre-archivos").textContent = datos + " de datos" + (bajas ? " y " + bajas + " de borrados" : "");
  elemento("cierre-esquema").textContent = columnas.join(", ");
  const lectura = [
    "El cierre original incluye el pedido de 10 €.",
    "El pedido pasa de 10 a 15 €. El total aumenta 5 €.",
    "La nueva columna canal está vacía. Se reutilizan los mismos archivos y el total se mantiene.",
  ];
  elemento("cierre-lectura").replaceChildren(nodo("strong", euros.format(total)), nodo("span", lectura[indice]));
}

function selector(atributo: string, pintar: (indice: number) => void) {
  const botones = document.querySelectorAll<HTMLButtonElement>("[" + atributo + "]");
  botones.forEach(boton => boton.addEventListener("click", () => {
    botones.forEach(b => b.setAttribute("aria-pressed", String(b === boton)));
    pintar(Number(boton.getAttribute(atributo)));
  }));
  pintar(0);
}

// La reproducción usa un worker efímero, sin cargar los archivos de vuelos.
async function verificarVentas() {
  const boton = elemento<HTMLButtonElement>("ventas-ejecutar");
  const estado = elemento("ventas-estado");
  boton.disabled = true;
  estado.textContent = "Creando los dos Parquet en memoria y consultando sus metadatos…";
  try {
    const { abrirMotor } = await import("./laboratorio-duckdb");
    const { motor, conexion } = await abrirMotor();
    try {
      await conexion.query(captura.ventas);
      for (const archivo of captura.archivos) {
        await conexion.query(archivo.escritura);
        const limites = (await conexion.query(archivo.limites)).toArray();
        const total = Number((await conexion.query(archivo.sql)).get(0)?.total);
        if (total !== archivo.total || limites.length !== archivo.grupos.length ||
            limites.some(({ minimo, maximo }, i) => minimo !== archivo.grupos[i][0] || maximo !== archivo.grupos[i][1])) {
          estado.textContent = "El resultado de este navegador difiere de la captura. Revisa los límites y la suma con el SQL de abajo.";
          return;
        }
      }
      estado.textContent = "DuckDB-Wasm confirma los límites de los seis grupos y la misma suma de febrero en ambos archivos (" +
        euros.format(captura.archivos[0].total) + ").";
    } finally {
      await motor.terminate();
    }
  } catch {
    estado.textContent = "No se pudo completar la comprobación. Revisa la conexión y vuelve a intentarlo o copia el SQL para ejecutarlo en local.";
  } finally {
    boton.disabled = false;
  }
}

export function montarVentas() {
  selector("data-orden", mostrarOrden);
  selector("data-cierre", mostrarCierre);
  resaltarSql(elemento("ventas-repetir"), [
    captura.ventas, ...captura.archivos.flatMap(a => [a.escritura, a.limites, a.sql]),
  ].join("\n\n"));
  resaltarSql(elemento("cierre-repetir"), [
    catalogoLocal.trim(), captura.ventas,
    ...captura.versiones.map(v => "BEGIN;\n" + v.cambio + "\nCOMMIT;"),
    "SELECT snapshot_id FROM lago.snapshots() ORDER BY snapshot_id;",
    ...captura.versiones.map(v => v.sql),
  ].join("\n\n"));
  elemento("ventas-ejecutar").addEventListener("click", verificarVentas);
}
