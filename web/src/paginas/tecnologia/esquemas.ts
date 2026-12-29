import { elemento, nodo } from "../../ui/formato";
import { montarSecuencia, type Paso } from "../../ui/secuencia";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import { minutosHastaDespegue } from "../../vuelos/dl752";
import ensayo from "../../datos/capturas/dl752-ducklake.json";
import "./esquemas.css";

function plan(grupos: boolean): (Paso & { dato: string })[] {
  return [
    { nombre: "Analizar", icono: "sql", titulo: "¿Qué pide el SQL?",
      texto: grupos
        ? "El analizador reconoce SELECT, FROM y GROUP BY. La consulta pide una suma para cada tienda. Todavía falta comprobar que esos nombres existen."
        : "El analizador reconoce SELECT, la llamada a sum y el origen ventas. Construye un árbol que describe la sentencia. Todavía no ha leído ningún importe.",
      dato: grupos ? "Sumar importe por tienda" : "Sumar todos los importes" },
    { nombre: "Enlazar", icono: "unir", titulo: "Nombres y tipos",
      texto: "El enlazador busca ventas en el catálogo de DuckDB y resuelve las columnas. El tipo de importe determina qué variante de sum puede usar. Un nombre inexistente falla aquí.",
      dato: grupos ? "tienda VARCHAR   ·   importe INTEGER" : "importe INTEGER   ·   sum(importe) HUGEINT" },
    { nombre: "Optimizar", icono: "filtro", titulo: "¿Qué columnas hacen falta?",
      texto: grupos
        ? "El plan lógico agrupa por tienda y suma importe. Aunque solo se sumen números, el lector necesita también las letras para distinguir los grupos."
        : "El plan lógico pide una sola suma. Al eliminar columnas que no se usan, el optimizador puede dejar tienda fuera de la lectura.",
      dato: grupos ? "El lector pide tienda e importe" : "El lector solo pide importe" },
    { nombre: "Plan físico", icono: "mapa", titulo: "Elegir los operadores",
      texto: grupos
        ? "Una implementación posible usa una tabla hash. Cada tarea busca la clave A o B y actualiza su subtotal. El plan concreto depende de los datos y del motor."
        : "El planificador elige un lector y un agregado sin grupos. Cada tarea puede mantener un único acumulador mientras procesa los importes.",
      dato: grupos ? "Lectura → agrupación por hash → salida" : "Lectura → agregado sin grupos → salida" },
    { nombre: "Ejecutar", icono: "tabla", titulo: "Dos bloques de tres filas",
      texto: grupos
        ? "Cada bloque contiene un vector de tiendas y otro de importes. La primera tarea suma 16 para A y 4 para B. La segunda suma 8 para A y 5 para B."
        : "El lector entrega los importes en vectores. En este ejemplo dos tareas procesan tres valores cada una. La primera acumula 20 y la segunda, 13.",
      dato: grupos ? "Claves [A, A, B] y [A, B, B]" : "Vectores [10, 6, 4] y [8, 2, 3]" },
    { nombre: "Combinar", icono: "barras", titulo: grupos ? "Una fila por tienda" : "Una fila en total",
      texto: grupos
        ? "El motor reúne los subtotales de cada clave. A aporta 24 € y B aporta 9 €. Juntas dan los mismos 33 € que la suma sin agrupar."
        : "El motor reúne las sumas parciales en una sola fila. Cambia a «Suma por tienda» para ver qué ocurre cuando cada tarea conserva un subtotal por clave.",
      dato: grupos ? "A (16 + 8) = 24 €   ·   B (4 + 5) = 9 €" : "20 + 13 = 33 €" },
  ];
}

type Estado = "original" | "pendiente" | "confirmado" | "historico" | "descartado";
type EtapaLago = Paso & { estado: Estado; sql: string };

