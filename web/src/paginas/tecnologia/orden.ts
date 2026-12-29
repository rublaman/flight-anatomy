import { elemento, nodo } from "../../ui/formato";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";
import "./orden.css";
import medida from "../../datos/capturas/orden.json";

const lotes = [
  { titulo: "Lotes ordenados por separado", archivos: [
    { letra: "A", grupos: [[1, 5], [18, 25]] },
    { letra: "B", grupos: [[2, 6], [19, 26]] },
  ] },
  { titulo: "Rangos separados", archivos: [
    { letra: "C", grupos: [[1, 2], [5, 6]] },
    { letra: "D", grupos: [[18, 19], [25, 26]] },
  ] },
];
const clave = "vuelo.orden.v1";
const escala = (distancia: number) => distancia / 30 * 100 + "%";
const porcentaje = (dia: number) => escala(dia - 1);

export function montarOrden() {
  mostrarMedida();
  const entrada = elemento<HTMLInputElement>("orden-dia");
  const ocultar = elemento<HTMLInputElement>("orden-faltan");
  const respuestas = ["orden-ab", "orden-cd"].map(id => elemento<HTMLInputElement>(id));
  const mapas = elemento("orden-mapas");
  const resultado = elemento("orden-resultado");
  let archivo = "A";
  let revelar = false;
  const previo = leerEstadoLocal(clave);
  if (esRegistro(previo)) {
    if (typeof previo.dia === "number" && Number.isInteger(previo.dia) && previo.dia >= 1 && previo.dia <= 31)
      entrada.valueAsNumber = previo.dia;
    ocultar.checked = previo.ocultar === true;
    const valores = previo.respuestas;
    if (Array.isArray(valores)) respuestas.forEach((r, i) => {
      if (/^[012]$/.test(valores[i])) r.value = valores[i];
    });
    revelar = previo.revelar === true;
  }

  function dibujar() {
    const dia = entrada.valueAsNumber;
    if (!entrada.validity.valid || !Number.isInteger(dia)) {
      resultado.textContent = "Escribe un día entero entre 1 y 31.";
      mapas.hidden = true;
      elemento("orden-detalle").textContent = "";
      return;
    }
    mapas.hidden = false;
    mapas.replaceChildren();
    mapas.style.setProperty("--filtro", porcentaje(dia));
    const resumen: string[] = [];
    let aciertos = 0;
    for (const [i, lote] of lotes.entries()) {
      const vista = nodo("div");
      const eje = nodo("div", undefined, "orden-eje");
      for (const marca of [1, 10, 20, 31]) {
        const tick = nodo("span", String(marca));
        tick.style.left = porcentaje(marca);
        eje.append(tick);
      }
      vista.append(nodo("h3", lote.titulo), eje);
      let archivos = 0, candidatos = 0, filas = 0;
      for (const { letra, grupos } of lote.archivos) {
        const sinDatos = ocultar.checked && letra === "D";
        const posible = (dias: number[]) => sinDatos || (Math.min(...dias) <= dia && dia <= Math.max(...dias));
        const dias = grupos.flat();
        const cuenta = dias.filter(d => d === dia).length;
        if (posible(dias)) archivos++;
        filas += cuenta;
        const boton = nodo("button");
        boton.type = "button";
        boton.setAttribute("aria-pressed", String(archivo === letra));
        const limites = sinDatos ? "sin límites" : Math.min(...dias) + "–" + Math.max(...dias);
        const decision = posible(dias) ? " · candidato" : " · excluido";
        boton.append(nodo("strong", letra + " · " + limites + (revelar ? decision : "")));
        const pista = nodo("span", undefined, "orden-pista");
        for (const [j, grupo] of grupos.entries()) {
          if (posible(grupo)) candidatos++;
          const banda = nodo("span", undefined, "orden-banda");
          if (revelar) banda.classList.add(posible(grupo) ? "posible" : "fuera");
          banda.style.left = porcentaje(grupo[0]);
          banda.style.width = escala(grupo[1] - grupo[0]);
          pista.append(banda);
          for (const d of grupo) {
            const punto = nodo("span", undefined, "orden-punto");
            punto.style.left = porcentaje(d);
            if (revelar && d === dia) punto.classList.add("coincide");
            pista.append(punto);
          }
          const estado = revelar ? posible(grupo) ? " · comprobar" : " · omitir" : "";
          boton.append(nodo("span", "G" + (j + 1) + " (" + grupo.join(", ") + ")" + estado));
        }
        boton.firstElementChild!.after(pista);
        boton.addEventListener("click", () => {
          archivo = letra;
          dibujar();
          mapas.querySelector<HTMLButtonElement>('[aria-pressed="true"]')!.focus({ preventScroll: true });
        });
        vista.append(boton);
        if (archivo === letra) {
          elemento("orden-detalle").textContent = "Archivo " + letra + " · " + grupos.map((g, j) =>
            "Grupo " + (j + 1) + " con días " + g.join(" y ") + (revelar ? g.includes(dia) ? " (coincide el " + dia + ")" : " (sin coincidencias)" : "")).join(". ") + ".";
        }
      }
      const etiqueta = i ? "C y D" : "A y B";
      if (respuestas[i].valueAsNumber === archivos) aciertos++;
      const texto = etiqueta + " · Archivos " + archivos + "/2 · Grupos " + candidatos + "/4 · Filas " + filas;
      if (revelar) vista.append(nodo("strong", texto));
      resumen.push(texto);
      mapas.append(vista);
    }
    const explicacion = ocultar.checked ? "Sin estadísticas hay que conservar D y comprobar sus grupos aunque veas los puntos del dibujo."
      : dia === 18 ? "Los dos lotes abarcan el 18, pero solo A contiene esa venta. En la otra disposición basta conservar D."
      : dia === 20 ? "El día 20 cae dentro de dos grupos en A y B y entre los grupos de D. Ninguna venta coincide."
      : "Solo cuentan los puntos sobre la línea. Un intervalo puede incluir días sin ventas.";
    const balance = respuestas.every(r => r.value) ? (aciertos === 2 ? "Acertaste ambos recuentos. " : "Revisa los intervalos. ") : "";
    resultado.textContent = revelar ? balance +
      resumen.join(". ") + ". " + explicacion + (dia === 18 ? " Prueba ahora el día 20." : "") : "";
    if (!guardarEstadoLocal(clave, { dia, ocultar: ocultar.checked, respuestas: respuestas.map(r => r.value), revelar }))
      resultado.append(" El navegador no permite guardar el progreso.");
  }
  function cambiarDia() {
    respuestas.forEach(r => r.value = "");
    dibujar();
  }
  entrada.addEventListener("input", cambiarDia);
  ocultar.addEventListener("change", cambiarDia);
  for (const boton of document.querySelectorAll<HTMLButtonElement>("#m5 [data-dia]")) {
    boton.addEventListener("click", () => {
      entrada.value = boton.dataset.dia!;
      cambiarDia();
    });
  }
  const form = elemento<HTMLFormElement>("orden-form");
  form.addEventListener("input", () => { revelar = false; dibujar(); });
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!entrada.reportValidity()) return;
    revelar = true;
    dibujar();
  });
  form.addEventListener("reset", () => {
    entrada.value = "18";
    ocultar.checked = false;
    revelar = false;
    archivo = "A";
    cambiarDia();
  });
  dibujar();
}

