import { trad } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { mostrarVeredicto } from "../../ui/veredicto";
import { alTerminarConsulta, mensajeSql, montarEditorSql } from "../../duckdb/editor-sql";
import type { Sesion } from "./progreso";

type Salida = [string, number, number | null];

const salidas: Salida[] = [
  ["DL752", 17, 26], ["DL810", 18, 15], ["AA171", 18, 31],
  ["DL752", 18, 14], ["DL810", 19, null], ["DL752", 19, 21],
  ["DL810", 20, 0], ["DL752", 20, 18], ["AA171", 21, 22],
  ["DL810", 21, 19], ["DL752", 22, 30], ["DL810", 23, 24],
];

function opciones(campo: HTMLSelectElement, total: number, singular: string, plural: string) {
  campo.replaceChildren(new Option(trad("Choose", "Elige"), ""));
  for (let i = 0; i <= total; i++) {
    campo.add(new Option(i + " " + (i === 1 ? singular : plural), String(i)));
  }
}

export function montarFiltroCompuesto() {
  const sql = elemento<HTMLTextAreaElement>("sql-compuesto");
  const boton = elemento<HTMLButtonElement>("ejecutar-compuesto");
  const prevision = elemento<HTMLSelectElement>("prevision-compuesto");
  const resultado = elemento("resultado-compuesto");
  opciones(prevision, salidas.length, trad("row", "fila"), trad("rows", "filas"));
  const filas = salidas.map(([vuelo, dia, minutos], i) => {
    const fila = nodo("tr");
    for (const valor of [i + 1, vuelo, dia, minutos, "—"]) fila.append(nodo("td", String(valor ?? "NULL")));
    return fila;
  });
  elemento("filas-compuesto").replaceChildren(...filas);
  function limpiar() {
    resultado.replaceChildren();
    for (const fila of filas) {
      fila.className = "";
      fila.cells[4].textContent = "—";
    }
  }
  sql.addEventListener("input", limpiar);
  prevision.addEventListener("change", limpiar);
  montarEditorSql(sql, boton);
  boton.addEventListener("click", async () => {
    limpiar();
    const consulta = sql.value.trim().replace(/;$/, "");
    if (!consulta || consulta.includes(";") || !prevision.value) {
      resultado.textContent = trad("Predict a count and enter one query.", "Elige una cantidad y escribe una sola consulta.");
      return;
    }
    const mostrar = alTerminarConsulta(boton, sql);
    boton.disabled = prevision.disabled = sql.readOnly = true;
    resultado.textContent = trad("Testing your filter…", "Probando tu filtro…");
    try {
      const { abrirMotor } = await import("../../duckdb/motor");
      const { motor, conexion } = await abrirMotor();
      try {
        const variante: Salida[] = salidas.map(([vuelo, dia, minutos]) => [vuelo, dia - 1, minutos === null ? 16 : minutos + 1]);
        let total = 0;
        for (const muestra of [salidas, variante]) {
          const valores = muestra.map(([vuelo, dia, minutos], i) => "(" + (i + 1) + ", '" + vuelo + "', " + dia + ", " + (minutos ?? "NULL") + ")");
          await conexion.query("CREATE OR REPLACE TEMP TABLE salidas AS SELECT * FROM (VALUES " + valores.join(",") + ") AS t(id, vuelo, dia, minutos)");
          const tabla = await conexion.query("SELECT * FROM (\n" + consulta + "\n) AS respuesta");
          if (tabla.schema.fields.length !== 1) {
            mostrarVeredicto(resultado, "revisar", trad("Check the columns", "Revisa las columnas"),
              trad("Return only the id column.", "Devuelve únicamente la columna id."));
            return;
          }
          const columna = tabla.schema.fields[0].name;
          const ids = tabla.slice(0, muestra.length).toArray().map(f => String(f[columna]));
          const esperados = muestra.flatMap(([vuelo, dia, minutos], i) =>
            ["DL752", "DL810"].includes(vuelo) && dia >= 18 && dia <= 21 && minutos !== null && minutos >= 15 ? [String(i + 1)] : []);
          const valida = tabla.numRows === esperados.length && esperados.every(id => ids.includes(id));
          if (muestra === salidas) {
            total = esperados.length;
            filas.forEach((fila, i) => {
              const id = String(i + 1);
              const entra = ids.includes(id);
              const correcto = entra === esperados.includes(id);
              fila.className = correcto ? (entra ? "coincide" : "descartada") : "dato-revisado";
              fila.cells[4].textContent = correcto ? (entra ? "✓" : "×") : entra ? trad("Extra", "Sobra") : trad("Missing", "Falta");
            });
          }
          if (!valida) {
            const pista = muestra === salidas
              ? trad("Return one ID per matching departure. Check both flight numbers, the date boundaries and exactly 15 minutes.", "Devuelve un ID por salida. Revisa los dos vuelos, los días límite y las salidas de exactamente 15 minutos.")
              : trad("The dates and times changed. Filter by the three conditions instead of listing IDs.", "Han cambiado las fechas y los tiempos. Aplica las tres condiciones también a las nuevas filas.");
            mostrarVeredicto(resultado, "revisar", muestra === salidas ? trad("Review the table", "Revisa la tabla") : trad("Second sample failed", "Revisa la segunda muestra"), pista);
            return;
          }
        }
        const bien = Number(prevision.value) === total;
        mostrarVeredicto(resultado, bien ? "correcto" : "revisar", trad("SQL passed both samples", "SQL correcto en ambas muestras"),
          trad("Predicted rows · ", "Filas previstas · ") + prevision.value + trad(". Actual rows · ", ". Filas obtenidas · ") + total +
          trad(". Both endpoints and 15 minutes count. Zero and NULL are excluded.", ". Entran los dos días límite y los 15 minutos exactos. El cero y NULL quedan fuera."));
      } finally {
        await motor.terminate();
      }
    } catch (error) {
      mostrarVeredicto(resultado, "error", trad("Check the query", "Revisa la consulta"), mensajeSql(error).mensaje);
    } finally {
      boton.disabled = prevision.disabled = sql.readOnly = false;
      mostrar(resultado);
    }
  });
}

