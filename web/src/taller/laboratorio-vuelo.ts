import { trad, ingles } from "../idioma";
import { elemento, nodo } from "../ui/formato";
import { bloqueSql, resaltarSql } from "../duckdb/resaltado-sql";
import { motorVuelo } from "./laboratorio-motor";
import { montarFlujoVuelo, type Etapa, type Punto } from "./laboratorio-flujo";
import { tablaLaboratorio } from "./laboratorio-duckdb";
import csv from "../datos/piloto/dl752.csv?raw";
import captura from "../datos/capturas/dl752-ducklake.json";
import ingesta from "../sql/laboratorio/lab-ingesta.sql?raw";
import fases from "../sql/laboratorio/lab-fases.sql?raw";
import validar from "../sql/laboratorio/lab-validar.sql?raw";
import corregir from "../sql/laboratorio/lab-corregir.sql?raw";

const [, ...entrada] = csv.trim().split(/\r?\n/).map((fila) => fila.split(","));
const [, ...relojes] = entrada[1];
const [puerta, despegue, pista, destino] = relojes.map((hora) => Date.parse(hora.replace(" ", "T") + "Z") / 60000);
const salidaBts = despegue - puerta;
const total = destino - puerta;
const horas = (minutos: number) => new Date(minutos * 60000).toISOString().slice(11, 16);

type Fila = { fecha: string; despegue: string; salida: number; aire: number; llegada: number };

function mostrarCaptura(panel: HTMLElement) {
  const seccion = nodo("div", undefined, "vuelo-captura");
  const elegir = nodo("select");
  elegir.setAttribute("aria-label", trad("DL752 snapshot in DuckLake", "Snapshot del DL752 en DuckLake"));
  elegir.add(new Option(trad("Snapshot 1 · Initial load", "Snapshot 1 · Carga inicial"), "1"));
  elegir.add(new Option(trad("Snapshot 2 · Takeoff 20 minutes earlier", "Snapshot 2 · Despegue adelantado 20 min"), "2"));
  elegir.value = "1";
  const lectura = nodo("div", undefined, "lectura-version");
  lectura.setAttribute("role", "status");
  const tabla = nodo("div");
  const texto = nodo("p");
  const codigo = nodo("pre", undefined, "lab-codigo");
  codigo.tabIndex = 0;
  const archivos = nodo("div");
  archivos.append(nodo("h4", trad("How rows and deletions are stored in Parquet", "Cómo se guardan las filas y los borrados en Parquet")), texto, tabla);
  const ayuda = nodo("details");
  ayuda.append(nodo("summary", trad("View native SQL and query an earlier version", "Ver SQL nativo y lectura histórica")), codigo);
  const actualizar = () => {
    const { filas, version } = captura.capturas[elegir.selectedIndex];
    const hora = filas.find((fila) => fila[2] === "2026-09-25" && !fila[4])![3];
    const [h, m] = String(hora).split(":").map(Number);
    const duracion = h * 60 + m - (puerta % 1440);
    lectura.replaceChildren(
      nodo("strong", trad("Takeoff at ", "Despegue a las ") + hora + " UTC"),
      nodo("span", duracion + trad(" min before takeoff · ", " min antes de despegar · ") + (pista - puerta - duracion) + trad(" min in the air", " min en el aire")),
      tablaLaboratorio({
        columnas: [trad("Flight", "Vuelo"), trad("Date at JFK", "Fecha en JFK"), trad("Takeoff UTC", "Despegue UTC")],
        filas: filas.filter((fila) => !fila[4]).map((fila) => ["DL752", fila[2], fila[3]]),
      }, trad("Rows visible in the snapshot ", "Filas visibles en el snapshot ") + version),
      nodo("code", "SELECT * FROM lago.vuelos AT (VERSION => " + version + ");"),
      nodo("p", trad("AT tells DuckDB which version to read. The table above shows just the flight number, date and takeoff time. Switching snapshots only changes which version you see.", "AT indica a DuckDB qué versión leer. Arriba ves solo el vuelo, la fecha y el despegue de cada fila. Cambiar de versión solo cambia la lectura.")),
    );
    tabla.replaceChildren(tablaLaboratorio({
      columnas: ["Parquet", trad("Position", "Posición"), trad("BTS date", "Fecha BTS"), trad("Takeoff UTC", "Despegue UTC"), trad("Visible in snapshot", "Lectura del snapshot")],
      filas: filas.map(([archivo, pos, fecha, hora, baja]) => [archivo, pos, fecha, hora, baja ? trad("Excluded by deletion", "Excluida por borrado") : "Visible"]),
    }, trad("DL752 rows on disk", "Filas físicas del DL752"), { borradas: filas.flatMap((f, i) => f[4] ? [i] : []) }));
    texto.textContent = version === 1
      ? trad("Parquet stores data by column. The first load writes both rows to a single file. Snapshot 1 still points to that file after the correction.", "Parquet guarda la tabla por columnas. La primera carga escribe las dos filas en un solo archivo. El catálogo del snapshot 1 sigue apuntando a ese archivo después de la corrección.")
      : trad("After the correction is committed, the original 02:18 row stays on disk. A delete file marks position 1 in the first Parquet file as deleted. A second data file supplies the new 01:58 row. The query returns two flights even though there are three rows on disk.", "Al confirmar la corrección, DuckLake conserva las 02:18 en disco. Un archivo de borrado excluye la posición 1 del primer Parquet y el segundo aporta las 01:58. La consulta devuelve dos vuelos aunque haya tres filas físicas.");
    resaltarSql(codigo, [trad("-- With the lago catalog attached and the temporary table vuelos loaded", "-- Con el catálogo lago adjunto y la tabla temporal vuelos cargada"),
      captura.carga, ...(version === 2 ? [captura.cambio] : []),
      `SELECT * FROM lago.vuelos AT (VERSION => ${version}) ORDER BY dia;`,
      `FROM ducklake_list_files('lago', 'vuelos', snapshot_version => ${version});`].join("\n"));
  };
  elegir.addEventListener("change", actualizar);
  actualizar();
  seccion.append(nodo("p", (ingles ? `Recorded with DuckDB ${captura.duckdb} and DuckLake 1.1 in a test catalog. This example always moves takeoff 20 minutes earlier, even if you chose a different time. File names are abbreviated.` : `Ejemplo grabado con DuckDB ${captura.duckdb} y DuckLake 1.1 en un catálogo de prueba. Siempre muestra el adelanto de 20 minutos, aunque hayas probado otra hora. Usamos nombres de archivo abreviados.`), "nota"),
    elegir, lectura, archivos, ayuda);
  panel.replaceChildren(seccion);
}

