import { elemento, fechaLocal, nodo } from "../../ui/formato";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import capturas from "../../datos/piloto/raw-ejemplos.json";
import sqlBts from "../../sql/fuentes/raw-bts.sql?raw";
import sqlMetar from "../../sql/fuentes/raw-metar.sql?raw";
import "./raw.css";

export type FuenteRaw = {
  tipo: string;
  nombre: string;
  sha256: string;
  url: string;
  inicio_inclusivo: string;
  fin_exclusivo: string;
};

type Captura = typeof capturas[number];
type Ejemplo = Captura["ejemplos"][number];

const numero = new Intl.NumberFormat("es-ES");
const minutos = (us: number) => numero.format(us / 60_000_000) + " min";
const utc = (us: number) => {
  const fecha = new Date(us / 1000).toISOString();
  return fecha.slice(8, 10) + "/" + fecha.slice(5, 7) + " · " + fecha.slice(11, 16);
};

export function estadoRaw(texto: string) {
  elemento("raw-panel").hidden = true;
  elemento("raw-dias").replaceChildren();
  elemento("raw-estado").textContent = texto;
}

function flujo(pasos: [string, string][]) {
  elemento("raw-flujo").replaceChildren(...pasos.map(([valor, descripcion]) => {
    const paso = nodo("li");
    paso.append(nodo("strong", valor), nodo("span", descripcion));
    return paso;
  }));
}

function tabla(titulo: string, campos: string[], filas: (string | HTMLElement)[][]) {
  const t = nodo("table");
  t.createCaption().textContent = titulo;
  const cabecera = t.createTHead().insertRow();
  for (const campo of campos) {
    const th = nodo("th", campo);
    th.scope = "col";
    cabecera.append(th);
  }
  const cuerpo = t.createTBody();
  for (const valores of filas) {
    const fila = cuerpo.insertRow();
    const th = nodo("th");
    th.append(valores[0]);
    th.scope = "row";
    fila.append(th);
    for (const valor of valores.slice(1)) fila.insertCell().append(valor);
  }
  return t;
}

