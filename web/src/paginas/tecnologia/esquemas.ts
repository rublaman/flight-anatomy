import { trad } from "../../idioma";
import { elemento, nodo } from "../../ui/formato";
import { montarSecuencia, type Paso } from "../../ui/secuencia";
import { resaltarSql } from "../../duckdb/resaltado-sql";
import { minutosHastaDespegue } from "../../vuelos/dl752";
import ensayo from "../../datos/capturas/dl752-ducklake.json";
import "./esquemas.css";

function plan(grupos: boolean): (Paso & { dato: string })[] {
  return [
    { nombre: trad("Parse", "Analizar"), icono: "sql", titulo: trad("What does the SQL ask for?", "¿Qué pide el SQL?"),
      texto: grupos
        ? trad("The parser recognizes SELECT, FROM and GROUP BY. The query asks for a total per store. The next step checks whether the names exist.", "El analizador reconoce SELECT, FROM y GROUP BY. La consulta pide una suma para cada tienda. Todavía falta comprobar que esos nombres existen.")
        : trad("The parser recognizes SELECT, the SUM function and the source table ventas. It builds a tree representing the statement before reading any amounts.", "El analizador reconoce SELECT, la llamada a sum y el origen ventas. Construye un árbol que describe la sentencia. Todavía no ha leído ningún importe."),
      dato: grupos ? trad("Sum importe by tienda", "Sumar importe por tienda") : trad("Sum all amounts", "Sumar todos los importes") },
    { nombre: trad("Bind", "Enlazar"), icono: "unir", titulo: trad("Names and types", "Nombres y tipos"),
      texto: trad("The binder looks up ventas in the DuckDB catalog and resolves the column names. The type of importe determines which version of SUM to use. If a name doesn’t exist, DuckDB reports an error here.", "El enlazador busca ventas en el catálogo de DuckDB y resuelve las columnas. El tipo de importe determina qué variante de sum puede usar. Un nombre inexistente falla aquí."),
      dato: grupos ? trad("tienda VARCHAR · importe INTEGER", "tienda VARCHAR   ·   importe INTEGER") : trad("importe INTEGER · sum(importe) HUGEINT", "importe INTEGER   ·   sum(importe) HUGEINT") },
    { nombre: trad("Optimize", "Optimizar"), icono: "filtro", titulo: trad("Which columns are needed?", "¿Qué columnas hacen falta?"),
      texto: grupos
        ? trad("The plan groups rows by tienda and sums importe. The reader needs both the numeric amounts and the letters identifying each store.", "El plan lógico agrupa por tienda y suma importe. Aunque solo se sumen números, el lector necesita también las letras para distinguir los grupos.")
        : trad("The query asks for one total. The optimizer can skip the unused tienda column.", "El plan lógico pide una sola suma. Al eliminar columnas que no se usan, el optimizador puede dejar tienda fuera de la lectura."),
      dato: grupos ? trad("Scan tienda and importe", "El lector pide tienda e importe") : trad("Scan importe only", "El lector solo pide importe") },
    { nombre: trad("Physical plan", "Plan físico"), icono: "mapa", titulo: trad("Choosing the operators", "Elegir los operadores"),
      texto: grupos
        ? trad("A possible implementation uses a hash table. Each task looks for key A or B and updates its subtotal. The specific plan depends on the data and the engine.", "Una implementación posible usa una tabla hash. Cada tarea busca la clave A o B y actualiza su subtotal. El plan concreto depende de los datos y del motor.")
        : trad("The planner chooses a scan and an ungrouped aggregate. Each task can keep a single running total.", "El planificador elige un lector y un agregado sin grupos. Cada tarea puede mantener un único acumulador mientras procesa los importes."),
      dato: grupos ? trad("Scan → hash aggregation → result", "Lectura → agrupación por hash → salida") : trad("Scan → ungrouped aggregate → result", "Lectura → agregado sin grupos → salida") },
    { nombre: trad("Execute", "Ejecutar"), icono: "tabla", titulo: trad("Two blocks of three rows", "Dos bloques de tres filas"),
      texto: grupos
        ? trad("Each block contains a vector of stores and another of amounts. The first task adds 16 for A and 4 for B. The second adds 8 for A and 5 for B.", "Cada bloque contiene un vector de tiendas y otro de importes. La primera tarea suma 16 para A y 4 para B. La segunda suma 8 para A y 5 para B.")
        : trad("The reader delivers the amounts in vectors. In this example, two tasks process three values each. The first accumulates 20 and the second 13.", "El lector entrega los importes en vectores. En este ejemplo dos tareas procesan tres valores cada una. La primera acumula 20 y la segunda, 13."),
      dato: grupos ? trad("Keys [A, A, B] and [A, B, B]", "Claves [A, A, B] y [A, B, B]") : trad("Vectors [10, 6, 4] and [8, 2, 3]", "Vectores [10, 6, 4] y [8, 2, 3]") },
    { nombre: trad("Combine", "Combinar"), icono: "barras", titulo: grupos ? trad("One row per store", "Una fila por tienda") : trad("One row in total", "Una fila en total"),
      texto: grupos
        ? trad("DuckDB combines the subtotals for each key. Store A accounts for €24 and store B for €9. Together they make €33, the same total as the ungrouped sum.", "El motor reúne los subtotales de cada clave. A aporta 24 € y B aporta 9 €. Juntas dan los mismos 33 € que la suma sin agrupar.")
        : trad("The engine gathers the partial sums into a single row. Switch to \"Sum by store\" to see what happens when each task keeps a subtotal per key.", "El motor reúne las sumas parciales en una sola fila. Cambia a «Suma por tienda» para ver qué ocurre cuando cada tarea conserva un subtotal por clave."),
      dato: grupos ? "A (16 + 8) = 24 €   ·   B (4 + 5) = 9 €" : "20 + 13 = 33 €" },
  ];
}

