import { trad } from "../idioma";
import { montarSecuencia, type Paso } from "../ui/secuencia";

// Los dos primeros pasos explican el objetivo. Solo la salida procede del SQL ejecutado.
export function flujoSql(raiz: HTMLElement) {
  const recorrido = montarSecuencia(raiz, trad("Query flow", "Flujo de la consulta"));
  let pendiente: Paso;
  let ejecutado = false;

  function resultado(nombre: string, titulo: string, texto: string) {
    ejecutado = true;
    recorrido.cambiarSalida({ nombre, titulo, texto, icono: "tabla" }, true);
  }

  return {
    preparar(origen: Paso, operacion: Paso, salida: string, enfocar?: (paso: number) => void) {
      pendiente = { nombre: trad("Result", "Resultado"), titulo: trad("Before execution", "Antes de ejecutar"), texto: salida, icono: "tabla" };
      ejecutado = false;
      recorrido.cargar([origen, operacion, pendiente], enfocar);
    },
    limpiar() {
      if (ejecutado) recorrido.cambiarSalida(pendiente);
      ejecutado = false;
    },
    filas(cantidad: number, columnas: string[]) {
      const texto = cantidad + (cantidad === 1 ? trad(" row", " fila") : trad(" rows", " filas"));
      resultado(texto, trad("DuckDB-Wasm result", "Resultado de DuckDB-Wasm"), trad("The last query returned ", "La última consulta devolvió ") + texto +
        (columnas.length ? " (" + columnas.join(", ") + ")" : "") + ".");
    },
    plan() {
      resultado("Plan", trad("Query plan", "Plan de la consulta"), trad("Follow the operators from the initial scan to the result. The plan appears below the query.", "Sigue los operadores desde la lectura de los datos. El plan se muestra debajo de la consulta."));
    },
    error() {
      resultado(trad("No output", "Sin salida"), trad("No new result", "No hay un resultado nuevo"), trad("Check the diagnostics next to the query, then run it again.", "Revisa el diagnóstico junto a la consulta y vuelve a ejecutarla."));
    },
  };
}
