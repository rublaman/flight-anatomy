import { trad, regionIdioma } from "../../idioma";
import "../../estilos/practicas-ocho.css";
import { elemento, nodo } from "../../ui/formato";
import periodos from "../../datos/periodos.json";
import operaciones from "../../sql/vuelos/cobertura-operaciones.sql?raw";
import hitos from "../../sql/vuelos/cobertura-hitos.sql?raw";
import { resaltarSql } from "../../duckdb/resaltado-sql";

const etiquetas: Record<string, string> = {
  cancelado: trad("Cancellation", "Cancelación"), desviado: trad("Diversion", "Desvío"), incompleto: trad("Incomplete phase", "Fase incompleta"),
  sin_hora: trad("No valid time", "Sin hora válida"), no_aplica: trad("Milestone not applicable", "Hito no aplicable"), sin_datos: trad("No valid report", "Sin parte válido"), ambiguo: trad("Ambiguous report", "Parte ambiguo"),
};
const numero = (n: number) => n.toLocaleString(regionIdioma, { useGrouping: true });

async function leer(mes: string) {
  const { abrirDatos } = await import("../../vuelos/datos");
  const datos = await abrirDatos(periodos.entregas.find(p => p.mes === mes)!);
  try {
    const { recuentos: r, snapshots } = datos.manifiesto;
    async function contar(sql: string, clave: string, total: number, validas: number) {
      const consulta = await datos.ejemplo(sql, false, sql === hitos);
      if (consulta.tipo !== "resultado") throw new Error();
      const grupos: Record<string, number> = {};
      for (const fila of consulta.muestra) grupos[String(fila.grupo)] = Number(fila.filas);
      const suma = Object.values(grupos).reduce((a, b) => a + b, 0);
      if (suma !== total || (grupos[clave] ?? 0) !== validas) throw new Error();
      delete grupos[clave];
      return { total, validas, grupos };
    }
    const vuelos = await contar(operaciones, "comparable", r.vuelos, r.vuelos_comparables);
    if ((vuelos.grupos.cancelado ?? 0) !== r.cancelados || (vuelos.grupos.desviado ?? 0) !== r.desviados ||
        vuelos.validas + (vuelos.grupos.incompleto ?? 0) !== r.operados) throw new Error();
    return {
      operaciones: vuelos, hitos: await contar(hitos, "con_informe", r.hitos, r.hitos_con_meteo),
      mes, completados: r.operados, snapshot: snapshots.id, url: datos.baseDatos + "manifest.json",
    };
  } finally {
    await datos.cerrar();
  }
}

