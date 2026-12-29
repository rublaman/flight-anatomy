import { trad, ingles, regionIdioma } from "../../idioma";
import captura from "../../datos/piloto/filtros-lago.json";
import { elemento, nodo } from "../../ui/formato";
import { resaltarSql } from "../../duckdb/resaltado-sql";

const { consultas, rutas } = captura;
type Filtro = keyof typeof consultas;
const numero = new Intl.NumberFormat(regionIdioma, { useGrouping: true }).format;
const explicacion: Record<Filtro, string> = {
  origen: trad("Two routes start at JFK in each of the two months. Every row in those four files counts.", "Salen de JFK dos rutas en cada mes. En esos cuatro archivos cuentan todas las operaciones."),
  fecha: trad("All six routes could have flights on September 25. The query counts only departures on that date in each September file.", "El 25 de septiembre puede aparecer en las seis rutas. De cada archivo de septiembre solo cuentan las salidas de ese día."),
  ambos: (ingles ? `On September 25, there are ${rutas["JFK → LAX"]["2026-09"].ambos} departures from JFK to LAX and ${rutas["JFK → SFO"]["2026-09"].ambos} to SFO. The other files are excluded by date or origin.` : `El 25 de septiembre hay ${rutas["JFK → LAX"]["2026-09"].ambos} salidas de JFK hacia LAX y ${rutas["JFK → SFO"]["2026-09"].ambos} hacia SFO. Los demás archivos quedan fuera por la fecha o por el origen.`),
  alguno: (ingles ? `Add the ${numero(consultas.origen.total)} JFK departures and the ${consultas.fecha.total} on September 25. Subtract the ${consultas.ambos.total} that meet both conditions to count them once.` : `Suma las ${numero(consultas.origen.total)} salidas de JFK y las ${consultas.fecha.total} del día 25. Resta las ${consultas.ambos.total} que cumplen ambas condiciones para contarlas una sola vez.`),
};

export function montarFiltrosLago() {
  const botones = document.querySelectorAll<HTMLButtonElement>("[data-filtro-lago]");
  const cuerpo = elemento("matriz-archivos");
  elemento("origen-filtros").textContent =
    (ingles ? `Recorded with DuckDB ${captura.motor} · DuckLake ${captura.formato} · Snapshot ${captura.snapshot}` : `Captura de DuckDB ${captura.motor} · DuckLake ${captura.formato} · Snapshot ${captura.snapshot}`);
  elemento("entorno-filtros").textContent =
    (ingles ? `Snapshot ${captura.snapshot} was queried in read-only mode with native DuckDB ${captura.motor}, ` : `Se consultó el snapshot ${captura.snapshot} en modo de solo lectura con DuckDB ${captura.motor} nativo, `) +
    (ingles ? `the ducklake extension (${captura.extension}) and a local catalog in DuckLake ${captura.formato} format. ` : `la extensión ducklake (${captura.extension}) y un catálogo local de formato ${captura.formato}. `) +
    trad("Changing the filter shows the corresponding recorded result. The browser doesn’t connect to the catalog.", "Al cambiar de filtro, el navegador muestra la captura correspondiente sin conectarse al catálogo.");

  function mostrar(filtro: Filtro) {
    botones.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filtroLago === filtro)));
    const consulta = consultas[filtro];
    cuerpo.replaceChildren();
    for (const [ruta, meses] of Object.entries(rutas)) {
      const fila = nodo("tr");
      const titulo = nodo("th", ruta);
      titulo.scope = "row";
      fila.append(titulo);
      for (const archivo of [meses["2026-08"], meses["2026-09"]]) {
        const aciertos = archivo[filtro];
        const celda = nodo("td", aciertos ? `${aciertos}${trad(" of ", " de ")}${archivo.filas}` : trad("Skipped", "Omitido"));
        if (aciertos) celda.style.setProperty("--proporcion", `${100 * aciertos / archivo.filas}%`);
        else celda.className = "omitido";
        fila.append(celda);
      }
      cuerpo.append(fila);
    }
    elemento("resultado-filtros").textContent =
      `${consulta.leidos}${trad(" of ", " de ")}${Object.keys(rutas).length * 2}${trad(" files read · ", " archivos leídos · ")}${numero(consulta.total)}${trad(" operations", " operaciones")}`;
    elemento("explicacion-filtros").textContent = explicacion[filtro];
    resaltarSql(elemento("sql-filtros"), consulta.sql);
    elemento("plan-filtros").textContent = consulta.salida_lector === consulta.total
      ? (ingles ? `In this plan, the reader applies the filter and delivers ${numero(consulta.total)} rows to the count.` : `En este plan, el lector aplica el filtro y entrega ${numero(consulta.total)} filas al recuento.`)
      : (ingles ? `In this plan, the reader delivers ${numero(consulta.salida_lector)} rows. A subsequent filter leaves ${numero(consulta.total)} for the count.` : `En este plan, el lector entrega ${numero(consulta.salida_lector)} filas. Un filtro posterior deja ${numero(consulta.total)} para el recuento.`);
  }
  botones.forEach(b => b.addEventListener("click", () => mostrar(b.dataset.filtroLago as Filtro)));
  mostrar("ambos");
}
