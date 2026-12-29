import "./historial.css";
import { mapaVersiones } from "./mapa-versiones";
import { elemento } from "../../ui/formato";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";
import { bloqueSql } from "../../duckdb/resaltado-sql";
import captura from "../../datos/capturas/laboratorio-ducklake.json";
import meta from "../../datos/capturas/metadatos.json";

type Fila = (string | number | null)[];
const versiones = Object.values(captura.versiones);
const suma = (filas: Fila[]) => filas.reduce((n, fila) => n + Number(fila[3]), 0);
const origen = `Salidas ficticias · Cada id identifica una salida inventada. El navegador reproduce capturas de DuckDB ${captura.duckdb} con DuckLake ${captura.ducklake} en un catálogo de ensayo.`;
const control = (id: string) => elemento<HTMLSelectElement>(id);

function opciones(valores: (number | string)[]) {
  return valores.map(valor => `<option>${valor}</option>`).join("");
}

function pregunta(id: string, texto: string, valores: (number | string)[]) {
  return `<label>${texto}<select required id="${id}"><option value="">Elige…</option>${opciones(valores)}</select></label>`;
}

function acciones(pista: string) {
  return `<details><summary>Pista</summary><p>${pista}</p></details>
    <div class="hist-linea lab-acciones"><button class="primary">Comprobar</button>
    <button class="secondary" type="reset">Restaurar</button></div>
    <p role="status" class="lab-estado"></p><p class="nota hist-guardado"></p>`;
}

// Solo se restauran valores que siguen existiendo en los desplegables de la práctica.
function practica(id: string, mostrar: () => void, corregir: () => [boolean, string]) {
  const form = elemento<HTMLFormElement>(id + "-form");
  const estado = form.querySelector<HTMLElement>('[role="status"]')!;
  const aviso = form.querySelector<HTMLElement>(".hist-guardado")!;
  const clave = "historial-" + id + "-v1";
  const campos = Array.from(form.querySelectorAll("select"));
  const anterior = leerEstadoLocal(clave);
  if (esRegistro(anterior)) {
    for (const campo of campos) {
      const dato = anterior[campo.id];
      if (typeof dato === "string" && Array.from(campo.options).some(o => o.value === dato)) campo.value = dato;
    }
  }
  function actualizar(comprobar: boolean, redibujar = false) {
    if (redibujar) mostrar();
    estado.textContent = "";
    if (comprobar && form.checkValidity()) {
      const [acierto, razon] = corregir();
      estado.dataset.estado = acierto ? "correcto" : "error";
      estado.textContent = (acierto ? "Correcto. " : "Revisa tu respuesta. ") + razon;
    }
    const datos = Object.fromEntries(campos.map(c => [c.id, c.value]));
    aviso.textContent = guardarEstadoLocal(clave, { ...datos, comprobar })
      ? "Progreso guardado en este navegador." : "El progreso solo se conserva en esta página.";
  }
  form.onchange = e => {
    const explorar = e.target instanceof HTMLSelectElement && !e.target.required;
    actualizar(explorar && estado.textContent !== "", explorar);
  };
  form.onsubmit = e => { e.preventDefault(); actualizar(true); };
  form.onreset = () => queueMicrotask(() => actualizar(false, true));
  actualizar(esRegistro(anterior) && anterior.comprobar === true, true);
}

