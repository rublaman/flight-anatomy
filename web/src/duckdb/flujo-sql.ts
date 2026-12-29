import { montarSecuencia, type Paso } from "../ui/secuencia";

// Los dos primeros pasos explican el objetivo. Solo la salida procede del SQL ejecutado.
export function flujoSql(raiz: HTMLElement) {
  const recorrido = montarSecuencia(raiz, "Flujo de la consulta");
  let pendiente: Paso;
  let ejecutado = false;

  function resultado(nombre: string, titulo: string, texto: string) {
    ejecutado = true;
    recorrido.cambiarSalida({ nombre, titulo, texto, icono: "tabla" }, true);
  }

  return {
    preparar(origen: Paso, operacion: Paso, salida: string, enfocar?: (paso: number) => void) {
      pendiente = { nombre: "Resultado", titulo: "Antes de ejecutar", texto: salida, icono: "tabla" };
      ejecutado = false;
      recorrido.cargar([origen, operacion, pendiente], enfocar);
    },
    limpiar() {
      if (ejecutado) recorrido.cambiarSalida(pendiente);
      ejecutado = false;
    },
    filas(cantidad: number, columnas: string[]) {
      const texto = cantidad + (cantidad === 1 ? " fila" : " filas");
      resultado(texto, "Resultado de DuckDB-Wasm", "La última consulta devolvió " + texto +
        (columnas.length ? " (" + columnas.join(", ") + ")" : "") + ".");
    },
    plan() {
      resultado("Plan", "Plan de la consulta", "Sigue los operadores desde la lectura de los datos. El plan se muestra debajo de la consulta.");
    },
    error() {
      resultado("Sin salida", "No hay un resultado nuevo", "Revisa el diagnóstico junto a la consulta y vuelve a ejecutarla.");
    },
  };
}
