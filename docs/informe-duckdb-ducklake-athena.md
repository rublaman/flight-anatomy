# Qué añadir a Anatomía de un vuelo con DuckDB, DuckLake y Athena

**30 de diciembre de 2026 · Informe de prioridades y talleres**

Empezaría por una pregunta que sirve para las tres tecnologías. **¿Por qué el mismo vuelo suma 16, 20 o 30 minutos según cómo se lea?** En un ejemplo ficticio, 16 es el informe original, 20 es el corregido y 30 es un error reproducible al sumar archivos físicos. Quien pueda explicarlo sabrá también qué publicar en S3 y qué debe consultar Athena.

Mantendría la comparación real de los DL752 como entrada, GitHub Pages estático y el objetivo de 0 €/mes. La [guía](../web/tecnologia/index.html) ya presenta las novedades de 2.0 y el anuncio de Athena. El [recorrido actual](../PRODUCT.md) ya ofrece SQL, uniones, versiones, poda de archivos, retención y cobertura. La oportunidad es **hacer que el lector compruebe decisiones con resultados**, aprovechando esas mismas pantallas.

## Ejemplos para la hoja de ruta

La [hoja de ruta detallada](hoja-de-ruta.md) fija el orden de implementación de las 17 propuestas. Los números de taller identifican ejemplos de este informe. Para empezar por el motor, abre el taller 2 y continúa con el taller 1 para estudiar el catálogo.

| Ejemplo | Ampliación y lugar | Qué debe poder demostrar el alumno | Esfuerzo relativo |
|---|---|---|---|
| 1 | **¿16, 20 o 30?** Después de F4/M4, en Laboratorio | Reconstruir una corrección, detectar el doble conteo y elegir la exportación válida. | Bajo con la captura y el ejemplo local |
| 2 | **¿Por qué estima 34 si salen 2?** En el taller del DL752 | Leer un plan, comprobar los filtros y justificar los 97 minutos de diferencia. | Bajo |
| 3 | **Del portátil a Athena.** En Arquitectura, después de la exportación | Elegir entre una ruta S3 y una tabla de Glue, anticipar los límites y calcular el consumo. | Bajo en simulación, medio con prueba en AWS |
| 4 | **Dos avisos para un mismo vuelo.** En Cargar un lote | Distinguir campos opcionales, duplicados y correcciones contradictorias antes de escribir. | Medio |
| 5 | **Catálogo de solo lectura en el navegador.** Experimento independiente | Decidir con mediciones si un Frozen DuckLake compensa frente a los Parquet actuales. | Alto |

Las duraciones siguientes son propuestas didácticas. Los ejemplos locales se pueden probar sin modificar la web.

## Taller 1 · Qué cambió y qué publicarías · 15 minutos

**Predice.** Dos salidas ficticias del DL752 duran 10 y 6 minutos. La primera se corrige a 14. ¿Cuánto da el informe de ayer? ¿Y el de hoy? ¿Qué pasaría si todavía existiera el archivo con el 10?

**Comprueba.** Ejecuta el bloque completo en PowerShell desde la raíz con el entorno del proyecto. Amplía [primer_lago.py](../web/ejemplos/primer_lago.py) en un catálogo temporal independiente. La primera ejecución puede descargar la extensión oficial. El último cálculo provoca el error a propósito.

```powershell
@'
from pathlib import Path
from tempfile import TemporaryDirectory
import duckdb

with TemporaryDirectory() as d, duckdb.connect() as con:
    ruta = Path(d).as_posix().replace("'", "''")
    con.execute("INSTALL ducklake; LOAD ducklake")
    con.execute(f"""
        ATTACH 'ducklake::memory:' AS lago (
            DATA_PATH '{ruta}/', DUCKLAKE_VERSION '1.1',
            DATA_INLINING_ROW_LIMIT 0
        )
    """)
    con.execute("""
        BEGIN;
        CREATE TABLE lago.salidas (id INTEGER, vuelo VARCHAR, minutos INTEGER);
        INSERT INTO lago.salidas VALUES
            (1, 'DL752', 10), (2, 'DL810', 4), (3, 'DL752', 6);
        COMMIT;
    """)
    con.execute("UPDATE lago.salidas SET minutos = 14 WHERE id = 1")
    cambios = con.sql("""
        SELECT snapshot_id, change_type, id, minutos
        FROM lago.table_changes('salidas', 2, 2)
        ORDER BY id, change_type DESC
    """).fetchall()
    print("Cambios", cambios)
    for v in (1, 2):
        print(v, con.sql(f"""
            SELECT sum(minutos) FROM lago.salidas AT (VERSION => {v})
            WHERE vuelo = 'DL752'
        """).fetchall())
    print("Suma de archivos", con.sql(f"""
        SELECT sum(minutos)
        FROM read_parquet('{ruta}/**/*.parquet', union_by_name = true)
        WHERE vuelo = 'DL752'
    """).fetchall())
'@ | uv run --locked --no-python-downloads python -
```

