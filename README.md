# Anatomy of a Flight

An interactive data engineering project that uses real flights to teach SQL, DuckDB, and DuckLake. Compare two flights phase by phase, run SQL against the published data, and trace the results from the source records to the chart.

**[Open the live project](https://rublaman.github.io/flight-anatomy/)** · The site and its lessons are in Spanish.

## The case of two flights

Delta flight **DL752 from New York–JFK to Los Angeles–LAX** took **97 minutes longer gate to gate** on September 25, 2026 than on September 18. The biggest difference was before takeoff. The second flight spent **105 minutes** between leaving the gate and taking off, compared with **13 minutes** on the first flight.

| Flight phase | Sep 18 | Sep 25 | Difference |
| --- | ---: | ---: | ---: |
| Gate departure to takeoff | 13 min | 105 min | +92 min |
| Takeoff to landing | 299 min | 306 min | +7 min |
| Landing to gate arrival | 10 min | 8 min | −2 min |
| **Gate to gate** | **322 min** | **419 min** | **+97 min** |

The pilot covers JFK → LAX in August and September 2026. Start with the two DL752 flights, then use the month selector to compare another pair on the same route.

## Explore the site

- Sync both flights on a timeline, inspect the four operational timestamps in local time or UTC, and reproduce the phase totals in a guided SQL workshop. [DL752 case study](https://rublaman.github.io/flight-anatomy/caso/)
- Learn SQL with small examples, then query the flight data in your browser. The lessons label live SQL, recorded DuckLake snapshots, and simulations. [SQL for beginners](https://rublaman.github.io/flight-anatomy/aprende/) · [DuckDB and DuckLake guide](https://rublaman.github.io/flight-anatomy/tecnologia/) · [SQL lab](https://rublaman.github.io/flight-anatomy/laboratorio/#sql-libre)
- Follow the data pipeline from the original records to the published files, or choose another pair of flights and download your own investigation report. [Interactive architecture](https://rublaman.github.io/flight-anatomy/arquitectura/) · [Final challenge](https://rublaman.github.io/flight-anatomy/otro-vuelo/)

## How the data reaches the browser

| Component | Role |
| --- | --- |
| Python, SQL, and native DuckDB | Ingest the source records, convert airport-local timestamps to UTC, and calculate the three phase durations. |
| DuckLake | Versions the prepared data using a local SQL catalog and Parquet files. Each export reads a fixed snapshot. |
| Parquet and a JSON manifest | Carry the data for one route and month, along with source provenance, coverage, row counts, and SHA-256 checksums. |
| DuckDB-Wasm, TypeScript, Vite, and Plotly | DuckDB-Wasm queries Parquet in a browser worker. TypeScript and Plotly display the results on a static site built with Vite and served by GitHub Pages. |

**Data sources**

- The U.S. Bureau of Transportation Statistics (BTS) supplies the four operational timestamps used to calculate the phases, along with schedules and delay records. [BTS field definitions](https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGJ)
- Iowa Environmental Mesonet (IEM) archives the METAR observations used to describe airport weather. [IEM METAR archive](https://mesonet.agron.iastate.edu/request/download.phtml)
- Historical ADS-B traces support estimates for parts of a flight where observations are available. The traces and their derivatives retain the **ODbL 1.0** license. [adsb.lol historical data and license](https://www.adsb.lol/docs/open-data/historical)

## Run locally

From the repository root in PowerShell, use Node.js 24 LTS as in CI. The supported Node.js range is declared in [web/package.json](web/package.json). The repository includes the pilot Parquet files, so the web app only needs Node.js and npm.

~~~powershell
npm.cmd --prefix web ci
npm.cmd --prefix web run dev
~~~

Open the URL Vite prints, usually [http://localhost:5173/flight-anatomy/](http://localhost:5173/flight-anatomy/). Stop the server with `Ctrl+C`. `npm.cmd` works in PowerShell when the execution policy blocks `npm.ps1`.

If `npm ci` reports `EPERM` while replacing `rolldown-binding.win32-x64-msvc.node`, stop this repository’s Vite process and rerun `npm ci` before starting Vite again.

## Verify or regenerate the data

Install the web dependencies first. The Python pipeline and the data parity check use Python 3.13 and `uv`.

~~~powershell
uv sync --locked --no-python-downloads
uv run --locked --no-python-downloads python -m unittest discover -s tests -v
npm.cmd --prefix web run check:data
npm.cmd --prefix web run build
~~~

`check:data` runs the same queries against the same Parquet files in native DuckDB and DuckDB-Wasm. The build writes to `web/dist`. GitHub Actions runs the checks on pushes and pull requests. A manual run from `main` deploys the site to GitHub Pages. [Pages workflow](.github/workflows/pages.yml)

To load and export another route and month, run the pipeline from the repository root. This example exports from the snapshot returned by the load.

~~~powershell
$load = uv run --locked --no-python-downloads python -m flight_anatomy.pilot cargar --ruta ATL-ORD --mes 2026-09 | ConvertFrom-Json
uv run --locked --no-python-downloads python -m flight_anatomy.pilot exportar --snapshot $load.snapshot --ruta ATL-ORD --mes 2026-09
~~~

## Technical references

- Data model, time zone rules, phase calculations, and the public export contract. [Architecture](docs/architecture.md)
- Catalog layout, monthly loads, snapshot inspection, and retention. [Data lake operations](docs/datalake.md)
- Example scripts for recreating the recorded lessons. [Capture scripts](web/scripts/) · [Local DuckLake exercise](web/ejemplos/primer_lago.py)

The optional Windows documentation search uses the project’s DuckDB installation. Use English search terms. The first run downloads the official `httpfs` and `fts` extensions and the requested index. [Search script](scripts/buscar_docs.py) · [Bundled DuckDB documentation skill](.agents/skills/duckdb-docs/SKILL.md) · [MIT license for the skill](.agents/skills/LICENSE.duckdb-docs)

~~~powershell
uv run --locked --no-python-downloads python scripts/buscar_docs.py duckdb "zonemaps"
uv run --locked --no-python-downloads python scripts/buscar_docs.py ducklake "snapshot isolation"
~~~
