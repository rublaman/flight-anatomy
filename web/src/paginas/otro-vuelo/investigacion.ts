import { trad, ingles } from "../../idioma";
import { compararMes } from "./ampliacion";
import type { Vuelo, Hito } from "../../vuelos/datos";
import { alTerminarConsulta } from "../../duckdb/editor-sql";
import type { Marcar, Sesion } from "./progreso";
import { elemento, nombreVuelo, nodo, reloj, fechaUtc, minutos } from "../../ui/formato";
import { mostrarVeredicto } from "../../ui/veredicto";
import periodos from "../../datos/periodos.json";
import vista from "../../sql/vuelos/viajes.sql?raw";

type Datos = Awaited<ReturnType<typeof import("../../vuelos/datos").abrirDatos>>;
type Consulta = Awaited<ReturnType<Datos["prepararInvestigacion"]>>;
const numero = (v: Vuelo) => v.aerolinea + v.numero;
const dia = (v: Vuelo) => Number(v.dof.slice(-2));
const clave = (v: Vuelo) => [numero(v), String(dia(v))];
const restasSql = [
  "date_diff('minute', salida, despegue)",
  "date_diff('minute', despegue, aterrizaje)",
  "date_diff('minute', aterrizaje, llegada)",
];

function coinciden(filas: string[][], esperadas: string[][]) {
  const ordenar = (lista: string[][]) => lista.map(f => JSON.stringify(f)).sort().join("\n");
  return ordenar(filas) === ordenar(esperadas);
}

function fila(titulo: string, valores: string[]) {
  const tr = nodo("tr");
  const encabezado = nodo("th", titulo);
  encabezado.scope = "row";
  tr.append(encabezado, ...valores.map((valor) => nodo("td", valor)));
  return tr;
}

function diagnostico(error: unknown) {
  const texto = String(error);
  if (texto.includes("Parser Error")) return trad("Check commas, parentheses, and single quotes. Write a single SELECT query.", "Revisa las comas, los paréntesis y las comillas simples. Escribe una única consulta SELECT.");
  if (texto.includes("Binder Error")) return trad("Verify column names. Use single quotes for values like 'AA171'.", "Comprueba los nombres de las columnas. Usa comillas simples para valores como 'AA171'.");
  if (texto.includes("Catalog Error")) return trad("Check the view name viajes and the functions in your query.", "Comprueba el nombre de la vista viajes y las funciones de tu consulta.");
  return trad("Check your SELECT query. ", "Revisa la consulta de lectura. ") + texto.slice(0, 180);
}