function mostrarSalida() {
  const version = Number(control("f4-version").value);
  const id = Number(control("f4-id").value);
  const { tabla, archivos } = versiones[version];
  const filas = tabla!.filas;
  const fisicas = archivos.flatMap(a => a.contenido.filas);
  const lectura = filas.filter(([, mes, vuelo]) => mes === "2026-09" && vuelo === "DL752");
  const resultado = filas.find(f => f[0] === id);
  const lugares = archivos.flatMap(a => a.contenido.filas.flatMap(([clave, , , minutos], pos) => {
    if (clave !== id) return [];
    const baja = a.posiciones.some(p => p === pos);
    return [`<li class="${baja ? "hist-baja" : "hist-alta"}">
      <strong>${minutos} min · ${baja ? "Excluida" : "Visible"}</strong>
      <span>${a.datos} · posición ${pos}</span>
      <small>${baja ? a.borrados + " marca esta posición" : "Sin marca en esta posición"}</small></li>`];
  }));
  elemento("f4-tabla").innerHTML = `<h3>Tabla de salidas · V${version}</h3>
    <table aria-label="Filas visibles"><thead><tr><th>Id</th><th>Mes</th><th>Vuelo</th><th>Minutos</th></tr></thead>
    <tbody>${filas.map(([clave, mes, vuelo, min]) => `<tr class="${clave === id ? "hist-elegida" : ""}">
      <th>${clave}</th><td>${mes === "2026-09" ? "Sep" : "Ago"}</td><td>${vuelo}</td><td>${min}</td></tr>`).join("")}</tbody></table>
    <p><strong>${suma(filas)} min</strong> en total · <strong>${suma(lectura)} min</strong> para DL752 en septiembre.</p>`;
  elemento("f4-rastro").innerHTML = `<h3>Id ${id} · ${resultado ? resultado[3] + " min" : "Sin fila visible"}</h3>
    <ul class="hist-ficheros">${lugares.join("")}</ul>
    <p>${version > 2 && id === 1 ? "El 10 sigue en el archivo y queda fuera de esta lectura. El 14 también ocupa la posición 0, en otro archivo." :
      "Las posiciones empiezan en 0 en cada archivo. Para excluir una fila hacen falta el archivo y la posición."}</p>
    <p class="nota">${fisicas.length} filas de datos (${suma(fisicas)} min) − ${fisicas.length - filas.length} excluidas = ${filas.length} visibles (${suma(filas)} min).</p>`;
  elemento("f4-sql").replaceChildren(bloqueSql(`SELECT * FROM lago.salidas AT (VERSION => ${version})\nWHERE id = ${id};`));
}

function montarCorreccion() {
  elemento("f4").innerHTML = `
    <header class="lab-intro"><strong>Fácil · 5 min</strong><h2 id="f4-titulo">Seguir una corrección</h2>
      <p>En la versión 2, el DL752 de septiembre suma 10 + 6 = 16 min. Corregimos el id 1 de 10 a 14. ¿Qué leerá DuckDB en la versión 3 si el 10 sigue en disco?</p>
      <p class="nota">${origen}</p></header>
    <form id="f4-form">
      <div class="hist-linea">
        <label>Versión <select id="f4-version">${opciones([2, 3, 4])}</select></label>
        <label>Id de salida <select id="f4-id">${opciones([1, 2, 3, 4, 5])}</select></label>
        <span>Cambia de versión (snapshot) para seguir el mismo id.</span>
      </div>
      <div class="hist-par" aria-live="polite"><div id="f4-tabla"></div><div id="f4-rastro"></div></div>
      <h3>SQL de lectura para el ID elegido</h3><div id="f4-sql"></div>
      <p class="lectura-ejemplo">Mantén el ID 1 y alterna entre las versiones 2 y 3. Compara los minutos de la tabla con los que aún aparecen en los archivos. Cuenta todas las filas guardadas en los archivos de datos (físicas). Para el total, suma solo las que devuelve la consulta (visibles).</p>
      <h3>Predice el resultado de la versión 3</h3>
      <div class="hist-linea">
        ${pregunta("f4-datos", "Filas físicas", [4, 5, 6])}
        ${pregunta("f4-visibles", "Filas visibles", [4, 5, 6])}
        ${pregunta("f4-vuelo", "DL752 · septiembre (min)", [16, 20, 30])}
        ${pregunta("f4-total", "Total visible (min)", [40, 44, 54])}
      </div>
      <p>Comprueba también la versión 4. Ahora se marca la posición 1 del primer archivo.</p>
      ${pregunta("f4-baja", "¿Qué id desaparece de la tabla?", [1, 2, 3])}
      ${acciones("Suma solo los archivos de datos. Descuenta cada posición marcada en su archivo correspondiente.")}
    </form>
    <div class="paso-guia"><span>Ya has seguido un ID. Compara ahora dos versiones completas.</span><a href="#m4">Reconstruir qué cambió</a></div>`;
  practica("f4", mostrarSalida, () => {
    const correcto = ["datos", "visibles", "vuelo", "total", "baja"].every((campo, i) =>
      Number(control("f4-" + campo).value) === [6, 5, 20, 44, 2][i]);
    return [correcto, "En V3 hay seis filas físicas. Ignorar el borrado daría 54 min. Al excluir el 10 quedan cinco filas y 44 min, de los que 14 + 6 = 20 son del DL752 de septiembre. En V4 se oculta también el id 2 (4 min). V2 aún devuelve el 10."];
  });
}