const leer = (version: number) => `SELECT despegue_us FROM lago.vuelos
  AT (VERSION => ${version})
WHERE dia = DATE '2026-09-25';`;
const lectura: EtapaLago[] = [
  { nombre: "Consulta", icono: "sql", estado: "confirmado", sql: leer(2), titulo: "Leer la tabla en V2",
    texto: "DuckDB reconoce el alias lago. La extensión DuckLake se encarga de localizar los datos del 25 de septiembre en la versión solicitada." },
  { nombre: "Snapshot", icono: "capas", estado: "confirmado", sql: "SELECT snapshot_id, schema_version\nFROM ducklake_snapshot\nWHERE snapshot_id = 2;", titulo: "Fijar la versión",
    texto: "En el catálogo SQL, el snapshot identifica el estado de la tabla y su esquema. Cambiar una hora crea una versión de datos sin cambiar el tipo de la columna." },
  { nombre: "Catálogo", icono: "datos", estado: "confirmado", sql: "SELECT path FROM ducklake_data_file\nWHERE begin_snapshot <= 2\n  AND (end_snapshot IS NULL OR 2 < end_snapshot);", titulo: "Localizar los archivos",
    texto: "En este catálogo de una sola tabla, el intervalo de vigencia incluye dos Parquet. En un lago con más tablas también hay que filtrar por table_id." },
  { nombre: "Parquet", icono: "archivo", estado: "confirmado", sql: leer(2), titulo: "Leer las columnas necesarias",
    texto: "El motor necesita dia para el filtro y despegue_us para la salida. Los dos archivos contienen una fila del día 25. Leerlos sin consultar los borrados daría dos respuestas." },
  { nombre: "Borrados", icono: "filtro", estado: "confirmado", sql: "SELECT data_file_id, path\nFROM ducklake_delete_file\nWHERE begin_snapshot = 2;", titulo: "Excluir la posición antigua",
    texto: "El catálogo relaciona el primer Parquet con un archivo de borrado. En esta captura, la posición 1 queda excluida. La fila del día 18 en la posición 0 sigue vigente." },
  { nombre: "Resultado", icono: "tabla", estado: "confirmado", sql: leer(2), titulo: "Un único despegue",
    texto: "Queda la fila de las 01:58 UTC. Desde la salida a las 00:33 transcurren 85 minutos. La consulta solo lee V2, así que no crea otra versión." },
];

const confirmar: EtapaLago = {
  nombre: "Commit", icono: "guardar", estado: "confirmado", sql: "COMMIT;", titulo: "Publicar V2",
  texto: "En este ensayo, el catálogo confirma en una transacción la referencia al segundo Parquet y el borrado de la fila anterior. Los nuevos lectores ya pueden ver V2.",
};

function escritura(rollback: boolean): EtapaLago[] {
  const final = rollback ? "descartado" : "confirmado";
  return [
    { nombre: "Inicio", icono: "datos", estado: "original", sql: leer(1), titulo: "El informe parte de V1",
      texto: "En el catálogo de prueba la última versión es V1. El despegue a las 02:18 UTC da 105 minutos. Un segundo lector abre una transacción y lee esa versión." },
    { nombre: "Abrir", icono: "sql", estado: "original", sql: "BEGIN TRANSACTION;", titulo: "Abrir una transacción",
      texto: "El escritor agrupa los cambios para confirmarlos o descartarlos juntos. Abrir la transacción no crea un snapshot nuevo." },
    { nombre: "Corregir", icono: "reloj", estado: "pendiente", sql: ensayo.cambio, titulo: "El escritor ya ve 85 minutos",
      texto: "El UPDATE adelanta el despegue en la copia. La propia transacción puede leer su cambio. Fuera de ella se siguen viendo los 105 minutos de V1." },
    { nombre: "Validar", icono: "validar", estado: "pendiente", sql: "SELECT count(*) AS viajes\nFROM lago.vuelos\nWHERE dia = DATE '2026-09-25';", titulo: "Comprobar antes de publicar",
      texto: rollback
        ? "El recuento da una fila, pero en esta simulación la nueva hora carece de respaldo. La aplicación decide rechazar el cambio. Todavía puede deshacerlo."
        : "La aplicación comprueba que queda un solo viaje del día 25. En esta prueba acepta el cambio. La extensión debe comprobar además si hay escrituras incompatibles." },
    rollback ? {
      nombre: "Rollback", icono: "historial", estado: final, sql: "ROLLBACK;", titulo: "Descartar el borrador",
      texto: "ROLLBACK cancela los cambios pendientes. El catálogo sigue en V1 y la corrección nunca aparece en un snapshot. Esto no implica que se hayan eliminado archivos físicos al instante.",
    } : confirmar,
    { nombre: "Lectores", icono: "comparar", estado: final, sql: "SELECT despegue_us FROM lago.vuelos\nWHERE dia = DATE '2026-09-25';",
      titulo: rollback ? "V1 sigue siendo la última versión" : "Dos lectores, dos resultados",
      texto: rollback
        ? "Tanto la lectura abierta como una consulta nueva obtienen 105 minutos. Si el cambio ya se hubiera confirmado, ROLLBACK no podría deshacerlo."
        : "El lector que ya estaba en V1 conserva sus 105 minutos hasta terminar su transacción. Una nueva consulta sin versión explícita lee V2 y obtiene 85 minutos." },
  ];
}

