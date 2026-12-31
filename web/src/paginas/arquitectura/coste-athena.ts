import { trad as t, regionIdioma } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { pregunta, selector } from "../../ui/practica";
import type { Ejercicio, Simulacion } from "./taller";

function entrada(id: string, etiqueta: string, inicial = "", entero = false) {
  return `<label>${etiqueta}<input id="coste-${id}" inputmode="${entero ? "numeric" : "decimal"}" maxlength="24" value="${inicial}"></label>`;
}

const consumo = "DpuConsumedInMillis";
const pico = "DpuCount";
const calcular = t("Calculate estimate", "Calcular estimación");
const formato = new Intl.NumberFormat(regionIdioma, { maximumFractionDigits: 8 });
function numero(valor: number) {
  return valor > 0 && valor < 1e-8 ? valor.toExponential(3).replace(".", t(".", ",")) : formato.format(valor);
}

export function calculadora(): Ejercicio {
  return {
    id: "coste-athena",
    prediccion: t("Which statistic measures consumption over time?", "¿Qué estadística mide el consumo acumulado?"),
    opciones: [[pico, pico], [consumo, consumo], ["bytes", "DataScannedInBytes"]],
    entradas: selector("coste-metrica", t("Statistic to use", "Estadística que usarás"), [[consumo, consumo], [pico, pico]]) +
      selector("coste-datos", t("Simulated response", "Respuesta simulada"), [["lista", t("Available", "Disponible")], ["pendiente", t("Delayed", "Pendiente")]]) +
      entrada("ms", t("Usage per run (DPU·ms)", "Consumo por ejecución (DPU·ms)"), "8000", true) +
      entrada("tarifa", t("Regional rate (USD/DPU·h)", "Tarifa regional (USD/DPU·h)"), t("0.35", "0,35")) +
      entrada("veces", t("Runs", "Ejecuciones"), "1", true) +
      `<p class="nota">${t("Optional totals in USD for the full period. Leave unknown amounts blank.", "Importes opcionales en USD para todo el periodo. Deja en blanco lo que desconozcas.")}</p>` +
      entrada("almacen", t("Storage · S3", "Almacenamiento · S3")) +
      entrada("solicitudes", t("Requests · S3 / Glue", "Solicitudes · S3 / Glue")),
    ejecutar: calcular,
    pista: t("Compare the unit of the rate with the statistic. Convert milliseconds to seconds, then to hours.", "Compara la unidad de la tarifa con la estadística. Pasa los milisegundos a segundos y luego a horas."),
    interpretacion: pregunta("coste-athena-razon", t("Why can’t we multiply DpuCount by the hourly rate?", "¿Por qué no basta multiplicar DpuCount por la tarifa horaria?"),
      [["pico", t("It is peak capacity", "Es la capacidad máxima usada")], ["bytes", t("It counts bytes", "Cuenta bytes")]]),
    variante: t("3,600,000 DPU·ms per run, 2 runs at 0.35 USD/DPU·h. Compute only?", "3 600 000 DPU·ms por ejecución, 2 ejecuciones a 0,35 USD/DPU·h. ¿Solo cómputo?"),
    respuestas: [["35", t("0.35 USD", "0,35 USD")], ["70", t("0.70 USD", "0,70 USD")], ["7", "7 USD"]],
    solucion: "70",
    siguiente: "ensayo-athena", enlace: t("Prepare the optional test", "Preparar el ensayo opcional"),
    iniciar,
  };
}

