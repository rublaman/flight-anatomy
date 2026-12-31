# Arquitectura técnica de Anatomía de un vuelo

## 1. Vista de alto nivel

El visitante elige dos vuelos reales de la misma ruta dirigida y mes. La comparación muestra el tiempo en tierra antes de despegar, en el aire y en tierra tras aterrizar. Cada cifra abre los dos hitos que la delimitan. El detalle puede incluir subfases derivadas de la trayectoria y observaciones meteorológicas de los aeropuertos.

La web incluye **Nueva York–JFK → Los Ángeles–LAX** de agosto y septiembre de 2026, según la fecha local BTS. El lago prepara por separado cada ruta dirigida y mes. El navegador consulta la entrega estática del mes seleccionado. GitHub Pages es el destino de publicación, con un objetivo de infraestructura de 0 €/mes.

~~~mermaid
flowchart LR
    BTS["BTS · Tiempos de operación"]
    IEM["IEM · Meteorología aeroportuaria"]
    ADSB["adsb.lol · Trayectoria"]
    Proceso["Preparación local<br/>Normalizar hitos y calcular fases"]
    Entrega["Entrega validada<br/>Parquet y manifiesto"]
    Web["Comparador web<br/>Dos vuelos y su evidencia"]
    BTS --> Proceso
    IEM --> Proceso
    ADSB --> Proceso
    Proceso --> Entrega
    Entrega --> Web
~~~

La diferencia de una fase es B − A. Cuando se pueden calcular las tres fases en ambos vuelos, se destaca la diferencia que más contribuye en la dirección del total, incluidos los empates. Con un total de cero se muestran las compensaciones. Si falta evidencia se mantiene el tiempo válido de cada vuelo y solo se calcula B − A en las fases con ambos tiempos.

### El par inicial

Delta `DL752` operó el 18 y el 25 de septiembre con la misma matrícula, `N833MH`, y la misma hora programada de salida, 20:35 local. Las cuatro horas UTC de cada operación corresponden al día siguiente.

| Fase | DL752 del 18 sep. | DL752 del 25 sep. | Diferencia B − A |
| --- | ---: | ---: | ---: |
| Salida de puerta → despegue | 01:16–01:29 · 13 min | 00:33–02:18 · 105 min | +92 min |
| Despegue → aterrizaje | 01:29–06:28 · 299 min | 02:18–07:24 · 306 min | +7 min |
| Aterrizaje → llegada a puerta | 06:28–06:38 · 10 min | 07:24–07:32 · 8 min | −2 min |
| **Puerta a puerta** | **322 min** | **419 min** | **+97 min** |

