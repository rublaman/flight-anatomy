import { trad, regionIdioma } from "../../idioma";
import "@fontsource-variable/instrument-sans";
import "../../estilos/estilo.css";
import "../../estilos/tecnologia.css";
import { montarGuia } from "../../navegacion/guia";
import { montarTema } from "../../navegacion/tema";
import { elemento, nodo } from "../../ui/formato";
import { abrirMotor } from "../../duckdb/motor";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import grupos from "../../sql/guia/guia-grupos.sql?raw";
import sencillo from "../../datos/capturas/laboratorio-ducklake.json";
import "../../estilos/tema-motherduck.css";

montarGuia();
montarTema();

const filas = sencillo.versiones[1].tabla.filas;
const maximo = Math.max(...filas.map(fila => Number(fila[3])));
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

function obtenerMotor() {
  motor ??= abrirMotor().then(async (sesion) => {
    try {
      await sesion.motor.registerFileText("salidas.csv", sencillo.csv);
      return sesion;
    } catch (error) {
      await sesion.motor.terminate();
      throw error;
    }
  });
  return motor;
}

const sinMedida = elemento<HTMLInputElement>("sin-medida");
let turnoGrupos = 0;
async function agrupar() {
  const turno = ++turnoGrupos;
  const falta = sinMedida.checked;
  const sql = falta ? grupos.replace("FROM 'salidas.csv'", `FROM (
  SELECT vuelo, CASE WHEN id = 3
    THEN NULL ELSE minutos END AS minutos
  FROM 'salidas.csv'
) AS muestra`) : grupos;
  const lectura = elemento("lectura-grupos");
  const cuerpoGrupos = elemento("filas-grupos");
  resaltarSql(elemento("sql-grupos"), sql);
  cuerpoGrupos.replaceChildren();
  lectura.textContent = trad("Grouping departures…", "Agrupando las salidas…");
  try {
    const sesion = await obtenerMotor();
    const tabla = await sesion.conexion.query(sql);
    if (turno !== turnoGrupos) return;
    for (const grupo of tabla.toArray()) {
      const fila = nodo("tr");
      fila.append(...[grupo.vuelo, grupo.viajes, grupo.medidos, grupo.suma, grupo.media].map(v => nodo("td", String(v))));
      if (falta && grupo.vuelo === "DL752") {
        fila.className = "incluida";
        fila.cells[2].className = "campo-sql";
      }
      cuerpoGrupos.append(fila);
    }
    lectura.textContent = falta ? trad("DL752 · ID 3 still counts as a flight. The average uses only the 10 minutes from ID 1.", "DL752 · El ID 3 sigue contando como viaje. La media usa solo los 10 minutos del ID 1.") :
      trad("DL752 · IDs 1 and 3 contribute 10 and 6 minutes. The average is 16 ÷ 2 = 8.", "DL752 · Los ID 1 y 3 aportan 10 y 6 minutos. La media es 16 ÷ 2 = 8.");
  } catch {
    if (turno === turnoGrupos) lectura.textContent = trad("Could not read the CSV. Check your connection and reload the page.", "No se pudo leer el CSV. Comprueba la conexión y recarga la página.");
  }
}
sinMedida.addEventListener("change", agrupar);

async function consultar(vuelo: string) {
  const media = operacion.value === "media";
  const contar = operacion.value === "cuenta";
  const expresion = media ? "round(avg(minutos), 2)" : contar ? "count(*)" : "sum(minutos)";
  const turno = ++revision;
  flujo.removeAttribute("data-resultado-listo");
  filtro = vuelo;
  total.textContent = trad("Calculating…", "Calculando…");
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
    const medida = nodo("td", String(minutos));
    medida.style.setProperty("--longitud", Number(minutos) / maximo + "");
    fila.append(nodo("td", (fila.className ? "✓ " : "") + id), nodo("td", String(numero)), medida);
    if (fila.className) {
      if (vuelo) fila.cells[1].className = "campo-sql";
      if (!contar) fila.cells[2].className = "campo-sql";
    }
    return fila;
  }));
  elemento("mini-lectura").textContent = trad("FROM opens the file. ", "FROM abre el archivo. ") + (vuelo
    ? trad("WHERE keeps the rows for ", "WHERE conserva las filas del ") + vuelo + ". "
    : trad("Without WHERE, all three rows are included. ", "Sin WHERE entran las tres filas. ")) + trad("SELECT returns ", "SELECT pide ") +
    (contar ? trad("the number of flights.", "el número de viajes.") : media ? trad("the average per flight.", "la media por viaje.") : trad("the sum of minutes.", "la suma de los minutos."));
  resultado.textContent = "…";
  cuenta.textContent = trad("Querying the CSV in this browser…", "Consultando el CSV en este navegador…");
  try {
    const sesion = await obtenerMotor();
    const tabla = await sesion.conexion.query(sql);
    if (turno !== revision) return;
    const valor = Number(tabla.get(0)?.total).toLocaleString(regionIdioma);
    const unidad = contar ? (duraciones.length === 1 ? trad(" trip", " viaje") : trad(" trips", " viajes")) : media ? trad(" min/flight", " min/viaje") : " min";
    resultado.textContent = valor + unidad;
    if (turno > 1) flujo.setAttribute("data-resultado-listo", "");
    total.textContent = (vuelo || trad("All", "Todos")) + " · " + valor + unidad;
    cuenta.textContent = contar ? trad("count(*) counts each selected row once, regardless of trip duration.", "count(*) cuenta cada fila elegida una vez, dure lo que dure el viaje.")
      : media ? "(" + duraciones.join(" + ") + ") ÷ " + duraciones.length + " = " + valor + trad(" minutes per departure. The avg function calculates the mean, and round limits it to two decimal places.", " minutos por salida. avg calcula la media y round la redondea a dos decimales.")
      : duraciones.length === 1 ? trad("SUM adds the minutes. With a single departure, the total matches its ", "SUM suma los minutos. Con una sola salida, el total coincide con sus ") + valor + trad(" minutes.", " minutos.")
      : trad("SUM adds the minutes from the selected rows. ", "SUM suma los minutos de las filas elegidas. ") + duraciones.join(" + ") + " = " + valor + trad(" minutes across ", " minutos acumulados en ") + duraciones.length + trad(" trips.", " viajes.");
  } catch {
    if (turno !== revision) return;
    total.textContent = trad("Query failed", "Error al consultar");
    void motor?.then((sesion) => sesion.motor.terminate()).catch(() => {});
    motor = undefined;
    cuenta.textContent = trad("Query could not be executed. Check the connection and try again.", "No se pudo ejecutar la consulta. Comprueba la conexión y vuelve a intentarlo.");
    reintentar.hidden = false;
  }
}
botones.forEach((boton) => boton.addEventListener("click", () => consultar(boton.dataset.filtro!)));
operacion.addEventListener("change", () => consultar(filtro));
reintentar.addEventListener("click", () => { void consultar(filtro); void agrupar(); });
void consultar(filtro);
void agrupar();

