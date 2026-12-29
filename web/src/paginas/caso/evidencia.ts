import { nombresHitos, type Detalle, type Hito, type Subfase, type TipoHito, type Vuelo } from "../../vuelos/datos";
import { duracion, estadoMedicion, fechaUtc, nodo, nombreVuelo, reloj } from "../../ui/formato";
import { icono, iconosHito } from "../../vuelos/iconos";

const subfases = {
  detenido_o_muy_lento: "Detenido o muy lento",
  en_movimiento: "En movimiento",
  ascenso: "Ascenso",
  crucero: "Crucero",
  descenso: "Descenso",
  sin_clasificar: "Sin clasificar",
};

const fenomenos: Record<string, string> = {
  "-RA": "Lluvia ligera", RA: "Lluvia", "+RA": "Lluvia intensa",
  BR: "Neblina", FG: "Niebla", TS: "Tormenta", TSRA: "Tormenta con lluvia",
};

function meteorologia(hito: Hito): HTMLElement {
  const bloque = nodo("div", undefined, "metar");
  const titulo = nodo("h5", "Tiempo observado · METAR", "metar-titulo");
  titulo.prepend(icono("meteo"));
  bloque.append(titulo);
  if (hito.estado_meteo !== "ok" || hito.metar_utc_us === null) {
    bloque.append(nodo("p", hito.estado_meteo === "ambiguo" ? "Hay varios METAR para la misma hora." : "Sin METAR en la hora anterior.", "nota"));
    return bloque;
  }
  const edad = hito.instante_utc_us === null ? "" : " · " +
    duracion(BigInt(hito.instante_utc_us) - BigInt(hito.metar_utc_us)) + " antes";
  const datos: string[] = [];
  if (hito.viento_kt !== null) {
    const direccion = hito.viento_direccion_grados === null ? "" : hito.viento_direccion_grados + "° ";
    const racha = hito.racha_kt === null ? "" : " · rachas " + hito.racha_kt + " kt";
    datos.push("Viento " + direccion + hito.viento_kt + " kt" + racha);
  }
  if (hito.visibilidad_mi !== null) datos.push("Visibilidad " + hito.visibilidad_mi + " mi");
  if (hito.techo_ft !== null) datos.push("Techo " + hito.techo_ft.toLocaleString("es-ES") + " ft");
  if (hito.fenomenos) datos.push(hito.fenomenos.split(/\s+/).map((codigo) => fenomenos[codigo] ?? codigo).join(", "));
  bloque.append(nodo("p", fechaUtc(hito.metar_utc_us) + edad, "nota"));
  if (datos.length) bloque.append(nodo("p", datos.join(" · "), "metar-datos"));
  return bloque;
}

function evento(tipo: TipoHito, hito?: Hito): HTMLElement {
  const item = nodo("li", undefined, "evento");
  const titulo = nodo("div", undefined, "evento-titulo");
  const nombre = nodo("h4", nombresHitos[tipo]);
  nombre.prepend(icono(iconosHito[tipo]));
  titulo.append(nombre);
  if (hito) titulo.append(nodo("span", hito.aeropuerto, "codigo-aeropuerto"));
  item.append(titulo);
  if (!hito || hito.instante_utc_us === null || hito.reloj_local === null) {
    item.append(nodo("p", estadoMedicion(hito?.estado ?? ""), "nota"));
    return item;
  }
  const tiempos = nodo("p", undefined, "evento-tiempo");
  tiempos.append(nodo("strong", reloj(hito.reloj_local) + " local"), nodo("span", fechaUtc(hito.instante_utc_us)));
  item.append(tiempos);
  item.append(nodo("p", "Campo BTS · " + hito.campo_bts, "evento-fuente"), meteorologia(hito));
  return item;
}

export function estimaciones(registros: Subfase[], tiempo: bigint | null, mensaje?: string): HTMLElement {
  const bloque = nodo("div", undefined, "estimaciones");
  const titulo = nodo("h4", "Subfases estimadas · ADS‑B");
  titulo.prepend(icono("radar"));
  bloque.append(titulo);
  if (!registros.length) {
    bloque.append(nodo("p", mensaje ?? "Sin traza ADS‑B para este vuelo y fase.", "nota"));
    return bloque;
  }
  const suma = registros.reduce((total, registro) => total + BigInt(registro.duracion_us), 0n);
  if (suma !== tiempo || tiempo === null) {
    bloque.append(nodo("p", "Las estimaciones no concuerdan con la duración BTS.", "nota"));
    return bloque;
  }
  const lista = nodo("dl");
  for (const [clave, etiqueta] of Object.entries(subfases)) {
    const registro = registros.find(({ subfase }) => subfase === clave);
    if (!registro) continue;
    const fila = nodo("div");
    const tono = clave === "sin_clasificar" ? "incierto" : "tono-" + lista.childElementCount;
    fila.className = tono;
    const ancho = (tiempo ? 100 * Number(registro.duracion_us) / Number(tiempo) : 0) + "%";
    fila.style.setProperty("--porcion", ancho);
    fila.append(nodo("dt", etiqueta), nodo("dd", duracion(BigInt(registro.duracion_us))));
    if (registro.inicio_utc_us !== null && registro.fin_utc_us !== null) {
      fila.title = fechaUtc(registro.inicio_utc_us) + " – " + fechaUtc(registro.fin_utc_us);
    }
    lista.append(fila);
  }
  lista.className = "leyenda-subfases";
  bloque.append(lista);
  return bloque;
}

