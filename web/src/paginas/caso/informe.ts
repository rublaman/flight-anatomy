import { trad } from "../../idioma";
import "../../estilos/practicas-ocho.css";
import { fases, nombresHitos, type Detalle, type Vuelo, type abrirDatos } from "../../vuelos/datos";
import { diferencia, duracion, elemento, fechaUtc, minutos, nodo, nombreVuelo } from "../../ui/formato";

export type Medicion = (typeof fases)[number] & { a: bigint | null; b: bigint | null; delta: bigint | null };
type Datos = Awaited<ReturnType<typeof abrirDatos>>;
const absoluto = (n: bigint) => n < 0n ? -n : n;

export function aportes(mediciones: Medicion[], a: Vuelo, b: Vuelo) {
  const maximo = Math.max(1, ...mediciones.map(m => Number(absoluto(m.delta ?? 0n))));
  elemento("contribuciones").replaceChildren(...mediciones.map(({ fase, etiqueta, delta }) => {
    const boton = nodo("button");
    boton.type = "button";
    boton.dataset.fase = fase;
    boton.setAttribute("aria-controls", "detalle");
    const eje = nodo("span", undefined, "eje-aporte");
    const barra = nodo("i");
    barra.style.width = 50 * Number(absoluto(delta ?? 0n)) / maximo + "%";
    if (delta && delta < 0n) barra.className = "menos";
    eje.append(barra);
    boton.append(nodo("span", etiqueta), eje, nodo("strong", delta === null ? "—" : diferencia(delta)));
    return boton;
  }));
  const x = a.retraso_llegada_min, y = b.retraso_llegada_min;
  const signo = (n: number | null) => n === null ? trad("no data", "sin dato") : (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + " min";
  elemento("puntualidad").replaceChildren(
    nodo("h3", trad("Did they arrive on time?", "¿Llegaron a la hora prevista?")),
    nodo("p", trad("BTS compares each arrival against its schedule. A negative value indicates early arrival.", "BTS compara cada llegada con su horario. Un valor negativo indica adelanto.")),
    nodo("strong", "A · " + signo(x), "marca-a"), nodo("strong", "B · " + signo(y), "marca-b"),
    nodo("span", trad("Difference in arrival delays, B − A · ", "Cambio de puntualidad B − A · ") + signo(x === null || y === null ? null : y - x)),
  );
}

export function cronologia(par: Vuelo[], m: Medicion, detalle: Detalle) {
  const destino = elemento("cronologia");
  destino.replaceChildren(nodo("h3", trad("Latest weather report at or before the end of the phase · UTC", "El parte más cercano al final del tramo · UTC")));
  // Alinear por hora UTC del día del hito final, conservando el cruce de medianoche.
  const dia = 86_400_000_000n;
  const filas = par.map((v, i) => {
    const hitos = detalle.hitos.filter(h => h.id_vuelo === v.id_vuelo);
    const inicio = hitos.find(h => h.tipo_hito === m.inicio)?.instante_utc_us;
    const fin = hitos.find(h => h.tipo_hito === m.fin);
    const titulo = (i ? "B · " : "A · ") + nombreVuelo(v);
    if (!inicio || !fin?.instante_utc_us || v[`${m.fase}_us`] === null)
      return { titulo };
    const hasta = BigInt(fin.instante_utc_us);
    const base = hasta - hasta % dia;
    const parte = fin.estado_meteo === "ok" ? fin.metar_utc_us : null;
    return { titulo, datos: {
      desde: Number(BigInt(inicio) - base), hasta: Number(hasta - base),
      marca: parte ? Number(BigInt(parte) - base) : null,
      horas: fechaUtc(inicio) + " → " + fechaUtc(fin.instante_utc_us),
      parte: parte ? fin.aeropuerto + " · " + fechaUtc(parte) + " · " + duracion(hasta - BigInt(parte)) +
        trad(" before the milestone «", " antes del hito «") + nombresHitos[m.fin] + "»" +
        (fin.viento_kt === null ? "" : trad(" · Wind ", " · Viento ") + fin.viento_kt + " kt") +
        (fin.racha_kt === null ? "" : trad(" with gusts of ", " con rachas de ") + fin.racha_kt + " kt")
        : fin.estado_meteo === "ambiguo" ? trad("Ambiguous report", "Parte ambiguo") : trad("No valid report", "Sin parte válido"),
    } };
  });
  const puntos = filas.flatMap(({ datos: d }) => d ? [d.desde, d.hasta, d.marca ?? d.desde] : []);
  const min = Math.min(...puntos), amplitud = Math.max(1, Math.max(...puntos) - min);
  const porcentaje = (n: number) => 100 * n / amplitud + "%";
  for (const [i, { titulo, datos }] of filas.entries()) {
    const fila = nodo("div", undefined, "linea-utc marca-" + (i ? "b" : "a"));
    fila.append(nodo("strong", titulo));
    if (datos) {
      const pista = nodo("div", undefined, "pista-utc");
      const tramo = nodo("i");
      tramo.style.left = porcentaje(datos.desde - min);
      tramo.style.width = porcentaje(datos.hasta - datos.desde);
      pista.append(tramo);
      if (datos.marca !== null) {
        const marca = nodo("b");
        marca.style.left = porcentaje(datos.marca - min);
        pista.append(marca);
      }
      fila.append(nodo("span", datos.horas), pista, nodo("span", "◆ METAR · " + datos.parte));
    } else fila.append(nodo("span", trad("We need valid start and end times to draw this phase.", "Faltan dos extremos válidos para dibujar la fase.")));
    destino.append(fila);
  }
}

export function montarInforme(datos: Datos) {
  const form = elemento<HTMLFormElement>("m8-form");
  const texto = elemento<HTMLTextAreaElement>("m8-texto");
  const total = elemento<HTMLInputElement>("m8-total");
  const tramo = elemento<HTMLInputElement>("m8-tramo");
  const causa = elemento<HTMLSelectElement>("m8-causa");
  const aviso = elemento("m8-estado"), informe = elemento("m8-informe");
  const clave = "vuelo.m8.borrador";
  const { snapshots, id_catalogo, archivos } = datos.manifiesto;
  const version = [id_catalogo, snapshots.id, ...Object.values(archivos).map(a => a?.sha256)].join("/");
  let anterior = "", referencia = "";
  let respuestas: string[] = [];
  try {
    texto.value = sessionStorage.getItem(clave) ?? "";
    anterior = sessionStorage.getItem(clave + ".par") ?? "";
    respuestas = (sessionStorage.getItem(clave + ".respuestas") ?? "").split("|");
  } catch { /* El informe sigue disponible en memoria. */ }
  function limpiar() {
    informe.hidden = true;
    informe.textContent = aviso.textContent = "";
  }
  function guardar() {
    try {
      sessionStorage.setItem(clave, texto.value);
      sessionStorage.setItem(clave + ".par", referencia);
      sessionStorage.setItem(clave + ".respuestas", [total.value, tramo.value, causa.value].join("|"));
    } catch { aviso.textContent = trad("The draft could not be saved in this tab.", "No se pudo guardar el borrador en esta pestaña."); }
  }
  form.oninput = () => { limpiar(); guardar(); };
  form.onreset = () => {
    limpiar();
    texto.value = total.value = tramo.value = causa.value = "";
    guardar();
    elemento("informe-m8").querySelectorAll("details").forEach(d => d.open = false);
  };
  return (par: Vuelo[], m: Medicion, detalle?: Detalle) => {
    limpiar();
    form.onsubmit = evento => evento.preventDefault();
    const evidencia = elemento("m8-evidencia");
    evidencia.replaceChildren();
    const id = [version, ...par.map(v => v.id_vuelo), m.fase].join("/");
    if (referencia !== id) {
      const recuperar = !referencia && anterior === id && respuestas.length === 3;
      anterior = referencia || anterior;
      referencia = id;
      [total.value, tramo.value, causa.value] = recuperar ? respuestas : ["", "", ""];
    }
    const contexto = "JFK → LAX · " + par.map((v, i) => (i ? "B " : "A ") + v.aerolinea + v.numero + " · " + v.dof).join(" / ") +
      trad(" · Local BTS dates · Snapshot ", " · Fechas locales BTS · Snapshot ") + snapshots.id + trad(" · Minutes", " · Minutos");
    elemento("m8-contexto").textContent = contexto + trad(" · Live query on vuelos.parquet and hitos.parquet.", " · Consulta en vivo de vuelos.parquet e hitos.parquet.");
    elemento("m8-etiqueta").querySelector("span")!.textContent = m.etiqueta + " B − A (min)";
    const boton = elemento<HTMLButtonElement>("m8-comprobar");
    boton.disabled = true;
    const solucion = elemento("m8-solucion");
    solucion.textContent = aviso.textContent = trad("Waiting for timestamps for both flights.", "Esperando los hitos de la pareja.");
    if (!detalle) return;
    const filas = par.map(v => {
      const hitos = detalle.hitos.filter(h => h.id_vuelo === v.id_vuelo);
      return fases.map(f => {
        const inicio = hitos.find(h => h.tipo_hito === f.inicio)?.instante_utc_us;
        const fin = hitos.find(h => h.tipo_hito === f.fin)?.instante_utc_us;
        if (!inicio || !fin || v[`estado_${f.fase}`] !== "ok") return null;
        const us = BigInt(fin) - BigInt(inicio);
        return us.toString() === v[`${f.fase}_us`] ? { inicio, fin, us } : null;
      });
    });
    if (filas.some(f => f.includes(null))) {
      solucion.textContent = aviso.textContent = trad("No verifiable phases. Select two comparable flights to complete the report.", "Faltan fases verificables. Elige dos vuelos comparables para completar el informe.");
      return;
    }
    boton.disabled = false;
    aviso.textContent = texto.value && anterior !== id ? trad("Draft saved. Recheck the pair, phase, and version.", "Borrador conservado. Comprueba de nuevo la pareja, el tramo y la versión.") :
      trad("Draft saved in this tab. Check that the evidence supports your conclusion.", "El borrador se conserva en esta pestaña. Revisa tú la redacción y los límites de la conclusión.");
    const indice = fases.findIndex(f => f.fase === m.fase);
    const pruebas = filas.map((fila, i) => {
      const r = fila[indice]!;
      return (i ? "B" : "A") + " · " + fechaUtc(r.inicio) + " → " + fechaUtc(r.fin) + " = " + duracion(r.us);
    });
    evidencia.append(nodo("strong", m.etiqueta), ...pruebas.map(p => nodo("span", p)));
    const cambios = fases.map((f, i) => ({ ...f, us: filas[1][i]!.us - filas[0][i]!.us }));
    const suma = cambios.reduce((s, f) => s + f.us, 0n);
    const mayores = cambios.filter(c => cambios.every(o => absoluto(c.us) >= absoluto(o.us)));
    solucion.textContent = trad("Gate to gate, B − A = ", "Puerta a puerta, B − A = ") + diferencia(suma) + trad(". Largest absolute change in ", ". Mayor cambio absoluto en ") +
      mayores.map(c => c.etiqueta.toLowerCase() + " (" + diferencia(c.us) + ")").join(trad(" and ", " y ")) +
      trad(". The timestamps measure the difference. Weather observations alone cannot establish its cause.", ". Los relojes delimitan el cambio. El tiempo observado por sí solo no permite atribuirle una causa.");
    form.onsubmit = evento => {
      evento.preventDefault();
      limpiar();
      if (!mayores.some(c => c.fase === m.fase)) aviso.textContent = trad("Select the phase with the greatest absolute change in the flight comparison.", "Selecciona la fase con mayor cambio absoluto en el comparador.");
      else if (total.valueAsNumber !== minutos(suma)) aviso.textContent = trad("Subtract gate-to-gate times. Preserve the sign of B − A.", "Resta los tiempos de puerta a puerta. Conserva el signo de B − A.");
      else if (tramo.valueAsNumber !== minutos(m.delta!)) aviso.textContent = trad("Check the start and end times for this phase on both flights.", "Revisa las dos restas de los relojes de la fase elegida.");
      else if (causa.value !== "contexto") aviso.textContent = trad("A METAR describes conditions at the station. Can it establish what caused the difference?", "Un parte describe condiciones en la estación. ¿Permite establecer una causa?");
      else if (!texto.value.trim()) aviso.textContent = trad("Write your conclusion.", "Escribe tu conclusión.");
      else {
        informe.textContent = [contexto, trad("Catalog ", "Catálogo ") + id_catalogo, m.etiqueta, ...pruebas,
          trad("B − A · Gate to gate ", "B − A · Viaje ") + diferencia(suma) + trad(" · Phase ", " · Tramo ") + diferencia(m.delta!), texto.value].join("\n");
        informe.hidden = false;
        aviso.textContent = trad("Numbers and selections verified. Check that your two sentences distinguish observations from possible causes.", "Cifras y selección comprobadas. Revisa que tus dos frases separen observaciones y causas.");
        guardar();
      }
    };
  };
}
