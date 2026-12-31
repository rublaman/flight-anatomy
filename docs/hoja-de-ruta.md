# Hoja de ruta de DuckDB, DuckLake y Athena

**30 de diciembre de 2026 · 17 propuestas en 5 fases.** La planificación partió de `54963a7`. En el [recorrido actual](../PRODUCT.md), las ampliaciones de F1–M8 se pueden buscar por su número de propuesta con Ctrl o ⌘ + K. El [informe](informe-duckdb-ducklake-athena.md) reúne los ensayos y el SQL reproducible. Sus números de taller son independientes de estas fases.

**Estado local.** Se han comprobado las cinco fases en local. En 4.3 se verificó la referencia y la ficha. Falta el ensayo real en AWS, sujeto a presupuesto. En 5.1 se cumplió el criterio de parada por incompatibilidad del catálogo y quedaron sin medir la paridad y los tiempos de Frozen DuckLake. Siguen pendientes la evaluación con participantes y las mediciones en Pages.

**Recorrido recomendado.** Seguir los dos DL752 desde la consulta hasta los ocho hitos que justifican los 97 minutos de diferencia. Después, usar las salidas ficticias del Laboratorio para decidir qué exportar tras una corrección. La web completa se puede recorrer sin cuenta de AWS.

| Fase | Pregunta que debe resolver el lector | Entrega | Prioridad |
|---|---|---|---|
| 1 · DuckDB | ¿Cómo llega el motor de 874 operaciones a dos vuelos? | Plan y perfil de una misma consulta | Alta |
| 2 · DuckLake | ¿Por qué una corrección puede dar tres totales? | Explorador de versiones, archivos y cambios | Alta |
| 3 · Ingeniería de datos | ¿Qué pasa si el siguiente lote cambia o se contradice? | Ensayos de carga, auditoría y mantenimiento | Media |
| 4 · Athena | ¿Dónde se ejecuta la consulta y qué se factura? | Simulador gratuito, calculadora y prueba opcional | Alta para el simulador |
| 5 · Arquitecturas avanzadas | ¿Qué ganamos al cambiar la arquitectura? | Tres experimentos independientes | Exploratoria |

## Orden y dependencias

1. **Empezar por 1.1 y 1.2 en una sola práctica.** Primero comprobar el cambio de filtro en vivo. Después incorporar la reescritura y el perfil nativos. La comparación de vuelos debe seguir funcionando aunque falte la captura.
2. **Seguir con 2.1 y 2.2.** Pasar de «qué filas devuelve» a «qué versión debo publicar». El historial ya existe y funciona sin el perfilador. La exportación validada es el punto de partida del simulador 4.1 y de la calculadora 4.2. Ambos pueden adelantarse a la fase 3 y a 2.3.
3. **Ordenar los ensayos de ingeniería según los datos que necesitan.** 2.3 prepara la repetición de cambios y la revisión de conflictos de 3.5. La pareja 3.1 → 3.2 necesita avisos tipados y una clave inequívoca. 3.3 y 3.4 parten del historial de M4. 3.6 solo necesita las duraciones verificadas de la fase 1.
4. **Dejar 4.3 y la fase 5 fuera del recorrido obligatorio.** Para 4.3 exigir primero la paridad local y un presupuesto. 5.1 necesita el inventario de la fase 2 y una referencia de rendimiento. 5.2 reutiliza una consulta de la fase 1. 5.3 contrasta los controles de la fase 3. Los tres experimentos son independientes de AWS.

El esfuerzo es relativo. **Bajo** amplía una práctica o captura, **medio** requiere una interacción o un ensayo nuevo y **alto** implica probar otra integración.

## Método común de las prácticas

Aplicar los seis pasos dentro de la actividad existente. El alumno puede explorar libremente y volver a intentarlo. El ejemplo sigue la consulta de septiembre.

