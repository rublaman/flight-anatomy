import { trad } from "../../idioma";
import captura from "../../datos/capturas/laboratorio-ducklake.json";
import { nodo } from "../../ui/formato";
import "./mapa-versiones.css";

const versiones = Object.values(captura.versiones);

// El orden físico puede cambiar. Seguimos la clave de negocio entre ambas capturas.
function inventario(version: number) {
  const { archivos, tabla } = versiones[version];
  const filas = archivos.flatMap(({ datos, contenido, posiciones }) =>
    contenido.filas.flatMap(([id, , vuelo, minutos], pos) =>
      posiciones.some(p => p === pos) ? [] : [{
        id: Number(id), vuelo, minutos: Number(minutos), datos, pos,
      }]));
  return { version, filas, archivos, ficheros: archivos.length, columnas: tabla?.columnas.length ?? 0 };
}

type Inventario = ReturnType<typeof inventario>;
type Fila = Inventario["filas"][number];

function columna({ version, filas, ficheros, columnas }: Inventario) {
  const lado = nodo("div", undefined, "mapa-lado");
  const cabecera = nodo("header");
  cabecera.append(nodo("strong", "V" + version + " · " + filas.reduce((n, f) => n + f.minutos, 0) + " min"),
    nodo("span", ficheros + (ficheros === 1 ? trad(" file", " archivo") : trad(" files", " archivos")) + " · " + columnas + " col."));
  lado.append(cabecera);
  for (const fila of filas) {
    const etiqueta = nodo("div", undefined, "mapa-fila");
    etiqueta.dataset.fila = String(fila.id);
    etiqueta.append(nodo("b", "ID " + fila.id), nodo("span", fila.minutos + " min"),
      nodo("small", fila.datos + " · pos. " + fila.pos));
    lado.append(etiqueta);
  }
  return lado;
}

function explicar(x?: Fila, y?: Fila) {
  if (!x || !y) return x ? trad("This departure no longer appears in the results.", "La salida deja de aparecer en la lectura.") : trad("This departure appears only in the second version.", "La salida aparece por primera vez en este par.");
  if (x.minutos !== y.minutos) return trad("Change from ", "Cambia de ") + x.minutos + trad(" to ", " a ") + y.minutos + trad(" min. The ID links both rows to the same departure.", " min. El ID permite reconocer la misma salida.");
  if (x.datos !== y.datos) return trad("The departure data is unchanged, but it’s now in a different Parquet file.", "El dato se conserva, pero cambia el Parquet que lo contiene.");
  return trad("Minutes and physical location are preserved.", "Se conservan los minutos y la ubicación física.");
}

export function mapaVersiones(panel: HTMLElement, a: number, b: number) {
  const origen = inventario(a);
  const destino = inventario(b);
  const ids = [...new Set([...origen.filas, ...destino.filas].map(f => f.id))];
  const figura = nodo("figure", undefined, "mapa-versiones");
  const titulo = nodo("figcaption", trad("Follow a departure across two versions", "Sigue una salida entre dos versiones"));
  const controles = nodo("div", undefined, "mapa-claves");
  controles.setAttribute("role", "group");
  controles.setAttribute("aria-label", trad("Highlight a departure", "Resaltar una salida"));
  const grafico = nodo("div", undefined, "mapa-pistas");
  const n = Math.max(origen.filas.length, destino.filas.length);
  const enlaces = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  enlaces.setAttribute("aria-hidden", "true");
  enlaces.setAttribute("viewBox", "0 0 100 " + n * 100);
  enlaces.setAttribute("preserveAspectRatio", "none");
  grafico.append(columna(origen), enlaces, columna(destino));
  const detalle = nodo("p", undefined, "mapa-nota");
  detalle.setAttribute("role", "status");
  const trazas = ids.map(id => {
    const i = origen.filas.findIndex(f => f.id === id);
    const j = destino.filas.findIndex(f => f.id === id);
    const x = origen.filas[i], y = destino.filas[j];
    const inicio = (i < 0 ? j : i) * 100 + 50;
    const fin = (j < 0 ? i : j) * 100 + 50;
    const linea = document.createElementNS("http://www.w3.org/2000/svg", "path");
    linea.setAttribute("d", i < 0 ? "M55 " + fin + "H100" : j < 0 ? "M0 " + inicio + "H45" :
      "M0 " + inicio + " C48 " + inicio + " 52 " + fin + " 100 " + fin);
    const tipo = !x ? "Alta" : !y ? "Baja" : x.minutos !== y.minutos ? "Cambio" : "Igual";
    linea.setAttribute("class", "traza-" + tipo);
    enlaces.append(linea);
    const boton = nodo("button", "ID " + id);
    boton.type = "button";
    if (tipo !== "Igual") boton.append(nodo("span", " · " + trad({ Alta: "Added", Baja: "Removed", Cambio: "Changed", Igual: "Unchanged" }[tipo], tipo), "clave-" + tipo));
    boton.addEventListener("click", () => elegir(id));
    controles.append(boton);
    return { id, x, y, boton, linea, tipo };
  });
  function elegir(id: number) {
    for (const t of trazas) {
      t.boton.setAttribute("aria-pressed", String(t.id === id));
      t.linea.classList.toggle("elegida", t.id === id);
      if (t.id !== id) continue;
      enlaces.append(t.linea);
      const { x, y } = t;
      const diferencia = (y?.minutos ?? 0) - (x?.minutos ?? 0);
      const rotulo = "ID " + id + " · " + (x ?? y).vuelo + trad(" · Change of ", " · Variación de ") + (diferencia > 0 ? "+" : "") + diferencia + " min";
      detalle.replaceChildren(nodo("strong", rotulo), nodo("span", explicar(x, y)));
      if (x && y && x.minutos !== y.minutos) {
        const baja = destino.archivos.find(ar => ar.datos === x.datos && ar.posiciones.some(p => p === x.pos));
        if (baja) detalle.append(nodo("span", `V${b} · ${baja.borrados} ` +
          trad("excludes ", "excluye ") + `${x.datos} · pos. ${x.pos}. ` +
          trad("Read ", "Se lee ") + `${y.datos} · pos. ${y.pos}.`));
      }
    }
    grafico.querySelectorAll<HTMLElement>("[data-fila]").forEach(f =>
      f.classList.toggle("elegida", f.dataset.fila === String(id)));
  }
  figura.append(titulo, controles, detalle, grafico);
  panel.replaceChildren(figura);
  elegir(trazas.find(t => t.tipo !== "Igual")?.id ?? ids[0]);
}
