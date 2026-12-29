import "@fontsource-variable/instrument-sans";
import "../../estilos/estilo.css";
import "../../estilos/laboratorio.css";
import { montarPuertas } from "./puertas";
import { mapaVersiones } from "./mapa-versiones";
import { montarHistorial } from "./historial";
import { abrirPractica } from "./primeros";
import "../../taller/laboratorio-vuelo.css";
import { montarMotor } from "../../taller/laboratorio-motor";
import { elemento, nodo } from "../../ui/formato";
import datos from "../../datos/capturas/laboratorio-ducklake.json";
import { montarConsola, tablaLaboratorio } from "../../taller/laboratorio-duckdb";
import { montarPracticaCargas } from "./laboratorio-cargas";
import periodos from "../../datos/periodos.json";
import { montarGuia } from "../../navegacion/guia";
import { montarTema } from "../../navegacion/tema";
import { bloqueSql, resaltarSql } from "../../duckdb/resaltado-sql";
import "../../estilos/tema-motherduck.css";

const operaciones = {
  cargar: {
    titulo: "Cargar el CSV",
    accion: "Confirmar la primera carga",
    descripcion: "Una tabla temporal te permite preparar los datos antes de publicarlos. DuckDB fija los tipos de las tres salidas y luego guarda las filas en el lago.",
    resultado: "El snapshot 1 contiene tres salidas. Abre «Catálogo» y busca el Parquet donde se guardaron.",
  },
  anadir: {
    titulo: "Añadir un lote",
    accion: "Añadir las salidas de agosto",
    descripcion: "Si recuperas salidas de otro mes, puedes añadir solo ese lote. INSERT guarda las dos salidas de agosto y el catálogo vuelve a usar el Parquet de septiembre.",
    resultado: "El snapshot 2 reúne septiembre y agosto. Elige el snapshot 1 para comprobar que solo ve las tres salidas de septiembre.",
  },
  corregir: {
    titulo: "Corregir una salida",
    accion: "Cambiar 10 a 14 minutos",
    descripcion: "Puedes corregir una salida y seguir viendo el valor anterior en su snapshot. DuckLake escribe los 14 minutos y marca la fila de 10 como borrada para la nueva versión.",
    resultado: "La tabla devuelve 14 minutos. En «Parquet por dentro», busca el 10 en el archivo original y el 14 en el archivo de la corrección.",
  },
  borrar: {
    titulo: "Borrar una fila",
    accion: "Borrar la salida con id 2",
    descripcion: "Borrar la salida 2 permite quitarla de los totales actuales. DuckLake registra su posición en un archivo de borrado. El snapshot anterior aún la devuelve.",
    resultado: "La tabla devuelve cuatro salidas. Lee el snapshot anterior para volver a ver la salida 2 o abre el Parquet original para encontrarla en disco.",
  },
  fallar: {
    titulo: "Deshacer una carga fallida",
    accion: "Intentar cargar el lote duplicado",
    descripcion: "El proceso intenta sustituir septiembre y detecta un ID repetido. ROLLBACK deshace la carga completa y deja disponible la última versión válida.",
    resultado: "El snapshot sigue siendo el 4. Consulta la tabla para comprobar que septiembre conserva las salidas que se intentaron quitar.",
  },
  sustituir: {
    titulo: "Reprocesar septiembre",
    accion: "Validar y confirmar septiembre",
    descripcion: "Si una entrega corrige todo septiembre, puedes reemplazar ese mes en una sola transacción. El proceso retira las filas antiguas, inserta las nuevas y confirma los dos cambios juntos.",
    resultado: "Septiembre contiene las salidas 1 y 6. Cambia entre los snapshots 4 y 5 para comprobar que agosto conserva las salidas 4 y 5.",
  },
  evolucionar: {
    titulo: "Añadir una columna",
    accion: "Añadir la columna puerta",
    descripcion: "Puedes empezar a registrar la puerta de embarque y seguir consultando los datos anteriores. ALTER TABLE añade la columna al catálogo. En las salidas antiguas aparece vacía.",
    resultado: "La columna puerta aparece como NULL en las cuatro filas. Compara los catálogos de los snapshots 5 y 6 para comprobar que apuntan a los mismos archivos.",
  },
  compactar: {
    titulo: "Compactar archivos",
    accion: "Agrupar los Parquet",
    descripcion: "Los lotes pequeños pueden dejar muchos Parquet. Compactar agrupa los archivos para que las consultas tengan que abrir menos.",
    resultado: "Las cuatro salidas caben ahora en un Parquet. En el catálogo del snapshot 6 todavía puedes inspeccionar los dos archivos anteriores.",
  },
  exportar: {
    titulo: "Exportar una versión",
    accion: "Exportar el snapshot 2",
    descripcion: "Fijar el snapshot te permite volver a entregar los mismos datos aunque el lago avance. COPY escribe las salidas del snapshot 2 en un Parquet que otra aplicación puede abrir.",
    resultado: "Compara la exportación de cinco salidas con la tabla actual de cuatro. Publicar una versión anterior deja el último snapshot intacto.",
  },
} as const;