const predicciones = document.querySelectorAll<HTMLButtonElement>(".opciones-media button");
const probarMedia = elemento("probar-media");
predicciones.forEach((boton, i) => boton.addEventListener("click", () => {
  predicciones.forEach(opcion => opcion.setAttribute("aria-pressed", String(opcion === boton)));
  elemento("explicacion-media").textContent = [
    trad("The total rises from 16 to 20 minutes. For the average, you now divide by three flights instead of two.", "La suma sí sube, de 16 a 20. Para la media también cambia el divisor. Ahora divides entre tres viajes."),
    trad("The average would stay the same if DL810 had taken 8 minutes. Its 4 minutes bring the average down.", "Se mantendría si el DL810 hubiera tardado 8 minutos. Sus 4 minutos quedan por debajo de la media."),
    trad("Correct. The shortest trip lowers the average from 8 to 6.67 minutes, although the sum rises to 20.", "Exacto. El viaje más corto baja la media de 8 a 6,67 minutos, aunque la suma suba a 20."),
  ][i];
  probarMedia.hidden = false;
}));
probarMedia.addEventListener("click", () => {
  operacion.value = "media";
  void consultar("");
});

// Este selector reproduce la captura del catálogo ficticio, independiente del DL752 real.
const opciones = document.querySelectorAll<HTMLButtonElement>("[data-informe]");
function minutosDL752(version: 2 | 3) {
  const filas = sencillo.versiones[version].tabla.filas;
  return filas.filter(f => f[1] === "2026-09" && f[2] === "DL752").map(f => Number(f[3]));
}

function consultarInforme(version: 2 | 3) {
  const tiempos = minutosDL752(version);
  opciones.forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.informe) === version)));
  elemento("suma-informe").textContent = tiempos.join(" + ") + " = " + tiempos.reduce((a,b) => a+b, 0) + " min";
  resaltarSql(elemento("sql-informe"), "SELECT sum(minutos) AS total\nFROM lago.salidas AT (VERSION => " + version + ")\nWHERE mes = '2026-09' AND vuelo = 'DL752';");
}
opciones.forEach(b => b.addEventListener("click", () => consultarInforme(b.dataset.informe === "2" ? 2 : 3)));
consultarInforme(2);

const momentos = document.querySelectorAll<HTMLButtonElement>(".pasos-copia button");
function mostrarCopia(paso: number) {
  momentos.forEach((boton, i) => boton.setAttribute("aria-pressed", String(i === paso)));
  const series = [minutosDL752(paso ? 3 : 2), minutosDL752(paso === 2 ? 3 : 2)];
  const escala = minutosDL752(3).reduce((a, b) => a + b, 0);
  document.querySelectorAll(".suma-modelo").forEach((fila, i) => {
    const tiempos = series[i];
    fila.querySelectorAll("i").forEach((barra, j) => {
      barra.style.width = (100 * tiempos[j] / escala) + "%";
      barra.textContent = String(tiempos[j]);
    });
    fila.querySelector("b")!.textContent = tiempos.reduce((a, b) => a + b, 0) + " min";
  });
  elemento("estado-copia").textContent = [
    trad("The view and the copy show the same total for the two departures. Try correcting the first row.", "Ambas lecturas suman los mismos dos viajes. Prueba a corregir el primero."),
    trad("The first ground time changes from 10 to 14 min. The view now shows 20 min, while the copy still shows 16.", "El primer viaje pasa de 10 a 14 min. La vista suma 20 min y la copia todavía muestra 16."),
    trad("The copy now uses the corrected data. Both totals are 20 min.", "Se vuelve a calcular la copia con el origen corregido. Ambas lecturas suman 20 min."),
  ][paso];
}
momentos.forEach((boton, i) => boton.addEventListener("click", () => mostrarCopia(i)));
mostrarCopia(0);
