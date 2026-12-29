import { trad, regionIdioma } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import catalogoLocal from "../../sql/catalogos/catalogo-duckdb.sql?raw";
import captura from "../../datos/capturas/ventas.json";
import "./ventas.css";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";

const euros = new Intl.NumberFormat(regionIdioma, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const meses = [trad("January", "enero"), trad("February", "febrero"), trad("March", "marzo")];

const clave = "vuelo.ventas.v1";
const opciones = [trad("Choose…", "Decide"), trad("Skip", "Puedo excluir"), trad("Check", "Debo comprobar"), trad("Statistics are missing", "Faltan estadísticas")];
const variante = 2;

// El generador alterna enero, febrero y marzo por ID. Los recuentos se deducen
// de esa secuencia, independientemente de los límites capturados en Parquet.
function pedidosFebrero(orden: number, grupo: number) {
  if (orden === variante) return 0;
  if (orden === 0) return grupo === 1 ? 4096 : 0;
  const hasta = (n: number) => Math.floor((n * 4096 + 1) / 3);
  return hasta(grupo + 1) - hasta(grupo);
}

function montarPrediccion() {
  const formulario = elemento<HTMLFormElement>("ventas-formulario");
  const motivo = elemento<HTMLSelectElement>("ventas-motivo");
  const mapa = elemento("ventas-grupos");
  const resultado = elemento("ventas-lectura");
  const botones = [...document.querySelectorAll<HTMLButtonElement>("[data-orden]")];
  const memoria = leerEstadoLocal(clave);
  let orden = esRegistro(memoria) && (memoria.orden === 1 || memoria.orden === variante) ? memoria.orden : 0;
  const borradores = botones.map((_, i) => {
    const guardado = esRegistro(memoria) && Array.isArray(memoria.borradores) && memoria.borradores[i];
    return esRegistro(guardado) ? guardado : {};
  });

  function guardar() {
    elemento("ventas-guardado").textContent = guardarEstadoLocal(clave, { orden, borradores })
      ? "" : trad("The browser does not allow saving progress. You can continue here.", "El navegador no permite guardar el progreso. Puedes continuar aquí.");
  }

  function presentar() {
    botones.forEach((boton, i) => boton.setAttribute("aria-pressed", String(i === orden)));
    const ejercicio = borradores[orden];
    const conceptual = orden === variante;
    const grupos = conceptual ? [[1, 3], []] : captura.archivos[orden].grupos;
    elemento("ventas-origen").textContent = conceptual
      ? trad("Conceptual model · Each group contains two orders, one from January and one from March. The second group has no statistics. Use only the available bounds.", "Modelo conceptual · Cada grupo contiene solo dos pedidos, uno de enero y otro de marzo. El segundo carece de estadísticas. Decide usando solo los límites disponibles.")
      : trad("Results recorded with DuckDB ", "Captura de DuckDB ") + captura.duckdb + trad(" · Three groups of 4,096 orders. The query looks for month 2.", " · Tres grupos de 4.096 pedidos. La consulta busca el mes 2.");
    elemento("ventas-sql").hidden = conceptual;
    if (!conceptual) resaltarSql(elemento("ventas-consulta"), captura.archivos[orden].sql);
    const tabla = elemento("ventas-limites");
    tabla.replaceChildren();
    const decisiones = grupos.map(([min, max], i) => {
      const fila = nodo("tr");
      const celda = nodo("td");
      const elegir = nodo("select");
      elegir.required = true;
      elegir.setAttribute("aria-label", trad("Group prediction ", "Predicción del grupo ") + (i + 1));
      opciones.forEach((texto, j) => elegir.add(new Option(texto, j ? String(j) : "")));
      const previa = ejercicio[i];
      if (typeof previa === "string") elegir.value = previa;
      celda.append(elegir);
      fila.append(nodo("th", String(i + 1)), nodo("td", meses[min - 1] ?? "—"), nodo("td", meses[max - 1] ?? "—"), celda);
      tabla.append(fila);
      return elegir;
    });
    motivo.value = typeof ejercicio.motivo === "string" ? ejercicio.motivo : "";

    function evaluar(comprobado: boolean) {
      elemento("ventas-mapa").hidden = !comprobado;
      resultado.replaceChildren();
      if (!comprobado) return;
      mapa.replaceChildren();
      let candidatos = 0;
      const errores: number[] = [];
      grupos.forEach(([min, max], i) => {
        const excluir = min > 2 || max < 2;
        const correcta = !min ? 3 : excluir ? 1 : 2;
        if (decisiones[i].selectedIndex !== correcta) errores.push(i + 1);
        if (!excluir) candidatos++;
        const grupo = nodo("section");
        const eje = nodo("div", undefined, "f5-eje");
        eje.setAttribute("aria-hidden", "true");
        meses.forEach((mes, j) => eje.append(nodo("span", mes, j + 1 >= min && j + 1 <= max ? "f5-rango" : "")));
        const razon = !min ? trad("No bounds · check the rows", "Sin límites, hay que comprobar") : excluir ? trad("February outside range · skip", "Fuera del rango, se excluye") : trad("February in range · check", "Febrero en rango, candidato");
        grupo.append(nodo("strong", trad("Group ", "Grupo ") + (i + 1)), eje,
          nodo("span", razon + " · " + pedidosFebrero(orden, i).toLocaleString(regionIdioma, { useGrouping: true }) + trad(" February orders", " pedidos de febrero")));
        mapa.append(grupo);
      });
      const regla = motivo.value === "fuera";
      const revision = errores.length ? trad("Review ", "Revisa ") + (errores.length === 1 ? trad("the group ", "el grupo ") : trad("the groups ", "los grupos ")) + errores.join(", ") + ". " : trad("You identified the groups correctly. ", "Acertaste los grupos. ");
      resultado.append(nodo("strong", revision + (regla ? trad("The rule is correct.", "La regla es correcta.") : trad("You can skip a group only if its range rules out February.", "Solo puedes excluir si los límites dejan febrero fuera."))),
        nodo("p", candidatos + trad(" of ", " de ") + grupos.length + trad(" groups to check · ", " grupos candidatos · ") +
          (conceptual ? trad("0 matches", "0 coincidencias") : euros.format(captura.archivos[orden].total) + trad(" in the recorded result", " en la captura"))));
      elemento("ventas-interpretacion").textContent = conceptual
        ? trad("The January–March range includes February, even though no rows match. Without bounds, we can’t rule out a group either. Checking the rows confirms that no orders match.", "El intervalo de enero a marzo admite febrero aunque falte en las filas. Sin límites tampoco se puede descartar. Al mirar los pedidos, ninguno cumple el filtro.")
        : (orden === 0 ? trad("When sorted by month, only the second group’s range includes February. Switch to “By ID”.", "Por mes, solo el segundo grupo alcanza febrero. Cambia a «Por ID».")
          : trad("When sorted by ID, the months alternate and all three ranges include February. Try the example without February orders.", "Por ID, los meses se alternan y los tres rangos abarcan febrero. Prueba la variante para ver qué ocurre si falta ese mes.")) +
          trad(" The number of matches per group depends on the sort order. Both files give the same February total of 4,096 × €10 = €40,960.", " Las coincidencias se deducen del orden de los pedidos. En ambos archivos, 4.096 × 10 € = 40.960 €.");
    }

    function registrar(comprobado: boolean) {
      decisiones.forEach((control, i) => ejercicio[i] = control.value);
      ejercicio.motivo = motivo.value;
      ejercicio.comprobado = comprobado;
      guardar();
      evaluar(comprobado);
    }
    formulario.onchange = () => registrar(false);
    formulario.onsubmit = evento => {
      evento.preventDefault();
      registrar(true);
    };
    evaluar(ejercicio.comprobado === true && formulario.checkValidity());
  }

  botones.forEach((boton, i) => boton.addEventListener("click", () => {
    orden = i;
    guardar();
    presentar();
  }));
  elemento("ventas-restaurar").addEventListener("click", () => {
    borradores.forEach((_, i) => borradores[i] = {});
    orden = 0;
    guardar();
    presentar();
    botones[0].focus();
  });
  presentar();
}

function mostrarCierre(indice: number) {
  const { sql, importe, datos, bajas, columnas, total } = captura.versiones[indice];
  resaltarSql(elemento("cierre-consulta"), sql);
  elemento("cierre-pedido").textContent = euros.format(importe);
  elemento("cierre-archivos").textContent = datos + trad(" data", " de datos") + (bajas ? trad(" and ", " y ") + bajas + trad(" deletions", " de borrados") : "");
  elemento("cierre-esquema").textContent = columnas.join(", ");
  const lectura = [
    trad("The original month-end total includes the order at €10.", "El cierre original incluye el pedido de 10 €."),
    trad("The order amount changes from €10 to €15. The total rises by €5.", "El pedido pasa de 10 a 15 €. El total aumenta 5 €."),
    trad("The new canal column contains NULL for existing orders. DuckLake reuses the same files and the total stays the same.", "La nueva columna canal está vacía. Se reutilizan los mismos archivos y el total se mantiene."),
  ];
  elemento("cierre-lectura").replaceChildren(nodo("strong", euros.format(total)), nodo("span", lectura[indice]));
}

function selector(atributo: string, pintar: (indice: number) => void) {
  const botones = document.querySelectorAll<HTMLButtonElement>("[" + atributo + "]");
  botones.forEach(boton => boton.addEventListener("click", () => {
    botones.forEach(b => b.setAttribute("aria-pressed", String(b === boton)));
    pintar(Number(boton.getAttribute(atributo)));
  }));
  pintar(0);
}

// La reproducción usa un worker efímero, sin cargar los archivos de vuelos.
async function verificarVentas() {
  const boton = elemento<HTMLButtonElement>("ventas-ejecutar");
  const estado = elemento("ventas-estado");
  boton.disabled = true;
  estado.textContent = trad("Creating the two Parquet files in memory and querying their metadata…", "Creando los dos Parquet en memoria y consultando sus metadatos…");
  try {
    const { abrirMotor } = await import("../../duckdb/motor");
    const { motor, conexion } = await abrirMotor();
    try {
      await conexion.query(captura.ventas);
      for (const archivo of captura.archivos) {
        await conexion.query(archivo.escritura);
        const limites = (await conexion.query(archivo.limites)).toArray();
        const total = Number((await conexion.query(archivo.sql)).get(0)?.total);
        if (total !== archivo.total || limites.length !== archivo.grupos.length ||
            limites.some(({ minimo, maximo }, i) => minimo !== archivo.grupos[i][0] || maximo !== archivo.grupos[i][1])) {
          estado.textContent = trad("The browser result differs from the recorded result. Check the bounds and the total with the SQL below.", "El resultado de este navegador difiere de la captura. Revisa los límites y la suma con el SQL de abajo.");
          return;
        }
      }
      estado.textContent = trad("DuckDB-Wasm confirms the bounds for all six row groups and the same February total in both files (", "DuckDB-Wasm confirma los límites de los seis grupos y la misma suma de febrero en ambos archivos (") +
        euros.format(captura.archivos[0].total) + ").";
    } finally {
      await motor.terminate();
    }
  } catch {
    estado.textContent = trad("The verification could not be completed. Check the connection and retry, or copy the SQL to run it locally.", "No se pudo completar la comprobación. Revisa la conexión y vuelve a intentarlo o copia el SQL para ejecutarlo en local.");
  } finally {
    boton.disabled = false;
  }
}

export function montarVentas() {
  montarPrediccion();
  selector("data-cierre", mostrarCierre);
  resaltarSql(elemento("ventas-repetir"), [
    captura.ventas, ...captura.archivos.flatMap(a => [a.escritura, a.limites, a.sql]),
  ].join("\n\n"));
  resaltarSql(elemento("cierre-repetir"), [
    catalogoLocal.trim(), captura.ventas,
    ...captura.versiones.map(v => "BEGIN;\n" + v.cambio + "\nCOMMIT;"),
    "SELECT snapshot_id FROM lago.snapshots() ORDER BY snapshot_id;",
    ...captura.versiones.map(v => v.sql),
  ].join("\n\n"));
  elemento("ventas-ejecutar").addEventListener("click", verificarVentas);
}
