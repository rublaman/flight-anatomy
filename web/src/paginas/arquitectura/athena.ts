import { montar } from "./taller";
import { simulador } from "./simulador-athena";
import { calculadora } from "./coste-athena";
import { prepararEnsayo } from "./ensayo-athena";
import "./athena.css";

export function montarAthena() {
  montar(simulador());
  montar(calculadora());
  prepararEnsayo();
}
