# Almacenamiento y cargas del lago

El MVP usa DuckLake 1.1 sobre un catálogo DuckDB local. El catálogo registra qué archivos pertenecen a cada tabla y snapshot. Los datos de negocio se escriben en Parquet. Cada ruta dirigida y mes se carga y exporta por separado. [Arquitectura general](architecture.md)

## 1. Directorios y responsabilidades

Las rutas de este ejemplo son relativas a la raíz del repositorio. `--datos` cambia la raíz de los tres primeros directorios, cuyo valor por defecto es `data`.

~~~text
data/
  raw/
    bts/bts-2026-08.zip/<sha256>.zip
    bts/bts-2026-09.zip/<sha256>.zip
    metar/metar-JFK-LAX-2026-09.csv/<sha256>.csv
    adsb/DL752-traza-nativa-2026-09-19.json/<sha256>.json
    adsb/DL752-traza-nativa-2026-09-26.json/<sha256>.json
  lake/
    catalog.duckdb
    parquet/main/
      identidad/ducklake-<uuid>.parquet
      lotes/ducklake-<uuid>.parquet
      vuelos/ducklake-<uuid>.parquet
      hitos/ducklake-<uuid>.parquet
      duraciones/ducklake-<uuid>.parquet
      detalle_adsb/ducklake-<uuid>.parquet
  pilot/entregas/<sha256-del-manifiesto>/
    manifest.json
    vuelos.parquet
    hitos.parquet
    adsb.parquet
web/
  public/datos/            Entrega predeterminada de septiembre
  public/datos/2026-08/    Entrega de agosto de JFK-LAX
  dist/datos/              Copia generada por Vite para el despliegue
~~~

| Ubicación | Uso |
| --- | --- |
| `data/raw` | Originales por huella y con su formato de origen. El ZIP de BTS se conserva y solo se extrae su CSV durante la carga. Los JSON de adsb.lol son los miembros nativos ya extraídos del archivo diario. |
| `data/lake/catalog.duckdb` | Metadatos de DuckLake en un archivo DuckDB. Registra el esquema, snapshots, ruta base de datos, referencias a archivos, estadísticas y visibilidad por snapshot. |
| `data/lake/parquet/main/<tabla>` | Parquet internos gestionados por DuckLake. `main` es el esquema y el nombre de archivo lo asigna el motor. |
| `data/pilot/entregas/<sha256-del-manifiesto>` | Exportación de un snapshot fijo. Aplica el contrato público y conserva los recuentos, las huellas y el origen de la evidencia. `adsb.parquet` aparece solo si hay subfases. |
| `web/public/datos` → `web/dist/datos` | La entrega elegida se incorpora como conjunto. Vite copia esos archivos a la compilación, que Pages sirve bajo `/flight-anatomy/datos/`. |

