# Anatomía de un vuelo

<!-- impeccable:product-schema 1 -->

## Platform

web

## Propósito y público objetivo

Anatomía de un vuelo es una web interactiva para **aprender SQL y trabajar con DuckDB y su ecosistema**. Quien empieza puede ejecutar su primera consulta en el navegador con **DuckDB-Wasm**. Quien ya conoce SQL puede investigar cómo funciona el motor, cómo se versionan las tablas con **DuckLake** y cómo se publica un resultado reproducible.

Los vuelos reales sirven de caso práctico. El viernes 25 de septiembre de 2026, el DL752 tardó 97 minutos más que el viernes anterior. ¿Cuántos de esos minutos transcurrieron en el aire? El lector lo investiga con SQL en DuckDB-Wasm. Después, una corrección ficticia permite comprobar cómo recuperar el informe original con DuckLake.

El proyecto también sirve como portafolio de ingeniería de datos. Quien lo evalúa puede seguir una cifra desde los archivos originales hasta el gráfico, revisar el código y reproducir los resultados.

## Objetivos de aprendizaje

- En **SQL**, leer y escribir consultas para filtrar y agrupar filas, unir vuelos con sus hitos, calcular duraciones y distinguir un cero de un valor ausente (`NULL`).
- Con **DuckDB**, consultar archivos CSV y Parquet, interpretar el plan de ejecución y reproducir un análisis en local desde la consola o con Python.
- Con **DuckDB-Wasm**, la versión de DuckDB para WebAssembly, ejecutar SQL en el navegador y seguir los datos desde la descarga del Parquet hasta el gráfico. Identificar qué calcula el motor en segundo plano, qué conserva la sesión y qué sucede al recargar la página.
- Con **DuckLake**, entender cómo el catálogo relaciona cada versión de una tabla con sus archivos. En la práctica local, usar la extensión de DuckLake en DuckDB para crear una tabla, corregir un dato y recuperar la versión anterior.

### Cómo se conectan las herramientas

El lector aprende a elegir qué parte del trabajo hacer en local y cuál llevar al navegador. En el piloto, Python coordina la preparación con DuckDB nativo. La extensión de DuckLake permite consultar una versión concreta de las tablas y exportarla a Parquet. DuckDB-Wasm consulta esos archivos con SQL y la interfaz representa los resultados.