| Paso | Qué hace el lector | Ejemplo en la fase 1 |
|---|---|---|
| 1 · Explicación | Identifica la pregunta, qué representa cada fila, la fuente y el modo de ejecución. | Una operación BTS por fila. JFK → LAX, septiembre, 874 operaciones en el archivo publicado. |
| 2 · Predicción | Elige o anota un resultado antes de revelar la respuesta. | ¿Cuántas filas quedarán si se mantienen «DL» y «752» y se quitan las fechas? |
| 3 · Interacción | Cambia una condición y señala qué parte de la consulta o del modelo cambia. | Desactivar solo el filtro de fechas. Mantener el SQL visible. |
| 4 · Ejecución | Ejecuta el SQL, reproduce una captura o avanza una simulación con el modo indicado. | Ejecutar en Wasm, reponer las fechas y volver a ejecutar. |
| 5 · Comprobación | Contrasta predicción y resultado con una prueba independiente. Si falla, recibe una pista concreta y puede repetir. | Comparar 30 y 2 con el recuento completo. Revisar fechas y duraciones contra los ocho hitos. |
| 6 · Conclusión | Responde la pregunta inicial con una cifra, su evidencia y un límite. | «El viaje B duró 97 minutos más. De ellos, 92 corresponden a la salida. Los relojes no explican el motivo». |