const versiones: EtapaLago[] = [
  { nombre: "Carga", icono: "archivo", estado: "original", sql: ensayo.carga, titulo: "La primera carga crea V1",
    texto: "Un archivo contiene dos vuelos ordenados por fecha. El día 25 ocupa la posición 1, porque las posiciones comienzan en cero." },
  { nombre: "Cambio", icono: "reloj", estado: "pendiente", sql: "BEGIN TRANSACTION;\n" + ensayo.cambio, titulo: "Una fila cambia de hora",
    texto: "La corrección afecta al día 25. La fila del día 18 conserva su posición y sus valores. Solo el escritor ve el cambio pendiente." },
  confirmar,
  { nombre: "Historial", icono: "historial", estado: "confirmado", sql: "SELECT snapshot_id, schema_version\nFROM ducklake_snapshots('lago')\nORDER BY snapshot_id;", titulo: "Dos estados del mismo lago",
    texto: "V1 y V2 comparten el primer Parquet. En V2 se añade una referencia a la fila corregida y se oculta la anterior. Conservar el historial permite consultar ambas." },
  { nombre: "Volver a V1", icono: "capas", estado: "historico", sql: leer(1), titulo: "Recuperar los 105 minutos",
    texto: "AT (VERSION => 1) elige la versión del informe. En ella aún no se aplica el borrado de la posición 1. La última versión confirmada sigue siendo V2." },
  { nombre: "Leer V2", icono: "comparar", estado: "confirmado", sql: leer(2), titulo: "La corrección sigue disponible",
    texto: "Al pedir V2 vuelves a obtener 85 minutos. Consultar el pasado no revierte cambios ni publica una tercera versión. Para poder repetirlo hay que conservar los datos y sus metadatos." },
];

const flujos: Record<string, { pasos: EtapaLago[]; enlace: string; accion: string }> = {
  "flujo-lectura": { pasos: lectura, enlace: "#almacenamiento", accion: "Inspeccionar las filas" },
  "flujo-escritura": { pasos: escritura(false), enlace: "#concurrencia", accion: "Probar escrituras simultáneas" },
  "flujo-versiones": { pasos: versiones, enlace: "../laboratorio/#m4", accion: "Comparar snapshots en M4" },
  "flujo-rollback": { pasos: escritura(true), enlace: "../laboratorio/#practicar-cargas", accion: "Rechazar un lote de prueba" },
};

const [v1, v2] = ensayo.capturas.map(c => c.filas.find(f => f[2] === "2026-09-25" && !f[4])!);
const original = minutosHastaDespegue(String(v1[3])) + " min";
const cambio = minutosHastaDespegue(String(v2[3])) + " min";

