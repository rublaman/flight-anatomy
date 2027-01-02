<p align="center"><a name="anatomy-of-a-flight"></a><strong>English</strong> · <a href="#spanish-version">Español</a></p>

<h1 align="center">Learn DuckDB and DuckLake</h1>

<p align="center">
  <strong>Query Parquet files in your browser with DuckDB. Reproduce reports with DuckLake snapshots.</strong><br>
  <em>Anatomy of a Flight</em> is a hands-on SQL tutorial in English and Spanish that uses real flight data.
</p>

<p align="center">
  <a href="https://rublaman.github.io/flight-anatomy/?lang=en"><strong>Open the tutorial in English</strong></a> ·
  <a href="#what-youll-learn">What you'll learn</a> ·
  <a href="#work-through-the-exercises">Exercises</a> ·
  <a href="#local-exercises">Local labs</a> ·
  <a href="#how-the-data-reaches-the-browser">Data pipeline</a> ·
  <a href="#run-locally">Setup</a>
</p>

## What you'll learn

### DuckDB · Query files and read execution plans

- Run SQL directly on CSV and Parquet files. Filter rows with `WHERE`, group them with `GROUP BY` and [combine two tables with `JOIN`](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=en#f3).
- [Follow DL752 through a query plan](https://rublaman.github.io/flight-anatomy/tecnologia/?consulta=fases&lang=en#motor). Toggle the dates, compare estimated and actual rows, and inspect the optimized SQL recorded in DuckDB 2.0.1.

### DuckLake · Version tables and reproduce results

- [Create a local catalog](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=en#local) with the DuckLake extension for DuckDB. See how the catalog tracks the Parquet files that make up each version of a table.
- Correct a row, [compare snapshots](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#m4) and [rerun a report against an earlier version](#ducklake-lab) to recover the original result.

## Work through the exercises

**Start in your browser.** The homepage offers four live SQL queries on September flights from JFK to LAX. [Try your first query](https://rublaman.github.io/flight-anatomy/?lang=en#primera-consulta) · [Learn SQL from scratch](https://rublaman.github.io/flight-anatomy/aprende/?lang=en) · [Write your own query](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#sql-libre)

Use **English** or **Español** in the header next to the theme button (**EN** or **ES** on narrow screens). The site opens in English by default and remembers the language you choose. SQL table and column names are the same in both languages.

| Lesson | Your task | Mode |
| --- | --- | --- |
| [9 SQL exercises](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#practicar-sql) | Filter rows, group flights and spot duplicate IDs. | Live SQL |
| [6 DL752 exercises](https://rublaman.github.io/flight-anatomy/caso/?lang=en#duckdb) | Measure three flight phases with `date_diff`. | Live SQL |
| [DuckDB and Parquet](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=en#practicas) | Compare `COUNT(*)` with `COUNT(tierra_salida_us)` by flight status. | Live SQL |
| [DuckLake snapshots](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#f4) | Compare three totals and choose the corrected Parquet export. | Saved results |
| [Incremental updates](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#incremental) | Replay a change twice and recover from missing history. | Simulation |
| [DuckLake filters](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=en#filtros-lago) | Compare files read with `AND` and `OR`. | Saved results |
| [Data engineering](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#avisos) | Validate JSON alerts, audit a correction and recover a report after compaction. | Native recordings |
| [Similar flights](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#similares) | Rank September flights by the three phase durations with NEAREST. | Native recording |
| [Athena simulator](https://rublaman.github.io/flight-anatomy/arquitectura/?lang=en#athena) | Follow the DL752 filter from the browser to S3 and Glue. | Simulation |
| [Athena calculator](https://rublaman.github.io/flight-anatomy/arquitectura/?lang=en#coste-athena) | Estimate compute separately from storage and requests without calling AWS. | Simulation |
| [Architecture experiments](https://rublaman.github.io/flight-anatomy/arquitectura/?lang=en#frozen) | Test Frozen DuckLake compatibility, compare two Quack clients and rebuild both months with dbt. | Local recordings |
| [Batch validation](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#practicar-cargas) | Find a bad row and decide whether to roll back. | Simulation |
| [**DuckDB 2.0**](#local-exercises) | Inspect optimized SQL with `EXPLAIN (SQL)`. | Local |
| [**DuckLake 1.1**](#ducklake-lab) | Recover a previous total with `AT (VERSION => 1)`. | Local |

The browser runs **DuckDB 1.4.3** inside DuckDB-Wasm 1.32.0. [Check the engine version](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=en#por-que-duckdb). The local labs use [DuckDB 2.0.1](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=en#duckdb-2) and [DuckLake 1.1](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=en#ducklake).

### Where the 97 minutes came from

On September 25, 2026, Delta flight DL752 took 97 minutes longer gate to gate than on September 18. **How much of that difference was in the air?**

[![The Learn DuckDB and DuckLake homepage shows DL752 taking off from New York. Open the timeline to compare the two flights at minute 80.](docs/readme/dl752-homepage-en.webp)](https://rublaman.github.io/flight-anatomy/?lang=en#dos-vuelos)

Open the [DL752 workshop](https://rublaman.github.io/flight-anatomy/caso/?lang=en#duckdb) and select **4. Complete the three phases**. Each flight has [four UTC timestamps](web/src/datos/piloto/dl752.csv). The starter query measures time before takeoff and in the air. Add a third duration, `final`, from landing (`aterrizaje`) to gate arrival (`llegada`). Press **Run SQL**.

~~~sql
SELECT dia,
       date_diff('minute', salida, despegue) AS tierra,
       date_diff('minute', despegue, aterrizaje) AS aire
FROM vuelos;
~~~

<details>
<summary><strong>Check your answer and see the completed query</strong></summary>

After `AS aire`, add a comma and `date_diff('minute', aterrizaje, llegada) AS final`.

Only **7 of the 97 extra minutes** were in the air. The largest difference was at JFK, between leaving the gate and taking off.

| Flight phase | Sep 18 | Sep 25 | Difference |
| --- | ---: | ---: | ---: |
| Gate departure to takeoff | 13 min | 105 min | +92 min |
| Takeoff to landing | 299 min | 306 min | +7 min |
| Landing to gate arrival | 10 min | 8 min | −2 min |
| **Gate to gate** | **322 min** | **419 min** | **+97 min** |

[![Completed SQL query and both result rows. The last column uses date_diff('minute', aterrizaje, llegada) AS final.](docs/readme/dl752-sql-workshop-en.webp)](https://rublaman.github.io/flight-anatomy/caso/?lang=en#duckdb)

The 97 minutes compare two trips. The September 25 flight arrived **49 minutes after its scheduled arrival**. [Compare the two clocks](https://rublaman.github.io/flight-anatomy/caso/?lang=en)

</details>

### Can two DuckLake snapshots have the same total but different rows?

Open [Compare versions](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#m4) and select **V2 → V4**. Both versions total 40 minutes. In these recorded snapshots of fictional departures, which ID changed and which disappeared?

<details>
<summary><strong>Check the two changes</strong></summary>

ID 1 went from 10 to 14 minutes. ID 2, worth 4 minutes, disappeared. The changes cancel out in the sum, but the row count drops from five to four. [Inspect the recorded rows](web/src/datos/capturas/laboratorio-ducklake.json)

</details>

**Final challenge** · [Investigate another pair of flights](https://rublaman.github.io/flight-anatomy/otro-vuelo/?lang=en) on JFK → LAX in August or September 2026. Choose two flights from the same month, check the evidence and download your report.

## Local exercises

From the repository root, use **Python 3.13** and [uv](https://docs.astral.sh/uv/getting-started/installation/) to install the [project’s pinned version of DuckDB](pyproject.toml).

~~~sh
uv sync --locked --no-python-downloads
~~~

### <picture><source media="(prefers-color-scheme: dark)" srcset="web/src/recursos/marcas/duckdb-dark.svg"><img src="web/src/recursos/marcas/duckdb-light.svg" alt="" width="24" height="24"></picture> DuckDB 2.0 · Read a query before it runs

Start Python with `uv run --locked --no-python-downloads python`. Count the September flights in the [published Parquet file](web/public/datos/vuelos.parquet), then ask DuckDB to show how it would calculate the difference at JFK.

~~~python
import duckdb

duckdb.sql("""
    SELECT version() AS engine, count(*) AS flights
    FROM 'web/public/datos/vuelos.parquet'
""").show()

duckdb.sql("EXPLAIN (SQL) SELECT 105 - 13 AS extra_min").show()
~~~

Look for `v2.0.1` and **874** in the first result. In the second, find **92**. DuckDB has already simplified the subtraction in the [optimized SQL](https://duckdb.org/docs/2.0/sql/statements/profiling#explain-sql). Type `exit()` to return to the terminal. [Explore what changed in DuckDB 2.0](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=en#duckdb-2)

### <a name="ducklake-lab"></a><picture><source media="(prefers-color-scheme: dark)" srcset="web/src/recursos/marcas/ducklake-dark.svg"><img src="web/src/recursos/marcas/ducklake-light.svg" alt="" width="24" height="24"></picture> DuckLake 1.1 · Reproduce an earlier report

Two fictional DL752 departures took 10 and 6 minutes. A correction changes 10 to 14. **Can you still recover the original total?**

Complete the [local setup](#local-exercises), then run [primer_lago.py](web/ejemplos/primer_lago.py) from the Git-ignored `output` folder. Create it with `mkdir output` if needed. The first run needs internet access to install the DuckLake extension. Each run leaves a new catalog and Parquet files in `output/practica-*`.

~~~sh
cd output
uv run --locked --no-python-downloads python ../web/ejemplos/primer_lago.py
cd ..
~~~

<details>
<summary><strong>Compare the two snapshots</strong></summary>

The script runs this [time travel query](https://ducklake.select/docs/stable/duckdb/usage/time_travel) twice, changing the version from `1` to `2`.

~~~sql
SELECT sum(minutos)
FROM lago.salidas AT (VERSION => 1)
WHERE vuelo = 'DL752';
~~~

Snapshot 1 returns **16 minutes**. Snapshot 2 returns **20 minutes**. In the [recorded exercise](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=en#f4), follow ID 1 from version 2 to 3 to see the same correction. Snapshot IDs differ because each catalog has its own history.

</details>

## How the data reaches the browser

[![Follow the 105 minutes at JFK from the original timestamps through DuckLake snapshot 7 to the browser.](docs/readme/ducklake-flight-data-flow-en.webp)](https://rublaman.github.io/flight-anatomy/arquitectura/?tramo=0&lang=en#mapa)

1. **Calculate.** Python and native DuckDB convert each airport’s local timestamps to UTC and calculate the three durations in integer microseconds.
2. **Version.** The [DuckLake format](https://ducklake.select/docs/stable/specification/introduction) defines how a SQL catalog tracks tables and snapshots. DuckDB uses the DuckLake extension to read the catalog and the corresponding Parquet files.
3. **Publish.** A fixed snapshot feeds each export. The manifests for [August](web/public/datos/2026-08/manifest.json) and [September](web/public/datos/manifest.json) record sources, coverage, row counts and SHA-256 checksums.
4. **Query.** DuckDB-Wasm reads the exported Parquet files in a browser worker. TypeScript and Plotly display the results on a static site built with Vite and hosted on GitHub Pages.

[Repository layout](docs/estructura.md) · [Interactive data flow](https://rublaman.github.io/flight-anatomy/arquitectura/?tramo=0&lang=en#mapa) · [Architecture and export contract](docs/architecture.md) · [Catalog, snapshots and retention](docs/datalake.md)

### Data sources

- [U.S. Bureau of Transportation Statistics (BTS)](https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGJ) supplies schedules, delays and the four recorded timestamps for each complete flight.
- [Iowa Environmental Mesonet (IEM)](https://mesonet.agron.iastate.edu/request/download.phtml) archives METAR weather observations at the airports.
- [adsb.lol](https://www.adsb.lol/docs/open-data/historical) provides historical ADS-B traces for estimating shorter intervals where coverage allows. The traces and their derivatives retain the **ODbL 1.0** license.

## Run locally

The web app needs only Node.js and npm. The pilot Parquet files are included. From the repository root on Windows, Linux or macOS, use Node.js 24 as in CI or another [supported version](web/package.json).

~~~sh
npm --prefix web ci
npm --prefix web run dev
~~~

Open the URL Vite prints, usually [http://localhost:5173/flight-anatomy/](http://localhost:5173/flight-anatomy/). Stop it with `Ctrl+C`.

<details>
<summary>Optional Graphify setup after cloning</summary>

Graphify helps Codex find code and follow relationships. Run these commands from the repository root with Python 3.13 and uv. The first command installs or upgrades Graphify to the latest compatible version with SQL support.

~~~sh
uv tool install --upgrade --no-python-downloads --python 3.13 "graphifyy[sql]"
graphify update .
~~~

The clone includes the Graphify skill. The second command generates the local index in `graphify-out/`, which Git ignores. Once the index exists, describe features and bugs as usual. Codex follows the [repository instructions](AGENTS.md#graphify) to consult the index and refresh it after code changes.

</details>

<details>
<summary>Windows troubleshooting</summary>

If PowerShell blocks `npm.ps1`, use `npm.cmd`. If `npm ci` reports `EPERM` while replacing `rolldown-binding.win32-x64-msvc.node`, stop this repository’s Vite process and rerun `npm --prefix web ci` before restarting it.

</details>

<details>
<summary>Repeat the three optional architecture experiments</summary>

After installing the web dependencies, run these commands from the repository root in PowerShell with Python 3.13. The [experiments](experimentos/pyproject.toml) have their own lockfile. The first run downloads packages, Chromium and official extensions. The experiments use temporary copies of the published files. They require neither AWS nor the working catalog.

~~~powershell
npm --prefix web exec -- playwright install chromium
uv sync --project experimentos --locked --no-python-downloads --python (Get-Command python).Source
uv run --project experimentos --locked --no-python-downloads python experimentos/ensayos.py
~~~

Append `--solo frozen`, `--solo quack` or `--solo dbt` for one experiment. Only `--guardar` replaces the selected recordings in `web/public/capturas` and their hashes in `web/src/datos/capturas/arquitecturas.json`. Review both changes together. The [test protocol](docs/architecture.md#experimentos-locales-de-arquitectura) explains why the Frozen DuckLake run stops before benchmarking.

</details>

<details>
<summary><a name="verify-or-regenerate-the-data"></a>Verify the data, build the site and test the browser flow</summary>

Install the web dependencies first. The pipeline and parity check require Python 3.13 and uv.

For the optional architecture experiments, `check:data` checks the saved recordings against the published inputs and SQL. It does not start the test servers or install dbt.

~~~sh
uv sync --locked --no-python-downloads
uv run --locked --no-python-downloads python -m unittest discover -s tests -v
npm --prefix web run check:data
npm --prefix web run build
~~~

`check:data` runs the same queries on the same Parquet files in native DuckDB and DuckDB-Wasm. It also checks the [lab recordings](web/scripts/generar-laboratorio.py) and the [native experiments](web/scripts/capturar-ingenieria.py) in isolation. The first run needs internet access to install the DuckLake extension. The build writes to `web/dist`. The [Pages workflow](.github/workflows/pages.yml) checks Linux and Windows on pull requests and branch runs. A push to `main` or a manual run from `main` deploys the Linux build after both checks pass.

After building, run the browser checks from the repository root. `check:browser` starts Vite preview on a free local port, tests the build and shuts down the server. CI runs these checks on Linux before uploading the Pages artifact. The SQL exercises need access to `extensions.duckdb.org` for the Parquet extension.

Add `--with-deps` to the install command if Chromium needs system libraries on Linux. To use an installed Edge or Chrome, set `PLAYWRIGHT_CHANNEL` to `msedge` or `chrome`.

~~~sh
npm --prefix web exec -- playwright install chromium
npm --prefix web run check:browser
~~~

</details>

<details>
<summary>Load and export another route and month</summary>

Replace `SNAPSHOT_ID` with the `snapshot` number returned by the first command. [Data lake operations](docs/datalake.md)

~~~sh
uv run --locked --no-python-downloads python -m flight_anatomy.pilot cargar --ruta ATL-ORD --mes 2026-09
uv run --locked --no-python-downloads python -m flight_anatomy.pilot exportar --snapshot SNAPSHOT_ID --ruta ATL-ORD --mes 2026-09
~~~

</details>

<details>
<summary><a name="technical-references"></a>Recreate the recorded lessons and search the official docs</summary>

The [capture scripts](web/scripts/) generate the recorded examples. Some require the original pilot catalog. The [documentation search tool](scripts/buscar_docs.py) accepts English terms. On first use it downloads the official `httpfs` and `fts` extensions and the selected index. [DuckDB documentation skill](.agents/skills/duckdb-docs/SKILL.md) · [MIT license for the skill](.agents/skills/LICENSE.duckdb-docs)

~~~sh
uv run --locked --no-python-downloads python scripts/buscar_docs.py duckdb "zonemaps"
uv run --locked --no-python-downloads python scripts/buscar_docs.py ducklake "snapshot isolation"
~~~

</details>

---

<p align="center"><a name="spanish-version"></a><a href="#anatomy-of-a-flight">English</a> · <strong>Español</strong></p>

<h1 align="center"><a name="anatomía-de-un-vuelo"></a>Aprende DuckDB y DuckLake</h1>

<p align="center">
  <strong>Consulta archivos Parquet en el navegador con DuckDB. Reproduce informes con snapshots de DuckLake.</strong><br>
  <em>Anatomía de un vuelo</em> es una guía práctica de SQL en inglés y español con datos de vuelos reales.
</p>

<p align="center">
  <a href="https://rublaman.github.io/flight-anatomy/?lang=es"><strong>Abrir la guía en español</strong></a> ·
  <a href="#qué-vas-a-aprender">Qué vas a aprender</a> ·
  <a href="#practica-con-los-datos">Ejercicios</a> ·
  <a href="#prácticas-en-local">Prácticas en local</a> ·
  <a href="#cómo-llegan-los-datos-al-navegador">Recorrido de los datos</a> ·
  <a href="#ejecuta-la-web-en-local">Instalación</a>
</p>

## Qué vas a aprender

### DuckDB · Consultar archivos e interpretar planes de ejecución

- Ejecutarás SQL directamente sobre archivos CSV y Parquet. Filtrarás filas con `WHERE`, las agruparás con `GROUP BY` y [combinarás dos tablas con `JOIN`](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#f3).
- [Seguirás el DL752 en el plan de una consulta](https://rublaman.github.io/flight-anatomy/tecnologia/?consulta=fases&lang=es#motor). Cambiarás las fechas, compararás las filas estimadas con las devueltas y verás el SQL optimizado que se grabó en DuckDB 2.0.1.

### DuckLake · Versionar tablas y reproducir resultados

- [Crearás un catálogo local](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#local) con la extensión DuckLake para DuckDB. Verás cómo el catálogo registra qué archivos Parquet forman parte de cada versión de una tabla.
- Corregirás una fila, [compararás versiones](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#m4) y [volverás a ejecutar un informe con los datos anteriores](#practica-ducklake) para recuperar el resultado original.

## Practica con los datos

**Empieza en el navegador.** La portada ofrece cuatro consultas de SQL en vivo sobre los vuelos de septiembre de JFK a LAX. [Prueba tu primera consulta](https://rublaman.github.io/flight-anatomy/?lang=es#primera-consulta) · [Aprende SQL desde cero](https://rublaman.github.io/flight-anatomy/aprende/?lang=es) · [Escribe tu propia consulta](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#sql-libre)

Elige **English** o **Español** en la cabecera, junto al botón del tema (**EN** o **ES** en pantallas estrechas). La web se abre en inglés de forma predeterminada y recuerda el idioma que elijas. Las tablas y columnas SQL conservan los mismos nombres en ambos idiomas.

| Práctica | Qué vas a hacer | Modalidad |
| --- | --- | --- |
| [9 ejercicios de SQL](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#practicar-sql) | Filtra filas, agrupa vuelos y detecta ID repetidos. | SQL en vivo |
| [6 ejercicios del DL752](https://rublaman.github.io/flight-anatomy/caso/?lang=es#duckdb) | Mide las tres fases del vuelo con `date_diff`. | SQL en vivo |
| [DuckDB y Parquet](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#practicas) | Compara `COUNT(*)` con `COUNT(tierra_salida_us)` por estado del vuelo. | SQL en vivo |
| [Snapshots de DuckLake](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#f4) | Compara tres totales y elige qué Parquet compartir. | Captura |
| [Cambios incrementales](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#incremental) | Repite un cambio y recupera la copia si falta historial. | Simulación |
| [Filtros de DuckLake](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#filtros-lago) | Compara los archivos leídos con `AND` y `OR`. | Captura |
| [Ingeniería de datos](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#avisos) | Valida avisos JSON, audita una corrección y recupera un informe tras compactar. | Capturas nativas |
| [Vuelos similares](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#similares) | Ordena los vuelos de septiembre por las tres duraciones con NEAREST. | Captura nativa |
| [Simulador de Athena](https://rublaman.github.io/flight-anatomy/arquitectura/?lang=es#athena) | Sigue el filtro del DL752 desde el navegador hasta S3 y Glue. | Simulación |
| [Calculadora de Athena](https://rublaman.github.io/flight-anatomy/arquitectura/?lang=es#coste-athena) | Estima el cómputo por separado del almacenamiento y las solicitudes sin llamar a AWS. | Simulación |
| [Experimentos de arquitectura](https://rublaman.github.io/flight-anatomy/arquitectura/?lang=es#frozen) | Comprueba la compatibilidad de Frozen DuckLake, compara dos clientes Quack y reconstruye los dos meses con dbt. | Capturas locales |
| [Validación de lotes](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#practicar-cargas) | Busca una fila errónea y decide si revertir la carga. | Simulación |
| [**DuckDB 2.0**](#prácticas-en-local) | Examina el SQL optimizado con `EXPLAIN (SQL)`. | Local |
| [**DuckLake 1.1**](#practica-ducklake) | Recupera un total anterior con `AT (VERSION => 1)`. | Local |

El navegador ejecuta **DuckDB 1.4.3** dentro de DuckDB-Wasm 1.32.0. [Comprueba la versión del motor](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#por-que-duckdb). Las prácticas en local usan [DuckDB 2.0.1](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#duckdb-2) y [DuckLake 1.1](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#ducklake).

### De dónde salen los 97 minutos

El 25 de septiembre de 2026, el vuelo DL752 de Delta tardó 97 minutos más de puerta a puerta que el día 18. **¿Cuántos de esos minutos de más pasó en el aire?**

[![La portada Aprende DuckDB y DuckLake muestra el despegue del DL752 desde Nueva York. Abre el reloj para comparar los dos vuelos en el minuto 80.](docs/readme/dl752-homepage.webp)](https://rublaman.github.io/flight-anatomy/?lang=es#dos-vuelos)

Abre el [taller del DL752](https://rublaman.github.io/flight-anatomy/caso/?lang=es#duckdb) y elige **4. Completar las tres fases**. Cada vuelo tiene [cuatro horarios en UTC](web/src/datos/piloto/dl752.csv). La consulta inicial mide el tiempo antes del despegue y en el aire. Añade una tercera duración, `final`, desde el `aterrizaje` hasta la `llegada` a la puerta. Pulsa **Ejecutar SQL**.

~~~sql
SELECT dia,
       date_diff('minute', salida, despegue) AS tierra,
       date_diff('minute', despegue, aterrizaje) AS aire
FROM vuelos;
~~~

<details>
<summary><strong>Comprueba tu respuesta y consulta el SQL completo</strong></summary>

Después de `AS aire`, añade una coma y `date_diff('minute', aterrizaje, llegada) AS final`.

Solo **7 de los 97 minutos de más** transcurrieron en el aire. La mayor diferencia se acumuló en JFK, entre la salida de la puerta y el despegue.

| Fase del vuelo | 18 sep. | 25 sep. | Diferencia |
| --- | ---: | ---: | ---: |
| De la salida de puerta al despegue | 13 min | 105 min | +92 min |
| Del despegue al aterrizaje | 299 min | 306 min | +7 min |
| Del aterrizaje a la llegada a puerta | 10 min | 8 min | −2 min |
| **De puerta a puerta** | **322 min** | **419 min** | **+97 min** |

[![Consulta completa y resultados de ambos vuelos. La última columna usa date_diff('minute', aterrizaje, llegada) AS final.](docs/readme/dl752-sql-workshop.webp)](https://rublaman.github.io/flight-anatomy/caso/?lang=es#duckdb)

Los 97 minutos comparan dos viajes. El vuelo del día 25 llegó **49 minutos después de la hora prevista**. [Compara los dos relojes](https://rublaman.github.io/flight-anatomy/caso/?lang=es)

</details>

### ¿Pueden dos snapshots de DuckLake sumar lo mismo con filas distintas?

Abre [Comparar versiones](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#m4) y elige **V2 → V4**. Ambas versiones suman 40 minutos. En estas capturas de salidas ficticias, ¿qué ID cambió y cuál desapareció?

<details>
<summary><strong>Comprueba los dos cambios</strong></summary>

El ID 1 pasó de 10 a 14 minutos. El ID 2, que aportaba 4 minutos, desapareció. Los cambios se compensan en la suma, pero el número de filas baja de cinco a cuatro. [Examina las filas de la captura](web/src/datos/capturas/laboratorio-ducklake.json)

</details>

**Reto final** · [Investiga otra pareja de vuelos](https://rublaman.github.io/flight-anatomy/otro-vuelo/?lang=es) de JFK a LAX en agosto o septiembre de 2026. Elige dos vuelos del mismo mes, comprueba las evidencias y descarga tu informe.

## Prácticas en local

Desde la raíz del repositorio, usa **Python 3.13** y [uv](https://docs.astral.sh/uv/getting-started/installation/) para instalar la [versión de DuckDB fijada en el proyecto](pyproject.toml).

~~~sh
uv sync --locked --no-python-downloads
~~~

### <picture><source media="(prefers-color-scheme: dark)" srcset="web/src/recursos/marcas/duckdb-dark.svg"><img src="web/src/recursos/marcas/duckdb-light.svg" alt="" width="24" height="24"></picture> DuckDB 2.0 · Lee una consulta antes de ejecutarla

Abre Python con `uv run --locked --no-python-downloads python`. Cuenta los vuelos de septiembre en el [Parquet publicado](web/public/datos/vuelos.parquet) y pide a DuckDB que te muestre cómo calcularía la diferencia en JFK.

~~~python
import duckdb

duckdb.sql("""
    SELECT version() AS engine, count(*) AS flights
    FROM 'web/public/datos/vuelos.parquet'
""").show()

duckdb.sql("EXPLAIN (SQL) SELECT 105 - 13 AS extra_min").show()
~~~

Busca `v2.0.1` y **874** en el primer resultado. En el segundo, localiza el **92**. DuckDB ya ha resuelto la resta en el [SQL optimizado](https://duckdb.org/docs/2.0/sql/statements/profiling#explain-sql). Escribe `exit()` para volver a la terminal. [Explora las novedades de DuckDB 2.0](https://rublaman.github.io/flight-anatomy/tecnologia/?lang=es#duckdb-2)

### <a name="practica-ducklake"></a><picture><source media="(prefers-color-scheme: dark)" srcset="web/src/recursos/marcas/ducklake-dark.svg"><img src="web/src/recursos/marcas/ducklake-light.svg" alt="" width="24" height="24"></picture> DuckLake 1.1 · Reproduce un informe anterior

Dos salidas ficticias del DL752 tardaron 10 y 6 minutos. Una corrección cambia el 10 por un 14. **¿Puedes recuperar el total original?**

Completa la [instalación local](#prácticas-en-local) y ejecuta [primer_lago.py](web/ejemplos/primer_lago.py) desde la carpeta `output`, que Git ignora. Si hace falta, créala con `mkdir output`. La primera ejecución necesita conexión a internet para instalar la extensión DuckLake. Cada ejecución deja un catálogo nuevo y sus archivos Parquet en `output/practica-*`.

~~~sh
cd output
uv run --locked --no-python-downloads python ../web/ejemplos/primer_lago.py
cd ..
~~~

<details>
<summary><strong>Compara los dos snapshots</strong></summary>

El script ejecuta dos veces esta [consulta histórica](https://ducklake.select/docs/stable/duckdb/usage/time_travel) cambiando la versión de `1` a `2`.

~~~sql
SELECT sum(minutos)
FROM lago.salidas AT (VERSION => 1)
WHERE vuelo = 'DL752';
~~~

El snapshot 1 devuelve **16 minutos** y el 2 devuelve **20 minutos**. En la [práctica grabada](https://rublaman.github.io/flight-anatomy/laboratorio/?lang=es#f4), sigue el ID 1 de la versión 2 a la 3 para ver la misma corrección. La numeración cambia porque cada catálogo tiene su propio historial.

</details>

## Cómo llegan los datos al navegador

[![Sigue los 105 minutos en JFK desde los horarios originales hasta el navegador, pasando por el snapshot 7 de DuckLake.](docs/readme/ducklake-flight-data-flow.webp)](https://rublaman.github.io/flight-anatomy/arquitectura/?tramo=0&lang=es#mapa)

1. **Cálculo.** Python y DuckDB nativo convierten las horas locales de cada aeropuerto a UTC y calculan las tres duraciones en microsegundos enteros.
2. **Versionado.** El [formato DuckLake](https://ducklake.select/docs/stable/specification/introduction) define cómo registra un catálogo SQL las tablas y sus versiones. DuckDB usa la extensión DuckLake para leer el catálogo y los Parquet correspondientes.
3. **Publicación.** Cada exportación parte de un snapshot fijo. Los manifiestos de [agosto](web/public/datos/2026-08/manifest.json) y [septiembre](web/public/datos/manifest.json) registran fuentes, cobertura, recuentos de filas y huellas SHA-256.
4. **Consulta.** DuckDB-Wasm lee los Parquet exportados en un worker del navegador. TypeScript y Plotly muestran los resultados en una web estática que se compila con Vite y se aloja en GitHub Pages.

[Estructura del proyecto](docs/estructura.md) · [Recorrido interactivo](https://rublaman.github.io/flight-anatomy/arquitectura/?tramo=0&lang=es#mapa) · [Arquitectura y contrato de exportación](docs/architecture.md) · [Catálogo, snapshots y retención](docs/datalake.md)

### Fuentes de datos

- La [Oficina de Estadísticas de Transporte de Estados Unidos (BTS)](https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGJ) aporta los horarios previstos, los retrasos y las cuatro horas registradas de cada vuelo completo.
- [Iowa Environmental Mesonet (IEM)](https://mesonet.agron.iastate.edu/request/download.phtml) archiva las observaciones meteorológicas METAR de los aeropuertos.
- [adsb.lol](https://www.adsb.lol/docs/open-data/historical) aporta trazas históricas ADS-B para estimar la duración de las subfases cuando hay cobertura. Las trazas y sus derivados conservan la licencia **ODbL 1.0**.

## Ejecuta la web en local

La web solo necesita Node.js y npm. El repositorio incluye los Parquet del piloto. Desde la raíz del repositorio en Windows, Linux o macOS, usa Node.js 24 como en la integración continua u otra [versión compatible](web/package.json).

~~~sh
npm --prefix web ci
npm --prefix web run dev
~~~

Abre la dirección que muestra Vite, normalmente [http://localhost:5173/flight-anatomy/](http://localhost:5173/flight-anatomy/). Para detenerlo, pulsa `Ctrl+C`.

<details>
<summary>Configuración opcional de Graphify después de clonar</summary>

Graphify ayuda a Codex a localizar código y seguir sus relaciones. Ejecuta estos comandos desde la raíz del repositorio con Python 3.13 y uv. El primero instala o actualiza Graphify a la última versión compatible con soporte para SQL.

~~~sh
uv tool install --upgrade --no-python-downloads --python 3.13 "graphifyy[sql]"
graphify update .
~~~

El clon incluye la skill de Graphify. El segundo comando genera el índice local en `graphify-out/`, que Git ignora. Una vez generado, describe las funcionalidades y los errores con normalidad. Codex sigue las [instrucciones del repositorio](AGENTS.md#graphify) para consultar el índice y actualizarlo después de cambiar código.

</details>

<details>
<summary>Solución de problemas en Windows</summary>

Si PowerShell bloquea `npm.ps1`, usa `npm.cmd`. Si `npm ci` devuelve `EPERM` al reemplazar `rolldown-binding.win32-x64-msvc.node`, detén el proceso de Vite de este repositorio y ejecuta de nuevo `npm --prefix web ci` antes de reiniciarlo.

</details>

<details>
<summary>Repetir los tres experimentos opcionales de arquitectura</summary>

Con las dependencias de la web instaladas, ejecuta desde la raíz en PowerShell con Python 3.13. El [proyecto aislado](experimentos/pyproject.toml) tiene su propio lockfile. La primera ejecución necesita descargar los paquetes, Chromium y las extensiones oficiales. No usa AWS ni el catálogo de trabajo.

~~~powershell
npm --prefix web exec -- playwright install chromium
uv sync --project experimentos --locked --no-python-downloads --python (Get-Command python).Source
uv run --project experimentos --locked --no-python-downloads python experimentos/ensayos.py
~~~

Usa `--solo frozen`, `--solo quack` o `--solo dbt` para repetir un ensayo. Por defecto se comprueban los resultados en carpetas temporales. Con `--guardar` también se regeneran las capturas correspondientes de `web/public/capturas` y sus huellas en `web/src/datos/capturas/arquitecturas.json`. Revisa ambos cambios juntos. El [protocolo y los límites](docs/architecture.md#experimentos-locales-de-arquitectura) explican por qué el ensayo de Frozen DuckLake termina al detectar la incompatibilidad.

</details>

<details>
<summary><a name="comprueba-o-regenera-los-datos"></a>Verifica los datos, compila la web y prueba el recorrido en el navegador</summary>

Instala primero las dependencias de la web. La carga de datos y la prueba de paridad requieren Python 3.13 y uv.

Para los experimentos opcionales de arquitectura, `check:data` contrasta las capturas guardadas con las entradas publicadas y el SQL. No inicia los servidores de ensayo ni instala dbt.

~~~sh
uv sync --locked --no-python-downloads
uv run --locked --no-python-downloads python -m unittest discover -s tests -v
npm --prefix web run check:data
npm --prefix web run build
~~~

`check:data` ejecuta las mismas consultas sobre los mismos Parquet en DuckDB nativo y DuckDB-Wasm. También verifica las [capturas del Laboratorio](web/scripts/generar-laboratorio.py) y los [ensayos nativos](web/scripts/capturar-ingenieria.py) en entornos aislados. La primera ejecución necesita conexión a internet para instalar la extensión DuckLake. La compilación queda en `web/dist`. El [workflow de Pages](.github/workflows/pages.yml) comprueba Linux y Windows en pull requests y en las ejecuciones de cualquier rama. Cada push a `main` y cada ejecución manual desde `main` publican la compilación de Linux cuando pasan ambas comprobaciones.

Después de compilar, ejecuta las pruebas de navegador desde la raíz del repositorio. `check:browser` inicia Vite preview en un puerto local libre, prueba la compilación y cierra el servidor. El flujo de CI las ejecuta en Linux antes de subir el artefacto de Pages. Los ejercicios SQL necesitan acceso a `extensions.duckdb.org` para cargar la extensión Parquet.

Si en Linux faltan bibliotecas del sistema para Chromium, añade `--with-deps` al comando de instalación. Para usar Edge o Chrome ya instalados, define `PLAYWRIGHT_CHANNEL` con el valor `msedge` o `chrome`.

~~~sh
npm --prefix web exec -- playwright install chromium
npm --prefix web run check:browser
~~~

</details>

<details>
<summary>Carga y exporta otra ruta y otro mes</summary>

Sustituye `SNAPSHOT_ID` por el número `snapshot` que devuelve el primer comando. [Operación del lago de datos](docs/datalake.md)

~~~sh
uv run --locked --no-python-downloads python -m flight_anatomy.pilot cargar --ruta ATL-ORD --mes 2026-09
uv run --locked --no-python-downloads python -m flight_anatomy.pilot exportar --snapshot SNAPSHOT_ID --ruta ATL-ORD --mes 2026-09
~~~

</details>

<details>
<summary><a name="referencias-técnicas"></a>Regenera las lecciones grabadas y busca en la documentación oficial</summary>

Los [scripts de captura](web/scripts/) generan los ejemplos grabados. Algunos necesitan el catálogo original del piloto. El [buscador de documentación](scripts/buscar_docs.py) acepta términos en inglés. La primera consulta descarga las extensiones oficiales `httpfs` y `fts` y el índice elegido. [Skill de documentación de DuckDB](.agents/skills/duckdb-docs/SKILL.md) · [Licencia MIT de la skill](.agents/skills/LICENSE.duckdb-docs)

~~~sh
uv run --locked --no-python-downloads python scripts/buscar_docs.py duckdb "zonemaps"
uv run --locked --no-python-downloads python scripts/buscar_docs.py ducklake "snapshot isolation"
~~~

</details>