type Vista = "tabla" | "catalogo" | "parquet" | "rastro";
const vistas: Vista[] = ["tabla", "catalogo", "parquet", "rastro"];
const versiones = Object.values(datos.versiones);
const lista = elemento<HTMLSelectElement>("lago-operaciones");
const aplicar = elemento<HTMLButtonElement>("lago-accion");
const anterior = elemento<HTMLButtonElement>("lago-antes");
const siguiente = elemento<HTMLButtonElement>("lago-siguiente");
const selector = elemento<HTMLSelectElement>("lago-version");
const estado = elemento("lago-estado");
const panel = elemento("lago-panel");
const entrega = elemento("lago-entrega");
let operacion = 0;
let aplicada = false;
let vista: Vista = "tabla";
let salida = 1;
let ficheroElegido = "";

function operacionActual() {
  const captura = datos.operaciones[operacion];
  return { ...captura, ...operaciones[captura.clave as keyof typeof operaciones] };
}

function mostrarRastro() {
  const disponibles = versiones.slice(0, selector.options.length);
  const salidas = new Set(disponibles.flatMap(({ tabla }) => tabla?.filas.map(([id]) => Number(id)) ?? []));
  const cabecera = nodo("label", "ID de salida ", "lab-rastro");
  const elegir = nodo("select");
  for (const id of salidas) elegir.add(new Option(String(id), String(id)));
  if (!salidas.has(salida)) salida = 1;
  elegir.value = String(salida);
  cabecera.append(elegir);
  const lista = nodo("ol", undefined, "lab-rastro-lista");
  function trazar() {
    salida = Number(elegir.value);
    lista.replaceChildren();
    for (const [indice, { archivos }] of disponibles.entries()) {
      if (!indice) continue;
      const posiciones = archivos.flatMap(({ datos, contenido, posiciones }) =>
        contenido.filas.flatMap(([id, , , minutos], pos) =>
          id === salida ? [{ datos, pos, minutos, baja: posiciones.some((baja) => baja === pos) }] : []));
      const fila = nodo("li");
      const boton = nodo("button");
      boton.type = "button";
      const visible = posiciones.find(({ baja }) => !baja);
      boton.append(nodo("strong", "Snapshot " + indice), nodo("span", selector.options[indice].textContent!.split(" · ")[1]));
      const ubicacion = nodo("span");
      if (!posiciones.length) ubicacion.textContent = "Sin fila en los archivos de esta versión";
      for (const { datos, pos, minutos, baja } of posiciones) {
        const detalle = nodo("span", `${datos} · posición ${pos} · ${minutos} min` + (baja ? " (borrada)" : ""));
        if (baja) detalle.className = "rastro-baja";
        ubicacion.append(detalle);
      }
      boton.append(ubicacion);
      if (indice === Number(selector.value)) boton.setAttribute("aria-current", "true");
      boton.addEventListener("click", () => {
        selector.value = String(indice);
        ficheroElegido = (visible ?? posiciones[0])?.datos ?? "";
        vista = ficheroElegido ? "parquet" : "tabla";
        mostrarVista();
        const seleccion = panel.querySelector<HTMLElement>(".lago-elegido h3");
        if (seleccion) seleccion.tabIndex = -1;
        (seleccion ?? elemento("lago-" + vista)).focus();
      });
      fila.append(boton);
      lista.append(fila);
    }
  }
  elegir.addEventListener("change", trazar);
  trazar();
  panel.replaceChildren(cabecera, nodo("p", "Selecciona un snapshot para abrir el archivo de la salida. Los borrados excluyen posiciones de la lectura aunque la fila siga en disco.", "nota"), lista);
}

