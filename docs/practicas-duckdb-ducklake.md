# Prácticas propuestas para DuckDB y DuckLake

[Plan y prioridades](plan-aprendizaje-duckdb-ducklake.md) · [Análisis de fuentes](analisis-fuentes-duckdb-ducklake.md)

Cada pareja comienza con un ejemplo resuelto a la vista y propone una variante fácil y otra media. En la variante, reservar la solución para cuando el lector la pida o compruebe su trabajo. Mantener visibles las filas de partida, la pregunta y la evidencia necesaria para intentarlo. Los tiempos son orientativos. [Criterios de interacción y navegación](plan-aprendizaje-duckdb-ducklake.md#qué-dejar-a-la-vista)

**Estado tras la fase 7.** Ya se puede seguir el ejemplo resuelto de los [105 minutos](../web/caso/index.html#horarios) desde el [reloj de Inicio](../web/index.html#dos-vuelos). Sirve de referencia para distinguir el extracto de dos viajes de la entrega mensual y de las filas ficticias. Están disponibles [F8](../web/arquitectura/index.html#cobertura) y [M8](../web/caso/index.html#informe-m8). También se pueden ejecutar [F1](../web/laboratorio/index.html#f1), [M1](../web/laboratorio/index.html#m1), [F2](../web/laboratorio/index.html#f2) y [M2](../web/laboratorio/index.html#m2). [F3](../web/tecnologia/index.html#f3) y [M3](../web/tecnologia/index.html#m3) están disponibles en la guía técnica. [F4 y M4](../web/laboratorio/index.html#f4) permiten investigar versiones. [F5](../web/tecnologia/index.html#f5) y [M5](../web/tecnologia/index.html#m5) comparan los límites de los grupos de Parquet. [F6](../web/tecnologia/index.html#f6) y [M6](../web/tecnologia/index.html#m6) permiten comprobar un volcado y prever una política de retención. Con [F7](../web/laboratorio/index.html#f7) y [M7](../web/laboratorio/index.html#m7) están disponibles las 16 prácticas.

## Qué datos tiene delante el lector

| Actividad | Texto junto al ejemplo | Enlace de continuidad |
| --- | --- | --- |
| F1, M1, M2, F4 y M4 | «Salidas ficticias. Usamos números de vuelo conocidos para practicar. Cada id representa una salida inventada». En el historial, indicar además la versión de la grabación. | [Volver a las tres filas](#1-sesión) |
| F2, F5 y M5 | «Muestra sintética». Identificar equipajes, ventas o días simulados y la unidad de cada fila. Rotular por separado el perfil real del lago de M5. | [Qué se midió en cada capa](plan-aprendizaje-duckdb-ducklake.md#qué-trabajo-se-ahorra-al-leer) |
| F3, M3, F8 y M8 | «Datos publicados de JFK → LAX». Mostrar mes, snapshot y archivo consultado. El taller previo usa [dos filas extraídas](../web/src/dl752.csv). Al pasar al comparador se consulta la entrega mensual. Marcar las variantes sintéticas al cambiar de muestra. | [Seguir el dato desde BTS](plan-aprendizaje-duckdb-ducklake.md#seguir-los-105-minutos) |
| F6, M6, F7 y M7 | «Entorno de ensayo» en la captura de F6. «Simulación» para la retención y las puertas ficticias. Identificar qué pasaría con el informe guardado. | [Corrección y publicación](plan-aprendizaje-duckdb-ducklake.md#qué-cambia-al-corregir-compactar-y-retirar) |

## Prácticas por nivel

| Tema | Nivel fácil | Nivel medio |
| --- | --- | --- |
| [1. Sesión](#1-sesión) | F1 · ¿Cuántas filas has pedido? | M1 · Vista o copia |
| [2. Entrada](#2-entrada) | F2 · Un código con ceros | M2 · Repetición o contradicción |
| [3. Uniones](#3-uniones) | F3 · Dos vuelos y ocho hitos | M3 · La suma se ha cuadruplicado |
| [4. Catálogo](#4-catálogo) | F4 · Seguir una corrección | M4 · Reconstruir qué cambió |
| [5. Lectura](#5-lectura) | F5 · Adivinar qué grupos se abren | M5 · Comparar dos formas de escribir |
| [6. Mantenimiento](#6-mantenimiento) | F6 · ¿Dónde se guardaron las filas? | M6 · ¿Qué historia podemos perder? |
| [7. Revisión](#7-revisión) | F7 · Una vista previa completa | M7 · Resolver una edición concurrente |
| [8. Evidencia](#8-evidencia) | F8 · Dos denominadores | M8 · Defender un informe |

**Procedencia de cada resultado.** «En vivo» indica SQL que se propone ejecutar en DuckDB-Wasm con los datos señalados. «Grabación» significa estados o resultados de una ejecución nativa identificada. «Modelo» significa un cálculo didáctico con reglas visibles. Una «grabación nueva» queda pendiente de generar. Señalar junto a cada salida qué parte se recalcula y qué parte viene registrada. Ninguna práctica modifica el lago del piloto.

**Datos de partida compartidos.** La [muestra de salidas](../web/src/laboratorio-ducklake.json) es ficticia. En el primer lote el vuelo DL752 aparece dos veces. El número comercial permite agrupar y el identificador distingue las dos salidas. En la entrega real la clave de la operación es `id_vuelo`.

| id | mes | vuelo | minutos antes de despegar |
| ---: | --- | --- | ---: |
| 1 | 2026-09 | DL752 | 10 |
| 2 | 2026-09 | DL810 | 4 |
| 3 | 2026-09 | DL752 | 6 |

## 1. Sesión

### F1 · ¿Cuántas filas has pedido?

**Fácil · 3 min · En vivo y referencia separada de CLI.** Ampliación de «Leer el CSV» en SQL libre. Pedir las tres salidas ordenadas por identificador. Mostrar una sola fila en la pantalla y preguntar qué número devolvería el recuento del resultado completo. Después limitar la propia consulta a una fila y volver a contar el resultado de esa consulta.

| Estado del control | Filas del origen | Filas del resultado | Filas dibujadas |
| --- | ---: | ---: | ---: |
| Mostrar todo | 3 | 3 | 3 |
| Mostrar una fila en pantalla | 3 | 3 | 1 |
| Pedir una fila al motor | 3 | 1 | 1 |

**Diseño.** Tres columnas con las celdas que siguen el mismo identificador desde el origen hasta la pantalla. El texto «Ves 1 de 3» cambia a «Ves 1 de 1». Junto al recuento, explicar qué limita la pantalla y qué limita `LIMIT`. Dejar `.maxrows` para la referencia de la CLI. El selector de la pantalla imita la intención de presentación, sin emular la terminal.

**Pista y control.** Contar el resultado interior. Limitar la salida de una agregación que ya devuelve una sola fila dejaría el valor en 3. Invertir el orden por identificador y comprobar que la fila pedida pasa de 1 a 3. Si alguien intenta ejecutar `.tables`, identificar la CLI y sugerir `SHOW TABLES` para consultar las tablas registradas.

### M1 · Vista o copia

**Medio · 7 min · En vivo sobre datos temporales.** Cargar la muestra en una tabla temporal de origen. Crear, a partir de ella, una vista temporal y una segunda tabla temporal con los minutos del DL752. Predecir qué ocurrirá si el valor del id 1 cambia de 10 a 14 en el origen. Mostrar la predicción antes de ejecutar.

| Momento | Origen filtrado | Vista | Copia de filas |
| --- | ---: | ---: | ---: |
| Inicial | 16 | 16 | 16 |
| Corrección en el origen | 20 | 20 | 16 |
| Regeneración de la copia | 20 | 20 | 20 |

**Diseño.** Dos barras horizontales con el mismo eje en minutos. Mostrar las filas bajo las barras. Seleccionar una barra resalta sus sumandos. El diagrama se ilumina desde el origen hasta la vista al releerla. Para la copia se muestra el momento en que se materializó.

**Pista y control.** Una vista vuelve a ejecutar su consulta. Cambiar solo el id 2 deja las tres cifras del DL752 iguales. Reiniciar la sesión del ejercicio debe eliminar sus objetos temporales y conservar los borradores. En la variante local, explicar qué sobrevive al reabrir una base en disco con una tabla ordinaria. Un borrador guardado en el navegador tampoco equivale a conservar la sesión SQL.

## 2. Entrada

### F2 · Un código con ceros

**Fácil · 5 min · En vivo · Variante del inspector de tipos.** Presentar un CSV sintético de equipajes con códigos de lote `003`, `03` y `3`. En este ejercicio son tres etiquetas distintas por contrato. Comparar el tipo que infiere el motor con la lectura explícita como texto y con una conversión deliberada a entero.

| Lectura | Etiquetas distintas | ¿Se puede volver a la grafía original solo con esa columna? |
| --- | ---: | --- |
| Texto conservado | 3 | Sí |
| Conversión a entero | 1 | No |

**Diseño.** Tabla con texto original, tipo observado, valor convertido y número de coincidencias. Conectar las tres etiquetas al mismo 3 en la columna numérica. El estado de la inferencia se obtiene al ejecutar `DESCRIBE`. La respuesta se valida por la conservación del texto, sin presuponer qué inferirá cada versión.

**Pista y control.** Un dato puede convertirse sin error y perder información. Añadir `A03` y repetir. Interpretar juntos el cambio de inferencia y el fallo de conversión explícita. Diferenciar una celda vacía, un valor no convertible y el número cero.

### M2 · Repetición o contradicción

**Medio · 8 min · En vivo con dos lotes ficticios y simulación de la decisión de carga.** Partir del primer lote. Un segundo envío de septiembre incluye una copia exacta del id 3 y otra fila con id 1, vuelo DL752 y 14 minutos. El origen no establece cuál de los dos valores del id 1 prevalece.

| Paso | Lo que debe detectar el lector |
| --- | --- |
| Leer ambos envíos como candidatos de la misma revisión | 5 filas, 3 identificadores. Mantener el origen de cada fila al inspeccionarla. |
| Comparar el contenido de negocio sin incluir el nombre del archivo | 4 filas diferentes. Las dos copias del id 3 coinciden. El id 1 conserva dos valores incompatibles. |
| Validar antes de confirmar | Una clave en conflicto. La tabla activa sigue teniendo 3 filas y suma 20 min. El borrador queda rechazado. |
| Recibir una revisión completa y autorizada con valores 14, 4 y 6 | Sustituir solo septiembre. 3 filas y 24 min. Repetir el mismo lote conserva la cifra y la versión simulada. |

**Diseño.** Una tabla agrupada por clave muestra ambos orígenes en paralelo, con marcas «idéntico» y «contradictorio». Un gráfico de flujo separa duplicados exactos y claves en conflicto, con unidades explícitas. Paneles «Candidato» y «Confirmado» para que un error no deje visible una cifra provisional como definitiva.

**Pista y control.** Una ventana con `row_number` y `QUALIFY` puede escoger entre reintentos equivalentes si se define un criterio. Elegir el último archivo por nombre no resuelve una contradicción. Cambiar el orden de entrada debe conservar la decisión. Añadir agosto con los ids 4 y 5 y comprobar que sus 20 min siguen intactos. Enlazar la validación y el rollback del simulador existente.

## 3. Uniones

### F3 · Dos vuelos y ocho hitos

**Fácil · 4 min · En vivo · Septiembre real, snapshot 7 del piloto.** Ampliar las consultas de [fases](../web/src/sql/guia-fases.sql) y [meteorología](../web/src/sql/guia-metar.sql). Seleccionar los DL752 del 18 y del 25 de septiembre por fecha local BTS. Predecir el número de filas antes y después de unir los vuelos con sus hitos.

| Entidad que describe cada fila | Filas | Operaciones distintas |
| --- | ---: | ---: |
| Vuelo | 2 | 2 |
| Hito de una operación | 8 | 2 |
| Solo despegue | 2 | 2 |

**Diseño.** Dos líneas de tiempo visibles desde el inicio, una por operación. Rotular puerta, despegue, aterrizaje y llegada con hora y estado. Encima, mostrar «Dos vuelos de BTS, cuatro hitos por vuelo». Al elegir «Despegue», destacar una marca por día y actualizar consulta, tabla y recuentos. Mantener visibles las demás marcas como contexto. Explicar por qué limitar la pantalla a dos filas puede dejar fuera uno de los vuelos.

**Pista y control.** Preguntar qué combinación identifica un hito. Es `id_vuelo` más `tipo_hito`. El número comercial se repite en ambos días. Si falta una hora, el contrato conserva la fila del hito y su estado. No contar esa fila como una hora observada.

### M3 · La suma se ha cuadruplicado

**Medio · 8 min · En vivo · Mismos Parquet que F3.** Se quiere añadir el viento de despegue a una tabla de tiempos. Mostrar el resultado de sumar los minutos antes de despegar tras unir todos los hitos por vuelo. Pedir que se localice la multiplicación y se mantenga el detalle meteorológico solicitado.

| Fecha local | Minutos en el vuelo | Veces que aparece tras unir todos los hitos | Aportación errónea | Aportación correcta |
| --- | ---: | ---: | ---: | ---: |
| 18 sep. | 13 | 4 | 52 | 13 |
| 25 sep. | 105 | 4 | 420 | 105 |
| **Suma** | **118** | | **472** | **118** |

**Interacción.** Dos barras por fecha con eje común desde cero y unidad en minutos. La barra errónea tiene cuatro segmentos rotulados por hito. Al elegir un único despegue por operación, el resultado vuelve a 118. Mostrar aparte la **diferencia B − A de 92 min**. La suma sirve para comprobar la consulta. La diferencia es la medida que interesa en el comparador.

**Pista y control.** Comprobar la unicidad del lado de hitos tras elegir el tipo. Para conservar vuelos sin coincidencia, aplicar la selección de hito al lado derecho antes de una unión izquierda. Comprobar en una variante sintética dos vuelos de 13 min cada uno y un informe ausente. El total debe ser 26, con un valor meteorológico desconocido. `SUM(DISTINCT minutos)` devolvería 13 y ocultaría el error. Si se necesitan los cuatro hitos, resumir primero a una fila por operación o separar los agregados del detalle.

**Comprobación implementada.** El [editor de M3](../web/tecnologia/index.html#editor-m3) admite otra redacción y otro orden de filas. Mantén las cuatro columnas en el orden del ejemplo. La [variante ficticia](../web/src/sql/guia-contraste.sql) contiene únicamente dos partes con viento. X tiene 9 kt al despegar. Y solo tiene 6 kt al aterrizar. La [solución](../web/src/sql/guia-despegues.sql) devuelve para Y los 13 minutos y dos valores `NULL`. Usar el viento de aterrizaje también produciría 26 min, pero fallaría la comprobación.

## 4. Catálogo

### F4 · Seguir una corrección

**Fácil · 5 min · Grabación existente · Catálogo ficticio de salidas.** Abrir la [grabación](../web/src/laboratorio-ducklake.json) en la versión 2 y avanzar a la 3. Seguir el id 1 y distinguir su clave de negocio de la posición física 0 del primer archivo. La versión 3 conserva el 10 en el archivo original, lo excluye de la lectura y aporta el 14 en otro archivo.

| Pregunta | Versión 2 | Versión 3 |
| --- | ---: | ---: |
| ¿Cuántas filas de datos hay en los Parquet listados, antes de excluir posiciones? | 5 | 6 |
| ¿Cuántas devuelve la tabla? | 5 | 5 |
| ¿Cuánto suma el DL752 de septiembre? | 16 | 20 |
| ¿Cuánto suman los dos meses y ambos vuelos? | 40 | 44 |

**Diseño.** Enlazar la fila elegida con su archivo y con la marca de borrado cuando proceda. Una banda de estado debe decir «10 sigue en el archivo y queda fuera de esta lectura». Mostrar qué cantidad resultaría de sumar las seis filas de datos de la versión 3 ignorando los borrados, 54 min. Evitar leer archivos de borrados como si fueran datos.

**Pista y control.** Volver a la versión 2 devuelve 10. En la 4 también se oculta el id 2. La posición 0 de otro archivo no debe verse afectada. La práctica actual ya permite seguir el registro. Añadir la predicción y la prueba de recuentos en esa misma vista.

### M4 · Reconstruir qué cambió

**Medio · 10 min · Grabación y [captura nativa del catálogo y los cambios](../web/src/metadatos.json).** Entregar una versión sin título y pedir que se clasifique el cambio consultando pistas. Los siguientes valores proceden del [generador](../web/scripts/generar-laboratorio.py) y del JSON guardado, en el momento de cada paso.

| Estado | Filas visibles | Minutos | Columnas de usuario | Archivos de datos entonces | Explicación que se espera |
| --- | ---: | ---: | ---: | ---: | --- |
| 2 | 5 | 40 | 4 | 2 | Se han añadido dos filas de agosto. |
| 3 | 5 | 44 | 4 | 3 | Cambió un valor, sin crecer la tabla lógica. |
| 4 | 4 | 40 | 4 | 3 | Se excluyó una fila de 4 min. El intento fallido siguiente deja este estado intacto. |
| 5 | 4 | 37 | 4 | 2 | Se sustituyó septiembre. Agosto mantiene los ids 4 y 5. |
| 6 | 4 | 37 | 5 | 2 | Aparece `puerta`, nula en las cuatro filas. |
| 7 | 4 | 37 | 5 | 1 | La compactación cambió el almacenamiento y preservó la respuesta. |

**Diseño.** Selector «Comparar con» y tres vistas coordinadas. La tabla de diferencias muestra altas, bajas y modificaciones por id. Una matriz de tipos pasa de dos enteros y dos textos a dos enteros y tres textos. La banda de archivos representa lo observado en cada paso. Indicar que releer una versión antigua tras compactar puede usar otros archivos para obtener las mismas filas.

**SQL de la captura.** Contrastar una consulta histórica con el registro del cambio 3 a 3. El [generador](../web/scripts/generar-laboratorio.py) comprueba las dos imágenes de la actualización y su identidad. Cruza esquema, tabla y columnas vigentes antes de contar por tipo. En la versión 7 explorar por qué hay columnas internas de procedencia en el Parquet sin exponerlas como columnas del usuario.

**Pista y control.** Dos estados con total 40 contienen conjuntos diferentes. Una sustitución completa puede materializar bajas y altas aun cuando se reutilice una clave de negocio. Pedir el par de ids añadidos y retirados entre 4 y 5 desde el punto de vista del negocio. Entra el 6 y sale el 3. El id 1 mantiene 14. Separar esa comparación del registro físico del motor.

## 5. Lectura

### F5 · Adivinar qué grupos se abren

**Fácil · 4 min · Modelo con comprobación en vivo ya disponible en la tienda.** Conservar las [12.288 ventas](../web/src/ventas.json) de 10 € y los tres grupos de 4.096 filas. Antes de calcular el total de febrero, marcar qué grupos se pueden excluir con seguridad.

| Orden de escritura | Grupo 1 | Grupo 2 | Grupo 3 | Candidatos | Suma de febrero |
| --- | --- | --- | --- | ---: | ---: |
| Por mes | enero | febrero | marzo | 1 de 3 | 40.960 € |
| Por id | enero a marzo | enero a marzo | enero a marzo | 3 de 3 | 40.960 € |

**Diseño.** Reutilizar los grupos de la tienda. La nueva interacción es marcar «puedo excluir», «debo comprobar» o «faltan estadísticas» y justificar la respuesta antes de ver la franja del filtro. Las tres franjas comparten el eje de mes. Debajo se ofrece la tabla de límites y la verificación en el worker.

**Pista y control.** El intervalo enero a marzo podría no contener febrero. Probar un bloque conceptual formado solo por enero y marzo. El grupo sigue siendo candidato y devuelve cero coincidencias. Diferenciar el total de la consulta de los grupos que el modelo considera candidatos. El Parquet público de vuelos de septiembre tiene un solo grupo en la entrega revisada, así que allí este contraste no sería visible.

### M5 · Comparar dos formas de escribir

**Medio · 10 min · Modelo conceptual, perfil real y [ensayo nativo](../web/src/orden.json).** Usar días locales de un único mes. La consulta busca el día 18. Las dos disposiciones siguientes contienen los mismos ocho valores. Cada barra representa un archivo y cada celda un grupo conceptual. Los tamaños diminutos sirven para razonar a mano.

| Disposición | Archivo | Grupo 1 | Grupo 2 | Rango de archivo | ¿Se puede excluir el archivo? |
| --- | --- | --- | --- | --- | --- |
| Dos lotes ordenados por separado | A | 1, 5 | 18, 25 | 1–25 | No |
| Dos lotes ordenados por separado | B | 2, 6 | 19, 26 | 2–26 | No |
| Rangos separados | C | 1, 2 | 5, 6 | 1–6 | Sí |
| Rangos separados | D | 18, 19 | 25, 26 | 18–26 | No |

**Respuesta.** En A y B sobreviven dos archivos al primer filtro. En C y D sobrevive uno. En ambos escenarios queda un único grupo candidato tras consultar sus límites y hay una coincidencia. Cambiar al día 20 deja dos grupos candidatos en el primer escenario y ninguno en el segundo, con cero coincidencias en ambos. Si falta un límite necesario, conservar el candidato y explicarlo.

**Diseño.** Un selector de día con botones y entrada numérica mueve la misma línea sobre las dos disposiciones. Mostrar los grupos y resaltar los del archivo seleccionado junto a las filas que pasan el filtro. Contadores separados para archivos candidatos, grupos candidatos y coincidencias. En móvil apilar las dos disposiciones manteniendo los mismos límites de eje.

**Protocolo del [ensayo reproducible](../web/scripts/capturar-orden.py).** Escribir en un catálogo de ensayo dos lotes repetibles, de tamaño suficiente para varios grupos, con la misma distribución lógica y el mismo volumen. Comparar sin orden declarado, orden por fecha desde el inicio y orden declarado tras el primer lote. Mantener fijos particiones, límite de inlining, hilos y tamaño objetivo. Registrar la opción de orden al insertar, el inventario antes y después de compactar, los límites físicos reales, el plan para fecha y para otra clave y la igualdad de filas. Si no se forman grupos comparables, mostrar el resultado observado y revisar la muestra. No prometer que el motor producirá A, B, C o D exactamente.

**Resultado del ensayo.** Los dos lotes aportan 491.520 filas cada uno. Al buscar el día 18 coinciden 32.768 filas. Antes de compactar, los límites admiten 8, 2 y 5 grupos respectivamente. Después admiten 8, 1 y 1. Para el id 18 cambian de 1, 3 y 1 a 1, 5 y 5. Son candidatos calculados a partir de estadísticas físicas. El plan guardado es `EXPLAIN` y no cuenta grupos leídos.

**Transferencia.** Abrir el [perfil del snapshot 13](../web/src/perfil-lago.json). Para agosto se observaron 6 de 12 archivos de vuelos en el lago de seis rutas, con cero particiones declaradas. Es una medición independiente de la demostración de orden. Tampoco mide los bytes de red del navegador, que obtiene el Parquet del mes completo.

## 6. Mantenimiento

### F6 · ¿Dónde se guardaron las filas?

**Fácil · 5 min · [Captura nativa](../web/src/mantenimiento.json).** El [generador](../web/scripts/capturar-mantenimiento.py) crea una tabla vacía de enteros por caso y verifica el límite y la compactación habilitada. La predicción queda por comprobar hasta que se consulta la captura. Estos son los resultados observados.

| Inserción elegible | Límite | Lugar observado al confirmar | Filas lógicas tras volcar |
| --- | ---: | --- | ---: |
| 3 filas | 0 | Parquet, como en la práctica del proyecto | 3 |
| 10 filas | 10 | Tablas internas del catálogo | 10 |
| 11 filas | 10 | Parquet | 11 |

**Diseño.** Dos compartimentos rotulados «Catálogo» y «Parquet» y, debajo, una única tabla lógica. Elegir caso y avanzar de «Confirmado» a «Tras volcar». Las diez filas pasaron del catálogo a un Parquet sin cambiar los identificadores. Mostrar siempre la metadata del archivo en el catálogo, incluso cuando contiene cero filas de negocio en línea.

**Pista y control.** Un inventario de cero Parquet puede corresponder a una tabla con datos. Verificar el recuento por SQL y el inventario por separado. El límite se aplica a la inserción elegible. No deducirlo de la suma histórica de todas las filas. Como ampliación, comparar una inserción de 11 filas con dos de 5 y 6 en tablas separadas con límite 10. Ambas opciones suman 11. Para observar una lectura mixta, añadir 3 filas a la tabla que ya tiene las 11 en Parquet y comprobar las 14 antes de volcar.

### M6 · ¿Qué historia podemos perder?

**Media · 10 min · Simulación sin escrituras en el lago.** El reloj se fija en el 19 de diciembre a las 12:00 UTC. El catálogo ficticio conserva S1 del día 1, S2 del 10 y S3 del 18. Un informe necesita S2 para regenerarse desde el lago. El equipo quiere mantener además la versión actual. El lector elige una ventana de 7 o 14 días. Para el ejercicio, el margen de espera de archivos retirados es de 48 horas.

| Objeto ficticio | Tamaño | Referencia o situación a las 12:00 | Diagnóstico inicial |
| --- | ---: | --- | --- |
| A | 8 MiB | Solo S1 | Histórico, aún referenciado |
| B | 12 MiB | S2 y S3 | Compartido y necesario |
| C | 4 MiB | Solo S2 | Necesario para regenerar el informe |
| D | 6 MiB | Solo S3 | Actual |
| E | 3 MiB | Retirado y en cola desde el día 16 a las 12:00 | Supera el margen, revisar lectores |
| F | 2 MiB | En cola desde el día 19 a las 06:00 | Aún en espera |
| G | 1 MiB | Fuera del inventario y de la cola, apareció hace una hora | Investigar si hay una escritura en curso |

**Resolución.** Siete días dejarían fuera S1 y S2. La previsualización debe bloquear el plan por la dependencia del informe. Catorce días dejan fuera solo S1. Antes de simular la expiración, E es el único candidato de la cola por antigüedad, 3 MiB. Si se simula la retirada de S1, A empieza su propia espera en ese instante. No se suman sus 8 MiB al espacio inmediato. B se cuenta una vez y G se investiga por separado. El total físico inicial es 36 MiB. Una previsualización mantiene los 36 MiB.

**Diseño.** Línea temporal de snapshots con una línea de corte, matriz de objetos por versión y barra apilada de tamaños sin duplicar archivos compartidos. Al elegir C, resaltar el informe que exige conservarlo. Separar «se perdería la versión» de «archivos en revisión». Las acciones se llaman «Prever» y «Restablecer». El modelo nunca indica que haya borrado datos.

**Pista y control.** Una copia exportada todavía puede abrirse aunque se pierda la versión que permitiría regenerarla. En el proyecto enlazar el par catálogo y snapshot de cada manifiesto, 7 para septiembre y 13 para agosto. Otras entregas pueden requerir más versiones. No aplicar al piloto la ventana ficticia ni presentar esa dependencia como una protección automática del motor.

## 7. Revisión

### F7 · Una vista previa completa

**Implementada en el [Laboratorio](../web/laboratorio/index.html#f7).** Predice cuántas asignaciones conservará el informe. Completa, resalta los huecos y descarta el borrador. M7 arranca con su propia copia completa.

**Fácil · 4 min · Modelo ficticio.** Tomar una copia independiente de los dos registros de septiembre (ids 1 y 6) que tienen la columna `puerta` en la versión 6 de salidas. Las asignaciones siguientes son inventadas. La tabla de referencia sugiere A12 para el id 1 y B04 para el id 6. Prever las asignaciones sin cambiar el informe guardado.

| Vista | Asignadas | Sin puerta | Detalle |
| --- | ---: | ---: | --- |
| Base de la propuesta | 0 | 2 | Ambas pendientes |
| Borrador | 2 | 0 | A12 y B04 |
| Informe ya exportado | 0 | 2 | Sigue usando la base |

**Diseño.** Tres barras de dos unidades con etiquetas y una tabla debajo. Elegir «Sin puerta» resalta los ids pendientes. Un pie indica el origen de cada barra. Mostrar que el informe anterior permanece fijo aunque la previsualización cambie.

**Pista y control.** Preguntar si completar dos celdas demuestra que ambas puertas son correctas. El gráfico prueba cobertura. Hace falta contrastar los valores. Al descartar la propuesta, la base y el informe conservan los dos pendientes.

### M7 · Resolver una edición concurrente

**Implementada en el [Laboratorio](../web/laboratorio/index.html#m7).** Elige la propuesta del id 1 y el aviso del 6. Justifica y revisa. Antes de publicar, simula otro aviso (D02) y comprueba que debes decidir de nuevo. Tras publicar, alterna la consulta y el informe. Generar otra exportación conserva también la anterior. Al recargar se recuperan las elecciones y el motivo si hay almacenamiento local. La aprobación y las exportaciones se simulan en memoria.

**Medio · 9 min · Simulación conceptual inspirada en QoD.** Mientras se preparaba el borrador, operaciones recibió un aviso verificado y cambió la segunda puerta a C09. Pedir una decisión por celda, mostrar su procedencia y exigir una justificación antes de simular la revisión. Para este escenario se ha acordado conservar la información de operaciones cuando haya conflicto.

| id | Base común | Propuesta | Actual | Conflicto | Resultado revisado |
| ---: | --- | --- | --- | --- | --- |
| 1 | Sin asignar | A12 | Sin asignar | No | A12 |
| 6 | Sin asignar | B04 | C09 | Sí | C09 |

**Diseño.** Línea temporal con dos recorridos, tabla de tres estados y columna de resultado. La cobertura de la propuesta y del resultado es 2 de 2. Seleccionar el id 6 debe mostrar el dato que la barra oculta. Alternar «Consulta actual» e «Informe anterior». Tras simular la aprobación la consulta ve A12 y C09. El informe anterior conserva sus dos huecos hasta simular una nueva exportación.

**Pista y control.** Si ambos lados eligen C09, no hay discrepancia. Si operaciones cambia el mismo dato después de presentar la propuesta, invalidar la revisión anterior y volver a comparar. Si falta una política y existe discrepancia, dejar la decisión pendiente. Registrar proponente, revisor, base, motivo y resultado solo en el modelo. Comprobar que descartar, repetir o cambiar el orden de las filas no mezcla estados.

**Frontera técnica.** La web representa decisiones. Solo un servidor podría aplicar permisos sobre escrituras reales. El [artículo y la demo](analisis-fuentes-duckdb-ducklake.md#7-starlake) utilizan QoD. En el proyecto, el reemplazo transaccional de una ventana y la publicación de una entrega son operaciones separadas. Una rama de Git tampoco es un snapshot de datos.

## 8. Evidencia

### F8 · Dos denominadores

**Implementada.** Cambia de pregunta y filtra el desglose. En septiembre hay 20 hitos no aplicables y 2 sin parte válido. En agosto son 160 y 8. La variante simula el efecto de perder una hora sobre los recuentos en memoria. Los archivos permanecen intactos.

**Fácil · 5 min · En vivo sobre Parquet y contraste con el manifiesto elegido.** Comparar la cobertura de cada mes de JFK → LAX por separado. Elegir primero la pregunta «¿Qué operaciones tienen tres fases válidas?» y después «¿Qué hitos tienen informe meteorológico?». La selección cambia la unidad del eje, la cabecera y la consulta.

| Mes local BTS | Operaciones | Canceladas | Desviadas | Comparables | Hitos con METAR | Sin METAR |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Agosto](../web/public/datos/2026-08/manifest.json) | 916 | 40 | 0 | 876 de 916 | 3.496 de 3.664 | 168 |
| [Septiembre](../web/public/datos/manifest.json) | 874 | 4 | 1 | 869 de 874 | 3.474 de 3.496 | 22 |

**Diseño.** Dos barras horizontales de 100 % con el numerador y denominador escritos, una para cada mes cuando se hayan cargado ambos. Permitir ver recuentos en escala común. Una tabla de detalle conserva los totales al filtrar las causas de ausencia. En móvil presentar primero el mes elegido y cargar el segundo bajo demanda. Mantener el comparador de parejas dentro de un solo mes.

**Pista y control.** El número 3.496 significa cosas distintas en las dos filas. En agosto cuenta informes asociados a hitos, en septiembre cuenta todos los hitos. Las fases usan como elegibles los vuelos operados sin desvío, una base distinta de todas las operaciones. En una variante sintética quitar un extremo de una fase a un vuelo completado. Debe bajar el número de comparables y mantenerse el de completados. Un mes sin archivo ADS-B opcional conserva sus resultados BTS.

### M8 · Defender un informe

**Implementada.** Elige en el comparador el tramo con mayor cambio absoluto. La práctica admite empates, comprueba los minutos con signo y la interpretación del METAR. El texto se conserva en la pestaña y queda a revisión del lector. Restaurar M8 borra el borrador sin cambiar la pareja ni el progreso del reto.

**Medio · 12 min · En vivo con la entrega de septiembre y comprobación del manifiesto.** Variante de preparación antes del reto final. Pedir una conclusión de dos frases y las dos filas de evidencia que permiten comprobarla. El informe debe identificar origen, destino, fechas locales, versión y unidades. Para usarlo después con otra pareja, recalcular la respuesta a partir de sus hitos.

| Medida | DL752 del 18 | DL752 del 25 | B − A |
| --- | ---: | ---: | ---: |
| Tierra antes de despegar | 13 min | 105 min | +92 min |
| Aire | 299 min | 306 min | +7 min |
| Tierra al llegar | 10 min | 8 min | −2 min |
| Puerta a puerta | 322 min | 419 min | +97 min |
| Retraso de llegada respecto al horario de cada día | −5 min | +49 min | +54 min |

**Interacción.** Presentar la salida ya seleccionada con sus dos extremos por vuelo y el METAR de JFK sobre la misma escala UTC. El 19, mostrar 00:51 para el parte y 01:16–01:29 para la fase. El 26, mostrar 01:51 para el parte y 00:33–02:18 para la fase. Señalar la distancia entre observación y despegue, 38 y 27 min respectivamente. Cambiar de fase actualiza la evidencia. Dibujar las cantidades acumuladas de ADS-B en barras independientes para conservar la distinción entre instante y duración. [Bocetos de escritorio y móvil](plan-aprendizaje-duckdb-ducklake.md#diseño-de-las-prácticas-dinámicas)

**Respuesta razonada.** El viaje del día 25 duró 97 min más y 92 min de esa diferencia se produjeron entre la salida de puerta y el despegue. El METAR cercano al despegue registró 26 kt con rachas de 38 kt frente a 7 kt el día 18, pero estos datos por sí solos no determinan la causa.

**Pista y control.** Sumar en microsegundos antes de redondear. Dentro de los 105 min del día 25, la traza permite estimar aproximadamente 40 min detenido o casi detenido, 10 en movimiento y 55 sin clasificar. Mantener visible esta última categoría. El tiempo sin clasificación tampoco prueba una parada. Intercambiar A y B debe invertir los signos. Una pareja sin trazas conserva los hitos y el METAR disponible. Si cambia la entrega, conservar el texto del lector y pedir una nueva comprobación del resultado.

**Fuentes locales.** [Reglas, horas y límites de interpretación](architecture.md#3-reglas-operativas-y-de-enriquecimiento), [hitos](../web/src/sql/hitos.sql), [subfases](../web/src/sql/adsb.sql) y [contrato web](architecture.md#5-contrato-público-y-ejecución-web). Mantener las atribuciones a BTS, IEM y adsb.lol y la licencia ODbL 1.0 de las trazas y sus derivados.
