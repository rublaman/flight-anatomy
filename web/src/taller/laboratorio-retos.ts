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
    titulo: "Filtrar las salidas del DL752",
    operacion: "Filtrar",
    proceso: "Elige las filas por número de vuelo antes de mostrar sus minutos. Dos salidas pueden compartir vuelo y tener identificadores distintos.",
    lecturaInicial: "Ves tres filas porque solo has elegido columnas. Busca en el CSV qué ID pertenece al DL810. ¿Qué condición dejaría fuera ese viaje?",
    objetivo: "El archivo mezcla dos números de vuelo. Conserva solo las salidas del DL752 para no sumar minutos del DL810. Devuelve el identificador de cada salida (`id`) y sus `minutos`.",
    pista: "Para elegir filas, añade `WHERE vuelo = 'DL752'` después de `FROM`. `SELECT` ya elige las columnas.",
    inicio: `SELECT id, minutos\nFROM ${leerCsv};`,
    solucion: `SELECT id, minutos\nFROM ${leerCsv}\nWHERE vuelo = 'DL752';`,
    columnas: ["id", "minutos"],
    esperado: [[1, 10], [3, 6]],
    explicacion: "Los ID 1 y 3 son las dos salidas del DL752. El filtro deja fuera los 4 minutos del ID 2. El CSV conserva las tres filas.",
  },
  {
    titulo: "Sumar minutos por vuelo",
    operacion: "Agrupar",
    proceso: "Las salidas con la misma clave aportan minutos al mismo acumulador. Cada clave produce una fila.",
    lecturaInicial: "El DL752 aparece dos veces, una por salida. Agrupa las filas que comparten el número de vuelo y suma sus minutos dentro de cada grupo.",
    objetivo: "Para comparar el tiempo acumulado en tierra, pasa de una fila por salida a una por número de vuelo. Devuelve `vuelo` y la suma de sus `minutos`.",
    pista: "Agrupa con `GROUP BY vuelo` y pide `SUM(minutos)` en `SELECT` para obtener un total de cada grupo.",
    inicio: `SELECT vuelo, minutos\nFROM ${leerCsv};`,
    solucion: `SELECT vuelo, sum(minutos) AS total_minutos\nFROM ${leerCsv}\nGROUP BY vuelo;`,
    columnas: ["vuelo", "total_minutos"],
    esperado: [["DL752", 16], ["DL810", 4]],
    explicacion: "GROUP BY y SUM convierten el detalle de salidas en un total por vuelo. Aquí, DL752 suma 16 y DL810 suma 4.",
  },
  {
    titulo: "Detectar una duración inválida",
    operacion: "Convertir",
    proceso: "Conserva el texto y convierte una copia a número. Localiza las conversiones sin valor y recupera el original para investigarlo.",
    lecturaInicial: "La primera parte, revisadas, intenta convertir cada texto en un número. La última muestra las tres filas originales. Filtra esa última parte por el resultado de la conversión, aunque no se vea en la tabla.",
    aviso: "Conserva el texto de entrada. Si solo guardas el resultado de la conversión, un valor inválido puede parecer un dato ausente.",
    objetivo: "Ahora el CSV contiene «sin dato». `TRY_CAST` intenta convertir cada texto en un número entero y devuelve `NULL` si falla. Localiza esa fila antes de sumar. Devuelve su `id` y su `texto_original` para poder corregirla.",
    pista: "`TRY_CAST` intenta convertir el texto a entero. Si falla, `cantidad` queda sin valor (`NULL`). Añade `WHERE cantidad IS NULL` a la última consulta.",
    inicio: revisarCantidades + ";",
    solucion: revisarCantidades + "\nWHERE cantidad IS NULL;",
    columnas: ["id", "texto_original"],
    esperado: [["2", "sin dato"]],
    explicacion: "La salida 2 conserva su valor original, «sin dato». Así puedes registrar la fila rechazada y averiguar qué corregir en el origen.",
    csv: salidasConError,
  },
  {
    titulo: "Cargar las salidas válidas",
    operacion: "Validar",
    proceso: "Comprueba los minutos antes de guardar cada fila en la tabla temporal. Otra consulta leerá esa tabla en la misma sesión.",
    lecturaInicial: "La fila del ID 2 ha entrado con los minutos vacíos. Filtra al crear la tabla, antes del primer punto y coma. Así la fila también quedará fuera de las consultas posteriores.",
    objetivo: "El CSV vuelve a contener «sin dato». `CREATE OR REPLACE TEMP TABLE` crea o sustituye una tabla temporal con el resultado de la consulta que sigue a `AS`. Guarda en `salidas_limpias` solo las filas con minutos conocidos. Esa tabla temporal sirve para repetir el cálculo durante esta sesión. Devuelve `id` y `minutos`.",
    pista: "La primera sentencia ya convierte las cantidades. Añade `WHERE minutos IS NOT NULL` antes de su punto y coma. El último `SELECT` lee la tabla que acabas de crear.",
    inicio: cargarLimpias + ";\n\n" + leerLimpias,
    solucion: cargarLimpias + "\nWHERE minutos IS NOT NULL;\n\n" + leerLimpias,
    columnas: ["id", "minutos"],
    esperado: [[1, 10], [3, 6]],
    explicacion: "Los ID 1 y 3 aportan 10 y 6 minutos. El ID 2 queda pendiente de revisión en el CSV. Comprueba que el filtro esté en la creación de la tabla, porque aquí solo se verifica el resultado final.",
    csv: salidasConError,
  },
  {
    titulo: "Cruzar salidas y costes",
    operacion: "Unir",
    proceso: "Empareja cada salida con su tarifa, multiplica los minutos por el coste y acumula esos importes por vuelo.",
    lecturaInicial: "Ya tienes el importe de cada salida. Los importes de 20 y 12 pertenecen al mismo vuelo. ¿Cómo puedes reunirlos en una sola fila sin mezclar las tarifas?",
    aviso: "Comprueba que cada vuelo tenga una sola tarifa. Dos tarifas para la misma clave duplicarían el coste de sus salidas.",
    objetivo: "Cada minuto en tierra cuesta 2 € para el DL752 y 5 € para el DL810 en este ejemplo ficticio. `VALUES` define las dos tarifas. `JOIN` une cada salida con su tarifa cuando el número de vuelo coincide, como indica `ON`. Devuelve `vuelo` e `importe` total por vuelo.",
    pista: "`JOIN` ya asocia el coste por minuto a cada salida. Suma `minutos * coste` y agrupa por `salidas.vuelo`.",
    inicio: `WITH costes(vuelo, coste) AS (\n  VALUES ('DL752', 2), ('DL810', 5)\n)\nSELECT salidas.vuelo, minutos * coste AS importe\nFROM ${leerCsv} AS salidas\nJOIN costes ON salidas.vuelo = costes.vuelo;`,
    solucion: `WITH costes(vuelo, coste) AS (\n  VALUES ('DL752', 2), ('DL810', 5)\n)\nSELECT salidas.vuelo, sum(minutos * coste) AS importe\nFROM ${leerCsv} AS salidas\nJOIN costes ON salidas.vuelo = costes.vuelo\nGROUP BY salidas.vuelo;`,
    columnas: ["vuelo", "importe"],
    esperado: [["DL752", 32], ["DL810", 20]],
    explicacion: "Para el DL752 se suman 10 × 2 y 6 × 2, en total 32 €. El DL810 solo tiene una salida de 4 minutos a 5 € por minuto, en total 20 €.",
  },
  {
    titulo: "Filtrar un Parquet recién escrito",
    operacion: "Copiar",
    proceso: "Primero guarda todas las filas en Parquet. El filtro y la selección de columnas pertenecen a la lectura de la copia.",
    lecturaInicial: "La copia conserva tres salidas y cuatro columnas. Cambia solo la lectura final. Necesitas dos columnas y un límite que incluya también la salida de exactamente 6 minutos.",
    objetivo: "`COPY` guarda las tres salidas en un archivo Parquet, organizado por columnas. Para revisar las esperas de 6 minutos o más, lee de esa copia solo `vuelo` y `minutos`.",
    pista: "`COPY` ya prepara el archivo. En el último `SELECT`, sustituye `*` por las dos columnas pedidas y añade `WHERE minutos >= 6`.",
    inicio: `COPY (SELECT * FROM ${leerCsv})\nTO 'salidas.parquet' (FORMAT PARQUET);\n\nSELECT * FROM read_parquet('salidas.parquet');`,
    solucion: `COPY (SELECT * FROM ${leerCsv})\nTO 'salidas.parquet' (FORMAT PARQUET);\n\nSELECT vuelo, minutos\nFROM read_parquet('salidas.parquet')\nWHERE minutos >= 6;`,
    columnas: ["vuelo", "minutos"],
    esperado: [["DL752", 10], ["DL752", 6]],
    explicacion: "Quedan las salidas de 10 y 6 minutos. La de 4 sigue en el archivo. Usar > en lugar de >= también habría excluido la de 6.",
  },
  {
    titulo: "Comparar el total y la media",
    operacion: "Resumir",
    proceso: "Forma un grupo por vuelo y calcula dos medidas sobre sus minutos. El total acumula los valores y la media los reparte entre las mediciones.",
    lecturaInicial: "Ya tienes una fila por vuelo y su suma. Falta una tercera columna. Mantén los grupos y añade la media al SELECT, separada del total por una coma.",
    objetivo: "¿Un total mayor implica que cada salida tardó tanto? Calcula también la media, los minutos acumulados divididos entre las salidas de cada vuelo. Devuelve `vuelo`, `total` y `media`, en ese orden.",
    pista: "La consulta ya calcula `SUM(minutos)` por vuelo. Añade `AVG(minutos)` a la lista de columnas.",
    inicio: totalesPorVuelo,
    solucion: totalesPorVuelo.replace("AS total", "AS total, avg(minutos) AS media"),
    columnas: ["vuelo", "total", "media"],
    esperado: [["DL752", 16, 8], ["DL810", 4, 4]],
    explicacion: "El DL752 acumula 16 minutos en dos salidas, con una media de 8. El DL810 tiene una sola salida, así que su total y su media coinciden.",
  },
  {
    titulo: "Distinguir un cero de un dato ausente",
    operacion: "Contar",
    proceso: "Compara el recuento de filas con el de valores presentes. Un cero sí aporta una medición.",
    lecturaInicial: "La cifra 3 cuenta viajes, aunque falte la duración. Conserva esa cifra y añade otro recuento en la misma fila para los minutos conocidos.",
    aviso: "Cero es una medición válida. Sustituir un dato ausente por cero cambia la media de los tiempos.",
    objetivo: "Para saber cuántas salidas sirven para calcular la media, devuelve en una sola fila dos cifras, el número de viajes (`filas`) y el de duraciones conocidas (`medidas`). Fíjate en el cero y en la celda vacía.",
    pista: "`COUNT(*)` cuenta todas las filas. Usa `COUNT(minutos)` para contar las que tienen una duración, incluido el cero.",
    inicio: `SELECT count(*) AS filas\nFROM ${leerCsv};`,
    solucion: `SELECT count(*) AS filas, count(minutos) AS medidas\nFROM ${leerCsv};`,
    columnas: ["filas", "medidas"],
    esperado: [[3, 2]],
    explicacion: "Hay tres salidas y dos mediciones. Cero es un valor medido. El campo vacío se lee como NULL y queda fuera de COUNT(minutos).",
    csv: "id,mes,vuelo,minutos\n1,2026-09,DL752,0\n2,2026-09,DL810,\n3,2026-09,DL752,6",
  },
  {
    titulo: "Encontrar identificadores repetidos",
    operacion: "Detectar",
    proceso: "Agrupa por identificador y cuenta las filas por grupo. Después conserva solo los grupos con más de una aparición.",
    lecturaInicial: "Ves una fila por ID, incluso para los que aparecen una sola vez. Filtra después de contar para conservar únicamente los grupos cuyo recuento supere uno.",
    aviso: "No descartes una fila solo porque su ID se repite. Compara los minutos de ambas salidas antes de elegir una versión.",
    objetivo: "Cada ID debería identificar una sola salida. Si se repite, podrías sumar dos veces el mismo viaje. Devuelve los `id` repetidos y cuántas `filas` tiene cada uno, en ese orden.",
    pista: "`WHERE` filtra filas antes de agrupar. `HAVING` filtra grupos después de contarlos. Añade `HAVING count(*) > 1` después de `GROUP BY id`.",
    inicio: recuentoPorId + ";",
    solucion: recuentoPorId + "\nHAVING count(*) > 1;",
    columnas: ["id", "filas"],
    esperado: [[1, 2]],
    explicacion: "El ID 1 aparece dos veces. El recuento detecta la repetición. Al mirar el CSV descubres el conflicto entre 10 y 14 minutos. La consulta no decide cuál es correcto.",
    csv: "id,mes,vuelo,minutos\n1,2026-09,DL752,10\n2,2026-09,DL810,4\n1,2026-09,DL752,14",
  },
];
