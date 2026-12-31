import { trad } from "../../idioma";

export interface Ejercicio {
  contexto: string;
  datos: string[];
  pregunta: string;
  respuesta: number | string;
  explicacion: string;
}

function filtro(nivel: number, semilla: number): Ejercicio {
  const dia = 1 + semilla % 27;
  const codigo = "AX" + (100 + semilla % 800);
  const otro = "BZ" + (100 + semilla % 700);
  const cantidad = 1 + Math.floor(semilla / 27) % 3;
  const filas = [
    [codigo, dia + 1, 8], [otro, dia, 4], [codigo, dia, null],
    ...Array.from({ length: cantidad }, (_, i) => [codigo, dia, i * 5]),
  ];
  const condicion = nivel === 0 ? "dia = " + dia : "dia = " + dia + " AND vuelo = '" + codigo + "'";
  const cuenta = nivel === 2 ? "COUNT(minutos)" : "COUNT(*)";
  return {
    contexto: "SELECT " + cuenta + " FROM salidas WHERE " + condicion + ";",
    datos: ["vuelo · dia · minutos", ...filas.map(([vuelo, d, min]) => [vuelo, d, min ?? "NULL"].join(" · "))],
    pregunta: trad("What number does the query return?", "¿Qué número devuelve la consulta?"),
    respuesta: cantidad + 2 - nivel,
    explicacion: [
      trad("Keep every departure on the requested day, including both flight numbers.", "Conserva todas las salidas del día pedido, incluidos ambos números de vuelo."),
      trad("Match both the day and flight. COUNT(*) includes the row with missing minutes.", "Comprueba día y vuelo a la vez. COUNT(*) incluye la fila sin minutos."),
      trad("After filtering, count zero as measured and skip NULL.", "Tras filtrar, cuenta el cero como medición y omite NULL."),
    ][nivel],
  };
}

function vuelos(nivel: number, semilla: number): Ejercicio {
  const a = [10 + semilla % 25, 300 + semilla % 42, 8 + semilla % 9];
  const b = [12 + semilla % 18, 308 + semilla % 31, 5 + semilla % 14];
  const cambios = b.map((valor, i) => valor - a[i]);
  const total = cambios.reduce((suma, valor) => suma + valor, 0);
  const inverso = nivel === 2;
  const datos = nivel === 0 ? ["A · " + a[0], "B · " + b[0]] :
    ["A · " + a.join(" / "), "B · " + b.join(" / ")];
  return {
    contexto: nivel === 0 ? trad("Minutes before takeoff", "Minutos antes de despegar") :
      trad("Minutes before takeoff / in flight / after landing", "Minutos antes de despegar / en el aire / tras aterrizar"),
    datos,
    pregunta: [
      trad("What is B − A in minutes?", "¿Cuánto da B − A en minutos?"),
      trad("What is B − A from gate to gate in minutes?", "¿Cuánto da B − A de puerta a puerta en minutos?"),
      trad("A colleague uses B as the baseline. What is the gate-to-gate difference A − B in minutes?", "Una compañera toma B como referencia. ¿Qué diferencia de puerta a puerta obtiene en minutos al calcular A − B?"),
    ][nivel],
    respuesta: nivel === 0 ? cambios[0] : inverso ? -total : total,
    explicacion: nivel === 0 ? b[0] + " − " + a[0] + " = " + cambios[0] :
      (inverso ? "A − B" : "B − A") + " = " + cambios.map(c => "(" + (inverso ? -c : c) + ")").join(" + "),
  };
}

function historia(nivel: number, semilla: number): Ejercicio {
  const antes = 8 + semilla % 19;
  const cambio = (semilla % 2 ? 1 : -1) * (1 + semilla % 7);
  const fijo = 3 + semilla % 12;
  const id = 11 + semilla % 75;
  const datos = ["ID · V2 → V3", id + " · " + antes + " → " + (antes + cambio)];
  if (nivel > 0) datos.push((id + 1) + " · " + fijo + " → " + fijo);
  if (nivel === 2) datos.push((id + 2) + " · — → 9");
  return {
    contexto: trad("Baggage handling time in minutes by delivery. A dash means the delivery was absent.", "Minutos de gestión de equipaje por entrega. El guion indica que la entrega aún no existía."),
    datos,
    pregunta: [
      trad("How many minutes were recorded before the correction?", "¿Cuántos minutos constaban antes de la corrección?"),
      trad("What total did the original V2 report show?", "¿Qué total mostraba el informe original de V2?"),
      trad("By how many minutes did the total change from V2 to V3?", "¿Cuántos minutos cambió el total de V2 a V3?"),
    ][nivel],
    respuesta: [antes, antes + fijo, cambio + 9][nivel],
    explicacion: [
      trad("Read the value on the left of the arrow.", "Lee el valor a la izquierda de la flecha."),
      trad("Add the two V2 values before the correction.", "Suma los dos valores de V2 anteriores a la corrección."),
      trad("The unchanged delivery cancels out. Add the correction and the new delivery.", "La entrega estable aporta cero al cambio. Suma la corrección y la entrega nueva.") + " (" + cambio + ") + 9",
    ][nivel],
  };
}

function conceptos(nivel: number, semilla: number): Ejercicio {
  const ejemplos = [
    [trad("Which engine runs the SQL?", "¿Qué motor ejecuta el SQL?"),
      trad("Which component calculates the average?", "¿Qué componente calcula la media?"),
      trad("You moved the analysis to the browser. Which engine runs inside the worker?", "Trasladas el análisis al navegador. ¿Qué motor se ejecuta en el worker?")],
    [trad("Which file format stores the columns?", "¿Qué formato de archivo guarda las columnas?"),
      trad("Which format do you export for a reader that only needs the data files?", "¿Qué formato exportas para un lector que solo necesita los archivos de datos?"),
      trad("Another team receives only the data files. Which columnar format can they read without the version catalog?", "Otro equipo recibe solo los archivos de datos. ¿Qué formato columnar puede leer sin el catálogo de versiones?")],
    [trad("Which project manages table snapshots?", "¿Qué proyecto gestiona los snapshots de la tabla?"),
      trad("Which project tracks the files belonging to each version?", "¿Qué proyecto registra los archivos que corresponden a cada versión?"),
      trad("An auditor needs last month's report after a correction. Which project lets you select a retained snapshot?", "Tras una corrección, una auditora pide el informe del mes pasado. ¿Qué proyecto permite elegir un snapshot conservado?")],
  ];
  const indice = semilla % ejemplos.length;
  const actividad = [trad("departures", "salidas"), trad("baggage deliveries", "entregas de equipaje"), trad("gate changes", "cambios de puerta")][nivel];
  return {
    contexto: trad("Use the tools in this project for a report on ", "Usa las herramientas del proyecto para un informe de ") + actividad + ".",
    datos: [],
    pregunta: ejemplos[indice][nivel],
    respuesta: ["DuckDB", "Parquet", "DuckLake"][indice],
    explicacion: trad("DuckDB executes SQL, Parquet stores columns and DuckLake tracks versions.", "DuckDB ejecuta SQL, Parquet guarda columnas y DuckLake registra versiones."),
  };
}

export const variantes = { sql: filtro, vuelos, historia, conceptos };
export type Competencia = keyof typeof variantes;