function dibujar(salida: number, aire: number, llegada: number, referencia: string) {
  const x = (minutos: number) => 10 + 700 * minutos / total;
  const fin = x(total - llegada);
  const curva = (inicio: number) => {
    const tramo = fin - inicio;
    return `M${inicio} 164 C${inicio + tramo * .15} 164 ${inicio + tramo * .14} 42 ${inicio + tramo * .38} 42 H${fin - tramo * .36} C${fin - tramo * .15} 42 ${fin - tramo * .12} 164 ${fin} 164`;
  };
  const inicio = x(Math.max(0, salida));
  const trazo = (nombre: string, d: string) => elemento("perfil-" + nombre).setAttribute("d", d);
  trazo("area", curva(inicio) + "Z");
  trazo("aire", curva(inicio));
  trazo("base", salida === salidaBts ? "" : curva(x(salidaBts)));
  trazo("tierra", `M10 164H${inicio} M${fin} 164H710`);
  elemento("perfil-avion").setAttribute("transform", `translate(${(inicio + fin) / 2} 42)`);
  elemento("perfil-despegue").setAttribute("cx", String(inicio));
  elemento("perfil-llegada").setAttribute("cx", String(fin));
  elemento("vuelo-version").textContent = referencia;
  const resumen = elemento("sim-tiempo");
  elemento("sim-minutos").textContent = salida < 0 ? trad("Invalid time", "Hora inválida") : salida === salidaBts ? salida + " min" : `${salidaBts} → ${salida} min`;
  resumen.style.setProperty("--salida", Math.max(0, salida) / total * 100 + "%");
  resumen.style.setProperty("--hasta", (total - llegada) / total * 100 + "%");
  resumen.setAttribute("aria-label", (ingles ? `View the September 25 profile. ${referencia}. ${elemento("sim-minutos").textContent}` : `Ver perfil del día 25. ${referencia}. ${elemento("sim-minutos").textContent}`));
  for (const [clave, valor] of Object.entries({ salida, aire, llegada })) {
    const celda = elemento("vuelo-" + clave);
    celda.textContent = valor < 0 ? trad("Invalid", "Inválido") : String(valor);
    if (valor >= 0) celda.append(nodo("small", " min"));
  }
}