| Lectura | Valores del DL752 | Total |
|---|---|---|
| Snapshot 1 | 10 + 6 | 16 min |
| Snapshot 2 | 14 + 6 | 20 min |
| Todos los Parquet del ensayo, sin aplicar la visibilidad del catálogo | 10 + 6 + 14 | 30 min |

En esta ejecución el archivo anterior sigue en disco. La lectura directa ignora qué fila quedó invalidada. El resultado físico depende del almacenamiento y del mantenimiento. **30 es el resultado de este ensayo**, no una regla de DuckLake. Los identificadores de versión pertenecen a cada catálogo y difieren de los de la captura F4.

**Práctica [F4](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#f4).** Elige la lectura y sigue el ID 1. Compara los archivos y las posiciones para justificar por qué se excluye el 10 y se conserva el 14. En este catálogo la corrección pasa de V2 a V3. El DL752 de septiembre suma 20 minutos dentro de una exportación de cinco salidas que suman 44 minutos.

**Reto de ingeniería.** [`table_changes`](https://ducklake.select/docs/stable/duckdb/advanced_features/data_change_feed) incluye ambos extremos. Para avanzar de 1 a 2 se pide el intervalo 2…2. Resta la imagen anterior y suma la nueva. Debe salir 16 − 10 + 14 = 20. Si vuelves a recibir el mismo lote, comprueba el último snapshot aplicado antes de sumar. Contrasta el resultado con [`AT (VERSION => 2)`](https://ducklake.select/docs/stable/duckdb/usage/time_travel). Al expirar historial puede perderse la posibilidad de reconstruir cambios.

## Taller 2 · Lo que estima el motor y lo que ocurrió · 10 minutos

Usa el [Parquet de septiembre](../web/public/datos/vuelos.parquet) desde la raíz en DuckDB local. En una sesión abierta con `uv run --locked --no-python-downloads python`, puedes ejecutar cada consulta con `import duckdb` y `print(duckdb.sql("""…""").fetchall())`. Para leer los planes con sus saltos de línea, usa `print(duckdb.sql("""EXPLAIN …""").fetchall()[0][1])`. La consola libre de la web utiliza otras tablas de práctica.

```sql
SELECT dof, tierra_salida_us, aire_us, tierra_llegada_us
FROM read_parquet('web/public/datos/vuelos.parquet')
WHERE aerolinea = 'DL' AND numero = '752'
  AND dof IN (DATE '2026-09-18', DATE '2026-09-25')
ORDER BY dof;
```

1. Anteponer [`EXPLAIN (SQL)`](https://duckdb.org/docs/2.0/sql/statements/profiling) en 2.0.1. Localizar la aerolínea, el número y las fechas en la consulta reescrita.
2. Cambiar el prefijo a `EXPLAIN`. En el plan local, la lectura de Parquet proyecta cuatro columnas y el filtro de fechas estima unas **34 filas**. Es una estimación que puede cambiar con los datos o el motor.
3. Probar `EXPLAIN ANALYZE` y seguir las **30 filas** que devuelve la lectura de Parquet hasta las **2** que pasan el filtro de fechas. Quitar el prefijo para ver ambas. Dividir las duraciones entre 60 000 000 solo al presentarlas. Comparar por fecha local BTS.

| Fecha | Puerta → despegue | En el aire | Aterrizaje → puerta | Total |
|---|---:|---:|---:|---:|
| 18 de septiembre | 13 | 299 | 10 | 322 min |
| 25 de septiembre | 105 | 306 | 8 | 419 min |
| Día 25 menos día 18 | +92 | +7 | −2 | **+97 min** |

**Práctica [Motor](http://127.0.0.1:5173/flight-anatomy/tecnologia/?lang=es&consulta=fases#motor).** La consulta de la guía proyecta el día, las tres duraciones en minutos, el total y el retraso. Retira y repón las fechas. Compara la estimación y la salida del mismo operador en el perfil en vivo o en la captura nativa. Explica por qué el filtro de la captura estima 34 filas y devuelve 2. Contrasta los 97 minutos de duración adicional con los retrasos de llegada de cada viaje.

## Taller 3 · El mismo informe en Athena · 15 minutos

**Estado de la preview.** [AWS la anunció el 1 de diciembre](https://aws.amazon.com/about-aws/whats-new/2026/12/amazon-athena-now-powered-by-duckdb/). [Athena con DuckDB](https://docs.aws.amazon.com/athena/latest/ug/use-duckdb.html) es un motor gestionado que se puede elegir en un grupo de trabajo. Admite consultas desde la consola, SDK y clientes SQL, resultados en Arrow y un controlador ADBC. La [extensión de Athena en el cliente local](https://docs.aws.amazon.com/athena/latest/ug/connect-with-duckdb-extension-attach.html) permite enviar trabajo al servicio. Dentro de Athena, [AWS excluye `ATTACH`, `INSTALL`, los archivos DuckDB y las funciones de DuckLake](https://docs.aws.amazon.com/athena/latest/ug/duckdb-functions.html).

**¿Qué llevar a AWS?** Exportar desde una versión fija, verificar el manifiesto y usar solo el Parquet publicado de la ruta y el mes elegidos. El snapshot se resuelve en local. El manifiesto conserva la procedencia. Leer el directorio interno del lago repetiría el error del primer taller.

| Entrada elegida en la simulación | Qué permite la preview |
|---|---|
| Catálogo DuckLake local | Incompatible. Volver a la exportación. |
| `read_parquet('s3://…/vuelos.parquet')` | Consulta directa en un único nodo de ejecución. |
| Tabla Hive con Parquet en Glue o tabla Iceberg compatible, incluida v3 | Un `SELECT` apto puede repartirse entre varios nodos. Registrar la tabla no garantiza que se distribuya. |
| [Consulta con `ASOF JOIN`](../web/src/sql/guia/guia-athena-asof.sql) para buscar el DL752 anterior a cada viernes | Un solo nodo bajo las reglas actuales, incluso con tablas registradas. En el control local se obtienen el 17 y el 24 de septiembre. |

Fuentes de AWS sobre [formatos](https://docs.aws.amazon.com/athena/latest/ug/duckdb-data-formats.html) y [ejecución distribuida](https://docs.aws.amazon.com/athena/latest/ug/duckdb-query-execution.html). Para optar a varios nodos, el máximo de DPU debe ser al menos 8 o quedar sin fijar. [DuckDB Scales](https://duckdb.org/2026/12/01/duckdb-scales) es la tecnología distribuida anunciada en diciembre. Quack resuelve la conexión cliente-servidor.

**Prueba de aceptación.** Ejecutar primero esta consulta en local. En una prueba opcional con AWS, sustituir únicamente la fuente por la ruta S3 del mismo archivo y después por la tabla de Glue que lo representa. Comparar además las dos filas del taller 2, con fechas y microsegundos exactos. Dos totales iguales podrían ocultar sustituciones.

```sql
SELECT count(*) AS operaciones,
       count(DISTINCT id_vuelo) AS ids,
       count(tierra_salida_us) AS salidas_medidas,
       count(aire_us) AS vuelos_medidos,
       count(tierra_llegada_us) AS llegadas_medidas
FROM read_parquet('web/public/datos/vuelos.parquet');
```

| Entrega independiente | Snapshot | Operaciones e IDs distintos | Mediciones de salida / aire / llegada |
|---|---:|---:|---:|
| [Septiembre](../web/public/datos/manifest.json) | 7 | 874 | 869 / 869 / 869 |
| [Agosto](../web/public/datos/2026-08/manifest.json) | 13 | 916 | 876 / 876 / 876 |

**Práctica [Athena](http://127.0.0.1:5173/flight-anatomy/arquitectura/?lang=es#athena).** Alterna archivo, tabla y unión. Predice si la ejecución puede repartirse. Después distingue filas, bytes leídos y consumo de cómputo. La web simula el recorrido. Con una [tarifa ilustrativa](https://aws.amazon.com/athena/pricing/) de 0,35 USD por DPU·h, 8 000 DPU·ms equivalen a unos 0,00078 USD de cómputo. El coste real del DL752 sigue sin medir.

**Si se hace una prueba real**, elegir una [región de la preview](https://docs.aws.amazon.com/athena/latest/ug/duckdb-availability.html), por ejemplo Irlanda, y usar S3 en la [misma región](https://docs.aws.amazon.com/athena/latest/ug/duckdb-considerations-limitations.html). Grupo de trabajo aislado, permisos mínimos y sin credenciales en Pages. Registrar fecha, región, motor efectivo, hash, consulta, tiempo y `DpuConsumedInMillis` de `GetQueryExecution`. Dividir el consumo entre 3 600 000 y multiplicarlo por la tarifa regional. `DpuCount` es el pico. [El corte por bytes no se aplica](https://docs.aws.amazon.com/athena/latest/ug/duckdb-usage-and-costs.html). Limitar DPU y vigilar tiempo y gastos asociados, incluidos S3 y Glue. Eliminar los recursos del ensayo al terminar. Con un archivo de vuelos de **20 235 bytes** en septiembre interesa validar portabilidad. Para estudiar escalado haría falta otra carga.

## Qué merece espacio en la guía técnica

### DuckDB 2.0 LTS

La [versión 2.0.0 del 21 de octubre](https://duckdb.org/2026/10/21/announcing-duckdb-200) y el [parche 2.0.1 del 20 de noviembre](https://duckdb.org/2026/11/20/announcing-duckdb-201) son las referencias del informe. El [calendario](https://duckdb.org/release_calendar) sitúa 2.0.2 en enero de 2027, con fecha provisional.

| Familia de novedades | Cómo aprovecharla |
|---|---|
| E/S asíncrona en Parquet, CSV y almacenamiento nativo. Mejoras en descarte de grupos de filas y CTE recursivas | El simulador de hilos ya existe. Añadir a la lectura real los grupos examinados y las filas que salen de cada operador. Un grupo leído de uno disponible en el taller 2 impide atribuir el resultado a saltarse grupos. |
| `EXPLAIN (SQL)`, analizador PEG predeterminado y mejor localización de errores | Comparar el SQL escrito, el optimizado y la ejecución. Dar al lector un paréntesis sin cerrar para que lo repare. |
| `VARIANT` integrado con Parquet y separación de campos comunes, funciones para modificar copias JSON | Taller 4. Recibir avisos ficticios con puerta opcional y motivo de cancelación. Conservar el original, tipar los campos estables y distinguir un dato ausente de un cero. |
| Triggers y CTE que escriben datos | En una tabla nativa de ensayo, auditar una corrección y probar una reversión. Comparar el registro de auditoría con el historial que mantiene DuckLake. |
| `NEAREST`, `$variable`, esquemas anidados, `FETCH FIRST` y agrupación con `UNNEST` | Mostrar los vuelos más parecidos por duración con una distancia explícita. Para METAR hay que respetar el instante del hito, ya que el parte más cercano podría ser posterior. |
| Quack mejorado, `CONNECT` y `DISCONNECT`, consultas remotas y mejoras en las extensiones Iceberg y Delta | Comparar dónde se ejecuta una agregación y qué viaja por la red. Dejar los servidores como ampliación opcional. |
| Formato nativo 2.0, cambios de zonas horarias, cliente Python, CLI para agentes, API C v2 y repositorios de extensiones | Mantener Parquet como contrato entre versiones. Verificar los cuatro relojes BTS al actualizar. Reservar la extensibilidad para una lectura avanzada. |

Consultar el [índice de novedades](https://duckdb.org/docs/2.0/whats_new_in_the_docs), las [mejoras del cliente y la terminal](https://duckdb.org/2026/10/26/gems-of-duckdb-200) y la [guía de migración](https://duckdb.org/docs/2.0/operations_manual/migration). El formato nativo nuevo por defecto no se abre en motores anteriores. Las lambdas con una sola flecha quedan desactivadas por defecto.

**Taller 4 · La corrección ambigua, 10 minutos.** Para el mismo ID llegan dos puertas distintas. Probar primero `GROUP BY id HAVING count(*) > 1`. Separar repetición idéntica de contradicción y rechazar la segunda hasta resolverla. En **2.0.1** se revirtió el cambio de 2.0.0 y `MERGE` y `UPDATE ... FROM` pueden aplicar varias coincidencias con resultado no determinista. El alumno debe demostrar que invertir el orden de entrada conserva la decisión. El parche también restringe el alcance de secretos por host y bucket.

### DuckLake 1.1

La [especificación](https://ducklake.select/docs/stable/specification/introduction) define cómo un catálogo SQL describe las tablas y su historia. La extensión de DuckDB interpreta esos metadatos. Los datos pueden residir en Parquet o, para lotes pequeños, dentro del catálogo. En este proyecto la base del catálogo es DuckDB local. El [anuncio de 1.1](https://ducklake.select/2026/10/21/ducklake-11/) separa dos grupos de cambios.

| Qué cambia | Para qué sirve en el proyecto |
|---|---|
| **Requiere formato 1.1.** Estadísticas de cadenas con indicador de exactitud y número de grupos de filas por archivo | Pedir al alumno que decida si basta el catálogo para responder un mínimo o hace falta abrir el archivo. Los archivos previos a una migración pueden carecer del recuento. |
| **Requiere formato 1.1.** Particiones desde la época Unix, vectores de borrado de varias versiones en Puffin, esquemas anidados, tipo `NULL`, cambios de nombres internos y `VARIANT` dentro de catálogos PostgreSQL o SQLite | Comparar el mismo mes en años distintos y explicar cómo persiste una eliminación. Reservar la interoperabilidad y los tipos para el nivel avanzado. |
| **Mejoras de la extensión también sobre 1.0.** Orden y partición al crear tablas, opciones en DDL, descarte con `OR`, `IS NULL`, campos de estructuras y filtros de unión, compactación por ventana e importación de más tipos Parquet | Ampliar la matriz de rutas con un filtro de nulos. Comparar archivos candidatos y leídos, conservando el resultado. Ensayar compactación en una copia y [previsualizar la expiración](https://ducklake.select/docs/stable/duckdb/maintenance/expire_snapshots) sin tocar los snapshots del piloto. |

**Experimento 5 · ¿Conviene publicar un catálogo congelado?** El patrón [Frozen DuckLake](https://ducklake.select/2025/10/24/frozen-ducklake/) permite distribuir una copia de lectura. Preparar una muestra pública y aislada, comprobar compatibilidad de formato y extensión con el Wasm fijado, las rutas bajo `/flight-anatomy/` y las solicitudes HTTP por rango. Comparar con el manifiesto actual usando el mismo mes, dispositivo y consulta. Medir bytes, peticiones y mediana de cinco primeras cargas con caché vacía. Solo ampliarlo si mantiene la paridad y ofrece una ventaja verificable. Nunca exponer el catálogo de trabajo.

## Qué se está usando este mes

Son casos publicados por sus protagonistas, anuncios y una prueba de terceros. Permiten identificar usos concretos, sin estimar cuota de mercado ni prometer mejoras de rendimiento.

| Diciembre de 2026 | Qué aporta al proyecto |
|---|---|
| [29 · Comunidad DuckDB Korea](https://duckdb.org/2026/12/29/duckdb-korea-community-roadmap-2027) | Propone sesiones prácticas de 30 minutos para 2027. Combinar los talleres 1 y 2 y reservar cinco minutos para defender la decisión de publicación. |
| [23 · Hex](https://duckdb.org/2026/12/23/hex-agent-infrastructure) | Usa DuckDB integrado en procesos de trabajo y resultados Arrow. Al cambiar una entrada, enseñar qué pasos dependen de ella y cuáles pueden reutilizarse. |
| [16 · dux, preview local](https://duckdb.org/2026/12/16/dux-preview) | Las vistas previas de expresiones y CTE sugieren mostrar las filas intermedias de una unión antes de calcular el total. |
| [15 · AccessMRF](https://duckdb.org/2026/12/15/accessmrf-browser-healthcare-prices) | Usa DuckDB-Wasm y Frozen DuckLake sobre datos públicos. Su reconstrucción periódica ilustra por qué hay que mostrar la fecha de la copia consultada. |
| [8 · OpenEverest](https://openeverest.io/blog/ducklake-duckdb-on-openeverest/) | Integra DuckLake con catálogo PostgreSQL y datos en S3. Sirve para separar en el diagrama quién guarda los metadatos y quién ejecuta SQL. |
| [6 · Onehouse prueba Athena](https://www.onehouse.ai/blog/aws-athena-on-duckdb-teardown) | El proveedor compara 103 consultas TPC-DS a 100 GB y 1 TB y observa diferencias entre capacidad solicitada y usada. Sus modelos de capacidad difieren. Adoptaría el registro de consumo real, sin extrapolar sus cifras. |
| [1 · Atlan](https://duckdb.org/2026/12/01/atlan-metadata-platform-duckdb) | Ejecuta DuckDB dentro de procesos Python que leen y escriben en S3. Es un buen ejemplo para distinguir almacenamiento remoto de ejecución distribuida. |

## Lecturas prácticas adicionales · 30 de diciembre de 2026

| Por dónde empezar | Qué mirar | Ejercicio para los vuelos |
|---|---|---|
| [Seagull, Universidad de Aalborg · 9 dic.](https://gizmodata.com/blog/seagull-hardcharger-migration) | El equipo procesa señales de barcos y reconstruye trayectorias con huecos. Explica por qué su primera limpieza de DuckLake dejó archivos en disco. | Distinguir una posición observada de un tramo estimado. En una copia de ensayo, comparar versiones visibles y archivos conservados. |
| [MotherDuck · 24 dic.](https://motherduck.com/blog/a-holiday-movie-picker-featuring-every-duckdb-use-case/) · [Código del taller](https://github.com/sspaeti/xmas-movie-planner/blob/main/steps/2_lakehouse.sql) | Una demostración con DuckDB 2.0.1 crea un historial diario y compara fechas. | Anotar qué lote creó cada versión y recuperar el informe anterior. |
| [DuckLake por dentro](https://ducklake.select/docs/stable/specification/queries) · [Prueba de la revisión del piloto](https://github.com/duckdb/ducklake/blob/08089b16dc8a18ce04abb6efd87e25cb4d64803a/test/sql/table_changes/ducklake_table_changes.test) | La especificación relaciona archivos de datos y borrados. La prueba enseña entradas y resultados esperados por snapshot. | Localizar el cambio que invalida los 10 minutos del taller 1. |
| [DuckDB por dentro](https://duckdb.org/docs/2.0/internals/overview) · [Prueba oficial de 2.0.1](https://github.com/duckdb/duckdb/blob/v2.0.1/test/sql/sql_export/explain_sql_roundtrip.test) | Seguir el SQL desde el analizador hasta la ejecución. El equipo comprueba que el SQL reescrito conserva el resultado. | Ejecutar la consulta del taller 2 y su reescritura. Comparar ambos viajes y las tres duraciones. |
| [Athena · Demostración en japonés del 4 dic.](https://dev.classmethod.jp/articles/athena-duckdb-extension/) · [Guía de AWS](https://docs.aws.amazon.com/athena/latest/ug/connect-with-duckdb-extension-query.html) · [Repositorio](https://github.com/aws/duckdb-athena/blob/main/docs/usage.md) | Distinguir qué parte de la consulta envía la extensión a Athena y qué parte resuelve el cliente. Una unión con datos locales puede transferir tablas enteras. | Comparar una agregación remota y una unión con un CSV local. Revisar el plan y las consultas registradas en Athena. |

**Para seguir las novedades** conviene consultar el [blog de DuckDB](https://duckdb.org/news/), el [blog de DuckLake](https://ducklake.select/news/) y las [notas de Athena](https://docs.aws.amazon.com/athena/latest/ug/release-notes.html). Los enlaces a versiones concretas conservan los ejemplos aplicables al piloto. Los artículos y repositorios externos se revisaron sin ejecutar sus proyectos.

## Evidencia y límites

- Verificados los SHA-256 y recuentos de los cinco Parquet de ambos manifiestos. Las dos consultas de septiembre dieron los mismos valores en DuckDB **2.0.1** y DuckDB-Wasm **1.32.0** con motor **1.4.3** en Node. El plan se midió en nativo. `npm --prefix web run check:data` pasó en ambos meses, variantes `mvp` y `eh`.
- El taller 1 se ejecutó en un catálogo temporal con DuckLake **1.1**, extensión `08089b16dc`, sin guardar filas en el catálogo. Las cifras del caso real proceden de BTS. Los partes de IEM son observaciones y las subfases derivadas de adsb.lol son estimaciones bajo ODbL 1.0. [Procedencia y licencias](../README.md).
- La [fase 5](hoja-de-ruta.md#fase-5--evaluar-otras-arquitecturas) incorpora ensayos locales de Frozen DuckLake, Quack y dbt. La [prueba de compatibilidad](architecture.md#experimentos-locales-de-arquitectura) con Wasm se detuvo al abrir el archivo de metadatos, antes de medir rendimiento. No se ejecutaron consultas en AWS ni se evaluó el aprendizaje con participantes.
