# Plan para aprender DuckDB y DuckLake en Anatomía de un vuelo

**Propuesta para revisión · 19 de diciembre de 2026 · Solo documentación**

[Recomendación](#por-dónde-empezaría) · [Mapa de la web](#qué-conservar-y-dónde-ampliar) · [Teoría y diagramas](#teoría-y-diagramas-que-conviene-añadir) · [Diseño](#diseño-de-las-prácticas-dinámicas) · [Ejemplos de código previstos](#qué-ejemplos-de-código-preparar-después) · [Entregas y pruebas](#secuencia-de-trabajo-y-aceptación) · [Evidencia](#evidencia-de-esta-revisión)

[Análisis crítico de las ocho fuentes](analisis-fuentes-duckdb-ducklake.md) · [Ocho prácticas fáciles y ocho de nivel medio con respuestas](practicas-duckdb-ducklake.md)

## Por dónde empezaría

**Abriría la primera ampliación con una suma que da [472 minutos cuando debería dar 118](practicas-duckdb-ducklake.md#3-uniones).** Los dos DL752 de septiembre tardaron 13 y 105 minutos en despegar. Si se añade el detalle de los cuatro hitos de cada operación y se vuelve a sumar la duración del vuelo, cada valor aparece cuatro veces. El SQL es válido. Para descubrir el error hay que saber qué representa cada fila. Esa pregunta conecta la iniciación a SQL con el trabajo de revisar un informe real.

La segunda ampliación partiría de otra sorpresa. En el laboratorio ficticio, [los snapshots 2 y 4](practicas-duckdb-ducklake.md#4-catálogo) suman 40 minutos cada uno. Uno contiene cinco salidas y el otro cuatro. El lector que acaba de aprender a comprobar el número de filas ya tiene un motivo para abrir el catálogo y averiguar qué cambió.

| Prioridad | Decisión propuesta | Evidencia de aprendizaje |
| --- | --- | --- |
| **Primera entrega** | Explicar sesión, archivo, tipos y unidad de cada fila. Ampliar el laboratorio y la consulta de hitos con los datos que ya están en la web. | El lector distingue una vista de una copia y corrige el total de 472 a 118 sin perder el contexto meteorológico. |
| **Segunda entrega** | Hacer que el historial permita investigar una corrección, una sustitución y una compactación. Conectar archivos del lago con grupos de Parquet. | El lector explica los dos totales de 40 y por qué descartar grupos puede conservar el resultado. |
| **Tercera entrega** | Enseñar a decidir qué mantenimiento tiene sentido y qué evidencia necesita una entrega. | El lector detecta una política que impediría regenerar un informe y comprueba la cobertura y la procedencia de las cifras reales. |
| **Opcional** | Simular la revisión de una propuesta concurrente con puertas ficticias. | El lector detecta una celda errónea aun cuando la cobertura del gráfico alcanza el 100 %. |

Se mantienen el [recorrido actual](../PRODUCT.md), la [arquitectura](architecture.md) y el [modelo del lago](datalake.md). Los ocho pares de actividades son unidades de contenido que caben dentro de las páginas actuales. Varios se resuelven ampliando una práctica que ya existe. No se propone añadir dieciséis entradas al menú.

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
| [Historial de archivos](../web/src/laboratorio.ts) · `laboratorio/#ducklake-nativo` | Nueve operaciones registradas, tabla, catálogo, Parquet y rastro de una fila. | Usar esas cuatro vistas para F4 y M4. Tras compactar, ofrecer F6 y M6 desde `tecnologia/#mantenimiento`. Mantener la grabación original como referencia. |
| [Arquitectura](../web/arquitectura/index.html) · `arquitectura/#entrega` | Flujo local, manifiestos y meses. | Añadir «¿Qué cuenta este porcentaje?» (F8) y enlazar con la decisión de retención (M6). La entrega de un mes sigue siendo independiente de la del otro. |
| [Caso](../web/caso/index.html) y [reto final](../web/otro-vuelo/index.html) · `caso/#resumen-guia`, `otro-vuelo/#prueba-fin` | Evidencia del par inicial y un informe para otra pareja. | Añadir la revisión opcional M8 antes de cambiar de vuelo. Reutilizar el informe y sus cuatro partes. No exigir el simulador de ramas para terminarlo. |
| [Simulador de cargas](../web/src/laboratorio-cargas.ts) · `laboratorio/#practicar-cargas` | Validar una ventana, confirmar o deshacer y comparar estados locales. | F7 y M7 como caso opcional «Revisar una propuesta». El ejercicio usa una copia aislada y enlaza con `tecnologia/#concurrencia`. |

### Dos recorridos sin separar a los lectores

- **Quien empieza con SQL** sigue las tres salidas, identifica una fila, prueba los tipos, despliega los ocho hitos y abre el par real. Puede resolver solo los ejercicios fáciles y consultar el resto después.
- **Quien revisa la ingeniería** empieza por el manifiesto, reconstruye una cifra y examina la versión, el inventario, las exclusiones y la lectura física. Termina decidiendo qué conservar. Puede ir directamente a las prácticas medias con los datos iniciales cargados.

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

### Pantalla de referencia

Propuesta para [M3](practicas-duckdb-ducklake.md#3-uniones). El lector entra desde la consulta del viento. La primera pantalla muestra la pregunta y las dos operaciones. El detalle se abre al elegir «Añadir los hitos». El boceto corresponde al momento en que aparece el error.

~~~text
Septiembre de 2026  ·  Datos BTS  ·  SQL en vivo  ·  Snapshot 7

¿Por qué ahora suman 472 minutos?

[ Vuelos ]   [ Todos los hitos · seleccionado ]   [ Solo despegue ]

2 operaciones distintas       8 filas devueltas       472 min al sumar

Día   Minutos por vuelo   Repeticiones   Aportación
18            13                4             52 min   [Ver las 4 filas]
25           105                4            420 min   [Ver las 4 filas]

Aportación al total en minutos                   0         210       420
18   Original      13                            ▏
     Tras unir     52                            ██
25   Original     105                            █████
     Tras unir    420                            ████████████████████

[Ver SQL]   [Abrir el plan]   [Pedir una pista]   [Restablecer]
~~~

En la web, dibujar las barras con el valor exacto sobre una escala común. El boceto ilustra la composición. Tras resolverlo, la pregunta pasa a «¿Cómo conservarías una operación sin parte meteorológico?» y se ofrece la muestra con ausencias. El botón de volver recupera la consulta inicial.

| Vista propuesta | Control que la modifica | Tabla y gráfico vinculados | Qué tiene que explicar la respuesta |
| --- | --- | --- | --- |
| Sesión y tipos | Corregir el origen, releer o regenerar | Filas originales y valores inferidos, barras de vista y copia | Qué se calculó de nuevo y cuándo se guardó una copia. |
| Uniones | Cambiar el tipo de hito y desplegar una operación | Filas por clave y barras segmentadas de minutos | Por qué cambió el número de filas y qué cifra se repitió. |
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

| Orden | Alcance propuesto | Dependencia y coste relativo | Condición para darlo por bueno |
| --- | --- | --- | --- |
| 1A | Sesión, ficha CLI, tipos y copias. [F1, M1](practicas-duckdb-ducklake.md#1-sesión), [F2](practicas-duckdb-ducklake.md#2-entrada). | Bajo a medio. Reutiliza el CSV y el editor. Requiere validar tipos y restauración. | Con una fila visible, distinguir 3 resultados de 1. Justificar 16 frente a 20 y conservar tres códigos distintos. |
| 1B | Carga y uniones. [M2](practicas-duckdb-ducklake.md#2-entrada), [F3, M3](practicas-duckdb-ducklake.md#3-uniones). | Medio. Separar las muestras de práctica del lector de septiembre. | Detectar una copia y una contradicción. Pasar de 8 filas a 2 y de 472 a 118 min. Mantener el vuelo sin METAR. |
| 2A | Historia por clave y esquema. [F4, M4](practicas-duckdb-ducklake.md#4-catálogo). | Medio. Se puede empezar con el JSON actual. El registro de cambios y los identificadores internos requieren una captura ampliada. | Explicar 40 min con cinco o cuatro filas, la columna nula y el paso de dos archivos a uno sin alterar los 37 min. |
| 2B | Orden físico y lectura por niveles. [F5, M5](practicas-duckdb-ducklake.md#5-lectura). | Medio para el modelo, mayor para el experimento nativo controlado. | Predecir correctamente los grupos candidatos, obtener 40.960 € en ambos órdenes y distinguir el perfil de seis archivos de la descarga web. |
| 3A | Inlining y retención. [F6, M6](practicas-duckdb-ducklake.md#6-mantenimiento). | Medio. Necesita un catálogo de ensayo independiente. | Verificar el límite inclusivo, preservar las lecturas lógicas y detectar el informe en riesgo sin tocar el lago real. |
| 3B | Evidencia y cobertura. [F8, M8](practicas-duckdb-ducklake.md#8-evidencia). | Medio. Requiere distinguir meses, tipos de evidencia y conjuntos verificados. | Comprobar denominadores, explicar +97 frente a +49 y mantener las estimaciones sin atribuir causas. |
| 4 | Revisión de una propuesta. [F7, M7](practicas-duckdb-ducklake.md#7-revisión). | Opcional. Usa el concepto de versión de 2A y la distinción entre consulta y copia de 1A. | Rechazar una revisión obsoleta, localizar una discrepancia con cobertura completa y mantener el informe anterior hasta la nueva exportación simulada. |

**Primera entrega propuesta.** 1A y 1B permiten completar el recorrido desde una consulta de tres filas hasta una unión verificable con vuelos reales. Si hay que reducir el alcance, conservar F3 y M3 y el tratamiento de tipos de F2. Aplazar primero el simulador de ramas y las mediciones de rendimiento más costosas.

### Pruebas que acompañarían a la implementación

1. **Datos y SQL.** Probar cada solución con la muestra normal y la de contraste. Cubrir nulos, ceros, empate, repetición exacta, contradicción, extremos temporales, rollback y reejecución. Si cambia el SQL web, ampliar la [prueba de paridad](../web/scripts/paridad.mjs) para DuckDB nativo y DuckDB-Wasm con los mismos archivos. Mantener intactos el contrato público y los lockfiles salvo decisión específica posterior.
2. **Grabaciones.** Guardar versión de motor y extensión, opciones efectivas, semilla o datos de entrada, sentencia, snapshot y resultado. Regenerar en un directorio temporal independiente. Comprobar filas visibles antes y después, incluido el acceso histórico. Para los nombres físicos variables, mostrar alias trazables.
3. **Rendimiento.** Verificar igualdad de resultados antes de comparar trabajo. Separar captura nativa y navegador. Documentar población, distribución, formato, compresión, número de archivos y grupos, hilos, hardware, versiones, caché y repeticiones. Informar tiempos y dispersión solo si se midieron. Un límite estimado o un tamaño comprimido debe conservar su propia etiqueta.
4. **Recorrido.** Comprobar enlaces directos y retorno, borradores previos, navegación con Tab, Enter y flechas, foco tras errores, lectura sin color, vista móvil de 390 px y cambio de tema. Verificar carga bajo la base de Pages, recarga, falta de ADS-B, error de hash y resultados tardíos de otra selección.
5. **Regresión del caso.** Conservar septiembre por defecto, JFK → LAX, los DL752 del 18 y del 25 y la comparación dentro de un solo mes. Distinguir el adelanto temporal de 15 min del caso, el de 20 min de su grabación y los minutos ficticios del laboratorio. Ejecutar las pruebas Python del repositorio, `npm --prefix web run check:data` y `npm --prefix web run build` cuando se implemente.

## Evidencia de esta revisión

| Comprobado al preparar el plan | Alcance |
| --- | --- |
| Lectura de las ocho fuentes y contraste con documentación primaria | El [análisis](analisis-fuentes-duckdb-ducklake.md) enlaza las referencias junto a cada decisión. La revisión de la demo externa fue de código y documentación. |
| Grabación de salidas, datos de ventas y perfil del lago | Recuentos y sumas de los siete estados de salidas con datos, límites de la tienda y recuentos de los perfiles existentes. No se regeneraron las capturas. |
| Parquet incluidos en la web | Se contrastaron las cinco huellas SHA-256 con los manifiestos. DuckDB nativo 2.0.1 confirmó 916 y 874 operaciones, 3.664 y 3.496 hitos y 3.496 y 3.474 asociaciones meteorológicas en agosto y septiembre respectivamente. |
| DL752 en septiembre | Se consultaron los ocho hitos, las fases, los METAR y las 18 filas ADS-B. La suma de las subfases coincide en microsegundos con cada una de las seis duraciones principales. La unión con todos los hitos devolvió 8 filas y 472 min. Al elegir despegue devolvió 2 filas y 118 min. El reparto de los 97 min fue +92, +7 y −2. |

**Pendiente de una futura implementación.** Los diseños, simulaciones, nuevas capturas y verificaciones web descritos aquí todavía no existen. Esta propuesta no cambia la aplicación, la política de retención, las reglas de vuelo ni la publicación. Las comprobaciones con navegador, la paridad de las consultas nuevas y los ensayos de mantenimiento pertenecen a esas entregas.
