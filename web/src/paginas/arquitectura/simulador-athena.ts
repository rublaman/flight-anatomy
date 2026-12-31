import { trad as t } from "../../idioma";
import { elemento } from "../../ui/formato";
import { pregunta, selector } from "../../ui/practica";
import { recorrido } from "../../ui/recorrido-motor";
import { montarSecuencia } from "../../ui/secuencia";
import { bloqueSql } from "../../duckdb/resaltado-sql";
import par from "../../sql/guia/guia-athena.sql?raw";
import anterior from "../../sql/guia/guia-athena-asof.sql?raw";
import referencia from "../../datos/practicas/athena.json";
import type { Ejercicio, Opciones, Simulacion } from "./taller";

const motores: Opciones = [["athena", "Athena"], ["web", t("Browser", "Navegador")], ["local", t("Local client", "Cliente local")]];
const fuentes: Opciones = [
  ["s3", t("Direct S3 path", "Ruta S3 directa")], ["glue", "Glue · Hive / Parquet"],
  ["lago", t("DuckLake catalog", "Catálogo DuckLake")], ["archivo", t("Exported Parquet", "Parquet exportado")],
];
const modos = {
  local: t("Local execution", "Ejecución local"),
  uno: t("Remote · one worker", "Remota · un trabajador"),
  varios: t("Remote · may distribute", "Remota · puede distribuirse"),
  imposible: t("Incompatible here", "Incompatible aquí"),
};
const aws = "https://docs.aws.amazon.com/athena/latest/ug/";

function plan(motor: string, fuente: string, asof: boolean, tope: string) {
  const web = motor === "web";
  const servicio = motor === "athena";
  const extension = motor === "local" && fuente === "glue";
  const remoto = servicio || extension;
  const bloqueo = web && fuente !== "archivo"
    ? t("This site only loads the verified export. Choose exported Parquet.", "Esta web solo carga la entrega verificada. Elige Parquet exportado.")
    : servicio && fuente === "lago"
    ? t("Athena preview cannot ATTACH DuckLake. Resolve snapshot 7 locally, apply deletions and export visible rows to Parquet in S3.", "La preview de Athena no admite ATTACH de DuckLake. Resuelve el snapshot 7 en local, aplica los borrados y exporta las filas visibles a Parquet en S3.")
    : servicio && fuente === "archivo"
    ? t("Athena cannot open a laptop file or Pages URL. Use the same export in S3.", "Athena no abre un archivo del portátil ni una URL de Pages. Usa la misma entrega en S3.")
    : "";
  const modo = bloqueo ? "imposible" : !remoto ? "local"
    : fuente === "s3" || asof || tope === "4" ? "uno" : "varios";
  const regla = bloqueo || (!remoto
    ? t("DuckDB filters on your device. Remote storage alone does not move SQL to Athena.", "DuckDB filtra en tu equipo. Guardar los datos en remoto no traslada el SQL a Athena.")
    : fuente === "s3" ? t("Reading an S3 path directly requires one worker.", "Leer una ruta S3 directa exige un trabajador.")
    : asof ? t("ASOF JOIN requires one worker even with a Glue table.", "ASOF JOIN exige un trabajador incluso con una tabla de Glue.")
    : tope === "4" ? t("The 4 DPU cap is below the 8 DPU threshold.", "El máximo de 4 DPU queda por debajo del umbral de 8 DPU.")
    : t("This SELECT is eligible. A maximum of at least 8 DPUs or no cap allows distribution. Athena may still choose one worker.", "Este SELECT es apto. Un máximo de al menos 8 DPU o sin fijar permite distribuirlo. Athena aún puede elegir un trabajador."));
  const lectura = bloqueo ? t("No transfer", "Sin transferencia")
    : web ? t("Pages → browser · ", "Pages → navegador · ") + referencia.bytes.toLocaleString(t("en-US", "es-ES")) + " bytes"
    : remoto ? "S3 → Athena"
    : fuente === "s3" ? t("S3 → laptop", "S3 → portátil") : t("Local disk", "Disco local");
  const filtro = bloqueo ? "—" : remoto ? "Athena" : web ? "DuckDB-Wasm" : "DuckDB";
  const entrega = bloqueo ? t("No rows requested", "Sin solicitar filas")
    : remoto ? t("Athena → client", "Athena → cliente") : t("On device", "En el equipo");
  return { modo, regla, lectura, filtro, entrega, extension, remoto } as const;
}

export function simulador(): Ejercicio {
  return {
    id: "athena",
    prediccion: t("Which execution mode do you expect for the settings below?", "¿Qué ejecución esperas con los ajustes de abajo?"),
    opciones: Object.entries(modos),
    entradas: selector("athena-motor", t("Run from", "Ejecutar desde"), motores) +
      selector("athena-fuente", t("Data source", "Fuente de datos"), fuentes) +
      selector("athena-consulta", t("Query", "Consulta"), [["par", "SELECT · DL752"], ["asof", t("ASOF JOIN · previous flight", "ASOF JOIN · vuelo anterior")]]) +
      selector("athena-tope", t("Maximum DPUs in Athena", "Máximo de DPU en Athena"), [["auto", t("Unset", "Sin fijar")], ["4", "4"], ["8", "8"]]),
    ejecutar: t("Simulate query", "Simular consulta"),
    pista: t("Follow the file to the filter. With Glue, also check the join and the DPU cap.", "Sigue el archivo hasta el filtro. Con Glue, revisa también la unión y el máximo de DPU."),
    interpretacion: `<p class="nota">AWS · <a href="${aws}duckdb-query-execution.html">${t("Worker rules", "Reglas de ejecución")}</a> ·
      <a href="${aws}duckdb-functions.html">ATTACH</a> · <a href="${aws}connect-with-duckdb-extension-query.html">${t("Client extension", "Extensión del cliente")}</a></p>` +
      pregunta("athena-razon", t("Where does the date filter run?", "¿Dónde se aplica el filtro de fechas?"),
        [["equipo", t("On the device", "En el equipo")], ["remoto", "Athena"], ["ninguno", t("It cannot run", "No se puede ejecutar")]]),
    variante: t("One query reads a Glue table and a direct S3 path, with no DPU cap. How many workers?", "Una consulta lee una tabla de Glue y una ruta S3 directa, sin máximo de DPU. ¿Cuántos trabajadores?"),
    respuestas: [["varios", t("Several for sure", "Varios con seguridad")], ["uno", t("One", "Uno")], ["posible", t("Possibly several", "Podrían ser varios")]],
    solucion: "uno",
    siguiente: "coste-athena", enlace: t("Estimate compute costs", "Estimar el coste de cómputo"),
    iniciar,
  };
}

