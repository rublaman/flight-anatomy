import { trad } from "../idioma";
import { montarCatalogo } from "./catalogos";
import { elemento, nodo } from "../ui/formato";
import { abrirMotor } from "../duckdb/motor";
import { tablaLaboratorio } from "../ui/tabla";
import csv from "../datos/piloto/dl752.csv?raw";
import ingesta from "../sql/laboratorio/lab-ingesta.sql?raw";
import { resaltarSql } from "../duckdb/resaltado-sql";

let sesion: ReturnType<typeof abrirMotor> | undefined;

export function motorVuelo() {
  sesion ??= abrirMotor().then(async (db) => {
    try {
      await db.motor.registerFileText("dl752.csv", csv);
      return db;
    } catch (error) {
      await db.motor.terminate();
      throw error;
    }
  }).catch((error) => {
    sesion = undefined;
    throw error;
  });
  return sesion;
}

export function montarMotor() {
  montarCatalogo();
  const filtro = elemento<HTMLInputElement>("motor-filtro");
  const ejemplo = elemento("motor-ejemplo");
  const plan = elemento("motor-resultado");
  const listado = elemento("motor-extensiones");
  const explicar = elemento<HTMLButtonElement>("motor-plan");
  const listar = elemento<HTMLButtonElement>("motor-listar");
  let muestraLista = false;

  function consulta() {
    resaltarSql(ejemplo, "EXPLAIN SELECT despegue_us - salida_us AS tiempo_us\nFROM read_parquet('muestra.parquet')"
      + (filtro.checked ? "\nWHERE dia = DATE '2026-09-25'" : "") + ";");
    plan.replaceChildren();
  }
  consulta();
  filtro.addEventListener("change", consulta);

  async function inspeccionar(esPlan: boolean) {
    const salida = esPlan ? plan : listado;
    const boton = esPlan ? explicar : listar;
    boton.disabled = true;
    if (esPlan) filtro.disabled = true;
    salida.textContent = trad("Querying DuckDB-Wasm…", "Consultando DuckDB-Wasm…");
    try {
      // Una conexión independiente evita interferir con el borrador del vuelo.
      const conexion = await (await motorVuelo()).motor.connect();
      try {
        if (esPlan) {
          if (!muestraLista) {
            await conexion.query(ingesta + "\nCOPY vuelos TO 'muestra.parquet' (FORMAT PARQUET);");
            muestraLista = true;
          }
          const tabla = await conexion.query(ejemplo.textContent!);
          const pre = nodo("pre", String(tabla.get(0)?.explain_value), "lab-codigo");
          pre.tabIndex = 0;
          salida.replaceChildren(pre);
        } else {
          const tabla = await conexion.query(elemento("motor-inventario").textContent!);
          const si = (valor: boolean) => valor ? trad("Yes", "Sí") : "No";
          salida.replaceChildren(tablaLaboratorio({
            columnas: [trad("Extension", "Extensión"), trad("Installed", "Instalada"), trad("Loaded", "Cargada")],
            filas: tabla.toArray().map((fila) => [fila.extension_name, si(fila.installed), si(fila.loaded)]),
          }, trad("Worker extensions", "Extensiones del worker")));
        }
      } finally {
        await conexion.close();
      }
    } catch (error) {
      salida.textContent = trad("Query could not be completed. Try again. ", "No se pudo completar la consulta. Vuelve a intentarlo. ") + String(error);
    } finally {
      boton.disabled = false;
      if (esPlan) filtro.disabled = false;
    }
  }
  explicar.addEventListener("click", () => inspeccionar(true));
  listar.addEventListener("click", () => inspeccionar(false));
}