function iniciar(): Simulacion {
  const campo = (id: string) => elemento<HTMLInputElement | HTMLSelectElement>("coste-" + id);
  const salida = elemento("coste-athena-salida");
  const boton = elemento("coste-athena-ejecutar");
  const ms = campo("ms");
  const datos = campo("datos");
  let pendiente = false;
  function leer(id: string, entero = false) {
    const texto = campo(id).value.trim();
    if (entero ? !/^\d+$/.test(texto) : !/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(texto)) return NaN;
    const n = Number(texto.replace(",", "."));
    return n <= Number.MAX_SAFE_INTEGER && (!entero || Number.isSafeInteger(n)) ? n : NaN;
  }
  return {
    preparar() {
      pendiente = false;
      ms.disabled = datos.value === "pendiente" || campo("metrica").value === pico;
      elemento("coste-athena-modelo").textContent = t("One fictional GetQueryExecution response per run. No API calls.", "Una respuesta ficticia de GetQueryExecution por ejecución. Sin llamadas a la API.");
      salida.replaceChildren();
    },
    ejecutar(estado) {
      if (campo("metrica").value === pico) {
        estado.textContent = t("DpuCount is the peak, not DPU time. Choose DpuConsumedInMillis.", "DpuCount es el pico de DPU simultáneas. Elige DpuConsumedInMillis para medir consumo.");
        return;
      }
      if (!pendiente && datos.value === "pendiente") {
        pendiente = true;
        estado.textContent = t("Pending · GetQueryExecution omitted usage. Simulate checking again a few minutes later.", "Pendiente · GetQueryExecution omitió el consumo. Simula otra consulta unos minutos después.");
        boton.textContent = t("Check again (simulation)", "Volver a consultar (simulación)");
        return;
      }
      if (pendiente) {
        datos.value = "lista";
        ms.disabled = false;
        pendiente = false;
        boton.textContent = calcular;
      }
      if (!ms.value.trim()) {
        estado.textContent = t("Pending · provide DpuConsumedInMillis when available.", "Pendiente · introduce DpuConsumedInMillis cuando esté disponible.");
        ms.focus();
        return;
      }
      const uso = leer("ms", true), tarifa = leer("tarifa"), veces = leer("veces", true);
      const opcional = (id: string) => campo(id).value.trim() ? leer(id) : undefined;
      const almacen = opcional("almacen"), solicitudes = opcional("solicitudes");
      const unidad = uso / 3_600_000 * tarifa;
      const computo = unidad * veces;
      if (!(uso >= 0 && tarifa > 0 && veces >= 1 && (almacen ?? 0) >= 0 && (solicitudes ?? 0) >= 0) ||
          computo + (almacen ?? 0) + (solicitudes ?? 0) > Number.MAX_SAFE_INTEGER) {
        estado.textContent = t("Use nonnegative amounts, a positive rate and whole DPU·ms and runs (at least one run). Check the range. Omit thousands separators.", "Usa importes no negativos, tarifa positiva y enteros para DPU·ms y ejecuciones (una como mínimo). Revisa el rango y omite separadores de miles.");
        return;
      }
      const usd = (n?: number) => n === undefined ? t("Unknown", "Sin dato") : numero(n) + " USD";
      estado.textContent = t("Estimated compute per run ≈ ", "Cómputo estimado por ejecución ≈ ") + usd(unidad);
      const resumen = nodo("dl", undefined, "guia-fuentes");
      function linea(nombre: string, valor?: number) {
        const fila = nodo("div");
        fila.append(nodo("dt", nombre), nodo("dd", usd(valor)));
        resumen.append(fila);
      }
      linea(t("Compute", "Cómputo") + " × " + numero(veces), computo);
      linea(t("Storage", "Almacenamiento"), almacen);
      linea(t("Requests", "Solicitudes"), solicitudes);
      if (almacen !== undefined && solicitudes !== undefined) linea(t("Sum of these items", "Suma de estas partidas"), computo + almacen + solicitudes);
      salida.replaceChildren(nodo("p", `${numero(uso)} DPU·ms ÷ 3 600 000 × ${numero(tarifa)} USD/DPU·h × ${numero(veces)} ≈ ${usd(computo)}`), resumen,
        nodo("p", t("Amounts are rounded for display. Other service charges may apply.", "Se redondea solo al mostrar. Puede haber otros cargos por servicios."), "nota"));
      return { resultado: consumo, razon: "pico",
        evidencia: t("Cross-check in seconds. ", "Contrasta en segundos. ") +
          `${numero(uso / 1000)} DPU·s × ${numero(tarifa)} ÷ 3 600 ≈ ${usd(uso / 1000 * tarifa / 3600)}` };
    },
  };
}