export function montarVuelo() {
  mostrarCaptura(elemento("historia-dl752"));
  const ejecutar = elemento<HTMLButtonElement>("vuelo-ejecutar");
  const secundario = elemento<HTMLButtonElement>("vuelo-secundario");
  const reiniciar = elemento<HTMLButtonElement>("vuelo-reinicio");
  const minutos = elemento<HTMLInputElement>("vuelo-minutos");
  const estado = elemento("vuelo-estado");
  const descarga = elemento<HTMLAnchorElement>("vuelo-descarga");
  const panel = elemento("vuelo-panel");
  const botones = document.querySelectorAll<HTMLButtonElement>("[data-vista]");
  const selectorVista = elemento<HTMLSelectElement>("vuelo-vista");
  selectorVista.addEventListener("change", () => inspeccionar(selectorVista.value));
  const flujo = montarFlujoVuelo(inspeccionar, entrada.length);
  const ciclo = elemento<HTMLButtonElement>("sim-ejecutar");
  const controles = document.querySelectorAll<HTMLButtonElement | HTMLInputElement>(".vuelo-mandos button, .vuelo-mandos input, #vuelo-reinicio");
  let automatico: "listo" | "activo" | "pausa" = "listo";
  let temporizador: number | undefined;
  let etapa: Etapa = "inicio";
  let filas: Fila[] = [];
  let versiones: Fila[] = [];
  let exportaciones = 0;
  let sql = "";
  let plan = "";
  let transaccion = false;
  let ocupado = false;
  let vista = "entrada";

  function preparar() {
    return etapa === "inicio" ? ingesta
      : corregir.replace("$minutos", String(salidaBts + Number(minutos.value)));
  }

  function inspeccionar(nombre: string) {
    vista = nombre;
    selectorVista.replaceChildren();
    for (const boton of botones) {
      const tipo = boton.dataset.vista!;
      boton.setAttribute("aria-pressed", String(nombre === tipo));
      boton.disabled = tipo === "plan" ? !plan : ["filas", "historial"].includes(tipo) && !filas.length;
      if (!boton.disabled) selectorVista.add(new Option(boton.textContent!, tipo, false, tipo === nombre));
    }
    const tabla = (columnas: string[], filas: string[][], titulo: string, texto: string) => {
      panel.replaceChildren(tablaLaboratorio({ columnas, filas }, titulo), nodo("p", texto, "nota"));
    };
    if (nombre === "registro") {
      flujo.mostrarRegistro(panel);
    } else if (nombre === "lago") {
      mostrarCaptura(panel);
    } else if (nombre === "entrada") {
      tabla([trad("BTS date", "Fecha BTS"), trad("Departure", "Salida"), trad("Takeoff", "Despegue"), trad("Landing", "Aterrizaje"), trad("Arrival", "Llegada")],
        entrada.map(([fecha, ...tiempos]) => [fecha, ...tiempos.map((t) => t.slice(11, 16))]),
        trad("The two DL752 flights", "Muestra de los dos DL752"), trad("dl752.csv has one row per flight. Each timestamp includes the full UTC date and time.", "dl752.csv contiene dos filas. Horas en UTC, con fecha completa en el archivo."));
      const detalle = nodo("details");
      detalle.append(nodo("summary", trad("View original CSV sample", "Ver CSV original de la muestra")), nodo("pre", csv, "lab-codigo"));
      detalle.querySelector("pre")!.tabIndex = 0;
      panel.append(detalle);
    } else if (nombre === "filas" || nombre === "historial") {
      const historial = nombre === "historial";
      const registros = historial ? versiones : filas;
      tabla([historial ? trad("Version", "Versión") : trad("BTS date", "Fecha BTS"), trad("Takeoff UTC", "Despegue UTC"), trad("Before takeoff", "Antes de despegar"), trad("In the air", "En el aire"), trad("After landing", "Tras aterrizar"), "Total"],
        registros.map((f, i) => [historial ? String(i + 1) : f.fecha, f.despegue,
          ...[f.salida, f.aire, f.llegada, f.salida + f.aire + f.llegada].map((n) => n + " min")]),
        historial ? trad("Committed changes", "Cambios confirmados") : trad("Phases of the two flights", "Fases de los dos vuelos"),
        historial ? trad("The page saves a local copy of the September 25 flight after each COMMIT. The first entry shows the original BTS data.", "Copias locales del día 25 guardadas por la interfaz después de cada COMMIT. La primera es la referencia BTS.")
          : transaccion ? trad("Preview of the open transaction. The history still shows the last committed version.", "Lectura provisional dentro de la transacción. El historial conserva la última versión confirmada.")
          : etapa === "exportado" ? trad("DuckDB read both rows back from the Parquet file in the worker.", "DuckDB ha vuelto a leer las dos filas desde el Parquet en el worker.")
          : trad("Last committed result. Only the split between ground time at JFK and time in the air changes.", "Última consulta confirmada. Solo cambia el reparto entre la salida y el tiempo en el aire."));
    } else {
      const previa = etapa === "inicio" || etapa === "editar";
      const consulta = previa ? "BEGIN;\n" + preparar() + "\n" + validar : sql;
      const codigo = nombre === "plan" ? nodo("pre", plan, "lab-codigo") : bloqueSql(consulta);
      codigo.tabIndex = 0;
      panel.replaceChildren(nodo("p", nombre === "plan"
        ? trad("EXPLAIN output for the latest phase query. Read the operators from the bottom up.", "EXPLAIN de la última lectura de fases. Los operadores se leen de abajo arriba.")
        : previa ? trad("SQL for writing and validation. If validation passes, DuckDB calculates the phases.", "SQL de escritura y validación. Si la validación pasa, DuckDB calcula las fases.") : trad("Statements from the last operation.", "Sentencias de la última operación."), "nota"), codigo);
    }
  }

  function previsualizar() {
    const delta = Number(minutos.value);
    const hora = horas(despegue + delta);
    elemento("vuelo-hora").textContent = hora;
    minutos.setAttribute("aria-valuetext", hora + " UTC");
    ejecutar.disabled = salidaBts + delta === versiones.at(-1)?.salida;
    estado.textContent = ejecutar.disabled ? trad("The time matches the saved version. Choose another to test a correction.", "La hora coincide con la versión guardada. Elige otra para probar una corrección.")
      : delta < -salidaBts ? trad("Takeoff precedes departure. Run validation to test the rollback.", "El despegue precede a la salida. Ejecuta la validación para probar el rollback.")
      : delta === 0 ? trad("The time matches BTS.", "La hora coincide con BTS.") : (ingles ? `You have ${delta > 0 ? "delayed" : "moved up"} takeoff by ${Math.abs(delta)} min. Time in the air is now ${pista - despegue - delta} min.` : `Has ${delta > 0 ? "retrasado" : "adelantado"} el despegue ${Math.abs(delta)} min. El tiempo en el aire pasa a ${pista - despegue - delta} min.`);
    dibujar(salidaBts + delta, pista - despegue - delta, destino - pista, trad("Simulation", "Simulación"));
    flujo.actualizar(etapa, versiones.length, hora, salidaBts + delta);
    if (vista === "sql") inspeccionar(vista);
  }

  function mostrar(nueva: Etapa, mensaje: string, rollback = false) {
    if (nueva !== "exportado" && !descarga.hidden) {
      URL.revokeObjectURL(descarga.href);
      descarga.removeAttribute("href");
      descarga.hidden = true;
    }
    etapa = nueva;
    const local = versiones.at(-1);
    let recuerdo = "";
    const clave = "dl752-resumen-simulacion";
    const resumen = local ? local.despegue + " UTC · " + local.salida + trad(" minutes before takeoff, ", " min antes de despegar, ")
      + local.aire + trad(" in the air and ", " en el aire y ") + local.llegada + trad(" after landing.", " tras aterrizar.") : "";
    try {
      if (local) sessionStorage.setItem(clave, resumen);
      else recuerdo = sessionStorage.getItem(clave) ?? "";
    } catch { /* La práctica también funciona sin almacenamiento local. */ }
    const minutosGuardados = local?.salida ?? recuerdo.match(/(\d+) min antes/)?.[1];
    elemento("tiempos-versiones").textContent = trad("Before takeoff · Published 105 min · Your simulation ", "Antes de despegar · Publicado 105 min · Tu simulación ") +
      (minutosGuardados === undefined ? trad("uncommitted", "sin confirmar") : minutosGuardados + " min") + trad(" · Recording 85 min", " · Grabación 85 min");
    elemento("copia-local").textContent = local
      ? trad("Local version ", "Versión local ") + versiones.length + trad(" committed · ", " confirmada · ") + resumen
        + trad(" Leaving or reloading this page clears the table. The recording is separate.", " La tabla se borra al salir del caso o recargar. La grabación es independiente.")
      : recuerdo ? trad("Summary of previous practice · ", "Resumen de la práctica anterior · ") + recuerdo
        + trad(" The session has ended. Repeat the simulation in step 4 or watch the recording.", " La sesión de cálculo terminó. Puedes repetirla en el paso 4. La grabación sigue disponible.")
        : trad("Watch the recording or return to step 4 to try another time. Leaving the case study clears the temporary table.", "Puedes seguir la grabación directamente o volver al paso 4 para probar otra hora. Al salir del caso se cierra la tabla temporal.");
    const textos = {
      inicio: [trad("Load the two flights", "Carga los dos vuelos"), trad("The CSV file contains one row per flight. DuckDB will create a temporary table with the eight UTC timestamps.", "El archivo CSV contiene una fila por viaje. DuckDB creará una tabla temporal con las ocho horas en UTC."), trad("Start step by step", "Empezar paso a paso"), ""],
      cargado: [trad("Two flights, four timestamps each", "Dos vuelos, cuatro relojes"), trad("On September 25, 105 minutes passed between gate departure and takeoff. Try changing the takeoff time while keeping the other three timestamps fixed.", "El día 25 pasaron 105 minutos entre la salida de puerta y el despegue. Prueba a cambiar el segundo reloj sin mover los demás."), trad("Modify takeoff", "Modificar despegue"), trad("Export Parquet", "Exportar Parquet")],
      editar: [trad("Move takeoff", "Mueve el despegue"), trad("Adjust the September 25 takeoff time. Gate departure stays at 00:33 UTC.", "Ajusta la hora del día 25. La salida de puerta sigue fija a las 00:33 UTC."), trad("Validate change", "Validar cambio"), trad("Cancel", "Cancelar")],
      borrador: [trad("Review the change", "Revisa el cambio"), trad("The change is pending until you end the transaction. COMMIT saves it in this tab. ROLLBACK discards it and restores the previous time.", "Una transacción mantiene el cambio provisional. COMMIT lo confirma en esta pestaña. ROLLBACK lo descarta y recupera la hora anterior."), trad("Commit change", "Confirmar cambio"), trad("Discard", "Descartar")],
      confirmado: [trad("The total duration is preserved", "La duración total se conserva"), trad("Save the table in Parquet, a format that organizes data by columns. DuckDB will re-read it to verify durations.", "Guarda la tabla en Parquet, un formato que organiza los datos por columnas. DuckDB volverá a leerla para comprobar las duraciones."), trad("Export Parquet", "Exportar Parquet"), trad("Go back and modify", "Volver a modificar")],
      exportado: [trad("The journey still lasts 419 minutes", "El viaje sigue durando 419 minutos"), trad("DuckDB verified the Parquet file. The next step uses a separate recording in which takeoff moves 20 minutes earlier. Leaving the case study clears the temporary table.", "DuckDB verificó el Parquet. Ahora verás otra copia con un adelanto fijo de 20 minutos. Al salir del caso se cierra la tabla temporal."), trad("5. View DuckLake recording", "5. Ver grabación de DuckLake"), trad("Modify takeoff", "Modificar despegue")],
    };
    const [titulo, texto, accion, alternativa] = textos[nueva];
    elemento("vuelo-titulo").textContent = rollback ? trad("Change discarded", "Cambio descartado") : titulo;
    elemento("vuelo-texto").textContent = rollback
      ? (ingles ? `DuckDB restored version ${versiones.length}. Takeoff is back at ${filas[1].despegue} UTC and the time on the ground at JFK is ${filas[1].salida} minutes.` : `DuckDB ha recuperado la versión ${versiones.length}. El despegue vuelve a las ${filas[1].despegue} UTC y la salida dura ${filas[1].salida} minutos.`)
      : texto;
    if (!rollback && (nueva === "exportado" || nueva === "confirmado" || nueva === "borrador")) {
      const actual = filas[1];
      const cuenta = nodo("strong", trad("Original · 105 + 306 + 8 = 419 min. With this time · ", "Original · 105 + 306 + 8 = 419 min. Con esta hora · ")
        + actual.salida + " + " + actual.aire + " + " + actual.llegada + " = 419 min.");
      elemento("vuelo-texto").prepend(cuenta, " ");
    }
    ejecutar.textContent = accion;
    secundario.textContent = alternativa;
    elemento("vuelo-editar").hidden = nueva !== "editar";
    estado.textContent = mensaje;
    if (nueva === "editar") {
      const ajuste = automatico === "activo" ? -20 : -15;
      minutos.value = versiones.at(-1)?.salida === salidaBts + ajuste ? "-10" : String(ajuste);
      previsualizar();
    } else {
      const actual = filas[1];
      const delta = Number(minutos.value);
      flujo.actualizar(nueva, versiones.length, rollback ? horas(despegue + delta) : actual?.despegue ?? horas(despegue),
        rollback ? salidaBts + delta : actual?.salida ?? salidaBts, rollback);
      if (!actual) dibujar(salidaBts, pista - despegue, destino - pista, trad("Preview", "Vista previa"));
      else dibujar(actual.salida, actual.aire, actual.llegada, transaccion ? trad("Draft", "Borrador") : (ingles ? `Version ${versiones.length}` : `Versión ${versiones.length}`));
    }
    inspeccionar(automatico === "activo" || rollback ? "registro" : nueva === "inicio" ? "entrada" : nueva === "editar" ? "sql" : nueva === "confirmado" ? "historial" : "filas");
    actualizarControles();
  }

  function actualizarControles() {
    const activo = automatico === "activo";
    controles.forEach((boton) => { boton.disabled = ocupado || activo; });
    if (etapa === "editar" && salidaBts + Number(minutos.value) === versiones.at(-1)?.salida) ejecutar.disabled = true;
    ejecutar.className = automatico === "listo" ? "primary" : "secondary";
    ejecutar.hidden = activo;
    secundario.hidden = activo || !secundario.textContent;
    reiniciar.hidden = activo || etapa === "inicio";
    ciclo.hidden = automatico === "listo" && etapa !== "inicio";
    ciclo.disabled = ocupado && !activo;
    ciclo.toggleAttribute("data-pausa", activo);
    elemento("sim-accion").textContent = activo ? trad("Pause", "Pausar") : automatico === "pausa" ? trad("Continue", "Continuar") : trad("View demo", "Ver demostración automática");
    elemento("sim-estado").textContent = activo ? trad("Demo running", "Ciclo en curso") : automatico === "pausa" ? trad("Demo paused", "Ciclo en pausa")
      : etapa === "inicio" ? "DuckDB-Wasm" : etapa === "exportado" ? trad("Parquet verified", "Parquet verificado") : (ingles ? `DL752 · Version ${versiones.length}` : `DL752 · Versión ${versiones.length}`);
  }

  function detener(modo: "pausa" | "listo") {
    clearTimeout(temporizador);
    automatico = modo;
    actualizarControles();
  }

  async function avanzar() {
    if (automatico !== "activo" || ocupado) return;
    await operar("principal");
    if (etapa === "exportado") detener("listo");
    else if (automatico === "activo") temporizador = window.setTimeout(avanzar, 1900);
  }

  ciclo.addEventListener("click", () => {
    if (automatico === "activo") detener("pausa");
    else {
      automatico = "activo";
      actualizarControles();
      avanzar();
    }
  });
  // El paso 4 sigue montado cuando el lector baja al historial de DuckLake.
  new IntersectionObserver(([seccion]) => {
    if (!seccion.isIntersecting && automatico === "activo") detener("pausa");
  }).observe(elemento("experimento"));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && automatico === "activo") detener("pausa");
  });
  window.addEventListener("hashchange", () => {
    if (automatico === "activo") detener("pausa");
  });

  async function operar(accion: "principal" | "otra" | "reinicio") {
    if (ocupado) return;
    if (automatico === "pausa") detener("listo");
    const otra = accion === "otra";
    if (accion !== "reinicio") {
      if (etapa === "exportado" && !otra) {
        location.hash = "versiones";
        return;
      }
      if ((etapa === "cargado" && !otra) || (etapa === "confirmado" && otra) || etapa === "exportado") {
        mostrar("editar", "");
        if (automatico !== "activo") minutos.focus();
        return;
      }
      if (etapa === "editar" && otra) {
        mostrar(versiones.length > 1 ? "confirmado" : "cargado", trad("Edit canceled.", "Edición cancelada."));
        ejecutar.focus();
        return;
      }
    }
    ocupado = true;
    actualizarControles();
    estado.textContent = etapa === "inicio" ? trad("Opening DuckDB-Wasm…", "Abriendo DuckDB-Wasm…") : trad("Running SQL…", "Ejecutando SQL…");
    try {
      const { conexion, motor } = await motorVuelo();
      async function consultar(punto: Punto, operacion: string, sentencia: string, resultado: string) {
        flujo.comenzar(punto);
        const inicio = performance.now();
        try {
          const tabla = await conexion.query(sentencia);
          const ms = performance.now() - inicio;
          if (punto === "validar") resultado = tabla.get(0)?.valido ? trad("Valid batch", "Lote válido") : trad("Milestones out of order", "Hitos fuera de orden");
          flujo.registrar({ punto, operacion, resultado, ms, sql: sentencia });
          return tabla;
        } catch (error) {
          flujo.registrar({ punto, operacion, resultado: trad("DuckDB error", "Error de DuckDB"), ms: performance.now() - inicio, sql: sentencia });
          throw error;
        }
      }
      async function cerrar(confirmar: boolean) {
        const sentencia = confirmar ? "COMMIT;" : "ROLLBACK;";
        await consultar(confirmar ? "guardar" : "revertir", confirmar ? "COMMIT" : "ROLLBACK", sentencia,
          confirmar ? (ingles ? `Version ${versiones.length + 1} committed` : `Versión ${versiones.length + 1} confirmada`) : (ingles ? `Version ${versiones.length} still active` : `Se conserva la versión ${versiones.length}`));
        sql += "\n" + sentencia;
        transaccion = false;
      }
      async function leer(consulta: string) {
        const resultado = await consultar(consulta.includes("read_parquet") ? "parquet" : "motor",
          trad("Calculate phases", "Calcular fases"), consulta, trad("Two flights and three phases per flight", "Dos vuelos y tres fases por vuelo"));
        const registros = resultado.toArray().map((f) => ({
          fecha: String(f.fecha), despegue: String(f.despegue),
          salida: Number(f.salida), aire: Number(f.aire), llegada: Number(f.llegada),
        }));
        plan = String((await conexion.query("EXPLAIN " + consulta)).get(0)?.explain_value);
        sql += "\n" + consulta;
        return registros;
      }
      if (accion === "reinicio") {
        if (transaccion) await cerrar(false);
        await conexion.query("DROP TABLE IF EXISTS vuelos;");
        flujo.limpiarRegistro();
        versiones = [];
        try { sessionStorage.removeItem("dl752-resumen-simulacion"); } catch { /* Sin almacenamiento. */ }
        filas = [];
        plan = "";
        sql = "";
        mostrar("inicio", trad("BTS sample has been restored.", "Se ha restablecido la muestra de BTS."));
      } else if (etapa === "inicio" || etapa === "editar") {
        const inicial = etapa === "inicio";
        const escritura = preparar();
        sql = "BEGIN;\n" + escritura + "\n" + validar;
        await consultar(inicial ? "csv" : "cambio", "BEGIN", "BEGIN;", trad("Transaction open", "Transacción abierta"));
        transaccion = true;
        await consultar("motor", inicial ? trad("Read CSV", "Leer CSV") : "UPDATE", escritura, inicial ? trad("Two rows in vuelos", "Dos filas en vuelos") : trad("Takeoff on Sep 25 at ", "Despegue del día 25 a las ") + horas(despegue + Number(minutos.value)) + " UTC");
        const comprobacion = await consultar("validar", trad("Validate milestones", "Validar hitos"), validar, "");
        if (!comprobacion.get(0)?.valido) {
          await cerrar(false);
          if (inicial) throw new Error(trad("Sample fails validation.", "La muestra no supera la validación."));
          filas = await leer(fases);
          detener("listo");
          mostrar(versiones.length > 1 ? "confirmado" : "cargado", trad("Takeoff is before gate departure. Keeping version ", "Despegue anterior a la salida. Se conserva la versión ") + versiones.length + ".", true);
        } else {
          const resultado = await leer(fases);
          if (inicial) {
            await cerrar(true);
            versiones.push(resultado[1]);
          }
          filas = resultado;
          mostrar(inicial ? "cargado" : "borrador", inicial ? trad("Two unique dates and eight milestones in order.", "Dos fechas únicas y ocho hitos en orden.") : trad("UPDATE awaiting COMMIT or ROLLBACK.", "UPDATE pendiente de COMMIT o ROLLBACK."));
        }
      } else if (etapa === "borrador") {
        await cerrar(!otra);
        if (!otra) versiones.push(filas[1]);
        else {
          filas[1] = versiones.at(-1)!;
          filas = await leer(fases);
        }
        mostrar(versiones.length > 1 ? "confirmado" : "cargado", otra ? trad("Change has been discarded.", "Se ha descartado el cambio.") : trad("COMMIT · Version ", "COMMIT · Versión ") + versiones.length + trad(" saved in this tab.", " guardada en esta pestaña."), otra);
      } else {
        // El lector de Wasm puede reutilizar datos si se sobrescribe la misma ruta.
        const archivo = `dl752-${++exportaciones}.parquet`;
        sql = `COPY vuelos TO '${archivo}' (FORMAT PARQUET);`;
        await consultar("parquet", "COPY", sql, archivo);
        try {
          const copia = await leer(fases.replace("FROM vuelos", `FROM read_parquet('${archivo}')`));
          if (JSON.stringify(copia) !== JSON.stringify(filas)) throw new Error(trad("The Parquet data doesn’t match the table.", "La lectura de Parquet no coincide."));
          const bytes = await motor.copyFileToBuffer(archivo);
          descarga.href = URL.createObjectURL(new Blob([new Uint8Array(bytes)]));
          descarga.download = `dl752-prueba-v${versiones.length}.parquet`;
          descarga.hidden = false;
        } finally {
          await motor.dropFile(archivo);
        }
        mostrar("exportado", trad("Parquet data matches version ", "El Parquet coincide con la versión ") + versiones.length + ".");
      }
    } catch (error) {
      if (transaccion) {
        const { conexion } = await motorVuelo();
        await conexion.query("ROLLBACK;").catch(() => undefined);
        transaccion = false;
        if (filas.length) filas[1] = versiones.at(-1)!;
      }
      detener("listo");
      mostrar(!filas.length ? "inicio" : versiones.length > 1 ? "confirmado" : "cargado", trad("Operation failed. You can retry. ", "La operación ha fallado. Puedes reintentarlo. ") + String(error));
      inspeccionar("registro");
    } finally {
      ocupado = false;
      actualizarControles();
      if (automatico === "listo" && document.activeElement === document.body) {
        const { top, bottom } = ejecutar.getBoundingClientRect();
        if (top < innerHeight && bottom > 0) ejecutar.focus({ preventScroll: true });
      }
    }
  }

  function ajustarHora() {
    if (automatico === "pausa") detener("listo");
    previsualizar();
  }
  minutos.addEventListener("input", ajustarHora);
  elemento("vuelo-invalido").addEventListener("click", () => { minutos.value = minutos.min; ajustarHora(); });
  elemento("vuelo-original").addEventListener("click", () => { minutos.value = "0"; ajustarHora(); });
  ejecutar.addEventListener("click", () => operar("principal"));
  secundario.addEventListener("click", () => operar("otra"));
  reiniciar.addEventListener("click", () => operar("reinicio"));
  botones.forEach((boton) => boton.addEventListener("click", () => inspeccionar(boton.dataset.vista!)));
  mostrar("inicio", trad("Your browser processes the sample.", "La muestra se procesa en tu navegador."));
}