function mostrarVista() {
  const version = Number(selector.value);
  const { tabla, archivos } = versiones[version];
  elemento("lago-num-filas").textContent = String(tabla?.filas.length ?? 0);
  elemento("lago-num-datos").textContent = String(archivos.length);
  elemento("lago-num-borrados").textContent = String(archivos.filter(({ borrados }) => borrados).length);
  for (const opcion of vistas) {
    elemento(`lago-${opcion}`).setAttribute("aria-pressed", String(opcion === vista));
  }
  if (vista === "rastro" && selector.options.length > 1) {
    mostrarRastro();
    return;
  }
  if (!tabla) {
    panel.replaceChildren(nodo("p", "El catálogo del snapshot 0 está vacío. La primera carga crea la tabla de salidas y registra sus datos."));
    return;
  }
  if (vista === "tabla") {
    panel.replaceChildren(
      tablaLaboratorio(tabla, `Salidas en el snapshot ${version}`),
      bloqueSql(`SELECT * FROM lago.salidas AT (VERSION => ${version})\nORDER BY id;`),
    );
    return;
  }
  if (vista === "catalogo") {
    panel.replaceChildren(
      nodo("p", `El catálogo indica al motor qué archivos necesita para leer el snapshot ${version}.`),
      tablaLaboratorio({
        columnas: ["Archivo de datos", "Archivo con posiciones borradas"],
        filas: archivos.map(({ datos, borrados }) => [datos, borrados ?? "Ninguno"]),
      }, "Referencias del catálogo"),
      bloqueSql(`SELECT data_file, delete_file\nFROM ducklake_list_files('lago', 'salidas', snapshot_version => ${version});`),
    );
    return;
  }
  const ficheros = archivos.map(({ datos, borrados, contenido, posiciones }) => {
    const detalle = nodo("div", undefined, "lago-fichero");
    const resumen = nodo("h3", datos);
    if (datos === ficheroElegido) detalle.classList.add("lago-elegido");
    if (borrados) resumen.append(nodo("span", ` · ${borrados}`, "nota"));
    const texto = posiciones.length
      ? `El archivo marca como borradas las posiciones ${posiciones.join(", ")}, numeradas desde 0. DuckLake excluye las filas tachadas al leer la tabla.`
      : "En este snapshot, el catálogo muestra este archivo sin un Parquet de borrado asociado.";
    detalle.append(
      resumen,
      nodo("p", texto, "nota"),
      tablaLaboratorio({
        columnas: ["Posición", ...contenido.columnas],
        filas: contenido.filas.map((fila, indice) => [indice, ...fila]),
      }, `Contenido físico de ${datos}`, { borradas: posiciones }),
    );
    return detalle;
  });
  panel.replaceChildren(nodo("p", "Cada posición se cuenta desde cero dentro de su Parquet. Las filas tachadas siguen en disco y quedan fuera de la lectura."), ...ficheros);
  ficheroElegido = "";
}

function mostrarEstado() {
  const actual = operacionActual();
  const version = aplicada ? actual.despues : actual.antes;
  const origenSnapshot = datos.operaciones.filter(({ antes, despues }) => antes !== despues);
  selector.replaceChildren(...versiones.slice(0, version + 1).map((_, indice) => {
    const origen = origenSnapshot.find(({ despues }) => despues === indice);
    const etiqueta = origen ? operaciones[origen.clave as keyof typeof operaciones].titulo : "Catálogo vacío";
    const opcion = nodo("option", `${indice} · ${etiqueta}`);
    opcion.value = String(indice);
    return opcion;
  }));
  selector.value = String(version);
  estado.textContent = aplicada ? actual.resultado : `Estado antes de la operación. Snapshot ${version}.`;
  const mapa = elemento("lago-cambios");
  mapa.hidden = !aplicada || actual.antes === actual.despues || actual.antes === 0;
  if (!mapa.hidden) mapaVersiones(mapa, actual.antes, actual.despues);
  estado.classList.toggle("aviso", aplicada && actual.clave === "fallar");
  estado.classList.toggle("aviso-riesgo", aplicada && actual.clave === "fallar");
  aplicar.hidden = aplicada;
  anterior.hidden = !aplicada;
  siguiente.className = aplicada ? "primary" : "lab-enlace-control";
  entrega.hidden = !aplicada || !actual.entrega;
  if (aplicada && actual.entrega) {
    elemento("lago-entrega-tabla").replaceChildren(tablaLaboratorio(actual.entrega, "Filas del Parquet exportado"));
  }
  mostrarVista();
}

function elegirOperacion(indice: number) {
  operacion = indice;
  aplicada = false;
  lista.selectedIndex = indice;
  const actual = operacionActual();
  elemento("lago-progreso").textContent = `Operación ${indice + 1} de ${datos.operaciones.length}`;
  elemento("lago-descripcion").textContent = actual.descripcion;
  resaltarSql(elemento("lago-sql"), actual.sql);
  elemento("lago-csv-detalle").hidden = actual.clave !== "cargar";
  aplicar.textContent = actual.accion;
  siguiente.hidden = indice === datos.operaciones.length - 1;
  mostrarEstado();
}

