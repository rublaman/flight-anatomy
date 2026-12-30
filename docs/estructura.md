# Estructura del proyecto

## Dónde hacer cada cambio

| Tarea | Punto de entrada |
| --- | --- |
| Cargar una ruta y un mes o exportar un snapshot | [flight_anatomy/pilot.py](../flight_anatomy/pilot.py) coordina la adquisición, las reglas de vuelo, el catálogo y la exportación. El [SQL nativo](../flight_anatomy/sql/) forma parte del proceso local. |
| Modificar una página | El HTML de [web/](../web/) define la URL. Cada página tiene su módulo en [web/src/paginas/](../web/src/paginas/). Por ejemplo, [caso/index.html](../web/caso/index.html) carga [caso.ts](../web/src/paginas/caso/caso.ts). |
| Cambiar una consulta del navegador | [web/src/sql/](../web/src/sql/) agrupa las consultas por uso. [web/tests/paridad.mjs](../web/tests/paridad.mjs) lee los mismos archivos que la aplicación para contrastar resultados entre motores. |
| Regenerar material didáctico | [web/scripts/](../web/scripts/) contiene los generadores de capturas. [scripts/capturar_raw.py](../scripts/capturar_raw.py) contrasta las muestras de originales con las entregas. |
| Repetir Frozen DuckLake, Quack o dbt | [experimentos/ensayos.py](../experimentos/ensayos.py) usa su propio [entorno bloqueado](../experimentos/uv.lock) y copias temporales. [Protocolo y límites](architecture.md#experimentos-locales-de-arquitectura). |
| Verificar cambios | [tests/](../tests/) cubre la carga, las reglas y el mantenimiento. [web/tests/](../web/tests/) contiene la paridad y los recorridos de navegador. Consulta los [comandos del README](../README.md#verify-or-regenerate-the-data). |

## Datos y procedencia

| Ubicación | Contenido |
| --- | --- |
| `data/raw/`, `data/lake/`, `data/pilot/entregas/` | Originales por huella, catálogo y exportaciones locales. Se mantienen fuera de Git. Consulta [almacenamiento y cargas](datalake.md) antes de trasladar el catálogo. |
| [web/public/datos/](../web/public/datos/) | Manifiestos y Parquet publicados. La raíz corresponde a septiembre de 2026 y [2026-08/](../web/public/datos/2026-08/) a agosto. [periodos.json](../web/src/datos/periodos.json) relaciona cada mes con su carpeta. |
| [datos/piloto/](../web/src/datos/piloto/) | Extracto UTC de los dos DL752, muestras de originales y mediciones del lago real. |
| [datos/practicas/](../web/src/datos/practicas/) | Enunciados, casos de comprobación y CSV de equipajes para practicar SQL. |
| [datos/capturas/](../web/src/datos/capturas/) | Resultados grabados en entornos de práctica, incluida la corrección simulada del DL752. |
| [web/public/capturas/](../web/public/capturas/) | Perfiles, ensayos y Parquet ficticio de V3 que la web solicita bajo demanda. Sus huellas se guardan en `web/src/datos/capturas/`. |
| `output/` y `web/dist/` | Resultados locales de ensayo y compilación generada, respectivamente. Ambos quedan fuera de Git. |

## Módulos compartidos de la web

El código y los estilos propios de una página viven juntos en su carpeta. Para compartir una función entre páginas, elige el módulo según su responsabilidad.

- [vuelos/](../web/src/vuelos/) lee las entregas y representa los horarios y tramos del caso.
- [duckdb/](../web/src/duckdb/) inicia el motor y contiene el editor, el resaltado y el visor de planes. [taller/](../web/src/taller/) reúne la consola de ejercicios, las simulaciones y su estado.
- [navegacion/](../web/src/navegacion/) agrupa la guía, el buscador, el tema y el pie. [ui/](../web/src/ui/) contiene los componentes reutilizables y el formato de valores.
- [estilos/](../web/src/estilos/) reúne las hojas de estilo compartidas. [recursos/](../web/src/recursos/) conserva fotografías y marcas. [tipos/](../web/src/tipos/) contiene declaraciones de TypeScript.
