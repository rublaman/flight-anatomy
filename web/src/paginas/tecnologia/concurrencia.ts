import { trad } from "../../idioma";
import { elemento } from "../../ui/formato";
import "./concurrencia.css";

// Tres desenlaces del modelo didáctico. No se ejecutan escrituras en el navegador.
const escenarios = [
  {
    ana: trad("add ID 5", "añade ID 5"), bruno: trad("add ID 6", "añade ID 6"), delta: 1, conflicto: false,
    desenlace: trad("The inserts are compatible. Bruno can retry the catalog commit without rewriting his Parquet file. In this example, his changes become V10.", "Las inserciones son compatibles. Bruno puede reintentar la confirmación en el catálogo sin volver a escribir el Parquet. En este ejemplo consigue publicar V10."),
  },
  {
    ana: trad("delete ID 1 from norte.parquet", "borra ID 1 de norte"), bruno: trad("delete ID 2 from norte.parquet", "borra ID 2 de norte"), delta: -1, conflicto: true,
    desenlace: trad("Conflict in norte.parquet. Although the IDs are different, both deletions affect the same file. Bruno's transaction is aborted. He must review V9 before retrying.", "Conflicto en norte.parquet. Aunque los ID son distintos, ambos borrados afectan al mismo archivo. La transacción de Bruno se aborta. Debe revisar V9 antes de repetirla."),
  },
  {
    ana: trad("delete ID 1 from norte.parquet", "borra ID 1 de norte"), bruno: trad("delete ID 3 from sur.parquet", "borra ID 3 de sur"), delta: -1, conflicto: false,
    desenlace: trad("Each deletion affects a different file. In this example, there are no other incompatible changes, and Bruno's retry publishes V10.", "Cada borrado afecta a un archivo diferente. En este ejemplo no hay otros cambios incompatibles y el reintento de Bruno publica V10."),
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
    elemento("version-ana").textContent = paso ? "V9" : trad("V9?", "¿V9?");
    elemento("version-bruno").textContent = bloqueado ? "×" : paso === 2 ? "V10" : "…";
    const lectura = "V" + (8 + confirmados) + " · " + (4 + confirmados * caso.delta) + trad(" rows", " filas");
    elemento("lectura-nueva").textContent = lectura;
    const resultado = elemento("carrera-resultado");
    resultado.classList.toggle("aviso", bloqueado);
    resultado.classList.toggle("aviso-riesgo", bloqueado);
    const acciones = "Ana " + caso.ana + ". Bruno " + caso.bruno + ". ";
    resultado.textContent = acciones + [
      trad("Both prepare changes from V8. The catalog still shows the four departures.", "Ambos preparan los cambios desde V8. El catálogo aún muestra las cuatro salidas."),
      trad("Ana commits V9. Bruno also tried to use V9, so DuckLake checks whether their changes are compatible.", "Ana publica V9. Bruno también había elegido ese número. El catálogo debe comprobar si sus cambios son compatibles."),
      caso.desenlace,
    ][paso] + trad(" New query · ", " Nueva lectura · ") + lectura + ".";
  }
  let escenario = new URLSearchParams(location.search).get("conflicto") === "archivo" ? 1 : 0;
  let momento = 2;
  casos.forEach((boton, i) => boton.onclick = () => { escenario = i; dibujar(escenario, momento); });
  pasos.forEach((boton, i) => boton.onclick = () => { momento = i; dibujar(escenario, momento); });
  dibujar(escenario, momento);
}