function mostrarMedida() {
  const panel = elemento("orden-medida");
  const lista = nodo("dl");
  for (const { nombre, antes, despues } of medida.casos) {
    const caso = nodo("div");
    caso.append(nodo("dt", nombre),
      nodo("dd", "Día 18 · " + antes.candidatos + " → " + despues.candidatos + " grupos"),
      nodo("dd", "Id 18 · " + antes.candidatosId + " → " + despues.candidatosId + " grupos"));
    lista.append(caso);
  }
  panel.append(
    nodo("p", "Captura nativa · DuckDB " + medida.duckdb + " y DuckLake " + medida.ducklake +
      " · Dos lotes sintéticos con " + medida.filas.toLocaleString("es-ES") + " filas en total. " +
      "Las flechas comparan los grupos candidatos antes y después de compactar. Probamos dos filtros fijos por separado, fecha e identificador."),
    lista,
    nodo("p", "En los tres casos pasamos de dos archivos a uno con ocho grupos en total. El día 18 devuelve " +
      medida.casos[0].antes.coincidencias.toLocaleString("es-ES") + " filas. Ordenar por fecha estrechó los intervalos de día, pero dejó más grupos candidatos al buscar por id tras compactar. Los límites indican qué se puede omitir. Aquí no se midieron tiempos."),
    nodo("p", medida.opciones.join(" · "), "nota"));
}
