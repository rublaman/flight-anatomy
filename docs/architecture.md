# Anatomía de un vuelo

## 1. Objetivo y alcance del MVP

¿En qué fase se concentra la diferencia de duración entre dos vuelos reales de la misma ruta? La demo compara el tiempo en tierra antes de despegar, en el aire y en tierra tras aterrizar. El piloto cubre la ruta Madrid–Barcelona (`LEMD → LEBL`) del 17 al 26 de septiembre de 2026, ambos inclusive, con EUROCONTROL OPDI v0.0.2. La selección usa el día de vuelo de OPDI (`DOF`) en el intervalo `[2026-09-17, 2026-09-27)`. [Conceptos de OPDI](https://www.opdi.aero/concepts)

El visitante elige dos vuelos por fecha e indicativo. Plotly.js muestra las duraciones de cada fase y su diferencia con signo (`B − A`). Al pulsar una fase, la demo muestra sus dos hitos para cada vuelo, con tipo, hora UTC y referencia al evento OPDI. Si los dos vuelos tienen las tres fases válidas, se destaca la fase cuya diferencia más contribuye en la dirección del total, o se muestran los empates. Si el total es cero se muestran las compensaciones. Con datos parciales se pueden comparar las fases válidas en ambos vuelos y se indica por qué faltan las demás. El detalle también se puede abrir con teclado desde la tabla de fases.

El MVP se considera terminado cuando hay al menos dos vuelos reales del piloto con las tres fases válidas, la comparación y el detalle se pueden recorrer en GitHub Pages, y el manifiesto permite rastrear el origen de cada resultado. También deben pasar las comprobaciones de idempotencia, comparación histórica y paridad entre motores de la sección 6. Se publica una ruta y un periodo, con un objetivo de infraestructura de 0 €/mes.

## 2. Arquitectura de extremo a extremo

```mermaid
flowchart TD
    OPDI["EUROCONTROL OPDI v0.0.2<br/>FLIGHT mensual y EVENT por bloques de diez días"]

    subgraph LOCAL["Procesamiento y almacenamiento locales"]
        PY["Python con uv<br/>descarga, inventario de lotes y ejecución de SQL"]
        RAW["data/raw/<br/>Parquet originales, organizados por versión y SHA-256"]
        SQL["DuckDB nativo<br/>selección, cruce, hitos y duraciones"]
        subgraph LAKE["DuckLake local"]
            CAT["data/lake/catalog.duckdb<br/>metadatos y snapshots"]
            STORE["data/lake/parquet/<br/>datos de lotes, vuelos, hitos y duraciones"]
        end
        EXPORT["DuckDB nativo<br/>exportación desde el snapshot elegido"]
        SET["Exportación local<br/>vuelos.parquet, hitos.parquet y manifest.json"]
    end

    subgraph GITHUB["Compilación y publicación"]
        CI["GitHub Actions<br/>compilar Vite, verificar y desplegar"]
        PAGES["GitHub Pages<br/>web estática, worker, Wasm y tres archivos públicos"]
    end

    subgraph CLIENT["Navegador"]
        UI["TypeScript y Plotly.js<br/>selección, comparación y detalle"]
        WASM["DuckDB-Wasm en un worker<br/>consultas sobre los dos Parquet públicos"]
    end

    OPDI --> PY --> RAW
    PY --> SQL
    RAW --> SQL
    SQL -->|"Una transacción por ventana"| CAT
    CAT --- STORE
    CAT --> EXPORT
    STORE --> EXPORT
    EXPORT --> SET --> CI --> PAGES
    PAGES -->|"Web y manifest.json"| UI
    PAGES -->|"Parquet públicos y binarios del worker"| WASM
    UI <-->|"Consultas y resultados"| WASM
```

Las rutas del diagrama son propuestas. El directorio `data/lake/parquet/` pertenece a DuckLake y sus archivos se interpretan mediante el catálogo. Se propone desactivar el *data inlining* al crear el catálogo para que también los lotes pequeños escriban en Parquet. La web consume la proyección pública del snapshot junto a la aplicación. [Conexión a DuckLake](https://ducklake.select/docs/stable/duckdb/usage/connecting) · [Data inlining](https://ducklake.select/docs/stable/duckdb/advanced_features/data_inlining)

## 3. Ingestión y modelo de datos

### Grano y claves lógicas

| Tabla | Grano y clave lógica | Contenido mínimo |
| --- | --- | --- |
| `lotes` | Una configuración de carga para una ruta y ventana con un conjunto de entradas y una regla determinados. Clave `id_lote`. | Ruta, inicio inclusivo, fin exclusivo, versión OPDI, inventario de entradas, revisión de reglas y revisión Git de transformación. Marca de lote activo por ruta y ventana, con recuentos de control. |
| `vuelos` | Un vuelo OPDI por versión de fuente. Clave `(version_opdi, id_vuelo)` a partir de `FLIGHT.id`. | `DOF`, `ADEP`, `ADES`, indicativo, `first_seen`, `last_seen` e `id_lote` de la ventana propietaria. |
| `hitos` | Un resultado de selección por vuelo y tipo de hito, cuatro por vuelo. Clave `(version_opdi, id_vuelo, tipo_hito)`. | Estado, recuento de candidatos y, si se selecciona un evento, su `EVENT.id`, tipo original, instante UTC, fuente, versión del algoritmo, contexto y SHA-256 del archivo de origen. |
| `duraciones` | Una fase por vuelo, tres por vuelo. Clave `(version_opdi, id_vuelo, fase)`. | Tipos de hito inicial y final, estado y duración nullable. Los tipos de hito y la clave del vuelo localizan los dos registros de `hitos`. |

`vuelos.id_lote` referencia `lotes`. `hitos` y `duraciones` referencian `vuelos` mediante su clave compuesta. DuckLake carece de restricciones declarativas de unicidad y claves ajenas. El SQL comprueba claves nulas, duplicados, referencias huérfanas, cardinalidades y un único lote activo por ruta y ventana antes del `COMMIT`. [Modelo relacional de OPDI](https://www.opdi.aero/data) · [Restricciones de DuckLake](https://ducklake.select/docs/stable/duckdb/unsupported_features)

### Primera carga y ventanas incrementales

1. Python resuelve las descargas a partir del calendario oficial. Para el piloto usa `flight_list_202609.parquet` y el bloque principal `flight_events_20260917_20260927.parquet`. Incluye los vecinos `flight_events_20260907_20260917.parquet` y `flight_events_20260927_20261007.parquet`. El extremo derecho en el nombre de un bloque de eventos es exclusivo. El último nombre llega al 7 de octubre y el portal anuncia cobertura hasta el 30 de septiembre. La cobertura se toma del portal y se contrasta con los archivos. [Vuelos mensuales](https://www.opdi.aero/flight-list-data.html) · [Bloques de eventos](https://www.opdi.aero/flight-event-data.html)
2. Descarga cada archivo a un temporal, valida que se pueda leer como Parquet y verifica su esquema. Calcula el SHA-256 de los bytes antes de moverlo al almacén de originales. Registra el tipo de fuente, URL, intervalo anunciado, versión, tamaño y SHA-256. Si una URL cambia de contenido, conserva ambas huellas y elige explícitamente la que usará el lote.
3. DuckDB proyecta las columnas necesarias y selecciona los vuelos por `DOF`, `ADEP = 'LEMD'` y `ADES = 'LEBL'`. Normaliza primero los nombres y los tipos del esquema físico. Usa la lista de IDs seleccionados para recuperar candidatos mediante `FLIGHT.id = EVENT.flight_id` en los tres bloques. Mantiene todos los vuelos de la selección incluso si el cruce no devuelve eventos. [Lectura de Parquet en DuckDB](https://duckdb.org/docs/2.0/data/parquet/overview)
4. Asigna cada vuelo exclusivamente a la ventana de su `DOF`. Permite que un hito esté antes o después de esa ventana e incorpora al inventario todos los bloques consultados. Si `first_seen` o `last_seen` indican que la trayectoria rebasa el intervalo de eventos disponible, incorpora los bloques publicados que hagan falta. Ante un fallo de descarga de un bloque anunciado, aborta la carga y permite reintentar. Si la publicación OPDI termina antes de cubrir parte de una trayectoria, registra `fuente_incompleta` para los resultados afectados y evita contarlos como ausencia confirmada.

Las cargas incrementales añaden ventanas contiguas y disjuntas de `DOF` para la ruta, alineadas con los bloques oficiales cuando sea posible. Pueden reutilizar el mismo fichero mensual y bloques vecinos, incluso al cruzar el límite de un mes. Se reejecuta cada ventana cuyo inventario incluya una entrada corregida. Si una corrección cambia el `DOF` de un ID y lo mueve entre ventanas ya publicadas, se detecta el conflicto de propiedad antes de escribir y se sustituyen juntas las ventanas afectadas en una transacción.

### Identidad del lote, repetición y reprocesamiento

`id_lote` es el SHA-256 de un JSON canónico en UTF-8 que contiene ruta, ventana semiabierta, versión OPDI, entradas ordenadas por tipo e intervalo con sus SHA-256, y revisión de reglas. La revisión de reglas identifica los SQL y parámetros efectivos de transformación y cambia cuando cambian. Las horas de descarga y de ejecución quedan fuera de la identidad.

Con el mismo `id_lote` activo, la carga comprueba su huella y termina sin escrituras. Si cambia un insumo o una regla, recalcula la ventana completa en tablas temporales. En la transacción sustituye el conjunto anterior de vuelos **y todos sus hijos**, incluidos los vuelos que desaparecen del resultado, e inserta el nuevo conjunto. Actualiza el lote activo en la misma transacción. Si se reactiva una configuración histórica, reutiliza su fila de `lotes`. Una ventana válida sin vuelos conserva igualmente su lote activo.

La prueba de idempotencia carga dos veces los mismos originales con las mismas reglas. Compara el `id_lote` activo, el ID de snapshot, los recuentos y las filas ordenadas por clave de las cuatro tablas. Una segunda prueba cambia una regla y comprueba que se publica un snapshot nuevo, que cada clave aparece una sola vez y que una ventana vecina conserva sus filas.

## 4. Cálculo y calidad

| Fase | Hito inicial | Hito final |
| --- | --- | --- |
| Tierra antes de despegar | `exit-parking_position` en LEMD | `take-off` |
| Aire | `take-off` | `landing` |
| Tierra tras aterrizar | `landing` | `entry-parking_position` en LEBL |

En OPDI, `take-off` y `landing` provienen de la clasificación de fases de la trayectoria. Los eventos de estacionamiento representan salidas o entradas detectadas al cruzar geometrías de OpenStreetMap con observaciones ADS-B. Son aproximaciones de los extremos en tierra de la demo. Los horarios de calzos programados, los mensajes operativos y los instantes `first_seen` y `last_seen` se quedan fuera del cálculo. Para asociar un candidato de estacionamiento al aeropuerto correspondiente, se verifica su contexto geográfico con `info` cuando identifica el aeródromo y, si hace falta, con las coordenadas y una delimitación versionada del aeropuerto. [Metodología OPDI v0.0.2](https://www.opdi.aero/methodology) · [Cobertura de eventos OPDI](https://www.opdi.aero/data-preview)

Se interpreta `event_time` según el esquema del Parquet y la semántica UTC documentada por OPDI. Si el tipo trae zona, se conserva el instante. Si el esquema trae un timestamp sin zona, se le asigna UTC explícitamente. Se fija UTC en la sesión nativa, se conserva la precisión hasta microsegundos y se comprueba la precisión de origen antes de convertir. El dato de intercambio es un entero de microsegundos desde el *epoch* UTC. La duración en segundos es `(fin_us − inicio_us) / 1 000 000`. Las sumas y diferencias se calculan sobre enteros antes de convertir a segundos y redondear para la vista. Solo se calcula el total desde estacionamiento a estacionamiento si las tres fases son válidas. Debe ser igual a la suma de las tres. [Tiempos de OPDI](https://www.opdi.aero/concepts) · [Tipos temporales de DuckDB](https://duckdb.org/docs/2.0/sql/data_types/timestamp)

### Selección y estados

- Colapsar copias idénticas del mismo ID de evento, incluidas las repetidas entre archivos. Si varias filas comparten ID pero discrepan en campos relevantes, conservar la trazabilidad y marcar los hitos afectados como ambiguos. Los duplicados idénticos de vuelo se colapsan y un `FLIGHT.id` con datos de identificación contradictorios impide confirmar el lote.
- Tras deduplicar, aceptar `take-off` y `landing` si cada tipo tiene un único candidato para ese vuelo. Para estacionamiento, exigir correspondencia con el aeropuerto y, si hay un ancla única, buscar una salida anterior al despegue o una entrada posterior al aterrizaje. Si quedan varios candidatos plausibles para un hito, registrarlo como ambiguo. Si el único candidato geográficamente compatible queda en el lado incorrecto del ancla, guardar su referencia como evidencia con estado `orden_invalido`. La regla evita resolver alternativas por orden de lectura.
- Una fase es `ok` cuando ambos hitos son válidos y el final es estrictamente posterior al inicio. En los demás casos, la duración es `NULL` y se guardan por separado los estados de inicio y fin. El estado de la fase prioriza, en este orden, `fuente_incompleta` si un tramo sin cobertura podría cambiar la selección, `ambiguo` si hay alternativas, `orden_invalido` si se detecta una inversión o coincidencia temporal y `ausente` si falta un extremo en los datos disponibles. Otras fases con extremos válidos siguen siendo consultables.

### Denominadores de cobertura

Para cada ruta y ventana, el denominador es el número de vuelos únicos elegibles en `FLIGHT` **antes de cruzar con `EVENT`**. La cobertura por hito cuenta los vuelos con ese hito válido. La cobertura por fase cuenta los vuelos con esa fase `ok`. La cobertura completa cuenta los vuelos con las tres fases `ok`. Los vuelos con eventos ausentes, ambiguos o cobertura incompleta permanecen en el denominador. Se publican numerador y denominador junto a los recuentos por estado. Si no hay vuelos, el porcentaje es `NULL` y se muestra `0 de 0`.

## 5. DuckLake y publicación

### Confirmación, rollback y consulta histórica

La descarga, el inventario de originales y la preparación de candidatos se hacen antes de publicar. Un único escritor abre una transacción en una conexión de DuckDB, comprueba el lote activo, aplica la sustitución en las cuatro tablas y valida las invariantes. Con `COMMIT`, un cambio de datos publicado se vuelve visible en un snapshot de DuckLake. Ante una excepción se ejecuta `ROLLBACK`. El snapshot visible sigue siendo el anterior y los originales descargados quedan disponibles para reintentar. El registro del lote activo solo cambia si se confirma la transacción. [Transacciones de DuckLake](https://ducklake.select/docs/stable/duckdb/advanced_features/transactions)

Dentro de la transacción se asocia a su commit el `id_lote` y la revisión de transformación con `set_commit_message`. Tras confirmar se obtiene el ID del snapshot producido y se contrasta con `snapshots()`. Para reproducir la comparación tras corregir una regla, se fijan los snapshots anterior y posterior del mismo catálogo, se filtran ambos a la misma ruta y periodo y se comparan por clave las filas y estados, incluidos vuelos o hitos añadidos y retirados. La lectura puede fijar cada conexión con `ATTACH … (SNAPSHOT_VERSION …)` o usar `AT (VERSION => …)` para tablas concretas. Se conservan el catálogo y su almacenamiento, sin expirar snapshots de referencia mientras se necesite reproducirlos. [Metadatos de snapshots](https://ducklake.select/docs/stable/duckdb/usage/snapshots) · [Consultas históricas](https://ducklake.select/docs/stable/duckdb/usage/time_travel) · [Expiración de snapshots](https://ducklake.select/docs/stable/duckdb/maintenance/expire_snapshots)

### Contrato de exportación

El exportador recibe el ID de snapshot y los límites del periodo. Adjunta ese snapshot y lee de él también los lotes activos. Escribe con `COPY` en un directorio temporal, con columnas y tipos explícitos, orden por clave y opciones Parquet fijas. El exportador relee y valida los dos archivos antes de entregar el directorio. Un fallo de exportación deja intactos el snapshot y el conjunto público anterior. [Exportación Parquet en DuckDB](https://duckdb.org/docs/2.0/data/parquet/overview)

| Archivo | Contrato público propuesto |
| --- | --- |
| `vuelos.parquet` | Una fila por vuelo elegible, con identificador opaco como texto, `DOF`, indicativo, ruta y una columna de duración en microsegundos `BIGINT` y otra de estado por fase. Proviene de unir `vuelos` con `duraciones` y proyectar sus tres fases como columnas. |
| `hitos.parquet` | Cuatro filas por vuelo, con el mismo identificador, tipo de hito, estado, instante UTC como `BIGINT` en microsegundos y, si existe, ID de evento como texto, tipo original, fuente, versión del algoritmo y huella del archivo. Permite mostrar el cálculo y auditar sus dos extremos. |
| `manifest.json` | Versión del contrato, ruta, intervalo de `DOF` y semántica UTC, versión OPDI y atribución a EUROCONTROL OPDI y OpenSky Network. Incluye los lotes y reglas, el inventario ordenado de URLs e intervalos con sus SHA-256, el identificador del catálogo y el ID del snapshot, el commit Git de exportación y la versión de DuckDB. Incluye también recuentos y SHA-256 de los Parquet publicados, y los recuentos de cobertura. |

Los IDs de vuelo de la exportación representan la clave compuesta de origen. El manifiesto registra los cuatro tipos de hito y el par que usa cada fase, de modo que la vista resuelve el detalle con `id_vuelo` y `tipo_hito`. Con el mismo catálogo, snapshot, periodo y versión del exportador se deben reproducir el esquema, las filas ordenadas y los recuentos. Las huellas de salida identifican los bytes de una entrega concreta. [Atribución y uso de OPDI](https://www.opdi.aero/about.html)

### Del conjunto local a GitHub Pages

Para el piloto se propone versionar la exportación reducida junto al código web en `web/data/<id_entrega>/`, con el SHA-256 del manifiesto como identificador de entrega. El flujo de GitHub Actions toma esa exportación del checkout, valida las dos huellas, la versión del contrato y los recuentos. Compila Vite con el identificador elegido y empaqueta los tres archivos en `data/<id_entrega>/` dentro del artefacto de Pages. La base de Vite para el sitio de proyecto es `/flight-anatomy/`. El worker, los binarios Wasm y los datos se sirven desde el propio sitio. El navegador abre el manifiesto, registra los Parquet en DuckDB-Wasm y consulta allí las listas, duraciones y evidencias. [Despliegue estático de Vite](https://vite.dev/guide/static-deploy.html#github-pages) · [Flujos de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [DuckDB-Wasm v1.32.0 con Vite](https://github.com/duckdb/duckdb-wasm/blob/v1.32.0/packages/duckdb-wasm/README.md)

El objetivo de 0 €/mes se basa en procesar localmente y publicar en GitHub Pages dentro de las condiciones de GitHub Free para un repositorio público. La demo hace las consultas en el navegador, sin un servicio remoto de cómputo ni de almacenamiento adicional. [Límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

## 6. Pruebas y decisiones pendientes

### Versiones de referencia

La prueba sintética local reportada para el 7 de diciembre de 2026 usó **DuckDB 2.0.1 LTS**, **DuckLake 1.1** y **DuckDB-Wasm 1.32.0**. Son la referencia inicial del MVP. La versión del paquete Wasm y la del motor nativo se registran por separado, junto con la versión del motor embebido que informa el navegador. La prueba sintética cubre compatibilidad local. La validación con OPDI real y con el artefacto servido por Pages sigue pendiente. Python con `uv`, TypeScript, Vite y Plotly.js forman parte del diseño propuesto. Sus versiones concretas se fijarán al implementar el proyecto. [DuckDB 2.0.1 LTS](https://duckdb.org/2026/11/20/announcing-duckdb-201) · [DuckLake 1.1](https://www.ducklake.select/2026/10/21/ducklake-11/) · [DuckDB-Wasm 1.32.0](https://github.com/duckdb/duckdb-wasm/releases/tag/v1.32.0)

### Pruebas de aceptación

| Prueba | Verificación |
| --- | --- |
| Selección y cruce | Un caso sintético sitúa un vuelo justo al inicio de una ventana y un hito en el bloque anterior, y otro al final con un hito en el siguiente. Verificar los dos extremos del intervalo semiabierto y que cada vuelo queda asignado una vez. |
| Cálculo y cobertura | Verificar casos completos, cruce de medianoche en UTC, duplicados exactos y en conflicto, eventos múltiples, ausencias y orden inválido. Comprobar enteros de microsegundos, suma de fases, estados, duraciones nulas y denominador con vuelos sin eventos. Usar una expectativa calculada a mano. |
| Idempotencia, rollback e histórico | Repetir un lote y comparar claves, filas y snapshot. Inyectar un fallo después de borrar y antes de reinsertar, verificar que permanecen las cuatro tablas anteriores y reintentar. Cambiar una regla, verificar el nuevo snapshot y leer de nuevo el anterior para contrastar sus resultados. |
| Paridad nativo–Wasm | Leer en DuckDB nativo y en un navegador el **mismo** par de Parquet exportados. Ejecutar SQL equivalente con orden explícito y contrastar esquema, recuentos, selección de vuelos, estados, `NULL`, IDs de ambos extremos, instantes UTC, duraciones y deltas. Recalcular desde `hitos` los pares válidos y contrastarlos con las duraciones publicadas. Normalizar los `BIGINT` a texto decimal al comparar respuestas serializadas. Contrastarlas también con el snapshot fijado para detectar errores del exportador. |
| Demo publicada | Cargar la web bajo `/flight-anatomy/`, comprobar worker, manifiesto y Parquet, elegir dos vuelos y abrir el detalle de una fase con ratón y teclado. Verificar atribución, signo de las diferencias y tratamiento visible de las fases sin evidencia suficiente. |

### Decisiones que requieren datos del piloto

- Medir por separado la detección de `exit-parking_position` en LEMD y `entry-parking_position` en LEBL. Revisar una muestra de candidatos y ausencias para validar la asociación por aeropuerto y cuantificar los casos ambiguos. Verificar cuántos vuelos cumplen las tres fases antes de elegir el par inicial. La cobertura de tierra es una incógnita del MVP. [Vista preliminar de OPDI](https://www.opdi.aero/data-preview)
- Confirmar el esquema físico, la precisión de los instantes y los tamaños de las entradas y de la proyección pública. Medir tiempos de descarga y consulta con la web servida desde Pages para decidir si el navegador puede cargar los Parquet completos o conviene que los lea por rangos. Registrar qué revisiones, versiones y hashes se usaron en la prueba real.