Para elegir entre alternativas, el lector compara DuckDB, SQLite y PostgreSQL como bases de datos para el catálogo. Las [prácticas de Arquitectura](#arquitectura) amplían el recorrido con capturas de Frozen DuckLake, Quack y dbt y con simulaciones de Athena. El objetivo es justificar cada decisión según la cobertura, el coste, el rendimiento y los límites de la evidencia.

## Alcance del piloto

El comparador permite elegir dos operaciones reales de la **misma ruta dirigida y el mismo mes**, según la fecha local de salida de BTS. El piloto cubre Nueva York (JFK) → Los Ángeles (LAX) en agosto y septiembre de 2026. Abre con los vuelos DL752 del 18 de septiembre (A) y del 25 (B).

Cuatro hitos delimitan tres fases. La tabla expresa las duraciones en minutos. Una diferencia **B − A** positiva indica que B tardó más.

| Fase | Hitos de inicio y fin | A · 18 sep. | B · 25 sep. | B − A |
| --- | --- | ---: | ---: | ---: |
| Antes de despegar | Salida de puerta → despegue | 13 | 105 | +92 |
| En el aire | Despegue → aterrizaje | 299 | 306 | +7 |
| Tras aterrizar | Aterrizaje → llegada a puerta | 10 | 8 | −2 |
| **Puerta a puerta** | **Salida de puerta → llegada a puerta** | **322** | **419** | **+97** |

Solo **7 de los 97 minutos adicionales** transcurrieron en el aire. El retraso de llegada se mide frente al horario previsto de cada operación. El vuelo del día 25 llegó **49 minutos tarde**. Los [ocho horarios del ejemplo](web/src/datos/piloto/dl752.csv) están en UTC.

## Principios del producto

### Cómo interpretar una comparación

Si B tarda más, el **comparador** destaca la fase con el mayor aumento. Si tarda menos, destaca la mayor reducción. En caso de empate destaca todas las fases que comparten ese valor. Si ambos viajes duran lo mismo, muestra las compensaciones o indica que las tres fases coinciden.

En la [práctica M8](#ocho-parejas-de-prácticas) y el [reto final](#reto-final) se busca el **mayor cambio en valor absoluto** y se conserva el signo al explicarlo. Entre los DL752 del 2 (A) y el 19 (B) de septiembre, las diferencias fueron +24, +25 y −31 minutos. B tardó 18 minutos más. El mayor aumento se produjo en el aire (+25), pero el mayor cambio ocurrió tras aterrizar (−31).

### Fuentes y límites de la evidencia

| Fuente | Qué permite afirmar |
| --- | --- |
| BTS | Los horarios previstos y los hitos registrados permiten medir retrasos y duraciones. |
| ADS-B de adsb.lol | Las posiciones permiten estimar el movimiento durante los intervalos cubiertos. Una laguna en la traza deja ese intervalo sin clasificar. |
| Partes METAR de IEM | Las observaciones describen las condiciones en la estación y a la hora del parte. Por sí solas no demuestran la causa de una espera. |

La entrega conserva todas las operaciones, incluidas cancelaciones y desvíos. Un vuelo es comparable si las tres fases son válidas. Cuando falta un tiempo, el comparador señala que la comparación de puerta a puerta está incompleta. Conserva los tiempos válidos y solo calcula B − A en las fases con ambas duraciones. Si falta una traza o un parte, se limita el contexto y se mantienen las duraciones calculadas con BTS.

### Datos y ejecución

Cada práctica identifica si usa operaciones reales o muestras ficticias, aunque compartan números de vuelo. También indica cómo se obtiene el resultado.

| Modalidad | Qué ocurre |
| --- | --- |
| SQL en vivo | DuckDB-Wasm ejecuta la consulta en el navegador. |
| Copia temporal | El lector modifica una tabla en memoria sin alterar la publicación. |
| Captura o grabación | La web reproduce resultados obtenidos previamente en el entorno indicado. |
| Simulación | El lector cambia las entradas de un modelo didáctico. Las estimaciones se distinguen de las mediciones. |
| Ejecución local | La receta se reproduce en el equipo del lector. |

Cada catálogo tiene su propio historial. El número de versión (*snapshot*) solo tiene sentido dentro de ese catálogo. Para reproducir un informe se necesita la versión con sus datos o la exportación verificada.

## Recorrido

La portada, el menú y los enlaces de continuación siguen este orden. Cada página interior tiene un índice de capítulos y admite enlaces directos.

[Inicio](#inicio) · [Desde cero](#desde-cero) · [DuckDB y DuckLake](#duckdb-y-ducklake) · [Caso DL752](#caso-dl752) · [Arquitectura](#arquitectura) · [Laboratorio](#laboratorio) · [Reto final](#reto-final)

### Inicio

La acción principal abre el editor de SQL en vivo. Las cuatro consultas del Parquet de septiembre (snapshot 7) cuentan filas y duraciones registradas, muestran cinco salidas de ejemplo, agrupan las operaciones por estado y miden el tiempo hasta el despegue de los dos viernes.

El reloj usa `dl752.csv`. Empieza en el minuto 80 y avanza por hitos o minuto a minuto. La resta entre puerta y despegue y su fuente BTS están a la vista para contrastarlas con el SQL. Cada fuente plantea una pregunta sobre su muestra.

La portada enlaza con la corrección ficticia de 105 a 85 minutos, las simulaciones opcionales de Athena y el reto con informe descargable.

### Desde cero

Con tres salidas ficticias, el lector filtra filas, suma minutos a mano y comprueba el resultado con SQL. Distingue el recuento de viajes del de duraciones medidas, identifica qué datos dependen de la sesión y sigue una corrección.

### DuckDB y DuckLake

Una consulta en vivo identifica el motor y cuenta las operaciones de septiembre. La guía presenta las novedades de DuckDB 2.0 y compara la ejecución local, en el navegador y en un servidor. AWS Lambda se incluye como ejemplo de arquitectura.

- Desde el taller, **«¿Son 97 minutos de retraso?»** invita a predecir cuántos DL752 devuelve la consulta al retirar el filtro de fechas. La tabla sigue visible al alternar el filtro e inspeccionar el plan en vivo o las capturas nativas. El lector comprueba los recuentos y los ocho hitos, interpreta las tres diferencias y justifica qué cambia al invertir A y B. Puede restaurar el ejercicio y volver a M8.
- El **simulador de lectura asíncrona** recorre cuatro grupos de Parquet con tres latencias. Muestra cuándo el hilo de trabajo procesa datos o espera y qué lecturas adelantan los hilos de E/S. El benchmark de DuckDB permite alternar tamaño y tiempo de consulta para seis disposiciones de los mismos datos en S3.
- La guía explica cómo DuckLake publica y reconstruye **versiones de tablas**. Una matriz de rutas y meses muestra qué archivos se leen y cuántas operaciones se cuentan al combinar origen y fecha con `AND` u `OR`. Usa capturas nativas del snapshot 13 y enlaza al inventario de Arquitectura.
- La comparación de **formatos de tabla** se presenta separada de la de **motores de consulta**. Para investigar el tiempo en JFK se puede cambiar de motor manteniendo el paso actual, desde los datos hasta el resultado. Las prácticas usan ventas y vuelos.

### Caso DL752

El índice se genera a partir de las secciones de una página continua y destaca el paso que se está leyendo.

1. En **Horarios** se exploran los cuatro hitos de cada vuelo en `dl752.csv`, por fase y en hora local o UTC.
2. El **Taller SQL** reconstruye los 97 minutos en seis ejercicios. Cada ejecución recrea la tabla temporal con los dos vuelos del extracto. Desde aquí se accede al plan de consulta y a las uniones con los datos del mes.
3. El **Comparador** consulta los Parquet del mes. Seleccionar una fase en la tabla o las barras de contribuciones actualiza los hitos BTS, el contexto METAR y las estimaciones ADS-B disponibles.
4. La **Simulación** permite cambiar el despegue en una copia temporal, confirmar o deshacer la edición y probar la exportación a Parquet.
5. En **Versiones**, una grabación independiente de DuckLake adelanta el despegue de las 02:18 a las 01:58 UTC. La corrección ficticia reduce de 105 a 85 los minutos en JFK. El comparador conserva los 105 publicados.
6. La **Conclusión** distingue duración y retraso, explica los cambios por fase y señala qué causas quedan sin demostrar.

### Arquitectura

El mapa sigue un tramo de `dl752.csv` en siete etapas que se pueden recorrer manualmente o en secuencia. Conecta las fuentes, DuckDB nativo, DuckLake, la exportación, GitHub Pages, DuckDB-Wasm y el gráfico. El enlace de vuelta conserva el tramo. La entrega mensual muestra archivos, manifiesto y cobertura, y enlaza con la simulación de retención (M6).

Las dos simulaciones opcionales de **Athena** siguen seis pasos. El lector plantea una pregunta, predice el resultado, cambia las entradas, ejecuta la simulación, comprueba la evidencia y justifica su conclusión con una variante sin pistas.

- En la primera localiza dónde se filtran los dos DL752 de septiembre y qué se transfiere al cambiar el cliente, la fuente, la unión o el máximo de unidades de procesamiento (DPU).
- En la segunda estima el coste de cómputo con una tarifa ilustrativa y distingue una medición pendiente de un consumo cero.

Para el ensayo externo opcional, la web verifica el manifiesto y `vuelos.parquet` de septiembre y prepara una ficha descargable. No solicita credenciales ni ejecuta consultas en AWS.

La web reproduce capturas de tres **experimentos locales opcionales**. El lector comprueba si DuckDB-Wasm abre un catálogo congelado (Frozen DuckLake), sigue la suma de minutos del DL752 en dos clientes Quack y revisa cómo dbt reconstruye ambos meses tras detectar errores. Decide si adoptar, aplazar o descartar cada alternativa, justifica su decisión y la compara con la del piloto sin alterar la entrega.

### Laboratorio

El laboratorio ofrece SQL libre, ejercicios guiados y prácticas independientes. «Filas y tipos» agrupa F1, M1, F2 y M2. «Validar un lote» permite simular una carga y acceder a F7. El historial enlaza con el ensayo de volcado de la guía (F6).

En **Ingeniería de datos** se validan avisos ficticios, se audita una corrección y se comprueba qué conserva un informe al añadir una columna y compactar archivos. La búsqueda de vuelos similares compara cada DL752 del ejemplo con otros viajes completos de la ruta y el mes. Suma las diferencias absolutas de las tres fases para evitar compensaciones. Las prácticas usan capturas nativas y piden predecir, comprobar y justificar una variante sin pistas.

### Reto final

El reto muestra el progreso y enlaza a la primera parte pendiente. **La descarga del informe requiere resolver cuatro partes guiadas.** Editar una respuesta evaluada invalida esa parte y retira la descarga hasta comprobarla de nuevo.

1. **Filtrar con SQL** todas las salidas del día 18 y probar la misma consulta en cuatro muestras ficticias.
2. **Investigar dos vuelos** comparables de septiembre de 2026, calcular las tres fases con SQL y explicar las diferencias B − A. La comprobación muestra el desglose en un gráfico.
3. **Recuperar un total ficticio** con capturas de DuckLake. El cotejo por ID permite filtrar por mes y vuelo, mantiene visibles las filas excluidas y destaca los minutos del ID elegido.
4. **Justificar tres decisiones** sobre qué ejecuta el SQL, cómo reproducir un resultado y qué se conserva tras una edición. Se muestran los datos de partida, se destaca la evidencia al responder y se confirman las tres decisiones juntas.

El informe incluye consultas, fuentes, catálogo, versión, cambios por fase, conclusión, total histórico y decisiones razonadas.

## Prácticas y evaluación

### Ocho parejas de prácticas

Las [16 prácticas](docs/practicas-duckdb-ducklake.md) se agrupan por tema y dificultad. **F** indica el nivel fácil y **M**, el medio. Tienen acceso directo y se pueden restaurar por separado sin borrar el trabajo de SQL libre.

| Tema | Nivel fácil | Nivel medio |
| --- | --- | --- |
| Sesión · Laboratorio | **F1** · Predecir el número de filas y comprobarlo en el navegador. | **M1** · Comparar una vista con una copia tras cambiar los datos. |
| Entrada · Laboratorio | **F2** · Conservar los ceros iniciales de un código de equipaje. | **M2** · Decidir si se publica un envío ficticio con registros repetidos o contradictorios. |
| Uniones · DuckDB y DuckLake | **F3** · Relacionar dos vuelos de septiembre con sus ocho hitos. | **M3** · Corregir una unión que multiplica la suma y probar el SQL con dos vuelos ficticios de igual duración. |
| Versiones · Laboratorio | **F4** · Predecir los totales ficticios del DL752 de septiembre y localizar la corrección por archivo y posición. | **M4** · Comparar versiones por ID y simular la actualización incremental de una copia. |
| Lectura · DuckDB y DuckLake | **F5** · Predecir qué grupos de filas de Parquet se pueden descartar y contrastar el resultado con SQL en el navegador. | **M5** · Filtrar las mismas ventas con dos ordenaciones distintas. Distinguir modelo, ensayo nativo y perfil del lago. |
| Mantenimiento · DuckDB y DuckLake | **F6** · Contrastar el inventario del catálogo y los Parquet con una sola lectura lógica durante el volcado. | **M6** · Simular la retención. El plan de siete días se bloquea porque dejaría fuera la versión necesaria para el informe. El piloto conserva sus snapshots. |
| Revisión · Laboratorio | **F7** · Asignar puertas ficticias y distinguir el borrador de la exportación anterior. | **M7** · Contrastar cada celda con el aviso de Operaciones y distinguir la consulta actual del informe anterior. |
| Evidencia | **F8** · En Arquitectura, comparar la cobertura por operación o por hito, en uno o ambos meses. | **M8** · Desde el caso o el reto, defender la comparación con dos filas. Requiere tres fases verificables en ambos vuelos. Es opcional. |

En **F4**, el lector contrasta V2, V3 y los archivos físicos antes de decidir qué exportar. Puede descargar las cinco salidas de V3 y consultar por separado los snapshots del piloto. En **M4** puede repetir un cambio, saltar varias versiones o reconstruir la copia si falta historial. La predicción y la conclusión se evalúan por separado. Las variantes de V4 y V5 requieren una justificación personal sin pistas.

La **simulación de M7** se abre también desde el índice. Cada aviso nuevo requiere revisar la propuesta. El lector puede cancelar una propuesta obsoleta o revisarla sin perder la última puerta confirmada. Al final justifica su decisión en una variante sin pistas.

### Ampliaciones y repaso del reto

El lector puede predecir los recuentos de las cuatro muestras y qué viaje duró más. Tras calcular las fases con SQL, puede anticipar el sentido de cada cambio y comprobar la resta B − A. Estas predicciones y los repasos de medianoche y `COUNT` son opcionales. Las dos primeras partes ofrecen ampliaciones independientes del informe.

1. Combinar vuelo, fecha y duración sobre 12 salidas ficticias. DuckDB comprueba la consulta con una segunda muestra de control.
2. Comparar A y B con otros seis viajes completos de septiembre. La muestra prioriza los números de vuelo elegidos y se completa con otras salidas de la ruta si hace falta. Los empates con B quedan fuera del recuento de viajes más rápidos.

El **test opcional** intercala tres preguntas de DuckDB y tres de DuckLake. Muestra la puntuación por tema y explica cada respuesta con un enlace al ejemplo de la guía. Se puede repetir con las opciones en otro orden.

La **evaluación opcional sin pistas** ofrece casos ficticios aleatorios para cada parte. El lector empieza en Aplicación, sube un nivel al acertar y baja uno al fallar, entre Fundamentos y Transferencia. Por competencia se muestran el nivel más alto superado, los aciertos sobre el total y el próximo repaso.

Un error programa un repaso por competencia y nivel para el día siguiente. Un acierto en ese repaso programa el siguiente para tres días después. Tras otro acierto, el intervalo pasa a siete días. Los fallos en el filtro, la interpretación de vuelos, los totales históricos o las decisiones guiadas también activan refuerzo.

### Qué se conserva

| Alcance | Comportamiento |
| --- | --- |
| Página | Inicio recupera el borrador de cada consulta al alternar ejemplos o cambiar de idioma. La tabla de la simulación del caso se pierde al recargar o salir del caso. |
| Pestaña | Puede quedar un resumen del cambio confirmado. Se conservan el borrador SQL de M3, la conclusión de M8, las respuestas del reto y el intento del test. |
| Navegador entre visitas | Se guardan idioma y tema, progreso local de las prácticas, selecciones de F6 y M6, borradores de las simulaciones de puertas y de cada práctica de Athena, resultados por competencia y fechas de repaso. |

Si cambia la entrega utilizada en la investigación, se conserva el SQL y se pide comprobar de nuevo las fechas y las duraciones.

## Identidad visual y accesibilidad

La web combina superficies neutras, texto en Instrument Sans y código monoespaciado con resaltado SQL. Los [estilos comunes](web/src/estilos/estilo.css) y el [tema visual](web/src/estilos/tema-motherduck.css) definen los tonos para los modos claro y oscuro.

| Color | Uso |
| --- | --- |
| Amarillo | Acento de la identidad visual y acciones principales, como ejecutar SQL. |
| Azul | Vuelo A en el reloj, las tablas, las leyendas y los gráficos. |
| Naranja | Vuelo B en esos mismos componentes. |
| Azul suave con borde | Paneles que agrupan código y controles en ejercicios SQL y ejemplos técnicos. Las recetas locales se presentan por separado. |
| Verde, rojo y ámbar | Aciertos, errores y avisos, acompañados de una explicación escrita. |

Al invertir la pareja, el azul sigue identificando a A y el naranja a B. Las letras, las fechas, los signos y las unidades permiten leer el resultado sin depender del color. Las etiquetas distinguen SQL en vivo, capturas y simulaciones.

Ambos temas deben mantener el contraste, el foco visible, el acceso por teclado y la lectura en móvil. La tabla permite consultar las duraciones aunque falle el gráfico. El tema sigue al sistema hasta que el lector elige uno manualmente.

## Idiomas y navegación

La primera visita abre en inglés. El selector junto al tema muestra ambos idiomas y resalta el actual. En pantallas estrechas usa **EN** y **ES**. El cambio conserva la ruta, los parámetros de comparación y el capítulo. La elección es independiente del tema. La búsqueda, los textos y los formatos de fechas y números siguen el idioma de la página. Los identificadores SQL, las muestras y los datos originales son comunes.

La lupa y los atajos `Ctrl + K` o `⌘ + K` buscan capítulos, prácticas y conceptos desde cualquier página. El navegador construye el índice de búsqueda.

En el comparador, la URL refleja el mes, el orden A/B y la fase activa. Al elegir otra pareja puede cambiar la fase destacada. Cuando se accede desde el reto, la investigación y sus enlaces conservan la selección original.

## Plataforma y límites

La web estática se publica en GitHub Pages bajo `/flight-anatomy/`, con un objetivo de infraestructura de **0 €/mes**. La interfaz usa TypeScript, Vite y Plotly. DuckDB-Wasm ejecuta SQL en un *worker* del navegador sobre archivos verificados.

Python y SQL preparan los datos fuera del navegador. DuckDB es el motor de consultas. DuckLake define el formato de tabla y el catálogo registra qué archivos y filas pertenecen a cada versión. En el piloto, una base de datos DuckDB local aloja el catálogo. PostgreSQL y SQLite se presentan como alternativas. Los archivos Parquet contienen los datos de cada entrega.

Cada exportación parte de un snapshot fijo. Los manifiestos de [agosto](web/public/datos/2026-08/manifest.json) y [septiembre](web/public/datos/manifest.json) identifican la ventana mensual, la procedencia, la cobertura y las huellas SHA-256. La web consulta esas entregas sin conectarse al catálogo del piloto. Se mantiene la atribución a BTS, IEM y adsb.lol y la licencia ODbL 1.0 de las trazas y sus derivados.

## Documentación relacionada

- [README](README.md) para ejecutar la web y reproducir los ejemplos.
- [Arquitectura y contrato de exportación](docs/architecture.md) para consultar las reglas de cálculo, la evidencia y las validaciones.
- [Almacenamiento y cargas](docs/datalake.md) para revisar el catálogo, las ventanas mensuales y la retención.
- [Estructura del proyecto](docs/estructura.md) para localizar páginas, consultas, capturas y pruebas.