type Estado = "original" | "pendiente" | "confirmado" | "historico" | "descartado";
type EtapaLago = Paso & { estado: Estado; sql: string };

const leer = (version: number) => `SELECT despegue_us FROM lago.vuelos
  AT (VERSION => ${version})
WHERE dia = DATE '2026-09-25';`;
const lectura: EtapaLago[] = [
  { nombre: trad("Query", "Consulta"), icono: "sql", estado: "confirmado", sql: leer(2), titulo: trad("Read the table in V2", "Leer la tabla en V2"),
    texto: trad("DuckDB recognizes the alias lago. The DuckLake extension locates the September 25 data in the requested snapshot.", "DuckDB reconoce el alias lago. La extensión DuckLake se encarga de localizar los datos del 25 de septiembre en la versión solicitada.") },
  { nombre: "Snapshot", icono: "capas", estado: "confirmado", sql: "SELECT snapshot_id, schema_version\nFROM ducklake_snapshot\nWHERE snapshot_id = 2;", titulo: trad("Set the version", "Fijar la versión"),
    texto: trad("In the SQL catalog, the snapshot identifies the table's state and schema. Changing a time creates a data version without altering the column type.", "En el catálogo SQL, el snapshot identifica el estado de la tabla y su esquema. Cambiar una hora crea una versión de datos sin cambiar el tipo de la columna.") },
  { nombre: trad("Catalog", "Catálogo"), icono: "datos", estado: "confirmado", sql: "SELECT path FROM ducklake_data_file\nWHERE begin_snapshot <= 2\n  AND (end_snapshot IS NULL OR 2 < end_snapshot);", titulo: trad("Locate the files", "Localizar los archivos"),
    texto: trad("In this single-table catalog, the validity interval includes two Parquet files. In a lake with more tables, you also need to filter by table_id.", "En este catálogo de una sola tabla, el intervalo de vigencia incluye dos Parquet. En un lago con más tablas también hay que filtrar por table_id.") },
  { nombre: "Parquet", icono: "archivo", estado: "confirmado", sql: leer(2), titulo: trad("Read the required columns", "Leer las columnas necesarias"),
    texto: trad("The engine needs dia for the filter and despegue_us for the result. Both files contain a row for September 25. Reading them without checking the deletions would give two answers.", "El motor necesita dia para el filtro y despegue_us para la salida. Los dos archivos contienen una fila del día 25. Leerlos sin consultar los borrados daría dos respuestas.") },
  { nombre: trad("Deletions", "Borrados"), icono: "filtro", estado: "confirmado", sql: "SELECT data_file_id, path\nFROM ducklake_delete_file\nWHERE begin_snapshot = 2;", titulo: trad("Exclude the old position", "Excluir la posición antigua"),
    texto: trad("The catalog links the first Parquet data file to a delete file. In this snapshot the reader skips position 1. The September 18 row at position 0 remains visible.", "El catálogo relaciona el primer Parquet con un archivo de borrado. En esta captura, la posición 1 queda excluida. La fila del día 18 en la posición 0 sigue vigente.") },
  { nombre: trad("Result", "Resultado"), icono: "tabla", estado: "confirmado", sql: leer(2), titulo: trad("One takeoff", "Un único despegue"),
    texto: trad("The query returns the 01:58 UTC takeoff. That’s 85 minutes after gate departure at 00:33. Reading V2 doesn’t create a new snapshot.", "Queda la fila de las 01:58 UTC. Desde la salida a las 00:33 transcurren 85 minutos. La consulta solo lee V2, así que no crea otra versión.") },
];