El vuelo del 25 salió dos minutos antes del horario y llegó 49 minutos tarde. BTS registra 49 minutos de retraso de llegada en la categoría NAS. Esa categoría agrupa varias causas, entre ellas tráfico, operaciones, control aéreo y meteorología no extrema. La diferencia de 97 minutos entre ambos vuelos es una comparación de duraciones reales. [Definiciones de retraso de BTS](https://www.bts.gov/topics/airlines-and-airports/understanding-reporting-causes-flight-delays-and-cancellations)

## 2. Diseño técnico

La página web de [arquitectura interactiva](http://localhost:5173/flight-anatomy/arquitectura/) permite reproducir las etapas del diagrama, abrir su detalle e inspeccionar los manifiestos de los meses publicados. La URL identifica la etapa visible para poder compartir un enlace directo. Seleccionar un mes conserva el periodo al volver al comparador.

~~~mermaid
flowchart TB
    subgraph Local["Preparación local"]
        Originales["ZIP BTS · CSV IEM · JSON readsb"]
        Raw[("data/raw · Originales por SHA-256")]
        Preparar["cargar · Tablas temporales DuckDB<br/>Hitos, fases, METAR y estimaciones ADS-B"]
        Catalogo[("DuckLake · Catálogo y Parquet<br/>Un lote activo por ruta dirigida y mes")]
        Exportar["exportar --snapshot ID --ruta RUTA --mes MES<br/>Lectura fija, recuentos y contenido"]
        LotePublico["Entrega identificada por SHA-256 del manifiesto"]
        Originales --> Raw --> Preparar
        Preparar -->|"Validación y COMMIT"| Catalogo
        Catalogo -->|"Snapshot en solo lectura"| Exportar --> LotePublico
    end
    subgraph Publicacion["Compilación y publicación"]
        DatosWeb["web/public/datos<br/>Manifiesto y Parquet por mes"]
        CI["GitHub Actions<br/>Pruebas, paridad SQL y Vite"]
        Pages["Artefacto estático · GitHub Pages"]
        DatosWeb --> CI --> Pages
    end
    subgraph Cliente["Navegador"]
        Integridad["Lee el manifiesto y valida SHA-256 de los Parquet"]
        Worker["DuckDB-Wasm en un worker<br/>Índice de vuelos y consultas por dos IDs"]
        UI["TypeScript · Tabla, gráfico y hitos"]
        Integridad --> Worker --> UI
    end
    LotePublico -->|"Incorporación manual de la entrega"| DatosWeb
    Pages -->|"Recursos bajo /flight-anatomy/"| Integridad
~~~

| Componente | Responsabilidad y punto de entrada |
| --- | --- |
| Adquisición | `fuentes.py` descarga o importa los originales, resuelve su SHA-256 y valida las cabeceras requeridas. El ZIP de BTS se conserva intacto y su CSV se extrae a un directorio temporal. |
| Preparación | `pilot.py cargar` orquesta el lote. `modelo.py` ejecuta el SQL de reloj, selección y fases y enlaza METAR. `adsb.py` genera las estimaciones a partir de las trazas importadas. |
| Persistencia | `lago.py` crea o actualiza el catálogo, valida el conjunto y confirma la transacción. Los archivos del catálogo y los Parquet del lago viven en `data/lake`. |
| Exportación | `pilot.py exportar --snapshot ID --ruta RUTA --mes MES` abre el snapshot en solo lectura y escribe una entrega verificable en `data/pilot/entregas`. |
| Lectura web | `web/src/vuelos/datos.ts` valida y registra los archivos. `web/src/sql/` contiene las consultas compartidas con la prueba de paridad. TypeScript calcula los totales y las diferencias para la tabla y Plotly.js representa la comparación. |

### Fuentes y cobertura

| Fuente | Datos y uso |
| --- | --- |
| **BTS TranStats, Reporting Carrier On-Time Performance** | CSV mensuales dentro de ZIP. Los cuatro hitos operativos, los horarios, las duraciones declaradas y los indicadores de cancelación, desvío y retraso constituyen la base de la comparación. Las horas fuente tienen resolución de un minuto. La tabla cubre vuelos domésticos sin escala de las aerolíneas declarantes de EE. UU. [Archivos](https://transtats.bts.gov/PREZIP/) · [Campos](https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGJ) |
| **adsb.lol** | Trazas históricas por aeronave y día UTC con posición, altitud y velocidad. Las trazas nativas de N833MH de los días UTC 19 y 26 se enlazan a los vuelos de referencia para producir estimaciones. El detalle ADS-B se atribuye y se entrega por separado bajo ODbL 1.0. [Archivo y licencia](https://www.adsb.lol/docs/open-data/historical) |
| **METAR de los aeropuertos de la ruta** | Informes rutinarios y especiales de superficie, archivados por Iowa Environmental Mesonet. Cada hito puede mostrar viento, rachas, visibilidad, fenómenos, techo y hora del informe. [Archivo IEM](https://mesonet.agron.iastate.edu/request/download.phtml) |

La entrega web de JFK → LAX contiene **916 operaciones en agosto**, 876 comparables, y **874 en septiembre**, 869 comparables. Los dos DL752 de septiembre cuentan con detalle ADS-B. Un vuelo es comparable cuando tiene las tres fases en estado `ok`. El estado `completado` indica que la operación se realizó sin desvío. [Cobertura por ruta y mes](datalake.md#2-qué-contiene-el-catálogo-activo)

### Modelo canónico

| Tabla | Clave lógica | Grano y contenido |
| --- | --- | --- |
| `identidad` | `id_catalogo` | Una identidad UUID por catálogo. |
| `lotes` | `id_lote` | Ruta, intervalo de fechas locales, inventario de entradas, revisión de reglas y recuentos por fase. Cada ventana activa de una ruta tiene un lote. |
| `vuelos` | `id_vuelo` | Una operación BTS con horario, estado, matrícula, retrasos reportados, total informado y campos de primera salida y tiempo adicional fuera de puerta cuando BTS los aporta. |
| `hitos` | `id_vuelo, tipo_hito` | Cuatro filas por vuelo. Contienen el campo BTS, el reloj local, el instante UTC, el estado y, si procede, el METAR. |
| `duraciones` | `id_vuelo, fase` | Tres filas por vuelo. Contienen las referencias a ambos hitos, el estado y la duración. |
| `detalle_adsb` | `id_vuelo, fase, subfase` | Estimaciones y tiempo sin clasificar. Los límites UTC se guardan cuando la fila representa un intervalo único. |

La clave del vuelo tiene la forma `bts/fecha_local/id_dot/número/origen/destino/hora_programada`. Una corrección de horarios programados puede cambiarla. El reemplazo íntegro del lote elimina filas anteriores aunque cambie la clave. Los hitos, duraciones y estimaciones referencian al vuelo de su mismo lote. Las duraciones referencian a ambos hitos por su tipo y vuelo.

## 3. Reglas operativas y de enriquecimiento

### BTS y husos horarios

| Hito | Campo BTS | Zona del reloj |
| --- | --- | --- |
| Salida de puerta | `DepTime` | Origen |
| Despegue | `WheelsOff` | Origen |
| Aterrizaje | `WheelsOn` | Destino |
| Llegada a puerta | `ArrTime` | Destino |

Se filtra por ruta dirigida y por `FlightDate` de BTS en la ventana semiabierta. Cada aeropuerto tiene su zona IANA en `flight_anatomy/rutas.py`. Se reconstruyen las anclas de puerta con la fecha local programada, el horario, el tiempo programado y los retrasos. Cada ancla debe coincidir con el reloj de puerta publicado. El despegue toma el primer reloj compatible a partir de la salida y el aterrizaje el último hasta la llegada. Se acepta `2400` como medianoche. Los días vecinos se resuelven por calendario local. Un reloj local ambiguo o inexistente al cambiar la hora estacional queda sin instante UTC.

Una fase es `ok` cuando sus extremos se pueden ubicar en UTC, el orden es válido y la diferencia concuerda con `TaxiOut`, `AirTime` o `TaxiIn` cuando se informa ese valor. Los otros estados son `ausente`, `orden_invalido`, `inconsistente` y `no_aplica`. Un intervalo de cero minutos puede ser válido a la resolución de BTS. Se retienen los hitos disponibles y la duración de una fase inválida es `NULL`. Se colapsan copias idénticas y se aborta ante valores contradictorios para una misma clave.

Si las tres fases tienen duración y BTS aporta `ActualElapsedTime`, su suma debe coincidir exactamente con ese total. `CarrierDelay` y `LateAircraftDelay` conservan la atribución publicada por BTS. `FirstDepTime`, `TotalAddGTime` y `LongestAddGTime` aportan la primera salida de puerta, el tiempo adicional acumulado y el mayor tramo adicional fuera de puerta en los casos reportados de regreso o cancelación. Esos campos se mantienen aparte de los cuatro hitos que delimitan las fases. [Campos BTS](https://www.transtats.bts.gov/Fields.asp?gnoyr_VQ=FGJ)

### METAR

Se vincula el último informe de la estación del aeropuerto dentro de `[hito − 60 min, hito]`. Si hay varias variantes distintas a esa última hora, se marca `ambiguo`. Si no hay observación en la ventana o el hito carece de instante, se marca `sin_datos`. Un informe seleccionado conserva el texto, su fecha UTC, el SHA-256 del CSV y los campos meteorológicos disponibles. El viento es de superficie. La comparación presenta las condiciones observadas independientemente de las categorías de retraso.

El 25, el informe JFK anterior al despegue registró lluvia ligera y viento de 26 kt con rachas de 38 kt. El 18, el informe equivalente registró 7 kt y 10 millas de visibilidad. [Archivo de observaciones](https://mesonet.agron.iastate.edu/request/download.phtml)

### Detalle ADS-B

Se empareja cada día UTC con la fecha local de un DL752, se valida la correspondencia de `N833MH` con `ab649a` y se exige al menos una muestra `DAL752` dentro de la ventana. El algoritmo recorta las observaciones a los hitos de BTS. Las subfases son estimaciones y su suma conserva el tiempo de la fase padre.

- **Tierra.** Se consideran pares de posiciones recientes en tierra separados hasta 30 s. Se estima movimiento si ambas velocidades son de al menos 5 kt. Se estima parada o movimiento muy lento si ambas son de hasta 2 kt. Se deja el resto como `sin_clasificar`. Esto mide el comportamiento observado, incluida la carrera en pista cuando consta en los datos.
- **Aire.** El crucero exploratorio comienza en el primer tramo mantenido y termina en el último. Un candidato dura al menos 180 s, está al menos a 29.000 ft, tiene una variación de hasta 250 ft respecto a su nivel y separa sus muestras como máximo 45 s. Se conserva el margen de ascenso y descenso dentro de los hitos de BTS. Si faltan tramos válidos, el tiempo completo queda `sin_clasificar`.

El 25 se estiman aproximadamente **40 min detenido o casi detenido**, **10 min en movimiento** y **55 min sin clasificar** dentro de los 105 min antes del despegue. Las estimaciones en aire para el 18 y el 25 son, respectivamente, ascenso de 21 y 18 min, crucero de 253 y 266 min y descenso de 25 y 22 min. El embarque, el retroceso y el deshielo como operaciones requieren registros del aeropuerto, aerolínea o agente de asistencia. [Esquema de la traza](https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons) · [Hitos de la OACI](https://www.icao.int/sites/default/files/WACAF/MeetingDocs/2025/Pre-Validation%20Workshop/Implementation-ACDM%20Generic%20Documents%20-%209%20juin%202025/A-CDM-Data-Checklist-Template.pdf)

## 4. Persistencia y trazabilidad

El catálogo local está en `data/lake/catalog.duckdb` y contiene los metadatos de DuckLake. Las filas se guardan en `data/lake/parquet/main/<tabla>`. La ruta y la fecha se almacenan en columnas. [Directorios, columnas, cargas y consultas del lago](datalake.md)

| Identificador | Qué identifica | Dónde se registra |
| --- | --- | --- |
| `lote.id` | Ruta, ventana, inventario de originales ordenado y deduplicado, y SHA-256 del código y SQL de preparación. | `lago.lotes` y manifiesto. |
| `id_catalogo` + `snapshots.id` | Versión confirmada dentro de un catálogo DuckLake concreto. | Catálogo y manifiesto. |
| SHA-256 de `manifest.json` | Entrega concreta, incluidos los SHA-256 de todos sus Parquet. | Nombre de la carpeta de exportación. |

1. **Preparar.** Se valida cada entrada y se calcula su huella. Los originales se archivan fuera de Git en `data/raw/<tipo>/<nombre>/<sha256>.<extensión>`. Si hay varias revisiones para un nombre, se elige explícitamente la que entra en el lote. El manifiesto registra los bytes, la URL, la cobertura, la atribución y la licencia disponible.
2. **Confirmar.** Ejecuta una carga a la vez por catálogo local. Si el lote ya es el activo de esa ventana, se valida y se reutiliza el snapshot vigente. Si cambia, la transacción retira las filas previas de esa ruta y ventana e inserta las nuevas. Antes del commit se validan unicidad, referencias, recuentos, hitos por vuelo, concordancia con BTS y evidencia opcional. Una validación fallida activa el rollback. La primera carga mensual de septiembre JFK–LAX amplía la ventana original del piloto, que se conserva en su snapshot.
3. **Exportar.** Se lee un snapshot explícito en solo lectura y se revalida el lote. Se escriben Parquet ordenados con ZSTD en un directorio temporal, se contrastan sus recuentos y contenido con el snapshot y se generan sus huellas. Se mueve la entrega terminada a su ruta definitiva. Si esa ruta ya existe, se comprueba que los archivos coincidan y se reutiliza. [Snapshots de DuckLake](https://ducklake.select/docs/stable/duckdb/usage/snapshots)

Para seguir una duración hasta su fuente, usa el `id_vuelo` en los dos hitos de la fase. `id_evento` añade el campo al identificador de operación BTS. El original BTS se identifica por el inventario del lote. Para METAR y ADS-B, enlaza `metar_sha256` o `fuente_sha256` con `fuentes[].sha256` en el manifiesto.

### Límites de consistencia

| Etapa | Unidad que se acepta completa | Efecto de un fallo |
| --- | --- | --- |
| Adquisición | Un original por huella. | Se puede conservar un original ya archivado aunque falle otra descarga o la preparación posterior. El lote activo conserva su snapshot. |
| Carga | Una ruta dirigida y un mes. | Si falla la preparación o la validación previa al commit, la revisión no sustituye al lote activo. Los demás meses y rutas tienen transacciones independientes. |
| Exportación | Un manifiesto y sus Parquet desde un snapshot fijo. | La entrega se incorpora a su carpeta definitiva después de verificarla. El catálogo conserva el lote confirmado aunque haya que repetir la exportación. |
| Publicación | Una compilación de la web y sus entregas. | El despliegue depende de las comprobaciones de GitHub Actions. Las URLs de datos actuales están ligadas al mes y pueden reutilizarse en el siguiente despliegue. Una pestaña abierta puede solicitar una revisión posterior usando un manifiesto que ya había leído. |

El número de snapshot es global al catálogo. Un lote sin cambios puede quedar activo en varios snapshots, como septiembre en los snapshots 7 y 13. Para reproducir los bytes de una entrega, usa el catálogo y el snapshot indicados en su manifiesto. Exportar el mismo lote desde otro snapshot cambia al menos la referencia del manifiesto.

## 5. Contrato público y ejecución web

| Archivo | Grano y campos del contrato 3 |
| --- | --- |
| `vuelos.parquet` | Una fila por `id_vuelo`. Incluye los retrasos `retraso_aerolinea_min` y `retraso_avion_anterior_min`, el reloj `primera_salida_puerta_local VARCHAR`, `tiempo_adicional_tierra_min`, `mayor_tramo_adicional_tierra_min` y `total_reportado_min`. Los minutos BTS son `INTEGER` y los microsegundos de cada fase son `BIGINT`. Se conserva un estado por fase. |
| `hitos.parquet` | Una fila por `(id_vuelo, tipo_hito)`. Incluye campo BTS, reloj local, aeropuerto, estado operativo, ID del evento y estado METAR. `instante_utc_us` y `metar_utc_us` son `BIGINT`. Direcciones y techo son `INTEGER`, viento, racha y visibilidad son `DOUBLE`. El texto METAR, los fenómenos y `metar_sha256` son `VARCHAR`. |
| `adsb.parquet` | Archivo opcional. Una fila por `(id_vuelo, fase, subfase)` con estado, duración no negativa `BIGINT`, límites UTC opcionales `BIGINT` y `fuente_sha256 VARCHAR`. |
| `manifest.json` | Versión del contrato, ruta, ventana, unidad temporal, catálogo y snapshot, identidad del lote, revisión de reglas, fuentes, versiones de motor, fases, par inicial y recuentos. Incluye cancelados, desviados y `cobertura_fases` con elegibles, duraciones válidas y desglose por estado. `archivos` enumera las huellas SHA-256 y filas de cada Parquet. Si hay ADS-B, se incluye su atribución y licencia ODbL 1.0. |

Los valores temporales viajan en microsegundos enteros. Los instantes son UTC y las duraciones son intervalos. `NULL` conserva la falta de evidencia junto a su estado. Cero representa una duración válida de cero minutos o, en ADS-B, cero segundos clasificados en una categoría. Los nulos meteorológicos también pueden corresponder a campos que el informe seleccionado no publica.

1. El navegador selecciona el mes a partir de `?mes=AAAA-MM` y de `web/src/datos/periodos.json`. Septiembre conserva la ruta de datos `/flight-anatomy/datos/`. Agosto usa `/flight-anatomy/datos/2026-08/`. La web verifica la versión, la ruta y los límites del mes en su manifiesto antes de inicializar DuckDB-Wasm. Los manifiestos, los Parquet y el motor se sirven desde el mismo origen.
2. Cada Parquet se verifica contra su SHA-256 antes de registrar sus bytes en el worker. `vuelos.sql` carga el selector. Al abrir la comparación se solicitan los hitos y, si figura en el manifiesto, ADS-B. Ambos detalles se consultan con sentencias preparadas y dos IDs.
3. El SQL proyecta los microsegundos como texto decimal al cruzar al cliente. TypeScript calcula los totales y B − A con `BigInt` y convierte a minutos para presentar la tabla y el gráfico. Las respuestas de una selección anterior se descartan.

El lector de Parquet y los ejercicios abren sesiones independientes con [el mismo inicializador](../web/src/duckdb/motor.ts). Para elegir el módulo Wasm y su worker locales se usa [`selectBundle` de DuckDB-Wasm 1.32.0](https://github.com/duckdb/duckdb-wasm/blob/v1.32.0/packages/duckdb-wasm/README.md). En navegadores compatibles, la variante EH permite mostrar el error de SQL que devuelve el motor. La variante de compatibilidad MVP puede ocultar ese diagnóstico tras un [error interno de gestión de excepciones](https://github.com/duckdb/duckdb-wasm/issues/2267). La medida de inicio va desde la creación del worker hasta la instanciación del módulo, antes de abrir la conexión.

| Situación | Respuesta actual |
| --- | --- |
| Error del manifiesto, Wasm o Parquet de vuelos | El comparador muestra que no pudo abrir el piloto y ofrece volver a cargar. |
| Error de lectura, integridad o consulta de hitos | Se conserva la comparación de tiempos y el panel de evidencia ofrece reintentar el detalle. |
| Error de ADS-B cuando figura en el manifiesto | El comparador muestra los hitos BTS y el METAR antes de solicitar las trazas. El reintento vuelve a consultar solo ADS-B y conserva las fichas visibles. |
| Ausencia de traza, METAR o fase según los estados de datos | Se conserva la evidencia disponible y se indica el dato ausente. |
| Error al renderizar Plotly | La tabla sigue disponible. Sus botones permiten abrir los hitos con teclado. |

Un cambio incompatible de nombres, tipos, unidades o semántica requiere incrementar la versión del contrato y actualizar juntos exportador, manifiesto, SQL web, tipos y pruebas. Una corrección de datos o de una regla compatible genera una nueva identidad de lote o entrega según qué parte cambie.

### Cobertura e informe

Al llegar a F8, Arquitectura abre los Parquet del mes seleccionado con el lector verificado. El segundo mes se solicita bajo demanda. Cada lectura usa su propio worker, que se cierra tras obtener los grupos de operaciones y de hitos. La página conserva los agregados en memoria para cambiar de unidad sin repetir la descarga. Si los recuentos difieren del manifiesto se detiene la comparación. La variante ficticia resta un comparable en memoria.

M8 usa la conexión del comparador. Contrasta los seis intervalos con las diferencias de sus extremos UTC en microsegundos. El texto se guarda en `sessionStorage` junto a la referencia de catálogo, snapshot, huellas, pareja y fase. Un cambio de referencia exige volver a comprobarlo. No se altera el contrato de exportación.

### Demostración de consultas

La guía del DL752 conecta los horarios de septiembre, el taller SQL, la comparación real, la simulación, el historial y la conclusión. Los horarios y la simulación parten de la misma muestra dl752.csv. La tabla didáctica temporal vuelos se recrea con taller.sql antes de cada consulta guiada. El día es el número del día local de septiembre y las horas son marcas de tiempo UTC. Las seis consultas iniciales y sus soluciones se ejecutan tanto en DuckDB-Wasm como en DuckDB nativo durante la prueba de paridad. La muestra original se contrasta con los Parquet. Las ediciones del taller quedan aisladas del comparador y de la simulación.

La lista de páginas en `web/src/navegacion/guia.ts` ordena la cabecera, el recorrido de portada y los enlaces a la página anterior y siguiente. El recorrido sigue Inicio, Desde cero, DuckDB y DuckLake, Caso DL752, Arquitectura, Laboratorio y Reto final. La cabecera indica la página de la URL. El índice de cada página sigue el desplazamiento y enlaza a los capítulos con anclas que se pueden compartir. En pantallas anchas acompaña la lectura en el margen derecho. En pantallas estrechas se abre desde un control que también indica el capítulo activo. Los seis pasos del caso se montan en una sola página y su índice toma el orden de los elementos con `data-capitulo`. Tras el sexto paso se pueden consultar los datos y la consola SQL. Cada vuelo muestra los dos campos de BTS de la fase seleccionada y su meteorología. Los identificadores y los partes originales se agrupan por vuelo. Cuando el comparador se abre desde el reto final, muestra un enlace de vuelta a la investigación o al informe.

El laboratorio abre en SQL libre. El índice agrupa las actividades en Consultas, DuckLake y Revisión de datos. En móvil, «Ejercicios» indica la actividad abierta. Las prácticas tienen nombres descriptivos. Se mantienen los identificadores de las anclas y del progreso guardado. Un único selector agrupa los ejercicios de la consola y señala los ya comprobados. Los enlaces antiguos del laboratorio a `#duckdb`, `#experimento`, `#vuelos` y `#versiones` redirigen al paso correspondiente del caso. La consola guiada y la de SQL libre comparten la plantilla `consola-sql.html`, con una instancia en cada página. La portada calcula los tiempos transcurridos a partir de los cuatro relojes de `dl752.csv`. En el ejercicio de mayor duración, una segunda muestra adelanta el resultado del día 18 al primer puesto. El resumen permite filtrar cuatro filas ficticias con SQL antes de pasar al mes completo.

El [reto final](http://localhost:5173/flight-anatomy/otro-vuelo/) abre una conexión aislada de DuckDB-Wasm y comprueba el filtro inicial en las cuatro muestras de `casos-filtro.json`. La investigación posterior usa los archivos verificados de septiembre. La vista temporal `viajes` de `web/src/sql/vuelos/viajes.sql` agrupa los cuatro hitos por vuelo para las operaciones completadas con tres fases válidas. El día es local y las columnas de horas son marcas UTC. La paridad comprueba la unicidad de la combinación de vuelo y día en esa entrega.

El visitante obtiene con SQL las fechas de uno o dos números de vuelo y escoge dos viajes. Se contrastan las tres duraciones calculadas por SQL con los valores publicados, sin exigir un orden de filas concreto. Una segunda ejecución sobre una copia lógica de los horarios modifica las duraciones en uno, dos y tres minutos respectivamente para detectar cifras constantes. Solo se usa para evaluar la consulta. El visitante interpreta B − A, el mayor cambio absoluto con su signo y el límite de la evidencia. La redacción es libre. Se comprueban las cifras, la dirección del cambio y qué se deduce de los cuatro relojes. El texto personal queda pendiente de revisión por el visitante.

Antes de investigar vuelos reales, el reto ofrece una práctica opcional con dos horarios ficticios. La comprobación de las restas se hace en la página y queda fuera de las cuatro partes del informe. En el laboratorio, `#practicar-sql` abre los ejercicios con salidas ficticias en la misma consola DuckDB-Wasm que usa `#sql-libre`. Cada ejercicio conserva su borrador y se comprueba con el resultado esperado del CSV correspondiente. El laboratorio guarda sus borradores y progreso en `localStorage` y recupera los del almacenamiento anterior al abrirse por primera vez.

Los parámetros `a` y `b` identifican la pareja dentro del mes. El parámetro `reto` permite volver a la interpretación o al informe. En la misma pestaña, `sessionStorage` conserva borradores, selección y progreso. Al reabrir el reto se verifica la entrega. Si cambian el catálogo, el snapshot o las huellas de vuelos o hitos, se conserva el SQL y se pide comprobar de nuevo la investigación. El ejercicio de historial compara las versiones 2 y 3 de la grabación de salidas ficticias e incluye la suma de septiembre para DL752. La última parte evalúa qué herramienta usar. El informe de texto incluye la vista, consultas, referencias, huellas y conclusión. Se invalida al modificar una respuesta.

La sección [Desde cero](http://localhost:5173/flight-anatomy/aprende/) ejecuta la suma, la media y el recuento sobre tres salidas ficticias. La corrección usa la grabación de `laboratorio-ducklake.json`. La paridad comprueba las tres operaciones con cada filtro, la suma por vuelo y la consulta de fecha sobre variantes de la muestra. Los enlaces a `#historial-real` abren la práctica de la guía técnica con las capturas de `dl752-ducklake.json`. Cada catálogo tiene su propia numeración.

La [guía del motor y el catálogo](http://localhost:5173/flight-anatomy/tecnologia/) explica la ejecución de una consulta y las lecturas y escrituras de DuckLake mediante esquemas interactivos. Son esquemas conceptuales, independientes de los datos publicados. La comparativa distingue los formatos de tabla de los motores y enlaza las especificaciones de cada formato.

La [práctica con ventas](http://localhost:5173/flight-anatomy/tecnologia/#tienda) usa 12.288 filas sintéticas. La ilustración calcula los grupos candidatos a partir de los límites del mes en cada grupo de Parquet. La comprobación opcional genera los dos archivos y consulta las estadísticas y el total en un worker de DuckDB-Wasm que se cierra al terminar. La paridad crea ambos archivos en una carpeta temporal y los lee también con DuckDB nativo. La comparación enseña qué trabajo puede evitar el lector, sin estimar tiempos ni bytes transferidos.

La tienda reproduce tres snapshots de un catálogo DuckLake temporal. Con la extensión instalada, `uv run --locked --no-python-downloads python web/scripts/capturar-ventas.py` regenera `web/src/datos/capturas/ventas.json`. El script comprueba los importes, los límites de los grupos, los archivos de datos y borrados y la incorporación de una columna sin reescribir los Parquet. Esta práctica es independiente de las entregas de vuelos.

Las prácticas de septiembre de la guía se leen directamente en `#motor`, `#parquet` y `#almacenamiento`. Las pistas, soluciones, scripts largos y registros originales se consultan bajo demanda. Los avisos amarillos señalan errores de interpretación. Los rojos indican riesgo de pérdida, doble recuento o conflicto de datos.

El gráfico de vista y copia usa los minutos de las versiones 2 y 3 del ejemplo ficticio. La línea temporal de visibilidad de archivos ilustra un catálogo conceptual independiente con seis versiones. En el laboratorio, el esquema de filas representa la operación elegida antes de resolverla. DuckDB-Wasm calcula la respuesta al comprobar la predicción.

En la guía técnica, al ejecutar una consulta o medir las columnas se abre una sesión de DuckDB-Wasm con el lector verificado de septiembre (snapshot 7) y el inspector de planes del comparador. El SQL fijo en `web/src/sql/guia/guia-*.sql` se contrasta con DuckDB nativo. El ejemplo de vectores representa una selección sobre las cuatro filas devueltas, sin instrumentar el interior del motor. El tamaño comprimido por columna se obtiene con `parquet_metadata`. El navegador descarga y verifica el archivo completo.

En [¿Son 97 minutos de retraso?](http://localhost:5173/flight-anatomy/tecnologia/?consulta=fases#motor), la guía alterna `guia-fases.sql` y `guia-fases-mes.sql`. El lector muestra hasta 25 filas y conserva el recuento completo. La comprobación cuenta los DL752 en la colección mensual de la sesión y reconstruye las duraciones con los ocho instantes UTC de `hitos.parquet`, restados en microsegundos enteros. Solo se persisten el filtro y las respuestas del alumno. Tras recargar hay que ejecutar de nuevo ambas consultas.

El inspector conserva la tabla, indica si muestra una parte de las filas y compara estimación y salida dentro de un mismo operador. La vista en vivo ejecuta `EXPLAIN (ANALYZE, FORMAT JSON)` en el worker de la guía. Las vistas nativas solicitan [motor-dl752.json](../web/public/capturas/motor-dl752.json) bajo demanda. Primero verifican el [SHA-256 de la captura completa](../web/src/datos/capturas/motor-dl752.json) con saltos de línea LF. Después contrastan escenario, motor, catálogo, snapshot, SHA-256 del Parquet, parámetros y SQL. Un fallo deja disponible la consulta en vivo. El JSON original se conserva junto al árbol adaptado. Cada motor mantiene sus propios contadores de lectura.

Para regenerar las dos capturas desde la raíz, ejecuta `uv run --locked --no-python-downloads python web/scripts/capturar-motor.py`. El script consulta únicamente el Parquet publicado de septiembre. Genera el [SQL optimizado](https://duckdb.org/docs/2.0/sql/statements/profiling#explain-sql) y el [perfil nativo](https://duckdb.org/docs/2.0/dev/metrics) por separado. Con `--comprobar`, incluido en `npm --prefix web run check:data`, valida la procedencia y el árbol guardado y ejecuta las reescrituras guardadas y recién generadas para comparar nombres, tipos y filas en orden.

El [mapa de versiones](http://localhost:5173/flight-anatomy/laboratorio/#m4) y la [reproducción de operaciones](http://localhost:5173/flight-anatomy/laboratorio/#ducklake-nativo) usan el inventario de cada captura de `laboratorio-ducklake.json`. En cada archivo se excluyen las posiciones borradas y se conectan las dos lecturas por el ID de la salida. El nombre del archivo y la posición explican dónde se leyó cada fila en el momento de la captura. La posición empieza en cero en cada Parquet y puede cambiar tras compactar. En V2 y V4 el total coincide aunque cambien las filas. En V6 y V7 se conservan las salidas y cambian los archivos.

En [F4](http://localhost:5173/flight-anatomy/laboratorio/#f4) se aplica la [especificación de visibilidad de DuckLake 1.1](https://ducklake.select/docs/stable/specification/queries) al inventario grabado. En V3 se excluye la posición 0 de `datos-01.parquet`. La posición 0 de `datos-03.parquet` conserva la corrección. La suma física de 30 minutos para el DL752 de septiembre depende de los archivos observados antes de compactar. [La exportación del Laboratorio](../web/public/capturas/salidas-v3.parquet) fija V3 y contiene la tabla completa, con cinco ID y 44 minutos. La novena operación de la grabación original sigue exportando V2. El catálogo del piloto y el de `primer_lago.py` son independientes.

El [consumidor de M4](http://localhost:5173/flight-anatomy/laboratorio/#incremental) simula una copia por catálogo y tabla con la última versión aplicada. La [función de la extensión `table_changes`](https://ducklake.select/docs/stable/duckdb/advanced_features/data_change_feed) incluye ambos límites. Para avanzar desde V2 hasta V3 se piden los cambios 3…3. Cada versión se aplica primero retirando bajas e imágenes anteriores y luego incorporando altas e imágenes posteriores. La simulación contrasta todas las columnas por ID con la consulta histórica antes de guardar filas y versión juntas. Omite las versiones ya aplicadas. Ante un hueco permite reconstruir la versión completa desde el inventario y repetir el contraste.

Para regenerar estas capturas y el Parquet usa `uv run --locked --no-python-downloads python web/scripts/generar-laboratorio.py`. Con `--comprobar`, incluido en `check:data`, recrea el catálogo temporal y compara las capturas sin sobrescribirlas. Las rutas con UUID dentro de los archivos de borrado cambian en cada ejecución. Se validan sus asociaciones y posiciones. [historial.json](../web/public/capturas/historial.json) conserva las huellas originales, las versiones, la fecha, los parámetros y el SQL. El navegador lo solicita al reproducir o aplicar cambios y contrasta su SHA-256 con `metadatos.json` y la huella de la grabación base. En F4 verifica también el Parquet y los dos manifiestos del piloto. La descarga reutiliza los bytes verificados de V3. Restaurar o repetir la lectura revoca el enlace anterior. Estas actividades funcionan sin ejecutar DuckLake en el navegador.

La guía incluye dos modelos independientes de esas capturas. En [escrituras simultáneas](http://localhost:5173/flight-anatomy/tecnologia/#concurrencia), una lectura abierta mantiene V8 y otra posterior ve los cambios confirmados. Los tres escenarios ilustran el [aislamiento](https://ducklake.select/docs/stable/duckdb/advanced_features/transactions) y la [resolución de conflictos de DuckLake](https://ducklake.select/docs/stable/duckdb/advanced_features/conflict_resolution). En [retención](http://localhost:5173/flight-anatomy/tecnologia/#m6), cada archivo se cuenta una sola vez cuando pierde su última referencia. El corte de siete días dejaría A y C sin referencias y el de catorce solo A. La espera de 48 horas es una regla del ensayo. Ningún control de estos dos modelos modifica el catálogo.

Las [prácticas de ingeniería](http://localhost:5173/flight-anatomy/laboratorio/#avisos) solicitan [ingenieria.json](../web/public/capturas/ingenieria.json) al reproducir el ensayo. Se verifica la huella del contenido JSON, la grabación de M4 y las versiones. Para vuelos similares se validan también el catálogo, el snapshot y el SHA-256 del Parquet contra el manifiesto de septiembre. La interfaz oculta la evidencia incompatible, permite reintentar y conserva los borradores por ejercicio. Al volver a cargar la página hay que reproducir la captura para comprobar las respuestas.

- El [generador](../web/scripts/capturar-ingenieria.py) guarda el aviso original y proyecta ID y minutos desde [VARIANT](https://duckdb.org/docs/2.0/sql/data_types/variant). Rechaza claves repetidas antes de [MERGE](https://duckdb.org/docs/2.0/sql/statements/merge_into). DuckDB 2.0.1 devolvió `MERGE INTO is not supported on tables with triggers` en la prueba directa. Por eso se combina en una tabla auxiliar y solo los valores distintos pasan a la tabla auditada mediante UPDATE. El [trigger de sentencia](https://duckdb.org/docs/2.0/sql/statements/create_trigger) empareja OLD y NEW por clave dentro de la misma transacción.
- La copia de M4 usa sus propios snapshots C2…C5. La extensión ensaya la [evolución del esquema](https://ducklake.select/docs/stable/duckdb/usage/schema_evolution), la [compactación](https://ducklake.select/docs/stable/duckdb/maintenance/merge_adjacent_files) y una [previsión de expiración](https://ducklake.select/docs/stable/duckdb/maintenance/expire_snapshots). Se comparan las filas ordenadas por ID y el esquema de cada versión antes y después. Se distinguen los inventarios originales de las relecturas. Los alias F1…F5 identifican archivos dentro de este ensayo. El UUID que contiene el Parquet de borrado cambia al regenerarlo. Se verifica la posición excluida y su ID y se conserva la huella de la grabación.
- M7 compara la versión revisada con la vigente antes de publicar y deja en pie el aviso de Operaciones si se cancela la propuesta. Es una simulación local de revisión humana. La guía ilustra por separado los conflictos de la extensión.
- [NEAREST](https://duckdb.org/docs/2.0/sql/query_syntax/from#nearest-joins) compara operaciones completas de la misma ruta dirigida y ventana local BTS. Para N candidatos, ordena por la suma de diferencias absolutas de las tres duraciones en microsegundos multiplicada por N + 1 y añade el rango del ID entre 1 y N. El rango solo deshace empates, incluso en el tercer puesto. Se muestra la distancia original en minutos. La comprobación independiente ordena en Python por distancia e ID.

Para regenerar la evidencia ejecuta `uv run --locked --no-python-downloads python web/scripts/capturar-ingenieria.py`. Con `--comprobar`, incluido en `check:data`, compara el ensayo con la captura guardada sin actualizarla. El contrato 3 y el catálogo del piloto se mantienen intactos.

Las consultas históricas de la web reproducen capturas. El ejemplo descargable `web/ejemplos/primer_lago.py` ejecuta las escrituras con DuckDB nativo en una carpeta nueva. El catálogo de la práctica y sus dos transacciones son independientes del lago del piloto.

Inicio, Horarios y el mapa de Arquitectura comparten `web/src/vuelos/rastro.ts`. Presentan el extracto UTC de `dl752.csv` en la zona del aeropuerto y restan los instantes del extracto con precisión de minuto. El parámetro `tramo` selecciona salida (0), aire (1) o llegada (2). El parámetro `utc=1` da prioridad a UTC en Horarios. El mapa consulta el manifiesto para identificar la versión y los originales. Las cifras del ejemplo proceden del extracto y se contrastan con los Parquet en `check:data`. El mapa no descarga el ZIP ni lee el catálogo local.

El explorador de `arquitectura/#raw` reconstruye el árbol del lote a partir del manifiesto. Muestra una selección de campos de los originales y los resultados de la preparación en DuckDB nativo para el DL752 de los días 18 y 25. Solo presenta la captura si coinciden el mes, el identificador de lote y las huellas de las entradas. Las trazas de adsb.lol y sus derivados conservan la licencia ODbL 1.0.

Para regenerar `web/src/datos/piloto/raw-ejemplos.json` desde la raíz, con los originales de los meses publicados en `data/raw` y la exportación en `web/public/datos`, ejecuta `uv run --locked --no-python-downloads python -m scripts.capturar_raw`. El script verifica cada SHA-256, ejecuta `modelo.preparar` y `adsb.enriquecer` en memoria y contrasta recuentos, hitos, meteorología del despegue, duraciones y subfases de salida disponibles con la entrega. No escribe en DuckLake. En el navegador, cambiar de archivo o de fecha solo selecciona otra muestra.

El enlace **Cómo salen los 92 min** del par inicial lleva al recorrido visible de la fase seleccionada con los relojes BTS, sus instantes UTC y las duraciones de los vuelos seleccionados. El recorrido enlaza el manifiesto del mes y abre la consulta de hitos en DuckDB-Wasm con los mismos vuelos.

El esquema interactivo del comparador recorre la ingesta, las transformaciones, el modelo y la publicación. La página de arquitectura incluye la consulta nativa que contrasta los 13 y 105 minutos del DL752 en el snapshot 7, además del comando de carga y el SQL de inventario por snapshot. La vista del modelo muestra columnas, tipos, recuentos y Parquet visibles de los snapshots locales 1, 7 y 13. Las claves del diagrama describen las relaciones lógicas que valida la carga. Los perfiles se generan con conexiones de solo lectura y la web estática sirve el resultado.

La consola **DuckDB-Wasm** del comparador ejecuta las mismas sentencias de `web/src/sql/` sobre la conexión del comparador. La consulta seleccionada se ejecuta al entrar en la vista y al cambiar de consulta mientras la consola esté visible. Las consultas de hitos y ADS-B enlazan los dos IDs seleccionados.

La [simulación del paso 4](http://localhost:5173/flight-anatomy/caso/#experimento) usa una muestra de los ocho hitos del par DL752 ya normalizados a UTC. `npm --prefix web run check:data` contrasta el CSV con los Parquet publicados de septiembre y prueba la carga, el orden temporal, el rollback y la corrección en DuckDB nativo y Wasm. El control de hora dibuja una previsualización. Al validar, el worker ejecuta el cambio en una transacción sobre una tabla temporal. La interfaz mantiene un historial en memoria de los cambios confirmados. Durante la lectura del caso se mantiene la tabla, incluso al volver desde el paso 5. Recargar la página o salir del caso cierra la sesión. Solo se conserva en `sessionStorage` el resumen de la simulación para facilitar el regreso al paso 5. La exportación de prueba relee las fases del Parquet antes de habilitar la descarga. Es un ejercicio aislado del contrato público y del catálogo del piloto.

El mapa de arquitectura usa los recuentos del manifiesto del mes seleccionado. La simulación siempre usa los dos vuelos de septiembre. La reproducción automática y los controles manuales ejecutan las mismas operaciones. La pausa detiene el avance entre operaciones y deja terminar la consulta en curso. El registro mide cada llamada SQL mostrada, incluida la comunicación con el worker. Las pausas de la animación quedan fuera del tiempo medido.

La vista «Grabación de DuckLake» reproduce dos snapshots de un catálogo temporal con la corrección de 02:18 a 01:58 UTC. Con la extensión DuckLake instalada, `uv run --locked --no-python-downloads python web/scripts/capturar-dl752.py` regenera la captura y compara las posiciones físicas y los borrados con las lecturas históricas. El selector de catálogo prepara ejemplos de conexión para DuckDB, SQLite y PostgreSQL. La página estática nunca se conecta a esas bases. Las prácticas adicionales usan minutos ficticios antes del despegue de DL752 y DL810 en septiembre y agosto. El CSV salidas.csv se comparte entre los ejemplos de SQL y la grabación independiente de nueve operaciones de web/scripts/generar-laboratorio.py. El simulador de lotes arranca con las cinco filas del snapshot 2 de esa grabación. Usa almacenamiento local independiente del historial temporal del paso 4. «Seguir un ID» cruza las posiciones de cada salida con los borrados de cada snapshot de esa grabación.

La salida del worker indica si la consulta reutilizó un Parquet registrado, esperó una verificación en curso o cargó el archivo y verificó su SHA-256. El tiempo del SQL empieza con el archivo registrado e incluye la preparación y la respuesta del worker. La inicialización de Wasm se mide por separado.

`EXPLAIN (ANALYZE, FORMAT JSON)` ejecuta la sentencia y devuelve el árbol medido. La consola muestra las filas y el tiempo de cada operador en tarjetas seleccionables, con sus detalles y el JSON original. Al ejecutar la consulta en modo tabla o JSON, muestra hasta ocho filas y el recuento del resultado completo. Los hitos se ordenan por vuelo y por fase operativa para incluir la salida de puerta, el despegue, el aterrizaje y la llegada a puerta de ambos viajes. [Perfil de consultas en DuckDB](https://duckdb.org/docs/2.0/guides/meta/explain_analyze)

El explorador de DuckLake reproduce lecturas medidas en un snapshot local. El filtro cambia entre agosto, septiembre y la lectura completa de las seis rutas. El snapshot de esa prueba puede ser diferente del de la entrega web seleccionada. El generador abre el catálogo en solo lectura, inventaría los Parquet de `lago.vuelos` y agrupa cada consulta por el nombre del archivo. Comprueba que el número de archivos devuelto coincide con `Total Files Read` del operador `DUCKLAKE_SCAN`. El JSON incluye nombres de archivo sin rutas de disco, cobertura, tamaños, SQL, datos del operador y métricas.

~~~powershell
$perfil = uv run --locked --no-python-downloads python -B -m flight_anatomy.perfil_lago --snapshot 13 --mes 2026-08 --mes 2026-09 --modelo-snapshot 1 --modelo-snapshot 7
if ($LASTEXITCODE -ne 0) { throw 'No se pudo perfilar el lago' }
$perfil | Set-Content -LiteralPath 'web/src/datos/piloto/perfil-lago.json' -Encoding utf8
~~~

## 6. Operación, publicación y verificación

Ejecuta estos comandos desde la raíz con Python 3.13 y `uv`. Sustituye `SNAPSHOT_ID` por el número `snapshot` que devuelve la carga.

~~~sh
uv sync --locked --no-python-downloads
uv run --locked --no-python-downloads python -m flight_anatomy.pilot cargar --ruta JFK-LAX --mes 2026-09
uv run --locked --no-python-downloads python -m flight_anatomy.pilot exportar --snapshot SNAPSHOT_ID --ruta JFK-LAX --mes 2026-09
uv run --locked --no-python-downloads python -m unittest discover -s tests -v
~~~

`cargar` consulta BTS e IEM si falta el original local. Admite `--bts <zip>` y uno o varios `--metar <csv>` para importar archivos existentes, o `--sin-metar` para cargar solo los tiempos operativos. Si las dos trazas de referencia ya están archivadas en `data/raw/adsb`, las reutiliza tras comprobar sus huellas. Para importarlas por primera vez, pasa los miembros nativos con `--traza` y su fecha UTC. Usa `--sin-adsb` para omitirlas.

~~~sh
uv run --locked --no-python-downloads python -m flight_anatomy.pilot cargar --ruta JFK-LAX --mes 2026-09 --traza "2026-09-19=ruta/traza-nativa-19.json" --traza "2026-09-26=ruta/traza-nativa-26.json"
uv run --locked --no-python-downloads python -m flight_anatomy.pilot exportar --snapshot SNAPSHOT_ID --ruta JFK-LAX --mes 2026-09
~~~

Con la instalación independiente de Node.js, verifica la entrega incluida y cualquier nueva exportación antes de incorporarla a `web/public/datos`. Sustituye `RUTA_ENTREGA` por la ruta que imprimió `exportar`.

~~~sh
npm --prefix web ci
npm --prefix web run check:data
npm --prefix web run check:data -- "RUTA_ENTREGA"
npm --prefix web run build
~~~

Incorpora el manifiesto y sus Parquet juntos en la carpeta del mes y registra el periodo en `web/src/datos/periodos.json`. Si la nueva entrega omite un archivo opcional, retíralo de esa carpeta. La adquisición y el catálogo DuckLake son locales.

El [flujo de Pages](../.github/workflows/pages.yml) comprueba las pruebas sintéticas, la paridad y la compilación en Linux y Windows. En Linux también ejecuta `npm --prefix web run check:browser` contra la compilación antes de subir el artefacto. Los cambios enviados a `main` y las ejecuciones manuales desde esa rama publican `web/dist` cuando pasan ambas plataformas.

[Dependabot](../.github/dependabot.yml) revisa semanalmente npm, uv y las acciones de GitHub. Cada propuesta se revisa por separado. Si cambia un motor, comprueba la versión efectiva, la paridad de los dos meses y la procedencia de las capturas antes de aceptar la actualización.

#### Recursos del comparador

El gráfico solicita Plotly al acercarse a 400 píxeles de la ventana visible y si hay datos que representar. En Chromium 161 con la compilación de Vite 8.4.6 y Plotly 4.4.0, abrir `caso/#horarios` con el par inicial pasó de solicitar el módulo de 1.159.966 bytes sin comprimir a omitirlo hasta acercarse al gráfico. Se comprobó a 320, 390, 1366 y 1440 píxeles de ancho.

La compilación incluye los módulos EH y MVP de DuckDB-Wasm 1.32.0 para distintos navegadores. La sesión solicita una sola variante. Chromium descargó EH del sitio local y la extensión Parquet del motor 1.4.3 desde `extensions.duckdb.org`. En la vista previa local, [Vite](../web/vite.config.ts) sirve los archivos `.wasm` sin compresión dinámica para evitar que se interrumpa la carga simultánea de los dos workers del caso. Esta opción solo afecta a `vite preview`.

| Criterio | Comprobación |
| --- | --- |
| Selección y reloj | Límites de fecha, ruta dirigida, duplicados, vuelos sin datos, medianoche, corrección por zona horaria y cuatro hitos por vuelo. |
| Cálculo y evidencia | Coherencia con BTS, duraciones nulas por evidencia incompleta y control del par DL752. METAR a la hora del hito o antes y subfases que suman el tiempo padre. |
| Persistencia | Repetir el lote, reemplazar una ventana, forzar rollback y releer el snapshot anterior. Verificar los hashes en la exportación. |
| Web | Comprobar hashes, esquemas, filas, nulos y el mismo SQL web en DuckDB nativo y DuckDB-Wasm. El chequeo de la entrega verifica las claves, los hitos de cada fase, el total BTS y la cobertura del manifiesto. Antes de publicar, probar selección, comparación, acceso por teclado y carga de datos bajo la base de Pages. |

Las versiones de referencia son DuckDB 2.0.1 LTS, DuckLake 1.1 y DuckDB-Wasm 1.32.0. Las comprobaciones rutinarias usan datos sintéticos pequeños. Las observaciones publicadas por BTS y las trazas del par sirven para la aceptación del piloto real. [DuckDB 2.0.1](https://duckdb.org/2026/11/20/announcing-duckdb-201) · [DuckLake 1.1](https://www.ducklake.select/2026/10/21/ducklake-11/)

La prueba del piloto en Edge cubrió la comparación inicial, el intercambio, un vuelo cancelado, el acceso a los hitos por teclado y la vista de 390 px. Se comprobó el detalle BTS de un regreso a puerta y el cambio entre meses, incluidos los enlaces de descarga del mes seleccionado. La comprobación en el sitio publicado queda pendiente del despliegue.

### Simular Athena y preparar el contraste externo

Las prácticas de [ejecución](../web/src/paginas/arquitectura/simulador-athena.ts) y [coste](../web/src/paginas/arquitectura/coste-athena.ts) son modelos locales sin SDK, credenciales ni conexiones a AWS. Comparten el [recorrido de motores](../web/src/ui/recorrido-motor.ts), la secuencia y los [controles de práctica](../web/src/ui/practica.ts) con la guía y el laboratorio. Los borradores se conservan por ejercicio. Al volver a cargar la página se repite la simulación antes de comprobar las conclusiones.

Reglas revisadas el 30 de diciembre de 2026 para la preview de Athena con DuckDB. El [servicio](https://docs.aws.amazon.com/athena/latest/ug/duckdb-functions.html) requiere resolver el snapshot de DuckLake fuera de Athena. La [extensión del cliente](https://docs.aws.amazon.com/athena/latest/ug/connect-with-duckdb-extension-query.html) puede delegar el SQL en Athena. El modelo usa esa opción para Glue y lectura local para el cliente que abre una ruta S3. En Athena, tanto una ruta directa como ASOF JOIN restringen la [ejecución](https://docs.aws.amazon.com/athena/latest/ug/duckdb-query-execution.html) a un trabajador. Para el SELECT simple con Hive y Parquet en Glue, un máximo de al menos 8 DPU o sin fijar permite repartir la consulta. La decisión efectiva corresponde al servicio.

La calculadora simula una segunda lectura de [GetQueryExecution](https://docs.aws.amazon.com/athena/latest/ug/duckdb-usage-and-costs.html) si el consumo se retrasa. Con ejecuciones de igual consumo calcula `DpuConsumedInMillis / 3 600 000 × USD por DPU·h × ejecuciones`. El pico `DpuCount` no permite calcular el consumo. Los importes de almacenamiento y solicitudes corresponden al periodo completo y se dejan sin dato si faltan.

El [ensayo opcional](../web/src/paginas/arquitectura/ensayo-athena.ts) fija septiembre con independencia del mapa. Antes de descargar la ficha comprueba el contrato, la ruta, la ventana, el catálogo, el snapshot 7, los recuentos y la huella y tamaño de `vuelos.parquet` contra la [referencia](../web/src/datos/practicas/athena.json). Al cambiar la entrega hay que revisar esta referencia y repetir `check:data` en nativo y Wasm. La prueba compara los recuentos, las dos filas exactas y las fechas anteriores del ASOF JOIN con el archivo local. La ficha deja en blanco las mediciones externas. La paridad con AWS exige un ensayo independiente con presupuesto acordado.

### Experimentos locales de arquitectura

El [ejecutor](../experimentos/ensayos.py) usa [versiones fijadas](../experimentos/uv.lock) y copia únicamente los Parquet públicos necesarios tras contrastar el manifiesto de cada mes. Los servidores de prueba escuchan en la interfaz local y se cierran al terminar. Las bases y los directorios de dbt se eliminan con el temporal. Los experimentos son independientes de la publicación en Pages. El navegador solo solicita la captura elegida al reproducirla, comprueba su SHA-256 normalizando los saltos de línea a LF y valida catálogo, snapshot, ventana y hashes de cada archivo usado. Ante una discrepancia oculta el resultado y permite reintentar sin borrar el borrador.

**5.1 · [Frozen DuckLake](https://ducklake.select/2025/10/24/frozen-ducklake/).** La exportación de septiembre del snapshot 7 alimenta una tabla de 874 filas en el snapshot 1 de un catálogo temporal nuevo. DuckDB 2.0.1 abre esa copia en solo lectura. El [ensayo de Chromium](../web/scripts/probar-frozen.mjs) usa el motor de la web y sirve los metadatos bajo `/flight-anatomy/`. Solo para este ensayo se permiten lecturas parciales sin descarga completa de respaldo. Se exige un GET parcial con respuesta 206 y la carga de la extensión. Se guarda el diagnóstico de ATTACH. En la [captura](../web/public/capturas/frozen.json), el [lector Wasm 1.32.0](https://github.com/duckdb/duckdb-wasm/blob/v1.32.0/README.md) rechaza la [versión física de DuckDB](https://duckdb.org/docs/2.0/internals/storage) del archivo de metadatos. El fallo precede a la lectura de las tablas de DuckLake 1.1. Si cambia el diagnóstico, hay que revisar el ensayo. Si llega a abrirse, se requerirá servir también los datos de la copia y comprobar paridad antes de medir con el protocolo de cinco repeticiones por condición. El catálogo de trabajo queda fuera del ensayo.

**5.2 · [Quack](https://duckdb.org/docs/2.0/quack/overview).** La tabla en memoria del servidor procede del Parquet verificado. Se sustituye el origen de las dos consultas de la fase 1 por esa tabla. El mismo SQL agregado se ejecuta en la sesión del servidor y desde dos clientes independientes mediante `quack_query`. Cada cliente empieza sin tablas. El registro `PREPARE_REQUEST` permite comprobar que envió la consulta completa. La [captura](../web/public/capturas/quack.json) recoge las longitudes de los cuerpos HTTP de las peticiones y respuestas satisfactorias registradas hasta recibir las filas, incluidos los mensajes de conexión. No mide cabeceras, transporte, desconexión posterior ni latencia de internet. Los tamaños pueden variar entre ejecuciones. La credencial efímera se mantiene en memoria. Al finalizar se llama a [quack_stop](https://duckdb.org/docs/2.0/quack/reference) y se comprueba que la lista de servidores queda vacía.

**5.3 · [dbt-duckdb 1.12.0](https://pypi.org/project/dbt-duckdb/1.12.0/).** dbt Core 1.12.8 y DuckDB 2.0.1 materializan [preparación, hitos y duraciones](../experimentos/dbt/models) a partir de las entregas de agosto y septiembre. El modelo usa los estados de validez publicados y resta los extremos UTC en microsegundos. Se comparan por vuelo fechas, nulos y las tres duraciones con los originales. El manifiesto de dbt identifica las dependencias declaradas con `ref`. Tras el primer build se repite una clave de preparación y se añade un despegue sin vuelo en las tablas de ensayo. Se exigen exactamente esos dos fallos en [las pruebas](../experimentos/dbt/tests) y una segunda construcción limpia desde las copias intactas. La [captura](../web/public/capturas/dbt.json) muestra los dos recuentos por mes. Este control no valida una nueva ingesta de los originales BTS.

El [control de paridad](../web/tests/paridad.mjs) comprueba las tres huellas de las capturas, sus entradas mensuales y los resultados de referencia. Contrasta también las consultas usadas por Quack con las variantes de la guía, y los modelos y pruebas de dbt con sus archivos SQL. Estas verificaciones usan las capturas existentes. Para repetir las ejecuciones en un entorno temporal usa `uv run --project experimentos --locked --no-python-downloads python experimentos/ensayos.py`. En cada construcción de dbt, el ejecutor verifica que cada operación tenga exactamente una fila para cada uno de los cuatro tipos de hito, incluso si falta el instante UTC.

### Recuperar una entrega validada

1. Identifica el manifiesto usado por la revisión web que quieres recuperar. Anota `id_catalogo`, `snapshots.id`, `lote.id` y la huella del manifiesto. Si conservas los archivos, comprueba sus huellas y úsalos como conjunto.
2. Si necesitas reconstruir la exportación, abre el snapshot con el CLI y selecciona su ruta y mes. En la revisión del 8 de diciembre se comprobó que `exportar --snapshot 7 --ruta JFK-LAX --mes 2026-09` reproduce byte a byte los cuatro archivos incluidos en la web.
3. Recupera la revisión de la web compatible con el contrato de esa entrega y ejecuta la paridad y la compilación. Para recuperar un sitio publicado, despliega ese artefacto validado y comprueba el mes, el manifiesto servido y la apertura de los hitos.

## 7. Evolución propuesta

La [hoja de ruta de los talleres](hoja-de-ruta.md) organiza las ampliaciones didácticas de DuckDB, DuckLake y Athena. El [informe de investigación](informe-duckdb-ducklake-athena.md) reúne las fuentes y los ensayos reproducibles.

### Prioridad 1 · Mantener la evidencia BTS si falla ADS-B

**Resuelta en la fase 2.** Se comprobó en Edge la ausencia en agosto y, en septiembre, la espera, el error HTTP 503, una huella incorrecta y la recuperación tras reintentar. El siguiente diagnóstico describe el comportamiento anterior.

**Reproducido en Edge.** Para el par DL752 de septiembre, una respuesta HTTP 503 de `adsb.parquet` dejó visible la diferencia de 97 min. Aunque `hitos.parquet` respondió 200, las dos fichas de hitos y meteorología quedaron ocultas hasta reintentar tras restablecer ADS-B.

**Diseño.** Mostrar los hitos y el METAR en cuanto termine su consulta. Cargar el ADS-B como una solicitud independiente con estados de carga, ausencia, disponibilidad y error. Un reintento de ADS-B conserva los hitos visibles y sigue asociado a los dos vuelos seleccionados. Mantener la validación de SHA-256 de ambas fuentes.

**Aceptación.** Simular un ADS-B ausente en el manifiesto, uno que responde HTTP 503 y uno cuya huella no coincide. En los tres casos se muestran los dos hitos de la fase con su METAR disponible. Solo los dos últimos muestran un error de ADS-B y una opción para reintentar.

### Prioridad 1 · Fijar la versión de datos que abre cada pestaña

**Diseño.** Publicar cada conjunto en `datos/entregas/<sha256-del-manifiesto>/`. El índice incorporado en la compilación vincula cada ruta y mes con la huella de su entrega. La pestaña fija esa referencia al abrir el mes, comprueba el manifiesto y descarga los Parquet de esa misma carpeta. Conservar los recursos referenciados por la compilación anterior durante la transición. Para restaurar una versión, republicar el índice y los recursos de la revisión validada.

**Aceptación.** Abrir una pestaña con la revisión A, publicar B y pedir un detalle todavía sin cargar en A. La primera pestaña recibe archivos de A y una pestaña nueva recibe B. Volver a A debe recuperar la misma huella y el mismo par inicial. La prueba de transición se ejecutará en el entorno de despliegue.

### Prioridad 2 · Verificar el contenido al reutilizar un lote

**Reproducido en un catálogo temporal.** Con el mismo identificador y los mismos recuentos, un candidato sintético con 15 minutos de retraso de aerolínea reutilizó el lote que tenía 5. La validación actual comprueba el lote almacenado y sus recuentos, pero no compara todas sus filas con las recién preparadas. Esta prueba simula una diferencia de cálculo bajo una misma identidad.

**Diseño.** Incluir la versión efectiva del motor de preparación en la identidad y registrar la versión del entorno y las extensiones con las que se ejecuta. Antes de declarar una reejecución idéntica, comparar una huella calculada sobre las filas normalizadas y ordenadas por sus claves. Si difieren con el mismo identificador, mantener el lote activo y devolver un error con la tabla afectada. Para una revisión de fuente con otra huella, comparar además la cobertura diaria y por fase con la revisión activa antes de incorporarla a la web.

**Aceptación.** Una reejecución con las mismas filas reutiliza el snapshot. Cambiar una duración o una categoría de retraso sin cambiar los recuentos genera un error. Cambiar la versión de cálculo genera una revisión trazable y deja disponible el snapshot anterior.

### Medir antes de cambiar el almacenamiento o la infraestructura

El snapshot 13 contiene 8.546 operaciones. El filtro por fecha local de agosto leyó 6 de los 12 Parquet de `vuelos` mediante el plan de DuckLake. Se mantiene la escritura por lote mensual. La decisión de particionar se revisa si, al crecer el lago, las consultas mensuales empiezan a leer archivos de otros meses en un volumen relevante. [Consulta de inspección](datalake.md#distribución-por-ruta-y-fecha)

El Wasm local ocupa 39,36 MB sin compresión y cada entrega mensual de JFK–LAX ronda los 115 kB. La próxima medición en Pages debe registrar los bytes transferidos y el tiempo hasta la primera comparación con caché fría y caliente, usando el mismo perfil móvil. Priorizar cambios en el navegador cuando esa medición muestre que la carga del motor domina la espera.

La ampliación a varias rutas reutilizará el índice de entregas por ruta y mes. El embarque, retroceso y deshielo requieren hitos operativos con procedencia por evento. El desglose de movimiento por ADS-B conserva su condición de estimación.
