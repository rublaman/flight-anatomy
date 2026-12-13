# Instrucciones para Codex en Anatomía de un vuelo

## Alcance del proyecto

- Usa [el diseño de arquitectura](docs/architecture.md) como referencia para las reglas de vuelo, las ventanas, el modelo y el contrato público. Actualízalo si un cambio modifica esas decisiones.
- Mantén el MVP centrado en comparar las tres fases de dos vuelos reales de la misma ruta y mes y mostrar los hitos que justifican cada duración. La web incluye `JFK → LAX` de agosto y septiembre de 2026 por fecha local de BTS. Septiembre abre por defecto con los `DL752` del 18 y del 25.
- Mantén la publicación estática en GitHub Pages con un objetivo de 0 €/mes. Implementa dentro del alcance solicitado en cada tarea.

## Stack y herramientas

| Área | Herramientas |
| --- | --- |
| Orquestación local | Python con `uv` para descargar, inventariar entradas y lanzar SQL. |
| Transformaciones y persistencia | DuckDB nativo y SQL para calcular las fases. DuckLake con catálogo DuckDB y almacenamiento Parquet locales. |
| Visualización y consultas web | TypeScript, Vite, Plotly.js y DuckDB-Wasm en un worker. |
| Entrega | GitHub Actions para validar y compilar. GitHub Pages para publicar la web y su exportación. |

- La referencia reportada para la prueba sintética del 7 de diciembre de 2026 es DuckDB 2.0.1 LTS, DuckLake 1.1 y DuckDB-Wasm 1.32.0. Al actualizar, consulta las fuentes oficiales y Context7, comprueba las versiones efectivas y repite la prueba de paridad.
- En Windows trabaja con PowerShell 7. Usa `uv sync` y `uv run` cuando exista la configuración Python del proyecto. Usa la instalación independiente de Node.js y comprueba la versión requerida antes de ejecutar `npm`. Cuando exista `package-lock.json`, usa `npm ci` para instalaciones reproducibles. Respeta los lockfiles y ejecuta los scripts definidos por el repositorio.

## Datos y SQL

- Conserva los originales de BTS, METAR y las trazas importadas por SHA-256, con su URL y cobertura. Mantén los originales, el catálogo y los temporales fuera de Git. Atribuye a BTS, IEM y adsb.lol donde corresponda y conserva la licencia ODbL 1.0 de las trazas y sus datos derivados.
- Usa ventanas mensuales semiabiertas de fecha local por ruta dirigida. Al reprocesar, sustituye solo esa ventana. Conserva todas las operaciones y desglosa vuelos comparables, cancelaciones, desvíos y cobertura por fase.
- Calcula las fases principales con los cuatro relojes operativos de BTS. Aplica la zona del aeropuerto a cada reloj y usa UTC y microsegundos enteros para el intercambio. Mantén las estimaciones ADS-B y la meteorología METAR asociadas a sus fuentes y conserva estados explícitos de evidencia insuficiente.
- Valida unicidad, referencias y recuentos de `lotes`, `vuelos`, `hitos` y `duraciones` antes de confirmar la transacción. Prueba que se puede repetir un lote sin duplicados y reprocesar una ventana completa sin dejar filas antiguas. Usa un snapshot fijo al comparar reglas o generar una exportación.

## Web y verificación

- Conserva el contrato de `vuelos.parquet`, `hitos.parquet`, `manifest.json` y el Parquet opcional `adsb.parquet`. Si cambias su esquema, versiónalo y actualiza conjuntamente exportador, interfaz y pruebas. Verifica los hashes y la trazabilidad del snapshot antes de publicar.
- Sirve el worker, Wasm y los datos bajo la base de Pages `/flight-anatomy/`. Mantén las consultas en DuckDB-Wasm. Ofrece acceso por teclado al detalle, etiquetas comprensibles para las fases y un estado visible cuando falte evidencia.
- Tras cambiar las reglas, comprueba límites de ventana, duplicados, hitos ausentes, orden temporal, rollback y reejecución. Tras cambiar la exportación o el SQL de la web, compara los mismos archivos en DuckDB nativo y DuckDB-Wasm. Usa fixtures sintéticos pequeños en las comprobaciones rutinarias y reserva el perfilado de los datos reales para validar la cobertura del piloto.
- En las entregas indica qué comprobaciones ejecutaste y qué evidencia queda pendiente. Usa el par DL752 para verificar tiempos, subfases y METAR.
