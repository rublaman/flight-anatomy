import "@fontsource-variable/instrument-sans";
import "./estilo.css";
import "./tecnologia.css";
import { montarGuia } from "./guia";
import { montarTema } from "./tema";
import { elemento, nodo } from "./formato";
import { abrirMotor } from "./laboratorio-duckdb";
import { resaltarSql } from "./resaltado-sql";
import sencillo from "./laboratorio-ducklake.json";

montarGuia();
montarTema();

const filas = sencillo.versiones[1].tabla.filas;
const cuerpo = elemento("mini-datos");
const flujo = document.querySelector<HTMLElement>(".tec-flujo")!;
const botones = document.querySelectorAll<HTMLButtonElement>("[data-filtro]");
const reintentar = elemento<HTMLButtonElement>("mini-reintentar");
const resultado = elemento("mini-resultado");
const cuenta = elemento("mini-cuenta");
let motor: ReturnType<typeof abrirMotor> | undefined;
let filtro = "DL752";
let revision = 0;
const total = elemento("mini-total");

const operacion = elemento<HTMLSelectElement>("mini-operacion");

async function consultar(vuelo: string) {
  const media = operacion.value === "media";
  const contar = operacion.value === "cuenta";
  const expresion = media ? "round(avg(minutos), 2)" : contar ? "count(*)" : "sum(minutos)";
  const turno = ++revision;
  flujo.removeAttribute("data-resultado-listo");
  filtro = vuelo;
  total.textContent = "Calculando…";
  reintentar.hidden = true;
  botones.forEach((boton) => {
    boton.setAttribute("aria-pressed", String(boton.dataset.filtro === vuelo));
  });
  const sql = "SELECT " + expresion + " AS total\nFROM 'salidas.csv'" + (vuelo ? "\nWHERE vuelo = '" + vuelo + "'" : "") + ";";
  resaltarSql(elemento("mini-sql"), sql);
  const duraciones: number[] = [];
  cuerpo.replaceChildren(...filas.map(([id, , numero, minutos]) => {
    const fila = nodo("tr");
    if (!vuelo || numero === vuelo) {
      fila.className = "incluida";
      duraciones.push(Number(minutos));
    }
    fila.append(nodo("td", String(id)), nodo("td", String(numero)), nodo("td", String(minutos)));
    return fila;
  }));
  elemento("mini-lectura").textContent = vuelo
    ? "WHERE conserva las salidas de " + vuelo + (duraciones.length === 1 ? ". Se incluye el ID " : ". Se incluyen los ID ") +
      filas.filter((f) => f[2] === vuelo).map((f) => f[0]).join(" y ") + "."
    : "Sin WHERE se incluyen los tres registros, sea cual sea el vuelo.";
  resultado.textContent = "…";
  cuenta.textContent = "Consultando el CSV en este navegador…";
  try {
    motor ??= abrirMotor().then(async (sesion) => {
      try {
        await sesion.motor.registerFileText("salidas.csv", sencillo.csv);
        return sesion;
      } catch (error) {
        await sesion.motor.terminate();
        throw error;
      }
    });
    const sesion = await motor;
    const tabla = await sesion.conexion.query(sql);
    if (turno !== revision) return;
    const valor = Number(tabla.get(0)?.total).toLocaleString("es-ES");
    const unidad = contar ? (duraciones.length === 1 ? " viaje" : " viajes") : media ? " min/viaje" : " min";
    resultado.textContent = valor + unidad;
    if (turno > 1) flujo.setAttribute("data-resultado-listo", "");
    total.textContent = (vuelo || "Todos") + " · " + valor + unidad;
    cuenta.textContent = contar ? "count(*) cuenta cada fila elegida una vez, dure lo que dure el viaje."
      : media ? "(" + duraciones.join(" + ") + ") ÷ " + duraciones.length + " = " + valor + " minutos de media. round limita el resultado a dos decimales."
      : duraciones.length === 1 ? "Una sola salida de " + valor + " minutos."
      : duraciones.join(" + ") + " = " + valor + " minutos acumulados en " + duraciones.length + " viajes.";
  } catch {
    if (turno !== revision) return;
    total.textContent = "Error al consultar";
    void motor?.then((sesion) => sesion.motor.terminate()).catch(() => {});
    motor = undefined;
    cuenta.textContent = "No se pudo ejecutar la consulta. Comprueba la conexión y vuelve a intentarlo.";
    reintentar.hidden = false;
  }
}
botones.forEach((boton) => boton.addEventListener("click", () => consultar(boton.dataset.filtro!)));
operacion.addEventListener("change", () => consultar(filtro));
reintentar.addEventListener("click", () => consultar(filtro));
void consultar(filtro);


// Este selector reproduce la captura del catálogo ficticio, independiente del DL752 real.
const opciones = document.querySelectorAll<HTMLButtonElement>("[data-informe]");
function consultarInforme(version: 2 | 3) {
  const filas = sencillo.versiones[version].tabla.filas;
  const tiempos = filas.filter(f => f[1] === "2026-09" && f[2] === "DL752").map(f => Number(f[3]));
  opciones.forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.informe) === version)));
  elemento("suma-informe").textContent = tiempos.join(" + ") + " = " + tiempos.reduce((a,b) => a+b, 0) + " min";
  resaltarSql(elemento("sql-informe"), "SELECT sum(minutos) AS total\nFROM lago.salidas AT (VERSION => " + version + ")\nWHERE mes = '2026-09' AND vuelo = 'DL752';");
}
opciones.forEach(b => b.addEventListener("click", () => consultarInforme(b.dataset.informe === "2" ? 2 : 3)));
consultarInforme(2);
