import { nombresHitos, type Detalle, type Hito, type Subfase, type TipoHito, type Vuelo } from "./datos";
import { duracion, estadoMedicion, fechaUtc, nodo, nombreVuelo, reloj } from "./formato";
import { icono, iconosHito } from "./iconos";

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
  if (hito.metar) {
    const crudo = nodo("details", undefined, "metar-original");
    crudo.append(nodo("summary", "Ver METAR original"), nodo("code", hito.metar));
    bloque.append(crudo);
  }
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
  const procedencia = nodo("details", undefined, "evento-fuente");
  procedencia.append(nodo("summary", "Registro BTS · " + hito.campo_bts), nodo("code", hito.id_evento ?? hito.campo_bts));
  item.append(procedencia, meteorologia(hito));
  return item;
}

function estimaciones(registros: Subfase[], tiempo: bigint | null): HTMLElement {
  const bloque = nodo("div", undefined, "estimaciones");
  const titulo = nodo("h4", "Subfases estimadas · ADS‑B");
  titulo.prepend(icono("radar"));
  bloque.append(titulo);
  if (!registros.length) {
    bloque.append(nodo("p", "Sin traza ADS‑B para este vuelo y fase.", "nota"));
    return bloque;
  }
  const barra = nodo("div", undefined, "proporcion-subfases");
  barra.setAttribute("aria-hidden", "true");
  const lista = nodo("dl");
  for (const [clave, etiqueta] of Object.entries(subfases)) {
    const registro = registros.find(({ subfase }) => subfase === clave);
    if (!registro) continue;
    const fila = nodo("div");
    const tramo = nodo("i");
    const tono = clave === "sin_clasificar" ? "incierto" : "tono-" + lista.childElementCount;
    tramo.className = fila.className = tono;
    tramo.style.flexGrow = String(registro.duracion_us);
    barra.append(tramo);
    fila.append(nodo("dt", etiqueta), nodo("dd", duracion(BigInt(registro.duracion_us))));
    if (registro.inicio_utc_us !== null && registro.fin_utc_us !== null) {
      fila.title = fechaUtc(registro.inicio_utc_us) + " – " + fechaUtc(registro.fin_utc_us);
    }
    lista.append(fila);
  }
  const suma = registros.reduce((total, registro) => total + BigInt(registro.duracion_us), 0n);
  if (suma === tiempo && tiempo > 0n) {
    bloque.append(barra);
    lista.className = "leyenda-subfases";
  }
  bloque.append(lista);
  if (registros.some(r => r.subfase === "sin_clasificar" && BigInt(r.duracion_us) > 0n)) {
    bloque.append(nodo("p", "La traza no basta para saber qué hizo el avión durante el tiempo sin clasificar.", "nota"));
  }
  return bloque;
}

function operacion(vuelo: Vuelo): HTMLElement {
  const bloque = nodo("details", undefined, "operacion");
  bloque.append(nodo("summary", "Datos de la operación BTS"));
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
  marca.setAttribute("aria-label", "Vuelo " + letra);
  const identidad = nodo("div");
  identidad.append(nodo("h3", nombreVuelo(vuelo)));
  if (vuelo.matricula) identidad.append(nodo("p", vuelo.matricula, "nota"));
  if (vuelo.estado_operacion !== "completado") identidad.append(nodo("p", "Estado: " + vuelo.estado_operacion, "nota"));
  cabecera.append(marca, identidad, nodo("strong", valor === null ? "—" : duracion(valor), "ficha-duracion"));
  const hitos = detalle.hitos.filter((hito) => hito.id_vuelo === vuelo.id_vuelo);
  const eventos = nodo("ol", undefined, "eventos");
  for (const tipo of [fase.inicio, fase.fin]) {
    eventos.append(evento(tipo, hitos.find((hito) => hito.tipo_hito === tipo)));
  }
  tarjeta.append(cabecera, eventos, estimaciones(detalle.adsb.filter(
    (registro) => registro.id_vuelo === vuelo.id_vuelo && registro.fase === fase.fase,
  ), valor), operacion(vuelo));
  return tarjeta;
}
