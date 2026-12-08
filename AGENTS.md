# Instrucciones para Codex en Anatomía de un vuelo

## Alcance del proyecto

- Usa [el diseño de arquitectura](docs/architecture.md) como referencia para las reglas de vuelo, las ventanas, el modelo y el contrato público. Actualízalo si un cambio modifica esas decisiones.
- Mantén el MVP centrado en comparar las tres fases de dos vuelos reales de la misma ruta y mostrar los dos eventos que justifican cada duración. El piloto usa `LEMD → LEBL` y el intervalo de `DOF` `[2026-09-17, 2026-09-27)` de EUROCONTROL OPDI v0.0.2.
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

- Conserva los Parquet de OPDI byte por byte y registra versión, URL, intervalo de cobertura y SHA-256. Mantén fuera de Git las descargas originales, el catálogo, el directorio de datos de DuckLake y los temporales. Incluye la atribución a EUROCONTROL OPDI y OpenSky Network en la publicación.
- Usa ventanas semiabiertas de `DOF` para decidir a qué lote pertenece cada vuelo. Une `FLIGHT.id` con `EVENT.flight_id` y busca candidatos en los bloques vecinos cuando corresponda. Para medir cobertura, conserva todos los vuelos elegibles incluso cuando no se encuentren eventos.
- Mantén las reglas de selección y cálculo en SQL con proyecciones y tipos explícitos. Usa UTC y microsegundos enteros para intercambiar instantes y duraciones. Conserva los IDs de los eventos originales y distingue una duración ausente o ambigua de un valor numérico.
- Valida unicidad, referencias y recuentos de `lotes`, `vuelos`, `hitos` y `duraciones` antes de confirmar la transacción. Prueba que se puede repetir un lote sin duplicados y reprocesar una ventana completa sin dejar filas antiguas. Usa un snapshot fijo al comparar reglas o generar una exportación.

## Web y verificación

- Conserva el contrato de `vuelos.parquet`, `hitos.parquet` y `manifest.json`. Si cambias su esquema, versiónalo y actualiza conjuntamente exportador, interfaz y pruebas. Verifica los hashes y la trazabilidad del snapshot antes de publicar.
- Sirve el worker, Wasm y los datos bajo la base de Pages `/flight-anatomy/`. Mantén las consultas en DuckDB-Wasm. Ofrece acceso por teclado al detalle, etiquetas comprensibles para las fases y un estado visible cuando falte evidencia.
- Tras cambiar las reglas, comprueba límites de ventana, duplicados, hitos ausentes, orden temporal, rollback y reejecución. Tras cambiar la exportación o el SQL de la web, compara los mismos archivos en DuckDB nativo y DuckDB-Wasm. Usa fixtures sintéticos pequeños en las comprobaciones rutinarias y reserva el perfilado de los datos reales para validar la cobertura del piloto.
- En las entregas indica qué comprobaciones ejecutaste y qué evidencia queda pendiente. La cobertura real de estacionamiento sigue pendiente hasta medir ambos aeropuertos con los archivos del piloto.