function mostrarCsv(fila: Record<string, string>) {
  const linea = (campos: string[]) => campos.map((v, i) => {
    const campo = /[",\r\n]/.test(v) ? '"' + v.replaceAll('"', '""') + '"' : v;
    return nodo("span", campo + (i + 1 < campos.length ? "," : ""));
  });
  const cabecera = nodo("span", undefined, "raw-columnas");
  cabecera.append(...linea(Object.keys(fila)));
  elemento("raw-muestra").replaceChildren(cabecera, "\n", ...linea(Object.values(fila)));
}

function mostrarBts(c: Captura, e: Ejemplo) {
  const { bts, fases, hitos } = e;
  elemento("raw-nombre").textContent = "Dentro del ZIP mensual de BTS";
  elemento("raw-formato").textContent = c.miembro + " · " + c.camposBts + " campos con nombre. Python extrae el CSV temporalmente como bts.csv.";
  mostrarCsv(bts);
  const claves = ["DepTime", "WheelsOff", "WheelsOn", "ArrTime"] as const;
  const campos = { dof: "FlightDate", salida_local: "DepTime", despegue_local: "WheelsOff",
    aterrizaje_local: "WheelsOn", llegada_local: "ArrTime" };
  elemento("raw-campos").replaceChildren(
    tabla("Tabla temporal piloto_bts", ["Campo CSV", "Columna y tipo", "Valor"],
      (Object.keys(campos) as (keyof typeof campos)[]).map(nombre => {
        const [tipo, valor] = e.columnas[nombre];
        const columna = nodo("span", nombre);
        columna.append(nodo("small", tipo));
        return [campos[nombre], columna, valor];
      })),
    nodo("p", "id_vuelo · " + e.vuelo, "nota"),
  );
  elemento("raw-transformar").textContent = "2. De una fila de BTS a cuatro hitos";
  flujo([
    [numero.format(c.total), "filas del CSV mensual"],
    [numero.format(c.operaciones), "operaciones JFK → LAX"],
    ["4 hitos", "por operación"],
    ["3 fases", "por operación"],
  ]);
  const fin = new Date(c.mes + "-01T00:00:00Z");
  fin.setUTCMonth(fin.getUTCMonth() + 1);
  elemento("raw-regla").textContent = "Python pasa a DuckDB la ruta de bts.csv ($bts), JFK y LAX, y las fechas desde " +
    c.mes + "-01 hasta antes de " + fin.toISOString().slice(0, 10) +
    ". Leer como texto conserva los ceros de los relojes. La compañía, el número y la hora programada distinguen vuelos con los mismos relojes.";
  elemento("raw-script").textContent = "bts_preparar.sql · SQL simplificado";
  resaltarSql(elemento("raw-codigo"), sqlBts);
  elemento("raw-salida").replaceChildren(
    tabla("piloto_hitos · DL752", ["Campo BTS", "Local", "Día y hora UTC"],
      claves.map((k, i) => [k, (i < 2 ? "JFK " : "LAX ") + bts[k], utc(hitos[k])])),
    nodo("p", "bts_modelo.sql genera una fila por hito. El instante se guarda como BIGINT en microsegundos. Para el despegue vale " + hitos.WheelsOff + ".", "nota"),
    tabla("piloto_duraciones · DL752", ["Fase", "Control BTS", "Duración"], [
      ["tierra_salida", "TaxiOut", minutos(fases.tierra_salida)],
      ["aire", "AirTime", minutos(fases.aire)],
      ["tierra_llegada", "TaxiIn", minutos(fases.tierra_llegada)],
    ]),
  );
  elemento("raw-aviso").textContent = "No restes directamente los relojes locales. JFK y LAX usan zonas distintas. El modelo reconstruye el día de cada hito y resta los instantes UTC. Antes de despegar, " +
    numero.format(hitos.WheelsOff - hitos.DepTime) + " µs equivalen a " + minutos(fases.tierra_salida) + ".";
}

function mostrarMetar(c: Captura, e: Ejemplo) {
  const { metar, observacion, hitos } = e;
  const edad = minutos(hitos.WheelsOff - observacion.instante);
  elemento("raw-nombre").textContent = "CSV de observaciones METAR";
  elemento("raw-formato").textContent = "Iowa Environmental Mesonet · " + c.camposMetar + " campos por informe. Esta fila corresponde a la estación de JFK antes del despegue.";
  mostrarCsv(metar);
  elemento("raw-campos").replaceChildren(
    tabla("Conversión de las mediciones", ["Campo CSV", "Texto de entrada", "Valor DOUBLE"], [
      ["sknt", metar.sknt, String(observacion.viento ?? "NULL")],
      ["gust", metar.gust || "Vacío", String(observacion.racha ?? "NULL")],
    ]),
    nodo("p", "sknt indica la velocidad del viento y gust la racha. Ambas se expresan en nudos.", "nota"),
  );
  elemento("raw-transformar").textContent = "2. De la estación al despegue";
  flujo([["JFK", "estación de origen"], [utc(observacion.instante), "observación UTC"],
    [edad, "antes del hito"], [utc(hitos.WheelsOff), "despegue UTC"]]);
  elemento("raw-regla").textContent = "Python entrega las rutas en $archivos y configura la sesión en UTC. metar.sql normaliza la estación, interpreta valid en UTC e intenta convertir las mediciones a números. El proceso completo añade la huella de cada CSV antes de insertar las filas en piloto_metar.";
  elemento("raw-script").textContent = "metar.sql · Proyección simplificada";
  resaltarSql(elemento("raw-codigo"), sqlMetar);
  elemento("raw-salida").replaceChildren(
    tabla("piloto_metar · Una observación", ["Campo CSV", "Columna", "Valor"], [
      ["station", "aeropuerto", "JFK"], ["valid", "instante", utc(observacion.instante) + " UTC"],
      ["sknt", "viento_kt", String(observacion.viento ?? "NULL")],
      ["gust", "racha_kt", String(observacion.racha ?? "NULL")],
    ]),
    nodo("p", "Para piloto_hitos, bts_modelo.sql busca el último informe de la estación entre el hito y los 60 minutos anteriores. Si hay partes distintos en ese último instante, el estado es ambiguo."),
  );
  elemento("raw-aviso").textContent = "Una racha ausente queda como NULL. No significa que la racha sea de cero nudos. El informe aporta contexto y no demuestra la causa de la espera.";
}

function mostrarAdsb(e: Ejemplo) {
  const a = e.adsb!;
  elemento("raw-nombre").textContent = "Traza JSON de adsb.lol";
  elemento("raw-formato").textContent = "BTS usa el día local de JFK. Al salir de la puerta ya es " + utc(e.hitos.DepTime) +
    " UTC, por eso el JSON lleva fecha del día siguiente. Python lee estos campos del punto de índice " + a.indice +
    " entre los " + numero.format(a.cantidad) + " puntos de trace.";
  elemento("raw-muestra").textContent = `icao = "${a.icao}"   timestamp = ${a.timestamp}
trace[${a.indice}][0] = ${a.segundos}   · segundos desde la base
trace[${a.indice}][3] = "${a.altitud}"  · altitud
trace[${a.indice}][4] = ${a.velocidad}   · velocidad
trace[${a.indice}][6] = ${a.flags}   · indicadores
trace[${a.indice}][8].flight = "${a.flight}"`;
  elemento("raw-campos").replaceChildren(
    tabla("Cómo se clasifica cada intervalo en tierra", ["Velocidad de los dos puntos", "Subfase"], [
      ["Ambas ≤ 2 nudos", "Detenido o muy lento"],
      ["Ambas ≥ 5 nudos", "En movimiento"],
      ["Resto o falta de evidencia", "Sin clasificar"],
    ]),
    nodo("p", "Los puntos deben ser recientes, estar en tierra y distar como máximo 30 segundos.", "nota"),
  );
  elemento("raw-transformar").textContent = "2. De puntos de la traza a subfases";
  flujo([[a.icao, e.bts.Tail_Number], [a.flight.trim(), "indicativo verificado"], [minutos(e.fases.tierra_salida), "ventana BTS"], ["3 filas", "para tierra_salida"]]);
  elemento("raw-regla").textContent = "Python lee el JSON, verifica la aeronave y busca el indicativo dentro de la ventana del vuelo. Para este punto obtiene " + a.instante + " µs desde el inicio de la época Unix.";
  elemento("raw-script").textContent = "adsb.py · Python simplificado";
  elemento("raw-codigo").textContent = `p = traza["trace"][${a.indice}]
base_us = round(traza["timestamp"] * 1_000_000)
instante_us = base_us + round(p[0] * 1_000_000)
reciente = not (p[6] & 1)
indicativo = (p[8] or {}).get("flight", "").strip()`;
  elemento("raw-salida").replaceChildren(
    tabla("piloto_detalle_adsb · Antes de despegar", ["Subfase", "Duración"],
      Object.entries(a.subfases).map(([nombre, us]) => [nombre, minutos(us)])),
    nodo("p", "La función fase_tierra recorta pares de puntos a la ventana de BTS. enriquecer inserta las duraciones agregadas en DuckDB con el ID del vuelo y la huella de la traza."),
  );
  elemento("raw-aviso").textContent = "Un punto aislado no mide una duración. Los intervalos de más de 30 segundos y aquellos sin evidencia suficiente quedan sin clasificar. Las tres subfases juntas conservan el tiempo de BTS.";
}

export function mostrarRaw(mes: string, lote: string, fuentes: FuenteRaw[]) {
  const captura = capturas.find(c => c.mes === mes && c.lote === lote);
  const huellas = fuentes.map(f => f.sha256).sort();
  if (!captura || fuentes.some(f => !f.url.startsWith("https://")) ||
      huellas.length !== captura.huellas.length || huellas.some((h, i) => h !== captura.huellas[i])) {
    estadoRaw("No hay una muestra verificada para esta revisión del lote.");
    return;
  }
  const ejemplos = captura.ejemplos;
  let elegido = ejemplos[1];
  let tipo = "bts";
  const arbol = elemento("raw-arbol");
  const dias = elemento("raw-dias");
  const raiz = nodo("strong", "data/raw/");
  arbol.replaceChildren(raiz);
  dias.replaceChildren();
  const fechas = ejemplos.map(e => {
    const boton = nodo("button", fechaLocal(e.bts.FlightDate), "secondary");
    boton.type = "button";
    boton.addEventListener("click", () => { elegido = e; pintar(); });
    dias.append(boton);
    return boton;
  });
  const archivos = ["bts", "metar", "adsb"].flatMap(carpeta => {
    const rama = nodo("div", undefined, "raw-rama");
    const titulo = nodo("strong", carpeta + "/");
    rama.append(titulo);
    arbol.append(rama);
    const lista = fuentes.filter(f => f.tipo === carpeta);
    if (!lista.length) rama.append(nodo("span", "Sin trazas en este lote", "nota"));
    return lista.map(f => {
      const boton = nodo("button");
      boton.type = "button";
      const extension = f.nombre.slice(f.nombre.lastIndexOf("."));
      boton.append(nodo("span", f.nombre + "/"), nodo("code", f.sha256.slice(0, 10) + "…" + f.sha256.slice(-6) + extension));
      const vuelo = ejemplos.find(e => e.adsb?.sha256 === f.sha256);
      boton.disabled = carpeta === "adsb" && !vuelo;
      boton.addEventListener("click", () => {
        tipo = carpeta;
        if (vuelo) elegido = vuelo;
        pintar();
      });
      rama.append(boton);
      return { fuente: f, boton };
    });
  });
  const pintar = () => {
    fechas.forEach((b, i) => b.setAttribute("aria-pressed", String(ejemplos[i] === elegido)));
    const seleccionado = archivos.find(({ fuente }) => fuente.tipo === tipo &&
      (tipo !== "adsb" || fuente.sha256 === elegido.adsb?.sha256))!;
    archivos.forEach(archivo => archivo.boton.setAttribute("aria-pressed", String(archivo === seleccionado)));
    const { fuente } = seleccionado;
    const origen = nodo("a", "Ver fuente original");
    origen.href = fuente.url;
    elemento("raw-origen").replaceChildren(tipo === "adsb" ? "Extracto de campos · " : "CSV reducido a las columnas del ejemplo · ", origen);
    if (tipo === "adsb") {
      const licencia = nodo("a", "ODbL 1.0");
      licencia.href = "https://opendatacommons.org/licenses/odbl/1-0/";
      elemento("raw-origen").append(" · adsb.lol · ", licencia);
      mostrarAdsb(elegido);
    } else if (tipo === "metar") mostrarMetar(captura, elegido);
    else mostrarBts(captura, elegido);
    elemento("raw-estado").textContent = "DL752 · " + elegido.bts.FlightDate + " · JFK → LAX · " +
      fuente.nombre + " · Captura reproducible con DuckDB " + captura.motor;
  };
  elemento("raw-panel").hidden = false;
  pintar();
}
