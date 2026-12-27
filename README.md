# Anatomy of a Flight

<p>
  <a href="https://rublaman.github.io/flight-anatomy/tecnologia/#duckdb"><picture><source media="(prefers-color-scheme: dark)" srcset="web/src/marcas/duckdb-dark.svg"><img src="web/src/marcas/duckdb-light.svg" alt="DuckDB" width="36" height="36"></picture></a>
  &nbsp;
  <a href="https://rublaman.github.io/flight-anatomy/tecnologia/#ducklake"><picture><source media="(prefers-color-scheme: dark)" srcset="web/src/marcas/ducklake-dark.svg"><img src="web/src/marcas/ducklake-light.svg" alt="DuckLake" width="36" height="36"></picture></a>
</p>

Learn DuckDB and DuckLake by working through SQL exercises with real flight records. Start with four timestamps from each flight and work out where the time went. Then follow the data from the source records to the Parquet files you query in your browser.

[Open the site in Spanish](https://rublaman.github.io/flight-anatomy/) · [Spanish version of this README](#spanish-version)

[![An airliner rises above a city skyline on the home page, which asks where the DL752’s 97 extra minutes went. Open the two-flight timeline.](docs/readme/dl752-homepage.webp)](https://rublaman.github.io/flight-anatomy/#dos-vuelos)

**Contents**

- [The DL752 comparison](#where-the-97-minutes-came-from)
- [SQL workshop and exercises](#work-through-the-exercises)
- [Data pipeline and sources](#how-the-data-reaches-the-browser)
- [Local setup](#run-locally)
- [Data checks and exports](#verify-or-regenerate-the-data)
- [Technical references](#technical-references)

## Where the 97 minutes came from

On September 25, 2026, Delta flight DL752 from New York–JFK to Los Angeles–LAX took 97 minutes longer gate to gate than it did on September 18. Most of the difference came before takeoff at JFK, where the September 25 flight spent 105 minutes between leaving the gate and taking off. The September 18 flight took 13 minutes.

| Flight phase | Sep 18 | Sep 25 | Difference |
| --- | ---: | ---: | ---: |
| Gate departure to takeoff | 13 min | 105 min | +92 min |
| Takeoff to landing | 299 min | 306 min | +7 min |
| Landing to gate arrival | 10 min | 8 min | −2 min |
| **Gate to gate** | **322 min** | **419 min** | **+97 min** |

The pilot covers JFK → LAX in August and September 2026. Once you've compared the two DL752 flights, pick another pair on the same route or switch months.

## Work through the exercises

[![A query in DuckDB-Wasm uses date_diff to calculate the three phases of the DL752 flights. The result shows one row per flight and confirms the exercise.](docs/readme/dl752-sql-workshop.webp)](https://rublaman.github.io/flight-anatomy/caso/#duckdb)

Choose **4. Completar las tres fases** to calculate the time before takeoff, in the air, and after landing with `date_diff`. [Open the SQL workshop](https://rublaman.github.io/flight-anatomy/caso/#duckdb)

- Put both flights on the same timeline and check the four timestamps in local time or UTC. [DL752 case study](https://rublaman.github.io/flight-anatomy/caso/)
- Try a few small SQL examples, then query the flight data in your browser. The guide and lab mark which exercises run SQL live, which use recorded DuckLake snapshots, and which simulate an operation. [SQL for beginners](https://rublaman.github.io/flight-anatomy/aprende/) · [DuckDB and DuckLake guide](https://rublaman.github.io/flight-anatomy/tecnologia/) · [SQL lab](https://rublaman.github.io/flight-anatomy/laboratorio/#sql-libre)
- Follow a batch of data from the original records to the published files. When you're ready to investigate another pair of flights, the final exercise lets you download your report. [Interactive architecture](https://rublaman.github.io/flight-anatomy/arquitectura/) · [Final challenge](https://rublaman.github.io/flight-anatomy/otro-vuelo/)

## How the data reaches the browser

[![Seven stages from the original flight timestamps to the browser comparison, with DuckLake snapshot 7 highlighted.](docs/readme/ducklake-flight-data-flow.webp)](https://rublaman.github.io/flight-anatomy/arquitectura/?tramo=0#mapa)

Follow the 105 minutes before takeoff through each stage of the pipeline. [Open the interactive data flow](https://rublaman.github.io/flight-anatomy/arquitectura/?tramo=0#mapa)

| Component | What it does |
| --- | --- |
| Python, SQL, and native DuckDB | Load the source records, convert each airport's local times to UTC, and calculate the three phase durations. |
| DuckLake | Tracks versions in a local SQL catalog. The data lives in Parquet files, and each export reads a fixed snapshot. |
| Parquet and a JSON manifest | The Parquet files hold one route and month. The manifest records where the data came from and includes coverage, row counts, and SHA-256 checksums. |
| DuckDB-Wasm, TypeScript, Vite, and Plotly | DuckDB-Wasm queries Parquet in a browser worker. TypeScript and Plotly display the results on a static site built with Vite and hosted on GitHub Pages. |

### Data sources

- The U.S. Bureau of Transportation Statistics (BTS) supplies schedules, delay records, and the four operational timestamps that define the flight phases. [BTS field definitions](https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGJ)
- Iowa Environmental Mesonet (IEM) archives the METAR observations used to describe airport weather. [IEM METAR archive](https://mesonet.agron.iastate.edu/request/download.phtml)
- The project uses historical ADS-B traces to estimate timing for parts of a flight where observations are available. The traces and their derivatives retain the ODbL 1.0 license. [adsb.lol historical data and license](https://www.adsb.lol/docs/open-data/historical)

## Run locally

Open a terminal in the repository root on Windows, Linux, or macOS. The web app only needs Node.js and npm because the pilot Parquet files are already in the repository. CI uses Node.js 24 LTS. Check the supported range in [web/package.json](web/package.json).

~~~sh
npm --prefix web ci
npm --prefix web run dev
~~~

Open the URL Vite prints, usually [http://localhost:5173/flight-anatomy/](http://localhost:5173/flight-anatomy/). Press `Ctrl+C` to stop Vite. In PowerShell, use `npm.cmd` in place of `npm` if the execution policy blocks `npm.ps1`.

If `npm ci` reports `EPERM` while replacing `rolldown-binding.win32-x64-msvc.node`, stop this repository’s Vite process. Run `npm ci` again before restarting Vite.

## Verify or regenerate the data

Install the web dependencies before running these checks. The Python pipeline and the data parity check use Python 3.13 and `uv`.

~~~sh
uv sync --locked --no-python-downloads
uv run --locked --no-python-downloads python -m unittest discover -s tests -v
npm --prefix web run check:data
npm --prefix web run build
~~~

`check:data` runs the same queries on the same Parquet files in native DuckDB and DuckDB-Wasm. The build writes to `web/dist`. GitHub Actions runs these checks on Linux, macOS, and Windows. A manual run from `main` deploys the Linux build to GitHub Pages. [Pages workflow](.github/workflows/pages.yml)

For a browser check, keep Vite running and run these commands from the repository root in another terminal. If Chromium needs system libraries on Linux, add `--with-deps` to the install command. Set `PLAYWRIGHT_CHANNEL` to `msedge` or `chrome` to use an existing installation of those browsers.

~~~sh
npm --prefix web exec -- playwright install chromium
node web/scripts/revisar-recorrido.cjs
~~~

Run these commands from the repository root to load another route and month. Replace `SNAPSHOT_ID` with the `snapshot` number returned by the first command.

~~~sh
uv run --locked --no-python-downloads python -m flight_anatomy.pilot cargar --ruta ATL-ORD --mes 2026-09
uv run --locked --no-python-downloads python -m flight_anatomy.pilot exportar --snapshot SNAPSHOT_ID --ruta ATL-ORD --mes 2026-09
~~~

## Technical references

- See how the project models flights, converts time zones, calculates phases, and structures the public export. [Architecture](docs/architecture.md)
- See how the catalog is organized, how to load a month or inspect a snapshot, and what the retention policy keeps. [Data lake operations](docs/datalake.md)
- Recreate the examples used in the recorded lessons or try DuckLake locally. [Capture scripts](web/scripts/) · [Local DuckLake exercise](web/ejemplos/primer_lago.py)

You can search the docs with the project's DuckDB installation. Enter search terms in English. The first run downloads the official `httpfs` and `fts` extensions and the index for the docs you chose. [Search script](scripts/buscar_docs.py) · [Bundled DuckDB documentation skill](.agents/skills/duckdb-docs/SKILL.md) · [MIT license for the skill](.agents/skills/LICENSE.duckdb-docs)

~~~sh
uv run --locked --no-python-downloads python scripts/buscar_docs.py duckdb "zonemaps"
uv run --locked --no-python-downloads python scripts/buscar_docs.py ducklake "snapshot isolation"
~~~

---

# Spanish version

<p>
  <a href="https://rublaman.github.io/flight-anatomy/tecnologia/#duckdb"><picture><source media="(prefers-color-scheme: dark)" srcset="web/src/marcas/duckdb-dark.svg"><img src="web/src/marcas/duckdb-light.svg" alt="DuckDB" width="36" height="36"></picture></a>
  &nbsp;
  <a href="https://rublaman.github.io/flight-anatomy/tecnologia/#ducklake"><picture><source media="(prefers-color-scheme: dark)" srcset="web/src/marcas/ducklake-dark.svg"><img src="web/src/marcas/ducklake-light.svg" alt="DuckLake" width="36" height="36"></picture></a>
</p>

Aprende a usar DuckDB y DuckLake con ejercicios de SQL sobre vuelos reales. Empieza con los cuatro horarios de cada vuelo y calcula cuánto duró cada tramo. Después puedes seguir los datos desde los registros originales hasta los archivos Parquet que consultas en el navegador.

[Abrir Anatomía de un vuelo](https://rublaman.github.io/flight-anatomy/)

[![Un avión despega sobre la ciudad en la portada, que pregunta dónde se fueron los 97 minutos del DL752. Abrir el reloj de los dos vuelos.](docs/readme/dl752-homepage.webp)](https://rublaman.github.io/flight-anatomy/#dos-vuelos)

**Contenido**

- [Comparación de los dos DL752](#de-dónde-salen-los-97-minutos)
- [Taller de SQL y ejercicios](#practica-con-los-datos)
- [Recorrido y fuentes de los datos](#cómo-llegan-los-datos-al-navegador)
- [Puesta en marcha en local](#ejecuta-la-web-en-local)
- [Comprobación y exportación de datos](#comprueba-o-regenera-los-datos)
- [Referencias técnicas](#referencias-técnicas)

## De dónde salen los 97 minutos

El 25 de septiembre de 2026, el vuelo DL752 de Delta, de Nueva York–JFK a Los Ángeles–LAX, tardó 97 minutos más de puerta a puerta que el 18 de septiembre. La mayor parte de la diferencia se acumuló en JFK antes de despegar. El día 25 pasaron 105 minutos desde la salida de puerta hasta el despegue. El día 18 pasaron 13.

| Tramo | 18 sep. | 25 sep. | Diferencia |
| --- | ---: | ---: | ---: |
| De la salida de puerta al despegue | 13 min | 105 min | +92 min |
| Del despegue al aterrizaje | 299 min | 306 min | +7 min |
| Del aterrizaje a la llegada a puerta | 10 min | 8 min | −2 min |
| **De puerta a puerta** | **322 min** | **419 min** | **+97 min** |

El piloto cubre la ruta JFK → LAX en agosto y septiembre de 2026. Después de comparar los dos DL752, puedes elegir otra pareja en la misma ruta o cambiar de mes.

## Practica con los datos

[![Una consulta en DuckDB-Wasm usa date_diff para calcular los tres tramos de los vuelos DL752. El resultado muestra una fila por vuelo y confirma el ejercicio.](docs/readme/dl752-sql-workshop.webp)](https://rublaman.github.io/flight-anatomy/caso/#duckdb)

Elige **4. Completar las tres fases** para calcular con `date_diff` los minutos antes de despegar, en el aire y después de aterrizar. [Abrir el taller de SQL](https://rublaman.github.io/flight-anatomy/caso/#duckdb)

- Sincroniza los dos vuelos en el reloj y comprueba los cuatro horarios en hora local o en UTC. [Caso DL752](https://rublaman.github.io/flight-anatomy/caso/)
- Prueba consultas SQL con ejemplos pequeños y luego consulta los datos de vuelo en el navegador. La guía y el laboratorio indican qué ejercicios ejecutan SQL en vivo, cuáles usan capturas de snapshots de DuckLake y cuáles simulan una operación. [Desde cero](https://rublaman.github.io/flight-anatomy/aprende/) · [Guía de DuckDB y DuckLake](https://rublaman.github.io/flight-anatomy/tecnologia/) · [Laboratorio SQL](https://rublaman.github.io/flight-anatomy/laboratorio/#sql-libre)
- Sigue un lote desde los registros originales hasta los archivos publicados. En el reto final puedes investigar otra pareja de vuelos y descargar tu informe. [Arquitectura interactiva](https://rublaman.github.io/flight-anatomy/arquitectura/) · [Reto final](https://rublaman.github.io/flight-anatomy/otro-vuelo/)

## Cómo llegan los datos al navegador

[![Siete etapas desde los horarios originales hasta el comparador, con el snapshot 7 de DuckLake resaltado.](docs/readme/ducklake-flight-data-flow.webp)](https://rublaman.github.io/flight-anatomy/arquitectura/?tramo=0#mapa)

Sigue los 105 minutos antes de despegar por cada etapa del proceso. [Abrir el recorrido interactivo](https://rublaman.github.io/flight-anatomy/arquitectura/?tramo=0#mapa)

| Componente | Qué hace |
| --- | --- |
| Python, SQL y DuckDB nativo | Cargan los registros originales, convierten a UTC las horas locales de cada aeropuerto y calculan la duración de los tres tramos. |
| DuckLake | Registra las versiones en un catálogo SQL local. Los datos se guardan en archivos Parquet y cada exportación lee un snapshot fijo. |
| Parquet y un manifiesto JSON | Los Parquet guardan los datos de una ruta y un mes. El manifiesto registra la procedencia, la cobertura, los recuentos de filas y las huellas SHA-256. |
| DuckDB-Wasm, TypeScript, Vite y Plotly | DuckDB-Wasm consulta los Parquet en un worker del navegador. TypeScript y Plotly muestran los resultados en una web estática que se compila con Vite y se aloja en GitHub Pages. |

### Fuentes de datos

- La Oficina de Estadísticas de Transporte de Estados Unidos (BTS) aporta los horarios programados, los registros de retrasos y las cuatro horas que delimitan los tramos. [Campos de BTS](https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGJ)
- Iowa Environmental Mesonet (IEM) archiva las observaciones METAR que describen el tiempo en los aeropuertos. [Archivo METAR de IEM](https://mesonet.agron.iastate.edu/request/download.phtml)
- Las trazas históricas ADS-B permiten estimar los tiempos de algunas subfases cuando hay observaciones. Las trazas y sus derivados conservan la licencia ODbL 1.0. [Datos históricos y licencia de adsb.lol](https://www.adsb.lol/docs/open-data/historical)

## Ejecuta la web en local

Abre una terminal en la raíz del repositorio en Windows, Linux o macOS. La web solo necesita Node.js y npm porque los Parquet del piloto ya están en el repositorio. La integración continua usa Node.js 24 LTS. Consulta el rango admitido en [web/package.json](web/package.json).

~~~sh
npm --prefix web ci
npm --prefix web run dev
~~~

Abre la dirección que muestra Vite, normalmente [http://localhost:5173/flight-anatomy/](http://localhost:5173/flight-anatomy/). Pulsa `Ctrl+C` para detener Vite. En PowerShell, usa `npm.cmd` en lugar de `npm` si la política de ejecución bloquea `npm.ps1`.

Si `npm ci` devuelve `EPERM` al reemplazar `rolldown-binding.win32-x64-msvc.node`, detén el proceso de Vite de este repositorio. Vuelve a ejecutar `npm ci` antes de arrancar Vite.

## Comprueba o regenera los datos

Instala las dependencias de la web antes de ejecutar estas comprobaciones. La carga de datos y la prueba de paridad usan Python 3.13 y `uv`.

~~~sh
uv sync --locked --no-python-downloads
uv run --locked --no-python-downloads python -m unittest discover -s tests -v
npm --prefix web run check:data
npm --prefix web run build
~~~

`check:data` ejecuta las mismas consultas sobre los mismos Parquet en DuckDB nativo y DuckDB-Wasm. La compilación queda en `web/dist`. GitHub Actions ejecuta estas comprobaciones en Linux, macOS y Windows. Al ejecutar el workflow manualmente desde `main`, se publica la compilación de Linux en GitHub Pages. [Workflow de Pages](.github/workflows/pages.yml)

Para probar la web en el navegador, deja Vite en marcha y ejecuta estos comandos desde la raíz en otra terminal. Si en Linux faltan bibliotecas del sistema, añade `--with-deps` al comando de instalación. Para usar Edge o Chrome ya instalados, define `PLAYWRIGHT_CHANNEL` con el valor `msedge` o `chrome`.

~~~sh
npm --prefix web exec -- playwright install chromium
node web/scripts/revisar-recorrido.cjs
~~~

Desde la raíz del repositorio, carga otra ruta y otro mes. Sustituye `SNAPSHOT_ID` por el número `snapshot` que devuelve el primer comando.

~~~sh
uv run --locked --no-python-downloads python -m flight_anatomy.pilot cargar --ruta ATL-ORD --mes 2026-09
uv run --locked --no-python-downloads python -m flight_anatomy.pilot exportar --snapshot SNAPSHOT_ID --ruta ATL-ORD --mes 2026-09
~~~

## Referencias técnicas

- Consulta el modelo de vuelos, las reglas de zona horaria, el cálculo de las fases y el contrato de exportación. [Arquitectura](docs/architecture.md)
- Revisa cómo se organiza el catálogo, cómo cargar un mes o inspeccionar un snapshot y qué conserva la política de retención. [Operación del lago de datos](docs/datalake.md)
- Regenera los ejemplos de las lecciones grabadas o practica con DuckLake en tu equipo. [Scripts de captura](web/scripts/) · [Ejercicio local de DuckLake](web/ejemplos/primer_lago.py)

Puedes buscar en la documentación con el DuckDB del proyecto. Introduce los términos en inglés. La primera consulta descarga las extensiones oficiales `httpfs` y `fts` y el índice de la documentación elegida. [Buscador](scripts/buscar_docs.py) · [Skill de documentación de DuckDB incluida en el repositorio](.agents/skills/duckdb-docs/SKILL.md) · [Licencia MIT de la skill](.agents/skills/LICENSE.duckdb-docs)

~~~sh
uv run --locked --no-python-downloads python scripts/buscar_docs.py duckdb "zonemaps"
uv run --locked --no-python-downloads python scripts/buscar_docs.py ducklake "snapshot isolation"
~~~