function dibujarLago({ estado, sql, icono }: EtapaLago) {
  const interno = sql.includes("FROM ducklake_") && !sql.includes("ducklake_snapshots(");
  resaltarSql(elemento("operacion-lago"), interno ? "-- En la base del catálogo\n" + sql : sql);
  const mapa = elemento("mapa-lago");
  mapa.dataset.estado = estado;
  mapa.dataset.foco = icono;
  const vigente = estado === "confirmado";
  const historico = estado === "historico";
  const pendiente = estado === "pendiente";
  elemento("version-lago").textContent = vigente || historico ? "V1 → V2" : "V1";
  const archivo = (fila: typeof v1, exclusion = "") => {
    const bloque = nodo("div");
    bloque.append(nodo("span", fila[0] + " · pos. " + fila[1]), nodo(exclusion ? "del" : "b", fila[3] + " UTC"));
    if (exclusion) bloque.append(nodo("small", exclusion));
    return bloque;
  };
  const segunda = vigente || historico ? archivo(v2, historico ? "Fuera de V1" : "")
    : nodo("div", pendiente ? "Cambio pendiente" : estado === "descartado" ? "Cambio descartado" : "Sin corrección");
  if (pendiente) segunda.append(nodo("b", v2[3] + " UTC"));
  elemento("filas-lago").replaceChildren(archivo(v1, vigente ? "Excluida en V2" : ""), segunda);

  function resultado(etiqueta: string, valor: string) {
    const salida = nodo("div");
    salida.append(nodo("span", etiqueta), nodo("strong", valor));
    return salida;
  }
  elemento("lectores-lago").replaceChildren(
    resultado(pendiente ? "Escritor" : "Lectura en V1", pendiente ? cambio : original),
    resultado(vigente || historico ? "Última versión · V2" : "Otro lector · V1", vigente || historico ? cambio : original));
}

export function montarEsquemas() {
  const motor = montarSecuencia(elemento("pasos-motor"), "Ejecución en DuckDB");
  const lago = montarSecuencia(elemento("pasos-lago"), "Operación en DuckLake");

  function seleccionarMotor(id: string) {
    const pasos = plan(id === "plan-grupos");
    for (const vista of ["plan-total", "plan-grupos"]) elemento(vista).hidden = vista !== id;
    motor.cargar(pasos, i => {
      elemento("operacion-motor").textContent = pasos[i].dato;
      elemento("pasos-motor").dataset.paso = String(i);
    });
  }

  function seleccionarLago(id: string) {
    const { pasos, accion, enlace } = flujos[id];
    const practica = elemento<HTMLAnchorElement>("practica-lago");
    practica.textContent = accion;
    practica.href = enlace;
    elemento("origen-lago").textContent = id === "flujo-rollback"
      ? "Simulación de un rechazo a partir de V1. No modifica la captura."
      : "Simulación basada en capturas de DuckDB " + ensayo.duckdb + " y DuckLake 1.1. SQL ilustrativo.";
    lago.cargar(pasos, i => dibujarLago(pasos[i]));
  }

  function opciones(figura: string, seleccionar: (id: string) => void) {
    const botones = [...elemento(figura).querySelectorAll<HTMLButtonElement>(".tec-opciones button")];
    const destino = (b: HTMLButtonElement) => b.id || b.getAttribute("aria-controls")!;
    function activar(elegido: HTMLButtonElement) {
      botones.forEach(b => b.setAttribute("aria-pressed", String(b === elegido)));
      seleccionar(destino(elegido));
    }
    function abrirEnlace() {
      const boton = botones.find(b => "#" + destino(b) === location.hash);
      if (boton) {
        activar(boton);
        elemento(figura).scrollIntoView();
      }
    }
    botones.forEach(b => b.addEventListener("click", () => {
      activar(b);
      history.replaceState(history.state, "", "#" + destino(b));
    }));
    activar(botones[0]);
    window.addEventListener("hashchange", abrirEnlace);
    abrirEnlace();
  }

  opciones("esquema-motor", seleccionarMotor);
  opciones("esquema-lago", seleccionarLago);
}