const confirmar: EtapaLago = {
  nombre: "Commit", icono: "guardar", estado: "confirmado", sql: "COMMIT;", titulo: trad("Publish V2", "Publicar V2"),
  texto: trad("The catalog records the second Parquet file and the deletion of the original row in one transaction. New readers can now see V2.", "En este ensayo, el catálogo confirma en una transacción la referencia al segundo Parquet y el borrado de la fila anterior. Los nuevos lectores ya pueden ver V2."),
};

function escritura(rollback: boolean): EtapaLago[] {
  const final = rollback ? "descartado" : "confirmado";
  return [
    { nombre: trad("Start", "Inicio"), icono: "datos", estado: "original", sql: leer(1), titulo: trad("The report starts from V1", "El informe parte de V1"),
      texto: trad("In the test catalog, the latest version is V1. The takeoff at 02:18 UTC gives 105 minutes. A second reader opens a transaction and reads that version.", "En el catálogo de prueba la última versión es V1. El despegue a las 02:18 UTC da 105 minutos. Un segundo lector abre una transacción y lee esa versión.") },
    { nombre: trad("Open", "Abrir"), icono: "sql", estado: "original", sql: "BEGIN TRANSACTION;", titulo: trad("Open a transaction", "Abrir una transacción"),
      texto: trad("The writer groups changes to commit or discard them together. Opening a transaction does not create a new snapshot.", "El escritor agrupa los cambios para confirmarlos o descartarlos juntos. Abrir la transacción no crea un snapshot nuevo.") },
    { nombre: trad("Update", "Corregir"), icono: "reloj", estado: "pendiente", sql: ensayo.cambio, titulo: trad("The writer already sees 85 minutes", "El escritor ya ve 85 minutos"),
      texto: trad("The UPDATE moves takeoff earlier in the test copy. The writer can see the change inside the transaction. Other readers still see 105 minutes in V1.", "El UPDATE adelanta el despegue en la copia. La propia transacción puede leer su cambio. Fuera de ella se siguen viendo los 105 minutos de V1.") },
    { nombre: trad("Validate", "Validar"), icono: "validar", estado: "pendiente", sql: "SELECT count(*) AS viajes\nFROM lago.vuelos\nWHERE dia = DATE '2026-09-25';", titulo: trad("Check before publishing", "Comprobar antes de publicar"),
      texto: rollback
        ? trad("The query returns a count of one. In this simulation, there’s no evidence to support the new time, so the application rejects the change while it can still roll back.", "El recuento da una fila, pero en esta simulación la nueva hora carece de respaldo. La aplicación decide rechazar el cambio. Todavía puede deshacerlo.")
        : trad("The application checks that there is only one trip on Sep 25. In this test, it accepts the change. The extension must also check for incompatible writes.", "La aplicación comprueba que queda un solo viaje del día 25. En esta prueba acepta el cambio. La extensión debe comprobar además si hay escrituras incompatibles.") },
    rollback ? {
      nombre: "Rollback", icono: "historial", estado: final, sql: "ROLLBACK;", titulo: trad("Discard the draft", "Descartar el borrador"),
      texto: trad("ROLLBACK cancels pending changes. The catalog remains at V1 and the correction never appears in a snapshot. This does not imply that physical files are deleted immediately.", "ROLLBACK cancela los cambios pendientes. El catálogo sigue en V1 y la corrección nunca aparece en un snapshot. Esto no implica que se hayan eliminado archivos físicos al instante."),
    } : confirmar,
    { nombre: trad("Readers", "Lectores"), icono: "comparar", estado: final, sql: "SELECT despegue_us FROM lago.vuelos\nWHERE dia = DATE '2026-09-25';",
      titulo: rollback ? trad("V1 remains the latest version", "V1 sigue siendo la última versión") : trad("Two readers, two results", "Dos lectores, dos resultados"),
      texto: rollback
        ? trad("The open transaction and a new query both return 105 minutes. ROLLBACK can’t undo a change that has already been committed.", "Tanto la lectura abierta como una consulta nueva obtienen 105 minutos. Si el cambio ya se hubiera confirmado, ROLLBACK no podría deshacerlo.")
        : trad("The reader that started on V1 keeps seeing 105 minutes until the transaction ends. A new query that doesn’t specify a snapshot reads V2 and returns 85 minutes.", "El lector que ya estaba en V1 conserva sus 105 minutos hasta terminar su transacción. Una nueva consulta sin versión explícita lee V2 y obtiene 85 minutos.") },
  ];
}

