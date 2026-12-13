import "@fontsource-variable/instrument-sans";
import "./estilo.css";
import "./tecnologia.css";
import { montarGuia } from "./guia";
import { montarTema } from "./tema";
import { elemento, nodo } from "./formato";
import { abrirMotor } from "./laboratorio-duckdb";
import { resaltarSql } from "./resaltado-sql";
import sencillo from "./laboratorio-ducklake.json";
import vuelos from "./dl752-ducklake.json";
import csv from "./dl752.csv?raw";

montarGuia();
montarTema();

const filas = sencillo.versiones[1].tabla.filas;
const cuerpo = elemento("mini-datos");
const botones = document.querySelectorAll<HTMLButtonElement>("[data-filtro]");
const reintentar = elemento<HTMLButtonElement>("mini-reintentar");
const resultado = elemento("mini-resultado");
const cuenta = elemento("mini-cuenta");
let motor: ReturnType<typeof abrirMotor> | undefined;
let filtro = "DL752";
let revision = 0;
const total = elemento("mini-total");

async function consultar(vuelo: string) {
  const turno = ++revision;
  filtro = vuelo;
  total.textContent = "Calculando…";
  reintentar.hidden = true;
  botones.forEach((boton) => {
    boton.setAttribute("aria-pressed", String(boton.dataset.filtro === vuelo));
  });
  const sql = "SELECT sum(minutos) AS total\nFROM 'salidas.csv'" + (vuelo ? "\nWHERE vuelo = '" + vuelo + "'" : "") + ";";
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
    const suma = String(tabla.get(0)?.total);
    resultado.textContent = suma + " min";
    total.textContent = (vuelo || "Todos") + " · " + suma + " min";
    cuenta.textContent = duraciones.length === 1 ? "Una sola salida de " + suma + " minutos."
      : duraciones.join(" + ") + " = " + suma + " minutos acumulados en " + duraciones.length + " viajes.";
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
reintentar.addEventListener("click", () => consultar(filtro));
void consultar(filtro);

const instantaneas = document.querySelectorAll<HTMLButtonElement>("[data-version]");
const salida = csv.trim().split(/\r?\n/)[2].split(",")[1].slice(11, 16);
function minutos(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return 60 * h + m;
}
function mostrarVersion(indice: number) {
  const { version, filas } = vuelos.capturas[indice];
  instantaneas.forEach((boton, i) => boton.setAttribute("aria-pressed", String(i === indice)));
  const hora = (dia: string) => String(filas.find((fila) => fila[2] === dia && !fila[4])![3]);
  const despegue = hora("2026-09-25");
  elemento("tec-catalogo").textContent = "Snapshot " + version + " · " + (indice ? "Corrección confirmada" : "Carga inicial");
  resaltarSql(elemento("tec-consulta"), "SELECT * FROM lago.vuelos\nAT (VERSION => " + version + ");");
  elemento("tec-archivos").replaceChildren(...filas.map(([archivo, , fecha, reloj, baja]) => {
    const fila = nodo("div", undefined, baja ? "excluida" : "incluida");
    fila.append(nodo("small", String(archivo) + (baja ? " · excluida" : " · visible")),
      nodo(baja ? "del" : "strong", String(fecha).slice(-2) + " sept · " + reloj + " UTC"));
    return fila;
  }));
  elemento("tec-borrado").textContent = indice ? "Una marca de borrado excluye la hora anterior. Tres filas físicas, dos visibles."
    : "El primer archivo contiene ambos días. Las dos filas son visibles.";
  elemento("tec-hora").textContent = despegue + " UTC";
  elemento("tec-minutos").textContent = "Desde las " + salida + " transcurren " + (minutos(despegue) - minutos(salida)) + " minutos antes de despegar.";
  elemento("tec-estable").textContent = "El 18 mantiene su despegue a las " + hora("2026-09-18") + " UTC.";
}
instantaneas.forEach((boton, i) => boton.addEventListener("click", () => mostrarVersion(i)));
mostrarVersion(0);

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
