import { trad, ingles, regionIdioma } from "../idioma";
import { elemento, nodo } from "../ui/formato";
import { bloqueSql } from "../duckdb/resaltado-sql";
import validar from "../sql/laboratorio/lab-validar.sql?raw";
import corregir from "../sql/laboratorio/lab-corregir.sql?raw";
import "./laboratorio-flujo.css";

export type Etapa = "inicio" | "cargado" | "editar" | "borrador" | "confirmado" | "exportado";
export type Punto = "csv" | "cambio" | "motor" | "validar" | "guardar" | "revertir" | "parquet";
type Evento = { punto: Punto; operacion: string; resultado: string; ms: number; sql: string };

const enlaces: [Punto, Punto][] = [
  ["csv", "motor"], ["cambio", "motor"], ["motor", "validar"],
  ["validar", "guardar"], ["validar", "revertir"], ["guardar", "parquet"],
];

// El trazado se adapta al tamaño real de los controles y a la orientación de cada enlace.
function conectar(plano: HTMLElement, puntos: Record<Punto, HTMLButtonElement>) {
  const lienzo = plano.querySelector("svg")!;
  const cables = enlaces.map(([desde, hasta]) => {
    const linea = document.createElementNS("http://www.w3.org/2000/svg", "path");
    lienzo.append(linea);
    return { desde, hasta, linea };
  });
  const ajustar = () => {
    if (!plano.offsetWidth) return;
    for (const { desde, hasta, linea } of cables) {
      const a = puntos[desde];
      const b = puntos[hasta];
      const vertical = getComputedStyle(plano).getPropertyValue("--vertical").trim() === "1" && desde !== "motor";
      const x = a.offsetLeft + a.offsetWidth * (vertical ? .5 : 1);
      const y = a.offsetTop + a.offsetHeight * (vertical ? 1 : .5);
      const u = b.offsetLeft + b.offsetWidth * (vertical ? .5 : 0);
      const v = b.offsetTop + b.offsetHeight * (vertical ? 0 : .5);
      const dx = vertical ? 0 : (u - x) * .55;
      const dy = vertical ? (v - y) * .65 : 0;
      linea.setAttribute("d", `M${x},${y} C${x+dx},${y+dy} ${u-dx},${v-dy} ${u},${v}`);
    }
  };
  const observador = new ResizeObserver(ajustar);
  observador.observe(plano);
  for (const punto of Object.values(puntos)) observador.observe(punto);
  return (ruta: Punto[]) => {
    for (const { desde, hasta, linea } of cables) {
      const i = ruta.indexOf(desde);
      const activo = i >= 0 && ruta[i + 1] === hasta;
      linea.classList.toggle("recorrido", activo);
      linea.classList.toggle("vuelta", activo && hasta === "revertir");
    }
  };
}

