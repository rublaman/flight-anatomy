# Qué aprovechar de las ocho fuentes sobre DuckDB y DuckLake

[Fases del rediseño](plan-aprendizaje-duckdb-ducklake.md#secuencia-de-trabajo-y-aceptación) · [Prácticas y respuestas](practicas-duckdb-ducklake.md)

## Qué fuente citar junto a cada ejemplo

Las ocho lecturas de esta revisión inspiran las explicaciones de ingeniería. Para justificar los tiempos de un avión, el lector necesita llegar desde la cifra a las observaciones que se usaron. En la web, situar cada referencia donde permite comprobar una afirmación.

| Afirmación en pantalla | Referencia que la justifica | Qué enseñar primero |
| --- | --- | --- |
| «El DL752 del 25 tardó 105 min en despegar» | [Campos y reglas BTS](architecture.md#bts-y-husos-horarios) y [entrega de septiembre](../web/public/datos/manifest.json) | Las dos horas de JFK y su resta. Desde el taller, identificar [el extracto UTC](../web/src/dl752.csv) y enlazar con los hitos mensuales. |
| «Había rachas de 38 kt» | [Observación de IEM y criterio de asociación](architecture.md#metar) | Estación, hora del informe, hora del despegue y tiempo entre ambos. |
| «Unos 55 min quedaron sin clasificar» | [Trazas de adsb.lol y reglas de estimación](architecture.md#detalle-ads-b) | Reparto de los 105 min, límites de la cobertura y atribución ODbL 1.0. |
| «La suma cambió de 16 a 20» | [Muestra ficticia y corrección](practicas-duckdb-ducklake.md#1-sesión) | Las dos filas de DL752 y la celda modificada. |
| «Una versión anterior sigue mostrando 10» | [Captura del laboratorio](../web/src/laboratorio-ducklake.json) y [mecanismo del catálogo](#4-metadatos) | Id de la fila, versión, archivo y marca de borrado. Distinguir la observación de la regla del formato. |

**Aplicación en la fase 1.** [Horarios](../web/caso/index.html#horarios) presenta los campos de [BTS](https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGJ) junto a las horas reconstruidas desde el extracto UTC. [El mapa](../web/arquitectura/index.html#mapa) usa ese mismo extracto para ilustrar el recorrido. Los enlaces a los originales se leen del manifiesto del mes. La consulta en vivo de los Parquet se puede comprobar en [el comparador](../web/caso/index.html#recorrido).

**Aplicación en la fase 2.** [F8](../web/arquitectura/index.html#cobertura) cuenta [operaciones](../web/src/sql/cobertura-operaciones.sql) e [hitos](../web/src/sql/cobertura-hitos.sql) por separado. Un METAR puede corresponder a varios hitos. [M8](../web/caso/index.html#informe-m8) contrasta los intervalos BTS con el parte de [IEM](https://mesonet.agron.iastate.edu/request/download.phtml) y las cantidades acumuladas de [adsb.lol](https://www.adsb.lol/docs/open-data/historical) bajo ODbL 1.0. Las observaciones por sí solas no explican la causa del cambio.

**Aplicación en la fase 3.** [F1 y M1](practicas-duckdb-ducklake.md#1-sesión) separan la presentación del [límite SQL](https://duckdb.org/docs/stable/sql/query_syntax/limit) y comparan una [vista](https://duckdb.org/docs/stable/sql/statements/create_view) con una [tabla temporal](https://duckdb.org/docs/stable/sql/statements/create_table). [F2](../web/laboratorio/index.html#f2) consulta el tipo con [DESCRIBE](https://duckdb.org/docs/stable/sql/statements/describe) y verifica cada etiqueta leída con [all_varchar](https://duckdb.org/docs/stable/data/csv/overview). La inferencia observada corresponde al motor del navegador. La prueba de paridad compara los textos y las conversiones, sin exigir una inferencia idéntica entre versiones. [M2](../web/laboratorio/index.html#m2) ejecuta la agrupación y el reemplazo en memoria. Las versiones 1 y 2 pertenecen al modelo didáctico y no identifican snapshots del piloto.

**Aplicación en la fase 4.** [F3](../web/tecnologia/index.html#f3) usa la [entrega del piloto](../web/public/datos/manifest.json) para mostrar cuántas parejas genera una [unión](https://duckdb.org/docs/lts/sql/query_syntax/from#joins). En [M3](../web/tecnologia/index.html#m3), la muestra de contraste distingue [agregar valores distintos](https://duckdb.org/docs/lts/sql/functions/aggregates#distinct-clause-in-aggregate-functions) de contar operaciones distintas. La ausencia de una coincidencia a la derecha se simula con una tabla parcial de partes. En el contrato publicado se conserva una fila por hito incluso cuando falta evidencia.

## Ocho lecturas para diseñar las prácticas

Revisión del 19 de diciembre de 2026 sobre la web en `e507faa`. Los seis artículos de Hoyt Emerson se leen aquí en orden de aprendizaje. El artículo de Starlake y el repositorio cubren un mismo caso desde dos perspectivas. Se enlazan los originales para profundizar. Los escenarios, cifras de ejercicios y diseños propuestos se construyen con el proyecto o con muestras nuevas.

**Criterio de lectura.** Una demostración ayuda a formular una pregunta. Para contestarla, separar lo que garantiza el formato, lo que hace una extensión concreta y lo que midió el autor con sus datos. La referencia de las entregas es DuckDB nativo 2.0.1 con DuckLake 1.1. La dependencia web es `@duckdb/duckdb-wasm` 1.32.0. Registrar también la versión del motor que responda dentro del worker al preparar las prácticas. El [manifiesto de septiembre](../web/public/datos/manifest.json) y el [paquete web](../web/package.json) identifican piezas distintas.

| Lectura | Pregunta que merece un lugar en la web | Aplicación |
| --- | --- | --- |
| [SQL en la terminal](#1-sql-en-la-terminal) | ¿Qué queda cuando cierro? | [F1, M1](practicas-duckdb-ducklake.md#1-sesión) |
| [Comandos del cliente](#2-comandos-del-cliente) | ¿He cambiado las filas o su presentación? | [F1](practicas-duckdb-ducklake.md#1-sesión), [F3](practicas-duckdb-ducklake.md#3-uniones) |
| [Importación](#3-importación) | ¿Qué he leído, copiado o vinculado? | [M1](practicas-duckdb-ducklake.md#1-sesión), [F2, M2](practicas-duckdb-ducklake.md#2-entrada) |
| [Metadatos](#4-metadatos) | ¿Qué información convierte varios archivos en una tabla coherente? | [F4, M4](practicas-duckdb-ducklake.md#4-catálogo) |
| [Orden físico](#5-orden-físico) | ¿Qué puede descartar el lector antes de calcular el resultado? | [F5, M5](practicas-duckdb-ducklake.md#5-lectura) |
| [Mantenimiento](#6-mantenimiento) | ¿Qué versión dejaría de poder recuperar? | [F6, M6](practicas-duckdb-ducklake.md#6-mantenimiento) |
| [Starlake](#7-starlake) | ¿Qué sucede si dos personas cambian el mismo dato? | [F7, M7](practicas-duckdb-ducklake.md#7-revisión) |
| [Repositorio de la demo](#8-repositorio-de-la-demo) | ¿Qué cifra cambia al consultar y cuál espera a la siguiente actualización? | [M3](practicas-duckdb-ducklake.md#3-uniones), [F7, M7](practicas-duckdb-ducklake.md#7-revisión), [F8, M8](practicas-duckdb-ducklake.md#8-evidencia) |

## 1. SQL en la terminal

[DuckDB Basics · Using SQL in the CLI](https://thefulldatastack.substack.com/p/duckdb-basics-using-sql-in-the-cli) · 6 de mayo de 2026.

**Hilo del artículo.** Parte de relaciones, esquemas, tipos y almacenamiento por columnas. Abre una sesión efímera y otra ligada a un archivo. Usa TPC-H para explorar tablas, proyectar, limitar, contar y unir pedidos con sus líneas. Después materializa resultados con alias, modifica el inventario de tablas, inserta filas y llega a la consulta de archivos locales y remotos y a la exportación.

**Valor para la guía.** El salto que cuesta es pasar de «veo una tabla» a «sé dónde está». En [Desde cero](../web/aprende/index.html) ya se puede filtrar, sumar y promediar. Antes de explicar los operadores del plan, dibujar tres niveles con nombres reales. En `lago.main.salidas`, `lago` es el nombre de la base adjunta, `main` el esquema y `salidas` la tabla. El mismo motor puede devolver filas leídas de una ruta sin registrar esa tabla. Un resultado tabular en pantalla, por sí solo, no acredita que se haya guardado una copia.

**Decisión.** Mantener tres filas para la primera sesión y sustituir la demostración a escala por una unión entre dos vuelos y sus hitos. Ahí se ve por qué una clave se repite y cómo cambia el significado de una fila. Dejar `FROM` sin proyección como atajo de DuckDB después de aprender la forma explícita. Evitar la instalación para otro sistema operativo, la descarga de TPC-H y cualquier clasificación de velocidad frente a almacenes remotos. El coste incluye arrancar, acceder a los datos, ejecutar y presentar la salida, con condiciones diferentes en cada entorno.

**Base técnica.** [CLI de DuckDB 2.0](https://duckdb.org/docs/2.0/clients/cli/overview), [tablas temporales y creación a partir de consultas](https://duckdb.org/docs/2.0/sql/statements/create_table), [FROM y JOIN](https://duckdb.org/docs/2.0/sql/query_syntax/from) y [perfil de ejecución](https://duckdb.org/docs/2.0/guides/meta/explain_analyze).

## 2. Comandos del cliente

[DuckDB Basics · Dot Commands](https://thefulldatastack.substack.com/p/duckdb-basics-dot-commands) · 2 de septiembre de 2026.

El artículo recorre la sesión desde la perspectiva de quien maneja la terminal. Explica sintaxis, salida y código de retorno, directorio de trabajo, búsqueda de tablas, truncado visual, resaltado por tipo, orientación de filas, formatos, redirección y tiempo. Es una oportunidad para enseñar qué interpreta cada programa. En Windows, PowerShell inicia la CLI. La CLI interpreta las líneas con punto y envía el SQL al motor. El editor web envía SQL al worker.

| Intención | En la CLI nativa | Qué enseñar en el navegador |
| --- | --- | --- |
| Orientarme | `.help`, `.databases`, `.tables %sal%`, `.schema` | Inspeccionar tablas y tipos con `SHOW TABLES` y `DESCRIBE`. Explicar que una ruta consultada puede no figurar como tabla. |
| Ver menos | `.maxrows` en un modo compatible | Separar filas calculadas, filas que dibuja el componente y filas que pide `LIMIT`. Para elegir cuáles, fijar un orden con desempate. |
| Cambiar la presentación | `.mode`, orientación y colores | Alternar tabla y ficha para el mismo resultado. Reservar los ajustes estéticos para la referencia de la CLI. |
| Guardar resultados | `.cd`, `.once` para la siguiente salida y `.output` hasta restaurar la salida estándar | Distinguir la representación de texto del archivo tipado que produce `COPY`. Un fichero virtual aún requiere una acción de descarga para conservarlo fuera del navegador. |
| Diagnosticar y salir | `.timer`, `.exit` | Comparar el tiempo observado por el cliente con un plan que ejecuta la consulta. Advertir del efecto de ejecutar una sentencia de escritura al perfilar. |

**Matiz importante.** La muestra de filas de la terminal no sustituye al límite de una consulta. Tampoco una presentación vertical equivale a transformar los datos con `PIVOT`. Priorizar una ficha lateral para quien usa la CLI, con cada instrucción marcada como «PowerShell», «CLI» o «SQL». Una persona sin CLI instalada debe poder resolver el reto en la web con el SQL equivalente cuando lo haya.

**Base técnica.** [Comandos y modos de salida de DuckDB 2.0](https://duckdb.org/docs/2.0/clients/cli/dot_commands), [LIMIT](https://duckdb.org/docs/2.0/sql/query_syntax/limit), [ORDER BY](https://duckdb.org/docs/2.0/sql/query_syntax/orderby) y [archivos en DuckDB-Wasm](https://duckdb.org/docs/2.0/clients/wasm/data_ingestion).

## 3. Importación

[DuckDB Basics · Importing Data](https://thefulldatastack.substack.com/p/duckdb-basics-importing-data) · 12 de junio de 2026. Se revisó el texto completo, incluidas las secciones posteriores a CSV que requieren acceso en Substack.

**Qué reúne.** La primera mitad pasa de la lectura de un Parquet o un conjunto de archivos a la detección de tipos en CSV y JSON, al esquema declarado y a la carga en tablas. Explora también texto y Markdown como documentos con ruta, tamaño y contenido. La segunda cambia la ubicación y el método de acceso. Recorre HTTP, S3 público y privado, credenciales temporales y persistentes, SQLite, PostgreSQL y un catálogo DuckLake. Termina con Vortex, Lance, vectores y búsquedas por texto o híbridas. Distingue extensiones del núcleo y comunitarias.

**Cómo reorganizarlo.** El lector debería responder tres preguntas independientes antes de elegir una función.

| Pregunta | Ejemplos propios | Fallo que se entiende al separar los conceptos |
| --- | --- | --- |
| ¿Qué estructura tienen los bytes? | CSV de salidas, JSON del manifiesto, Parquet de vuelos | Un número de vuelo con ceros iniciales puede perder su representación al inferir un entero. Una lista JSON puede multiplicar filas al expandirse. |
| ¿Dónde están y con qué permiso se leen? | Archivo local, recurso de Pages, archivo registrado en el worker, objeto remoto en el ejemplo externo | La misma cadena de ruta tiene significados distintos para el sistema de archivos local y el virtual. Una URL privada no se resuelve por reconocer el formato. |
| ¿Qué relación quiero crear? | Lectura directa, vista, tabla con filas copiadas, base adjunta, archivo de salida | Una vista guarda una definición. Una tabla materializada puede quedar desactualizada. Adjuntar una base da acceso a sus objetos. |

**Qué incorporar.** Ampliar el [reto de CSV defectuoso](../web/src/laboratorio-retos.ts) con un valor que convierte bien y aun así es erróneo para el dominio. Conservar «003» como código y comprobar el cruce con una referencia. Comparar lectura directa, vista y copia sobre un origen temporal que se pueda modificar. Usar el manifiesto real para un segundo ejercicio de JSON. Distinguir cargar registros en una tabla existente, exportar una consulta y registrar Parquet preexistentes en DuckLake. El registro incorpora referencias al lago y exige planificar la vida de esos archivos. Mantener intactos los originales y las entregas públicas.

**Qué dejar fuera del recorrido.** Un apéndice breve puede situar `read_text`, comodines, HTTP y el coste de releer datos remotos. La carpeta de un lago puede contener datos históricos y archivos de borrado. Un comodín allí no reconstruye una versión. Tampoco se deben mezclar por patrón las dos carpetas mensuales de Pages. La web actual descarga, verifica y registra cada recurso. Mantener las conexiones autenticadas fuera de Pages. Los secretos persistentes de DuckDB se guardan por defecto sin cifrar. Vortex y Lance responden a otras preguntas y exigirían comprobar soporte por extensión y plataforma. No incluirlos como requisitos ni como prácticas de búsqueda en este piloto.

**Base técnica.** [Inferencia de CSV](https://duckdb.org/docs/2.0/data/csv/auto_detection), [carga de JSON](https://duckdb.org/docs/2.0/data/json/loading_json), [esquemas de varios archivos](https://duckdb.org/docs/2.0/data/multiple_files/combining_schemas), [vistas](https://duckdb.org/docs/2.0/sql/statements/create_view), [COPY](https://duckdb.org/docs/2.0/sql/statements/copy), [ATTACH](https://duckdb.org/docs/2.0/sql/statements/attach), [secretos](https://duckdb.org/docs/2.0/configuration/secrets_manager) y [registro de archivos en DuckLake](https://ducklake.select/docs/stable/duckdb/metadata/adding_files).

## 4. Metadatos

[Understanding DuckLake’s Metadata Tables](https://thefulldatastack.substack.com/p/understanding-ducklakes-metadata) · 27 de diciembre de **2025**. Es la fuente más antigua y antecede a la versión 1.1 usada en el proyecto.

**Qué aporta.** Construye una historia a medida que se añaden datos, una segunda tabla y una columna. Pasa de un inventario de metadatos a consultas sobre cambios, autores, columnas por tipo, mínimos, máximos, ubicaciones y particiones. La técnica didáctica más útil es enriquecer una respuesta en pasos. Primero identificar la versión, después el objeto, luego los archivos y finalmente las filas.

| Pregunta del lector | Evidencia a enseñar | Precaución para la práctica |
| --- | --- | --- |
| ¿Qué se confirmó? | [Snapshot](https://ducklake.select/docs/stable/specification/tables/ducklake_snapshot) y [cambios](https://ducklake.select/docs/stable/specification/tables/ducklake_snapshot_changes) unidos por `snapshot_id` | `schema_version` cambia con el esquema. Una confirmación puede afectar a varias tablas. El autor y el mensaje pueden faltar. |
| ¿Qué nombres y tipos eran válidos? | [Esquema](https://ducklake.select/docs/stable/specification/tables/ducklake_schema), [tabla](https://ducklake.select/docs/stable/specification/tables/ducklake_table) y [columna](https://ducklake.select/docs/stable/specification/tables/ducklake_column) | Vincular por `schema_id` y `table_id`, identificar la columna dentro de su tabla y comprobar la vigencia de cada entrada. El nombre puede cambiar. |
| ¿Dónde están los valores? | [Archivos de datos](https://ducklake.select/docs/stable/specification/tables/ducklake_data_file), [archivos de borrados](https://ducklake.select/docs/stable/specification/tables/ducklake_delete_file) y posibles filas en el catálogo | Un borrado puede ocultar posiciones de un archivo aún necesario. Un archivo combinado puede contener filas de distintas versiones. |
| ¿Puedo evitar lecturas? | [Estadísticas por archivo y columna](https://ducklake.select/docs/stable/specification/tables/ducklake_file_column_stats), [valores de partición](https://ducklake.select/docs/stable/specification/tables/ducklake_file_partition_value) y [expresiones de orden](https://ducklake.select/docs/stable/specification/tables/ducklake_sort_expression) | La ausencia de una estadística no demuestra ausencia de valores. El [recuento de tabla](https://ducklake.select/docs/stable/specification/tables/ducklake_table_stats) puede ser aproximado. Verificar con una lectura lógica. |

**Qué corregir al adaptar.** Evitar asociar `table_id` con `schema_version`, propagar el último nombre visto o extraer un único identificador de un resumen de cambios. Fallan en cuanto conviven varios objetos. Para una versión elegida, `begin_snapshot` es inclusivo y `end_snapshot` es exclusivo o abierto. La [cola de eliminación física](https://ducklake.select/docs/stable/specification/tables/ducklake_files_scheduled_for_deletion) tiene una función distinta de `ducklake_delete_file`. Tampoco enseñar como constantes el número de tablas internas, el prefijo interno o un defecto de estadísticas observado en 2025.

**Aplicación en la fase 5.** [F4 y M4](../web/src/historial.ts) complementan el historial con un recorrido por identificadores y una matriz de tipos antes y después de añadir `puerta`. La [captura](../web/src/metadatos.json) registra el mismo rowid en ambas imágenes de la corrección. Empezar por las interfaces de [historial](https://ducklake.select/docs/stable/duckdb/usage/snapshots), [inventario](https://ducklake.select/docs/stable/duckdb/metadata/list_files) y [cambios por fila](https://ducklake.select/docs/stable/duckdb/advanced_features/data_change_feed). Abrir después las [consultas de la especificación](https://ducklake.select/docs/stable/specification/queries) en una captura nativa de solo lectura. El feed admite ambos extremos incluidos. Para aislar la corrección del snapshot 3, observar el intervalo de cambios 3 a 3 y comparar los estados 2 y 3.

## 5. Orden físico

[Understanding DuckLake’s Sorted Tables](https://thefulldatastack.substack.com/p/understanding-ducklakes-sorted-tables) · 24 de junio de 2026.

**Hilo del artículo.** Eventos recibidos por hora se consultan por usuario y tiempo. El autor compara una tabla sin orden declarado con otra que lo adquiere después y una tercera que lo tiene desde el principio. Inspecciona la expresión de orden, los datos pequeños en el catálogo, el paso a Parquet, los rangos de cada grupo y la reunión de archivos. Ensaya posponer parte del trabajo de ordenar al cambiar `sort_on_insert`.

**Aplicación en la fase 5.** La [tienda](../web/src/ventas.json) ya muestra el contraste entre ordenar la salida de una consulta por mes o por identificador al escribir dos Parquet. El [perfil del lago](../web/src/perfil-lago.json) ya documenta el descarte de archivos por fecha. [M5](../web/src/orden.ts) conecta ambas escalas con un [ensayo sintético](../web/src/orden.json) que verifica la igualdad de filas mediante diferencias en ambas direcciones con `EXCEPT ALL`. Dos lotes ordenados por separado pueden cubrir el mismo rango y obligar a abrir ambos archivos. Un único rango mínimo–máximo tampoco demuestra que las filas estén ordenadas dentro de él.

| Decisión | Efecto que se quiere hacer visible | Límite |
| --- | --- | --- |
| [Particionar](https://ducklake.select/docs/stable/duckdb/advanced_features/partitioning) | Separar las nuevas escrituras por claves o transformaciones | Muchas combinaciones pequeñas fragmentan el almacenamiento. Los lotes mensuales del proyecto ya separan fechas sin particionado declarado. |
| [Declarar un orden](https://ducklake.select/docs/stable/duckdb/advanced_features/sorted_tables) | Acercar valores al escribir para estrechar rangos si la clave encaja con el filtro | Cambiar la regla deja los Parquet anteriores intactos. Puede aumentar el trabajo de escritura y perjudicar otro filtro. |
| Llevar el predicado al lector | Dejar que la lectura descarte archivos o grupos incompatibles y evalúe las filas restantes | Un rango compatible solo indica «posible». Faltan pruebas si las estadísticas están ausentes. [Lectura de Parquet](https://duckdb.org/docs/2.0/data/parquet/overview). |
| Ordenar el resultado | Determinar el orden que ve el lector con `ORDER BY` y una clave de desempate | Ni el orden local de escritura ni la compactación garantizan un orden global de presentación. [Conservación del orden](https://duckdb.org/docs/2.0/sql/dialect/order_preservation). |

**Matices de 1.1.** Al combinar o volcar datos se aplica el orden vigente. Con inlining habilitado, la documentación distingue las filas que se quedan en el catálogo de las que superan el límite y salen a Parquet incluso con `sort_on_insert` desactivado. Registrar ambas opciones y observar la salida. En [parquet_metadata](https://duckdb.org/docs/2.0/data/parquet/metadata) identificar archivo, grupo y columna. El grupo 0 puede repetirse en muchos archivos. Evitar inferir ahorro de red, eliminación de un operador de ordenación o una mejora temporal a partir de una ilustración.

## 6. Mantenimiento

[DuckLake in Production · Maintenance Strategy](https://thefulldatastack.substack.com/p/ducklake-in-production-maintenance) · 6 de octubre de 2026.

**El problema que muestra.** Una réplica diaria y una tabla analítica reconstruida pueden tener pocos archivos activos y muchos objetos almacenados. El artículo compara el inventario actual del catálogo, el historial y lo que se ve en S3. Escoge una política según el patrón de entrada y la antigüedad de las versiones que sus usuarios necesitan. Ensaya caducidad, limpieza diferida y búsqueda de huérfanos. Los siete días de historial y la hora de espera de su ejemplo son decisiones de ese equipo.

**Traducción al proyecto.** Aquí una revisión sustituye una ventana de una ruta en una transacción. Otras rutas, meses y entregas siguen dependiendo del mismo catálogo. La expiración opera a escala de catálogo. Un manifiesto identifica qué proteger por decisión editorial, pero no bloquea una expiración por sí mismo. La [política del piloto](datalake.md#5-retención-y-reglas-de-sustitución) conserva las versiones y carece de limpieza programada. Mantenerla.

| Señal | Operación de la extensión DuckLake 1.1 | Pregunta antes de intervenir |
| --- | --- | --- |
| Crecen las filas guardadas en el catálogo | [ducklake_flush_inlined_data](https://ducklake.select/docs/stable/duckdb/advanced_features/data_inlining) | ¿Están realmente ahí? ¿Cuánto costará producir nuevos archivos? |
| Hay muchos archivos pequeños compatibles | [ducklake_merge_adjacent_files](https://ducklake.select/docs/stable/duckdb/maintenance/merge_adjacent_files) | ¿Cuántas aperturas ahorraríamos y qué rangos se mezclarían? La función omite los archivos con borrados pendientes de aplicar. |
| Leer exige excluir muchas posiciones | [ducklake_rewrite_data_files](https://ducklake.select/docs/stable/duckdb/maintenance/rewrite_data_files) | ¿Compensa reescribir según el umbral y el volumen que todavía se consulta? |
| Se quiere acortar la historia | [ducklake_expire_snapshots](https://ducklake.select/docs/stable/duckdb/maintenance/expire_snapshots) | ¿Qué entregas, consultas antiguas y procesos que consumen cambios requieren esas versiones? |
| Hay archivos retirados en espera | [ducklake_cleanup_old_files](https://ducklake.select/docs/stable/duckdb/maintenance/cleanup_of_files) | ¿Cuándo entraron en la cola y qué lectores podrían seguir usándolos? |
| Aparece un objeto sin registrar | [ducklake_delete_orphaned_files](https://ducklake.select/docs/stable/duckdb/maintenance/cleanup_of_files) | ¿Es una escritura en curso, un objeto ajeno o el resto de un fallo? ¿Se ha comprobado el ámbito del directorio? |

**Dos comprobaciones decisivas.** Con el valor predeterminado de 1.1, una inserción elegible de **hasta 10 filas** puede quedar en el catálogo. El [piloto](../flight_anatomy/lago.py) y la [grabación del laboratorio](../web/scripts/generar-laboratorio.py) usan límite cero. Y [CHECKPOINT sobre DuckLake](https://ducklake.select/docs/stable/duckdb/maintenance/checkpoint) agrupa tareas según la configuración, incluidas posibles limpiezas. En un [archivo DuckDB nativo](https://duckdb.org/docs/2.0/sql/statements/checkpoint) sirve para sincronizar el registro de escritura con el archivo de la base. No proponer un botón genérico para ambos.

**Diseño.** En una simulación, separar la fecha del snapshot, la entrada en cola y la antigüedad del objeto. Para una captura nativa futura, acotar el catálogo de ensayo y usar las vistas previas `dry_run` de expiración, limpieza de antiguos y huérfanos. Una vista previa no cambia la cola ni predice automáticamente la siguiente. Mostrar escenarios independientes o estados preparados en un entorno desechable y documentar el orden. Nunca ejecutar mantenimiento desde Pages.

## 7. Starlake

[An AI agent proposes, a person merges · A data fix with QoD](https://blog.starlake.ai/agent-writes-on-a-branch) · Mourad Dachraoui, 13 de diciembre de 2026.

**La historia.** El panel de una empresa ficticia tiene gasto sin asignar. El agente encuentra dos claves con dueño pero sin equipo. Prepara las asignaciones usando la tabla de personas. Entretanto, operaciones se entera de un traslado aún ausente en esa tabla y corrige una de las mismas celdas. La vista previa ya no muestra gasto sin asignar y, aun así, contiene un valor desactualizado. Es una razón concreta para enseñar a revisar la procedencia además del gráfico.

**Qué hace cada componente.**

1. El servidor de Quack on Demand (QoD) restringe la credencial del agente a escribir en ramas. La petición dirigida a la base principal se rechaza. El filtro visual de un panel y las instrucciones escritas al agente carecen de esa autoridad.
2. En la demo, QoD copia de forma consistente las tablas de metadatos de PostgreSQL, reutiliza las referencias a los Parquet anteriores y dirige las escrituras nuevas a otro prefijo. Crear una rama consume recursos de catálogo y ejecución aunque no duplique los Parquet iniciales.
3. QoD contrasta la base común, la rama y el estado actual. Una celda modificada de manera distinta en ambos lados necesita una política explícita o bloquea la fusión. La propuesta registra la política. Si cambian los conflictos, hay que revisar de nuevo. El artículo describe una comprobación en el catálogo para cubrir cambios entre validación y confirmación.
4. Una identidad administradora diferente aprueba. El resultado se confirma en una transacción con autor y referencia a la propuesta. El caso separa la autoría de la fusión del registro configurable de escrituras ordinarias. En esa versión, ciertos cambios de esquema impiden fusionar.

**Límite de transferencia.** La [resolución de conflictos de la extensión DuckLake](https://ducklake.select/docs/stable/duckdb/advanced_features/conflict_resolution) decide si se puede reintentar una confirmación concurrente. La [gestión de ramas de QoD](https://docs.starlake.ai/qod/operating/branching) añade otro flujo de propuesta y revisión. El artículo y la demo corresponden a QoD 0.15.3. La documentación en línea evoluciona y el alcance por protocolo cambia entre versiones. No atribuir a DuckLake 1.1 en el navegador los permisos, la copia del catálogo o la aprobación del servidor.

**Adaptación.** En lugar de modificar horarios BTS, asignar dos puertas en una muestra ficticia con una referencia desactualizada. Enseñar la celda conflictiva incluso si el gráfico ya muestra cobertura completa. La [simulación de F7 y M7](../web/src/puertas.ts) usa los ids didácticos 1 y 6 de septiembre de la [versión 6](../web/src/laboratorio-ducklake.json). Planificación propone A12 y B04. El aviso C09 y su variante D02 son ficticios. El navegador compara por id, invalida la revisión ante un aviso nuevo y separa el informe de la consulta. Este ejercicio conceptual no llama a QoD ni prueba sus garantías de aislamiento. El relato técnico de QoD compara filas por identidad interna y el piloto puede sustituir una ventana completa. No equiparar estas identidades.

## 8. Repositorio de la demo

[zedach/llm-gateway-ducklake-demo](https://github.com/zedach/llm-gateway-ducklake-demo) · [revisión v1.4.1, cde2f4b](https://github.com/zedach/llm-gateway-ducklake-demo/commit/cde2f4bba81672ab434ba34417dfca3adc866b73). Se revisaron la guía, el recorrido automatizado, las transformaciones y las pruebas pertinentes. La revisión fue estática, sin levantar los servicios.

| Evidencia del repositorio | Qué enseña al leerla | Uso propio |
| --- | --- | --- |
| [Arquitectura](https://github.com/zedach/llm-gateway-ducklake-demo/blob/cde2f4bba81672ab434ba34417dfca3adc866b73/docs/guide/architecture.md) y [servicios](https://github.com/zedach/llm-gateway-ducklake-demo/blob/cde2f4bba81672ab434ba34417dfca3adc866b73/compose.yaml) | LiteLLM registra llamadas, el conector las entrega, QoD gobierna el acceso a DuckDB y DuckLake, Starflow construye agregados y Superset los presenta. Hay datos iniciales sintéticos y tráfico simulado. | Dibujar dos destinos de una corrección, la consulta que se recalcula y la exportación fija que sigue disponible. |
| [Transformaciones SQL](https://github.com/zedach/llm-gateway-ducklake-demo/tree/cde2f4bba81672ab434ba34417dfca3adc866b73/starflow/metadata/transform/analytics) | El agregado diario deduplica solicitudes antes de agrupar por día, equipo, modelo y proveedor. La asignación prioriza el dato de origen y recurre al mapa. El presupuesto usa el mes y un ritmo reciente al inicio. Las alertas comparan con días anteriores y exigen historia mínima. | En el laboratorio, comprobar el grano de una unión, la clave de repetición y el denominador antes de dibujar. Si hay originales contradictorios, detener la carga. Elegir la primera fila arbitrariamente incumpliría las reglas BTS. |
| [Recorrido en nueve pasos](https://github.com/zedach/llm-gateway-ducklake-demo/blob/cde2f4bba81672ab434ba34417dfca3adc866b73/agent/replay.py) y [prueba de extremo a extremo](https://github.com/zedach/llm-gateway-ducklake-demo/blob/cde2f4bba81672ab434ba34417dfca3adc866b73/tests/stack/test_agent_scenario.py) | La reproducción usa llamadas programadas. Comprueba rechazos, propuesta, identidad de quien aprueba, vista previa separada, repetibilidad y convivencia con nuevas escrituras. El paso de aprobación del guion usa la identidad de operaciones. | Ofrecer avance manual, reinicio y una prueba de propuesta caducada. Distinguir la historia grabada de una actuación de IA en vivo. |
| [Clientes y políticas](https://github.com/zedach/llm-gateway-ducklake-demo/blob/cde2f4bba81672ab434ba34417dfca3adc866b73/docs/guide/same-policy-every-door.md) y [pruebas por rol](https://github.com/zedach/llm-gateway-ducklake-demo/blob/cde2f4bba81672ab434ba34417dfca3adc866b73/tests/stack/test_row_security.py) | Una misma identidad obtiene filas restringidas por el servidor usando distintos clientes. Quien accede directamente al almacenamiento queda fuera de ese recorrido. | Explicar que todos los archivos publicados en Pages son públicos. Ocultar una fila o un botón allí solo cambia la presentación. |
| [Límites](https://github.com/zedach/llm-gateway-ducklake-demo/blob/cde2f4bba81672ab434ba34417dfca3adc866b73/docs/guide/known-limits.md) y [operación](https://github.com/zedach/llm-gateway-ducklake-demo/blob/cde2f4bba81672ab434ba34417dfca3adc866b73/docs/guide/production.md) | La vista directa y los resúmenes se refrescan a distinto ritmo. Una actualización repartida entre dos confirmaciones puede mostrar una tabla vacía. La media ponderada de percentiles diarios difiere en general del percentil conjunto. El mantenimiento de la demo está desactivado. | Mostrar fecha de corte y versión junto a cada cifra, publicar conjuntos validados y calcular medidas sobre las observaciones apropiadas. No trasladar el refresco periódico, las contraseñas de demostración ni la infraestructura. |

**La lección que conecta las ocho fuentes.** Para justificar una cifra hacen falta el significado de cada fila, el origen que se consultó, la versión legible y el momento en que se produjo el informe. El ejercicio de las puertas puede terminar con dos gráficos de cobertura idénticos y dos asignaciones incompatibles. La tabla de detalle permite saber qué se corrigió y por qué.

## Fase 6 implementada · Mantenimiento

La [captura de F6](../web/scripts/capturar-mantenimiento.py) contrasta el [límite de inlining y el volcado](https://ducklake.select/docs/stable/duckdb/advanced_features/data_inlining) con DuckDB 2.0.1, DuckLake 1.1 y un hilo. Cada ejecución crea un catálogo temporal independiente. El ensayo comprueba las opciones y lee las tablas internas de esa versión y los Parquet activos. Contrasta los identificadores con una consulta lógica antes y después de volcar. Una inserción de 11 produjo un archivo. Dos de 5 y 6 quedaron en el catálogo. En la tabla mixta se leyeron 11 filas de un archivo y 3 del catálogo, después 14 de dos archivos. No hubo borrados en este ensayo.

[M6](../web/src/retencion.ts) distingue [expiración](https://ducklake.select/docs/stable/duckdb/maintenance/expire_snapshots) y [limpieza](https://ducklake.select/docs/stable/duckdb/maintenance/cleanup_of_files). Las ventanas de 7 y 14 días, la espera de 48 horas y el bloqueo por dependencia son reglas del ejercicio. La simulación no ejecuta mantenimiento ni una vista previa del motor. El [piloto](datalake.md#5-retención-y-reglas-de-sustitución) conserva su historial.