for (const [indice, { clave }] of datos.operaciones.entries()) {
  lista.add(new Option(`${indice + 1} · ${operaciones[clave as keyof typeof operaciones].titulo}`));
}
lista.addEventListener("change", () => elegirOperacion(lista.selectedIndex));

for (const opcion of vistas) {
  elemento(`lago-${opcion}`).addEventListener("click", () => {
    vista = opcion;
    mostrarVista();
  });
}
aplicar.addEventListener("click", () => {
  aplicada = true;
  mostrarEstado();
  anterior.focus();
});
anterior.addEventListener("click", () => {
  aplicada = false;
  mostrarEstado();
  aplicar.focus();
});
siguiente.addEventListener("click", () => {
  elegirOperacion(operacion + 1);
  lista.focus();
});
selector.addEventListener("change", mostrarVista);

elemento("lago-motores").textContent = `Recorrido interactivo con resultados de DuckDB nativo ${datos.duckdb} y DuckLake ${datos.ducklake}. Cada paso reproduce una operación grabada en un catálogo de prueba.`;
elemento("lago-csv").textContent = datos.csv;
resaltarSql(elemento("lago-preparacion"), datos.preparacion);
const mesSolicitado = new URLSearchParams(location.search).get("mes");
const periodo = periodos.entregas.find(({ mes }) => mes === mesSolicitado);
if (periodo) {
  for (const enlace of document.querySelectorAll<HTMLAnchorElement>("[data-comparador], [data-arquitectura]")) {
    const destino = new URL(enlace.href);
    destino.searchParams.set("mes", periodo.mes);
    enlace.href = destino.href;
  }
}
montarHistorial();
montarGuia();
montarTema();
montarMotor();
montarPuertas(datos.versiones[6].tabla.filas);
const cambiarModoSql = montarConsola("libre");
montarPracticaCargas(datos.versiones[2].tabla.filas);
elegirOperacion(0);

document.querySelector(".skip")!.addEventListener("click", e => {
  e.preventDefault();
  elemento("inicio").focus();
});

function mostrarSeccion(enfocar = false) {
  const destino = location.hash.slice(1);
  const alias: Record<string, string> = {
    inicio: "conceptos", vuelos: "experimento",
    corregir: "ducklake-nativo", ducklake: "practicar-cargas", prestaciones: "ducklake-nativo",
  };
  const id = Object.hasOwn(alias, destino) ? alias[destino] : destino;
  // Conservar los marcadores de los pasos que antes se abrían en el laboratorio.
  if (["duckdb", "experimento", "versiones"].includes(id)) {
    location.replace(import.meta.env.BASE_URL + "caso/" + location.search + "#" + id);
    return;
  }
  if (destino === "corregir") {
    vista = "rastro";
    salida = 1;
    elegirOperacion(datos.operaciones.findIndex(({ clave }) => clave === "corregir"));
  }
  const actual = document.getElementById(id)?.closest(".lab-seccion") ?? elemento("sql-libre");
  if (actual.id === "primeros") abrirPractica(id);
  if (actual.id === "sql-libre") {
    const practicar = id === "practicar-sql";
    elemento("intro-sql-libre").hidden = practicar;
    elemento("paso-libre").hidden = practicar;
    elemento("paso-retos").hidden = !practicar;
    elemento("practicar-sql").hidden = !practicar;
    actual.setAttribute("aria-labelledby", practicar ? "practicar-sql-titulo" : "libre-titulo");
    cambiarModoSql(practicar ? "retos" : "libre");
  }
  for (const seccion of document.querySelectorAll<HTMLElement>(".lab-seccion")) {
    seccion.hidden = seccion !== actual;
  }
  if (destino === "prestaciones") elemento(destino).scrollIntoView();
  else if (id === "f4" || id === "m4") {
    elemento(id).scrollIntoView();
    if (enfocar) elemento(id).focus({ preventScroll: true });
  }
  else {
    window.scrollTo(0, 0);
    if (enfocar && actual instanceof HTMLElement) {
      actual.tabIndex = -1;
      actual.focus({ preventScroll: true });
    }
  }
}
window.addEventListener("hashchange", () => mostrarSeccion(true));
window.addEventListener("load", () => mostrarSeccion(), { once: true });
mostrarSeccion();
