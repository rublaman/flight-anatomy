import { trad } from "../idioma";
export const leerCsv = "read_csv('salidas.csv', header = true)";
const leerCsvComoTexto = "read_csv('salidas.csv', header = true, all_varchar = true)";
const salidasConError = `id,mes,vuelo,minutos
1,2026-09,DL752,10
2,2026-09,DL810,sin dato
3,2026-09,DL752,6`;

type Reto = {
  titulo: string;
  operacion: string;
  proceso: string;
  objetivo: string;
  pista: string;
  lecturaInicial: string;
  aviso?: string;
  inicio: string;
  solucion: string;
  columnas: string[];
  esperado: (string | number)[][];
  explicacion: string;
  csv?: string;
};

const revisarCantidades = `WITH revisadas AS (
  SELECT id, minutos AS texto_original,
         TRY_CAST(minutos AS INTEGER) AS cantidad
  FROM ${leerCsvComoTexto}
)
SELECT id, texto_original
FROM revisadas`;
const cargarLimpias = `CREATE OR REPLACE TEMP TABLE salidas_limpias AS
WITH revisadas AS (
  SELECT CAST(id AS INTEGER) AS id, mes, vuelo,
         TRY_CAST(minutos AS INTEGER) AS minutos
  FROM ${leerCsvComoTexto}
)
SELECT * FROM revisadas`;
const leerLimpias = "SELECT id, minutos FROM salidas_limpias ORDER BY id;";
const totalesPorVuelo = `SELECT vuelo, sum(minutos) AS total\nFROM ${leerCsv}\nGROUP BY vuelo;`;
const recuentoPorId = `SELECT id, count(*) AS filas\nFROM ${leerCsv}\nGROUP BY id`;