export function montarFlujoVuelo(inspeccionar: (vista: string) => void, cantidad: number) {
  const grafo = elemento("sim-grafo");
  const plano = grafo.querySelector<HTMLElement>(".sim-plano")!;
  const puntos = Object.fromEntries([...plano.querySelectorAll<HTMLButtonElement>("[data-punto]")]
    .map((boton) => [boton.dataset.punto, boton])) as Record<Punto, HTMLButtonElement>;
  const recorrer = conectar(plano, puntos);
  const ver = elemento<HTMLButtonElement>("sim-inspeccionar");
  const registro: Evento[] = [];
  let etapa: Etapa = "inicio";
  let versiones = 0;
  let elegido: Punto = "csv";
  let vista = "entrada";
  let ajuste = "02:18";
  let salida = 105;
  let revertido = false;
  let archivo = "";
  let activo: Punto | undefined;

  function cambiarVista(flujo: boolean) {
    grafo.hidden = !flujo;
    elemento("perfil").hidden = flujo;
    grafo.parentElement!.dataset.modo = flujo ? "flujo" : "perfil";
    elemento("sim-flujo").setAttribute("aria-pressed", String(flujo));
    elemento("sim-perfil").setAttribute("aria-pressed", String(!flujo));
  }
  elemento("sim-flujo").addEventListener("click", () => cambiarVista(true));
  elemento("sim-perfil").addEventListener("click", () => cambiarVista(false));
  elemento("sim-tiempo").addEventListener("click", () => {
    cambiarVista(false);
    elemento("sim-perfil").focus({ preventScroll: true });
  });

  function detalle() {
    const explicaciones: Record<Punto, [string, string, string]> = {
      csv: [trad("Two BTS records, for September 18 and 25. Each row has four UTC timestamps.", "Dos vuelos de BTS, el 18 y el 25 de septiembre. Cada fila contiene cuatro relojes en UTC."), "entrada", trad("View rows", "Ver las filas")],
      cambio: [trad("The correction affects only the takeoff on September 25. The original file remains unaltered.", "La corrección cambia únicamente el despegue del día 25. El archivo de origen se conserva intacto."), "cambio", trad("View UPDATE", "Ver UPDATE")],
      motor: [trad("DuckDB-Wasm converts the timestamps to microseconds and subtracts consecutive values to calculate each phase’s duration.", "DuckDB-Wasm convierte los relojes en microsegundos y calcula las tres fases por diferencia."), versiones ? "plan" : "sql", versiones ? trad("View plan", "Ver plan") : trad("View SQL", "Ver SQL")],
      validar: [trad("The batch must contain two distinct dates, and the milestones must be in chronological order.", "El lote debe contener dos fechas distintas y todos los hitos deben estar en orden temporal."), "validar", trad("View validation", "Ver validación")],
      guardar: [trad("COMMIT saves the change in this session. The tab keeps a history of the takeoff times for each version.", "COMMIT confirma la transacción. El historial de esta pestaña conserva los tiempos de cada versión."), versiones ? "historial" : "lago", versiones ? trad("View versions", "Ver versiones") : trad("View example in DuckLake", "Ver ejemplo en DuckLake")],
      revertir: [trad("ROLLBACK discards the transaction’s changes and restores the last committed takeoff time.", "ROLLBACK descarta todos los cambios de la transacción. El vuelo recupera el último horario confirmado."), "registro", trad("View log", "Ver registro")],
      parquet: [trad("COPY writes both rows. DuckDB reads the file again and compares the durations before enabling the download.", "COPY escribe ambas filas. DuckDB vuelve a leer el archivo y compara las duraciones antes de permitir la descarga."), etapa === "exportado" ? "filas" : "registro", etapa === "exportado" ? trad("View result", "Ver resultado") : trad("View log", "Ver registro")],
    };
    const [texto, destino, accion] = explicaciones[elegido];
    elemento("sim-descripcion").textContent = texto;
    vista = destino;
    ver.textContent = accion;
    for (const [id, boton] of Object.entries(puntos)) boton.setAttribute("aria-pressed", String(elegido === id));
  }

  for (const [id, boton] of Object.entries(puntos)) {
    boton.addEventListener("click", () => {
      elegido = id as Punto;
      detalle();
    });
  }
  ver.addEventListener("click", () => {
    if (vista === "validar" || vista === "cambio") {
      inspeccionar("sql");
      const codigo = bloqueSql(vista === "validar" ? validar : corregir);
      elemento("vuelo-panel").replaceChildren(nodo("p", vista === "validar" ? trad("This check determines whether you can commit the transaction.", "Regla que decide si se puede confirmar la transacción.")
        : trad("Update template. $minutes indicates the time from gate departure to takeoff.", "Plantilla de actualización. $minutos indica el tiempo desde la salida de puerta hasta el despegue."), "nota"), codigo);
    } else inspeccionar(vista);
    elemento("vuelo-panel").focus({ preventScroll: true });
    document.querySelector(".vuelo-inspector")?.scrollIntoView({ block: "nearest" });
  });

  function pintar() {
    const entrada = etapa === "editar" || etapa === "borrador" || versiones > 1 || revertido;
    const origen = entrada ? "cambio" : "csv";
    const ruta: Punto[] = [origen, "motor", "validar"];
    if (revertido || activo === "revertir") ruta.push("revertir");
    else if ((etapa !== "editar" && etapa !== "borrador") || activo === "guardar") ruta.push("guardar");
    if (etapa === "exportado" || activo === "parquet") ruta.push("parquet");
    const recorrido = activo ? ruta.slice(0, ruta.indexOf(activo) + 1)
      : etapa === "inicio" || etapa === "editar" ? [origen] as Punto[] : ruta;
    recorrer(recorrido);
    const etiquetas: Record<Punto, string> = {
      csv: `${cantidad}${trad(" flights · ", " vuelos · ")}${cantidad * 4}${trad(" milestones", " hitos")}`,
      cambio: entrada ? `${ajuste} UTC · ${salida} min` : trad("September 25 flight", "Vuelo del 25 sep"),
      motor: etapa === "inicio" ? trad("Temporary table", "Tabla temporal") : etapa === "editar" ? "UPDATE" : `${cantidad}${trad(" rows · ", " filas · ")}${cantidad * 3}${trad(" phases", " fases")}`,
      validar: revertido ? trad("Uncommitted", "Sin confirmar") : etapa === "editar" || etapa === "inicio" ? trad("Dates and order", "Fechas y orden") : trad("Valid batch", "Lote válido"),
      guardar: versiones ? (ingles ? `Version ${versiones}` : `Versión ${versiones}`) : "COMMIT",
      revertir: revertido ? (ingles ? `Still on v${versiones}` : `Sigue la v${versiones}`) : "ROLLBACK",
      parquet: archivo || trad("Export", "Exportación"),
    };
    for (const [id, boton] of Object.entries(puntos)) {
      boton.querySelector("small")!.textContent = activo === id ? trad("Running…", "Ejecutando…") : etiquetas[id as Punto];
      boton.toggleAttribute("data-hecho", recorrido.includes(id as Punto));
      boton.toggleAttribute("data-activo", activo === id);
    }
    detalle();
  }

  function mostrarRegistro(panel: HTMLElement) {
    if (!registro.length) {
      panel.replaceChildren(nodo("p", trad("Load the CSV or run the demo to log queries in this session.", "Carga el CSV o ejecuta el ciclo para registrar las consultas de esta sesión."), "nota"));
      return;
    }
    const lista = nodo("div", undefined, "sim-registro");
    for (const evento of registro.slice().reverse()) {
      const fila = nodo("details");
      const resumen = nodo("summary");
      const ms = evento.ms.toLocaleString(regionIdioma, { maximumFractionDigits: 2 });
      resumen.append(nodo("strong", evento.operacion), nodo("span", evento.resultado), nodo("span", ms + " ms"));
      fila.append(resumen, bloqueSql(evento.sql.trim()));
      lista.append(fila);
    }
    panel.replaceChildren(nodo("p", trad("The newest queries appear first. Times include communication with the worker. Expand an operation to see its SQL.", "Consultas más recientes primero. El tiempo incluye la comunicación con el worker. Despliega una operación para ver su SQL."), "nota"), lista);
  }

  return {
    mostrarRegistro,
    limpiarRegistro() { registro.length = 0; },
    comenzar(punto: Punto) {
      activo = elegido = punto;
      revertido = false;
      pintar();
    },
    registrar(evento: Evento) {
      registro.push(evento);
      if (evento.operacion === "COPY") archivo = evento.resultado;
    },
    actualizar(nueva: Etapa, numero: number, hora: string, minutos: number, rollback = false) {
      etapa = nueva;
      versiones = numero;
      ajuste = hora;
      salida = minutos;
      revertido = rollback;
      activo = undefined;
      if (nueva !== "exportado") archivo = "";
      const foco: Record<Etapa, Punto> = {
        inicio: "csv", cargado: "guardar", editar: "cambio", borrador: "validar", confirmado: "guardar", exportado: "parquet",
      };
      elegido = rollback ? "revertir" : foco[nueva];
      pintar();
    },
  };
}