export function montarCobertura(meses: HTMLSelectElement) {
  const mes = elemento<HTMLSelectElement>("f8-mes");
  mes.replaceChildren(...Array.from(meses.options, o => new Option(o.text, o.value)));
  const nombre = (id: string) => Array.from(mes.options).find(o => o.value === id)!.text;
  const unidad = elemento<HTMLSelectElement>("f8-unidad");
  const escala = elemento<HTMLInputElement>("f8-escala");
  const filtro = elemento<HTMLSelectElement>("f8-filtro");
  const otro = elemento<HTMLButtonElement>("f8-otro");
  const probar = elemento<HTMLButtonElement>("f8-probar");
  const prediccion = elemento<HTMLSelectElement>("f8-prediccion");
  const resultado = elemento("f8-resultado");
  const estado = elemento("f8-estado");
  const reintentar = elemento("f8-reintentar");
  const barras = elemento("f8-barras");
  const tabla = elemento("f8-tabla");
  const lectura = elemento("f8-lectura");
  const cache = new Map<string, ReturnType<typeof leer>>();
  let ambos = false, activo = false, revision = 0;
  let primero: Awaited<ReturnType<typeof leer>> | undefined;

  async function actualizar() {
    if (!activo) return;
    const turno = ++revision;
    const tipo = unidad.value === "hitos" ? "hitos" : "operaciones";
    const esHito = tipo === "hitos";
    resaltarSql(elemento("f8-sql"), esHito ? hitos : operaciones);
    elemento<HTMLAnchorElement>("f8-caso").href = import.meta.env.BASE_URL + "caso/?mes=" + mes.value + "#comparar";
    otro.textContent = ambos ? trad("View only the selected month", "Ver solo el mes elegido") : trad("Compare both months", "Comparar ambos meses");
    barras.replaceChildren();
    tabla.replaceChildren();
    lectura.textContent = resultado.textContent = "";
    probar.disabled = true;
    reintentar.hidden = true;
    estado.textContent = trad("Checking Parquet files…", "Comprobando los Parquet…");
    const ids = [mes.value, ...periodos.entregas.map(p => p.mes).filter(id => ambos && id !== mes.value)];
    const entregas: Awaited<ReturnType<typeof leer>>[] = [];
    for (const id of ids) {
      if (!cache.has(id)) cache.set(id, leer(id).catch(error => { cache.delete(id); throw error; }));
      try {
        entregas.push(await cache.get(id)!);
      } catch {
        if (turno !== revision) return;
        estado.textContent = trad("Could not verify ", "No se pudo verificar ") + nombre(id) + trad(". Check your connection or choose another month.", ". Comprueba la conexión o elige otro mes.");
        reintentar.hidden = false;
        return;
      }
      if (turno !== revision) return;
    }
    primero = entregas[0];
    probar.disabled = !primero.operaciones.validas;
    const maximo = Math.max(...entregas.map(e => e[tipo].total));
    const criterio = esHito ? trad("Milestones with METAR", "Hitos con METAR") : trad("Comparable operations", "Operaciones comparables");
    const unidadTexto = trad(esHito ? "milestones" : "operations", tipo);
    barras.append(nodo("h3", criterio + trad(" · 0 to ", " · 0 a ") + (escala.checked ? numero(maximo) + " " + unidadTexto : trad("100%", "100 %"))));
    const causas = new Set(esHito ? [] : ["cancelado", "desviado"]);
    for (const e of entregas) for (const grupo of Object.keys(e[tipo].grupos)) causas.add(grupo);
    const anterior = filtro.value;
    filtro.replaceChildren(filtro.options[0], ...Array.from(causas, c => new Option(etiquetas[c] ?? c, c)));
    if (causas.has(anterior)) filtro.value = anterior;
    const detalle = nodo("table");
    const fila = (titulo: string, valores: string[]) => {
      const tr = detalle.insertRow();
      const th = nodo("th", titulo);
      th.scope = "row";
      tr.append(th);
      for (const valor of valores) tr.insertCell().textContent = valor;
    };
    const encabezado = detalle.createTHead().insertRow();
    detalle.createTBody();
    encabezado.append(nodo("th", esHito ? trad("Milestones", "Hitos") : trad("Operations", "Operaciones")), ...entregas.map(e => nodo("th", nombre(e.mes).split(" ")[0])));
    for (const entrega of entregas) {
      const { validas, total } = entrega[tipo];
      const enlace = nodo("a", nombre(entrega.mes) + " · snapshot " + entrega.snapshot);
      enlace.href = entrega.url;
      const linea = nodo("div", undefined, "f8-linea");
      linea.append(enlace, nodo("strong", numero(validas) + trad(" of ", " de ") + numero(total) + " · " +
        (validas / total).toLocaleString(regionIdioma, { style: "percent", maximumFractionDigits: 2 })));
      const pista = nodo("div", undefined, "f8-pista");
      pista.style.width = 100 * total / (escala.checked ? maximo : total) + "%";
      const barra = nodo("div");
      barra.style.width = 100 * validas / total + "%";
      pista.append(barra);
      barras.append(linea, pista);
    }
    fila(trad("Total ", "Total de ") + unidadTexto, entregas.map(e => numero(e[tipo].total)));
    fila(criterio, entregas.map(e => numero(e[tipo].validas)));
    fila(esHito ? trad("Without METAR", "Sin METAR") : trad("Without three phases", "Sin tres fases"), entregas.map(e => numero(e[tipo].total - e[tipo].validas)));
    for (const causa of causas) {
      if (!filtro.value || filtro.value === causa)
        fila(etiquetas[causa] ?? causa, entregas.map(e => numero(e[tipo].grupos[causa] ?? 0)));
    }
    tabla.append(detalle);
    lectura.textContent = esHito
      ? trad("Each milestone counts once, even if several milestones share the same report.", "Cada asociación cuenta una vez por hito. Un mismo parte puede servir para varios hitos.")
      : trad("The total includes cancellations and diversions. Only flights with three valid phases qualify for comparison.", "Las cancelaciones y los desvíos cuentan en el total. Para comparar duraciones exigimos tres fases válidas.");
    estado.textContent = criterio + trad(" · Verified counts with ", " · Recuentos verificados con ") + (ambos ? trad("both manifests.", "ambos manifiestos.") : trad("the manifest.", "el manifiesto."));
  }

  for (const control of [mes, unidad, filtro, escala]) control.onchange = () => void actualizar();
  reintentar.onclick = () => void actualizar();
  otro.onclick = () => { ambos = !ambos; void actualizar(); };
  prediccion.onchange = () => { resultado.textContent = ""; };
  probar.onclick = () => {
    if (!primero || !prediccion.value) { resultado.textContent = trad("Choose your prediction first.", "Elige primero tu predicción."); return; }
    const n = primero.operaciones.validas;
    resultado.textContent = (prediccion.value === "uno" ? trad("Correct. ", "Correcto. ") : trad("Check what each number measures. ", "Fíjate en qué mide cada cifra. ")) +
      trad("Simulation · ", "Simulación · ") + nombre(primero.mes) + trad(". Comparable flights went from ", ". Comparables de ") + n + trad(" to ", " a ") + (n - 1) +
      trad(". The number of completed flights is still ", ". Se mantienen ") + primero.completados + trad(" because only a timestamp is missing.", " completados porque solo falta un reloj.");
  };
  elemento("f8-restaurar").onclick = () => {
    ambos = escala.checked = false;
    unidad.selectedIndex = filtro.selectedIndex = prediccion.selectedIndex = 0;
    mes.value = meses.value;
    elemento("cobertura").querySelectorAll("details").forEach(d => d.open = false);
    void actualizar();
  };
  const observador = new IntersectionObserver(entradas => {
    if (!entradas.some(e => e.isIntersecting)) return;
    observador.disconnect();
    activo = true;
    void actualizar();
  });
  observador.observe(elemento("cobertura"));
  return (id: string) => { mes.value = id; void actualizar(); };
}
