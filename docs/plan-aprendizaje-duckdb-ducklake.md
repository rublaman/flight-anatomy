# Plan para aprender DuckDB y DuckLake en Anatomía de un vuelo

**Propuesta de rediseño web** · Revisión de la web de `e507faa` y de las prácticas de `e490392`.

[Fases y aceptación](#secuencia-de-trabajo-y-aceptación) · [Origen de los datos](#seguir-los-105-minutos) · [Navegación](#qué-dejar-a-la-vista) · [Mapa de la web](#qué-conservar-y-dónde-ampliar) · [Diagramas](#teoría-y-diagramas-que-conviene-añadir) · [Bocetos](#diseño-de-las-prácticas-dinámicas) · [Verificación](#evidencia-de-esta-revisión)

El [análisis de las ocho lecturas](analisis-fuentes-duckdb-ducklake.md) justifica las decisiones técnicas. Las [16 fichas de práctica](practicas-duckdb-ducklake.md) detallan muestras, respuestas y variantes. Este plan decide qué verá el lector, en qué orden y cómo comprobar que lo entiende.

## Fase 1 implementada · Rastrear una cifra

El diagnóstico y los bocetos siguientes describen la revisión inicial. En la primera entrega, [Inicio](../web/index.html#dos-vuelos) muestra la fuente y el cálculo al pie del reloj. [Horarios](../web/caso/index.html#horarios) presenta los dos extremos con fecha local y UTC, las duraciones sobre la misma escala y una tabla de los cuatro hitos. [Arquitectura](../web/arquitectura/index.html#mapa) sigue la selección hasta la entrega y el gráfico. El recorrido del comparador deja visibles el cálculo y los enlaces a SQL y al manifiesto.

**Verificación técnica.** Se comprobó el recorrido en Edge con Playwright a 320, 390, 768, 1366 y 1920 px, con teclado, temas claro y oscuro y movimiento reducido. Se probaron el cambio de tramo, el retorno, la recuperación de un borrador, agosto sin archivo ADS-B y el rechazo de un Parquet alterado seguido de un reintento con el original. La prueba de paridad contrasta cada reloj con su campo y aeropuerto. Queda pendiente comprobar la comprensión con participantes.

## Fase 2 implementada · Explicar los 97 minutos

En [el comparador](../web/caso/index.html#comparar), la tabla y las barras con origen en cero seleccionan el mismo tramo. El 25, el DL752 duró 419 min frente a 322 el 18. Las fases aportan +92, +7 y −2 min. El retraso de llegada del 25 fue de 49 min frente a su propio horario. El 18 llegó 5 min antes de lo previsto. El cambio entre retrasos es de +54 min.

[F8](../web/arquitectura/index.html#cobertura) contrasta cada mes con su manifiesto. [M8](../web/caso/index.html#informe-m8) recalcula las tres fases desde los ocho hitos y usa las dos filas del tramo elegido para defender el resultado. La conclusión del caso sigue refiriéndose al par de septiembre. El reto final conserva sus cuatro partes y permite volver a M8 con otra pareja.

**Verificación técnica.** Edge con Playwright a 390, 768, 1366 y 1920 px, temas claro y oscuro y movimiento reducido. Se probaron teclado, cambio de tramo, inversión de signos, cancelación, borrador, filtros, regreso al reto y ausencia o fallo de ADS-B. La paridad incluye las dos consultas de F8, las edades de los partes del despegue y las seis sumas de subfases. Está pendiente medir la comprensión con participantes. Las fases 3 a 7 quedan fuera de esta entrega.

## Fase 3 implementada · Aprender DuckDB desde cero

[Desde cero](../web/aprende/index.html#vocabulario) permite comparar las filas contadas con las duraciones conocidas al simular un valor ausente. [Archivos y sesión](../web/aprende/index.html#sesion) conecta el ejemplo con [Filas y archivos](../web/laboratorio/index.html#primeros). En esa actividad se puede saltar directamente a F1, M1, F2 o M2. La consola sigue disponible con su propio borrador. Cada comprobación abre y cierra una conexión independiente en el motor del laboratorio. El navegador conserva las opciones y la predicción de cada ejercicio cuando admite almacenamiento local.

**Verificación técnica.** Se probaron las cuatro prácticas en Edge con Playwright a 390, 768, 1366 y 1920 px, con temas claro y oscuro, movimiento reducido, activación con teclado y recuperación tras recargar. La paridad de DuckDB 2.0.1 y DuckDB-Wasm 1.32.0 (motor 1.4.3) comprueba los resultados, incluida la reejecución del lote con agosto intacto. M2 simula la publicación. Quedan pendientes las pruebas de comprensión con participantes y las diez prácticas de las fases 4 a 7.

## Fase 4 implementada · Comprender las uniones SQL

Desde el [taller del caso](../web/caso/index.html#duckdb) se llega a [F3](../web/tecnologia/index.html#f3) sin añadir un paso obligatorio. El lector compara dos operaciones, ocho hitos y dos despegues. La guía carga los Parquet verificados de septiembre al acercarse a las prácticas y comparte el motor con las consultas de la misma página. Cambiar de vista reutiliza las filas consultadas en memoria.

En [M3](../web/tecnologia/index.html#m3) las barras comparten una escala de 0 a 420 min. El editor ejecuta la misma consulta sobre dos entradas y comprueba claves, minutos, tipo de hito y viento. Solo el texto del borrador persiste en la pestaña. Las sumas de 118 y 26 min sirven de control. La diferencia de 92 min se calcula entre vuelos.

**Verificación técnica.** Paridad en DuckDB 2.0.1 y DuckDB-Wasm 1.32.0 (motor 1.4.3). En Edge con Playwright se probaron 390, 768, 1366 y 1920 px, ambos temas, movimiento reducido, teclado, acceso directo, restauración, recarga, cambio de mes en el caso y reintento tras una huella incorrecta. Quedan las pruebas de comprensión con participantes y las ocho prácticas de las fases 5 a 7.

## Fase 5 implementada · Comprender DuckLake y Parquet

En [F4](../web/laboratorio/index.html#f4) el id identifica una salida ficticia. El archivo y la posición localizan cada copia física. [M4](../web/laboratorio/index.html#m4) reúne diferencias por id, tipos de columna e inventario de archivos. Entre V2 y V4 la corrección añade los mismos cuatro minutos que retira la baja. Entre V6 y V7 se mantienen los 37 minutos al reunir dos archivos en uno. El historial original conserva sus nueve operaciones.

En [F5](../web/tecnologia/index.html#f5) se predice el descarte antes de ver los rangos resaltados. DuckDB-Wasm permite contrastar los límites y los 40.960 € de febrero. [M5](../web/tecnologia/index.html#m5) separa el modelo de ocho ventas, la captura nativa con dos lotes y el perfil real del snapshot 13. Las cuatro prácticas conservan las respuestas en el navegador cuando admite almacenamiento local.

**Verificación técnica.** Se repitieron los generadores de M4 y M5 y se contrastaron los JSON con los resultados esperados en `check:data`. En Edge con Playwright a 320, 390, 768, 1366 y 1920 px se revisó el diseño. Se probaron los enlaces directos, el teclado, la recarga, la restauración, ambos temas y las variantes sin estadísticas. Quedan las pruebas de comprensión con participantes y las cuatro prácticas de las fases 6 y 7.

## Por dónde empezaría

**Empezaría por el minuto 80 del reloj de portada.** El 18 de septiembre el DL752 ya volaba. El 25 seguía en JFK. Antes de pedir SQL, la pantalla debe permitir responder «¿Cómo sabemos que tardó 105 minutos en despegar?» con dos horas y una fuente. Después el lector podrá investigar por qué una consulta perfectamente válida llega a sumar [472 minutos](practicas-duckdb-ducklake.md#3-uniones).

### Qué dificulta la lectura actual

| Recorrido observado | Dónde se pierde el hilo | Decisión de diseño |
| --- | --- | --- |
| [Inicio](../web/index.html) → [Desde cero](../web/aprende/index.html) | El reloj compara viajes reales. La siguiente página avisa de que las filas son ficticias, pero vuelve a usar DL752. Los 16 minutos pueden parecer parte de los 97. | Anticipar el cambio junto al enlace y repetir la procedencia junto al resultado. Al volver al caso, recuperar los dos días y sus cuatro relojes. |
| [DuckDB y DuckLake](../web/tecnologia/index.html) | En escritorio, al entrar por la página principal de la guía técnica aparecen 13 controles de contenido cerrados. Los tres ejercicios de vuelos solo enseñan los títulos. Entrar por `#motor` ya abre el primero. | Cada ejercicio enseña una pregunta, la entrada y un resultado explicado desde cualquier acceso. El ancla sitúa el foco en el mismo ejemplo. |
| [Caso DL752](../web/caso/index.html) | La tabla muestra los campos BTS. La explicación de la fuente viene después. En el comparador, «Para profundizar» contiene el recorrido de datos y otros desplegables. | Llevar la atribución sobre los relojes y la resta bajo la fase elegida. Conectar esa cifra directamente con la consulta y el manifiesto. |
| [Arquitectura](../web/arquitectura/index.html) y [Laboratorio](../web/laboratorio/index.html) | «De dónde salen los datos» ya explica las tres fuentes en Arquitectura. En el laboratorio hay que abrir «Ver CSV de entrada» en la grabación y «Comparar versiones» en el simulador de cargas. | Enlazar con `arquitectura/#datos-del-vuelo` para el par de septiembre y con la entrega del mes seleccionado para otras parejas. En el laboratorio, mostrar el registro y sus dos estados juntos. |

### Seguir los 105 minutos

La primera vista del caso compara los vuelos del **18 y el 25 de septiembre de 2026, Nueva York JFK → Los Ángeles LAX**. DL752 identifica el servicio, N833MH el avión y `id_vuelo` la operación concreta. El selector usa la fecha local de salida de BTS. Esta es la explicación visible junto al gráfico.

> El 25 de septiembre, el avión salió de la puerta de JFK a las 20:33 y despegó a las 22:18. Pasaron 105 minutos. El viernes anterior tardó 13. Aquí se acumularon 92 de los 97 minutos adicionales del viaje.

| Qué pregunta responde | Qué contiene el original | Qué pasa con el dato | Qué se ve en la web |
| --- | --- | --- | --- |
| ¿Cuánto duró cada fase? | El Bureau of Transportation Statistics de EE. UU. (BTS) distribuye un ZIP mensual. Una fila del CSV describe una operación. | `FlightDate` fija el día. `DepTime` y `WheelsOff` usan la zona de JFK. `WheelsOn` y `ArrTime` usan la de LAX. Se reconstruyen fechas y se restan instantes UTC. | Cuatro hitos y tres duraciones. El 25, los relojes de JFK `2033` y `2218` corresponden a 00:33 y 02:18 UTC del 26. |
| ¿Qué tiempo hacía en JFK? | Iowa Environmental Mesonet (IEM) proporciona un CSV de informes de superficie METAR por estación y hora. | Se busca el último informe de la estación en los 60 minutos anteriores al hito, incluidos ambos extremos. Variantes incompatibles a la misma hora quedan marcadas como ambiguas. | El 26 a las 01:51 UTC, 27 min antes del despegue, se observaron 26 kt con rachas de 38. El día del otro despegue se observaron 7 kt. El viento aporta contexto. La causa de la espera queda abierta. |
| ¿Cómo se repartieron los 105 minutos? | Las trazas JSON de adsb.lol contienen posiciones y velocidades de la aeronave por día UTC. Se importaron las del 19 y 26 para esta pareja. | Se recorta cada traza entre hitos BTS y se clasifican intervalos con evidencia suficiente. Identificar las estimaciones y atribuir los derivados a adsb.lol bajo ODbL 1.0. | Unos 40 min detenido o muy lento, 10 en movimiento y 55 sin clasificar. Dibujar cantidades por categoría. El agregado carece del orden exacto de las paradas. |

Junto a cada fuente, ofrecer «Consultar la fuente» con la URL registrada, cobertura, formato y nombre del archivo. Para las trazas, identificar la publicación diaria y el archivo importado. Mostrar las dos celdas que intervienen en el cálculo a partir de los hitos verificados y rotularlas como selección de campos. Evitar descargar el ZIP al cargar la página. El inventario y las huellas proceden del [manifiesto de septiembre](../web/public/datos/manifest.json). [Reglas de preparación y atribuciones](architecture.md#3-reglas-operativas-y-de-enriquecimiento)

**Recorrido de una cifra.** En Arquitectura, mantener visible el diagrama completo. Al elegir «105 min», iluminar el camino del tiempo de salida y escribir el valor después de cada transformación. METAR y ADS-B entran por ramales propios. La misma lectura debe funcionar en vertical.

~~~mermaid
flowchart TD
    B["BTS · ZIP de operaciones"] --> P["Python archiva originales y registra el lote"]
    I["IEM · CSV de informes METAR"] --> P
    A["adsb.lol · trazas JSON"] --> P
    P -->|Relojes BTS| D["DuckDB nativo · SQL normaliza los relojes y calcula fases"]
    D --> H["Hitos con contexto meteorológico"]
    D --> S["Subfases estimadas entre hitos"]
    P -->|Informes IEM| H
    P -->|Posiciones ADS-B| S
    D --> V{"¿Pasaron los controles del lote?"}
    H --> V
    S --> V
    V -->|Sí| L["DuckLake · versión confirmada en catálogo DuckDB local y datos en Parquet"]
    V -->|No| R["Rollback · sigue disponible la versión anterior"]
    L --> E["Exportación fija · septiembre, snapshot 7"]
    E --> G["Pages · manifiesto y Parquet del mes"]
    G --> W["Navegador · verifica archivos y ejecuta SQL con DuckDB-Wasm"]
    W --> T["TypeScript compara 105 y 13 · Plotly dibuja la diferencia de 92 min"]
~~~

En el gráfico, distinguir la **escritura local** hasta el snapshot, la **publicación** de una copia y la **lectura web**. El manifiesto identifica catálogo, versión, lote y archivos. `vuelos.parquet` contiene una operación por fila y sus duraciones, `hitos.parquet` un evento con su contexto meteorológico y `adsb.parquet` las subfases disponibles. Al volver desde el detalle, recuperar selección, mes y foco. [Inventario por versión de DuckLake](https://ducklake.select/docs/stable/duckdb/metadata/list_files) · [Lectura de archivos en DuckDB-Wasm](https://duckdb.org/docs/stable/clients/wasm/data_ingestion)

### Qué dejar a la vista

**Regla de lectura.** Una persona que solo se desplaza debe poder reconstruir cada ejemplo resuelto. Las acciones sirven para cambiar una pregunta, contrastar una predicción o investigar una excepción.

| Siempre visible | Cambia con la selección | Puede quedar plegado |
| --- | --- | --- |
| Pregunta, procedencia, unidad de una fila, datos mínimos, operación clave, resultado explicado y límites de la evidencia | Fase, par de vuelos, local/UTC, tipo de hito, versión, mes o filtro. Actualizar juntos texto, gráfico y filas | Pista, solución de la variante, diagnóstico completo, JSON del plan, comandos de instalación, huellas largas y script reproducible |

- En **Inicio**, convertir las tres preguntas del pie en respuestas de una frase con enlace a la demostración. En **Tecnología**, sustituir los bloques de ejercicios cerrados por ejemplos breves con un editor compartido bajo demanda. Mantener el índice de capítulos y las anclas existentes.
- En **Caso**, sacar del bloque `#ampliacion` la ruta de lectura, la expresión del cálculo y los enlaces a `#mesa` y Arquitectura. En **Laboratorio**, dejar a la vista el CSV mínimo, la transformación y el resultado actual. Reservar «Editar CSV» para cambiarlo.
- Diferenciar dos dimensiones en cada resultado. **Origen** indica dato publicado, extracto del par real o muestra ficticia. **Ejecución** indica consulta en el navegador, captura nativa o simulación. El taller puede indicar «Dos vuelos reales de BTS, copiados a dl752.csv. Tu consulta trabaja sobre esta copia temporal».
- En la simulación del caso identificar el adelanto propuesto de 15 min y el valor que elija el lector. La grabación independiente adelanta 20 min. En salidas ficticias, identificar los 10 y 6 min del ejercicio y su corrección a 14 y 6. Mostrar el nombre del catálogo junto al número de versión para evitar confundir historias.

## Qué conservar y dónde ampliar

Rutas relativas a `/flight-anatomy/`. Los enlaces de esta tabla identifican secciones existentes. Los títulos entre comillas son propuestas editoriales.

| Lugar | Qué encuentra hoy el lector | Cambio de contenido y navegación |
| --- | --- | --- |
| [Desde cero](../web/aprende/index.html) · `aprende/#vocabulario` | Tres salidas, filtro, suma, media, nulos y corrección de 16 a 20. | Tras la primera cifra, añadir «¿Qué representa una fila?» y «¿Qué queda al cerrar?». Dos ejemplos breves y enlace al laboratorio. Conservar el acceso directo a la historia. |
| [Guía técnica](../web/tecnologia/index.html) · `tecnologia/#duckdb`, `#persistencia`, `#catalogos` | Motor columnar, ejecución, persistencia, planes y práctica local con tres catálogos. | Explicar la diferencia entre cliente, conexión y base. Añadir una ficha opcional de terminal para Windows y la matriz de lectura, copia y vinculación. La práctica local seguirá funcionando independientemente de la CLI. |
| [Laboratorio SQL](../web/src/laboratorio-duckdb.ts) · `laboratorio/#sql-libre` y `#practicar-sql` | Editor, siete ejemplos de SQL libre y nueve retos adicionales con salidas ficticias. El taller del caso aporta seis ejercicios de horarios. | Ampliar el inspector de tipos y la carga temporal con F1, M1 y F2. Enlazar M2 con `#practicar-cargas`. Reutilizar editor, pistas y comprobación con variantes. |
| [Ejercicios con vuelos](../web/src/consultas-guia.ts) · `tecnologia/#motor` | Cinco consultas de septiembre con resultados y planes. | Junto a la consulta meteorológica añadir «Dos vuelos, ocho hitos» y «¿Dónde se multiplicaron los minutos?» (F3 y M3). Enlazar desde `caso/#duckdb` sin interrumpir los seis pasos. |
| [Guía de DuckLake](../web/tecnologia/index.html) · `tecnologia/#ducklake`, `#almacenamiento` | Lectura, escritura, visibilidad, corrección grabada y riesgo de leer la carpeta entera. | Añadir una ruta por las claves de metadatos. Enlazar al historial del laboratorio para comprobar el mecanismo con F4 y M4. Mantener el ejemplo real separado del ficticio. |
| [Tienda](../web/src/ventas.ts) y [perfil del lago](../web/src/perfil-lago.json) · `tecnologia/#tienda`, `#parquet` | Grupos de filas candidatos, bytes por columna y prueba de la suma. En arquitectura hay un perfil de archivos. | Antes de revelar el resultado dejar que el lector marque los descartes (F5). Añadir el experimento de dos lotes ordenados y un filtro móvil (M5). Remitir al perfil medido. |
| [Historial de archivos](../web/src/laboratorio.ts) · `laboratorio/#ducklake-nativo` | Nueve operaciones registradas, tabla, catálogo, Parquet y rastro de una fila. | Usar esas cuatro vistas para F4 y M4. Tras compactar, se puede acceder a F6 y M6 desde `tecnologia/#mantenimiento`. Mantener la grabación original como referencia. |
| [Arquitectura](../web/arquitectura/index.html) · `arquitectura/#entrega` | Flujo local, manifiestos y meses. | F8 disponible en `#cobertura`. La entrega enlaza con la decisión de retención (M6). La entrega de un mes sigue siendo independiente de la del otro. |
| [Caso](../web/caso/index.html) y [reto final](../web/otro-vuelo/index.html) · `caso/#resumen-guia`, `otro-vuelo/#prueba-fin` | Evidencia del par inicial y un informe para otra pareja. | La revisión opcional M8 está en `caso/#informe-m8`. El informe conserva sus cuatro partes. No exigir el simulador de ramas para terminarlo. |
| [Simulador de cargas](../web/src/laboratorio-cargas.ts) · `laboratorio/#practicar-cargas` | Validar una ventana, confirmar o deshacer y comparar estados locales. | F7 y M7 como caso opcional «Revisar una propuesta». El ejercicio usa una copia aislada y enlaza con `tecnologia/#concurrencia`. |

### Dos recorridos sin separar a los lectores

- **Quien empieza con SQL** entra por el reloj, aprende con tres salidas ficticias y vuelve al par real. Sigue los ocho hitos, calcula las fases y justifica una conclusión. Al terminar cada práctica fácil puede continuar con el caso o probar la variante media.
- **Quien revisa la ingeniería** entra desde «Rastrear los 105 minutos» al manifiesto de septiembre. Sigue la clave desde el Parquet hasta el snapshot, comprueba la unión y revisa cómo se preservaría la versión. Accede al nivel medio con los datos preparados y vuelve a la cifra inicial.

En ambos recorridos, abrir con una pregunta y una predicción. Explicar el mecanismo antes de pedir SQL. Ofrecer un ejemplo resuelto, una modificación pequeña y una segunda muestra en la que falle una respuesta memorizada. Cada práctica termina con una frase que el lector pueda justificar mediante dos celdas, un intervalo o un resultado.

## Teoría y diagramas que conviene añadir

### De dónde sale una fila y dónde queda guardada

**Problema.** Tras cerrar el navegador reaparece el texto de una consulta, pero la tabla temporal que usaba ha desaparecido. Explicar por separado el cliente, la vida de la conexión, el origen de los datos y el destino del resultado.

~~~mermaid
flowchart TD
    O["Origen accesible para el motor"] --> L["Lectura directa"]
    O --> V["Vista que guarda la consulta"]
    O --> T["Tabla con una copia de filas"]
    L --> R["Resultado al consultar"]
    V --> R
    T --> R
    R --> P["Presentación del cliente"]
    R --> E["Exportación a un archivo"]
~~~

*Esquema conceptual para Desde cero.* Al corregir el origen, recorrer otra vez las dos primeras rutas. La copia solo cambia si se actualiza. Desplazar el foco al destino para explicar su duración. Una vista persistente puede seguir existiendo y fallar si deja de encontrar la fuente. Copiar evita repetir una lectura costosa a cambio de espacio y de decidir cuándo refrescar.

| Objeto | Qué se conserva | Qué puede fallar |
| --- | --- | --- |
| Borrador del laboratorio | Texto y progreso en almacenamiento del navegador cuando está disponible | Restaurarlo no reconstruye tablas, vistas ni archivos temporales. |
| CSV registrado en el worker | Bytes disponibles en el sistema de archivos virtual de la sesión | Al cambiar la muestra hay que identificar qué versión leyó la consulta. |
| Tabla temporal o vista temporal | Filas o definición dentro de la conexión | Al cerrarla se pierden los objetos temporales. |
| Base DuckDB local persistente | Objetos ordinarios y datos confirmados en disco | La ruta del archivo importa. Reabrir otro archivo da otro inventario. |
| Exportación Parquet | Filas y esquema de una salida concreta | Las correcciones posteriores no se propagan a esa copia. |
| Tabla DuckLake | Metadatos versionados, referencias a datos y posibles filas guardadas en el catálogo | Para reconstruir una versión hacen falta sus metadatos y los datos requeridos por esa lectura. |

**Ejemplo de explicación para la web.** «Acabas de corregir una salida. Una vista vuelve a preguntar por ella y obtiene 14. La copia se creó cuando figuraban 10. Las dos respuestas se entienden en cuanto sabes cuándo se leyó el origen». Véanse [sesiones e importación](analisis-fuentes-duckdb-ducklake.md#3-importación) y [F1 y M1](practicas-duckdb-ducklake.md#1-sesión).

### Cómo se reconstruye una versión

**Problema.** Un archivo puede contener una fila que ya no aparece al consultar la tabla. Para entenderlo, seguir la versión elegida en dos niveles. Al principio basta con la secuencia «versión → archivos → filas». El botón «Ver las claves» abre el detalle.

~~~mermaid
flowchart TD
    S["Catálogo y snapshot elegido"] --> H["Esquema, tabla y columnas vigentes"]
    S --> C["Cambios confirmados y mensaje"]
    H --> A["Archivos visibles para ese snapshot"]
    A --> F["Descartar por rangos si es posible"]
    F --> G["Consultar grupos y columnas de Parquet"]
    G --> R["Aplicar visibilidad por fila y borrados"]
    H --> I["Filas en el catálogo si las hay"]
    I --> U["Combinar filas visibles y comprobar el filtro"]
    R --> U
    U --> T["Resultado lógico"]
~~~

*Esquema conceptual de lectura, sin prescribir el orden físico del optimizador.* El registro de cambios explica la historia. La consulta puede leer la tabla sin reconstruir el resultado a partir de mensajes de commit. En la vista de escritura mostrar preparación de datos, validación de referencias y recuentos, y confirmación de los metadatos en una transacción. Si la validación falla, el lector mantiene la versión anterior. Los objetos que una escritura fallida pudiera dejar fuera del catálogo requieren una revisión independiente.

**Tres intervalos que conviene dibujar juntos.** Una ventana mensual incluye el primer día local y termina antes del primer día del mes siguiente. Una entrada del catálogo incluye su snapshot inicial y excluye el final cuando existe. El [registro de cambios por fila](https://ducklake.select/docs/stable/duckdb/advanced_features/data_change_feed) incluye ambos extremos de su rango. Dibujar extremos llenos o huecos acompañados de «incluido» o «excluido». Usar [M4](practicas-duckdb-ducklake.md#4-catálogo) para confirmar la diferencia.

### Qué trabajo se ahorra al leer

**Problema.** Una consulta devuelve dos filas y el navegador informa de que ha recibido un archivo completo. Representar por separado cada unidad de trabajo.

| Capa | Pregunta concreta | Medida admisible |
| --- | --- | --- |
| Entrega web | ¿Qué recurso descargó y verificó el cliente? | Archivo, tamaño del recurso, reutilización y huella. Los bytes transferidos por la red requieren su propia medición. |
| Catálogo del lago local | ¿Qué archivos intervienen en una lectura del snapshot? | Inventario y archivos observados en el perfil nativo. |
| Parquet | ¿Qué grupos son incompatibles con el filtro? ¿Qué columnas hacen falta? | Rangos por columna y grupo, grupos candidatos y tamaños comprimidos. |
| Motor | ¿Qué filas entran y salen de cada operador? | Cardinalidades y tiempos del plan ejecutado. |
| Interfaz | ¿Cuántas filas se muestran? | Filas del resultado frente a filas visibles en la tabla. |

La [lectura web](../web/src/datos.ts) obtiene el contenido completo del recurso y comprueba su SHA-256 antes de registrarlo. La [tienda](../web/src/ventas.ts) permite calcular candidatos a partir de límites. El [perfil de agosto](datalake.md#distribución-por-ruta-y-fecha) documenta archivos leídos en el lago. Estas tres pruebas responden a preguntas diferentes. Un único indicador de «ahorro» las mezclaría.

### Qué cambia al corregir, compactar y retirar

**Problema.** El lector quiere conservar la posibilidad de regenerar septiembre aunque cambie el lago. Mostrar la escritura y la publicación como decisiones separadas.

~~~mermaid
flowchart TD
    C["Candidato de una ruta y un mes"] --> V{"¿Supera las validaciones?"}
    V -->|No| R["Rollback y versión anterior"]
    V -->|Sí| S["Confirmar snapshot en el catálogo"]
    S --> H["Lectura histórica mientras se conserve"]
    S --> E["Exportar desde versión fija"]
    E --> M["Parquet y manifiesto verificados"]
    M --> P["Entrega estática independiente"]
    H --> D{"¿Algún informe necesita esa versión?"}
    D -->|Sí| K["Conservar versión y datos necesarios"]
    D -->|No| X["Evaluar expiración y revisar referencias"]
    X --> Q["Considerar limpieza tras el margen de espera"]
~~~

*Esquema de decisión.* El piloto conserva las versiones. La parte de expiración es un modelo de aprendizaje. Compactar puede cambiar los archivos usados para releer una versión sin cambiar sus filas. Una exportación ya guardada puede seguir abriéndose cuando el lago haya perdido la capacidad de regenerarla. Por eso el manifiesto, el snapshot y la copia pública se representan con identificadores distintos. Un objeto huérfano se investiga por otra vía, pues carece de una referencia que permita deducir su historia a partir del snapshot.

### Cómo ampliar la comparativa existente

En [la tabla de formatos](../web/tecnologia/index.html) conservar la comparación entre pares y añadir una pregunta transversal. «Ayer corregimos una fila. ¿Cómo la ve un lector nuevo y qué debe conservar el anterior?». Desplegar una sola fila por formato en móvil. Presentar cada respuesta como mecanismo del formato y verificar por separado el soporte del motor elegido.

| Formato y fuente primaria | Metadatos y publicación | Lectura tras la corrección | Mantenimiento y coste |
| --- | --- | --- | --- |
| [DuckLake 1.1](https://ducklake.select/docs/stable/specification/introduction) | El catálogo SQL confirma un snapshot que puede abarcar varias tablas. | Recuperar esquema, archivos, exclusiones y datos en línea correspondientes. | [Compactación y retención](https://ducklake.select/docs/stable/duckdb/maintenance/recommended_maintenance). Mantener el catálogo y su almacenamiento coordinados. |
| [Apache Iceberg](https://iceberg.apache.org/spec/) | Cambio atómico de la referencia al nuevo metadato de tabla. | El snapshot conduce a manifiestos y archivos de datos y de borrado aplicables. | [Expirar snapshots y mantener archivos y manifiestos](https://iceberg.apache.org/docs/latest/maintenance/). Revisar qué referencias conservan versiones. |
| [Delta Lake](https://github.com/delta-io/delta/blob/master/PROTOCOL.md) | En el modo basado en archivos, una nueva versión del registro agrupa las acciones del cambio. | Reconstruir el estado desde un punto de control aplicable y las acciones posteriores, o desde el inicio. | [VACUUM y retención](https://docs.delta.io/delta-utility/). Conservar el registro y los archivos necesarios para la lectura histórica. |
| [Apache Hudi](https://hudi.apache.org/docs/timeline/) | La cronología identifica las operaciones completadas. | Según el [tipo de tabla](https://hudi.apache.org/docs/table_types/), leer bases reescritas o combinar bases y registros de cambios. | [Limpieza](https://hudi.apache.org/docs/cleaning/) y, cuando procede, compactación. Repartir el coste entre escribir y reconstruir, respetando lecturas largas. |

Conservar aparte la elección de motor. DuckDB ejecuta SQL, DuckDB-Wasm permite ejecutarlo en el navegador, Parquet estructura archivos, DuckLake define la tabla versionada y DuckDB local aloja su catálogo en este proyecto. PostgreSQL y SQLite son [alternativas para el catálogo](https://ducklake.select/docs/stable/duckdb/usage/choosing_a_catalog_database). QoD interviene en la demo externa como servicio de acceso y revisión.

## Diseño de las prácticas dinámicas

### Boceto del caso en escritorio

~~~text
¿Cuánto tardó en despegar el DL752?                 [Hora local] [UTC]
JFK → LAX · septiembre 2026 · Extracto de BTS · dl752.csv

                 Puerta JFK    Despegue JFK       Minutos desde la puerta
                  DepTime       WheelsOff         0          60        120
A · 18 sep         21:16         21:29            ━━━ 13
B · 25 sep         20:33         22:18            ━━━━━━━━━━━━━━━━━━━━━ 105

El día 25 tardó 92 min más en despegar.           105 − 13 = +92 min
[Antes de despegar]  [En el aire]  [Tras aterrizar]

Comprobar el cálculo en los Parquet de septiembre    Rastrear los datos en BTS
~~~

El boceto detalla la fase elegida. Conservar los cuatro relojes de la tabla actual como referencia, con los dos extremos activos subrayados. Al cambiar de fase, desplazar el subrayado, volver a calcular el eje común y actualizar la resta. Al elegir UTC, cambiar días y horas a la vez. La duración permanece estable. Indicar la zona de cada reloj local, sobre todo al cruzar el país.

### Boceto del caso en móvil

~~~text
Antes de despegar          [Local] [UTC]
DL752 · JFK → LAX · BTS
Dos vuelos reales · dl752.csv

A · 18 sep · JFK
Puerta 21:16 → Despegue 21:29      13 min
━━━
B · 25 sep · JFK
Puerta 20:33 → Despegue 22:18     105 min
━━━━━━━━━━━━━━━━━━━━━
0                60                 120 min

105 − 13 = 92 min más en JFK
[Comprobar con SQL]
~~~

En 390 px, priorizar las dos parejas de horas en la fase seleccionada. A continuación, presentar los cuatro eventos de cada día en orden de lectura, con el aeropuerto y el cambio de fecha escritos. Una única tabla accesible puede cambiar de disposición. Evitar exigir un desplazamiento horizontal para leer la resta.

**Sistema visual.** Reutilizar [los estilos actuales](../web/src/estilo.css). En el tema claro, fondo `#f7f9fb`, tinta `#17283e`, barras A `#2867c7`, B `#c45231` y acción principal `#ffbf69`. Aplicar las variables equivalentes del tema oscuro. Mantener Instrument Sans con cifras tabulares y Cascadia Mono para SQL y campos. Alinear etiquetas a la izquierda y magnitudes a la derecha. Reservar A y B para fechas. Diferenciar estimaciones con trazos y el tiempo sin clasificar con trama y texto.

### Pantalla de referencia

Propuesta para [M3](practicas-duckdb-ducklake.md#3-uniones). El lector entra desde la consulta del viento. La primera pantalla muestra dos operaciones, cuatro marcas por día y la suma base de 118 min. Al elegir «Todos los hitos» se repite visualmente cada valor una vez por evento. El boceto muestra el momento en que aparece el error.

~~~text
Septiembre de 2026  ·  Datos BTS  ·  SQL en vivo  ·  Snapshot 7

¿Por qué ahora suman 472 minutos?

[ Vuelos ]   [ Todos los hitos · seleccionado ]   [ Solo despegue ]

2 operaciones distintas       8 filas devueltas       472 min al sumar

Día   Minutos por vuelo   Repeticiones   Aportación
18            13                4             52 min   13 + 13 + 13 + 13
25           105                4            420 min   105 + 105 + 105 + 105

Aportación al total en minutos                   0         210       420
18   Original      13                            ▏
     Tras unir     52                            ██
25   Original     105                            █████
     Tras unir    420                            ████████████████████

La unión repite la duración de cada vuelo una vez por hito.
[Editar SQL]   [Abrir el plan]   [Pedir una pista]   [Restablecer]
~~~

En la web, dibujar las barras con el valor exacto sobre una escala común. El boceto ilustra la composición. Tras resolverlo, la pregunta pasa a «¿Cómo conservarías una operación sin parte meteorológico?» y se ofrece la muestra con ausencias. El botón de volver recupera la consulta inicial.

| Vista propuesta | Control que la modifica | Tabla y gráfico vinculados | Qué tiene que explicar la respuesta |
| --- | --- | --- | --- |
| Sesión y tipos | Corregir el origen, releer o regenerar | Filas originales y valores inferidos, barras de vista y copia | Qué se calculó de nuevo y cuándo se guardó una copia. |
| Uniones | Cambiar el tipo de hito y resaltar una operación | Filas por clave y barras segmentadas de minutos | Por qué cambió el número de filas y qué cifra se repitió. |
| Historial | Elegir dos snapshots y una fila | Diferencias por id, matriz de tipos y bandas de vigencia | Qué cambió en las filas, qué cambió en el esquema y qué cambió físicamente. |
| Orden | Mover el filtro o cambiar la clave de escritura | Tabla de límites y franjas anidadas de archivo y grupo | Qué se puede excluir y qué queda por comprobar. |
| Mantenimiento | Mover el corte de retención y seleccionar un objeto | Matriz de referencias y tamaños por estado | Qué informe queda en riesgo y cuánto espacio sigue ocupado. |
| Revisión y cobertura | Cambiar versión, unidad o mes | Diferencias por celda y barras con numerador y denominador | Por qué una cobertura completa o una cifra igual pueden ocultar datos distintos. |

**Reglas de interacción.** Permitir seleccionar y leer todos los resultados desde la tabla. Un cambio de filtro actualiza tabla, gráfico, leyenda, unidad y procedencia desde el mismo conjunto de filas. Si llega una respuesta anterior, descartarla. Al pedir una pista, señalar primero la discrepancia, después el concepto y por último la solución razonada. Al restablecer, limitar el efecto al ejercicio activo.

**Lectura y accesibilidad.** Aprovechar el estilo, el editor y los temas actuales. Para ejes cuantitativos y comparaciones utilizar Plotly donde ya esté disponible. Para una secuencia corta o una matriz de vigencia son suficientes una figura y una tabla semántica. En escritorio, presentar juntas la evidencia y la pregunta. En 390 px, apilar pregunta, controles, cifra, tabla y gráfico. Mantener el identificador de fila visible, etiquetas directas, unidades y patrones además del color. Cada selección debe funcionar por teclado sin pasar el puntero. Anunciar el resultado al concluir, mantener el foco y permitir reducir el movimiento.

**Estados visibles.** Antes de la primera consulta, indicar qué motor se va a abrir. Durante la carga diferenciar inicio del worker, verificación del archivo y ejecución. Para cero filas mostrar el filtro que las dejó fuera. Distinguir `NULL`, cero, ausencia de evidencia, archivo opcional ausente y error de integridad. Ofrecer reintento sin perder la consulta. Si falla una captura, no sustituirla silenciosamente por un modelo.

## Qué ejemplos de código preparar después

Esta lista define el contenido y la prueba de cada ejemplo. Las sentencias y los componentes se escribirían en otra tarea. Reutilizar primero el SQL ya revisado en el repositorio. Reservar la CLI y la extensión nativa para sus respectivos entornos.

| Bloque futuro | Elementos que enseñar juntos | Punto de partida y prueba |
| --- | --- | --- |
| Primera sesión local | Detectar la CLI en PowerShell, consultar su versión, abrir en memoria o con archivo y reabrir. Separar `.help`, `.tables`, `.schema`, `.once` y `.timer` de las consultas SQL. | [Práctica local](../web/ejemplos/primer_lago.py) y [guía de comandos](analisis-fuentes-duckdb-ducklake.md#2-comandos-del-cliente). Conservar el acceso por Python y `uv` aunque falte la CLI. |
| Inspección y materialización | `DESCRIBE`, `read_csv`, esquema explícito, `TRY_CAST`, vista temporal, tabla temporal creada desde una consulta, `COPY` y relectura de Parquet. | [Ejemplos de consola](../web/src/laboratorio-duckdb.ts). Contar etiquetas distintas y comprobar qué conserva cada objeto al corregir la entrada. |
| Carga repetible | Identificar archivo y clave, comparar contenido, agrupar repeticiones, aislar conflictos, validar y decidir entre confirmar y deshacer. Explicar el criterio de una ventana SQL antes de introducir `QUALIFY`. | [Retos de salidas](../web/src/laboratorio-retos.ts) y [validación](../web/src/sql/lab-validar.sql). Permutar el orden de los lotes y conservar la decisión. |
| Relación entre vuelos e hitos | `COUNT(*)`, `COUNT(DISTINCT id_vuelo)`, unión izquierda, selección de un tipo de hito y agregación previa. | [Consulta METAR](../web/src/sql/guia-metar.sql). Contrastar el par real con dos duraciones iguales y un informe ausente. |
| Inventario histórico | Historial de commits, `AT (VERSION …)`, `ducklake_list_files`, `table_changes`, intervalos de vigencia y recuento por tipo. | [Ejemplo local](../web/src/sql/catalogo-historia.sql) y [captura del laboratorio](../web/scripts/generar-laboratorio.py). Mostrar el identificador del catálogo de cada ejemplo. |
| Disposición de archivos | Comparar el orden de la consulta con `SET SORTED BY`, partición, `sort_on_insert`, volcado, compactación, `parquet_metadata` y plan del lector. | [Captura de ventas](../web/scripts/capturar-ventas.py) y [estadísticas por columna](../web/src/sql/guia-columnas.sql). Medir antes y después con la misma población. |
| Mantenimiento | Mostrar las seis operaciones de la [matriz de mantenimiento](analisis-fuentes-duckdb-ducklake.md#6-mantenimiento), sus condiciones y la salida de las tres vistas previas de retirada. | Solo registros de un catálogo desechable y simulaciones. Separar configuración efectiva, advertencias y resultado. |
| Verificación de entrega | Lectura de campos JSON del manifiesto, recuentos en Parquet y contraste del identificador de versión. Dejar las huellas en la verificación del lector existente. | [Manifiesto de agosto](../web/public/datos/2026-08/manifest.json) y [consulta de cobertura](../web/src/sql/guia-cobertura.sql). Verificar soporte de JSON en el paquete web antes de ofrecer SQL en vivo. Si falta, usar los campos del manifiesto leídos por la aplicación y etiquetar esa parte. |

### Condiciones técnicas que afectan al diseño

- **Progreso.** El [editor actual](../web/src/laboratorio-duckdb.ts) combina los retos de horarios y salidas y restaura borradores por posición. Añadir los nuevos al final o migrar primero a identificadores estables con una prueba de recuperación. Conservar enlaces antiguos, el orden del [menú](../web/src/guia.ts) y los accesos del [laboratorio](../web/src/laboratorio.ts).
- **Corrección.** Hoy se comparan valores convertidos a texto con filas ordenadas para la comprobación y se muestran hasta 40 filas en el laboratorio. Para tipos, validar el esquema además del valor. Para orden, comparar la secuencia explícita. Para resultados más largos, validar el conjunto completo antes de limitar la representación. Aceptar SQL equivalente que supere la segunda muestra.
- **Aislamiento.** La consola registra un CSV activo. Para combinar varias fuentes, preparar nombres diferenciados por ejercicio o relaciones temporales aisladas. Los datos mensuales pasan por el lector verificado. Evitar cargar dos archivos del mismo nombre de meses distintos en un registro compartido. Al cambiar de actividad, conservar el borrador y descartar únicamente el estado de trabajo que corresponda.
- **Coste.** Mantener Pages, la base `/flight-anatomy/`, la carga diferida y el objetivo de 0 €/mes. Usar muestras pequeñas o resúmenes para las vistas pedagógicas. Evitar descargar un catálogo, arrancar un segundo motor sin necesidad o añadir servicios y credenciales. Registrar peso de capturas, memoria y tiempo hasta la primera interacción antes de ampliar una muestra.

## Secuencia de trabajo y aceptación

**Primera entrega recomendada · fases 1 y 2.** Conectar el reloj de portada, el origen de los datos y la explicación de los 97 minutos. Las fases siguientes amplían la capacidad de consultar, reproducir y revisar ese resultado. El orden de construcción permite mantener el [menú actual](../PRODUCT.md) y sus siete páginas.

| Fase y lugar | Qué se diseña y qué hace el lector | Dependencia y criterio de salida |
| --- | --- | --- |
| **1. Rastrear una cifra** · Inicio, Caso, Arquitectura | Tras el minuto 80, mostrar los dos despegues, la fuente y el paso de 20:33–22:18 a 105 min. Sincronizar la selección de fase con el diagrama de procedencia. | Reutilizar el CSV, los hitos y el manifiesto. Desde Inicio y desde un enlace directo se identifican BTS, el día local y los dos relojes sin abrir ningún bloque. |
| **2. Explicar la diferencia** · Caso, Arquitectura, Reto final · [F8 y M8](practicas-duckdb-ducklake.md#8-evidencia) | Mostrar +92, +7 y −2 con barras a ambos lados de cero. Distinguir duración y retraso. Añadir el METAR y las estimaciones a la fase elegida. Alternar cobertura por operación o por hito. | Requiere la procedencia de la fase 1. El lector justifica +97 frente a +49, identifica los 55 min sin clasificar y distingue 869/874 operaciones de 3.474/3.496 hitos con METAR. En agosto puede consultar BTS sin trazas. |
| **3. Aprender a consultar** · Desde cero, Laboratorio · [F1 y M1](practicas-duckdb-ducklake.md#1-sesión), [F2 y M2](practicas-duckdb-ducklake.md#2-entrada) | Seguir tres filas desde CSV hasta pantalla. Cambiar una celda, comparar vista y copia, preservar los ceros iniciales y revisar un lote repetido. Situar CLI y PowerShell junto al ejemplo local. | Requiere recuperar borradores y aislar muestras. El lector diferencia «1 de 3» de «1 de 1», explica 16 frente a 20, conserva tres etiquetas y separa una copia exacta de un conflicto. |
| **4. Comprobar la unión** · Tecnología y taller del Caso · [F3 y M3](practicas-duckdb-ducklake.md#3-uniones) | Relacionar las dos operaciones con ocho hitos. Alternar vuelos, todos los hitos y solo despegues. Mostrar la clave y la cláusula que cambia junto a las barras. | Requiere el lector verificado de septiembre y el editor. El lector corrige 472 a 118 min, distingue la diferencia de 92 y conserva las dos filas del contraste de 26 min con un informe ausente. |
| **5. Reconstruir una versión** · Tecnología e Historial · [F4 y M4](practicas-duckdb-ducklake.md#4-catálogo), [F5 y M5](practicas-duckdb-ducklake.md#5-lectura) | Seguir un id entre dos snapshots. Comparar filas, esquema y archivos. Después desplazar un filtro sobre grupos de Parquet. Usar ventas para mostrar varios grupos y volver al perfil del lago. | Empezar con las grabaciones actuales. El lector explica dos totales de 40 con cinco y cuatro filas, la compactación que conserva 37 y los 40.960 € en ambos órdenes. Las capturas de metadatos y de orden se regeneran con los [comandos del README](../README.md#versiones-y-grupos-de-parquet). |
| **6. Mantener el historial** · Tecnología y Arquitectura · [F6 y M6](practicas-duckdb-ducklake.md#6-mantenimiento) | Mostrar filas en catálogo y Parquet antes y después del volcado. Mover el corte de retención sobre versiones y archivos compartidos. Comparar qué conserva cada formato de tabla. | Requiere la fase 5 y un catálogo desechable para F6. El lector comprueba los recuentos, identifica el informe que necesita S2 y distingue expiración de limpieza física. M6 es una simulación. |
| **7. Revisar una corrección** · Laboratorio opcional · [F7 y M7](practicas-duckdb-ducklake.md#7-revisión) | Contrastar propuesta, base y estado vigente de dos puertas ficticias. Mantener a la vista la celda conflictiva y la fecha de la exportación anterior. | Depende de vista y copia y de versiones. El lector localiza B04 frente a C09 aunque ambas alternativas cubran 2/2. Un cambio posterior exige revisar de nuevo. Implementar como modelo aislado inspirado en QoD. |

### Cómo validar el recorrido

En cada entrega, revisar la entrada por menú y por enlace directo en escritorio y a 390 px. Realizar estas tareas sin pistas verbales y registrar dónde el participante pierde la fuente, cambia de unidad o necesita abrir un bloque.

- **Primera visita.** Pedir que localice los dos relojes que justifican 105 min y que explique qué se sabe de los 55 min restantes sin clasificar. Éxito si distingue tiempo BTS, contexto meteorológico y estimación ADS-B sin desplegar información esencial.
- **Aprendizaje de SQL.** Pedir que pase de las tres salidas ficticias al par real, explique qué representa una fila y corrija la unión en otra muestra. Éxito si conserva el vuelo sin METAR y justifica la suma con sus filas.
- **Revisión técnica.** Partir del informe, recuperar mes, catálogo, snapshot, archivos y consulta. Cambiar de versión en el laboratorio y regresar al informe. Éxito si distingue el historial ficticio de la exportación real y puede explicar qué necesita para reproducirla.
- **Accesibilidad.** Completar el recorrido con teclado, comprobar el retorno al elemento de origen y contrastar el resultado con la tabla sin usar el color. Registrar aparte las acciones para experimentar y las necesarias para leer. Cada ejemplo resuelto debe poder leerse con cero aperturas de paneles.

### Pruebas que acompañarían a la implementación

1. **Datos y SQL.** Probar cada solución con la muestra normal y la de contraste. Cubrir nulos, ceros, empate, repetición exacta, contradicción, extremos temporales, rollback y reejecución. Si cambia el SQL web, ampliar la [prueba de paridad](../web/scripts/paridad.mjs) para DuckDB nativo y DuckDB-Wasm con los mismos archivos. Mantener intactos el contrato público y los lockfiles salvo decisión específica posterior.
2. **Grabaciones.** Guardar versión de motor y extensión, opciones efectivas, semilla o datos de entrada, sentencia, snapshot y resultado. Regenerar en un directorio temporal independiente. Comprobar filas visibles antes y después, incluido el acceso histórico. Para los nombres físicos variables, mostrar alias trazables.
3. **Rendimiento.** Verificar igualdad de resultados antes de comparar trabajo. Separar captura nativa y navegador. Documentar población, distribución, formato, compresión, número de archivos y grupos, hilos, hardware, versiones, caché y repeticiones. Informar tiempos y dispersión solo si se midieron. Un límite estimado o un tamaño comprimido debe conservar su propia etiqueta.
4. **Recorrido.** Comprobar enlaces directos y retorno, borradores previos, navegación con Tab, Enter y flechas, foco tras errores, lectura sin color, vista móvil de 390 px y cambio de tema. Verificar carga bajo la base de Pages, recarga, falta de ADS-B, error de hash y resultados tardíos de otra selección.
5. **Regresión del caso.** Conservar septiembre por defecto, JFK → LAX, los DL752 del 18 y del 25 y la comparación dentro de un solo mes. Distinguir el adelanto temporal de 15 min del caso, el de 20 min de su grabación y los minutos ficticios del laboratorio. Ejecutar las pruebas Python del repositorio, `npm --prefix web run check:data` y `npm --prefix web run build` cuando se implemente.

## Evidencia de esta revisión

| Comprobado en la revisión original del 19 de diciembre | Alcance |
| --- | --- |
| Lectura de las ocho fuentes y contraste con documentación primaria | El [análisis](analisis-fuentes-duckdb-ducklake.md) enlaza las referencias junto a cada decisión. La revisión de la demo externa fue de código y documentación. |
| Grabación de salidas, datos de ventas y perfil del lago | Recuentos y sumas de los siete estados de salidas con datos, límites de la tienda y recuentos de los perfiles existentes. No se regeneraron las capturas. |
| Parquet incluidos en la web | Se contrastaron las cinco huellas SHA-256 con los manifiestos. DuckDB nativo 2.0.1 confirmó 916 y 874 operaciones, 3.664 y 3.496 hitos y 3.496 y 3.474 asociaciones meteorológicas en agosto y septiembre respectivamente. |
| DL752 en septiembre | Se consultaron los ocho hitos, las fases, los METAR y las 18 filas ADS-B. La suma de las subfases coincide en microsegundos con cada una de las seis duraciones principales. La unión con todos los hitos devolvió 8 filas y 472 min. Al elegir despegue devolvió 2 filas y 118 min. El reparto de los 97 min fue +92, +7 y −2. |

**Comprobaciones del rediseño sobre la web actual.** Se revisaron en el navegador la portada, la guía técnica, el caso, Arquitectura y el laboratorio. A 390 px se inspeccionaron Desde cero, SQL libre, el acceso directo a `#motor` y los horarios. La prueba `npm --prefix web run check:data` confirmó la paridad del SQL existente y de los cinco Parquet de agosto y septiembre con DuckDB v2.0.1 y DuckDB-Wasm 1.32.0 (motor v1.4.3). Una consulta nativa adicional reprodujo las sumas de 472 y 118 min, los METAR de despegue y las seis sumas de subfases.

**Estado tras la fase 7.** Las siete fases y las 16 prácticas están implementadas. Queda la evaluación de comprensión con participantes.

En [F7](../web/laboratorio/index.html#f7) y [M7](../web/laboratorio/index.html#m7) el lector contrasta dos propuestas completas por id y conserva el informe anterior. La [prueba de navegador](../web/scripts/revisar-puertas.cjs) recorre la simulación con Edge y Playwright a 320, 390, 768 y 1366 px. Comprueba descarte, recarga, orden, conflicto, coincidencia, falta de política, nuevo aviso, publicación y exportación. Se verificó el acceso directo a las 16 prácticas a 390 y 1366 px. La comprobación de accesos no repite todas las variantes de las fases anteriores.

En [F6](../web/tecnologia/index.html#f6), la [prueba nativa](../tests/test_mantenimiento.py) compara cinco ensayos con la captura publicada. En [M6](../web/tecnologia/index.html#m6), la línea temporal, la matriz y la barra representan un catálogo ficticio. Se comprobó en Edge a 1366, 375 y 320 px la activación por teclado, el bloqueo con 7 días, la conservación de S2 con 14, los 36 MiB físicos, los 3 MiB candidatos y la recuperación tras recargar. A 390 px se siguieron los enlaces desde Arquitectura y Laboratorio. La [comparativa](../web/tecnologia/index.html#formatos) sigue una corrección y una columna nueva en cuatro formatos. Describe sus mecanismos documentados, sin medir tiempos entre motores.
