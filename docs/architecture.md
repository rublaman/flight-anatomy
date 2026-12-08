# Anatomía de un vuelo

## 1. Contexto, objetivo y alcance del MVP

### Qué quiero construir y qué resuelve

**Anatomía de un vuelo** es un proyecto de portfolio de ingeniería de datos cuyo resultado será una demo pública. El visitante elegirá dos vuelos reales de la misma ruta y verá **en qué fase se concentra la diferencia de duración**, ya sea en tierra antes de despegar, en el aire o en tierra tras aterrizar. Al abrir una fase, podrá consultar los dos hitos que delimitan el tiempo de cada vuelo y comprobar de dónde sale la cifra.

### Por qué hacer este proyecto

La duración total dice cuánto más tardó un vuelo. Descomponerla por fases permite ver dónde se acumuló la diferencia y si un tramo más rápido compensó a otro más lento. Comparar vuelos con el mismo origen, destino y sentido da un marco común. Explicar si influyeron la meteorología, la congestión u otras causas operativas requeriría datos adicionales.

El reto de ingeniería consiste en convertir vuelos y eventos publicados en archivos separados, con distinta periodicidad y cobertura, en un conjunto que se pueda explicar y reproducir. El proyecto demuestra que se puede repetir una carga sin duplicar registros, corregir una regla y comparar sus resultados históricos, y rastrear una cifra publicada hasta los archivos de origen. Cuando la evidencia es parcial, esa limitación aparece en la comparación y se refleja en las métricas de cobertura.

### Cómo llegan los datos de OPDI a la demo