const comparaciones = [
  { a: 2, b: 4, clase: "Corrección y baja", razon: "El id 1 gana 4 min y el id 2 desaparece con sus 4 min. La suma sigue en 40 min con cuatro filas en vez de cinco. La carga duplicada posterior se revierte sin crear versión." },
  { a: 1, b: 2, clase: "Alta de un lote", razon: "Agosto aporta los ids 4 y 5 en otro archivo. Las tres salidas de septiembre se conservan." },
  { a: 2, b: 3, clase: "Corrección", razon: "El id 1 pasa de 10 a 14. La tabla conserva cinco filas y la suma sube a 44 min." },
  { a: 3, b: 4, clase: "Baja", razon: "Se retira el id 2. Sus 4 min explican que el total baje de 44 a 40." },
  { a: 4, b: 5, clase: "Sustitución de septiembre", razon: "La sustitución mantiene agosto y el valor de 14 min del id 1. Al cambiar una salida de 6 min por otra de 3, la suma baja a 37." },
  { a: 5, b: 6, clase: "Cambio de esquema", razon: "La columna puerta añade un tercer texto. Sus cuatro valores son NULL. Se reutilizan ambos archivos." },
  { a: 6, b: 7, clase: "Compactación", razon: "DuckLake reúne dos archivos en uno. Conserva las cuatro filas, las cinco columnas y los 37 min." },
];

function parActual() {
  return comparaciones[control("m4-par").selectedIndex];
}

function comparar() {
  const { a, b } = parActual();
  const estados = [a, b].map(v => {
    const { tabla, archivos } = versiones[v];
    const { columnas, tabla: tablaId } = meta.versiones.find(m => m.version === v)!;
    return { v, archivos, columnas, tablaId, filas: tabla!.filas };
  });
  const [antes, despues] = estados;
  mapaVersiones(elemento("m4-mapa"), a, b);
  const ids = [...new Set(estados.flatMap(e => e.filas.map(f => Number(f[0]))))].sort();
  const filas = ids.map(id => {
    const [x, y] = estados.map(e => e.filas.find(f => f[0] === id)?.[3]);
    const cambio = x === undefined ? "Alta" : y === undefined ? "Baja" : x !== y ? "Modificación" : "Igual";
    return `<tr class="${x !== y ? "hist-elegida" : ""}"><th>${id}</th><td>${x ?? "—"}</td><td>${y ?? "—"}</td><td>${cambio}</td></tr>`;
  });
  elemento("m4-filas").innerHTML = `<h3>Minutos por id</h3>
    <table aria-label="Cambios por id"><thead><tr><th>Id</th><th>V${a}</th><th>V${b}</th><th>Cambio</th></tr></thead>
    <tbody>${filas.join("")}<tr><th>Total</th><td>${suma(antes.filas)}</td><td>${suma(despues.filas)}</td><td>min</td></tr>
    <tr><th>Filas</th><td>${antes.filas.length}</td><td>${despues.filas.length}</td><td>visibles</td></tr></tbody></table>
    <p class="nota">El guion indica que el id está ausente. Comparamos claves de negocio. Una recarga puede volver a escribir incluso una salida idéntica.</p>`;
  elemento("m4-catalogo").innerHTML = `<h3>Esquema de salidas · tabla ${antes.tablaId}</h3>
    <table aria-label="Columnas de usuario por tipo"><thead><tr><th>Versión</th><th>Enteros</th><th>Textos</th><th>Total</th></tr></thead>
    <tbody>${estados.map(e => `<tr><th>V${e.v}</th><td>${e.columnas.filter(c => c.tipo === "int32").length}</td>
      <td>${e.columnas.filter(c => c.tipo === "varchar").length}</td><td>${e.columnas.length}</td></tr>`).join("")}</tbody></table>
    <p class="nota">Columnas en V${b} · ${despues.columnas.map(c => c.nombre).join(", ")}.${b >= 6 ? " Las cuatro puertas son NULL." : ""}</p>
    <h3>Archivos de datos en cada paso</h3>
    ${estados.map(e => `<div class="hist-banda"><strong>V${e.v}</strong>${e.archivos.map(ar => `<span>${ar.datos.replace(".parquet", "")}${ar.borrados ? " *" : ""}</span>`).join("")}</div>`).join("")}
    <p class="nota">* Archivo con posiciones excluidas por un archivo de borrado.</p>`;
  elemento("m4-sql").replaceChildren(
    bloqueSql(estados.map(e => `SELECT * FROM lago.salidas AT (VERSION => ${e.v}) ORDER BY id;`).join("\n")),
    bloqueSql(meta.sqlColumnas),
    bloqueSql(meta.sqlCambios),
  );
}

