import { elemento } from "../../ui/formato";
import "./concurrencia.css";

// Tres desenlaces del modelo didáctico. No se ejecutan escrituras en el navegador.
const escenarios = [
  {
    ana: "añade ID 5", bruno: "añade ID 6", delta: 1, conflicto: false,
    desenlace: "Las inserciones son compatibles. Bruno puede reintentar la confirmación en el catálogo sin volver a escribir el Parquet. En este ejemplo consigue publicar V10.",
  },
  {
    ana: "borra ID 1 de norte", bruno: "borra ID 2 de norte", delta: -1, conflicto: true,
    desenlace: "Conflicto en norte.parquet. Aunque los ID son distintos, ambos borrados afectan al mismo archivo. La transacción de Bruno se aborta. Debe revisar V9 antes de repetirla.",
  },
  {
    ana: "borra ID 1 de norte", bruno: "borra ID 3 de sur", delta: -1, conflicto: false,
    desenlace: "Cada borrado afecta a un archivo diferente. En este ejemplo no hay otros cambios incompatibles y el reintento de Bruno publica V10.",
  },
];

export function montarConcurrencia() {
  const figura = document.querySelector<HTMLElement>(".carrera")!;
  const casos = figura.querySelectorAll<HTMLButtonElement>(".carrera-casos button");
  const pasos = figura.querySelectorAll<HTMLButtonElement>(".carrera-pasos button");
  function dibujar(indice: number, paso: number) {
    const caso = escenarios[indice];
    const bloqueado = paso === 2 && caso.conflicto;
    const confirmados = bloqueado ? 1 : paso;
    figura.dataset.paso = String(paso);
    figura.classList.toggle("conflicto", bloqueado);
    casos.forEach((boton, i) => boton.setAttribute("aria-pressed", String(indice === i)));
    pasos.forEach((boton, i) => boton.setAttribute("aria-pressed", String(paso === i)));
    elemento("accion-ana").textContent = "Ana · " + caso.ana;
    elemento("accion-bruno").textContent = "Bruno · " + caso.bruno;
    elemento("version-ana").textContent = paso ? "V9" : "¿V9?";
    elemento("version-bruno").textContent = bloqueado ? "×" : paso === 2 ? "V10" : "…";
    const lectura = "V" + (8 + confirmados) + " · " + (4 + confirmados * caso.delta) + " filas";
    elemento("lectura-nueva").textContent = lectura;
    const resultado = elemento("carrera-resultado");
    resultado.classList.toggle("aviso", bloqueado);
    resultado.classList.toggle("aviso-riesgo", bloqueado);
    const acciones = "Ana " + caso.ana + ". Bruno " + caso.bruno + ". ";
    resultado.textContent = acciones + [
      "Ambos preparan los cambios desde V8. El catálogo aún muestra las cuatro salidas.",
      "Ana publica V9. Bruno también había elegido ese número. El catálogo debe comprobar si sus cambios son compatibles.",
      caso.desenlace,
    ][paso] + " Nueva lectura · " + lectura + ".";
  }
  let escenario = 0;
  let momento = 2;
  casos.forEach((boton, i) => boton.onclick = () => { escenario = i; dibujar(escenario, momento); });
  pasos.forEach((boton, i) => boton.onclick = () => { momento = i; dibujar(escenario, momento); });
  dibujar(escenario, momento);
}
