import { trad, regionIdioma } from "../../idioma";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import { consultasTecnicas, type abrirDatos, type ConsultaTecnica, type LecturaParquet } from "../../vuelos/datos";
import { elemento as control, fechaLocal, nodo } from "../../ui/formato";
import { iconoPlan, mostrarPlan } from "../../duckdb/plan";
import perfil from "../../datos/piloto/perfil-lago.json";

type Datos = Awaited<ReturnType<typeof abrirDatos>>;
type Par = readonly [string, string];

const numero = new Intl.NumberFormat(regionIdioma);
const tiempo = new Intl.NumberFormat(regionIdioma, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mes = new Intl.DateTimeFormat(regionIdioma, { month: "long", year: "numeric", timeZone: "UTC" });
const dia = new Intl.DateTimeFormat(regionIdioma, { dateStyle: "long", timeZone: "UTC" });
const columnasMuestra = {
  vuelos: ["dof", "aerolinea", "numero", "estado_operacion", "tierra_salida_us"],
  hitos: ["tipo_hito", "reloj_local", "aeropuerto", "estado_meteo", "id_vuelo"],
  adsb: ["fase", "subfase", "estado", "duracion_us", "id_vuelo"],
};
const explicacionConsulta = {
  vuelos: trad("Compare the total monthly operations with the rows shown. Check the status of each operation before interpreting its ground duration (tierra_salida_us).", "Compara el total de operaciones del mes con las filas que se muestran. Busca el estado de cada operación antes de interpretar su duración en tierra (tierra_salida_us)."),
  hitos: trad("Each ? stands for a flight ID. If both flights have a gate departure, takeoff, landing and gate arrival, how many rows should you see in total?", "Cada signo ? se sustituye por el identificador de un viaje. Si cada avión deja la puerta, despega, aterriza y llega a la puerta, ¿cuántas filas esperas para A y B?"),
  adsb: trad("Which parts of each flight can you estimate from ADS-B data? Compare the phase and subphase fields to see why one flight spans several rows.", "Busca qué partes del recorrido se pueden estimar con la señal ADS-B. Compara fase y subfase para entender por qué un mismo viaje ocupa varias filas."),
} satisfies Record<ConsultaTecnica, string>;

type Parquet = (typeof perfil.archivos)[number];

export function montarLago(mesInicial?: string) {
  const selector = control<HTMLSelectElement>("lago-filtro");
  const [lecturaCompleta, ...mensuales] = perfil.consultas;
  const agosto = mensuales.find(({ nombre }) => nombre === "2026-08");
  const botonAgosto = control<HTMLButtonElement>("lago-agosto");
  if (agosto) {
    control("lago-ejemplo").replaceChildren(
      trad("Compare \"All months\" with August. For August, DuckDB read ", "Compara «Todos los meses» con agosto. En la medición de agosto se leyeron "),
      nodo("strong", numero.format(agosto.archivos.length) + trad(" of the ", " de los ") + numero.format(perfil.archivos.length) + " Parquet"),
      trad(" files in ", " internos de "), nodo("code", "lago.vuelos"), trad(". Select a skipped file and check its dates.", ". Selecciona un archivo omitido y comprueba sus fechas."),
    );
    botonAgosto.hidden = false;
    botonAgosto.addEventListener("click", () => {
      selector.value = selector.value === agosto.nombre ? "todo" : agosto.nombre;
      mostrarLectura();
    });
  }
  const fechaMedicion = dia.format(new Date(perfil.medido_utc));
  control("lago-medicion").textContent = "Snapshot " + perfil.snapshot + trad(" in the local catalog. Measured with DuckDB ", " del catálogo local. Medido con DuckDB ")
    + perfil.motor + trad(" on ", " el ") + fechaMedicion + ".";
  for (const { nombre } of mensuales) {
    const opcion = nodo("option", mes.format(new Date(nombre + "-01T00:00:00Z")));
    opcion.value = nombre;
    selector.append(opcion);
  }
  selector.value = mensuales.find(({ nombre }) => nombre === mesInicial)?.nombre ?? "todo";

  const grupos = new Map<string, HTMLUListElement>();
  const botones = new Map<Parquet, HTMLButtonElement>();
  const ficha = control("lago-archivo");
  control("lago-plan-icono").append(iconoPlan("lectura"));
  let seleccionado: Parquet | undefined;
  let leidos = new Set<string>();

  function mostrarArchivo() {
    if (!seleccionado) {
      ficha.textContent = trad("Select a file to view its name, dates, and size.", "Selecciona un archivo para ver su nombre, fechas y tamaño.");
      return;
    }
    const { nombre, bytes, primero, ultimo, filas: cantidad } = seleccionado;
    const lectura = leidos.has(nombre) ? trad("Read", "Leído") : trad("Skipped", "Omitido");
    ficha.replaceChildren(nodo("code", nombre), nodo("br"),
      document.createTextNode(lectura + " · " + fechaLocal(primero) + trad(" to ", " a ") + fechaLocal(ultimo)
        + " · " + numero.format(cantidad) + trad(" rows · ", " filas · ") + numero.format(bytes) + " bytes"));
  }

  for (const archivo of perfil.archivos) {
    const { primero, ultimo, ruta } = archivo;
    const mesArchivo = primero.slice(0, 7);
    const grupo = mesArchivo === ultimo.slice(0, 7) ? mes.format(new Date(primero + "T00:00:00Z"))
      : fechaLocal(primero) + trad(" to ", " a ") + fechaLocal(ultimo);
    let lista = grupos.get(grupo);
    if (!lista) {
      const seccion = nodo("section", undefined, "lago-grupo");
      lista = nodo("ul");
      seccion.append(nodo("h5", grupo), lista);
      control("lago-mapa").append(seccion);
      grupos.set(grupo, lista);
    }
    const item = nodo("li");
    const boton = nodo("button", ruta);
    boton.type = "button";
    boton.setAttribute("aria-controls", ficha.id);
    boton.setAttribute("aria-pressed", "false");
    boton.addEventListener("click", () => {
      if (seleccionado) botones.get(seleccionado)?.setAttribute("aria-pressed", "false");
      seleccionado = archivo;
      boton.setAttribute("aria-pressed", "true");
      mostrarArchivo();
    });
    botones.set(archivo, boton);
    item.append(boton);
    lista.append(item);
  }

  function mostrarLectura() {
    const consulta = perfil.consultas.find(({ nombre }) => nombre === selector.value) ?? lecturaCompleta;
    botonAgosto.textContent = consulta === agosto ? trad("Remove the August filter", "Quitar el filtro de agosto") : trad("Test the August filter", "Probar el filtro de agosto");
    leidos = new Set(consulta.archivos);
    for (const [archivo, boton] of botones) {
      const leido = leidos.has(archivo.nombre);
      boton.classList.toggle("archivo-leido", leido);
      boton.setAttribute("aria-label", archivo.ruta + ", " + fechaLocal(archivo.primero)
        + trad(", file ", ", archivo ") + (leido ? trad("read", "leído") : "omitido"));
    }
    control("lago-archivos").replaceChildren(
      nodo("strong", numero.format(leidos.size) + " / " + numero.format(perfil.archivos.length)),
      document.createTextNode(trad("files read", "archivos leídos")),
    );
    control("lago-filas").textContent = numero.format(consulta.filas) + trad(" rows examined in ", " filas examinadas en ")
      + tiempo.format(consulta.duracion_ms) + trad(" ms locally.", " ms en local.");
    resaltarSql(control("lago-sql"), consulta.sql);
    control("lago-operador").textContent = consulta.plan.operador;
    control("lago-plan-alcance").replaceChildren(
      nodo("span", numero.format(leidos.size) + (leidos.size === 1 ? trad(" file read", " archivo leído") : trad(" files read", " archivos leídos"))),
      nodo("span", numero.format(consulta.filas) + trad(" rows examined", " filas examinadas")),
    );
    const filtro = consulta.plan.filtro;
    control("lago-plan-filtro").replaceChildren(filtro ? nodo("code", filtro) : trad("No date filter applied.", "Lectura sin filtro por fecha."));
    mostrarArchivo();
  }

  selector.addEventListener("change", mostrarLectura);
  mostrarLectura();
}

function tablaMuestra(consulta: ConsultaTecnica, filas: Record<string, unknown>[]): HTMLTableElement {
  const columnas = columnasMuestra[consulta];
  const tabla = nodo("table");
  const titulos = nodo("tr");
  for (const columna of columnas) {
    const encabezado = nodo("th", columna);
    encabezado.scope = "col";
    titulos.append(encabezado);
  }
  const cabecera = nodo("thead");
  cabecera.append(titulos);
  const cuerpo = nodo("tbody");
  for (const fila of filas) {
    const registro = nodo("tr");
    for (const columna of columnas) {
      const dato = fila[columna];
      const celda = nodo("td", String(dato ?? "NULL"));
      celda.classList.toggle("sql-nulo", dato == null);
      celda.classList.toggle("sql-id", columna === "id_vuelo");
      registro.append(celda);
    }
    cuerpo.append(registro);
  }
  tabla.append(cabecera, cuerpo);
  return tabla;
}

export function montarTecnica(datos: Datos): (par: Par) => void {
  const panel = control("sql-controles");
  panel.hidden = false;
  const selector = control<HTMLSelectElement>("sql-consulta");
  for (const opcion of selector.options) {
    const consulta = consultasTecnicas[opcion.value as ConsultaTecnica];
    opcion.disabled = !datos.manifiesto.archivos[consulta.archivo];
  }
  const ejecutar = control<HTMLButtonElement>("sql-ejecutar");
  const verPlan = control<HTMLButtonElement>("sql-ver-plan");
  const estado = control("sql-estado");
  const archivo = control("sql-archivo");
  const lectura = control("sql-lectura");
  const duracion = control("sql-duracion");
  const total = control("sql-total");
  const resumen = control("sql-resumen");
  const resultados = control("sql-resultado");
  const titulo = control("sql-vista-titulo");
  const mensaje = control("sql-mensaje");
  const muestra = control("sql-muestra");
  const json = control("sql-json");
  const plan = control("sql-plan");
  const vistas = control("sql-vistas");
  const vistaTabla = control("sql-vista-tabla");
  const vistaJson = control("sql-vista-json");
  const parametros = control("sql-parametros");
  const copiar = control("sql-copiar");
  let par: Par;
  let revision = 0;
  let visible = false;
  let porEjecutar = true;
  let formato: "tabla" | "json" = "tabla";
  control("sql-entrega").textContent = "Snapshot " + datos.manifiesto.snapshots.id + trad(" for the selected export. ", " de la entrega seleccionada. ")
    + trad("The worker and DuckDB-Wasm took ", "Worker y Wasm iniciados en ") + tiempo.format(datos.inicioWorkerMs) + trad(" ms to start on this page load.", " ms en esta carga.");

  function indicar(etapa: string, texto: string, detalle = "") {
    estado.dataset.estado = etapa;
    estado.replaceChildren(texto);
    if (detalle) estado.append(nodo("span", " " + detalle, "sr-only"));
  }

  function ocultarResultado() {
    resultados.hidden = false;
    vistas.hidden = true;
    muestra.hidden = true;
    json.hidden = true;
    plan.hidden = true;
    titulo.textContent = trad("Query result", "Resultado de la consulta");
    mensaje.textContent = "";
    duracion.textContent = "—";
    total.textContent = "—";
    resumen.textContent = "";
  }

  function cambiarVista(vista: typeof formato) {
    formato = vista;
    muestra.hidden = vista !== "tabla";
    json.hidden = vista !== "json";
    vistaTabla.setAttribute("aria-pressed", String(vista === "tabla"));
    vistaJson.setAttribute("aria-pressed", String(vista === "json"));
  }

  function mostrarConsulta() {
    const tipo = selector.value as ConsultaTecnica;
    const consulta = consultasTecnicas[tipo];
    revision++;
    porEjecutar = true;
    ejecutar.disabled = false;
    verPlan.disabled = false;
    ocultarResultado();
    indicar("lista", trad("Ready", "Lista"));
    archivo.textContent = consulta.archivo;
    lectura.textContent = "";
    copiar.textContent = trad("Copy SQL", "Copiar SQL");
    control("sql-explicacion").textContent = explicacionConsulta[tipo];
    resaltarSql(control("sql-texto"), consulta.sql.trim());
    parametros.hidden = !consulta.conPar;
    control("sql-vuelo-a").textContent = par[0];
    control("sql-vuelo-b").textContent = par[1];
    if (visible) void consultar(false);
  }

  function parquetListo({ bytes, duracionMs, origen }: LecturaParquet) {
    const tamano = numero.format(Math.round(bytes / 1000)) + " kB";
    const espera = tiempo.format(duracionMs) + " ms";
    const lecturas = {
      memoria: trad("Reused · ", "Reutilizado · ") + tamano,
      en_curso: trad("Verified · ", "Verificado · ") + tamano + " · " + espera + trad(" wait time", " de espera"),
      descarga: trad("Download and verification · ", "Descarga y verificación · ") + tamano + " · " + espera,
    };
    lectura.textContent = lecturas[origen];
    indicar("ejecucion", trad("Running SQL", "Ejecutando SQL"));
  }

  async function consultar(conPlan: boolean) {
    if (!par) return;
    const actual = ++revision;
    const consulta = selector.value as ConsultaTecnica;
    porEjecutar = false;
    ejecutar.disabled = true;
    verPlan.disabled = true;
    ocultarResultado();
    lectura.textContent = trad("Checking availability…", "Comprobando disponibilidad…");
    indicar("ejecucion", trad("Preparing Parquet", "Preparando Parquet"));
    let archivoListo = false;
    try {
      const resultado = await datos.ejecutarConsulta(consulta, par, conPlan, (medicion) => {
        if (actual !== revision) return;
        archivoListo = true;
        parquetListo(medicion);
      });
      if (actual !== revision) return;
      duracion.textContent = tiempo.format(resultado.duracionMs) + " ms";
      if (resultado.tipo === "plan") {
        total.textContent = "Plan";
        resumen.textContent = "EXPLAIN ANALYZE";
        resultados.hidden = true;
        mostrarPlan(resultado.plan);
        plan.hidden = false;
        indicar("completa", trad("Completed", "Completada"), trad("The execution plan is available.", "El plan de ejecución está disponible."));
      } else {
        total.textContent = numero.format(resultado.totalFilas) + (resultado.totalFilas === 1 ? trad(" row", " fila") : trad(" rows", " filas"));
        indicar("completa", trad("Completed", "Completada"), total.textContent);
        if (resultado.totalFilas === 0) {
          mensaje.textContent = trad("The query returned no rows for this selection.", "La consulta no devolvió filas para esta selección.");
          return;
        }
        titulo.textContent = resultado.totalFilas > resultado.muestra.length
          ? trad("First ", "Primeras ") + resultado.muestra.length + trad(" rows", " filas") : trad("Rows returned", "Filas devueltas");
        muestra.replaceChildren(tablaMuestra(consulta, resultado.muestra));
        mensaje.textContent = {
          vuelos: trad("Each row represents a scheduled flight. Divide tierra_salida_us by 60 million to convert microseconds to minutes. NULL means there’s no valid duration.", "Cada fila representa una operación. Divide tierra_salida_us entre 60 millones para obtener minutos. NULL indica que falta una duración válida."),
          hitos: trad("Find the four rows for each id_vuelo. reloj_local gives the airport’s local time. estado_meteo tells you whether a weather report was available.", "Busca las cuatro filas de cada id_vuelo. reloj_local usa la hora del aeropuerto indicado. estado_meteo informa de la disponibilidad del parte para ese momento."),
          adsb: trad("Divide duracion_us by 60 million to get minutes. If an interval isn't classified, the trace isn't sufficient to determine what the aircraft did during that time.", "Divide duracion_us entre 60 millones para obtener minutos. Si un intervalo queda sin clasificar, la traza no basta para decidir qué hizo el avión en ese tiempo."),
        }[consulta];
        control("sql-json-texto").textContent = JSON.stringify(resultado.muestra, (_, valor: unknown) =>
          typeof valor === "bigint" ? valor.toString() : valor, 2);
        vistas.hidden = false;
        cambiarVista(formato);
      }
    } catch (error) {
      if (actual !== revision) return;
      console.error(error);
      if (!archivoListo) lectura.textContent = trad("File not verified", "Archivo sin verificar");
      indicar("error", trad("Execution error", "Error de ejecución"));
      mensaje.textContent = trad("DuckDB-Wasm could not complete the query. Try again.", "DuckDB-Wasm no pudo completar la consulta. Vuelve a intentarlo.");
    } finally {
      if (actual === revision) {
        ejecutar.disabled = false;
        verPlan.disabled = false;
      }
    }
  }

  selector.addEventListener("change", mostrarConsulta);
  const enlaceRecorrido = control("recorrido-sql");
  enlaceRecorrido.hidden = false;
  enlaceRecorrido.addEventListener("click", () => {
    selector.value = "hitos";
    mostrarConsulta();
  });
  ejecutar.addEventListener("click", () => void consultar(false));
  verPlan.addEventListener("click", () => void consultar(true));
  vistaTabla.addEventListener("click", () => cambiarVista("tabla"));
  vistaJson.addEventListener("click", () => cambiarVista("json"));
  copiar.addEventListener("click", async () => {
    const confirmacion = control("sql-copia-estado");
    confirmacion.textContent = "";
    try {
      await navigator.clipboard.writeText(control("sql-texto").textContent ?? "");
      copiar.textContent = trad("Copied", "Copiado");
      confirmacion.textContent = trad("SQL copied to clipboard.", "SQL copiado al portapapeles.");
    } catch {
      const seleccion = window.getSelection();
      seleccion?.selectAllChildren(control("sql-texto"));
      copiar.textContent = trad("SQL selected", "SQL seleccionado");
      confirmacion.textContent = trad("SQL selected. You can copy it with the keyboard.", "SQL seleccionado. Puedes copiarlo con el teclado.");
    }
  });
  const observador = new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    if (visible && porEjecutar && par) void consultar(false);
  });
  observador.observe(panel);
  return (vuelos) => {
    if (par?.[0] === vuelos[0] && par[1] === vuelos[1]) return;
    par = vuelos;
    if (consultasTecnicas[selector.value as ConsultaTecnica].conPar || revision === 0) mostrarConsulta();
  };
}
