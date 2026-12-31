import { trad as t } from "../../idioma";
import { elemento } from "../../ui/formato";
import { pregunta, selector } from "../../ui/practica";
import { montar, type Ejercicio, type Opciones } from "./taller";
import { reproducir, type Experimento } from "./evidencia-experimentos";

type Ensayo = Omit<Ejercicio, "iniciar" | "ejecutar" | "entradas" | "id"> & {
  id: Experimento;
  control: string;
  casos: Opciones;
};

const ensayos: Ensayo[] = [
  {
    id: "frozen",
    prediccion: t("Will the browser pass the selected access check?", "¿Superará el navegador la comprobación de acceso elegida?"),
    opciones: [["ok", t("Pass", "Superada")], ["bloqueo", t("Blocked", "Bloqueada")]],
    control: t("Read path", "Ruta de lectura"),
    casos: [
      [t("Current export", "Entrega actual"), t("Check the manifest and compare the SHA-256 of vuelos.parquet with the recorded hash.", "Revisa el manifiesto y compara el SHA-256 de vuelos.parquet con la huella grabada.")],
      ["Frozen DuckLake", t("Load the extension and attach the copy read-only over HTTP.", "Carga la extensión y adjunta la copia en solo lectura por HTTP.")],
    ],
    interpretacion: pregunta("frozen-razon", t("Which check stops the comparison?", "¿Qué comprobación detiene la comparación?"),
      [["rango", "HTTP Range"], ["formato", t("Metadata file format", "Formato del archivo de metadatos")], ["extension", "LOAD ducklake"]]),
    pista: t("Check which step produced an error. HTTP 206 means the server returned a range.", "Localiza el paso que devolvió un error. HTTP 206 indica que el servidor entregó un rango."),
    variante: t("A newer engine opens the file. What comes before timing?", "Otro motor abre el archivo. ¿Qué se comprueba antes de cronometrar?"),
    respuestas: [["filas", t("Parity by ID and values", "Paridad por ID y valores")], ["peso", t("Only file size", "Solo el tamaño")]],
    solucion: "filas",
    decision: t("Defer Frozen DuckLake. Keep the verified export until the pinned reader opens the copy and parity and performance are proven.",
      "Aplazar Frozen DuckLake. Mantener la entrega verificada hasta que el lector fijado abra la copia y se comprueben paridad y rendimiento."),
    siguiente: "quack", enlace: t("Compare two clients", "Comparar dos clientes"),
  },
  {
    id: "quack",
    prediccion: t("How many minutes before takeoff will the sum return?", "¿Cuántos minutos antes del despegue devolverá la suma?"),
    opciones: [["105", "105 min"], ["118", "118 min"], ["1086", "1 086 min"]],
    control: t("DL752 date filter", "Filtro de fechas del DL752"),
    casos: [
      [t("September 18 and 25", "18 y 25 de septiembre"), "WHERE aerolinea = 'DL' AND numero = '752' AND dof IN (DATE '2026-09-18', DATE '2026-09-25')"],
      [t("All of September", "Septiembre completo"), "WHERE aerolinea = 'DL' AND numero = '752'"],
    ],
    interpretacion: pregunta("quack-razon", t("Where did SUM run for the two remote queries?", "¿Dónde se ejecutó SUM en las dos consultas remotas?"),
      [["cliente", t("On each client", "En cada cliente")], ["servidor", t("On the Quack server", "En el servidor Quack")]]),
    pista: t("Look for SUM in the SQL sent and compare the number of input rows with returned rows.", "Busca SUM en el SQL enviado y compara las filas de entrada con las devueltas."),
    variante: t("If the server returns 30 rows and the client sums them, what crosses the network?", "Si el servidor devuelve 30 filas y el cliente suma, ¿qué viaja por la red?"),
    respuestas: [["una", t("One aggregate", "Un agregado")], ["todas", t("All 30 rows", "Las 30 filas")]],
    solucion: "todas",
    decision: t("Reject a permanent Quack server for static Pages. The clients agree, but this test on one machine cannot predict internet latency.",
      "Descartar un servidor Quack permanente para Pages estático. Los clientes coinciden, pero este ensayo en un equipo no predice la latencia de internet."),
    siguiente: "dbt", enlace: t("Rebuild both months", "Reconstruir los dos meses"),
  },
  {
    id: "dbt",
    prediccion: t("How many checks will fail at this point?", "¿Cuántas pruebas fallarán en este punto?"),
    opciones: [["0", "0"], ["1", "1"], ["2", "2"]],
    control: t("Stage of the dbt run", "Momento del ensayo con dbt"),
    casos: [
      [t("First build", "Primera construcción"), t("Build the models from the August and September copies.", "Construye los modelos desde las copias de agosto y septiembre.")],
      [t("Introduce two faults", "Introducir dos fallos"), t("Repeat one flight ID and add a takeoff referencing a missing flight. Run dbt test.", "Repite un ID de vuelo y añade un despegue para un vuelo inexistente. Ejecuta dbt test.")],
      [t("Rebuild", "Reconstruir"), t("Run dbt build again on the same inputs.", "Vuelve a ejecutar dbt build con las mismas entradas.")],
    ],
    interpretacion: pregunta("dbt-razon", t("Why does rebuilding remove the faults?", "¿Por qué desaparecen los fallos al reconstruir?"),
      [["test", t("The tests delete rows", "Las pruebas borran filas")], ["limpia", t("The inputs are intact", "Las entradas están intactas")]]),
    pista: t("Distinguish a failing test from rebuilding a table using ref().", "Distingue detectar el error de volver a crear una tabla que usa ref()."),
    variante: t("The duplicate is now in the source. Is a rebuild enough?", "Ahora el duplicado está en el origen. ¿Basta con reconstruir?"),
    respuestas: [["si", t("Yes", "Sí")], ["no", t("No, fix the source", "No, corrige el origen")]],
    solucion: "no",
    decision: t("Adopt dbt as an optional local check. Both months match. It has not been tested for ingesting raw data or replacing the pilot pipeline.",
      "Adoptar dbt como comprobación local opcional. Coinciden los dos meses. Queda sin probar la ingesta de originales y la sustitución del proceso del piloto."),
    siguiente: "raw", enlace: t("Inspect the raw sources", "Inspeccionar los originales"),
  },
];

export function montarExperimentos() {
  for (const e of ensayos) {
    const { id } = e;
    montar({
      ...e,
      entradas: selector(id + "-caso", e.control, e.casos.map(([nombre], i) => [String(i), nombre])),
      ejecutar: t("Replay recording", "Reproducir captura"),
      iniciar() {
        const caso = elemento<HTMLSelectElement>(id + "-caso");
        return {
          preparar() {
            elemento(id + "-modelo").textContent = e.casos[caso.selectedIndex][1];
          },
          ejecutar: () => reproducir[id](caso.selectedIndex),
        };
      },
    });
  }
}
