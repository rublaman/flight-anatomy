import { trad } from "../idioma";
import { AsyncDuckDB, VoidLogger, selectBundle } from "@duckdb/duckdb-wasm";
import wasmMvp from "@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url";
import workerMvp from "@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url";
import wasmEh from "@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url";
import workerEh from "@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url";

export async function abrirMotor() {
  const { mainModule, mainWorker } = await selectBundle({
    mvp: { mainModule: wasmMvp, mainWorker: workerMvp },
    eh: { mainModule: wasmEh, mainWorker: workerEh },
  });
  if (!mainWorker) throw new Error(trad("No compatible worker found for this browser.", "No se encontró un worker compatible con este navegador."));
  const inicio = performance.now();
  const motor = new AsyncDuckDB(new VoidLogger(), new Worker(mainWorker));
  try {
    await motor.instantiate(mainModule);
    const inicioWorkerMs = performance.now() - inicio;
    return { motor, conexion: await motor.connect(), inicioWorkerMs };
  } catch (error) {
    await motor.terminate();
    throw error;
  }
}
