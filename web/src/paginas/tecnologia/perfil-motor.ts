import { trad } from "../../idioma";
import { leerCaptura } from "../../datos/huella";
import sello from "../../datos/capturas/motor-dl752.json";
import { elemento } from "../../ui/formato";
import { mostrarPlan, type Operador } from "../../duckdb/plan";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import type { abrirDatos } from "../../vuelos/datos";

export type Sesion = Awaited<ReturnType<typeof abrirDatos>>;
type Variante = {
  sql: string;
  parametros: { aerolinea: string; numero: string; dias: number[] };
  reescritura: string;
  operadores: Operador[];
  perfil: string;
};
type Captura = {
  origen: { escenario: string; catalogo: string; snapshot: number; sha256: string; duckdb: string };
  fecha: string;
  par: Variante;
  mes: Variante;
};

function compatible(captura: Captura, manifiesto: Sesion["manifiesto"], fechas: boolean, sql: string) {
  const { origen } = captura;
  const ficha = fechas ? captura.par : captura.mes;
  const { parametros } = ficha;
  return origen.escenario === "JFK-LAX/2026-09/DL752" && origen.duckdb === "v2.0.1"
    && origen.catalogo === manifiesto.id_catalogo && origen.snapshot === manifiesto.snapshots.id
    && origen.sha256 === manifiesto.archivos["vuelos.parquet"]?.sha256
    && Number.isFinite(Date.parse(captura.fecha))
    && parametros.aerolinea === "DL" && parametros.numero === "752"
    && JSON.stringify(parametros.dias) === (fechas ? "[18,25]" : "[]")
    && ficha.sql === sql.trim().replaceAll("\r\n", "\n")
    && JSON.parse(ficha.perfil).query.sql.trim() === "EXPLAIN (ANALYZE, FORMAT JSON)\n" + ficha.sql
    && ficha.operadores.length > 0 && ficha.reescritura.trim().length > 0;
}

export function vistasMotor(datos: () => Promise<Sesion>, conFechas: () => boolean, sql: () => string) {
  const botones = document.querySelectorAll<HTMLButtonElement>("#fases-vistas [data-vista]");
  const panel = elemento("sql-plan");
  const optimizado = elemento("fases-optimizado");
  const origen = elemento("fases-origen");
  const pista = elemento("fases-plan");
  const vivo = elemento("fases-vistas").querySelector<HTMLButtonElement>('[data-vista="wasm"]')!;
  let ultimoPlan = "";
  let captura: Captura | undefined;
  let revision = 0;

  async function ver(vista: string) {
    const actual = ++revision;
    botones.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vista === vista)));
    optimizado.hidden = panel.hidden = pista.hidden = true;
    origen.textContent = "";
    if (vista === "sql") return;
    if (vista === "wasm") {
      mostrarPlan(ultimoPlan);
      panel.hidden = pista.hidden = false;
      origen.textContent = trad("Last EXPLAIN ANALYZE run in this browser.", "Última ejecución de EXPLAIN ANALYZE en este navegador.");
      return;
    }
    origen.textContent = trad("Checking the recording…", "Verificando la captura…");
    try {
      const [archivo, sesion] = await Promise.all([captura ?? leerCaptura<Captura>("motor-dl752", sello.sha256), datos()]);
      if (revision !== actual) return;
      if (!archivo || !compatible(archivo, sesion.manifiesto, conFechas(), sql())) {
        captura = undefined;
        origen.textContent = trad("Recording and query or export do not match. Retry this view or run live SQL.",
          "La captura no coincide con la consulta o la entrega. Vuelve a elegir esta vista o ejecuta el SQL en vivo.");
        return;
      }
      const ficha = conFechas() ? archivo.par : archivo.mes;
      const { duckdb, snapshot, sha256 } = archivo.origen;
      if (vista === "nativo") {
        mostrarPlan(ficha.perfil, { operadores: ficha.operadores, version: duckdb });
        panel.hidden = pista.hidden = false;
      } else {
        resaltarSql(elemento("fases-sql"), ficha.reescritura);
        optimizado.hidden = false;
      }
      captura = archivo;
      origen.textContent = trad("Native recording · DuckDB ", "Captura nativa · DuckDB ") + duckdb +
        " · " + archivo.fecha.slice(0, 10) + " · snapshot " + snapshot + " · vuelos.parquet SHA-256 " + sha256.slice(0, 12) + "…";
    } catch {
      if (revision !== actual) return;
      captura = undefined;
      origen.textContent = trad("Recording unavailable. Retry this view or run live SQL.",
        "Captura no disponible. Vuelve a elegir esta vista o ejecuta el SQL en vivo.");
    }
  }

  botones.forEach(b => b.onclick = () => {
    void ver(b.dataset.vista!);
    if (b.dataset.vista === "sql") elemento("guia-sql").parentElement!.focus();
  });
  return {
    limpiar() {
      ultimoPlan = "";
      vivo.hidden = true;
      void ver("sql");
    },
    medir(plan: string) {
      ultimoPlan = plan;
      vivo.hidden = false;
      void ver("wasm");
    },
  };
}