export async function montarInvestigacion(marcar: Marcar, sesion: Sesion, repasar: () => void) {
  const { estado: memoria, guardar } = sesion;
  const campos = memoria.campos;
  const preparar = elemento<HTMLButtonElement>("preparar-par");
  const estado = elemento("estado-par");
  const respuesta = elemento("respuesta-vuelos");
  const selectores = ["reto-a", "reto-b"].map((id) => elemento<HTMLSelectElement>(id));
  const diferencia = elemento<HTMLInputElement>("diferencia-final");
  const fase = elemento<HTMLSelectElement>("fase-final");
  const delta = elemento<HTMLInputElement>("delta-final");
  const sentido = elemento<HTMLSelectElement>("sentido-reto");
  const evidenciaReto = elemento<HTMLSelectElement>("evidencia-reto");
  const conclusion = elemento<HTMLTextAreaElement>("conclusion-reto");
  const ver = elemento<HTMLAnchorElement>("ver-investigacion");
  const enlaceM8 = elemento<HTMLAnchorElement>("revisar-m8");
  const ejemploM8 = enlaceM8.href;
  function restablecerRevision() {
    enlaceM8.href = ejemploM8;
    enlaceM8.textContent = trad("Test the report with DL752", "Ensayar el informe con el DL752");
  }
  const ejercicio = elemento("ejercicio-par");
  const elegir = elemento("elegir-par");
  const filtro = elemento<HTMLInputElement>("buscar-numero");
  const buscar = elemento<HTMLButtonElement>("consultar-fechas");
  const calcular = elemento<HTMLButtonElement>("consultar-fases");
  const fechas = elemento<HTMLTextAreaElement>("sql-fechas");
  const calculo = elemento<HTMLTextAreaElement>("sql-fases");
  const mensaje = elemento("resultado-fechas");
  const resultado = elemento("resultado-fases");
  const periodo = periodos.entregas.find((p) => p.mes === "2026-09")!;
  let datos: Datos;
  let consultar: Consulta;
  let vuelos: Vuelo[] = [];
  let opciones: Vuelo[] = [];
  let revision = 0;
  let solucion: { totales: number[]; cambios: number[]; tramos: string[]; evidencia: string; filas: string[][] } | undefined;

  const prevision = elemento<HTMLSelectElement>("prevision-par");
  const contraste = elemento("contraste-par");
  const balance = elemento("balance-reto");
  function contrastar() {
    contraste.replaceChildren();
    const relojes = elemento("relojes-par").children;
    for (const [i, fila] of Array.from(relojes).entries()) {
      fila.classList.toggle("coincide", Boolean(prevision.value) && (i === 0 || i === relojes.length - 1));
    }
    if (!solucion || !prevision.value) return;
    const [a, b] = solucion.totales;
    const acierto = Number(prevision.value) === Math.sign(b - a);
    mostrarVeredicto(contraste, acierto ? "correcto" : "revisar",
      acierto ? trad("Your prediction holds", "Tu predicción se cumple") : trad("Check the two totals", "Revisa los dos totales"),
      trad("Subtract gate departure from gate arrival using the full UTC dates.", "Resta la salida de puerta a la llegada a puerta con las fechas UTC completas.") +
      " A · " + a + " min. B · " + b + " min.");
  }

  function compararFases(tramos: string[], valores: number[][], restaurar: boolean) {
    const tarjetas = tramos.map((tramo, i) => {
      const [a, b] = valores[i];
      const tarjeta = nodo("section");
      const titulo = nodo("h3", tramo);
      titulo.id = "tramo-reto-" + i;
      tarjeta.setAttribute("aria-labelledby", titulo.id);
      const tabla = nodo("table");
      tabla.setAttribute("aria-labelledby", titulo.id);
      const cabecera = tabla.createTHead().insertRow();
      for (const nombre of [trad("Flight", "Viaje"), trad("Minutes", "Minutos"), trad("Time", "Tiempo")]) {
        cabecera.append(nodo("th", nombre));
      }
      const cuerpo = tabla.createTBody();
      const filas = [fila("A", [String(a), "—"]), fila("B", [String(b), "—"])];
      cuerpo.append(...filas);
      const etiqueta = nodo("label", trad("How did B compare with A?", "¿Cómo cambió B respecto a A?"));
      const eleccion = nodo("select");
      eleccion.id = "prevision-fase-" + i;
      eleccion.add(new Option(trad("Choose", "Elige"), ""));
      eleccion.add(new Option(trad("Less time", "Duró menos"), "-1"));
      eleccion.add(new Option(trad("Same time", "Duró igual"), "0"));
      eleccion.add(new Option(trad("More time", "Duró más"), "1"));
      eleccion.value = restaurar ? campos[eleccion.id] ?? "" : "";
      campos[eleccion.id] = eleccion.value;
      etiqueta.append(eleccion);
      const nota = nodo("p");
      nota.setAttribute("role", "status");
      tarjeta.append(titulo, tabla, etiqueta, nota);
      function comparar() {
        nota.replaceChildren();
        const respondida = eleccion.value !== "";
        filas.forEach((fila, j) => {
          const mayor = valores[i][j] === Math.max(a, b);
          fila.classList.toggle("coincide", respondida && mayor);
          fila.cells[2].textContent = !respondida ? "—" : a === b ? trad("Equal", "Igual") :
            mayor ? trad("Longer", "Mayor") : trad("Shorter", "Menor");
        });
        if (!respondida) return;
        const bien = Number(eleccion.value) === Math.sign(b - a);
        const resta = "B − A = " + b + " − " + a + " = " + (b > a ? "+" : "") + (b - a) + " min";
        mostrarVeredicto(nota, bien ? "correcto" : "revisar",
          bien ? trad("Correct", "Correcto") : trad("Check the sign", "Revisa el signo"), resta);
      }
      eleccion.addEventListener("change", comparar);
      comparar();
      return tarjeta;
    });
    elemento("predicciones-fases").replaceChildren(...tarjetas);
    guardar();
  }
  prevision.addEventListener("change", contrastar);
  function invalidar() {
    balance.hidden = true;
    respuesta.textContent = "";
    ver.hidden = true;
    marcar("vuelos", false);
  }
  function invalidarCalculo() {
    memoria.calculado = false;
    resultado.textContent = "";
    elemento("tabla-calculo").hidden = elemento("interpretar").hidden = true;
    invalidar();
  }
  function invalidarFechas() {
    restablecerRevision();
    revision++;
    if (vuelos.length) estado.textContent = trad("BTS · September 2026 · ", "BTS · Septiembre de 2026 · ") + vuelos.length + trad(" comparable flights.", " viajes comparables.");
    memoria.numeros = undefined;
    mensaje.textContent = "";
    elegir.hidden = ejercicio.hidden = true;
    solucion = undefined;
    invalidarCalculo();
  }
  for (const control of [diferencia, fase, delta, sentido, evidenciaReto, conclusion]) control.addEventListener("input", invalidar);
  calculo.addEventListener("input", invalidarCalculo);
  fechas.addEventListener("input", invalidarFechas);

  function mostrarFilas(filas: string[][]) {
    elemento("resultado-filas").replaceChildren(...filas.slice(0, 5).map(([codigo, ...resto]) => fila(codigo, resto)));
    elemento("tabla-calculo").hidden = !filas.length || filas[0].length !== 5;
  }

  function aceptarCalculo(filas: string[][]) {
    mostrarFilas(filas);
    mostrarVeredicto(resultado, "correcto", trad("Three verified phases", "Tres fases comprobadas"),
      trad("Your query calculates all three durations even when the timestamps change. Use the two rows in section C to explain the difference.", "Tu consulta calcula las tres duraciones incluso si cambian las horas. Usa las dos filas de la tabla en el apartado C para explicar la diferencia."));
    elemento("interpretar").hidden = false;
    memoria.calculado = true;
    guardar();
  }

  async function cargarPar(restaurar = false) {
    restablecerRevision();
    const turno = ++revision;
    solucion = undefined;
    ejercicio.hidden = true;
    elemento<HTMLDetailsElement>("ayuda-par").open = false;
    if (!restaurar) {
      invalidarCalculo();
      for (const control of [prevision, diferencia, fase, delta, sentido, evidenciaReto, conclusion]) campos[control.id] = control.value = "";
    }
    const par = selectores.map((s) => opciones[s.selectedIndex]);
    for (const [i, selector] of selectores.entries()) {
      campos[selector.id] = selector.value;
      for (const opcion of selector.options) opcion.disabled = opcion.value === par[1 - i].id_vuelo;
    }
    guardar();
    estado.textContent = trad("Looking up times in the BTS records…", "Buscando las horas en los registros de BTS…");
    try {
      const { fases, nombresHitos } = await import("../../vuelos/datos");
      const [a, b] = par.map((v) => v.id_vuelo);
      const { hitos } = await datos.detalle(a, b);
      if (turno !== revision) return;
      const horas = (v: Vuelo, tipo: Hito["tipo_hito"]) => {
        const h = hitos.find((h) => h.id_vuelo === v.id_vuelo && h.tipo_hito === tipo);
        if (!h?.instante_utc_us || h.estado !== "ok") throw new Error(trad("Milestone unavailable", "Hito no disponible"));
        return fechaUtc(h.instante_utc_us).replace(" UTC", "");
      };
      const relojes = [fases[0].inicio, ...fases.map((f) => f.fin)];
      elemento("relojes-par").replaceChildren(...relojes.map((tipo) =>
        fila(nombresHitos[tipo], par.map((v) => horas(v, tipo)))));
      const valores = fases.map(({ fase }) => par.map((v) => minutos(BigInt(v[`${fase}_us`]!))));
      elemento("fases-par").replaceChildren(...fases.map(({ etiqueta }, i) => fila(etiqueta, valores[i].map(String))));
      const totales = par.map((_, i) => valores.reduce((total, tramo) => total + tramo[i], 0));
      const filas = par.map((v, i) => [...clave(v), ...valores.map(tramo => String(tramo[i]))]);
      const evidencia = par.map((v, i) => [
        (i ? "B" : "A") + " · " + nombreVuelo(v) + trad(" (local departure date)", " (fecha local de salida)"),
        ...relojes.map((tipo) => nombresHitos[tipo] + " · " + horas(v, tipo)),
        ...fases.map(({ etiqueta }, j) => etiqueta + " · " + valores[j][i] + " min"),
      ].join("\n")).join("\n\n");
      const cambios = valores.map(([a, b]) => b - a);
      const tramos = fases.map((f) => f.etiqueta);
      solucion = { totales, cambios, tramos, evidencia, filas };
      const muestra = [...new Set([...par, ...opciones, ...vuelos])].slice(0, 8);
      compararMes(muestra.map(v => ({
        vuelo: numero(v),
        dia: dia(v),
        tiempos: fases.map(({ fase }) => minutos(BigInt(v[`${fase}_us`]!))),
      })), sesion, restaurar);
      compararFases(tramos, valores, restaurar);
      contrastar();
      const total = totales[1] - totales[0];
      const sentidoTotal = total > 0 ? trad("B took longer than A.", "B tardó más que A.") : total < 0 ? trad("B took less time than A.", "B tardó menos que A.") : trad("Both flights took the same amount of time.", "Ambos duraron lo mismo.");
      const mayor = Math.max(...cambios.map(Math.abs));
      const tramosMayores = tramos.flatMap((tramo, i) =>
        Math.abs(cambios[i]) === mayor ? [`${tramo} (${cambios[i]} min)`] : []);
      elemento("solucion-diferencia").textContent = (ingles ? `Flight B took ${totales[1]} min from gate to gate and flight A took ${totales[0]} min. B − A = ${total} min. ${sentidoTotal}` : `B duró ${totales[1]} min y A duró ${totales[0]} min. B − A = ${total} min. ${sentidoTotal}`);
      elemento("solucion-tramo").textContent = trad("Largest absolute change · ", "Mayor cambio en valor absoluto · ") + tramosMayores.join(trad(" and ", " y ")) + ".";
      ver.href = import.meta.env.BASE_URL + "caso/?" + new URLSearchParams({ mes: periodo.mes, a, b, reto: "1" }) + "#comparar";
      enlaceM8.href = ver.href.replace("#comparar", "#informe-m8");
      enlaceM8.textContent = trad("Support your comparison with two rows", "Defender esta pareja con dos filas");
      const evidencias = new URL(ver.href);
      evidencias.searchParams.set("reto", "interpretar");
      elemento<HTMLAnchorElement>("consultar-evidencias").href = evidencias.href;
      const condicion = "WHERE " + par.map(v => "(vuelo = '" + numero(v) + "' AND dia = " + dia(v) + ")").join("\n   OR ");
      elemento("pista-filtro").textContent = trad("AND matches the flight number and day together. OR selects rows that match either pair.", "AND exige que coincidan el vuelo y el día. OR acepta cualquiera de los dos viajes.");
      elemento("filtro-par").textContent = condicion;
      const consultaFases = (restas: string[]) => "SELECT vuelo, dia,\n  " + restas.join(",\n  ") + "\nFROM viajes\n" + condicion + ";";
      const hueco = "date_diff('minute', …, …)";
      elemento("plantilla-par").textContent = consultaFases([restasSql[0], hueco, hueco]);
      elemento("solucion-fases").textContent = consultaFases(restasSql);
      estado.textContent = trad("BTS · September 2026 · ", "BTS · Septiembre de 2026 · ") + vuelos.length + trad(" comparable flights.", " viajes comparables.");
      ejercicio.hidden = false;
      preparar.hidden = true;
      if (restaurar && memoria.calculado) {
        aceptarCalculo(filas);
        if (memoria.partes.vuelos) comprobar();
      }
    } catch {
      if (turno !== revision) return;
      estado.textContent = trad("Not all milestones could be read. Try again or choose another pair.", "No se pudieron leer todos los hitos. Vuelve a intentarlo o elige otra pareja.");
      preparar.hidden = false;
      preparar.textContent = trad("Retry", "Reintentar");
    }
  }

  async function ofrecer(numeros: string[], restaurar = false) {
    opciones = vuelos.filter(v => numeros.includes(numero(v)));
    if (opciones.length < 2) throw new Error(trad("Choose a flight number with at least two departures.", "Elige otro vuelo con al menos dos viajes."));
    memoria.numeros = numeros;
    mostrarVeredicto(mensaje, "correcto", trad("Dates verified", "Fechas comprobadas"),
      numeros.join(trad(" and ", " y ")) + " · " + opciones.length + trad(" departures. Check the dates for A and B. You can change them before calculating phase durations in section B.", " viajes. Comprueba qué fechas están seleccionadas en A y B. Puedes cambiarlas antes de calcular los tramos en el apartado B."));
    for (const [i, selector] of selectores.entries()) {
      selector.replaceChildren(...opciones.map((v) => new Option(nombreVuelo(v) + " · " + reloj(v.programada), v.id_vuelo)));
      const indice = restaurar ? opciones.findIndex(v => v.id_vuelo === campos[selector.id]) : -1;
      selector.selectedIndex = indice < 0 ? i : indice;
    }
    elegir.hidden = false;
    await cargarPar(restaurar);
  }

  buscar.addEventListener("click", async () => {
    const mostrarSalida = alTerminarConsulta(buscar, fechas);
    invalidarFechas();
    fechas.readOnly = buscar.disabled = true;
    mensaje.textContent = trad("Checking dates…", "Consultando las fechas…");
    try {
      const filas = await consultar(fechas.value);
      const numeros = [...new Set(filas.map(f => f[0]))];
      if (!filas.length) mostrarVeredicto(mensaje, "revisar", trad("No matches", "Sin coincidencias"),
        trad("Check the flight number, including capitalization.", "Comprueba el código del vuelo y las mayúsculas."));
      else if (numeros.length > 2) mostrarVeredicto(mensaje, "revisar", trad("Narrow your search", "Acota la búsqueda"),
        trad("Limit the search to one or two flight numbers with WHERE.", "Limita la búsqueda a uno o dos números de vuelo con WHERE."));
      else if (!coinciden(filas, vuelos.filter(v => numeros.includes(numero(v))).map(clave))) {
        mostrarVeredicto(mensaje, "revisar", trad("Adjust the query", "Ajusta la consulta"),
          trad("Return only vuelo and dia, in that order, for every date matching the selected flight numbers.", "Devuelve solo vuelo y dia, en ese orden, para todas las fechas de los vuelos elegidos."));
      } else if (filas.length < 2) {
        mostrarVeredicto(mensaje, "revisar", trad("Select a second flight", "Hace falta otro viaje"), trad("Choose a flight number with at least two departures.", "Elige otro vuelo con al menos dos viajes."));
      } else await ofrecer(numeros);
    } catch (error) {
      mostrarVeredicto(mensaje, "error", trad("Dates could not be queried", "No se pudieron consultar las fechas"), diagnostico(error));
    } finally {
      fechas.readOnly = buscar.disabled = false;
      mostrarSalida(mensaje);
    }
  });

  calcular.addEventListener("click", async () => {
    if (!solucion) return;
    const mostrarSalida = alTerminarConsulta(calcular, calculo);
    const turno = revision;
    invalidarCalculo();
    calculo.readOnly = calcular.disabled = true;
    resultado.textContent = trad("Checking phase durations…", "Comprobando los horarios…");
    try {
      const filas = await consultar(calculo.value);
      if (turno !== revision) return;
      mostrarFilas(filas);
      if (filas.length !== 2) mostrarVeredicto(resultado, "revisar", trad("Adjust the filter", "Ajusta el filtro"),
        trad("Your query returned ", "Has obtenido ") + filas.length + trad(" rows. Filter by the flight number and day for A and for B.", " filas. Filtra las dos parejas de vuelo y día."));
      else if (!coinciden(filas, solucion.filas)) mostrarVeredicto(resultado, "revisar", trad("Review the rows", "Revisa las filas"),
        trad("Verify the order of the five columns, the two times per phase, and the flight and day for each row.", "Comprueba el orden de las cinco columnas, las dos horas de cada tramo y el vuelo y día de cada fila."));
      else {
        const prueba = await consultar(calculo.value, true);
        if (turno !== revision) return;
        const esperadas = solucion.filas.map(f => f.map((v, i) => i < 2 ? v : String(Number(v) + i - 1)));
        if (coinciden(prueba, esperadas)) aceptarCalculo(filas);
        else mostrarVeredicto(resultado, "revisar", trad("Try with other times", "Prueba con otros horarios"),
          trad("The numbers match for these flights but don’t change when the timestamps change. Calculate each duration from the timestamps.", "Las cifras coinciden, pero no se actualizan con otros horarios. Calcula las tres diferencias a partir de las horas de viajes."));
      }
    } catch (error) {
      if (turno === revision) mostrarVeredicto(resultado, "error", trad("Phases could not be calculated", "No se pudieron calcular las fases"), diagnostico(error));
    } finally {
      calculo.readOnly = calcular.disabled = false;
      const tabla = elemento("tabla-calculo");
      if (turno === revision) mostrarSalida(tabla.hidden ? resultado : tabla);
    }
  });

  function sugerir() {
    const texto = filtro.value.trim().toUpperCase().replace(/\s/g, "");
    const encontrados = vuelos.filter(v => numero(v).includes(texto));
    const codigos = [...new Set(encontrados.map(numero))];
    elemento("coincidencias-reto").textContent = !texto ? trad("Examples available · ", "Ejemplos disponibles · ") + codigos.slice(0, 5).join(", ")
      : !codigos.length ? trad("No flights with that number. Try another.", "No hay vuelos con ese número. Prueba otro.")
      : codigos.length === 1 ? codigos[0] + " · " + encontrados.length + trad(" departures. Use '", " viajes. Usa '") + codigos[0] + trad("' in the SQL filter.", "' en el filtro SQL.")
      : codigos.length + trad(" matches · ", " coincidencias · ") + codigos.slice(0, 8).join(", ");
  }
  async function cargar() {
    preparar.disabled = true;
    estado.textContent = trad("Loading the monthly data in DuckDB-Wasm…", "Abriendo el mes en DuckDB-Wasm…");
    try {
      const { abrirDatos, fases } = await import("../../vuelos/datos");
      datos ??= await abrirDatos(periodo);
      consultar = await datos.prepararInvestigacion(vista);
      const { archivos, snapshots, id_catalogo } = datos.manifiesto;
      const firma = [id_catalogo, snapshots.id, archivos["vuelos.parquet"]?.sha256, archivos["hitos.parquet"]?.sha256].join("/");
      if (memoria.entrega && memoria.entrega !== firma) {
        invalidarFechas();
        elemento("aviso-reto").textContent = trad("The published data has changed. We’ve kept your SQL. Check the dates and durations again.", "La publicación ha cambiado. Conservamos tu SQL. Comprueba de nuevo las fechas y las duraciones.");
      }
      memoria.entrega = firma;
      guardar();
      vuelos = datos.vuelos.filter(v => v.estado_operacion === "completado" &&
        fases.every(({ fase }) => v[`${fase}_us`] !== null && v[`estado_${fase}`] === "ok"));
      elemento("numeros-reto").replaceChildren(...Array.from(new Set(vuelos.map(numero))).sort().map(n => new Option(n,n)));
      sugerir();
      fase.options.length = 1;
      fases.forEach(({ etiqueta }, i) => fase.add(new Option(etiqueta, String(i))));
      fase.value = campos[fase.id] ?? "";
      elemento("buscar-par").hidden = false;
      preparar.hidden = true;
      estado.textContent = trad("BTS · September 2026 · ", "BTS · Septiembre de 2026 · ") + vuelos.length + trad(" comparable flights.", " viajes comparables.");
      if (memoria.numeros) await ofrecer(memoria.numeros, true);
    } catch {
      estado.textContent = trad("Couldn’t load the September export. Check your connection and try again.", "No se pudo abrir la entrega de septiembre. Comprueba la conexión e inténtalo otra vez.");
      preparar.hidden = false;
      preparar.textContent = trad("Retry", "Reintentar");
    } finally {
      preparar.disabled = false;
    }
  }
  filtro.addEventListener("input", sugerir);
  preparar.addEventListener("click", cargar);
  selectores.forEach((s) => s.addEventListener("change", () => void cargarPar()));
  elemento("otro-par").addEventListener("click", () => {
    const inicio = (selectores[0].selectedIndex + 1) % opciones.length;
    selectores[0].selectedIndex = inicio;
    selectores[1].selectedIndex = (inicio + 1) % opciones.length;
    void cargarPar();
  });

  function comprobar() {
    if (!solucion || !memoria.calculado) return;
    const { totales: [a, b], cambios, tramos } = solucion;
    const indice = Number(fase.value);
    const total = b - a;
    const valor = diferencia.valueAsNumber;
    const mayor = Math.max(...cambios.map(Math.abs));
    const cambio = cambios[indice];
    const pista = valor !== total
      ? valor === -total ? trad("The magnitude is correct. Check the sign of B − A.", "La distancia es correcta. Revisa el signo de B − A.") : trad("Add up all three phases for each flight before subtracting.", "Suma los tres tramos de cada viaje antes de restar.")
      : !fase.value || Math.abs(cambio) !== mayor ? trad("The total is correct. Compare the three changes without the sign to pick the largest.", "El total es correcto. Compara los tres cambios sin el signo para elegir el mayor.")
      : delta.valueAsNumber !== cambio ? trad("You found the right phase. Subtract its duration on flight A from its duration on flight B. Keep the sign.", "Has encontrado el tramo. Calcula su duración en B y réstale la de A, conservando el signo.")
      : sentido.value !== String(Math.sign(total)) ? trad("Check the sign. B − A is negative if B took less time and zero if they are equal.", "Revisa el signo. B − A es negativo si B tardó menos y vale cero si empatan.")
      : evidenciaReto.value !== "tiempos" ? trad("Timestamps measure intervals. You need more evidence to identify a cause or tell whether the plane stopped.", "Los relojes miden intervalos. Para atribuir una causa o identificar una parada necesitas otras observaciones.")
      : conclusion.value.trim().length < 20 ? trad("Describe what changed and what the evidence can tell you. Write at least 20 characters.", "Incluye en tu explicación el cambio y el límite de la evidencia. Escribe al menos 20 caracteres.") : "";
    if (pista) {
      repasar();
      invalidar();
      mostrarVeredicto(respuesta, "revisar", trad("Refine the interpretation", "Afina la interpretación"), pista);
      return;
    }
    const firmado = (minutos: number) => (minutos > 0 ? "+" : "") + minutos;
    elemento("barras-reto").replaceChildren(...cambios.map((valor, i) => {
      const linea = nodo("div");
      const eje = nodo("span");
      const barra = nodo("i");
      barra.style.width = 50 * Math.abs(valor) / (mayor || 1) + "%";
      barra.className = valor < 0 ? "menos" : "mas";
      eje.append(barra);
      linea.append(nodo("span", tramos[i]), eje, nodo("strong", firmado(valor)));
      return linea;
    }));
    const desglose = cambios.map((valor, i) => i === 0 ? String(valor) : (valor < 0 ? "− " : "+ ") + Math.abs(valor)).join(" ") + " = " + firmado(total) + " min";
    elemento("suma-reto").textContent = desglose;
    balance.hidden = false;
    const cambioTexto = (cambio > 0 ? "+" : "") + cambio + " min.";
    const resumen = ingles
      ? `Gate to gate · A took ${a} min and B took ${b} min. B − A = ${total} min. Largest absolute change · ${tramos[indice]} · ${cambioTexto}`
      : `B duró ${b} min y A duró ${a} min. B − A = ${total} min. ${tramos[indice]} cambió ${cambioTexto}`;
    const { archivos, snapshots, id_catalogo } = datos.manifiesto;
    const viajes = selectores.map((selector, i) => (i ? "B" : "A") + " · " + nombreVuelo(opciones[selector.selectedIndex]));
    const etiquetas = [...viajes, "B − A"];
    elemento("informe-tiempos").replaceChildren(...[a, b, total].map((valor, i) => {
      const dato = nodo("div");
      const signo = i === 2 && valor > 0 ? "+" : "";
      dato.append(nodo("dt", etiquetas[i]), nodo("dd", signo + valor + " min"));
      return dato;
    }));
    elemento("informe-conclusion").textContent = conclusion.value.trim();
    const sentencia = (texto: string) => texto.trim().replace(/;$/, "") + "\n;";
    const ruta = new URL(datos.baseDatos, location.origin);
    marcar("vuelos", true, [
      trad("BTS data · Snapshot ", "Fuente BTS · Snapshot ") + snapshots.id + trad(" · Catalog ", " · Catálogo ") + id_catalogo + trad(" · UTC timestamps", " · Horas UTC"),
      trad("To repeat the analysis in DuckDB, save both files in the same folder, verify their SHA-256 hashes, and run the three SQL blocks from that folder.", "Para repetir el análisis en DuckDB, guarda estos archivos juntos, comprueba sus SHA-256 y ejecuta los tres bloques de SQL en esa carpeta."),
      ...["vuelos.parquet", "hitos.parquet"].map(n => new URL(n, ruta).href + "\nSHA-256 " + archivos[n]!.sha256),
      trad("-- View of comparable flights\n", "-- Vista de los viajes comparables\n") + vista.trim(),
      trad("-- Available dates\n", "-- Fechas disponibles\n") + sentencia(fechas.value),
      trad("-- Minutes before takeoff, in the air, and after landing\n", "-- Minutos antes de despegar, en el aire y tras aterrizar\n") + sentencia(calculo.value),
      solucion.evidencia, resumen,
      ...tramos.map((nombre, i) => nombre + " · B − A = " + firmado(cambios[i]) + " min"),
      sentido.selectedOptions[0].textContent + trad(". The four timestamps tell us how long each phase took. We need other evidence to identify the cause.", ". Los cuatro relojes permiten saber cuánto duró cada tramo. La causa requiere otras pruebas."),
      trad("Your interpretation\n", "Interpretación del visitante\n") + conclusion.value.trim(),
      trad("Compare flights\n", "Comparar los viajes\n") + ver.href,
    ].join("\n\n"));
    ver.hidden = false;
    mostrarVeredicto(respuesta, "correcto", trad("Verified figures", "Cifras comprobadas"), resumen + (cambio * total < 0
      ? trad(" Here you’re looking for the biggest change in either direction. The comparison chart highlights the phase that contributed most in the direction of the overall difference.", " Aquí medimos el cambio más grande en cualquier sentido. El comparador destaca el que más contribuyó al sentido del total.") : ""));
  }
  elemento("prueba-vuelos").addEventListener("submit", (evento) => {
    evento.preventDefault();
    comprobar();
  });
  if (memoria.entrega) await cargar();
}