function iniciar(): Simulacion {
  const campo = (nombre: string) => elemento<HTMLSelectElement>("athena-" + nombre);
  const motor = campo("motor"), fuente = campo("fuente"), consulta = campo("consulta"), tope = campo("tope");
  const salida = elemento("athena-salida");
  salida.className = "secuencia-breve";
  const ruta = document.createElement("div");
  salida.append(ruta);
  const pasos = montarSecuencia(salida, t("Simulated query path", "Recorrido simulado"));
  const modelo = elemento("athena-modelo");
  let paso = 0;
  return {
    restaurar() { paso = 0; },
    preparar() {
      const extension = motor.value === "local" && fuente.value === "glue";
      tope.disabled = !(extension || motor.value === "athena");
      const origen = fuente.value === "glue" ? "piloto.vuelos"
        : fuente.value === "s3" ? "read_parquet('s3://ejemplo/vuelos.parquet')"
        : fuente.value === "lago" ? "vista_exportacion_v7" : "read_parquet('vuelos.parquet')";
      const detalle = fuente.value === "lago" ? t("Model view of the export from snapshot 7.", "Vista conceptual de la exportación del snapshot 7.")
        : extension ? t("SQL sent by the local Athena extension using athena_query.", "SQL que la extensión local de Athena enviaría con athena_query.")
        : t("Illustrative SQL · no execution", "SQL ilustrativo · sin ejecución");
      modelo.replaceChildren(detalle, bloqueSql((consulta.value === "asof" ? anterior : par).replace("read_parquet('vuelos.parquet')", origen)));
    },
    ejecutar(estado) {
      const p = plan(motor.value, fuente.value, consulta.value === "asof", tope.value);
      const bloqueado = p.modo === "imposible";
      const filas = bloqueado ? "—" : t("2 expected rows", "2 filas previstas");
      estado.textContent = modos[p.modo] + " · " + p.regla;
      const camino = recorrido({ motor: motor.selectedOptions[0].text, etapas: [
        ["archivo", fuente.selectedOptions[0].text, p.lectura],
        ["filtro", t("Filter", "Filtro"), p.filtro],
        ["tabla", filas, p.entrega],
      ] });
      ruta.replaceChildren(camino);
      pasos.cargar([
        { nombre: t("Data", "Datos"), icono: "archivo", titulo: p.lectura, texto: bloqueado ? p.regla
          : motor.value === "web" ? t("Pages downloads the entire file to verify SHA-256 before filtering.", "La web descarga el archivo entero para verificar el SHA-256 antes de filtrar.")
          : fuente.value === "glue" ? t("Glue describes the table. The exported rows remain in S3.", "Glue describe la tabla. Las filas exportadas siguen en S3.")
          : t("Use the published September rows. Reading internal files can bring back deleted rows.", "Usa las filas publicadas de septiembre. Leer los archivos internos puede recuperar filas borradas.") },
        { nombre: t("Filter", "Filtro"), icono: "filtro", titulo: modos[p.modo], texto: p.extension
          ? t("Here the extension delegates the whole query. In a join with a local CSV it can delegate filters and finish locally, potentially fetching entire tables.", "Aquí la extensión delega toda la consulta. En una unión con un CSV local puede delegar filtros y terminar en el cliente, incluso transfiriendo tablas enteras.") : p.regla },
        { nombre: t("Result", "Resultado"), icono: "tabla", titulo: p.entrega, texto: bloqueado ? p.regla
          : t("The two Fridays have 13 and 105 minutes before takeoff. Row counts do not measure bytes scanned or DPU time.", "Los dos viernes registran 13 y 105 minutos antes de despegar. El recuento de filas no mide bytes leídos ni tiempo de DPU.") },
      ], i => {
        paso = i;
        Array.from(camino.children).forEach((celda, j) => celda.toggleAttribute("data-activa", j === i + 1));
      }, paso);
      const previos = !bloqueado && consulta.value === "asof"
        ? t("Earlier DL752 flights in the local control (date → previous date) · ", "DL752 en el control local (fecha → fecha anterior) · ") +
          referencia.dl752.map(([fecha], i) => fecha + " → " + referencia.anteriores[i]).join(" · ") + ". " : "";
      return { resultado: p.modo, razon: bloqueado ? "ninguno" : p.remoto ? "remoto" : "equipo",
        evidencia: previos + t("Check the FROM clause and worker rules against the source below.", "Contrasta el FROM y las reglas de ejecución con la documentación de abajo.") };
    },
  };
}