const versiones: EtapaLago[] = [
  { nombre: trad("Load", "Carga"), icono: "archivo", estado: "original", sql: ensayo.carga, titulo: trad("The first load creates V1", "La primera carga crea V1"),
    texto: trad("One file holds two flights sorted by date. Positions start at zero, so the September 25 flight is at position 1.", "Un archivo contiene dos vuelos ordenados por fecha. El día 25 ocupa la posición 1, porque las posiciones comienzan en cero.") },
  { nombre: trad("Change", "Cambio"), icono: "reloj", estado: "pendiente", sql: "BEGIN TRANSACTION;\n" + ensayo.cambio, titulo: trad("Correct the takeoff time", "Una fila cambia de hora"),
    texto: trad("The correction affects Sep 25. The row for day 18 keeps its position and values. Only the writer sees the pending change.", "La corrección afecta al día 25. La fila del día 18 conserva su posición y sus valores. Solo el escritor ve el cambio pendiente.") },
  confirmar,
  { nombre: trad("History", "Historial"), icono: "historial", estado: "confirmado", sql: "SELECT snapshot_id, schema_version\nFROM ducklake_snapshots('lago')\nORDER BY snapshot_id;", titulo: trad("Two states of the same lake", "Dos estados del mismo lago"),
    texto: trad("V1 and V2 share the first Parquet file. V2 also references the corrected row and hides the old one. Keeping the history lets you query either version.", "V1 y V2 comparten el primer Parquet. En V2 se añade una referencia a la fila corregida y se oculta la anterior. Conservar el historial permite consultar ambas.") },
  { nombre: trad("Return to V1", "Volver a V1"), icono: "capas", estado: "historico", sql: leer(1), titulo: trad("Retrieve the 105 minutes", "Recuperar los 105 minutos"),
    texto: trad("AT (VERSION => 1) selects the original report’s snapshot. Position 1 is still visible there. V2 remains the latest committed version.", "AT (VERSION => 1) elige la versión del informe. En ella aún no se aplica el borrado de la posición 1. La última versión confirmada sigue siendo V2.") },
  { nombre: trad("Read V2", "Leer V2"), icono: "comparar", estado: "confirmado", sql: leer(2), titulo: trad("The correction remains available", "La corrección sigue disponible"),
    texto: trad("Query V2 again and you’ll get 85 minutes. Reading an earlier version leaves the correction in place and creates no new snapshot. To reproduce the query, keep both data and metadata.", "Al pedir V2 vuelves a obtener 85 minutos. Consultar el pasado no revierte cambios ni publica una tercera versión. Para poder repetirlo hay que conservar los datos y sus metadatos.") },
];