Comprobar por separado el resultado y la interpretación. Una predicción equivocada puede llevar a una conclusión válida. Pedir que se justifique también una variante sin pista antes de dar por aprendida la idea. El texto libre admite revisión personal. La secuencia adapta la lectura y predicción de [PRIMM](https://primmportal.com/). Su utilidad para este público queda por evaluar con participantes.

### Piezas compartidas y límites

- **Interacción.** Reutilizar [flujo SQL](../web/src/duckdb/flujo-sql.ts), [secuencia](../web/src/ui/secuencia.ts), tabla, pista y estado accesible. Seguir el patrón de [F4/M4](../web/src/paginas/laboratorio/historial.ts) para comprobar y restaurar por práctica. Conservar borradores y enlaces. Al cambiar una entrada, invalidar solo su resultado y conclusión. Al cambiar de vista, conservarlos. Extraer controles comunes cuando se repitan en dos prácticas.
- **Evidencia.** Distinguir SQL en vivo, captura nativa, simulación y ensayo externo. Para cada captura guardar escenario, versión de motor y extensión si procede, consulta y parámetros, fecha, catálogo, snapshot y huellas de los archivos usados. Seguir el [control de procedencia de Arquitectura](../web/src/paginas/arquitectura/raw.ts). Si cambia la entrada, ocultar la evidencia incompatible, explicar qué falta y permitir reintentar. Una medida ausente queda sin dato.
- **Ejecución.** Mantener Pages estático bajo `/flight-anatomy/`, objetivo de 0 €/mes, contrato 3 y [worker actual](../web/src/duckdb/motor.ts). La guía reutiliza su sesión de lectura verificada bajo demanda. La consola editable conserva su copia aislada. Las escrituras de DuckLake se ensayan en local. Evitar otro worker para perfilar y cargar las capturas avanzadas al solicitarlas.
- **Rendimiento.** La compilación local con Vite 8.4.6 genera módulos EH de 34,24 MB y MVP de 39,36 MB sin comprimir. Se elige uno. El Parquet de vuelos de septiembre ocupa 20 235 bytes y [se descarga entero](../web/src/vuelos/datos.ts) para verificar su SHA-256. Filtrar filas no reduce esa transferencia. Antes de optimizar, comparar bytes transferidos, solicitudes, tiempo hasta el primer resultado y tiempo de consulta por separado, con el mismo móvil y navegador, cinco repeticiones por condición y medianas en frío y en caliente. La medición en Pages sigue pendiente.

## Fase 1 · Entender el motor

**Una práctica en [Guía → Motor](http://localhost:5173/flight-anatomy/tecnologia/?consulta=fases#motor).** El [caso DL752](../web/caso/index.html#duckdb) abre «¿Son 97 minutos de retraso?» con la pregunta seleccionada y vuelta a [M8](../web/caso/index.html#informe-m8). El taller editable del caso trabaja con una muestra. La guía consulta el mes completo y conserva la tabla al abrir el [inspector de operadores](../web/src/duckdb/plan.ts) de la misma consulta.

**Consulta de referencia.** Usar [guia-fases.sql](../web/src/sql/guia/guia-fases.sql) y una variante fija sin el predicado de fechas. Generar las capturas con esas mismas proyecciones. El [taller 2](informe-duckdb-ducklake-athena.md#taller-2--lo-que-estima-el-motor-y-lo-que-ocurrió--10-minutos) devuelve fecha y microsegundos. Sirve de contraste exacto, pero su plan corresponde a otras columnas. Mantener la precisión entera hasta presentar minutos.

| Entrega | Qué se añade | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 1.1 · Optimizador | Predecir, quitar y reponer las fechas. Alternar SQL, reescritura nativa de `EXPLAIN (SQL)` y plan físico. Relacionar cada filtro con su operador. | Las dos variantes dan 2 → 30 → 2 al alternarlas en nativo y Wasm. En nativo cada reescritura conserva filas, tipos y orden. El lector de ejemplos limita la muestra a 25. Indicar «25 de 30» y comprobar el total con `totalFilas`. | Medio |
| 1.2 · Perfilador | Comparar en el inspector la estimación y la salida de cada operador del mismo perfil. Distinguir el perfil en vivo de la captura nativa. | Con fechas, el lector emite 30 y el filtro deja 2. En la medición nativa se estimaron 174 y 34 respectivamente y se leyó el único grupo de filas del archivo. Aceptar otras estimaciones y planes. Sin fechas no exigir que exista ese filtro. | Medio |

**Revisión local del 30 de diciembre de 2026 · `feature/practicas-duckdb` sobre `54963a7`**

- **1.1 · [Optimizador](../web/src/paginas/tecnologia/practica-motor.ts).** [Paridad](../web/tests/paridad.mjs) confirmada en DuckDB 2.0.1 y Wasm 1.32.0 (motor 1.4.3, MVP y EH). Con y sin fechas se reprodujo 2 → 30 → 2. Ambas reescrituras nativas conservaron el esquema y las filas ordenadas. El navegador mostró 25 de 30 y contrastó los totales y los ocho hitos.
- **1.2 · [Perfilador](../web/src/paginas/tecnologia/perfil-motor.ts).** En la [captura del snapshot 7](../web/public/capturas/motor-dl752.json), el lector estimó 174 filas y emitió 30 tras leer 1 de 1 grupos. El filtro estimó 34 y devolvió 2. El [recorrido de navegador](../web/tests/revisar-motor.cjs) comprobó también la tabla al alternar perfiles, la captura ausente o incompatible, una métrica ausente y la recuperación tras un error. Quedan pendientes las pruebas de aprendizaje con participantes.

**Diferencias verificadas que condicionan el diseño**

- DuckDB **2.0.1** admite [`EXPLAIN (SQL)`](https://duckdb.org/docs/2.0/sql/statements/profiling). Devuelve SQL optimizado sin ejecutarlo. [DuckDB-Wasm 1.32.0](https://github.com/duckdb/duckdb-wasm/blob/v1.32.0/README.md) lleva **1.4.3**. En la prueba local rechazó esa opción y sí ejecutó `EXPLAIN (ANALYZE, FORMAT JSON)`. Mantener la reescritura como captura. El [cliente web](https://duckdb.org/docs/2.0/clients/wasm/overview) usa un hilo por defecto, tiene límites de memoria del navegador y admite un [subconjunto de extensiones](https://duckdb.org/docs/2.0/clients/wasm/extensions).
- Adaptar la captura al generarla. El [perfil nativo](https://duckdb.org/docs/2.0/dev/metrics) usa `operator`, `name`, `intermediate_rows` y `timing`. Wasm usa `children`, `operator_name`, `operator_cardinality` y `operator_timing`. Al adaptar el [lector del lago](../flight_anatomy/perfil_lago.py), admitir hojas sin `children` y conservar el JSON original. No emparejar nodos por posición entre motores. En la lectura del taller 2, `rows_scanned` nativo dio 30 y `operator_rows_scanned` en Wasm dio 874. Ambos emitieron 30. Evaluar las filas devueltas, sin equiparar contadores de lectura ni tiempos.

**Comprobación de salida.** El lector reconstruye +92 minutos antes de despegar, +7 en el aire y −2 tras aterrizar. Contrasta los 322 y 419 minutos de duración con los retrasos de llegada de −5 y +49 minutos respecto al horario de cada viaje. Explica por qué +97 mide la diferencia de duración entre los viajes del 18 y el 25 de septiembre. La evidencia meteorológica por sí sola no determina la causa.

## Fase 2 · Reconstruir una versión

**Reutilizar [F4 y M4](../web/src/paginas/laboratorio/historial.ts).** Ya muestran archivos, posiciones excluidas, la corrección del ID 1 y las dos imágenes del cambio. La [captura del Laboratorio](../web/src/datos/capturas/laboratorio-ducklake.json) basta para los tres totales. Allí se compara V2 → V3. En el [taller 1 local](informe-duckdb-ducklake-athena.md#taller-1--qué-cambió-y-qué-publicarías--15-minutos) es V1 → V2. Identificar siempre el catálogo. Separar la [especificación de visibilidad](https://ducklake.select/docs/stable/specification/queries) de las funciones de la extensión que la implementan.

| Entrega | Qué se añade | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 2.1 · Explorador | Conectar el [mapa de versiones](../web/src/paginas/laboratorio/mapa-versiones.ts) con la elección de qué publicar y el [inventario real](../web/arquitectura/index.html#catalogo). | Justificar la exclusión del 10 y la vigencia del 14 mediante archivo y posición. Distinguir la clave de negocio de la ubicación física. | Bajo |
| 2.2 · Lectura de Parquet | Alternar V2, V3 y suma de las filas físicas de los archivos de V3, siempre para DL752 de septiembre. | Obtener 16, 20 y 30. Publicar la lectura lógica de V3. El 30 incluye la fila excluida y depende de esta captura. Para toda la tabla de V3 se suman 44 minutos visibles frente a 54 en los archivos. | Bajo |
| 2.3 · Cambios incrementales | Aprovechar [la captura de cambios](../web/scripts/generar-laboratorio.py) y simular un consumidor que guarda la última versión aplicada por catálogo y tabla. | De V2 a V3, pedir [el intervalo inclusivo 3…3](https://ducklake.select/docs/stable/duckdb/advanced_features/data_change_feed). Obtener 16 − 10 + 14 = 20. Repetir conserva 20. Probar altas, bajas y un salto de versión. Si falta historial, reconstruir desde una versión completa y volver a contrastar por ID. | Medio |

**Comprobación de salida.** El lector explica qué información aporta el catálogo y elige un Parquet exportado de un snapshot fijo para compartirlo. En el piloto real identifica septiembre con el snapshot 7 y agosto con el 13.

**Revisión local del 30 de diciembre de 2026 · `feature/practicas-duckdb`**

- **2.1 · [Explorador F4](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#f4) y [mapa M4](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#m4).** El ID 1 mantiene su identidad. En V3 se excluye la posición 0 de `datos-01.parquet` y se leen 14 minutos en la posición 0 de `datos-03.parquet`. Los enlaces de septiembre y agosto abrieron los inventarios 7 y 13 del piloto.
- **2.2 · [Lecturas grabadas](../web/public/capturas/historial.json).** DuckDB 2.0.1 y DuckLake 1.1 (`08089b16dc`) devolvieron 16, 20 y 30 minutos. En esta captura, la tabla completa suma 44 minutos visibles frente a 54 físicos. Se comprobó el SHA-256 y la lectura por ID del [Parquet exportado de V3](../web/public/capturas/salidas-v3.parquet).
- **2.3 · [Consumidor incremental](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#incremental).** El [generador](../web/scripts/generar-laboratorio.py) contrastó cada intervalo inclusivo entre V2 y V5 con los cambios individuales. En la simulación, 3…3 dio 16 − 10 + 14 = 20. Repetir tras recargar conservó 20. El salto de V2 a V5 y la reconstrucción sin historial dieron los mismos cuatro ID, 37 minutos en total y 14 del DL752 de septiembre.
- **[Recorrido](../web/tests/revisar-historial.cjs).** Chromium a 1366, 390 y 320 px, teclado, pantalla táctil emulada, español e inglés, temas claro y oscuro. Se probaron errores de predicción, variantes sin pistas, restauración independiente, captura ausente o incompatible, Parquet incorrecto y reintentos. Sigue pendiente evaluar el aprendizaje con participantes.

## Fase 3 · Practicar ingeniería de datos

Partir de Cargar un lote, F6/M6 y F7/M7. M4 ya cubre la nueva columna de V5 → V6 y la compactación de V6 → V7. Usar esas capturas para predecir y dedicar el ensayo a validar claves, valores y recuperación. Reservar [`VARIANT`, triggers y `NEAREST`](https://duckdb.org/2026/10/21/announcing-duckdb-200) para DuckDB nativo. En [2.0.1](https://duckdb.org/2026/11/20/announcing-duckdb-201) varias coincidencias pueden actualizar el mismo destino. Validar unicidad antes de escribir.

Usar datos ficticios y catálogos temporales. Conservar la [sustitución por ruta dirigida y ventana mensual](datalake.md#5-retención-y-reglas-de-sustitución), con fecha local BTS, inicio incluido y fin excluido. En el piloto mantener las versiones y los originales. Ensayar [expiración en modo de previsión](https://ducklake.select/docs/stable/duckdb/maintenance/expire_snapshots) solo en la copia.

| Entrega | Qué se añade | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 3.1 · `VARIANT` | Inspeccionar avisos ficticios con campos opcionales, extraer los campos estables y validar los tipos. | Distinguir cero, ausencia y valor inválido. Conservar el aviso original y separar los rechazos. | Bajo |
| 3.2 · Auditoría | En DuckDB nativo, revisar duplicados antes de `MERGE` y registrar correcciones con un trigger. | Invertir dos avisos contradictorios mantiene el rechazo. Una corrección válida registra el antes y el después. Una reversión deshace ambas escrituras. | Bajo |
| 3.3 · Evolución de esquema | Añadir una columna meteorológica opcional en una copia de DuckLake y comparar esquemas por versión. | Recuperar el informe anterior y distinguir los datos ausentes de los observados. El contrato público sigue intacto. | Medio |
| 3.4 · Compactación | Comparar en una copia los archivos y filas antes y después de compactar. Separar compactación, expiración y limpieza. | Las filas visibles coinciden por clave y valor. Se recupera el informe del snapshot conservado y se explica qué archivos siguen referenciados. | Medio |
| 3.5 · Concurrencia | Conectar [las puertas de M7](../web/src/paginas/laboratorio/puertas.ts) con los [escenarios de concurrencia](../web/src/paginas/tecnologia/concurrencia.ts). Añadir un cambio de versión durante la revisión. | Detectar una propuesta obsoleta. Permitir revisar, reintentar o cancelar sin perder la primera corrección. Distinguir la decisión humana de la [resolución de conflictos de DuckLake](https://ducklake.select/docs/stable/duckdb/advanced_features/conflict_resolution). | Medio |
| 3.6 · Vuelos similares | Probar `NEAREST JOIN` en nativo con una distancia basada en las tres duraciones. Mostrar la contribución de cada fase. | Excluir el propio vuelo y los casos incompletos, mantener ruta y mes, resolver empates de forma reproducible y explicar el orden obtenido. | Medio |

**Revisión local del 30 de diciembre de 2026 · `feature/practicas-duckdb`**

El [generador de ingeniería](../web/scripts/capturar-ingenieria.py) y [su captura](../web/public/capturas/ingenieria.json) usan DuckDB 2.0.1 y DuckLake 1.1 (`08089b16dc`). Las escrituras se limitan a datos ficticios en memoria o en un catálogo temporal. El análisis de duraciones lee la entrega pública de septiembre.

- **3.1 · [Inspeccionar avisos](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#avisos).** De seis originales, tres pasaron el control de tipos. Se aceptó el 0 numérico. Quedaron aparte la ausencia de minutos, el texto `"0"` y un ID en texto.
- **3.2 · [Auditar una corrección](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#auditoria).** Los dos órdenes de 14 y 12 para el ID 1 bloquearon la escritura. En este binario `MERGE` rechaza destinos con triggers. La preparación usa `MERGE` y la tabla auditada recibe `UPDATE`. La reversión dejó 10 min y cero registros. Confirmar y repetir dejó 14 min y un solo registro 10 → 14.
- **3.3 · [Añadir una columna](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#esquema).** Se copiaron las cuatro salidas de V5 de M4. En la copia, C2 carece de `viento_kt`, C3 tiene cuatro nulos y C4 registra 0 kt para el ID 1. Se recuperó C2 con 37 min y su esquema original.
- **3.4 · [Compactar archivos](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#compactacion).** C4 → C5 pasó de tres Parquet de datos a dos, con un archivo de borrado. Coincidieron todos los valores por ID. Al releer C2 se usaron F1 y F5. La previsión enumeró C2 y conservó todos los snapshots. No se ejecutó limpieza.
- **3.5 · [Revisar puertas en M7](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#m7).** En la simulación, el aviso D02 de v8 invalidó la revisión de v7. Cancelar conservó D02 y volver a revisar permitió publicar A12 y D02 en v9. El enlace a [escrituras simultáneas](http://127.0.0.1:5173/flight-anatomy/tecnologia/?lang=es&conflicto=archivo#concurrencia) abre el caso de dos borrados en un archivo.
- **3.6 · [Buscar vuelos similares](http://127.0.0.1:5173/flight-anatomy/laboratorio/?lang=es#similares).** Entre 868 candidatos por referencia, B6423 del 30 quedó a 1 + 1 + 1 = 3 min del DL752 del 18. AA300 del 3 quedó a 11 + 10 + 1 = 22 min del DL752 del 25. Python reprodujo los tres primeros de cada búsqueda. Un empate sintético en el corte dio los mismos ID en ambos órdenes.

El [recorrido de ingeniería](../web/tests/revisar-ingenieria.cjs) cubre los seis pasos, las variantes sin pistas, la corrección de errores, la restauración por práctica y los reintentos ante una captura ausente o incompatible, una medida eliminada y un Parquet alterado. Se probó Chromium a 1366, 390 y 320 px en ambos idiomas y temas, con teclado y entrada táctil emulada. Quedan pendientes la evaluación con participantes y las mediciones de rendimiento en Pages.

## Fase 4 · Del portátil a Athena

Situar el [taller 3](informe-duckdb-ducklake-athena.md#taller-3--el-mismo-informe-en-athena--15-minutos) junto a la [entrega de Arquitectura](../web/arquitectura/index.html#entrega). Reutilizar la [comparación de motores](../web/src/paginas/tecnologia/comparacion-motores.ts). En Pages todo se simula sin cuenta ni credenciales.

Fechar las reglas y revisarlas al publicar. La [preview de Athena con DuckDB](https://docs.aws.amazon.com/athena/latest/ug/use-duckdb.html) [excluye adjuntar el catálogo DuckLake](https://docs.aws.amazon.com/athena/latest/ug/duckdb-functions.html). Una ruta S3 directa usa un trabajador. Una tabla apta en Glue puede usar varios, pero [`ASOF JOIN` obliga a uno](https://docs.aws.amazon.com/athena/latest/ug/duckdb-query-execution.html). Distinguir el servicio de la [extensión del cliente](https://github.com/aws/duckdb-athena/blob/main/docs/usage.md), que puede enviar parte del trabajo al servicio. Los [datos de consumo](https://docs.aws.amazon.com/athena/latest/ug/duckdb-usage-and-costs.html) pueden tardar minutos en aparecer. Mostrar «pendiente» y volver a consultar antes de calcular el coste.

| Entrega | Qué se añade | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 4.1 · Simulador | Elegir navegador, cliente local o Athena. Alternar catálogo DuckLake, ruta S3 y tabla de Glue. Resaltar dónde se filtran y transfieren los datos. | Distinguir ejecución local, remota y distribuida. Explicar por qué la preview documentada requiere exportar el snapshot y por qué registrar una tabla no garantiza varios nodos. | Medio |
| 4.2 · Calculadora | Usar `DpuConsumedInMillis / 3 600 000 × tarifa regional × ejecuciones`. Separar cómputo, almacenamiento y solicitudes. | Con 8 000 DPU·ms y una tarifa ilustrativa de 0,35 USD por DPU·h, obtener unos 0,00078 USD por ejecución. Rechazar el pico `DpuCount` como consumo. | Bajo |
| 4.3 · Laboratorio real opcional | Con presupuesto acordado, probar el mismo Parquet en S3 y mediante Glue. Registrar región, motor, hash, consulta y consumo. | Verificar 874 operaciones y 869 mediciones por fase en septiembre, más las dos filas exactas del DL752. Documentar diferencias y retirar los recursos de prueba. | Alto |

**Revisión local del 30 de diciembre de 2026 · `feature/practicas-duckdb`**

- **4.1 · [Simulador](http://127.0.0.1:5173/flight-anatomy/arquitectura/?lang=es#athena).** Se comprobó el filtro en el navegador, en el cliente y en Athena. La preview rechaza adjuntar DuckLake. La ruta S3 directa, el máximo de 4 DPU y la unión ASOF restringieron la simulación a un trabajador. Con el SELECT simple sobre Glue, 8 DPU o un máximo sin fijar permitieron distribuir sin garantizarlo. La variante pregunta por una lectura mixta.
- **4.2 · [Calculadora](http://127.0.0.1:5173/flight-anatomy/arquitectura/?lang=es#coste-athena).** Con 8 000 DPU·ms y 0,35 USD por DPU·h se estimaron 0,00077778 USD por ejecución y 0,77777778 USD por mil. Se probaron un pico rechazado, el consumo pendiente y su reconsulta simulada, el cero explícito y los gastos opcionales de todo el periodo.
- **4.3 · [Preparación opcional](http://127.0.0.1:5173/flight-anatomy/arquitectura/?lang=es#ensayo-athena).** Verificada solo la referencia local. DuckDB 2.0.1 y Wasm 1.32.0 (motor 1.4.3, MVP y EH) coincidieron en 874 operaciones, 874 ID y 869 mediciones por fase, las dos filas exactas del DL752 y los días 17 y 24 como vuelos anteriores. La ficha reúne consultas, huella y campos para registrar el ensayo. La prueba real S3/Glue sigue pendiente de presupuesto. No se crearon recursos ni se lanzaron consultas en AWS.

El [recorrido en Chromium](../web/tests/revisar-athena.cjs) bloquea solicitudes externas. Cubre predicción, interpretación, variante sin pista, borradores y restauración independiente, teclado y entrada táctil emulada, español e inglés, temas claro y oscuro y anchos de 320, 390 y 1280 px. Una versión incompatible, una medida ausente o un archivo alterado retiran la ficha hasta verificar de nuevo. Revisar las reglas de la preview antes de publicar. Siguen pendientes las pruebas con participantes y las mediciones en Pages.

## Fase 5 · Evaluar otras arquitecturas

Cada experimento termina con la decisión de adoptar, aplazar o descartar la alternativa y con la evidencia que la justifica. Ninguno condiciona la publicación en Pages.

| Entrega | Qué se compara | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 5.1 · [Frozen DuckLake](https://ducklake.select/2025/10/24/frozen-ducklake/) | Catálogo público aislado de solo lectura frente a manifiesto y Parquet actuales. | Comprobar primero que el motor Wasm fijado abre el formato de la copia, carga la extensión adecuada y admite las lecturas HTTP por rango. Si falla, detener el ensayo. Si funciona, exigir paridad y medir con el protocolo común. | Alto |
| 5.2 · Quack | Agregación local frente a una consulta a un servidor de ensayo en el equipo. | Dos clientes obtienen el mismo resultado. Identificar dónde se ejecuta la agregación, medir la transferencia y cerrar el servidor. | Alto |
| 5.3 · [dbt-duckdb](https://github.com/duckdb/dbt-duckdb) | Modelos de preparación, hitos y duraciones sobre una copia aislada de la entrega. Fijar versiones compatibles del adaptador y el motor en el ensayo. | Mostrar dependencias, detectar una clave repetida y un hito huérfano, y reproducir los resultados de ambos meses tras reejecutar. | Alto |

**Revisión local del 30 de diciembre de 2026 · `feature/practicas-duckdb` sobre `54963a7`**

- **5.1 · [Frozen DuckLake](http://127.0.0.1:5173/flight-anatomy/arquitectura/?lang=es#frozen) · Aplazar.** Chromium 161 y Wasm 1.32.0 (motor 1.4.3) cargaron DuckLake `de813ff` y recibieron los bytes 0–16 383 con HTTP 206. El lector admite versiones físicas 64–67 y rechazó la 999 de la copia generada con DuckDB 2.0.1. Se detuvo el ensayo antes de comprobar paridad o medir rendimiento. Se mantiene la entrega con manifiesto y Parquet.
- **5.2 · [Quack](http://127.0.0.1:5173/flight-anatomy/arquitectura/?lang=es#quack) · Descartar el servidor permanente para Pages.** Con la extensión `3bc63c01f8`, la consulta local y dos clientes coincidieron en 118 minutos para los dos viernes y 1 086 para los 30 vuelos. En la captura, cada cliente envió y recibió 668 y 250 bytes para el par, 615 y 249 para el mes. Son cuerpos HTTP registrados, sin cabeceras. El servidor hizo la suma y se verificó su cierre. El ensayo no mide el rendimiento de una red externa.
- **5.3 · [dbt-duckdb](http://127.0.0.1:5173/flight-anatomy/arquitectura/?lang=es#dbt) · Adoptar como control local opcional.** Con dbt-duckdb 1.12.0, dbt Core 1.12.8 y DuckDB 2.0.1 fallaron las dos pruebas previstas, una por clave repetida y otra por hito huérfano. Tras reconstruir, las 1 790 operaciones coincidieron por ID, fecha y duraciones. Agosto conservó 876 mediciones por fase de 916 operaciones y septiembre 869 de 874.

Los [ensayos reproducibles](../experimentos/ensayos.py) son independientes de AWS y de la compilación. El [recorrido web](../web/tests/revisar-experimentos.cjs) prueba los seis pasos, la decisión personal, las variantes, la recuperación, la restauración independiente y el acceso por teclado y táctil en ambos idiomas y temas. Se mantienen pendientes la evaluación con participantes y las mediciones de Pages.

## Revisión transversal de las cinco fases

- **Motor.** El navegador comprueba la huella de la captura completa. Con un recuento alterado descarta el perfil y mantiene la consulta en vivo. El lector puede distinguir las 34 filas estimadas de las 2 observadas sin condicionar el análisis de los relojes a la disponibilidad de la captura.
- **Historial.** La descarga de V3 usa los bytes verificados. El consumidor comprueba la repetición de 3…3 y la recuperación de V5 por separado. Una comprobación anterior no sirve para otro intervalo.
- **Ingeniería.** El contraste de vuelos similares exige la ruta dirigida y ambos límites del mes. M7 indica cuándo provocar el cambio de versión antes de publicar.
- **Athena.** La simulación identifica los vuelos anteriores del 17 y 24 como referencia local. La calculadora rechaza separadores ambiguos en los campos enteros. Escribe `8000` para indicar ocho mil DPU·ms.
- **Experimentos.** La decisión personal se distingue de las respuestas evaluadas. El [control de paridad](../web/tests/paridad.mjs) revisa huellas, entradas y SQL sin iniciar servidores. El [ensayo independiente de dbt](../experimentos/ensayos.py) comprueba los cuatro tipos de hito por operación en ambas construcciones.

## Evidencia de partida

Revisión local en Windows sobre `54963a7`. Graphify permitió localizar las conexiones entre prácticas, lectores y pruebas. Se contrastaron en el código, el SQL y el navegador. Se consultaron Context7 y las referencias enlazadas. Para las diferencias entre versiones se comprobó el comportamiento de los binarios instalados.

- **Datos.** Python 3.13.17, DuckDB 2.0.1 (`8d78114e90`), catálogo DuckLake 1.1 y extensión `08089b16dc`. Catálogo y lote activo verificados en solo lectura contra cada manifiesto. Coincidieron los cinco SHA-256. Septiembre, snapshot 7, tiene 874 operaciones y 869 mediciones por fase. Agosto, snapshot 13, tiene 916 y 876. Son dos entregas de meses distintos.
- **Consulta.** `check:data` pasó en ambos meses, MVP y EH. En un ensayo aparte con Node.js 26.13.1, la consulta de fases dio 2 → 30 → 2 en ambas variantes y en nativo. Las dos reescrituras nativas conservaron columnas, tipos y resultados ordenados. La fase 1 incorporó estas variantes a [paridad](../web/tests/paridad.mjs).
- **Recorrido.** Pasaron `build` y `check:browser` con Vite 8.4.6 y Playwright 1.66.1. En Chromium se comprobó además la consulta de fases, su filtro y el historial F4/M4 a 1366 y 390 px. La fase 1 añadió el interruptor de fechas al inspector existente.
- **Pendiente.** Evaluar con lectores si pueden distinguir estimación de resultado y elegir la exportación correcta sin ayuda. No se midió el rendimiento en Pages ni se ejecutaron ensayos en AWS.

## Cómo cerrar cada entrega

- **Aprendizaje.** Revisar los seis pasos, probar el error y la recuperación, y mantener las cuatro partes del reto final.
- **Evidencia.** Probar una captura incompatible y una medida ausente. Conservar visible qué se pudo comprobar.
- **Datos.** Para cambios de SQL web, exportaciones o motor, ejecutar `npm --prefix web run check:data`. Para cargas y reglas, cubrir límites, ausencias, duplicados, orden temporal, reejecución, sustitución y reversión con las [pruebas Python](../tests/).
- **Web.** Si afecta a la compilación, ejecutar `npm --prefix web run build`. Para cambios interactivos, probar la compilación actual con `npm --prefix web run check:browser` y comprobar enlaces directos, teclado, móvil, español e inglés, ambos temas y restauración.
- **Seguimiento.** Al terminar una propuesta, añadir junto a su número la revisión, el enlace al ejercicio o ensayo y el resultado de la comprobación. Revisar versiones y fuentes al actualizar el [informe](informe-duckdb-ducklake-athena.md#lecturas-prácticas-adicionales--30-de-diciembre-de-2026).