El catálogo y los archivos internos del lago se mantienen juntos fuera de Git. El `DATA_PATH` del catálogo activo es una ruta absoluta. Las referencias de archivo son relativas al directorio de tabla, bajo el esquema `main`. Si se necesita otra ubicación, prepara allí un catálogo con `--datos` y los originales archivados. Copiar solamente `catalog.duckdb` no permite leer los datos. [Rutas de DuckLake](https://ducklake.select/docs/stable/duckdb/usage/paths)

## 2. Qué contiene el catálogo activo

La aplicación adjunta el catálogo como `lago` con `DUCKLAKE_VERSION '1.1'`, `DATA_PATH '<raíz-de-datos>/lake/parquet/'` y `DATA_INLINING_ROW_LIMIT 0`. Incluso las tablas pequeñas de identidad y lotes escriben sus filas en Parquet. [Conexión y opciones de DuckLake](https://ducklake.select/docs/stable/duckdb/usage/connecting) · [Data inlining](https://ducklake.select/docs/stable/duckdb/advanced_features/data_inlining)

El snapshot **0** corresponde al catálogo inicial. El **1** conserva la ventana piloto del 17 al 26 de septiembre de 2026. El **7** reúne los seis lotes de septiembre. El **13** añade los seis lotes de agosto y mantiene activos los doce lotes. DuckLake registra el ID del lote como mensaje de cada commit. El número de archivos internos puede cambiar cuando se confirma una revisión.

| Snapshot | Fechas locales observadas | Rutas dirigidas | Operaciones | Parquet de `vuelos` |
| ---: | --- | ---: | ---: | ---: |
| 1 | 17–26 de septiembre | 1 | 288 | 1 |
| 7 | 1–30 de septiembre | 6 | 4.221 | 6 |
| 13 | 1 de agosto–30 de septiembre | 6 | 8.546 | 12 |

El panel de arquitectura cambia el inventario y muestra la consulta `ATTACH … (READ_ONLY, SNAPSHOT_VERSION …)` para cada versión. `ducklake_snapshots` enumera las confirmaciones y `ducklake_list_files` lista los archivos de una tabla visibles en la versión elegida. El snapshot de la entrega web de septiembre es el 7, aunque el lote siga activo en el 13. [Explorar snapshots en local](http://localhost:5173/flight-anatomy/arquitectura/#catalogo) · [Lectura histórica](https://ducklake.select/docs/stable/duckdb/usage/time_travel) · [Inventario de archivos](https://ducklake.select/docs/stable/duckdb/metadata/list_files)

| Tabla en `lago.main` | Filas en snapshot 13 | Parquet visibles | Campos y clave lógica |
| --- | ---: | ---: | --- |
| `identidad` | 1 | 1 | `id_catalogo VARCHAR`, UUID generado al crear el modelo. Identifica el catálogo al que pertenece un número de snapshot. |
| `lotes` | 13 | 13 | `id_lote`, `origen`, `destino` y `reglas_sha256` como texto. `inicio` y `fin` como `DATE`. `fuentes` y `recuentos` son JSON en `VARCHAR`. `activo BOOLEAN` indica la revisión seleccionable de cada ruta y mes. El piloto original figura como inactivo desde la primera carga mensual. |
| `vuelos` | 8.546 | 12 | Clave `id_vuelo`. Incluye `id_lote`, `dof DATE`, ambos aeropuertos, código e ID DOT de aerolínea, número de vuelo, matrícula, reloj programado, estado, minutos de retraso por categoría, total BTS y evidencia adicional de puerta. |
| `hitos` | 34.184 | 12 | Clave `id_vuelo, tipo_hito`. Incluye `id_lote`, campo BTS, reloj local, aeropuerto, instante UTC en microsegundos, estado e ID de evento. Incluye estado METAR, hora, texto, variables de superficie y huella del CSV cuando hay informe. |
| `duraciones` | 25.638 | 12 | Clave `id_vuelo, fase`. Incluye `id_lote`, `hito_inicio` y `hito_fin` por tipo, estado de fase y `duracion_us BIGINT` anulable. |
| `detalle_adsb` | 18 | 1 | Clave `id_vuelo, fase, subfase`. Incluye `id_lote`, estado, duración, límites UTC opcionales y SHA-256 del JSON fuente. |

| Ruta dirigida | Comparables en agosto | Comparables en septiembre |
| --- | ---: | ---: |
| JFK → LAX | 876 | 869 |
| LAX → JFK | 866 | 861 |
| JFK → SFO | 594 | 603 |
| SFO → JFK | 590 | 601 |
| ATL → ORD | 608 | 624 |
| ORD → ATL | 612 | 619 |
| **Total** | **4.146** | **4.177** |

El denominador de `recuentos.cobertura_fases` es el número de operaciones completadas sin desvío de esa ruta y mes. Cada fase informa `elegibles`, `validas` y los recuentos por estado. Las cancelaciones y desvíos se cuentan aparte y tienen fases `no_aplica`. Agosto suma 4.325 operaciones, 154 canceladas y 25 desviadas. Septiembre suma 4.221 operaciones, 30 canceladas y 14 desviadas. En septiembre los campos de primera salida y tiempo adicional fuera de puerta aparecen en 34 operaciones.

Las tablas de vuelos y evidencia conservan `id_lote`. Las claves lógicas y las referencias se validan en SQL antes del commit. Para vincular una duración a sus dos hitos se usa `id_lote`, `id_vuelo` y el tipo de cada extremo. Se leen las tablas a través del catálogo porque este decide qué archivos y filas corresponden al snapshot. La exportación pública aplana las tres duraciones en `vuelos.parquet` y guarda `hitos` y `detalle_adsb` en archivos aparte. [Contrato público](architecture.md#5-contrato-público-y-ejecución-web)

### Distribución por ruta y fecha

La carpeta de tabla es el nivel de organización física. La ruta y las fechas se almacenan como columnas. Por ejemplo, la ventana `[2026-09-01, 2026-10-01)` usa la fecha local BTS. JFK → LAX y LAX → JFK tienen lotes distintos. Los hitos y los días de las trazas se resuelven en UTC. Una operación nocturna puede tener todos sus hitos UTC al día siguiente de su `dof`. [Rutas y particiones de DuckLake](https://ducklake.select/docs/stable/duckdb/usage/paths)

En el snapshot 13, los doce Parquet internos de `vuelos` se reparten entre los dos meses. Cada archivo contiene una sola ruta y un solo mes porque así se escribieron los lotes. La tabla tiene cero particiones declaradas. DuckLake usa los rangos de fecha de cada archivo para excluir los que quedan fuera del filtro. Las carpetas de la web son entregas estáticas por mes. [Particionado y descarte de archivos en DuckLake](https://ducklake.select/docs/stable/duckdb/advanced_features/partitioning)

En una conexión con el catálogo adjunto como `lago`, ejecuta esta consulta y repítela sin `WHERE`. El plan del snapshot 13 informó 6 archivos con el filtro y 12 sin él.

~~~sql
EXPLAIN ANALYZE
SELECT sum(retraso_salida_min)
FROM lago.vuelos
WHERE dof >= DATE '2026-08-01' AND dof < DATE '2026-09-01';
~~~

### Filtros de origen y fecha

La [matriz de la guía](http://localhost:5173/flight-anatomy/tecnologia/#filtros-lago) usa las 8.546 operaciones de las seis rutas del snapshot 13. El catálogo local tiene formato DuckLake 1.1. La [extensión de DuckLake para DuckDB 2.0](https://ducklake.select/2026/10/21/ducklake-11/#smarter-file-pruning) también puede descartar archivos con condiciones `OR` entre columnas en catálogos 1.0.

| Filtro sobre `lago.vuelos` | Parquet leídos de 12 | Filas que entrega el lector | Operaciones que cuenta `count(*)` |
| --- | ---: | ---: | ---: |
| Origen JFK | 4 | 3.015 | 3.015 |
| Fecha local BTS del 25 de septiembre de 2026 | 6 | 150 | 150 |
| Ambas condiciones (`AND`) | 2 | 54 | 54 |
| Al menos una condición (`OR`) | 8 | 5.758 | 3.111 |

En el plan de `OR`, el operador `FILTER` recibe 5.758 filas de `DUCKLAKE_SCAN` y entrega 3.111 a la agregación. Las 54 salidas de JFK del día 25 están en los dos recuentos individuales. Para calcular la unión se restan una vez, de modo que 3.015 + 150 − 54 = 3.111. El cambio de filtro cambia la pregunta. Estas cifras miden archivos y filas, sin comparar velocidades.

Para regenerar [la captura](../web/src/filtros-lago.json) necesitas el catálogo original del piloto, sus Parquet y la extensión DuckLake instalada. Desde la raíz ejecuta `uv run --locked --no-python-downloads python web/scripts/capturar-filtros.py`. El [script](../web/scripts/capturar-filtros.py) abre el snapshot en modo de solo lectura y contrasta la identidad, los nombres de archivo y los recuentos con [el inventario de Arquitectura](../web/src/perfil-lago.json).

La captura registra DuckDB 2.0.1 y la revisión de la extensión. Cada consulta se comprueba con [`EXPLAIN ANALYZE`](https://duckdb.org/docs/2.0/sql/statements/profiling#explain-analyze) en JSON. Para identificar los archivos se agrupan las coincidencias por `filename` y se exige que el número de grupos coincida con `Total Files Read`. Si se lee algún archivo sin coincidencias, el script detiene la generación porque el agrupamiento no permite identificarlo.

## 3. Cargas y reejecución

1. **Seleccionar entradas.** El mes identifica el ZIP de BTS y se comparte entre rutas. El CSV METAR se archiva por pareja de estaciones y mes y se reutiliza en ambos sentidos. Si falta el original de BTS o IEM, `cargar` lo descarga. Para el par DL752 usa las fechas UTC de las trazas archivadas que encuentre. Cada original se copia o descarga a un temporal, se calcula su SHA-256 y se incorpora al archivo local por huella.
2. **Preparar tablas temporales.** Se valida la cabecera del CSV, se filtran origen, destino y fecha local, y se normalizan los cuatro hitos por vuelo en DuckDB. El modelo calcula tres fases por vuelo, añade el último METAR compatible y genera el detalle ADS-B solo para las trazas asociadas. El CSV extraído y las tablas temporales se eliminan al terminar la ejecución normal del proceso.
3. **Identificar el lote.** El ID combina la ruta dirigida, los límites de la ventana, las huellas e inventario de las entradas y la revisión de las reglas. Un original con otra huella, una fuente opcional omitida o un cambio en el código de cálculo pueden producir otro lote.
4. **Validar y confirmar.** La preparación termina antes de abrir la transacción. Repetir el ID activo de una ruta y mes valida el contenido y devuelve el snapshot vigente. Una revisión nueva sustituye las filas de esa ventana dentro de la transacción. Los controles comprueban claves, referencias, recuentos, hitos por vuelo y concordancia con el total BTS si las tres fases son válidas. La validación fallida revierte el cambio. Un ZIP sin operaciones para la ventana se rechaza antes de sustituir un lote.
5. **Exportar.** Se indica el snapshot, la ruta y el mes. El exportador abre el snapshot en solo lectura y revalida el lote seleccionado. Escribe y verifica los Parquet en un directorio temporal y mueve el conjunto terminado a `pilot/entregas/<sha256-del-manifiesto>`.

| Entrada u opción | Comportamiento |
| --- | --- |
| `--datos <carpeta>` | Raíz de originales, catálogo y exportaciones. Es común a `cargar` y `exportar`. Una raíz distinta crea un catálogo independiente. |
| `--ruta <origen-destino> --mes <AAAA-MM>` | Selecciona la ventana mensual por fecha local BTS. Los aeropuertos habilitados están en `flight_anatomy/rutas.py`. Por defecto, `cargar` usa JFK-LAX de septiembre de 2026. |
| `--bts <zip>` | Importa un ZIP BTS local que contenga un único CSV con las columnas esperadas. Puede utilizarse para fijar la revisión de BTS. |
| `--metar <csv>` | Importa CSV de IEM con horas UTC. Se puede repetir. Por defecto se usa el original mensual archivado para los aeropuertos de la ruta o se descarga con un margen de un día al inicio y dos al final. |
| `--sin-metar` | Genera un candidato con los hitos BTS y el estado meteorológico `sin_datos`. Sustituye el lote activo si se aplica sobre el catálogo habitual. |
| `--traza AAAA-MM-DD=<json>` | Importa un miembro readsb de una de las fechas UTC del piloto, 2026-09-19 o 2026-09-26. Se admite una opción por día. Si se indica al menos una, se utilizan las trazas pasadas explícitamente. |
| `--sin-adsb` | Genera un candidato sin detalle ADS-B. La entrega omite `adsb.parquet`. |
| `exportar --snapshot <id>` | Lee ese snapshot de la raíz indicada. `--ruta` y `--mes` son necesarios cuando el snapshot tiene varios lotes activos. El ID es local al catálogo. |

Ejecuta una carga a la vez por catálogo. Si quieres reproducir exactamente el inventario de una entrega, conserva los originales en sus rutas archivadas y verifica sus huellas contra el manifiesto. Importar un CSV METAR explícito recalcula su intervalo de cobertura a partir de las filas y puede cambiar la identidad del lote aunque el CSV tenga los mismos bytes.

## 4. Operación desde PowerShell

### Cargar y exportar el piloto habitual

~~~powershell
uv sync --locked --no-python-downloads
$cargaJson = uv run --locked --no-python-downloads python -B -m flight_anatomy.pilot cargar --datos data --ruta JFK-LAX --mes 2026-09
if ($LASTEXITCODE -ne 0) { throw 'Falló la carga del piloto' }
$carga = $cargaJson | ConvertFrom-Json

$entrega = uv run --locked --no-python-downloads python -B -m flight_anatomy.pilot exportar --datos data --snapshot $carga.snapshot --ruta JFK-LAX --mes 2026-09
if ($LASTEXITCODE -ne 0) { throw 'Falló la exportación del snapshot' }
$entrega
~~~

La carga devuelve `id_lote`, `snapshot`, `reutilizado` y los recuentos. La entrega generada queda en la ruta mostrada. La publicación toma el conjunto que se incorpora a `web/public/datos`. [Verificación y publicación](architecture.md#6-operación-publicación-y-verificación)

### Inspeccionar un snapshot en solo lectura

~~~powershell
@'
from pathlib import Path
import duckdb
from flight_anatomy.lago import conectar

with duckdb.connect() as con:
    con.execute("SET TimeZone = 'UTC'")
    conectar(con, Path("data"), snapshot=13)
    print(con.execute("""
        SELECT snapshot_id, snapshot_time::VARCHAR AS hora_utc, author, commit_message
        FROM ducklake_snapshots('lago')
        ORDER BY snapshot_id
    """).fetchall())
    print(con.execute("""
        SELECT data_file, data_file_size_bytes, delete_file
        FROM ducklake_list_files('lago', 'vuelos', schema => 'main', snapshot_version => 13)
    """).fetchall())
    print(con.execute("""
        SELECT v.dof, d.fase, d.estado, d.duracion_us,
               h1.campo_bts AS campo_inicio, h1.instante_utc_us AS inicio_utc_us,
               h2.campo_bts AS campo_fin, h2.instante_utc_us AS fin_utc_us
        FROM lago.vuelos v
        JOIN lago.duraciones d USING (id_lote, id_vuelo)
        JOIN lago.hitos h1 ON h1.id_lote = d.id_lote AND h1.id_vuelo = d.id_vuelo
                          AND h1.tipo_hito = d.hito_inicio
        JOIN lago.hitos h2 ON h2.id_lote = d.id_lote AND h2.id_vuelo = d.id_vuelo
                          AND h2.tipo_hito = d.hito_fin
        WHERE v.id_vuelo = ?
        ORDER BY h1.instante_utc_us
    """, ["bts/2026-09-25/19790/752/JFK/LAX/2035"]).fetchall())
'@ | uv run --locked --no-python-downloads python -B -
~~~

### Ensayar una revisión en otro catálogo

Este ejemplo conserva la estructura de los originales y usa una raíz nueva dentro de `data`. Ejecuta los comandos de carga y exportación con la misma raíz.

~~~powershell
$raizEnsayo = Join-Path data ("ensayo-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $raizEnsayo -ErrorAction Stop | Out-Null
Copy-Item -LiteralPath 'data/raw' -Destination (Join-Path $raizEnsayo 'raw') -Recurse -ErrorAction Stop

$revisionJson = uv run --locked --no-python-downloads python -B -m flight_anatomy.pilot cargar --datos $raizEnsayo --ruta JFK-LAX --mes 2026-09 --sin-metar
if ($LASTEXITCODE -ne 0) { throw 'Falló la carga de ensayo' }
$revision = $revisionJson | ConvertFrom-Json
uv run --locked --no-python-downloads python -B -m flight_anatomy.pilot exportar --datos $raizEnsayo --snapshot $revision.snapshot --ruta JFK-LAX --mes 2026-09
if ($LASTEXITCODE -ne 0) { throw 'Falló la exportación de ensayo' }
~~~

Las pruebas confirman que al sustituir JFK–LAX en septiembre se conservan JFK–LAX de octubre y LAX–JFK de septiembre. En el catálogo real, repetir el mes completo de JFK–LAX reutilizó el snapshot 7. El snapshot 1 se puede seguir exportando con `exportar --snapshot 1`. Los campos BTS añadidos después quedan nulos en esa exportación.

## 5. Retención y reglas de sustitución

El CLI no programa caducidad de snapshots ni limpieza física de archivos. El reemplazo de un lote cambia las filas visibles en el nuevo snapshot. Un snapshot previo puede seguir referenciando los Parquet anteriores. Antes de retirar snapshots, identifica los que respaldan entregas que quieras reproducir desde el lago. Conserva también los originales y las versiones de las reglas si necesitas recalcular una entrega. [Limpieza de archivos de DuckLake](https://ducklake.select/docs/stable/duckdb/maintenance/cleanup_of_files) · [Recuperación de una entrega](architecture.md#recuperar-una-entrega-validada)

La clave de sustitución es `(origen, destino, inicio, fin)`. Se rechazan ventanas activas que se crucen en una misma ruta. La carga mensual de septiembre pudo sustituir la antigua ventana parcial de JFK–LAX porque la cubría por completo. La web incluye JFK–LAX de ambos meses. Los otros cinco sentidos tienen una exportación local por mes. [Evolución de la web](architecture.md#7-evolución-propuesta)
