# Anatomía de un vuelo

Aprende DuckDB y DuckLake investigando en qué tramos el vuelo DL752 de Nueva York a Los Ángeles duró 97 minutos más el 25 de septiembre de 2026 que el día 18.

En la [portada](http://localhost:5173/flight-anatomy/) puedes sincronizar las dos salidas y mover el reloj. En el minuto 80, el avión del primer viernes lleva más de una hora en el aire y el del segundo sigue en JFK.

Desde [el minuto 80](http://localhost:5173/flight-anatomy/#dos-vuelos), elige **Ver los cuatro horarios**. En el vuelo del 25, la puerta y el despegue marcan 20:33 y 22:18 en JFK. Activa **Ver en UTC** para comprobar que ya es día 26 y que siguen siendo 105 minutos. El viernes anterior fueron 13. El enlace [Rastrear los 105 min en Arquitectura](http://localhost:5173/flight-anatomy/arquitectura/?mes=2026-09&tramo=0#mapa) sigue la cifra hasta el gráfico. Puedes cambiar de tramo y volver al caso con **Ver los dos vuelos**.

## Abrir el comparador en local

Abre PowerShell en la raíz del repositorio (la carpeta que contiene `web`). Comprueba que tienes Node.js y npm con `node --version` y `npm.cmd --version`. El proyecto recomienda Node.js 24 LTS. El rango admitido está en [web/package.json](web/package.json).

En VS Code, abre la carpeta del repositorio y elige **Terminal → Nueva terminal**. Si ya instalaste las dependencias, empieza directamente en el paso 2.

La web trae los datos Parquet del piloto. Para abrirla basta con Node.js y npm. Puedes seguir estos pasos sin activar `.venv`, configurar credenciales ni arrancar un servidor de datos.

1. Instala las dependencias la primera vez y cuando cambie `web/package-lock.json`. Espera a que termine el comando.

   ~~~powershell
   npm.cmd --prefix web ci
   ~~~

2. Arranca Vite. Deja abierta esta terminal mientras uses la web. Para parar el servidor, pulsa `Ctrl+C`.

   ~~~powershell
   npm.cmd --prefix web run dev
   ~~~

3. Abre la dirección que aparece junto a `Local:` en la terminal. Normalmente es [http://localhost:5173/flight-anatomy/](http://localhost:5173/flight-anatomy/). Si Vite elige otro puerto, usa ese puerto también en los enlaces de este README.

Pulsa **Ctrl + K** o **⌘ + K** para buscar un concepto, una práctica o una página. Las flechas recorren los resultados, **Enter** abre la selección y **Esc** cierra el buscador. En el móvil, toca la lupa. Prueba con «UTC», «catálogo» o «Parquet».

En Windows, `npm.cmd` ejecuta npm desde PowerShell sin depender de la política de ejecución de `npm.ps1`.

### Si aparece `EPERM: operation not permitted, unlink`

Si la ruta del error termina en `rolldown-binding.win32-x64-msvc.node`, comprueba si quedó abierto Vite en otra terminal de este repositorio. Windows puede bloquear ese archivo mientras Vite lo tiene cargado, y `npm ci` necesita reemplazar las dependencias de `web/node_modules`. [Documentación de npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/)

- Si [el comparador local](http://localhost:5173/flight-anatomy/) ya abre, puedes usar el servidor que está en marcha.
- Si necesitas reinstalar, pulsa `Ctrl+C` en la terminal que ejecuta Vite. Repite el paso 1 y, cuando termine correctamente, vuelve a arrancar el servidor con el paso 2.
- Si después del `EPERM` Windows indica que «vite no se reconoce», la instalación puede haber quedado incompleta. Una vez cerrado el Vite anterior, completa el paso 1 antes de ejecutar el paso 2.
- Si no encuentras esa terminal, puedes localizar el proceso de este repositorio desde su raíz. En la salida aparecerán el PID y el comando de cada proceso de Vite que coincida.

  ~~~powershell
  $viteLocal = Join-Path (Get-Location).Path 'web\node_modules\'
  Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
      Where-Object { $_.CommandLine -like "*$viteLocal*vite.js*" } |
      Select-Object ProcessId, CommandLine
  ~~~

  Si confirmas que es el Vite que quieres cerrar, ejecuta `Stop-Process -Id <PID>` sustituyendo `<PID>` por el número mostrado y vuelve al paso 1.

## Entender el motor y el catálogo

En [Desde cero](http://localhost:5173/flight-anatomy/aprende/) puedes filtrar tres viajes ficticios, comparar la suma con la media y recuperar el total anterior a una corrección.

En [Por qué usar DuckDB](http://localhost:5173/flight-anatomy/tecnologia/#por-que-duckdb) puedes identificar el motor del navegador y contar las 874 salidas previstas de septiembre. Repite la consulta en local con el mismo Parquet. La guía explica [qué cambia en DuckDB 2.0](http://localhost:5173/flight-anatomy/tecnologia/#duckdb-2) y [dónde ejecutarlo](http://localhost:5173/flight-anatomy/tecnologia/#entornos). El ejemplo con AWS Lambda y S3 es ilustrativo. La web sigue funcionando con archivos estáticos y DuckDB-Wasm.

En el [reloj de lectura síncrona y asíncrona](http://localhost:5173/flight-anatomy/tecnologia/#lectura-asincrona), observa el paso 5. Con lectura síncrona el hilo de trabajo espera B. Con lectura asíncrona ya procesa B y dos hilos de E/S leen C y D. Prueba con cinco pasos por lectura y avanza hasta el paso 9. Incluso con lectura anticipada hay que esperar a C. La simulación se basa en el [diseño de DuckDB 2.0](https://duckdb.org/docs/2.0/data/io#thread-pools) y usa tiempos ficticios.

La [cronología de DuckLabs y AWS](http://localhost:5173/flight-anatomy/tecnologia/#ducklabs) distingue la adquisición de la empresa de la gestión del proyecto abierto. El [gráfico de lectura de Parquet](http://localhost:5173/flight-anatomy/tecnologia/#benchmark) muestra los [tiempos publicados por DuckDB](https://duckdb.org/2026/07/31/asynchronous-io#benchmarks) para 1.5.5 y 2.0.0-dev. Despliega «Cómo se midieron los tiempos» para consultar los equipos y las condiciones de cada prueba.

En [Comparar motores](http://localhost:5173/flight-anatomy/tecnologia/#motores), selecciona **Cálculo** y alterna entre ClickHouse, Polars y SQLite. El esquema mantiene fijo el paso para comparar dónde se procesa la consulta, qué preparación requiere y qué cruza la red. Los minutos se calculan con el extracto de los dos DL752. El esquema ilustra configuraciones de uso sin medir la velocidad relativa de los motores.

En [Grupos de filas por archivo](http://localhost:5173/flight-anatomy/tecnologia/#grupos-parquet), alterna **Tamaño** y **Tiempo**. La última barra corresponde al Parquet con un solo grupo. Los seis archivos contienen los mismos datos de TPC-H. [Prueba de DuckDB 2.0.0-dev en S3](https://duckdb.org/2026/07/31/asynchronous-io#large-row-groups)

En [Filtros AND y OR](http://localhost:5173/flight-anatomy/tecnologia/#filtros-lago), combina las salidas de JFK con la fecha local del 25 de septiembre. Las cuatro capturas de DuckDB 2.0.1 sobre DuckLake 1.1 muestran qué Parquet se leyeron y cuántas operaciones se contaron en cada uno. Puedes consultarlas sin disponer del lago local. [Cómo reproducir la captura](docs/datalake.md#filtros-de-origen-y-fecha)

Sigue cómo [DuckDB](http://localhost:5173/flight-anatomy/tecnologia/#duckdb) planifica una consulta, procesa vectores y reparte el trabajo. En [DuckLake](http://localhost:5173/flight-anatomy/tecnologia/#ducklake) puedes seguir una lectura o una escritura desde el catálogo SQL hasta los archivos. La [comparativa](http://localhost:5173/flight-anatomy/tecnologia/#decisiones) contrasta DuckLake con Apache Iceberg, Delta Lake y Apache Hudi. Después distingue los casos de uso de DuckDB, Polars, SQLite y ClickHouse.

Elige un paso con el ratón o con las flechas izquierda y derecha. También puedes pulsar «Reproducir» y pausar la secuencia. Para entender las [garantías ACID](http://localhost:5173/flight-anatomy/tecnologia/#acid), compara [confirmar la corrección](http://localhost:5173/flight-anatomy/tecnologia/#flujo-escritura) con [descartarla](http://localhost:5173/flight-anatomy/tecnologia/#flujo-rollback) y [volver a la versión original](http://localhost:5173/flight-anatomy/tecnologia/#flujo-versiones). Los diagramas simulan la transacción a partir de dos capturas de prueba. El piloto conserva los 105 minutos del día 25.

En [Arquitectura](http://localhost:5173/flight-anatomy/arquitectura/#catalogo) cambia el mes en «Cuántos archivos lee el filtro» y busca el Parquet de JFK → LAX. En [las consultas de septiembre](http://localhost:5173/flight-anatomy/tecnologia/#motor) el esquema destaca las líneas de SQL de cada paso. En el taller del caso y en SQL guiado, abre «Seguir el ejercicio paso a paso». La reproducción explica el objetivo. Solo «Ejecutar SQL» obtiene las filas de tu borrador en DuckDB-Wasm.

En [F3](http://localhost:5173/flight-anatomy/tecnologia/#f3) alterna «Solo vuelos», «Todos los hitos» y «Solo despegue». En [M3](http://localhost:5173/flight-anatomy/tecnologia/#m3) corrige la unión y pulsa «Probar ambas muestras». Comprueba que septiembre suma 118 min y que los dos vuelos ficticios suman 26 min con viento desconocido para Y.

## Comprobarlo con ejemplos

En el [reloj de los dos viernes](http://localhost:5173/flight-anatomy/#dos-vuelos), salta al siguiente despegue y vuelve al minuto 80. En [la primera consulta](http://localhost:5173/flight-anatomy/#primera-consulta), ejecuta las cuatro preguntas en orden. La tercera permite comprobar por qué contar salidas previstas y contar duraciones medidas en JFK da resultados distintos.

En [SQL libre](http://localhost:5173/flight-anatomy/laboratorio/#sql-libre), elige «Contar viajes y vuelos» y pulsa «Usar ejemplo». Con el CSV inicial obtendrás tres viajes y dos números de vuelo. Cambia solo el DL752 de la última fila por DL900 y ejecuta otra vez. Ahora hay tres números distintos.

En la [práctica con ventas](http://localhost:5173/flight-anatomy/tecnologia/#tienda) cambia el orden de las filas, observa qué grupos de Parquet puede descartar DuckDB y comprueba la suma en el navegador. Después recorre tres snapshots de DuckLake. Corregir un pedido cambia el cierre de febrero de 40.960 a 40.965 €. Añadir una columna conserva el total y los archivos. Con la extensión DuckLake instalada puedes regenerar la captura desde la raíz con `uv run --locked --no-python-downloads python web/scripts/capturar-ventas.py`.

Los [ejercicios con vuelos](http://localhost:5173/flight-anatomy/tecnologia/#practicas) permiten ejecutar cinco consultas sobre septiembre, inspeccionar los operadores de `EXPLAIN ANALYZE`, filtrar un bloque de cuatro viernes, medir el tamaño comprimido de las columnas y seguir una corrección grabada.

Para escribir versiones en tu equipo, sigue la [práctica local](http://localhost:5173/flight-anatomy/tecnologia/#catalogos) con Python 3.13 y `uv`. Desde la raíz del proyecto, `uv run --no-python-downloads web/ejemplos/primer_lago.py` crea una carpeta de prueba en el directorio actual. La primera ejecución necesita conexión a internet. Puedes comprobar que el DL752 ficticio suma 16 minutos en el primer snapshot y 20 en el segundo. La alternativa con SQL nativo permite escoger un catálogo DuckDB, PostgreSQL o SQLite.

En [Desde cero](web/aprende/index.html#vocabulario), simula que falta una duración y compara los dos recuentos. En [Filas y archivos](web/laboratorio/index.html#primeros), elige una operación y una predicción y pulsa «Comprobar con SQL». Las cuatro prácticas funcionan en el navegador sin instalar la CLI. «Restaurar» recupera la muestra inicial de esa práctica.

## Versiones y grupos de Parquet

En [F4](http://localhost:5173/flight-anatomy/laboratorio/#f4) sigue el id 1 de V2 a V3. En [M4](http://localhost:5173/flight-anatomy/laboratorio/#m4) compara V2 con V4 y después V6 con V7. En [F5](http://localhost:5173/flight-anatomy/tecnologia/#f5) predice qué grupos contienen posibles ventas de febrero y comprueba la suma con DuckDB-Wasm. En [M5](http://localhost:5173/flight-anatomy/tecnologia/#m5) prueba los días 18 y 20.

En [F6](http://localhost:5173/flight-anatomy/tecnologia/#f6), elige 10 filas con límite 10, predice su ubicación y compara «Confirmado» con «Tras volcar». En [M6](http://localhost:5173/flight-anatomy/tecnologia/#m6), selecciona C y pulsa «Prever» con 7 y 14 días. El simulador solo guarda las elecciones en el navegador. La política del piloto sigue conservando todo el historial.

Para regenerar las capturas desde la raíz con DuckDB nativo y la extensión DuckLake, ejecuta estos comandos. Usan catálogos temporales de ensayo y actualizan los JSON de ejemplo en `web/src`. El segundo genera 983.040 filas sintéticas.

```powershell
uv run --locked --no-python-downloads python web/scripts/generar-laboratorio.py
uv run --locked --no-python-downloads python web/scripts/capturar-orden.py
uv run --locked --no-python-downloads python web/scripts/capturar-mantenimiento.py
npm --prefix web run check:data
```

En [F7](http://localhost:5173/flight-anatomy/laboratorio/#f7), predice el contenido del informe y completa el borrador. En [M7](http://localhost:5173/flight-anatomy/laboratorio/#m7), acepta A12 y conserva C09, justifica la decisión y pulsa «Revisar decisiones». Simula la publicación y compara la consulta con el informe anterior. El navegador guarda el borrador localmente si puede. La práctica usa datos ficticios y no escribe en DuckLake.

Con Vite en localhost:5173, Edge y Playwright disponible para Node, ejecuta `node web/scripts/revisar-puertas.cjs` desde la raíz para comprobar las dos prácticas.

En ese mismo entorno, `node web/scripts/revisar-diagramas.cjs` comprueba la navegación por teclado, las lecturas de DuckLake, el inventario por mes y los resultados de SQL en escritorio y móvil.

## Investigar el DL752

Los seis pasos se leen en una misma página. El índice sigue el desplazamiento y permite volver a cualquier paso sin perder los resultados.

1. [Horarios](http://localhost:5173/flight-anatomy/caso/#horarios). Compara las horas locales y UTC y calcula los minutos de cada tramo.
2. [Taller de SQL](http://localhost:5173/flight-anatomy/caso/#duckdb). Completa seis ejercicios con los dos vuelos en DuckDB-Wasm. Los borradores y el progreso se guardan en el navegador.
3. [Comparador](http://localhost:5173/flight-anatomy/caso/?mes=2026-09#comparar). Comprueba los 97 minutos con los datos del mes. BTS aporta los cuatro hitos operativos, los METAR describen las condiciones en los aeropuertos y ADS-B aporta detalle estimado donde hay observaciones.
4. [Simulación](http://localhost:5173/flight-anatomy/caso/#experimento). Pulsa **Empezar paso a paso** y adelanta el despegue 15 minutos para pasar de 105 a 90 minutos antes de despegar. También puedes probar una hora inválida o ver la demostración automática. Al recargar o salir del caso se pierde la tabla temporal. En la misma pestaña queda un resumen del ejercicio.
5. [DuckLake](http://localhost:5173/flight-anatomy/caso/#versiones). Alterna entre dos versiones grabadas en un catálogo de prueba. Esta grabación independiente adelanta siempre 20 minutos el despegue. Alterna entre los 105 y los 85 minutos sin alterar los archivos publicados.
6. [Resumen](http://localhost:5173/flight-anatomy/caso/#resumen-guia). Distingue la duración del viaje del retraso de llegada y revisa qué conclusiones permiten los datos.

## Del proyecto a tu propio informe

En [Arquitectura](http://localhost:5173/flight-anatomy/arquitectura/) puedes seguir las etapas desde los archivos originales hasta el comparador y comprobar el manifiesto de cada mes.

En el [Laboratorio](http://localhost:5173/flight-anatomy/laboratorio/#sql-libre) puedes usar SQL libre y trabajar con lotes de salidas ficticias del DL752 y del DL810. Prueba a corregir septiembre sin cambiar agosto y sigue el registro 1 entre versiones. La grabación de nueve operaciones se regenera con `uv run --locked --no-python-downloads python web/scripts/generar-laboratorio.py`.

En el [reto final](http://localhost:5173/flight-anatomy/otro-vuelo/), escribe SQL, elige dos viajes comparables de septiembre, reconstruye una corrección y decide qué herramienta usar. Al completar las cuatro partes puedes descargar un informe y abrir tu pareja en el comparador.

Para practicar con otro vuelo, busca el AA171 en el reto y pide sus fechas en SQL. Elige el 8 y el 15 de septiembre y calcula las tres duraciones a partir de las cuatro horas. Contrasta los hitos antes de redactar tu conclusión. Tu progreso se conserva en esta pestaña. Para repetir los cálculos fuera del navegador, descarga los dos Parquet indicados en el informe y ejecuta el bloque de investigación desde su carpeta en DuckDB.

## De los relojes BTS al gráfico

El DL752 del 18 de septiembre de 2026 tardó **13 min** en despegar desde que salió de la puerta. El del 25 tardó **105 min**. Abre **«Cómo salen los 92 min»** junto a los **+92 min** para ver los relojes de ambos vuelos y recorrer las cuatro etapas.

| Etapa | Qué hace en el proyecto |
| --- | --- |
| **DuckDB nativo** | Ejecuta el SQL local que convierte los relojes de BTS a UTC y calcula las duraciones. [Reglas de cálculo](docs/architecture.md#bts-y-husos-horarios) |
| **DuckLake** | Versiona las tablas con un catálogo local y archivos Parquet. El snapshot 7 permite volver a leer el estado del lago que se usó para publicar septiembre. [Catálogo y snapshots](docs/datalake.md#2-qué-contiene-el-catálogo-activo) |
| **Exportación Parquet** | Publica una ruta y un mes desde un snapshot fijo. El manifiesto registra el origen, los recuentos y las huellas SHA‑256 de los archivos que sirve GitHub Pages. [Contrato público](docs/architecture.md#5-contrato-público-y-ejecución-web) |
| **DuckDB-Wasm** | Ejecuta DuckDB en un worker del navegador. La consola consulta los Parquet publicados con los mismos vuelos seleccionados en el comparador. [SQL de los hitos](web/src/sql/hitos.sql) |

En el **Explorador de DuckLake**, el filtro de agosto lee **6 de los 12 Parquet** internos de `lago.vuelos` en el snapshot 13. Quita el filtro para comparar con la lectura completa de las seis rutas. [Cómo se midió](docs/datalake.md#distribución-por-ruta-y-fecha)

La web incluye JFK → LAX de agosto y septiembre de 2026. Abre en septiembre con esos dos DL752. El selector de mes permite consultar agosto.

- [Esquema de alto nivel](docs/architecture.md#1-vista-de-alto-nivel)
- [Diseño técnico](docs/architecture.md#2-diseño-técnico)
- [Almacenamiento, rutas y cargas de DuckLake](docs/datalake.md)
- [Comandos para regenerar y verificar la entrega](docs/architecture.md#6-operación-publicación-y-verificación)

En [F8 · Dos denominadores](http://localhost:5173/flight-anatomy/arquitectura/#cobertura), compara meses y cambia de operaciones a hitos. En [M8 · Defender un informe](http://localhost:5173/flight-anatomy/caso/#informe-m8), comprueba el viaje y el tramo con mayor cambio absoluto. Intercambia A y B para repetirlo con los signos invertidos. El texto se guarda en la pestaña.

## Ejecutar las comprobaciones del proyecto

Abre el [recorrido del par inicial](http://localhost:5173/flight-anatomy/caso/?mes=2026-09#recorrido) y pulsa **«Ver el SQL de estos vuelos»**. En la consola puedes consultar las filas que devuelve DuckDB-Wasm o abrir su plan de ejecución. El [chequeo de paridad](web/scripts/paridad.mjs) compara las mismas consultas y Parquet en DuckDB nativo y DuckDB-Wasm.

Para ejecutar las pruebas de Python, comprobar la paridad y compilar la web, ejecuta estos comandos desde la raíz tras instalar las dependencias web. La paridad también necesita el entorno de Python 3.13 que prepara `uv`.

~~~powershell
uv sync --locked --no-python-downloads
uv run --locked --no-python-downloads python -m unittest discover -s tests -v
npm --prefix web run check:data
npm --prefix web run build
~~~

La compilación queda en `web/dist`. El workflow de Pages valida cada cambio. La publicación se lanza manualmente desde la rama principal con GitHub Actions como origen de Pages.

## Consultar la documentación técnica

Los [iconos de la comparativa](web/src/marcas/) se sirven desde la propia web. Proceden de los sitios oficiales de [DuckLake](https://duckdb.org/design/), [Apache Iceberg](https://iceberg.apache.org/assets/images/favicon-96x96.png), [Delta Lake](https://delta.io/favicon.svg) y [Apache Hudi](https://hudi.apache.org/assets/images/favicon.ico).

El proyecto incluye la skill oficial [duckdb-docs](https://github.com/duckdb/duckdb-skills/tree/44dfbbb414e54187964a2212eae28495f6ae21d9/skills/duckdb-docs) y su [licencia MIT](.agents/skills/LICENSE.duckdb-docs). En Windows, el [buscador local](scripts/buscar_docs.py) usa el DuckDB del proyecto. Introduce los términos en inglés.

~~~powershell
uv run --locked --no-python-downloads python scripts/buscar_docs.py duckdb "zonemaps"
uv run --locked --no-python-downloads python scripts/buscar_docs.py ducklake "snapshot isolation"
~~~

La primera consulta descarga las extensiones oficiales `httpfs` y `fts` y el índice solicitado. Los índices de DuckDB 2.0 y DuckLake estable se reutilizan durante 48 horas en `output/duckdb-docs/`. El buscador es opcional y sus archivos no forman parte de la publicación.

## Cargar y exportar otra ruta

~~~powershell
$carga = uv run --locked --no-python-downloads python -m flight_anatomy.pilot cargar --ruta ATL-ORD --mes 2026-09 | ConvertFrom-Json
uv run --locked --no-python-downloads python -m flight_anatomy.pilot exportar --snapshot $carga.snapshot --ruta ATL-ORD --mes 2026-09
~~~

El manifiesto de la entrega contiene las operaciones canceladas y desviadas, y el número de duraciones válidas por fase.