const flujos: Record<string, { pasos: EtapaLago[]; enlace: string; accion: string }> = {
  "flujo-lectura": { pasos: lectura, enlace: "#almacenamiento", accion: trad("Inspect the rows", "Inspeccionar las filas") },
  "flujo-escritura": { pasos: escritura(false), enlace: "#concurrencia", accion: trad("Test simultaneous writes", "Probar escrituras simultáneas") },
  "flujo-versiones": { pasos: versiones, enlace: "../laboratorio/#m4", accion: trad("Compare snapshots in M4", "Comparar snapshots en M4") },
  "flujo-rollback": { pasos: escritura(true), enlace: "../laboratorio/#practicar-cargas", accion: trad("Reject a test batch", "Rechazar un lote de prueba") },
};

const [v1, v2] = ensayo.capturas.map(c => c.filas.find(f => f[2] === "2026-09-25" && !f[4])!);
const original = minutosHastaDespegue(String(v1[3])) + " min";
const cambio = minutosHastaDespegue(String(v2[3])) + " min";

function dibujarLago({ estado, sql, icono }: EtapaLago) {
  const interno = sql.includes("FROM ducklake_") && !sql.includes("ducklake_snapshots(");
  resaltarSql(elemento("operacion-lago"), interno ? trad("-- At the catalog base\n", "-- En la base del catálogo\n") + sql : sql);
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
  const segunda = vigente || historico ? archivo(v2, historico ? trad("Outside of V1", "Fuera de V1") : "")
    : nodo("div", pendiente ? trad("Pending change", "Cambio pendiente") : estado === "descartado" ? trad("Change discarded", "Cambio descartado") : trad("No correction", "Sin corrección"));
  if (pendiente) segunda.append(nodo("b", v2[3] + " UTC"));
  elemento("filas-lago").replaceChildren(archivo(v1, vigente ? trad("Excluded in V2", "Excluida en V2") : ""), segunda);

  function resultado(etiqueta: string, valor: string) {
    const salida = nodo("div");
    salida.append(nodo("span", etiqueta), nodo("strong", valor));
    return salida;
  }
  elemento("lectores-lago").replaceChildren(
    resultado(pendiente ? trad("Writer", "Escritor") : trad("Read in V1", "Lectura en V1"), pendiente ? cambio : original),
    resultado(vigente || historico ? trad("Latest version · V2", "Última versión · V2") : trad("Another reader · V1", "Otro lector · V1"), vigente || historico ? cambio : original));
}

export function montarEsquemas() {
  const motor = montarSecuencia(elemento("pasos-motor"), trad("Execution in DuckDB", "Ejecución en DuckDB"));
  const lago = montarSecuencia(elemento("pasos-lago"), trad("Operation in DuckLake", "Operación en DuckLake"));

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
      ? trad("Simulated rejection starting from V1. The recorded results stay the same.", "Simulación de un rechazo a partir de V1. No modifica la captura.")
      : trad("Simulation based on results recorded with DuckDB ", "Simulación basada en capturas de DuckDB ") + ensayo.duckdb + trad(" and DuckLake 1.1. The SQL illustrates each step.", " y DuckLake 1.1. SQL ilustrativo.");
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