function operacion(vuelo: Vuelo, hitos: Hito[]): HTMLElement {
  const bloque = nodo("details", undefined, "operacion");
  bloque.append(nodo("summary", "Registros BTS y METAR originales · " + nombreVuelo(vuelo)));
  for (const hito of hitos) {
    bloque.append(nodo("h4", nombresHitos[hito.tipo_hito] + " · " + hito.campo_bts));
    if (hito.id_evento) bloque.append(nodo("code", hito.id_evento));
    if (hito.estado_meteo === "ok" && hito.metar_utc_us !== null && hito.metar) {
      bloque.append(nodo("code", hito.metar));
    } else {
      bloque.append(nodo("p", "Sin parte METAR válido para este hito.", "nota"));
    }
  }
  bloque.append(nodo("h4", "Datos de la operación BTS"));
  const lista = nodo("dl");
  const datos: Array<[string, string | number | null]> = [
    ["Salida programada en " + vuelo.origen, reloj(vuelo.programada) + " local"],
    ["Tiempo puerta a puerta informado", vuelo.total_reportado_min],
    ["Diferencia con el horario de salida", vuelo.retraso_salida_min],
    ["Diferencia con el horario de llegada", vuelo.retraso_llegada_min],
    ["Retraso atribuido a la aerolínea", vuelo.retraso_aerolinea_min],
    ["Retraso por llegada tardía del avión anterior", vuelo.retraso_avion_anterior_min],
    ["Retraso declarado por el sistema aéreo (NAS)", vuelo.retraso_nas_min],
    ["Retraso declarado por meteorología", vuelo.retraso_meteo_min],
  ];
  const primera = vuelo.primera_salida_puerta_local;
  if (primera !== null || vuelo.tiempo_adicional_tierra_min !== null || vuelo.mayor_tramo_adicional_tierra_min !== null) {
    datos.push(
      ["Primera salida de puerta", primera === null ? null : reloj(primera) + " local"],
      ["Tiempo adicional fuera de puerta", vuelo.tiempo_adicional_tierra_min],
      ["Tramo adicional más largo fuera de puerta", vuelo.mayor_tramo_adicional_tierra_min],
    );
  }
  for (const [etiqueta, valor] of datos) {
    const fila = nodo("div");
    const texto = valor === null ? "Sin dato" : typeof valor === "number" ? valor + " min" : valor;
    fila.append(nodo("dt", etiqueta), nodo("dd", texto));
    lista.append(fila);
  }
  bloque.append(lista);
  return bloque;
}

export function ficha(
  vuelo: Vuelo, letra: "A" | "B", fase: { fase: Subfase["fase"]; inicio: TipoHito; fin: TipoHito },
  valor: bigint | null, detalle: Detalle,
): HTMLElement {
  const tarjeta = nodo("article", undefined, "ficha marca-" + letra.toLowerCase());
  const cabecera = nodo("header", undefined, "ficha-cabecera");
  const marca = nodo("span", letra, "vuelo-marca");
  marca.prepend(nodo("span", "Vuelo ", "sr-only"));
  const identidad = nodo("div");
  identidad.append(nodo("h3", nombreVuelo(vuelo)));
  if (vuelo.matricula) identidad.append(nodo("p", vuelo.matricula, "nota"));
  if (vuelo.estado_operacion !== "completado") identidad.append(nodo("p", "Estado: " + vuelo.estado_operacion, "nota"));
  cabecera.append(marca, identidad, nodo("strong", valor === null ? "—" : duracion(valor), "ficha-duracion"));
  const hitos = detalle.hitos.filter((hito) => hito.id_vuelo === vuelo.id_vuelo);
  const eventos = nodo("ol", undefined, "eventos");
  const seleccion: Hito[] = [];
  for (const tipo of [fase.inicio, fase.fin]) {
    const hito = hitos.find(h => h.tipo_hito === tipo);
    if (hito) seleccion.push(hito);
    eventos.append(evento(tipo, hito));
  }
  tarjeta.append(cabecera, eventos, estimaciones([], valor, "Consultando trazas…"), operacion(vuelo, seleccion));
  return tarjeta;
}