function montarComparacion() {
  const seis = meta.versiones.find(m => m.version === 6)!;
  elemento("m4").innerHTML = `
    <header class="lab-intro"><strong>Nivel medio · 10 min</strong><h2 id="m4-titulo">Reconstruir qué cambió</h2>
      <p>Elige V2 → V4. Ambas versiones suman 40 minutos. Compara cada ID y sus minutos para descubrir qué ha cambiado. Después prueba las otras parejas. Si las filas coinciden, revisa las columnas y los archivos.</p>
      <p class="nota">${origen}</p></header>
    <form id="m4-form">
      <div class="hist-linea">
        <label>Comparar con <select id="m4-par">${opciones(comparaciones.map(p => `V${p.a} → V${p.b}`))}</select></label>
        ${pregunta("m4-clase", "¿Qué cambio explica estas pistas?", comparaciones.map(p => p.clase).sort())}
      </div>
      <div id="m4-mapa"></div>
      <div class="hist-par"><div id="m4-filas"></div><div id="m4-catalogo"></div></div>
      <h3>Contraste · de V4 a V5</h3>
      <p>Responde estas dos preguntas siempre con las listas de V4 y V5, sea cual sea la pareja anterior. Busca un ID que solo aparezca en V5 y otro que haya dejado de aparecer.</p>
      <div class="hist-linea">${[4, 5].map(v => `<span><strong>V${v} · ids</strong> ${versiones[v].tabla!.filas.map(f => f[0]).join(", ")}</span>`).join("")}</div>
      <div class="hist-linea">${pregunta("m4-entra", "Id que entra", [1, 2, 3, 4, 5, 6])}
      ${pregunta("m4-sale", "Id que sale", [1, 2, 3, 4, 5, 6])}</div>
      ${acciones("Busca el guion en cada columna. Si solo aparece en la primera, el id es nuevo. Prueba también V6 → V7 para aislar un cambio físico.")}
    </form>
    <div class="hist-par">
      <div><h3>Las dos imágenes del cambio 3</h3>
        <p>La lectura de V3 devuelve 14 min para el id 1. El registro de cambios de 3 a 3 incluye ambos extremos y muestra el antes y el después.</p>
        ${meta.cambios.map(c => `<p><code>${c.tipo}</code> · rowid ${c.row_id} · id ${c.id} · <strong>${c.minutos} min</strong></p>`).join("")}
        <p class="nota">El rowid identifica la fila en el motor. La posición dentro de un Parquet puede cambiar al reescribirlo.</p></div>
      <div><h3>Una versión, dos lecturas</h3>
        <p>En V6 había ${versiones[6].archivos.length} archivos. Tras compactar, la relectura de V6 usa ${seis.archivosTrasCompactar} archivo y mantiene los 37 min. La banda de arriba conserva el inventario original.</p>
        <p class="nota">El Parquet de V7 registra la procedencia con ${meta.internas.map(c => `<code>${c}</code>`).join(" y ")}. Estas columnas internas quedan fuera del esquema de usuario.</p></div>
    </div>
    <details><summary>SQL de la captura · lectura histórica, catálogo y cambios</summary>
      <p>El catálogo enlaza esquema, tabla y columnas por sus claves. Cada entrada rige desde el snapshot inicial incluido hasta el final excluido. Si el final es NULL, sigue vigente.</p>
      <div id="m4-sql"></div>
    </details>
    <div class="paso-guia"><span>Para ver cómo se creó cada versión, recorre la grabación desde la primera carga.</span>
      <a href="#ducklake-nativo">Reproducir las nueve operaciones</a></div>
    <p>Ampliación opcional · <a href="${import.meta.env.BASE_URL}tecnologia/#f5">Predecir qué grupos se abren en Parquet</a></p>`;
  control("m4-par").onchange = () => { control("m4-clase").value = ""; };
  practica("m4", comparar, () => {
    const { clase, razon } = parActual();
    const acierto = control("m4-clase").value === clase && control("m4-entra").value === "6" && control("m4-sale").value === "3";
    return [acierto, `${clase}. ${razon} De V4 a V5 entra el id 6 y sale el 3.`];
  });
}

export function montarHistorial() {
  elemento("historial-practicas").innerHTML = `
    <section id="f4" aria-labelledby="f4-titulo" tabindex="-1"></section>
    <section id="m4" aria-labelledby="m4-titulo" tabindex="-1"></section>`;
  montarCorreccion();
  montarComparacion();
}
