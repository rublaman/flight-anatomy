import csv from "../datos/piloto/dl752.csv?raw";

// La fecha de operación es local. Los cuatro relojes del extracto ya están en UTC.
export const vuelos = csv.trim().split(/\r?\n/).slice(1).map((fila) => {
  const [dia, ...horas] = fila.split(",");
  return { dia: dia.slice(-2), tiempos: horas.map((hora) => Date.parse(hora.replace(" ", "T") + "Z")) };
});

// Las capturas del día 25 dan la hora del despegue, en la misma fecha UTC que la salida.
export const salida25 = new Date(vuelos[1].tiempos[0]).toISOString().slice(11, 16);
export function minutosHastaDespegue(despegue: string) {
  function minutos(hora: string) {
    const [h, m] = hora.split(":").map(Number);
    return 60 * h + m;
  }
  return minutos(despegue) - minutos(salida25);
}