1. **De la aeronave al histórico.** Las aeronaves equipadas con ADS-B emiten por radio datos como posición y velocidad. La red de receptores OpenSky recoge las emisiones y permite reconstruir observaciones de posición, altitud e indicativo. La recepción a baja altura depende de la cobertura local. [Recogida de OpenSky](https://opensky-network.org/about/faq) · [Cobertura de OpenSky](https://opensky-network.org/about/network)
2. **Del histórico a los Parquet de OPDI.** EUROCONTROL agrupa las observaciones por dirección ICAO (`icao24`) e indicativo, divide trayectorias según los huecos temporales y estima qué aeropuertos enlaza cada vuelo. Deriva despegues y aterrizajes de cambios de fase, y detecta pasos por posiciones de estacionamiento mediante geometrías de OpenStreetMap. La v0.0.2 publica `FLIGHT` por mes y `EVENT` en bloques de diez días. Se elige esta fuente porque ofrece un histórico versionado y eventos que se pueden enlazar con el vuelo original. [Datos de OPDI](https://www.opdi.aero/data) · [Metodología v0.0.2](https://www.opdi.aero/methodology) · [Archivos de vuelos](https://www.opdi.aero/flight-list-data.html) · [Archivos de eventos](https://www.opdi.aero/flight-event-data.html)
3. **De los originales a las duraciones.** Python descarga y conserva los archivos con su procedencia y SHA-256. DuckDB selecciona los vuelos por ruta y día de vuelo (`DOF`), cruza `FLIGHT.id` con `EVENT.flight_id` y consulta los bloques vecinos cuando un hito puede quedar fuera de la ventana. Selecciona los hitos válidos y calcula las duraciones entre ellos. Los vuelos con observaciones parciales siguen contando en la cobertura.
4. **De las duraciones al conjunto público.** Cuando una carga confirma cambios, DuckLake registra en un snapshot el estado de `lotes`, `vuelos`, `hitos` y `duraciones`. La exportación lee un snapshot concreto y produce `vuelos.parquet`, `hitos.parquet` y `manifest.json`. El manifiesto enlaza la entrega con las fuentes, las huellas, la revisión del código y el snapshot.
5. **Del conjunto público al visitante.** GitHub Actions valida y empaqueta los datos junto con la interfaz y los publica en GitHub Pages. DuckDB-Wasm consulta la exportación en el navegador. La interfaz muestra qué fase explica la diferencia y abre el detalle de sus hitos.

### Qué aporta cada pieza del stack

| Tecnología | Qué permite conseguir en el proyecto |
| --- | --- |
| Python y `uv` | Orquestar descargas, registrar archivos, lanzar cargas por ventana y reproducir el entorno de ejecución con dependencias fijadas. [Proyectos con uv](https://docs.astral.sh/uv/concepts/projects/layout/) |
| DuckDB nativo y SQL | Leer los Parquet originales directamente y concentrar en reglas SQL revisables el filtrado, la selección de hitos, el cálculo de duraciones y los controles de calidad. [Parquet en DuckDB](https://duckdb.org/docs/2.0/data/parquet/overview) |
| DuckLake con catálogo DuckDB y almacenamiento Parquet | Publicar una carga en una transacción y consultar estados históricos. Permite mostrar qué duraciones cambiaron al corregir una regla y reproducir la exportación desde el snapshot que se eligió. [Consultas históricas en DuckLake](https://ducklake.select/docs/stable/duckdb/usage/time_travel) |
| DuckDB-Wasm | Ejecutar las consultas de la demo sobre los Parquet públicos dentro de un *worker* del navegador. La aplicación puede filtrar vuelos y consultar los hitos bajo demanda. [DuckDB-Wasm v1.32.0](https://github.com/duckdb/duckdb-wasm/tree/v1.32.0) |
| TypeScript y Plotly.js | Gestionar la selección de vuelos, dar forma al detalle y convertir las duraciones en una comparación visual que el visitante puede explorar. [Plotly.js](https://github.com/plotly/plotly.js) |
| Node.js, npm y Vite | Reproducir el entorno de compilación web con su archivo de bloqueo y preparar la aplicación, el *worker* y Wasm como recursos estáticos. [Despliegue estático con Vite](https://vite.dev/guide/static-deploy.html) |
| Git y GitHub | Vincular cada exportación con una revisión del código y conservar el historial del software que produjo las cifras. |
| GitHub Actions y GitHub Pages | Validar la exportación, compilar y publicar juntos el sitio y sus datos. El procesamiento se ejecuta en local y las consultas públicas en el navegador, lo que permite plantear un objetivo de infraestructura de 0 €/mes. [Publicación con GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) |

### Qué significan los campos y las cifras

| Campo o valor | Significado y uso en la demo |
| --- | --- |
| `FLIGHT.id` y `EVENT.flight_id` | Identifican el vuelo observado y enlazan sus eventos. El indicativo (`FLT_ID`) sirve como etiqueta para el visitante. |
| `ADEP`, `ADES` y `DOF` | Identifican los aeropuertos de origen y destino según OPDI y el día en que se observó por primera vez el vuelo. El proyecto los utiliza para seleccionar su sentido y ventana. |
| `EVENT.id`, `type` y `event_time` | Identifican el evento, su clase y su instante en UTC. Se usan para escoger los dos extremos de una fase y mostrar la evidencia que respalda el cálculo. |
| `EVENT.source`, `EVENT.version` y `EVENT.info` | Indican el origen de la trayectoria, la versión del algoritmo que obtuvo el evento y el contexto asociado, como la pista o la posición de estacionamiento cuando está disponible. La versión del algoritmo se registra por separado de la versión de la publicación OPDI. |
| Duración y diferencia | La duración se mide en segundos transcurridos entre los extremos de una fase. La diferencia es `B − A`. Un valor positivo indica que B tardó más en esa fase. Cuando faltan hitos válidos, se conserva la duración `NULL` y su motivo. |

Los dos hitos de estacionamiento son **eventos detectados** en la trayectoria. La cobertura puede variar entre aeropuertos y entre vuelos. Por eso el proyecto mide la proporción de vuelos con hitos válidos sobre todos los vuelos elegibles, incluidos los que llegan a la selección sin eventos. La sección 4 describe las fases en tierra y en el aire y cómo se trata esa incertidumbre. [Conceptos y campos de OPDI](https://www.opdi.aero/concepts) · [Cobertura de eventos de aeropuerto](https://www.opdi.aero/data-preview)

Por ejemplo, con cifras sintéticas, A tarda 12 minutos en tierra antes de despegar, 51 en el aire y 8 en tierra tras aterrizar. B tarda 22, 53 y 7 minutos respectivamente. La diferencia total es de **11 minutos** y se concentra en tierra antes de despegar (`+10 min`). Los `+2 min` en el aire y el `−1 min` tras aterrizar explican el minuto restante. Si la salida de estacionamiento y el despegue de B se situaran a las `09:00` y `09:22` UTC, esos serían los dos instantes que la interfaz mostraría como respaldo de sus 22 minutos.

### Piloto y criterios de aceptación

El piloto cubre Madrid–Barcelona (`LEMD → LEBL`) del 17 al 26 de septiembre de 2026, ambos inclusive. Se fija un sentido para comparar vuelos con los mismos aeropuertos de origen y destino. El periodo coincide con un bloque oficial de eventos y se selecciona por día de vuelo (`DOF`) en el intervalo `[2026-09-17, 2026-09-27)`. [Calendario de eventos OPDI](https://www.opdi.aero/flight-event-data.html)

El visitante elige dos vuelos por fecha e indicativo. Plotly.js muestra las duraciones de cada fase y su diferencia con signo (`B − A`). Al pulsar una fase, la demo muestra sus dos hitos para cada vuelo, con tipo, hora UTC y referencia al evento OPDI. Si los dos vuelos tienen las tres fases válidas, se destaca la fase cuya diferencia más contribuye en la dirección del total, o se muestran los empates. Si el total es cero se muestran las compensaciones. Con datos parciales se pueden comparar las fases válidas en ambos vuelos y se indica por qué faltan las demás. El detalle también se puede abrir con teclado desde la tabla de fases.

El MVP se considera terminado cuando hay al menos dos vuelos reales del piloto con las tres fases válidas, la comparación y el detalle se pueden recorrer en GitHub Pages, y el manifiesto permite rastrear el origen de cada resultado. También deben pasar las comprobaciones de idempotencia, comparación histórica y paridad entre motores de la sección 6. La ampliación procesa Madrid–Barcelona y Barcelona–Madrid a lo largo de un año objetivo. El visitante elige un sentido y compara vuelos de ese mismo sentido. El objetivo de infraestructura es de 0 €/mes.

## 2. Arquitectura de extremo a extremo

```mermaid
flowchart TD
    OPDI["EUROCONTROL OPDI v0.0.2<br/>FLIGHT mensual · EVENT por bloques de diez días"]

    subgraph ACQUISITION["Descarga local · Python con uv"]
        PLAN["Planificar ventanas y bloques vecinos desde el inventario"]
        DOWNLOAD["Descargar a temporal y reutilizar originales verificados"]
        VERIFY["Validar Parquet, esquema, tamaño y SHA-256"]
        RAW["data/raw/<br/>originales por versión y SHA-256"]
        RETRY["Registrar error y reintentar la ventana"]
    end

    subgraph PROCESS["Transformación local · DuckDB nativo y SQL"]
        FILTER["Seleccionar FLIGHT por DOF y ruta dirigida"]
        JOIN["Filtrar EVENT y cruzar FLIGHT.id con EVENT.flight_id"]
        RULES["Reglas SQL y delimitaciones de aeropuertos versionadas"]
        PHASES["Resolver hitos, calcular duraciones y medir cobertura"]
        TX["Comprobar lote activo, aplicar cambios y validar invariantes"]
        ROLLBACK["ROLLBACK si falla una validación de la transacción"]
    end

    subgraph LAKE["DuckLake local · tablas versionadas"]
        CAT["data/lake/catalog.duckdb<br/>metadatos de tablas y snapshots"]
        STORE["data/lake/parquet/<br/>datos de lotes, vuelos, hitos y duraciones"]
    end

    subgraph DELIVERY["Exportación local · DuckDB nativo"]
        SNAPSHOT["Fijar snapshot, ruta y periodo"]
        EXPORT["Proyectar, escribir y releer los dos Parquet"]
        MANIFEST["Emitir manifest.json con fuentes, snapshot, recuentos y huellas"]
    end

    subgraph GITHUB["Entrega estática · GitHub"]
        REPO["Repositorio GitHub<br/>código, lockfiles y exportaciones aprobadas"]
        CI["GitHub Actions<br/>checkout, dependencias fijadas y comprobaciones de contrato y paridad"]
        BUILD["Vite con Node.js<br/>compilar y empaquetar sitio, worker, Wasm y datos"]
        ARTIFACT["Artefacto de Pages<br/>actions/upload-pages-artifact"]
        PAGES["GitHub Pages<br/>actions/deploy-pages publica el sitio y sus datos"]
    end

    subgraph CLIENT["Navegador"]
        APP["TypeScript<br/>cargar manifiesto y seleccionar ruta, fechas y vuelos"]
        WASM["DuckDB-Wasm en un worker<br/>consultar vuelos.parquet y abrir hitos.parquet al pedir detalle"]
        UI["Plotly.js y tabla accesible<br/>comparar fases, mostrar deltas e inspeccionar los hitos"]
    end

    OPDI --> PLAN --> DOWNLOAD --> VERIFY --> RAW
    VERIFY -->|"Fallo de descarga o validación"| RETRY
    RAW --> FILTER --> JOIN --> PHASES --> TX
    RAW -->|"Bloques EVENT con contexto"| JOIN
    RULES --> PHASES
    TX -->|"Fallo"| ROLLBACK
    TX -->|"COMMIT por ventana"| CAT
    CAT --- STORE
    CAT --> SNAPSHOT --> EXPORT
    STORE --> EXPORT
    EXPORT --> MANIFEST --> REPO --> CI --> BUILD --> ARTIFACT --> PAGES
    PAGES -->|"Web y manifiestos"| APP
    PAGES -->|"Binarios Wasm y archivos públicos"| WASM
    APP <-->|"Consultas y resultados"| WASM
    APP <-->|"Selección, comparación y detalle"| UI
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
3. DuckDB proyecta las columnas necesarias y selecciona los vuelos por `DOF` y los pares `ADEP` y `ADES` configurados. El piloto utiliza `ADEP = 'LEMD'` y `ADES = 'LEBL'`. Normaliza primero los nombres y los tipos del esquema físico. Usa la lista de IDs seleccionados para recuperar candidatos mediante `FLIGHT.id = EVENT.flight_id` en el bloque y sus vecinos. Mantiene todos los vuelos de la selección incluso si el cruce no devuelve eventos. [Lectura de Parquet en DuckDB](https://duckdb.org/docs/2.0/data/parquet/overview)
4. Asigna cada vuelo exclusivamente a la ventana de su `DOF`. Permite que un hito esté antes o después de esa ventana e incorpora al inventario todos los bloques consultados. Si `first_seen` o `last_seen` indican que la trayectoria rebasa el intervalo de eventos disponible, incorpora los bloques publicados que hagan falta. Ante un fallo de descarga de un bloque anunciado, aborta la carga y permite reintentar. Si la publicación OPDI termina antes de cubrir parte de una trayectoria, registra `fuente_incompleta` para los resultados afectados y evita contarlos como ausencia confirmada.

Las cargas incrementales añaden ventanas contiguas y disjuntas de `DOF` para la ruta, alineadas con los bloques oficiales cuando sea posible. Pueden reutilizar el mismo fichero mensual y bloques vecinos, incluso al cruzar el límite de un mes. Se reejecuta cada ventana cuyo inventario incluya una entrada corregida. Si una corrección cambia el `DOF` de un ID y lo mueve entre ventanas ya publicadas, se detecta el conflicto de propiedad antes de escribir y se sustituyen juntas las ventanas afectadas en una transacción.

### Carga histórica y volumetría

La ampliación procesa las rutas dirigidas `LEMD → LEBL` y `LEBL → LEMD` con los mismos originales. El objetivo anual abarca `[2025-10-01, 2026-10-01)`. El primer tramo continuo propuesto es `[2025-11-01, 2026-10-01)`, con 334 días. La disponibilidad de sus 46 archivos se comprobó por HTTP el 7 de diciembre de 2026. [Inventario oficial de vuelos](https://www.opdi.aero/flight-list-data.html) · [Inventario oficial de eventos](https://www.opdi.aero/flight-event-data.html)

| Alcance | Parquet `FLIGHT` | Parquet `EVENT` con vecinos | Ventanas de `DOF` por sentido | Tamaño anunciado de originales |
| --- | ---: | ---: | ---: | ---: |
| Piloto de diez días, un sentido | 1 | 3 | 1 | 1,15 GiB en 4 archivos |
| Primer tramo de 334 días, ambos sentidos | 11 | 35 | 34 | 13,06 GiB en 46 archivos |
| Objetivo de 365 días, ambos sentidos | 12 | 39 | 38 | 14,03 GiB en 50 archivos accesibles, más un archivo pendiente |

Los tamaños suman `Content-Length` para cada URL única. El tramo continuo representa unas 11,3 veces el tamaño de entrada del piloto. La consulta de cabeceras no valida el contenido ni cuenta filas. El bloque `flight_events_20251002_20251012.parquet` figuraba en el inventario, pero devolvió HTTP 404 tanto a `HEAD` como a un `GET` con `Range`. El periodo anual se podrá publicar cuando se recupere y valide ese bloque y se completen sus ventanas dependientes. El catálogo conserva los límites y la cobertura real de cada carga. [Bloque listado por OPDI](https://www.eurocontrol.int/performance/data/download/OPDI/v002/flight_events/flight_events_20251002_20251012.parquet)

Cada ventana de carga es la intersección del bloque oficial con el intervalo histórico. Esto acota la selección por `DOF`, mientras los bloques vecinos siguen disponibles para resolver hitos. El primer tramo tiene hasta 68 lotes activos, uno por ventana y sentido, y el año objetivo hasta 76. El lote del piloto mantiene su ventana original cuando se incorpora el histórico. El bloque de eventos que termina nominalmente el 7 de octubre se usa hasta el fin de cobertura anunciada por OPDI, el 30 de septiembre. [Límites de los bloques de eventos](https://www.opdi.aero/flight-event-data.html)

Para reducir lecturas repetidas, la orquestación genera primero los IDs elegibles de ambos sentidos por `DOF`. Durante una ejecución histórica, DuckDB filtra cada bloque `EVENT` contra esa selección y guarda candidatos temporales que comparten las ventanas y sentidos dependientes. Se purgan los candidatos temporales al acabar las ventanas que los consumen. Cada transacción conserva la unidad de ruta y ventana. Tras una interrupción, los lotes confirmados sirven de punto de reanudación. Los originales verificados permiten rehacer los candidatos pendientes.

Si quedan `N` vuelos elegibles, el modelo materializa `N` vuelos, `4N` resultados de hitos y `3N` duraciones, además de `lotes`. La exportación de una ruta con `n` vuelos contiene `n` filas de vuelos y `4n` filas de hitos. El primer perfilado debe registrar filas de Parquet leídas, candidatos tras el cruce, `N` por sentido y mes, cobertura de estacionamiento, tiempo por etapa y picos de disco y memoria. Se propone comenzar con 25 GiB libres para originales, temporales, DuckLake y exportación, y ajustar esa reserva con el pico observado y el espacio necesario para conservar snapshots.

### Identidad del lote, repetición y reprocesamiento

`id_lote` es el SHA-256 de un JSON canónico en UTF-8 que contiene ruta, ventana semiabierta, versión OPDI, entradas ordenadas por tipo e intervalo con sus SHA-256, y revisión de reglas. La revisión de reglas identifica los SQL y parámetros efectivos de transformación y cambia cuando cambian. Las horas de descarga y de ejecución quedan fuera de la identidad.

Con el mismo `id_lote` activo, la carga comprueba su huella y termina sin escrituras. Si cambia un insumo o una regla, recalcula la ventana completa en tablas temporales. En la transacción sustituye el conjunto anterior de vuelos **y todos sus hijos**, incluidos los vuelos que desaparecen del resultado, e inserta el nuevo conjunto. Actualiza el lote activo en la misma transacción. Si se reactiva una configuración histórica, reutiliza su fila de `lotes`. Una ventana válida sin vuelos conserva igualmente su lote activo.

La prueba de idempotencia carga dos veces los mismos originales con las mismas reglas. Compara el `id_lote` activo, el ID de snapshot, los recuentos y las filas ordenadas por clave de las cuatro tablas. Una segunda prueba cambia una regla y comprueba que se publica un snapshot nuevo, que cada clave aparece una sola vez y que una ventana vecina conserva sus filas.

## 4. Cálculo y calidad

| Fase | Hito inicial | Hito final |
| --- | --- | --- |
| Tierra antes de despegar | `exit-parking_position` en el aeropuerto de origen | `take-off` |
| Aire | `take-off` | `landing` |
| Tierra tras aterrizar | `landing` | `entry-parking_position` en el aeropuerto de destino |

En OPDI, `take-off` y `landing` provienen de la clasificación de fases de la trayectoria. Los eventos de estacionamiento representan salidas o entradas detectadas al cruzar geometrías de OpenStreetMap con observaciones ADS-B. Son aproximaciones de los extremos en tierra de la demo. Los horarios de calzos programados, los mensajes operativos y los instantes `first_seen` y `last_seen` se quedan fuera del cálculo. Para asociar un candidato de estacionamiento al aeropuerto correspondiente, se verifica su contexto geográfico con `info` cuando identifica el aeródromo y, si hace falta, con las coordenadas y una delimitación versionada del aeropuerto. [Metodología OPDI v0.0.2](https://www.opdi.aero/methodology) · [Cobertura de eventos OPDI](https://www.opdi.aero/data-preview)

Se interpreta `event_time` según el esquema del Parquet y la semántica UTC documentada por OPDI. Si el tipo trae zona, se conserva el instante. Si el esquema trae un timestamp sin zona, se le asigna UTC explícitamente. Se fija UTC en la sesión nativa, se conserva la precisión hasta microsegundos y se comprueba la precisión de origen antes de convertir. El dato de intercambio es un entero de microsegundos desde el *epoch* UTC. La duración en segundos es `(fin_us − inicio_us) / 1 000 000`. Las sumas y diferencias se calculan sobre enteros antes de convertir a segundos y redondear para la vista. Solo se calcula el total desde estacionamiento a estacionamiento si las tres fases son válidas. Debe ser igual a la suma de las tres. [Tiempos de OPDI](https://www.opdi.aero/concepts) · [Tipos temporales de DuckDB](https://duckdb.org/docs/2.0/sql/data_types/timestamp)

### Fases del avión en tierra

La operación en tierra abarca la preparación en el aeropuerto de origen, los movimientos hasta el despegue, los movimientos desde el aterrizaje y la asistencia en la posición de destino. El MVP mide los dos intervalos que puede delimitar con sus cuatro hitos. La tabla describe la secuencia habitual. Algunas operaciones, como el retroceso remolcado o el deshielo, dependen de la posición, el aeropuerto y las condiciones del vuelo. [Fases e hitos conceptuales de OPDI](https://www.opdi.aero/concepts) · [Secuencia operativa de EUROCONTROL A-CDM](https://www.eurocontrol.int/sites/default/files/2025-01/eurocontrol-specification-for-acdm.pdf#page=23)

| Etapa | Qué ocurre | Evidencia y alcance en el proyecto |
| --- | --- | --- |
| Preparación en origen | La aeronave permanece estacionada durante las tareas de asistencia. Pueden incluir limpieza, repostaje, carga, embarque y cierre de puertas. | Fuera del intervalo del MVP. Medir cada tarea requiere hitos de asistencia en tierra del aeropuerto o de la aerolínea. |
| Salida de posición y *pushback* | El avión inicia la salida, con retroceso asistido por tractor cuando la posición lo requiere, o inicia el rodaje directamente. | `exit-parking_position` marca el cruce al salir de la geometría de estacionamiento. La salida operativa y la duración del retroceso requieren evidencia adicional. Parte de la maniobra puede preceder al cruce detectado. |
| Rodaje de salida | El avión se mueve por la plataforma y las calles de rodaje hacia la pista. | `entry-taxiway` y `exit-taxiway` ayudan a reconstruir el paso por calles identificadas. Con una entrada en pista válida, se puede medir el tiempo desde la salida detectada de posición hasta esa entrada. |
| Espera antes de entrar en pista | Puede haber paradas en puntos de espera o en la secuencia de salida. | La espera dentro del intervalo queda incluida en su duración. Separarla del movimiento requiere una trayectoria de superficie con resolución suficiente o hitos operativos adicionales. |
| Deshielo, si aplica | Puede hacerse en la posición o en una zona remota durante la salida. | La parte que ocurre entre los extremos medidos queda incluida en el agregado. Para medir inicio y fin hacen falta registros del servicio. |
| Entrada en pista, alineación y carrera de despegue | El avión entra en pista, se alinea y acelera hasta despegar. Puede permanecer un tiempo alineado antes de iniciar la carrera. | `entry-runway` y `take-off` permiten estimar el tiempo desde la entrada en pista hasta el despegue detectado. El comienzo de la carrera requiere un hito adicional para separar la espera y la aceleración. |
| Toma de contacto, frenado y salida de pista | Tras tocar tierra, la aeronave desacelera y abandona la pista por una salida. | `landing` es la estimación de aterrizaje de OPDI. Un `exit-runway` asociado a la pista de llegada permite estimar el tiempo desde ese instante hasta el cruce de salida. |
| Rodaje de llegada | El avión circula por las calles de rodaje y la plataforma hacia su posición. Puede esperar a que quede disponible. | Con `exit-runway` y `entry-parking_position` válidos se puede estimar el intervalo desde que abandona la pista hasta que entra en la geometría de estacionamiento. Los eventos de calles ayudan a describir el recorrido. |
| Entrada y estacionamiento final | El avión maniobra dentro de la posición hasta detenerse en el punto asignado. | `entry-parking_position` cierra la medición del MVP al cruzar el límite de la geometría. La detención final y la llegada operativa a posición pueden producirse después. |
| Asistencia tras estacionar | Pueden comenzar la apertura de puertas, el desembarque y la descarga de equipaje. La preparación del siguiente vuelo forma parte de la rotación en tierra. | Fuera del intervalo del MVP. Los tiempos de cada actividad requieren registros de asistencia. Medir toda la rotación requiere enlazar la llegada con la siguiente salida de la aeronave. |

OPDI v0.0.2 publica los cruces de pista, calles de rodaje y posiciones de estacionamiento a partir de observaciones ADS-B y geometrías de OpenStreetMap. Su disponibilidad depende de la cobertura de ambas fuentes. Para las estadísticas operativas de EUROCONTROL, *taxi-out* es `ATOT − AOBT` (despegue real menos salida real de posición) y *taxi-in* es `AIBT − ALDT` (llegada real a posición menos aterrizaje real). Esas horas operativas se obtienen de registros de aerolíneas o de sistemas locales según el contexto. Las horas programadas de salida y llegada a posición (`SOBT` y `SIBT`) son referencias de horario. La demo conserva las etiquetas «Tierra antes de despegar» y «Tierra tras aterrizar» junto con el tipo exacto de evento detectado. [Metodología OPDI v0.0.2](https://www.opdi.aero/methodology) · [Cobertura de eventos de aeropuerto](https://www.opdi.aero/data-preview) · [Tiempos de rodaje de EUROCONTROL](https://www.eurocontrol.int/publication/taxi-times-winter-2025-2026) · [Especificación A-CDM](https://www.eurocontrol.int/publication/eurocontrol-specification-airport-collaborative-decision-making-cdm)

### Fases del avión en el aire

El MVP mide el tramo aéreo entre `take-off` y `landing`, los dos instantes que OPDI estima a partir de los cambios de fase de la trayectoria. Para ampliar el detalle, `top-of-climb` y `top-of-descent` permiten dividir ese intervalo en tres tramos cuando ambos hitos son válidos. La secuencia operativa incluye también etapas más finas, como el ascenso inicial y la aproximación final. [Conceptos de OPDI](https://www.opdi.aero/concepts) · [Fases de ascenso y aproximación de EUROCONTROL](https://avenir-catalogue.eurocontrol.int/lto.html)

| Etapa | Qué ocurre | Evidencia y alcance con OPDI v0.0.2 |
| --- | --- | --- |
| Despegue y ascenso inicial | La aeronave deja la pista y gana altura durante la salida. | `take-off` marca el comienzo estimado del tramo aéreo. Para separar el ascenso inicial hace falta un límite definido y validado. Los cruces de niveles de vuelo publicados por OPDI pueden servir como referencias de altitud. |
| Ascenso hacia crucero | La aeronave sube hasta alcanzar el primer tramo de crucero. Puede nivelarse temporalmente en el camino. | `take-off → top-of-climb` permite medir el ascenso completo, incluido el inicial. `top-of-climb` marca el comienzo del primer crucero detectado. |
| Crucero y cambios de nivel | La aeronave avanza en ruta y puede cambiar de nivel durante el recorrido. | `top-of-climb → top-of-descent` mide el tiempo entre el inicio del primer crucero y el final del último. `level-start` y `level-end` aportan información sobre tramos nivelados, que también pueden aparecer en otras etapas. |
| Descenso en ruta | La aeronave deja el último nivel de crucero y desciende hacia el área de llegada. | `top-of-descent` marca el fin del último crucero detectado. La separación entre descenso en ruta y llegada requiere un hito adicional de la trayectoria o del procedimiento. |
| Llegada y aproximación inicial | La aeronave se incorpora a la secuencia de llegada y se dirige hacia la aproximación final. | Queda incluida en `top-of-descent → landing`. Para cronometrarla por separado se necesita identificar el comienzo y el final de la aproximación con referencias contrastadas. |
| Aproximación final y toma de contacto | La aeronave sigue el tramo final hacia la pista hasta aterrizar. | `landing` cierra la fase aérea y abre la fase en tierra del MVP. Para aislar la aproximación final hace falta identificar su inicio. |

La tabla usa los tipos de evento que la metodología declara para la v0.0.2. Una espera en vuelo o una aproximación frustrada pueden añadir maniobras a la secuencia. Para medirlas hace falta verificar su inicio y su fin en la trayectoria o en registros operativos. En vuelos cortos o con observaciones incompletas, si faltan hitos de crucero válidos se mantiene la duración `take-off → landing` cuando sus extremos son válidos. [Metodología de eventos OPDI v0.0.2](https://www.opdi.aero/methodology) · [Segmentos de aproximación de la OACI](https://www.icao.int/APAC/APAC-FPP/Pans-Ops-Procedure-Design-Initial-Course)

### Ampliación del detalle tras el piloto

La línea temporal puede mostrar la secuencia completa, desde la preparación hasta la asistencia tras estacionar. Cada duración adicional necesita dos hitos válidos y un significado que se pueda explicar al usuario. Después de validar las tres fases del piloto con vuelos reales, se puede probar el desglose con los eventos adicionales de OPDI y mantener las tres duraciones principales como resumen. [Fases e hitos de OPDI](https://www.opdi.aero/concepts)

| Fase principal | Desglose inicial | Hitos adicionales y condición |
| --- | --- | --- |
| Tierra antes de despegar | Salida de posición a entrada en pista, y entrada en pista a despegue | `entry-runway` entre `exit-parking_position` y `take-off`. Verificar con el contexto y las coordenadas que el cruce corresponde a la pista usada para despegar. |
| Aire | Ascenso, tramo entre el inicio del primer crucero y el fin del último, y descenso hasta aterrizar | `take-off < top-of-climb < top-of-descent < landing`. El tramo central puede contener cambios de nivel. Separar la aproximación requiere definir y validar un hito adicional. |
| Tierra tras aterrizar | Aterrizaje a salida de pista, y salida de pista a entrada en posición | `exit-runway` entre `landing` y `entry-parking_position`. Verificar que la salida corresponde a la pista de aterrizaje. |

OPDI v0.0.2 documenta esos tipos de evento. Su presencia y consistencia en los vuelos del piloto requieren verificación con los Parquet. El embarque, el inicio y fin del *pushback*, el deshielo y la asistencia en posición se pueden describir en la línea temporal. Para cronometrarlos hacen falta registros adicionales de la aerolínea o del aeropuerto que se puedan asociar al vuelo. Las operaciones de asistencia pueden solaparse y se presentan aparte del total del vuelo. [Metodología OPDI v0.0.2](https://www.opdi.aero/methodology) · [Especificación EUROCONTROL A-CDM](https://www.eurocontrol.int/publication/eurocontrol-specification-airport-collaborative-decision-making-cdm)

Para cada subtramo se conserva la referencia a sus dos extremos y su estado. Si falta un extremo o hay candidatos ambiguos, la interfaz muestra «Sin evidencia suficiente» y conserva el agregado cuando sea válido. Se compara un subtramo entre dos vuelos cuando ambos tienen la misma definición y una duración válida. Cuando el desglose de una fase está completo, los subtramos deben cubrirla sin huecos ni solapamientos y sumar exactamente su duración en microsegundos.

Antes de publicar el detalle se mide su cobertura por fase y sentido sobre todos los vuelos elegibles, y se registra además cuántos de los vuelos con la fase principal válida admiten el desglose. Se comprueba la paridad entre DuckDB nativo y DuckDB-Wasm con los mismos archivos. Al incorporar el detalle al conjunto público, se versionan el contrato de exportación y sus reglas, con el snapshot y la procedencia en el manifiesto.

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

El exportador recibe el ID de snapshot, la ruta y los límites del periodo. Adjunta ese snapshot y lee de él también los lotes activos. Comprueba que sus ventanas cubren el periodo solicitado y comparten la revisión de reglas de la entrega. Escribe con `COPY` en un directorio temporal, con columnas y tipos explícitos, orden por clave y opciones Parquet fijas. El exportador relee y valida los dos archivos antes de entregar el directorio. Un fallo de exportación deja intactos el snapshot y el conjunto público anterior. [Exportación Parquet en DuckDB](https://duckdb.org/docs/2.0/data/parquet/overview)

| Archivo | Contrato público propuesto |
| --- | --- |
| `vuelos.parquet` | Una fila por vuelo elegible, con identificador opaco como texto, `DOF`, indicativo, ruta y una columna de duración en microsegundos `BIGINT` y otra de estado por fase. Proviene de unir `vuelos` con `duraciones` y proyectar sus tres fases como columnas. |
| `hitos.parquet` | Cuatro filas por vuelo, con el mismo identificador, tipo de hito, estado, instante UTC como `BIGINT` en microsegundos y, si existe, ID de evento como texto, tipo original, fuente, versión del algoritmo y huella del archivo. Permite mostrar el cálculo y auditar sus dos extremos. |
| `manifest.json` | Versión del contrato, ruta, intervalo de `DOF` y semántica UTC, versión OPDI y atribución a EUROCONTROL OPDI y OpenSky Network. Incluye los lotes y reglas, el inventario ordenado de URLs e intervalos con sus SHA-256, el identificador del catálogo y el ID del snapshot, el commit Git de exportación y la versión de DuckDB. Incluye también recuentos y SHA-256 de los Parquet publicados, y los recuentos de cobertura. |

Los IDs de vuelo de la exportación representan la clave compuesta de origen. El manifiesto registra los cuatro tipos de hito y el par que usa cada fase, de modo que la vista resuelve el detalle con `id_vuelo` y `tipo_hito`. Con el mismo catálogo, snapshot, periodo y versión del exportador se deben reproducir el esquema, las filas ordenadas y los recuentos. Las huellas de salida identifican los bytes de una entrega concreta. [Atribución y uso de OPDI](https://www.opdi.aero/about.html)

### Del conjunto local a GitHub Pages

Para el piloto se propone versionar la exportación reducida junto al código web en `web/data/<id_entrega>/`, con el SHA-256 del manifiesto como identificador de entrega. El flujo de GitHub Actions toma esa exportación del checkout, valida las dos huellas, la versión del contrato y los recuentos. Compila Vite con el identificador elegido y empaqueta los tres archivos en `data/<id_entrega>/` dentro del artefacto de Pages. La base de Vite para el sitio de proyecto es `/flight-anatomy/`. El worker, los binarios Wasm y los datos se sirven desde el propio sitio. El navegador abre el manifiesto, registra los Parquet en DuckDB-Wasm y consulta allí las listas, duraciones y evidencias. [Despliegue estático de Vite](https://vite.dev/guide/static-deploy.html#github-pages) · [Flujos de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [DuckDB-Wasm v1.32.0 con Vite](https://github.com/duckdb/duckdb-wasm/blob/v1.32.0/packages/duckdb-wasm/README.md)

Para el histórico, Actions empaqueta una entrega por sentido, ambas desde el mismo snapshot. La aplicación conoce los IDs de entrega habilitados y el navegador abre la del sentido elegido. Se consulta `vuelos.parquet` para seleccionar y comparar vuelos, y se abre `hitos.parquet` al solicitar evidencia. Como presupuesto inicial, cada entrega apunta a un máximo de 5 MiB para `vuelos.parquet` y 20 MiB para `hitos.parquet`. Si se supera el presupuesto o la prueba de navegador revela un cuello de botella, el exportador puede ofrecer periodos más cortos con el mismo contrato de tres archivos y rutas fechadas. Los originales y los Parquet internos del catálogo permanecen en local. [Límites de archivos en GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)

El objetivo de 0 €/mes se basa en procesar localmente y publicar en GitHub Pages dentro de las condiciones de GitHub Free para un repositorio público. La demo hace las consultas en el navegador, sin un servicio remoto de cómputo ni de almacenamiento adicional. [Límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

## 6. Pruebas y decisiones pendientes

### Versiones de referencia

La prueba sintética local reportada para el 7 de diciembre de 2026 usó **DuckDB 2.0.1 LTS**, **DuckLake 1.1** y **DuckDB-Wasm 1.32.0**. Son la referencia inicial del MVP. La versión del paquete Wasm y la del motor nativo se registran por separado, junto con la versión del motor embebido que informa el navegador. La paridad con una exportación de OPDI real y la validación del artefacto servido por Pages siguen pendientes. La ingesta usa Python 3.13 con `uv`. Las versiones de TypeScript, Vite y Plotly.js se fijarán al implementar la interfaz. [DuckDB 2.0.1 LTS](https://duckdb.org/2026/11/20/announcing-duckdb-201) · [DuckLake 1.1](https://www.ducklake.select/2026/10/21/ducklake-11/) · [DuckDB-Wasm 1.32.0](https://github.com/duckdb/duckdb-wasm/releases/tag/v1.32.0)

### Ingesta y primer perfil con OPDI real

Desde la raíz, con Python 3.13 y `uv`:

```powershell
uv sync --locked --no-python-downloads
uv run --locked --no-python-downloads python -m flight_anatomy.pilot
uv run --locked --no-python-downloads python -m unittest discover -s tests -v
```

La primera ejecución descarga los cuatro Parquet del piloto (1,15 GiB) y los guarda en `data/raw/v0.0.2/<nombre>/<sha256>.parquet`. Cada ejecución verifica el esquema y el SHA-256 de los originales que reutiliza y deja el inventario y los recuentos en `data/pilot/perfil.json`. En los archivos descargados, `DOF` y `event_time` son texto y los instantes de `EVENT` tienen precisión de segundos. El SQL conserva el denominador de `FLIGHT` y cuenta la presencia de cada tipo en los tres bloques de `EVENT`. Estos recuentos miden candidatos por tipo antes de aplicar la asociación geográfica y la validación temporal.

El 8 de diciembre de 2026, con DuckDB 2.0.1, los **156 vuelos elegibles** de `LEMD → LEBL` en `[2026-09-17, 2026-09-27)` tenían al menos un evento. Los cuatro tipos existen en los Parquet consultados. El cruce por ID dio los siguientes resultados para la ruta. [Inventario FLIGHT](https://www.opdi.aero/flight-list-data.html) · [Inventario EVENT](https://www.opdi.aero/flight-event-data.html)

| Tipo de hito | Vuelos con candidatos |
| --- | ---: |
| Salida de estacionamiento de vuelos que salen de LEMD (`exit-parking_position`) | 0 de 156 |
| Despegue (`take-off`) | 0 de 156 |
| Aterrizaje (`landing`) | 3 de 156 |
| Entrada en estacionamiento de vuelos que llegan a LEBL (`entry-parking_position`) | 0 de 156 |

Ningún vuelo reúne los cuatro tipos. Esta ventana no cumple el requisito de dos vuelos completos con las definiciones de la sección 4. El SHA-256 de `perfil.json` fue `81327363c011a13e83b4fd67abd3068373fb8d1bcc36b156cfde5e0c2ec49419` tanto en la primera ejecución como al reutilizar los originales.

### Pruebas de aceptación

| Prueba | Verificación |
| --- | --- |
| Selección y cruce | Un caso sintético sitúa un vuelo justo al inicio de una ventana y un hito en el bloque anterior, y otro al final con un hito en el siguiente. Verificar los dos extremos del intervalo semiabierto y que cada vuelo queda asignado una vez. |
| Cálculo y cobertura | Verificar casos completos, cruce de medianoche en UTC, duplicados exactos y en conflicto, eventos múltiples, ausencias y orden inválido. Comprobar enteros de microsegundos, suma de fases, estados, duraciones nulas y denominador con vuelos sin eventos. Usar una expectativa calculada a mano. |
| Idempotencia, rollback e histórico | Repetir un lote y comparar claves, filas y snapshot. Inyectar un fallo después de borrar y antes de reinsertar, verificar que permanecen las cuatro tablas anteriores y reintentar. Cambiar una regla, verificar el nuevo snapshot y leer de nuevo el anterior para contrastar sus resultados. |
| Paridad nativo–Wasm | Leer en DuckDB nativo y en un navegador el **mismo** par de Parquet exportados. Ejecutar SQL equivalente con orden explícito y contrastar esquema, recuentos, selección de vuelos, estados, `NULL`, IDs de ambos extremos, instantes UTC, duraciones y deltas. Recalcular desde `hitos` los pares válidos y contrastarlos con las duraciones publicadas. Normalizar los `BIGINT` a texto decimal al comparar respuestas serializadas. Contrastarlas también con el snapshot fijado para detectar errores del exportador. |
| Demo publicada | Cargar la web bajo `/flight-anatomy/`, comprobar worker, manifiesto y Parquet, elegir dos vuelos y abrir el detalle de una fase con ratón y teclado. Verificar atribución, signo de las diferencias y tratamiento visible de las fases sin evidencia suficiente. |
| Histórico y reanudación | Cargar el tramo continuo, interrumpir entre dos ventanas y reanudar. Verificar continuidad de `DOF`, tamaños y recuentos por mes y sentido, cobertura en ambos aeropuertos, y que los lotes ya confirmados mantienen su snapshot. Medir carga inicial y apertura del detalle con caché fría para las entregas históricas publicadas. |

### Decisiones que requieren datos del piloto

- Resolver la falta de candidatos antes de elegir el par inicial. Cuando haya candidatos de estacionamiento para la ruta, revisar muestras para validar la asociación por aeropuerto y cuantificar los casos ambiguos. [Vista preliminar de OPDI](https://www.opdi.aero/data-preview)
- Si se incorpora el desglose, revisar trayectorias con varias entradas o salidas de pista y vuelos en los que no se identifique un crucero. Aplicar las comprobaciones de cobertura, suma y paridad descritas en la sección 4. [Metodología de eventos de OPDI](https://www.opdi.aero/methodology)
- Confirmar el contrato y el tamaño de la proyección pública. Medir tiempos de descarga y consulta con la web servida desde Pages para decidir si el navegador puede cargar los Parquet completos o conviene que los lea por rangos. Registrar las revisiones, versiones y hashes de la exportación.
