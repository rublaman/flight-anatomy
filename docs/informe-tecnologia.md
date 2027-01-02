# Cómo enseñar DuckDB, DuckLake y SQL en Tecnología

**Revisión del 2 de enero de 2027** · [Guía publicada en español](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es) · Base local `edcfa25`

[Cómo continuar](#cómo-continuar) · [Plan de trabajo](#plan-de-trabajo) · [Propuestas](#propuestas) · [Datos para los gráficos](#datos-para-los-gráficos) · [Consultas reproducibles](#consultas-reproducibles) · [Referencias](#referencias) · [Registro de iteraciones](#registro-de-iteraciones)

## Diagnóstico

**Empezaría por seguir un vuelo desde la pregunta hasta la respuesta.** ¿Quién calcula los 105 minutos del DL752 del día 25? ¿Dónde se guardan los datos? Si alguien corrige el despegue, ¿cómo se recupera el informe original? Estas preguntas conectan SQL, DuckDB, Parquet y DuckLake antes de entrar en optimización.

La guía ya permite ejecutar SQL, seguir un plan, explorar vectores, comparar lecturas asíncronas y estudiar transacciones, concurrencia, compactación y retención. Conviene ampliar esos ejemplos y conectar sus resultados. El alcance de este informe se limita a `/flight-anatomy/tecnologia/`.

En la revisión de la página publicada en español con Chromium, el índice tenía 24 apartados y el contenido principal inicial superaba las 9.000 palabras visibles. El comienzo de las prácticas con vuelos estaba a unas 28 alturas de pantalla en escritorio (1440 × 900) y 44 en móvil (390 × 844). La cabecera ya ofrece «Consultar vuelos» para llegar directamente. Estas medidas describen la página inicial. Queda por comprobar con lectores qué recorridos les ayudan a aprender.

## Cómo continuar

La rama `feature/informe-tecnologia` queda reservada para el informe. **Todas las propuestas de Tecnología, incluidos los gráficos interactivos, se desarrollarán en `feature/implementacion-tecnologia`.** Al empezar la primera propuesta, crea esa rama a partir de `feature/informe-tecnologia` para incluir el documento. En las siguientes iteraciones, retoma la rama de implementación y actualiza allí el estado de las propuestas y el registro junto con los cambios de la web.

Cada propuesta tiene un identificador permanente de **T01 a T18**. El estado se mantiene en su fila. Para retomar el trabajo basta con indicar un identificador o una fase. Las fases agrupan temas y permiten trabajar por separado.

**Prompt para una propuesta**

> Trabaja en `feature/implementacion-tecnologia`. Si todavía no existe, créala desde `feature/informe-tecnologia`. Lee `docs/informe-tecnologia.md` y desarrolla solo T01 en Tecnología. Revisa primero qué existe, reutiliza los componentes actuales y conserva los enlaces directos. Comprueba el criterio de la fila y las verificaciones aplicables. Actualiza el estado y el registro de iteraciones con lo probado y lo pendiente. Deja las demás propuestas como están.

**Prompt para decidir el siguiente paso**

> Lee `docs/informe-tecnologia.md` en `feature/implementacion-tecnologia`. Si aún no existe esa rama, consulta el informe inicial en `feature/informe-tecnologia`. Contrasta el registro con la implementación actual. Resume qué está terminado, qué sigue pendiente de verificar y qué propuesta harías después. Solo analiza.

Cada propuesta puede estar **Pendiente**, **En curso**, **Por verificar**, **Verificada** o **Aplazada**. Si cambia una decisión, deja el motivo en el [registro](#registro-de-iteraciones). Los datos de la revisión inicial sirven como referencia para detectar diferencias cuando cambie la entrega.

## Plan de trabajo

| Fase | Pregunta que podrá responder el lector | Propuestas en orden sugerido | Impacto | Esfuerzo estimado |
|---|---|---|---|---|
| 1. Comprender | ¿Qué hace cada pieza y por dónde empiezo? | T01, T02, T03, T04, T08, T14 | Muy alto | Medio |
| 2. Experimentar | ¿Qué filas y columnas necesita mi consulta? | T06, T07, T09 | Muy alto | Medio |
| 3. Dominar SQL | ¿Qué significa «anterior» al comparar vuelos y observaciones? | T10, T11 | Muy alto | Medio |
| 4. Entender DuckLake | ¿Cómo se conserva y reconstruye una versión? | T05, T12, T13, T17 | Muy alto | Medio-alto |
| 5. Evaluar el rendimiento | ¿Qué trabajo se evita y cómo puedo medirlo? | T15, T16, T18 | Alto | Alto |

Si solo se eligen tres mejoras, priorizaría **T01, T06 y T07**. Juntas permiten identificar las piezas, abrir el archivo y seguir las filas hasta el resultado. Las valoraciones de impacto y esfuerzo son estimaciones editoriales.

## Propuestas

La prioridad indica por dónde empezaría. El nivel indica a quién va dirigido el ejemplo. Cada fila incluye una comprobación observable y enlaces a la sección y a sus fuentes.

### Fase 1. Comprender

| ID · Estado | Prioridad · Nivel | Apartado y diagnóstico | Qué añadiría y cómo comprobarlo | Fuentes |
|---|---|---|---|---|
| T01 · Pendiente | Alta · Inicial | [Introducción][guia]. Las funciones de cada pieza se explican en distintos lugares. | Un mapa seleccionable con SQL, DuckDB, formato DuckLake, catálogo SQL y archivos Parquet. Alternar entre la preparación local y la web. El lector debe poder señalar qué ejecuta la pregunta, qué conserva las versiones y por qué la web puede devolver 105 minutos sin abrir el catálogo. | [Extensión DuckLake][extension] · [Especificación][spec] |
| T02 · Pendiente | Alta · Todos | [Índice][guia]. La lectura lineal intercala fundamentos, historia empresarial, novedades y rendimiento. | Ofrecer «Empiezo desde cero», «Ya conozco SQL» y «Quiero entender el motor». Reutilizar el índice, señalar el siguiente paso y permitir volver al índice completo. Comprobar que los tres caminos llegan a una actividad desde el móvil y con teclado. | [Introducción a SQL][intro] · [Navegación W3C][wai] |
| T03 · Pendiente | Alta · Inicial | [Por qué usar DuckDB][porque]. Falta ver por qué una consulta analítica puede beneficiarse del almacenamiento columnar. | Alternar la misma matriz de vuelos entre filas y columnas. Iluminar los datos necesarios para recuperar un registro o sumar una duración. Mostrar la misma suma en ambas vistas y etiquetar la representación como modelo conceptual. | [Ducks in a Column][column] |
| T04 · Pendiente | Alta · Inicial | [Primera consulta][porque]. El recuento en vivo presupone que el lector identifica una fila y una columna. | Presentar cinco operaciones de ejemplo, seleccionar una columna, filtrar por fecha y contar. Sincronizar la tabla con `FROM`, `WHERE` y `SELECT`. Permitir anticipar el resultado y distinguir la muestra del mes completo. | [Introducción a SQL][intro] |
| T08 · Pendiente | Alta · Todos | [Entornos][entornos]. El motor del navegador, el nativo y el formato del catálogo tienen versiones diferentes. | Identificar junto al resultado el modo, el motor, la versión y el origen, con catálogo y snapshot cuando correspondan. Al alternar el perfil en vivo y el grabado debe seguir claro dónde se obtuvo cada cifra. | [DuckDB 2.0.1][patch] · [DuckDB-Wasm 1.4][wasm] |
| T14 · Pendiente | Media · Todos | [Consultas de septiembre][motor]. Al recargar viento, cobertura o vectores se vuelve a la primera consulta. La de fases conserva la selección. | Extender los enlaces directos a las cinco preguntas. Abrir la URL en una pestaña nueva y comprobar pregunta, idioma y destino. Verificar que un valor desconocido ofrece una consulta válida. | [Enlace de fases actual][fases] · [Selección de consultas](../web/src/paginas/tecnologia/consultas-guia.ts) |

### Fase 2. Experimentar

| ID · Estado | Prioridad · Nivel | Apartado y diagnóstico | Qué añadiría y cómo comprobarlo | Fuentes |
|---|---|---|---|---|
| T06 · Pendiente | Alta · Junior | [Columnas de Parquet][parquet]. Los 25 bloques actuales tienen igual ancho y se agrupan a la izquierda según la selección. | Dibujar el archivo con sus grupos de filas, bloques de columnas y metadatos. Dar a los bloques un tamaño proporcional a los bytes comprimidos. Al elegir una columna, mostrar nombre, tipo, límites y nulos disponibles. Alternar entre cuatro columnas y todas sin cambiar el tamaño del archivo descargado. | [Formato Apache Parquet][archivo] · [Metadatos][metadata] |
| T07 · Pendiente | Alta · Junior | [Plan de ejecución][fases]. Ya se pueden elegir operadores. Cuesta relacionar cada condición con las filas que siguen adelante. | Conectar las líneas de SQL, los operadores y una muestra de resultados. Distinguir las 874 operaciones del archivo, los 30 DL752 emitidos por el lector en la captura y las dos fechas finales. Mostrar aparte las estimaciones. Si el motor cambia el plan, usar sus contadores reales. | [EXPLAIN][explain] · [Perfilado][profiling] |
| T09 · Pendiente | Media · Junior | [Cobertura][motor]. El texto advierte de que sustituir `NULL` por cero rebaja la media. | Alternar `AVG` y `AVG` con `COALESCE`. Señalar las cinco filas afectadas y mostrar denominador y media. Pedir al lector que justifique qué cálculo representa las esperas observadas. | [NULL][nulls] · [Agregados][agg] |

### Fase 3. Dominar SQL

| ID · Estado | Prioridad · Nivel | Apartado y diagnóstico | Qué añadiría y cómo comprobarlo | Fuentes |
|---|---|---|---|---|
| T10 · Pendiente | Media · Intermedio | [Consultas de septiembre][motor]. Los cuatro viernes permiten enseñar funciones de ventana con datos conocidos. | Una línea temporal con `LAG`. Alternar todos los DL752 y solo los viernes antes de calcular la ventana. Seleccionar el 25 después mediante `QUALIFY`. El lector debe poder explicar los 59 y 92 minutos. Ampliar con `ROW_NUMBER` y `PARTITION BY` al incluir otros vuelos. | [Ventanas][windows] · [QUALIFY][qualify] |
| T11 · Pendiente | Media · Intermedio | [Viento al despegar][motor]. El parte ya llega asociado al hito y se desconoce su antigüedad a simple vista. | Situar el parte y el despegue en el mismo eje UTC. Calcular su distancia y enseñar `ASOF LEFT JOIN` con una serie de observaciones independiente o una muestra didáctica identificada. Probar un parte posterior y otro ausente. Conservar el vuelo sin atribuir al viento la causa de la demora. | [AsOf Join][asof] · [Observaciones IEM][iem] |

### Fase 4. Entender DuckLake

| ID · Estado | Prioridad · Nivel | Apartado y diagnóstico | Qué añadiría y cómo comprobarlo | Fuentes |
|---|---|---|---|---|
| T05 · Pendiente | Alta · Inicial | [Recuperar un despegue][despegue]. La guía advierte del doble recuento y ya muestra filas excluidas. | Comparar en paralelo los archivos de datos de la prueba con la tabla lógica. En V2, identificar los dos registros físicos del día 25 y cuál cuenta. Volver a V1 y recuperar los 105 minutos sin deshacer la corrección ficticia. | [Consultas al catálogo][queries] · [Time Travel][time] |
| T12 · Pendiente | Media · Intermedio | [Catálogo y esquema][lago]. Se describen los identificadores de campo y ya hay un ejemplo de columna añadida en ventas. | En el lago local de práctica, renombrar `minutos` a `espera_min` y añadir `fuente`. Comparar esquema lógico y archivo anterior. Comprobar qué identificador se conserva y qué reciben las filas antiguas con y sin valor predeterminado. | [Evolución del esquema][schema] |
| T13 · Pendiente | Media · Intermedio | [Primer lago local][local]. Comparar totales no identifica por sí solo qué fila cambió. | Añadir una vista de diferencias con `table_changes()`. Emparejar el antes y el después del ID 1 y explicar el incremento de cuatro minutos. Como ampliación, distinguir inserciones y borrados e indicar qué ocurre si se pierde el historial necesario. | [Data Change Feed][feed] |
| T17 · Pendiente | Avanzada · Senior | [Funcionamiento de DuckLake][lago]. Las relaciones entre tablas internas aparecen repartidas entre texto y ejemplos. | Un explorador que conecte `ducklake_snapshot`, `ducklake_table`, `ducklake_column`, `ducklake_data_file` y `ducklake_delete_file`. Seleccionar una versión e iluminar las filas de metadatos que justifican una lectura, incluido el límite final excluido. | [Consultas de la especificación][queries] · [Architecture Deep Dive][deep] |

### Fase 5. Evaluar el rendimiento

| ID · Estado | Prioridad · Nivel | Apartado y diagnóstico | Qué añadiría y cómo comprobarlo | Fuentes |
|---|---|---|---|---|
| T15 · Pendiente | Avanzada · Senior | [Memoria y disco][indices]. El volcado de trabajo temporal se menciona en el texto. | Grabar una consulta nativa con varios límites de memoria. Comparar pico de memoria del gestor de búferes, pico de espacio temporal, tiempo y resultado. Distinguir un fallo de una ejecución con cero bytes temporales. | [Ajuste de cargas][tuning] · [Métricas 2.0][metrics] |
| T16 · Pendiente | Avanzada · Senior | [Estimaciones][fases]. El inspector muestra diferencias entre estimación y salida. | Comparar dos distribuciones sintéticas con igual número de filas y distinta concentración de claves. Mostrar estimación y salida del mismo operador. Comprobar si cambia el plan y explicar también el caso en que se mantiene. | [EXPLAIN y EXPLAIN ANALYZE][explain] |
| T18 · Pendiente | Avanzada · Senior | [Filtros][filtros], [orden][orden] y [mantenimiento][mantenimiento]. Los ejemplos permiten estudiar cada decisión por separado. | Empezar por un embudo de archivos y filas para `AND` y `OR`. Añadir una captura independiente para `IS NULL`. Después comparar los mismos datos con distintas distribuciones físicas, midiendo archivos, grupos, bytes, escritura y consulta. Verificar que se conserva el resultado. | [DuckLake 1.1][dl11] · [Optimización de DuckLake][perf] · [Parquet Tips][tips] |

## Datos para los gráficos

Los valores siguientes corresponden a pruebas distintas. El número de snapshot solo tiene significado dentro de su catálogo. No deben combinarse la exportación del piloto, la captura de seis rutas y los catálogos de práctica como si fueran una única serie.

| Propuesta | Evidencia de la revisión | Interpretación y procedencia |
|---|---|---|
| T07 | 874 operaciones → 30 DL752 → 2 fechas | JFK → LAX, septiembre de 2026. El primer número es el tamaño de la tabla. Los otros dos son salidas de operadores en el [perfil nativo del snapshot 7](../web/public/capturas/motor-dl752.json). |
| T06 | 20.235 bytes de archivo, 14.141 en bloques comprimidos de las 25 columnas y 1.939 en los cuatro elegidos | `dof`, `aerolinea`, `numero` y `tierra_salida_us`. La web descarga el archivo completo para verificarlo. [Consulta de metadatos](../web/src/sql/guia/guia-columnas.sql). |
| T09 | 874 operaciones, 869 duraciones, 4 cancelaciones y 1 desvío. Media de 29,93 min frente a 29,76 min al imputar ceros | Espera en JFK para toda la ruta y el mes. [Manifiesto de la entrega](../web/public/datos/manifest.json). |
| T10 | El 25 se midieron 105 min. El 24 fueron 46 y el viernes 18 fueron 13. Diferencias de 59 y 92 min | El vuelo anterior depende de las filas que participan en la ventana. Los 92 min corresponden a la fase de salida. La diferencia de duración total entre los viernes es de 97 min. |
| T11 | El parte precede al despegue en 38 min el día 18 y 27 min el día 25 | Diferencia entre los dos instantes UTC de cada hito. La [consulta actual](../web/src/sql/guia/guia-metar.sql) lee el parte ya asociado. |
| T18 | `AND` abre 2 de 12 archivos y devuelve 54 coincidencias. `OR` abre 8, el lector emite 5.758 filas y el filtro deja 3.111 | [Captura nativa del snapshot 13](../web/src/datos/piloto/filtros-lago.json) con seis rutas, agosto y septiembre de 2026. DuckDB 2.0.1, DuckLake 1.1. |
| T05 | En V2 hay 3 filas físicas y 2 visibles. El día 25 pasa de 105 a 85 min | [Copia de prueba del DL752](../web/src/datos/capturas/dl752-ducklake.json). La entrega real conserva 105 min. |
| T13 | ID 1 de 10 a 14 min. Total DL752 de 16 a 20 min | [Práctica local con tres salidas ficticias](../web/ejemplos/primer_lago.py). V1 y V2 pertenecen a este catálogo nuevo. |

## Consultas reproducibles

En la revisión se contrastaron las tres primeras consultas en DuckDB nativo 2.0.1 y en el motor 1.4.3 de DuckDB-Wasm 1.32.0 sobre los mismos Parquet de septiembre. Las rutas relativas presuponen que los archivos están registrados con esos nombres o que se ejecuta SQL desde [la carpeta de datos](../web/public/datos/).

### T09 · Cómo cambia la media

```sql
SELECT count(*) AS operaciones,
       count(tierra_salida_us) AS medidas,
       round(avg(tierra_salida_us) / 60000000, 2) AS media_min,
       round(avg(coalesce(tierra_salida_us, 0)) / 60000000, 2) AS media_con_ceros_min
FROM 'vuelos.parquet';
```

### T10 · Qué vuelo precede al del día 25

Ejecutar primero con todos los DL752. Después activar la condición comentada para limitar la ventana a los viernes. En esta entrega hay un DL752 por fecha.

```sql
SELECT dof::VARCHAR AS fecha,
       lag(dof) OVER w AS anterior,
       (tierra_salida_us - lag(tierra_salida_us) OVER w) / 60000000 AS diferencia_min
FROM 'vuelos.parquet'
WHERE aerolinea = 'DL' AND numero = '752'
  -- AND dayofweek(dof) = 5
WINDOW w AS (ORDER BY dof)
QUALIFY dof = DATE '2026-09-25';
```

### T11 · Cuándo se observó el viento

```sql
SELECT day(v.dof) AS dia,
       (h.instante_utc_us - h.metar_utc_us) / 60000000 AS antiguedad_min
FROM 'vuelos.parquet' v
JOIN 'hitos.parquet' h USING (id_vuelo)
WHERE aerolinea = 'DL' AND numero = '752'
  AND day(v.dof) IN (18, 25) AND tipo_hito = 'despegue'
ORDER BY dia;
```

### T13 · Qué fila explica la corrección

Se comprobó con DuckDB 2.0.1 y DuckLake 1.1 en un catálogo temporal nuevo tras ejecutar la [carga ficticia](../web/src/sql/catalogos/catalogo-practica.sql). Los dos límites de `table_changes` son inclusivos. Para aislar la corrección de la versión 2 se utiliza el intervalo de 2 a 2.

```sql
SELECT snapshot_id, change_type, id, vuelo, minutos
FROM lago.table_changes('salidas', 2, 2);
```

El ID 1 aparece con `update_preimage` de 10 minutos y `update_postimage` de 14. Identificar las filas por su tipo de cambio, independientemente del orden de salida. En la prueba adicional de T12, `minutos` y `espera_min` conservaron el mismo identificador al renombrar la columna.

## Referencias

| Lectura | Fecha o versión | Uso recomendado |
|---|---|---|
| [Ducks in a Column][column] | 10 nov 2026 | Un conjunto de datos para enseñar columnas, agregados, ventanas, uniones temporales y Parquet. |
| [What's New in DuckLake 1.1][dl11] | 21 oct 2026 | Distinguir cambios de formato y mejoras de la extensión al descartar archivos. |
| [DuckDB 2.0 Cinnamon Teal][release] | 21 oct 2026 | Situar las novedades y la compatibilidad de la versión principal. |
| [DuckDB 2.0.1 LTS][patch] | 20 nov 2026 | Revisar correcciones aplicables al motor nativo utilizado. |
| [DuckLake Architecture Deep Dive][deep] | 9 jul 2026 | Ejemplo visual de MotherDuck sobre catálogo, almacenamiento y ejecución. |
| [DuckLake Performance Optimization][perf] | 27 oct 2026 | Ejemplos de MotherDuck sobre orden, particiones y mantenimiento. |
| [Apache Parquet File Format][archivo] | Actualizado el 7 nov 2026 | Dibujar la disposición física del archivo. |
| [DuckDB Profiling][profiling] | 2.0 LTS | Usar los contadores reales del perfil. |

## Verificación de cada iteración

- Revisar la sección afectada y su estado actual en [el HTML](../web/tecnologia/index.html) y [los módulos de Tecnología](../web/src/paginas/tecnologia/). Consultar [PRODUCT.md](../PRODUCT.md) al cambiar la experiencia.
- Mantener GitHub Pages estático, DuckDB-Wasm en el worker y los recursos bajo `/flight-anatomy/`. Identificar las simulaciones, las capturas nativas y las consultas en vivo.
- Si cambia SQL web, la exportación o los motores, ejecutar `npm --prefix web run check:data`. Si cambia la compilación, ejecutar `npm --prefix web run build`.
- En cambios visibles o interactivos, comprobar enlaces directos, teclado, móvil y el recorrido afectado. Revisar ambos temas si cambia la presentación. Mantener la equivalencia entre español e inglés.
- Para una comparación de rendimiento, dejar constancia de datos, versiones, equipo, caché, repeticiones y métrica. Registrar por separado pruebas técnicas y evidencia de comprensión con lectores.

## Registro de iteraciones

| Fecha | ID | Decisión o resultado | Evidencia y siguiente paso |
|---|---|---|---|
| 2027-01-02 | Revisión inicial | Informe y 18 propuestas pendientes. La web sigue sin cambios. | Se revisó la guía publicada en escritorio y móvil. Se contrastaron datos de T06, T07, T09–T13 y T18. Se reprodujo T14 al recargar. Se recomienda empezar por T01. |

[guia]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es
[porque]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#por-que-duckdb
[entornos]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#entornos
[motor]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#motor
[fases]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es&consulta=fases#motor
[parquet]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#parquet
[despegue]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#almacenamiento
[lago]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#ducklake
[local]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#local
[indices]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#indices
[filtros]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#filtros-lago
[orden]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#m5
[mantenimiento]: https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#mantenimiento
[extension]: https://duckdb.org/docs/2.0/core_extensions/ducklake
[spec]: https://ducklake.select/docs/stable/specification/introduction
[intro]: https://duckdb.org/docs/2.0/sql/introduction
[wai]: https://www.w3.org/WAI/WCAG22/Understanding/multiple-ways.html
[column]: https://duckdb.org/2026/11/10/ducks-in-a-column
[release]: https://duckdb.org/2026/10/21/announcing-duckdb-200
[patch]: https://duckdb.org/2026/11/20/announcing-duckdb-201
[wasm]: https://duckdb.org/docs/1.4/clients/wasm/overview
[archivo]: https://parquet.apache.org/docs/file-format/
[metadata]: https://duckdb.org/docs/2.0/data/parquet/metadata
[explain]: https://duckdb.org/docs/2.0/sql/statements/profiling
[profiling]: https://duckdb.org/docs/2.0/dev/profiling
[nulls]: https://duckdb.org/docs/2.0/sql/data_types/nulls
[agg]: https://duckdb.org/docs/2.0/sql/functions/aggregates
[windows]: https://duckdb.org/docs/2.0/sql/functions/window_functions
[qualify]: https://duckdb.org/docs/2.0/sql/query_syntax/qualify
[asof]: https://duckdb.org/docs/2.0/guides/sql_features/asof_join
[iem]: https://mesonet.agron.iastate.edu/request/download.phtml
[queries]: https://ducklake.select/docs/stable/specification/queries
[time]: https://ducklake.select/docs/stable/duckdb/usage/time_travel
[schema]: https://ducklake.select/docs/stable/duckdb/usage/schema_evolution
[feed]: https://ducklake.select/docs/stable/duckdb/advanced_features/data_change_feed
[deep]: https://motherduck.com/videos/ducklake-architecture-deep-dive/
[tuning]: https://duckdb.org/docs/2.0/guides/performance/how_to_tune_workloads
[metrics]: https://duckdb.org/docs/2.0/dev/metrics
[dl11]: https://ducklake.select/2026/10/21/ducklake-11/
[perf]: https://motherduck.com/videos/ducklake-performance-optimization/
[tips]: https://duckdb.org/docs/2.0/data/parquet/tips
