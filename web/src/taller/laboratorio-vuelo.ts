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
  elegir.setAttribute("aria-label", "Snapshot del DL752 en DuckLake");
  elegir.add(new Option("Snapshot 1 · Carga inicial", "1"));
  elegir.add(new Option("Snapshot 2 · Despegue adelantado 20 min", "2"));
  elegir.value = "1";
  const lectura = nodo("div", undefined, "lectura-version");
  lectura.setAttribute("role", "status");
  const tabla = nodo("div");
  const texto = nodo("p");
  const codigo = nodo("pre", undefined, "lab-codigo");
  codigo.tabIndex = 0;
  const archivos = nodo("div");
  archivos.append(nodo("h4", "Cómo se guardan las filas y los borrados en Parquet"), texto, tabla);
  const ayuda = nodo("details");
  ayuda.append(nodo("summary", "Ver SQL nativo y lectura histórica"), codigo);
  const actualizar = () => {
    const { filas, version } = captura.capturas[elegir.selectedIndex];
    const hora = filas.find((fila) => fila[2] === "2026-09-25" && !fila[4])![3];
    const [h, m] = String(hora).split(":").map(Number);
    const duracion = h * 60 + m - (puerta % 1440);
    lectura.replaceChildren(
      nodo("strong", "Despegue a las " + hora + " UTC"),
      nodo("span", duracion + " min antes de despegar · " + (pista - puerta - duracion) + " min en el aire"),
      tablaLaboratorio({
        columnas: ["Vuelo", "Fecha en JFK", "Despegue UTC"],
        filas: filas.filter((fila) => !fila[4]).map((fila) => ["DL752", fila[2], fila[3]]),
      }, "Filas visibles en el snapshot " + version),
      nodo("code", "SELECT * FROM lago.vuelos AT (VERSION => " + version + ");"),
      nodo("p", "AT indica a DuckDB qué versión leer. Arriba ves solo el vuelo, la fecha y el despegue de cada fila. Cambiar de versión solo cambia la lectura."),
    );
    tabla.replaceChildren(tablaLaboratorio({
      columnas: ["Parquet", "Posición", "Fecha BTS", "Despegue UTC", "Lectura del snapshot"],
      filas: filas.map(([archivo, pos, fecha, hora, baja]) => [archivo, pos, fecha, hora, baja ? "Excluida por borrado" : "Visible"]),
    }, "Filas físicas del DL752", { borradas: filas.flatMap((f, i) => f[4] ? [i] : []) }));
    texto.textContent = version === 1
      ? "Parquet guarda la tabla por columnas. La primera carga escribe las dos filas en un solo archivo. El catálogo del snapshot 1 sigue apuntando a ese archivo después de la corrección."
      : "Al confirmar la corrección, DuckLake conserva las 02:18 en disco. Un archivo de borrado excluye la posición 1 del primer Parquet y el segundo aporta las 01:58. La consulta devuelve dos vuelos aunque haya tres filas físicas.";
    resaltarSql(codigo, ["-- Con el catálogo lago adjunto y la tabla temporal vuelos cargada",
      captura.carga, ...(version === 2 ? [captura.cambio] : []),
      `SELECT * FROM lago.vuelos AT (VERSION => ${version}) ORDER BY dia;`,
      `FROM ducklake_list_files('lago', 'vuelos', snapshot_version => ${version});`].join("\n"));
  };
  elegir.addEventListener("change", actualizar);
  actualizar();
  seccion.append(nodo("p", `Ejemplo grabado con DuckDB ${captura.duckdb} y DuckLake 1.1 en un catálogo de prueba. Siempre muestra el adelanto de 20 minutos, aunque hayas probado otra hora. Usamos nombres de archivo abreviados.`, "nota"),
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
  elemento("sim-minutos").textContent = salida < 0 ? "Hora inválida" : salida === salidaBts ? salida + " min" : `${salidaBts} → ${salida} min`;
  resumen.style.setProperty("--salida", Math.max(0, salida) / total * 100 + "%");
  resumen.style.setProperty("--hasta", (total - llegada) / total * 100 + "%");
  resumen.setAttribute("aria-label", `Ver perfil del día 25. ${referencia}. ${elemento("sim-minutos").textContent}`);
  for (const [clave, valor] of Object.entries({ salida, aire, llegada })) {
    const celda = elemento("vuelo-" + clave);
    celda.textContent = valor < 0 ? "Inválido" : String(valor);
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
      tabla(["Fecha BTS", "Salida", "Despegue", "Aterrizaje", "Llegada"],
        entrada.map(([fecha, ...tiempos]) => [fecha, ...tiempos.map((t) => t.slice(11, 16))]),
        "Muestra de los dos DL752", "dl752.csv contiene dos filas. Horas en UTC, con fecha completa en el archivo.");
      const detalle = nodo("details");
      detalle.append(nodo("summary", "Ver CSV original de la muestra"), nodo("pre", csv, "lab-codigo"));
      detalle.querySelector("pre")!.tabIndex = 0;
      panel.append(detalle);
    } else if (nombre === "filas" || nombre === "historial") {
      const historial = nombre === "historial";
      const registros = historial ? versiones : filas;
      tabla([historial ? "Versión" : "Fecha BTS", "Despegue UTC", "Antes de despegar", "En el aire", "Tras aterrizar", "Total"],
        registros.map((f, i) => [historial ? String(i + 1) : f.fecha, f.despegue,
          ...[f.salida, f.aire, f.llegada, f.salida + f.aire + f.llegada].map((n) => n + " min")]),
        historial ? "Cambios confirmados" : "Fases de los dos vuelos",
        historial ? "Copias locales del día 25 guardadas por la interfaz después de cada COMMIT. La primera es la referencia BTS."
          : transaccion ? "Lectura provisional dentro de la transacción. El historial conserva la última versión confirmada."
          : etapa === "exportado" ? "DuckDB ha vuelto a leer las dos filas desde el Parquet en el worker."
          : "Última consulta confirmada. Solo cambia el reparto entre la salida y el tiempo en el aire.");
    } else {
      const previa = etapa === "inicio" || etapa === "editar";
      const consulta = previa ? "BEGIN;\n" + preparar() + "\n" + validar : sql;
      const codigo = nombre === "plan" ? nodo("pre", plan, "lab-codigo") : bloqueSql(consulta);
      codigo.tabIndex = 0;
      panel.replaceChildren(nodo("p", nombre === "plan"
        ? "EXPLAIN de la última lectura de fases. Los operadores se leen de abajo arriba."
        : previa ? "SQL de escritura y validación. Si la validación pasa, DuckDB calcula las fases." : "Sentencias de la última operación.", "nota"), codigo);
    }
  }

  function previsualizar() {
    const delta = Number(minutos.value);
    const hora = horas(despegue + delta);
    elemento("vuelo-hora").textContent = hora;
    minutos.setAttribute("aria-valuetext", hora + " UTC");
    ejecutar.disabled = salidaBts + delta === versiones.at(-1)?.salida;
    estado.textContent = ejecutar.disabled ? "La hora coincide con la versión guardada. Elige otra para probar una corrección."
      : delta < -salidaBts ? "El despegue precede a la salida. Ejecuta la validación para probar el rollback."
      : delta === 0 ? "La hora coincide con BTS." : `Has ${delta > 0 ? "retrasado" : "adelantado"} el despegue ${Math.abs(delta)} min. El tiempo en el aire pasa a ${pista - despegue - delta} min.`;
    dibujar(salidaBts + delta, pista - despegue - delta, destino - pista, "Simulación");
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
    const resumen = local ? local.despegue + " UTC · " + local.salida + " min antes de despegar, "
      + local.aire + " en el aire y " + local.llegada + " tras aterrizar." : "";
    try {
      if (local) sessionStorage.setItem(clave, resumen);
      else recuerdo = sessionStorage.getItem(clave) ?? "";
    } catch { /* La práctica también funciona sin almacenamiento local. */ }
    const minutosGuardados = local?.salida ?? recuerdo.match(/(\d+) min antes/)?.[1];
    elemento("tiempos-versiones").textContent = "Antes de despegar · Publicado 105 min · Tu simulación " +
      (minutosGuardados === undefined ? "sin confirmar" : minutosGuardados + " min") + " · Grabación 85 min";
    elemento("copia-local").textContent = local
      ? "Versión local " + versiones.length + " confirmada · " + resumen
        + " La tabla se borra al salir del caso o recargar. La grabación es independiente."
      : recuerdo ? "Resumen de la práctica anterior · " + recuerdo
        + " La sesión de cálculo terminó. Puedes repetirla en el paso 4. La grabación sigue disponible."
        : "Puedes seguir la grabación directamente o volver al paso 4 para probar otra hora. Al salir del caso se cierra la tabla temporal.";
    const textos = {
      inicio: ["Carga los dos vuelos", "El archivo CSV contiene una fila por viaje. DuckDB creará una tabla temporal con las ocho horas en UTC.", "Empezar paso a paso", ""],
      cargado: ["Dos vuelos, cuatro relojes", "El día 25 pasaron 105 minutos entre la salida de puerta y el despegue. Prueba a cambiar el segundo reloj sin mover los demás.", "Modificar despegue", "Exportar Parquet"],
      editar: ["Mueve el despegue", "Ajusta la hora del día 25. La salida de puerta sigue fija a las 00:33 UTC.", "Validar cambio", "Cancelar"],
      borrador: ["Revisa el cambio", "Una transacción mantiene el cambio provisional. COMMIT lo confirma en esta pestaña. ROLLBACK lo descarta y recupera la hora anterior.", "Confirmar cambio", "Descartar"],
      confirmado: ["La duración total se conserva", "Guarda la tabla en Parquet, un formato que organiza los datos por columnas. DuckDB volverá a leerla para comprobar las duraciones.", "Exportar Parquet", "Volver a modificar"],
      exportado: ["El viaje sigue durando 419 minutos", "DuckDB verificó el Parquet. Ahora verás otra copia con un adelanto fijo de 20 minutos. Al salir del caso se cierra la tabla temporal.", "5. Ver grabación de DuckLake", "Modificar despegue"],
    };
    const [titulo, texto, accion, alternativa] = textos[nueva];
    elemento("vuelo-titulo").textContent = rollback ? "Cambio descartado" : titulo;
    elemento("vuelo-texto").textContent = rollback
      ? `DuckDB ha recuperado la versión ${versiones.length}. El despegue vuelve a las ${filas[1].despegue} UTC y la salida dura ${filas[1].salida} minutos.`
      : texto;
    if (!rollback && (nueva === "exportado" || nueva === "confirmado" || nueva === "borrador")) {
      const actual = filas[1];
      const cuenta = nodo("strong", "Original · 105 + 306 + 8 = 419 min. Con esta hora · "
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
      if (!actual) dibujar(salidaBts, pista - despegue, destino - pista, "Vista previa");
      else dibujar(actual.salida, actual.aire, actual.llegada, transaccion ? "Borrador" : `Versión ${versiones.length}`);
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
    elemento("sim-accion").textContent = activo ? "Pausar" : automatico === "pausa" ? "Continuar" : "Ver demostración automática";
    elemento("sim-estado").textContent = activo ? "Ciclo en curso" : automatico === "pausa" ? "Ciclo en pausa"
      : etapa === "inicio" ? "DuckDB-Wasm" : etapa === "exportado" ? "Parquet verificado" : `DL752 · Versión ${versiones.length}`;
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
        mostrar(versiones.length > 1 ? "confirmado" : "cargado", "Edición cancelada.");
        ejecutar.focus();
        return;
      }
    }
    ocupado = true;
    actualizarControles();
    estado.textContent = etapa === "inicio" ? "Abriendo DuckDB-Wasm…" : "Ejecutando SQL…";
    try {
      const { conexion, motor } = await motorVuelo();
      async function consultar(punto: Punto, operacion: string, sentencia: string, resultado: string) {
        flujo.comenzar(punto);
        const inicio = performance.now();
        try {
          const tabla = await conexion.query(sentencia);
          const ms = performance.now() - inicio;
          if (punto === "validar") resultado = tabla.get(0)?.valido ? "Lote válido" : "Hitos fuera de orden";
          flujo.registrar({ punto, operacion, resultado, ms, sql: sentencia });
          return tabla;
        } catch (error) {
          flujo.registrar({ punto, operacion, resultado: "Error de DuckDB", ms: performance.now() - inicio, sql: sentencia });
          throw error;
        }
      }
      async function cerrar(confirmar: boolean) {
        const sentencia = confirmar ? "COMMIT;" : "ROLLBACK;";
        await consultar(confirmar ? "guardar" : "revertir", confirmar ? "COMMIT" : "ROLLBACK", sentencia,
          confirmar ? `Versión ${versiones.length + 1} confirmada` : `Se conserva la versión ${versiones.length}`);
        sql += "\n" + sentencia;
        transaccion = false;
      }
      async function leer(consulta: string) {
        const resultado = await consultar(consulta.includes("read_parquet") ? "parquet" : "motor",
          "Calcular fases", consulta, "Dos vuelos y tres fases por vuelo");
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
        mostrar("inicio", "Se ha restablecido la muestra de BTS.");
      } else if (etapa === "inicio" || etapa === "editar") {
        const inicial = etapa === "inicio";
        const escritura = preparar();
        sql = "BEGIN;\n" + escritura + "\n" + validar;
        await consultar(inicial ? "csv" : "cambio", "BEGIN", "BEGIN;", "Transacción abierta");
        transaccion = true;
        await consultar("motor", inicial ? "Leer CSV" : "UPDATE", escritura, inicial ? "Dos filas en vuelos" : "Despegue del día 25 a las " + horas(despegue + Number(minutos.value)) + " UTC");
        const comprobacion = await consultar("validar", "Validar hitos", validar, "");
        if (!comprobacion.get(0)?.valido) {
          await cerrar(false);
          if (inicial) throw new Error("La muestra no supera la validación.");
          filas = await leer(fases);
          detener("listo");
          mostrar(versiones.length > 1 ? "confirmado" : "cargado", "Despegue anterior a la salida. Se conserva la versión " + versiones.length + ".", true);
        } else {
          const resultado = await leer(fases);
          if (inicial) {
            await cerrar(true);
            versiones.push(resultado[1]);
          }
          filas = resultado;
          mostrar(inicial ? "cargado" : "borrador", inicial ? "Dos fechas únicas y ocho hitos en orden." : "UPDATE pendiente de COMMIT o ROLLBACK.");
        }
      } else if (etapa === "borrador") {
        await cerrar(!otra);
        if (!otra) versiones.push(filas[1]);
        else {
          filas[1] = versiones.at(-1)!;
          filas = await leer(fases);
        }
        mostrar(versiones.length > 1 ? "confirmado" : "cargado", otra ? "Se ha descartado el cambio." : "COMMIT · Versión " + versiones.length + " guardada en esta pestaña.", otra);
      } else {
        // El lector de Wasm puede reutilizar datos si se sobrescribe la misma ruta.
        const archivo = `dl752-${++exportaciones}.parquet`;
        sql = `COPY vuelos TO '${archivo}' (FORMAT PARQUET);`;
        await consultar("parquet", "COPY", sql, archivo);
        try {
          const copia = await leer(fases.replace("FROM vuelos", `FROM read_parquet('${archivo}')`));
          if (JSON.stringify(copia) !== JSON.stringify(filas)) throw new Error("La lectura de Parquet no coincide.");
          const bytes = await motor.copyFileToBuffer(archivo);
          descarga.href = URL.createObjectURL(new Blob([new Uint8Array(bytes)]));
          descarga.download = `dl752-prueba-v${versiones.length}.parquet`;
          descarga.hidden = false;
        } finally {
          await motor.dropFile(archivo);
        }
        mostrar("exportado", "El Parquet coincide con la versión " + versiones.length + ".");
      }
    } catch (error) {
      if (transaccion) {
        const { conexion } = await motorVuelo();
        await conexion.query("ROLLBACK;").catch(() => undefined);
        transaccion = false;
        if (filas.length) filas[1] = versiones.at(-1)!;
      }
      detener("listo");
      mostrar(!filas.length ? "inicio" : versiones.length > 1 ? "confirmado" : "cargado", "La operación ha fallado. Puedes reintentarlo. " + String(error));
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
  mostrar("inicio", "La muestra se procesa en tu navegador.");
}
