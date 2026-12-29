import { trad, ingles } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import "./lectura-asincrona.css";

type Tramo = {
  tipo: "lectura" | "espera" | "calculo";
  grupo: string;
  inicio: number;
  fin: number;
};

// Mismo trabajo en ambos casos. En el segundo, dos hilos se turnan para
// pedir A/C y B/D. La CPU no puede empezar un grupo hasta que esté disponible.
function planificar(latencia: number, anticipar: boolean) {
  const cpu: Tramo[] = [];
  const lectores: Tramo[][] = anticipar ? [[], []] : [];
  let fin = 0;
  let espera = 0;
  for (const [i, grupo] of ["A", "B", "C", "D"].entries()) {
    const lector = lectores[i % 2];
    const inicio = anticipar ? lector.at(-1)?.fin ?? 0 : fin;
    const llegada = inicio + latencia;
    if (anticipar) lector.push({ tipo: "lectura", grupo, inicio, fin: llegada });
    if (llegada > fin) {
      cpu.push({ tipo: "espera", grupo, inicio: fin, fin: llegada });
      espera += llegada - fin;
      fin = llegada;
    }
    cpu.push({ tipo: "calculo", grupo, inicio: fin, fin: fin + 2 });
    fin += 2;
  }
  return { cpu, lectores, fin, espera };
}

function actividad(tramos: Tramo[], paso: number) {
  return tramos.find(t => paso >= t.inicio && paso < t.fin);
}

export function montarLecturaAsincrona() {
  const pistas = elemento("pistas-io");
  const reloj = elemento<HTMLInputElement>("tiempo-io");
  const latencia = elemento<HTMLSelectElement>("latencia-io");
  const reproducir = elemento<HTMLButtonElement>("reproducir-io");
  let sincrona: ReturnType<typeof planificar>;
  let asincrona: ReturnType<typeof planificar>;
  let temporizador: number | undefined;

  function dibujar(nombre: string, plan: typeof sincrona) {
    const titulo = nodo("div", undefined, "titulo-io");
    titulo.append(nodo("strong", nombre), nodo("span", `${plan.fin}${trad(" steps · ", " pasos · ")}${plan.espera}${trad(" waiting", " de espera")}`));
    pistas.append(titulo);
    [plan.cpu, ...plan.lectores].forEach((tramos, i) => {
      const fila = nodo("div", undefined, "hilo-io");
      const banda = nodo("div", undefined, "banda-io");
      for (const { tipo, inicio, fin, grupo } of tramos) {
        const tramo = nodo("span", undefined, tipo);
        tramo.style.gridColumn = `${inicio + 1} / ${fin + 1}`;
        const tarea = { lectura: trad("Reading", "Lectura de"), calculo: trad("Processing", "Cálculo de"), espera: trad("Waiting for", "Espera de") }[tipo];
        tramo.append(nodo("span", `${inicio}${trad(" to ", " a ")}${fin}. ${tarea} `, "sr-only"), nodo("b", grupo));
        banda.append(tramo);
      }
      fila.append(nodo("span", i ? trad("I/O ", "E/S ") + i : "CPU"), banda);
      pistas.append(fila);
    });
  }

  function actualizar() {
    const paso = reloj.valueAsNumber;
    const texto = (ingles ? `Step ${paso} of ${sincrona.fin}` : `Paso ${paso} de ${sincrona.fin}`);
    elemento("paso-io").textContent = texto;
    reloj.setAttribute("aria-valuetext", texto);
    pistas.style.setProperty("--instante-io", 100 * paso / sincrona.fin + "%");
    const estado = elemento("estado-io");
    estado.replaceChildren();
    for (const plan of [sincrona, asincrona]) {
      const linea = nodo("p");
      linea.append(nodo("strong", plan === sincrona ? trad("Synchronous", "Síncrona") : trad("Asynchronous", "Asíncrona")));
      const trabajo = actividad(plan.cpu, paso);
      if (!trabajo) linea.append(trad("Query completed.", "Consulta terminada."));
      else {
        if (trabajo.tipo === "calculo") linea.append((ingles ? `The worker thread processes group ${trabajo.grupo}.` : `El hilo de CPU procesa ${trabajo.grupo}.`));
        else if (plan === sincrona) linea.append((ingles ? `The worker thread waits for group ${trabajo.grupo}.` : `El hilo de CPU espera ${trabajo.grupo}.`));
        else linea.append((ingles ? `The task waits for group ${trabajo.grupo}. The worker thread is free to do other work.` : `La tarea espera ${trabajo.grupo}. El hilo queda libre.`));
        plan.lectores.forEach((lector, i) => {
          const peticion = actividad(lector, paso);
          linea.append(`${trad(" I/O ", " E/S ")}${i + 1} ${peticion ? trad("reads ", "lee ") + peticion.grupo : trad("completed", "terminó")}.`);
        });
      }
      estado.append(linea);
    }
  }

  function pausar() {
    window.clearInterval(temporizador);
    temporizador = undefined;
    elemento("estado-io").setAttribute("aria-live", "polite");
    reproducir.textContent = reloj.valueAsNumber === sincrona.fin ? trad("Repeat", "Repetir") : trad("Play", "Reproducir");
  }

  function configurar() {
    const demora = Number(latencia.value);
    sincrona = planificar(demora, false);
    asincrona = planificar(demora, true);
    reloj.max = String(sincrona.fin);
    pistas.style.setProperty("--pasos-io", reloj.max);
    const eje = nodo("div", undefined, "eje-io");
    for (let i = 0; i <= 4; i++) eje.append(nodo("span", String(i * sincrona.fin / 4)));
    pistas.replaceChildren(eje);
    dibujar(trad("Synchronous", "Síncrona"), sincrona);
    dibujar(trad("Asynchronous", "Asíncrona"), asincrona);
    pausar();
    actualizar();
  }

  reproducir.addEventListener("click", () => {
    if (temporizador !== undefined) return pausar();
    if (reloj.valueAsNumber === sincrona.fin) reloj.value = "0";
    elemento("estado-io").setAttribute("aria-live", "off");
    reproducir.textContent = trad("Pause", "Pausar");
    actualizar();
    temporizador = window.setInterval(() => {
      reloj.stepUp();
      actualizar();
      if (reloj.valueAsNumber === sincrona.fin) pausar();
    }, 1100);
  });
  elemento("inicio-io").addEventListener("click", () => {
    reloj.value = "0";
    pausar();
    actualizar();
  });
  reloj.addEventListener("input", () => { pausar(); actualizar(); });
  latencia.addEventListener("change", configurar);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pausar(); });
  new IntersectionObserver(([entrada]) => {
    if (!entrada.isIntersecting) pausar();
  }).observe(pistas);
  configurar();
}