export const retos: Reto[] = [
  {
    titulo: trad("Filter departures for DL752", "Filtrar las salidas del DL752"),
    operacion: trad("Filter", "Filtrar"),
    proceso: trad("Select rows by flight number before displaying their minutes. Two departures can share a flight number and have different identifiers.", "Elige las filas por número de vuelo antes de mostrar sus minutos. Dos salidas pueden compartir vuelo y tener identificadores distintos."),
    lecturaInicial: trad("You see three rows because you only selected columns. Check the CSV to find which ID belongs to DL810. What condition would exclude that trip?", "Ves tres filas porque solo has elegido columnas. Busca en el CSV qué ID pertenece al DL810. ¿Qué condición dejaría fuera ese viaje?"),
    objetivo: trad("The file mixes two flight numbers. Keep only departures for DL752 to avoid adding minutes from DL810. Return the ID of each departure (`id`) and its `minutos`.", "El archivo mezcla dos números de vuelo. Conserva solo las salidas del DL752 para no sumar minutos del DL810. Devuelve el identificador de cada salida (`id`) y sus `minutos`."),
    pista: trad("To select rows, add `WHERE vuelo = 'DL752'` after `FROM`. `SELECT` already chooses the columns.", "Para elegir filas, añade `WHERE vuelo = 'DL752'` después de `FROM`. `SELECT` ya elige las columnas."),
    inicio: `SELECT id, minutos\nFROM ${leerCsv};`,
    solucion: `SELECT id, minutos\nFROM ${leerCsv}\nWHERE vuelo = 'DL752';`,
    columnas: ["id", "minutos"],
    esperado: [[1, 10], [3, 6]],
    explicacion: trad("IDs 1 and 3 are the two DL752 departures. The filter excludes the 4 minutes from ID 2. The CSV retains the three rows.", "Los ID 1 y 3 son las dos salidas del DL752. El filtro deja fuera los 4 minutos del ID 2. El CSV conserva las tres filas."),
  },
  {
    titulo: trad("Sum minutes by flight number", "Sumar minutos por vuelo"),
    operacion: trad("Group by", "Agrupar"),
    proceso: trad("DuckDB keeps a running total for each flight number. Each group produces one row.", "Las salidas con la misma clave aportan minutos al mismo acumulador. Cada clave produce una fila."),
    lecturaInicial: trad("DL752 appears twice, once per departure. Group rows that share the flight number and sum their minutes within each group.", "El DL752 aparece dos veces, una por salida. Agrupa las filas que comparten el número de vuelo y suma sus minutos dentro de cada grupo."),
    objetivo: trad("To compare total ground time, switch from one row per departure to one row per flight number. Return `vuelo` and the sum of its `minutos`.", "Para comparar el tiempo acumulado en tierra, pasa de una fila por salida a una por número de vuelo. Devuelve `vuelo` y la suma de sus `minutos`."),
    pista: trad("Use `GROUP BY vuelo` and request `SUM(minutos)` in `SELECT` to get a total for each group.", "Agrupa con `GROUP BY vuelo` y pide `SUM(minutos)` en `SELECT` para obtener un total de cada grupo."),
    inicio: `SELECT vuelo, minutos\nFROM ${leerCsv};`,
    solucion: `SELECT vuelo, sum(minutos) AS total_minutos\nFROM ${leerCsv}\nGROUP BY vuelo;`,
    columnas: ["vuelo", "total_minutos"],
    esperado: [["DL752", 16], ["DL810", 4]],
    explicacion: trad("GROUP BY and SUM give one total per flight number. DL752 accounts for 16 minutes and DL810 for 4.", "GROUP BY y SUM convierten el detalle de salidas en un total por vuelo. Aquí, DL752 suma 16 y DL810 suma 4."),
  },
  {
    titulo: trad("Detect an invalid duration", "Detectar una duración inválida"),
    operacion: trad("Convert", "Convertir"),
    proceso: trad("Keep the original text and try converting a copy to a number. Find the failed conversions and inspect the original values.", "Conserva el texto y convierte una copia a número. Localiza las conversiones sin valor y recupera el original para investigarlo."),
    lecturaInicial: trad("The first part, revisadas, tries to convert each text value to a number. The final query shows all three original rows. Filter those rows by the conversion result, even though it isn’t displayed.", "La primera parte, revisadas, intenta convertir cada texto en un número. La última muestra las tres filas originales. Filtra esa última parte por el resultado de la conversión, aunque no se vea en la tabla."),
    aviso: trad("Preserve the input text. If you only store the conversion result, an invalid value might appear as a missing value.", "Conserva el texto de entrada. Si solo guardas el resultado de la conversión, un valor inválido puede parecer un dato ausente."),
    objetivo: trad("Now the CSV contains \"sin dato\". `TRY_CAST` attempts to convert each text to an integer and returns `NULL` if it fails. Locate that row before summing. Return its `id` and `texto_original` so you can correct it.", "Ahora el CSV contiene «sin dato». `TRY_CAST` intenta convertir cada texto en un número entero y devuelve `NULL` si falla. Localiza esa fila antes de sumar. Devuelve su `id` y su `texto_original` para poder corregirla."),
    pista: trad("`TRY_CAST` attempts to convert the text to an integer. If it fails, `cantidad` remains null (`NULL`). Add `WHERE cantidad IS NULL` to the last query.", "`TRY_CAST` intenta convertir el texto a entero. Si falla, `cantidad` queda sin valor (`NULL`). Añade `WHERE cantidad IS NULL` a la última consulta."),
    inicio: revisarCantidades + ";",
    solucion: revisarCantidades + "\nWHERE cantidad IS NULL;",
    columnas: ["id", "texto_original"],
    esperado: [["2", trad("sin dato", "sin dato")]],
    explicacion: trad("The row for ID 2 keeps its original value, “sin dato”. You can log the rejected row and investigate what needs correcting in the source.", "La salida 2 conserva su valor original, «sin dato». Así puedes registrar la fila rechazada y averiguar qué corregir en el origen."),
    csv: salidasConError,
  },
  {
    titulo: trad("Load the valid departures", "Cargar las salidas válidas"),
    operacion: trad("Validate", "Validar"),
    proceso: trad("Verify the minutes before saving each row into the temporary table. Another query will read that table during the same session.", "Comprueba los minutos antes de guardar cada fila en la tabla temporal. Otra consulta leerá esa tabla en la misma sesión."),
    lecturaInicial: trad("The temporary table still includes ID 2 with a missing duration. Filter the rows before the first semicolon, when you create the table. That excludes the row from later queries too.", "La fila del ID 2 ha entrado con los minutos vacíos. Filtra al crear la tabla, antes del primer punto y coma. Así la fila también quedará fuera de las consultas posteriores."),
    objetivo: trad("The CSV again contains \"sin dato\". `CREATE OR REPLACE TEMP TABLE` creates or replaces a temporary table with the result of the query that follows `AS`. Save only rows with known minutes into `salidas_limpias`. This temporary table serves to repeat the calculation during this session. Return `id` and `minutos`.", "El CSV vuelve a contener «sin dato». `CREATE OR REPLACE TEMP TABLE` crea o sustituye una tabla temporal con el resultado de la consulta que sigue a `AS`. Guarda en `salidas_limpias` solo las filas con minutos conocidos. Esa tabla temporal sirve para repetir el cálculo durante esta sesión. Devuelve `id` y `minutos`."),
    pista: trad("The first statement already converts the quantities. Add `WHERE minutos IS NOT NULL` before its semicolon. The final `SELECT` reads the table you just created.", "La primera sentencia ya convierte las cantidades. Añade `WHERE minutos IS NOT NULL` antes de su punto y coma. El último `SELECT` lee la tabla que acabas de crear."),
    inicio: cargarLimpias + ";\n\n" + leerLimpias,
    solucion: cargarLimpias + "\nWHERE minutos IS NOT NULL;\n\n" + leerLimpias,
    columnas: ["id", "minutos"],
    esperado: [[1, 10], [3, 6]],
    explicacion: trad("IDs 1 and 3 contribute 10 and 6 minutes. ID 2 stays in the CSV for review. Check that you applied the filter when creating the table. This exercise checks only the final result.", "Los ID 1 y 3 aportan 10 y 6 minutos. El ID 2 queda pendiente de revisión en el CSV. Comprueba que el filtro esté en la creación de la tabla, porque aquí solo se verifica el resultado final."),
    csv: salidasConError,
  },
  {
    titulo: trad("Join departures and costs", "Cruzar salidas y costes"),
    operacion: trad("Join", "Unir"),
    proceso: trad("Match each departure to its rate, multiply the minutes by that rate and add up the costs by flight number.", "Empareja cada salida con su tarifa, multiplica los minutos por el coste y acumula esos importes por vuelo."),
    lecturaInicial: trad("You’ve calculated a cost for each departure. The amounts of 20 and 12 belong to the same flight number. How can you combine them without mixing rates?", "Ya tienes el importe de cada salida. Los importes de 20 y 12 pertenecen al mismo vuelo. ¿Cómo puedes reunirlos en una sola fila sin mezclar las tarifas?"),
    aviso: trad("Check that each flight number has just one rate. Two matching rates would count each departure twice.", "Comprueba que cada vuelo tenga una sola tarifa. Dos tarifas para la misma clave duplicarían el coste de sus salidas."),
    objetivo: trad("In this example, a minute on the ground costs €2 for DL752 and €5 for DL810. `VALUES` defines the two rates. `JOIN` matches each departure to its rate using the flight number specified in `ON`. Return `vuelo` and the total cost, `importe`, for each flight number.", "Cada minuto en tierra cuesta 2 € para el DL752 y 5 € para el DL810 en este ejemplo ficticio. `VALUES` define las dos tarifas. `JOIN` une cada salida con su tarifa cuando el número de vuelo coincide, como indica `ON`. Devuelve `vuelo` e `importe` total por vuelo."),
    pista: trad("`JOIN` already matches each departure to its rate. Sum the products `minutos * coste` and group by `salidas.vuelo`.", "`JOIN` ya asocia el coste por minuto a cada salida. Suma `minutos * coste` y agrupa por `salidas.vuelo`."),
    inicio: `WITH costes(vuelo, coste) AS (\n  VALUES ('DL752', 2), ('DL810', 5)\n)\nSELECT salidas.vuelo, minutos * coste AS importe\nFROM ${leerCsv} AS salidas\nJOIN costes ON salidas.vuelo = costes.vuelo;`,
    solucion: `WITH costes(vuelo, coste) AS (\n  VALUES ('DL752', 2), ('DL810', 5)\n)\nSELECT salidas.vuelo, sum(minutos * coste) AS importe\nFROM ${leerCsv} AS salidas\nJOIN costes ON salidas.vuelo = costes.vuelo\nGROUP BY salidas.vuelo;`,
    columnas: ["vuelo", "importe"],
    esperado: [["DL752", 32], ["DL810", 20]],
    explicacion: trad("For DL752, 10 × 2 and 6 × 2 add up to €32. DL810 has one departure of 4 minutes at €5 per minute, for a total of €20.", "Para el DL752 se suman 10 × 2 y 6 × 2, en total 32 €. El DL810 solo tiene una salida de 4 minutos a 5 € por minuto, en total 20 €."),
  },
  {
    titulo: trad("Filter a newly written Parquet file", "Filtrar un Parquet recién escrito"),
    operacion: trad("Copy", "Copiar"),
    proceso: trad("Save all the rows to Parquet first. Choose columns and filter rows when you read the copy.", "Primero guarda todas las filas en Parquet. El filtro y la selección de columnas pertenecen a la lectura de la copia."),
    lecturaInicial: trad("The file contains three departures and four columns. Change only the final query. Return two columns and include the departure that took exactly 6 minutes.", "La copia conserva tres salidas y cuatro columnas. Cambia solo la lectura final. Necesitas dos columnas y un límite que incluya también la salida de exactamente 6 minutos."),
    objetivo: trad("`COPY` saves the three departures into a Parquet file organized by columns. To review waits of 6 minutes or more, read only `vuelo` and `minutos` from that copy.", "`COPY` guarda las tres salidas en un archivo Parquet, organizado por columnas. Para revisar las esperas de 6 minutos o más, lee de esa copia solo `vuelo` y `minutos`."),
    pista: trad("`COPY` already prepares the file. In the final `SELECT`, replace `*` with the two requested columns and add `WHERE minutos >= 6`.", "`COPY` ya prepara el archivo. En el último `SELECT`, sustituye `*` por las dos columnas pedidas y añade `WHERE minutos >= 6`."),
    inicio: `COPY (SELECT * FROM ${leerCsv})\nTO 'salidas.parquet' (FORMAT PARQUET);\n\nSELECT * FROM read_parquet('salidas.parquet');`,
    solucion: `COPY (SELECT * FROM ${leerCsv})\nTO 'salidas.parquet' (FORMAT PARQUET);\n\nSELECT vuelo, minutos\nFROM read_parquet('salidas.parquet')\nWHERE minutos >= 6;`,
    columnas: ["vuelo", "minutos"],
    esperado: [["DL752", 10], ["DL752", 6]],
    explicacion: trad("The query returns the 10- and 6-minute departures. The 4-minute departure stays in the file. Using > instead of >= would also exclude the 6-minute departure.", "Quedan las salidas de 10 y 6 minutos. La de 4 sigue en el archivo. Usar > en lugar de >= también habría excluido la de 6."),
  },
  {
    titulo: trad("Compare the total and the average", "Comparar el total y la media"),
    operacion: trad("Summarize", "Resumir"),
    proceso: trad("Group departures by flight number. Calculate the total minutes for each group and the average per departure.", "Forma un grupo por vuelo y calcula dos medidas sobre sus minutos. El total acumula los valores y la media los reparte entre las mediciones."),
    lecturaInicial: trad("You already have one row per flight with its sum. Add a third column. Keep the groups and add the average to the SELECT, separated from the total by a comma.", "Ya tienes una fila por vuelo y su suma. Falta una tercera columna. Mantén los grupos y añade la media al SELECT, separada del total por una coma."),
    objetivo: trad("Does a higher total mean each departure took longer? Divide the total minutes for each flight number by its departure count to find the average. Return `vuelo`, `total`, and `media` in that order.", "¿Un total mayor implica que cada salida tardó tanto? Calcula también la media, los minutos acumulados divididos entre las salidas de cada vuelo. Devuelve `vuelo`, `total` y `media`, en ese orden."),
    pista: trad("The query already calculates `SUM(minutos)` per flight. Add `AVG(minutos)` to the list of columns.", "La consulta ya calcula `SUM(minutos)` por vuelo. Añade `AVG(minutos)` a la lista de columnas."),
    inicio: totalesPorVuelo,
    solucion: totalesPorVuelo.replace("AS total", "AS total, avg(minutos) AS media"),
    columnas: ["vuelo", "total", "media"],
    esperado: [["DL752", 16, 8], ["DL810", 4, 4]],
    explicacion: trad("DL752 totals 16 minutes across two departures, an average of 8. DL810 has a single departure, so its total and average are the same.", "El DL752 acumula 16 minutos en dos salidas, con una media de 8. El DL810 tiene una sola salida, así que su total y su media coinciden."),
  },
  {
    titulo: trad("Distinguish zero from missing data", "Distinguir un cero de un dato ausente"),
    operacion: trad("Count", "Contar"),
    proceso: trad("Compare the row count with the number of non-NULL values. A measured zero counts.", "Compara el recuento de filas con el de valores presentes. Un cero sí aporta una medición."),
    lecturaInicial: trad("The number 3 counts trips, even if duration is missing. Keep that count and add another count in the same row for known minutes.", "La cifra 3 cuenta viajes, aunque falte la duración. Conserva esa cifra y añade otro recuento en la misma fila para los minutos conocidos."),
    aviso: trad("Zero is a valid measurement. Replacing missing durations with zero changes the average.", "Cero es una medición válida. Sustituir un dato ausente por cero cambia la media de los tiempos."),
    objetivo: trad("How many departures contribute to the average? Return one row with the total number of departures (`filas`) and the number of known durations (`medidas`). Compare the zero with the empty field.", "Para saber cuántas salidas sirven para calcular la media, devuelve en una sola fila dos cifras, el número de viajes (`filas`) y el de duraciones conocidas (`medidas`). Fíjate en el cero y en la celda vacía."),
    pista: trad("`COUNT(*)` counts all rows. Use `COUNT(minutos)` to count those with a duration, including zero.", "`COUNT(*)` cuenta todas las filas. Usa `COUNT(minutos)` para contar las que tienen una duración, incluido el cero."),
    inicio: `SELECT count(*) AS filas\nFROM ${leerCsv};`,
    solucion: `SELECT count(*) AS filas, count(minutos) AS medidas\nFROM ${leerCsv};`,
    columnas: ["filas", "medidas"],
    esperado: [[3, 2]],
    explicacion: trad("There are three departures and two measurements. Zero is a measured value. The empty field is read as NULL and is excluded from COUNT(minutos).", "Hay tres salidas y dos mediciones. Cero es un valor medido. El campo vacío se lee como NULL y queda fuera de COUNT(minutos)."),
    csv: "id,mes,vuelo,minutos\n1,2026-09,DL752,0\n2,2026-09,DL810,\n3,2026-09,DL752,6",
  },
  {
    titulo: trad("Find repeated identifiers", "Encontrar identificadores repetidos"),
    operacion: trad("Detect", "Detectar"),
    proceso: trad("Group by identifier and count rows per group. Then keep only groups with more than one occurrence.", "Agrupa por identificador y cuenta las filas por grupo. Después conserva solo los grupos con más de una aparición."),
    lecturaInicial: trad("You see one row per ID, even for those appearing only once. Filter after counting to keep only groups whose count exceeds one.", "Ves una fila por ID, incluso para los que aparecen una sola vez. Filtra después de contar para conservar únicamente los grupos cuyo recuento supere uno."),
    aviso: trad("Don't discard a row just because its ID repeats. Compare the minutes of both departures before choosing one version.", "No descartes una fila solo porque su ID se repite. Compara los minutos de ambas salidas antes de elegir una versión."),
    objetivo: trad("Each ID should identify a single departure. A duplicate could make you count the same departure twice. Return each repeated `id` and its row count, `filas`, in that order.", "Cada ID debería identificar una sola salida. Si se repite, podrías sumar dos veces el mismo viaje. Devuelve los `id` repetidos y cuántas `filas` tiene cada uno, en ese orden."),
    pista: trad("`WHERE` filters rows before grouping. `HAVING` filters groups after counting. Add `HAVING count(*) > 1` after `GROUP BY id`.", "`WHERE` filtra filas antes de agrupar. `HAVING` filtra grupos después de contarlos. Añade `HAVING count(*) > 1` después de `GROUP BY id`."),
    inicio: recuentoPorId + ";",
    solucion: recuentoPorId + "\nHAVING count(*) > 1;",
    columnas: ["id", "filas"],
    esperado: [[1, 2]],
    explicacion: trad("ID 1 appears twice. The count reveals the duplicate. Look at the CSV and you’ll see two different durations, 10 and 14 minutes. The query can’t tell you which one is right.", "El ID 1 aparece dos veces. El recuento detecta la repetición. Al mirar el CSV descubres el conflicto entre 10 y 14 minutos. La consulta no decide cuál es correcto."),
    csv: "id,mes,vuelo,minutos\n1,2026-09,DL752,10\n2,2026-09,DL810,4\n1,2026-09,DL752,14",
  },
];
