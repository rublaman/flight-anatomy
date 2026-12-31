import { trad as t } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { bloqueSql } from "../../duckdb/resaltado-sql";
import { sha256 } from "../../datos/huella";
import referencia from "../../datos/practicas/athena.json";
import par from "../../sql/guia/guia-athena.sql?raw";
import mes from "../../sql/guia/guia-athena-mes.sql?raw";

const base = import.meta.env.BASE_URL + "datos/";
const archivo = "vuelos.parquet";
const controles = [[mes, referencia.mes.join(" | ")], [par, referencia.dl752.map(f => f.join(" | ")).join("\n")]];

async function verificar() {
  const leer = async (nombre: string) => {
    const respuesta = await fetch(base + nombre, { cache: "no-cache" });
    if (!respuesta.ok) throw new Error();
    return respuesta;
  };
  const m = await (await leer("manifest.json")).json();
  const [total, , ...medidas] = referencia.mes;
  if (m.version !== 3 || m.ruta.origen !== "JFK" || m.ruta.destino !== "LAX" ||
      m.ventana.inicio_inclusivo !== "2026-09-01" || m.ventana.fin_exclusivo !== "2026-10-01" ||
      m.id_catalogo !== referencia.catalogo || m.snapshots.id !== referencia.snapshot ||
      m.archivos[archivo].sha256 !== referencia.sha256 || m.archivos[archivo].filas !== total ||
      m.recuentos.vuelos !== total || !["tierra_salida", "aire", "tierra_llegada"].every(
        (fase, i) => m.recuentos.cobertura_fases[fase].validas === medidas[i])) throw new Error();
  const bytes = await (await leer(archivo)).arrayBuffer();
  return bytes.byteLength === referencia.bytes && await sha256(bytes) === referencia.sha256;
}

function ficha() {
  const campos = t("Date, region, workgroup, effective engine, query ID, elapsed time, DpuConsumedInMillis, rate, results, differences",
    "Fecha, región, grupo de trabajo, motor efectivo, ID de consulta, tiempo, DpuConsumedInMillis, tarifa, resultados, diferencias");
  return [
    t("External test · not run. First confirm budget and local parity.", "Ensayo externo sin ejecutar. Confirma primero el presupuesto y la paridad local."),
    `BTS · JFK → LAX · 2026-09 · ${referencia.catalogo} · snapshot ${referencia.snapshot}`,
    `vuelos.parquet · SHA-256 ${referencia.sha256}`,
    ...controles.flatMap(([sql, filas]) => [
      t("Local control", "Control local"), sql, filas,
      ...["read_parquet('s3://<bucket>/vuelos.parquet')", "<database>.<table>"].flatMap(origen => [
        sql.replace("read_parquet('vuelos.parquet')", origen), campos, "__________________________________",
      ]),
    ]),
    t("Cleanup · resources and results removed on ____", "Limpieza · recursos y resultados retirados el ____"),
  ].join("\n\n");
}

export function prepararEnsayo() {
  const boton = elemento<HTMLButtonElement>("ensayo-verificar");
  const datos = elemento("ensayo-datos");
  const estado = elemento("ensayo-estado");
  const enlace = elemento<HTMLAnchorElement>("ensayo-ficha");
  boton.onclick = async () => {
    boton.disabled = datos.hidden = true;
    enlace.removeAttribute("href");
    elemento("ensayo-sql").replaceChildren();
    estado.textContent = t("Checking September…", "Verificando septiembre…");
    try {
      if (!await verificar()) throw new Error();
      estado.textContent = t("Verified SHA-256 · expected results from local parity tests. No SQL run here.", "SHA-256 verificado · resultados esperados de las pruebas de paridad local. Aquí no se ejecuta SQL.");
      elemento("ensayo-sql").replaceChildren(nodo("code", referencia.sha256),
        ...controles.flatMap(([sql, filas]) => [bloqueSql(sql), nodo("pre", filas)]));
      enlace.href = "data:text/plain;charset=utf-8," + encodeURIComponent(ficha());
      datos.hidden = false;
    } catch {
      estado.textContent = t("September evidence is missing or incompatible. Check the manifest and file, then retry.", "Falta evidencia de septiembre o es incompatible. Revisa el manifiesto y el archivo y vuelve a intentarlo.");
    } finally {
      boton.disabled = false;
    }
  };
}