export function compararMes(datos: { vuelo: string; dia: number; tiempos: number[] }[], sesion: Sesion, restaurar: boolean) {
  const rapido = elemento<HTMLSelectElement>("rapido-mes");
  const menores = elemento<HTMLSelectElement>("menores-mes");
  const salida = elemento("resultado-mes");
  const letras = "ABCDEFGH";
  const totales = datos.map(d => d.tiempos.reduce((a, b) => a + b, 0));
  const minimo = Math.min(...totales);
  const referencia = totales[1];
  const ganadores = totales.flatMap((t, i) => t === minimo ? [letras[i]] : []);
  const anteriores = totales.flatMap((t, i) => t < referencia ? [letras[i]] : []);
  const cantidad = anteriores.length;
  elemento<HTMLDetailsElement>("pista-mes").open = false;
  const calculos = nodo("ul");
  datos.forEach(({ tiempos }, i) => {
    calculos.append(nodo("li", letras[i] + " · " + tiempos.join(" + ") + " = " + totales[i] + " min"));
  });
  elemento("solucion-mes").replaceChildren(
    calculos,
    nodo("p", trad("Fastest · ", "Mínimo · ") + ganadores.join(", ") + " (" + minimo + " min)."),
    nodo("p", trad("Trips faster than B", "Viajes más rápidos que B") + " (" + referencia + " min) · " +
      cantidad + (cantidad ? " (" + anteriores.join(", ") + ")" : "") + trad(". B ranks ", ". Posición de B · ") + (cantidad + 1) + "/8."),
  );
  rapido.replaceChildren(new Option(trad("Choose", "Elige"), ""));
  opciones(menores, datos.length - 1, trad("trip", "viaje"), trad("trips", "viajes"));
  const filas = datos.map(({ vuelo, dia, tiempos }, i) => {
    const nombre = letras[i] + " · " + vuelo;
    rapido.add(new Option(nombre + " · " + dia, String(i)));
    const fila = nodo("tr");
    fila.append(nodo("th", nombre));
    for (const valor of [dia, ...tiempos, "—"]) fila.append(nodo("td", String(valor)));
    return fila;
  });
  elemento("filas-mes").replaceChildren(...filas);
  function limpiar() {
    salida.replaceChildren();
    for (const fila of filas) {
      fila.className = "";
      fila.cells[5].textContent = "—";
    }
  }
  limpiar();
  for (const campo of [rapido, menores]) {
    campo.value = restaurar ? sesion.estado.campos[campo.id] ?? "" : "";
    sesion.estado.campos[campo.id] = campo.value;
    campo.onchange = limpiar;
  }
  elemento("comprobar-mes").onclick = () => {
    if (!rapido.value || !menores.value) {
      salida.textContent = trad("Choose a trip and a count.", "Elige un viaje y una cantidad.");
      return;
    }
    filas.forEach((fila, i) => {
      fila.className = totales[i] < referencia ? "coincide" : i === 1 ? "dato-revisado" : "";
      fila.cells[5].textContent = (totales[i] === minimo ? "★ " : "") + totales[i];
    });
    const bien = totales[Number(rapido.value)] === minimo && Number(menores.value) === cantidad;
    mostrarVeredicto(salida, bien ? "correcto" : "revisar",
      (bien ? trad("Correct", "Correcto") : trad("Review the totals", "Revisa los totales")) + " · ★ " + ganadores.join(", ") + " · " + minimo + " min",
      trad("B ranks ", "Posición de B · ") + (cantidad + 1) + "/8 (" + referencia + trad(" min). Trips strictly faster than B · ", " min). Viajes estrictamente más rápidos que B · ") +
      cantidad + trad(". Ties do not count. This ranking applies only to these eight flights.", ". Los empates quedan fuera. Este orden solo describe estos ocho viajes."));
  };
}
