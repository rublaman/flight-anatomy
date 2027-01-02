# Aprender DuckDB y DuckLake desde la portada

**Informe de mejora de [Anatomía de un vuelo](https://rublaman.github.io/flight-anatomy/) · 2 de enero de 2027**

Revisión de la Home completa en español e inglés, sus seis destinos y el primer ejercicio. Referencia local `3365b10`.

## La decisión que más cambiaría la primera visita

**Abriría con «Aprende DuckDB y DuckLake» y llevaría el botón principal al editor que ya funciona en Inicio.** Mantendría el nombre del proyecto, el avión y los 97 minutos. La pregunta sobre los vuelos daría al lector un motivo para ejecutar su primera consulta y una segunda pregunta le enseñaría por qué importa la versión de los datos.

La Home actual permite resolver el misterio sin escribir SQL. Primero invita a mover un reloj, después muestra el cálculo y a continuación destaca «Explorar las fuentes». Al llegar a DuckDB, la tarea cambia de averiguar dónde se fueron 97 minutos a contar salidas de todo un mes. DuckLake aparece explicado dentro de un desplegable cerrado. Ese orden permite entender la historia sin llegar a descubrir qué se aprende.

El [README](../README.md) y la [guía técnica](https://rublaman.github.io/flight-anatomy/tecnologia/) ya formulan la promesa educativa. Incluso la descripción de [Inicio](../web/index.html) empieza con «Aprende DuckDB y DuckLake». El título visible, la imagen y la acción más destacada apuntan a investigar un vuelo. **El primer cambio es editorial y se puede hacer con las prácticas existentes.**

## Qué debería leer una persona al entrar

Propuesta de texto para sustituir la cabecera actual. Mantendría «Anatomía de un vuelo» como marca de la navegación. La pista sobre SQL desde cero quedaría a la vista incluso con el menú móvil cerrado.

> **Aprende DuckDB y DuckLake**
>
> Ejecuta SQL sobre archivos Parquet con DuckDB en tu navegador. Descubre cómo DuckLake permite repetir un informe después de corregir los datos.
>
> El mismo vuelo de Nueva York a Los Ángeles tardó 97 minutos más una semana después. ¿En qué tramo apareció la diferencia?
>
> **[Probar DuckDB en el navegador](https://rublaman.github.io/flight-anatomy/#primera-consulta)** · [Aprender SQL desde cero](https://rublaman.github.io/flight-anatomy/aprende/)
>
> Puedes empezar sin instalar nada y sin cuenta de AWS.

Justo antes del editor, daría a quien ya sabe SQL un acceso directo a la segunda tecnología. «¿Ya conoces SQL? [Compara dos versiones de la misma tabla con DuckLake](https://rublaman.github.io/flight-anatomy/caso/#versiones) · Ejemplo grabado».

<details>
<summary>Texto equivalente en inglés para la primera visita</summary>

> **Learn DuckDB and DuckLake**
>
> Run SQL on Parquet files with DuckDB in your browser. Learn how DuckLake lets you reproduce a report after the data changes.
>
> Two flights took the same route from New York to Los Angeles. One took 97 minutes longer. Which part of the trip explains the difference?
>
> **Try DuckDB in your browser** · Learn SQL from scratch
>
> No installation or AWS account needed to get started.

“Already know SQL? Compare two versions of a table with DuckLake · Recorded example”

</details>

## Dónde aparece la primera práctica

Distancias medidas en la web publicada. Cada cifra es la posición vertical desde el inicio del documento en píxeles CSS, antes de ejecutar SQL y con los desplegables cerrados. Las alturas de pantalla indican distancia de lectura, no tiempo ni abandono.

| Vista | Comienza la práctica | Campo SQL editable | Pregunta sobre DuckLake | Itinerario de seis páginas |
|---|---:|---:|---:|---:|
| Inglés · 1280 × 720 | 3503 | 3711 | 4016 | 4104 |
| Español · 1280 × 720 | 3479 | 3687 | 3965 | 4053 |
| Inglés · 390 × 844 | 5724 | 6336 | 6596 | 6688 |
| Español · 390 × 844 | 5524 | 6136 | 6396 | 6488 |

En español, **el editor empieza a 5,1 alturas de pantalla en escritorio y a 7,3 en móvil**. En escritorio se puede entrar antes por «DuckDB y DuckLake» en el menú, «SQL desde cero» o «Calcular los tramos con SQL». En móvil, el menú plegado elimina la única mención inicial a las dos tecnologías. En ambos idiomas, ninguno de los siete títulos de sección del contenido principal nombra DuckDB, DuckLake o SQL. Esto puede dificultar la orientación para quien salta entre encabezados.

<details>
<summary>1 · Primera pantalla en inglés y en español, en escritorio y móvil</summary>

![Primera visita en inglés. La acción principal lleva al minuto 80.](informe-home/01-home-en.jpg)

![Inicio en español y tema claro. El titular y el botón principal tratan del vuelo.](informe-home/01-home-es.jpg)

![Móvil en inglés. El acceso a las tecnologías está dentro del menú.](informe-home/01-home-en-movil.jpg)
![Móvil en español. SQL desde cero es la única pista didáctica antes del reloj.](informe-home/01-home-es-movil.jpg)

</details>

## Revisión de toda la Home

| Paso actual | Diagnóstico | Cambio concreto |
|---|---|---|
| 1 · Cabecera y menú | **Prioridad máxima.** «¿Dónde se fueron 97 minutos?» y «Ver el minuto 80» prometen una exploración de aviación. El título de pestaña «DuckDB y DuckLake en aviación» también sugiere especialización sectorial. | Usar la propuesta anterior. Cambiar el título de pestaña a «Aprende DuckDB y DuckLake con SQL · Anatomía de un vuelo». Llevar «Ver el minuto 80» al propio reloj. |
| 2 · [Dos viernes, un mismo reloj](https://rublaman.github.io/flight-anatomy/#dos-vuelos) | **Conservar.** Las barras, hitos y cifras permiten entender los dos viajes. Falta explicar cómo comprobar la visualización con el motor. | Titular «Comprueba con SQL los tiempos del gráfico». Identificar el extracto de dos filas y pedir una predicción sobre el tramo con mayor diferencia. Enlazar el taller junto a la resta. |
| 3 · [Los 97 minutos y los 105 de JFK](https://rublaman.github.io/flight-anatomy/#datos) | **Reordenar.** Se da la solución completa antes del editor. «Explorar las fuentes» destaca más que calcular con SQL. Es muy valiosa la distinción entre observación, estimación y causa. | Colocar la tabla tras la práctica como comprobación. Destacar «Calcular los tres tramos con SQL». Hacer visible que 97 compara duraciones y 49 mide retraso frente al horario. Conservar los 55 minutos sin clasificar. |
| 4 · [Archivos originales](https://rublaman.github.io/flight-anatomy/#originales) | **Reenfocar.** Las muestras son útiles. Buscar una hora entre tres opciones explica poco sobre cómo combinar fuentes. | Titular «¿Qué representa una fila en cada fuente?». Una operación BTS, una observación meteorológica de IEM y una posición ADS-B tienen distinta granularidad. Preguntar qué se duplicaría al unirlas sin preparar los datos. Enlazar [la práctica de JOIN](https://rublaman.github.io/flight-anatomy/tecnologia/#f3) como ejercicio relacionado. |
| 5 · [Del archivo al gráfico](https://rublaman.github.io/flight-anatomy/#recorrido) | **Completar.** Se entiende el paso de 2033 a 20:33, 00:33 UTC del día siguiente y 105 minutos. Falta la relación con la tabla versionada y su publicación. | Llamarlo «Normaliza las horas y sigue el dato». Mantener el ejemplo y añadir un enlace al [mapa de la carga](https://rublaman.github.io/flight-anatomy/arquitectura/?mes=2026-09&tramo=0#mapa) con el texto «Ver cómo llega este dato al Parquet publicado». |
| 6 · [De dos vuelos a todo septiembre](https://rublaman.github.io/flight-anatomy/#primera-consulta) | **Adelantar.** Es la mejor demostración de valor. Hay cuatro consultas editables, ayuda, restauración y respuesta explicada. La utilidad de DuckLake queda oculta. | Subir el editor bajo la cabecera. Titular «Consulta un Parquet con DuckDB». Mostrar siempre la frase de procedencia y la pregunta sobre versiones. Dejar los detalles técnicos desplegables. |
| 7 · [De tu primera consulta a tu propio informe](https://rublaman.github.io/flight-anatomy/#stack) | **Simplificar.** Se mezclan nivel, meses, población comparable y seis destinos. «Arquitectura» oculta la simulación de AWS y «Reto final» apenas anticipa las competencias. | Mantener el orden del menú y reescribir los objetivos como tareas observables. Trasladar las cifras de cobertura a la respuesta SQL. Mostrar aquí el resultado del reto. |
| 8 · Tres decisiones y pie | **Conservar y conectar.** Hay transacciones, husos horarios, ejecución web, código y atribuciones. El cierre vuelve al reloj o a empezar desde cero aunque el visitante acaba de ejecutar SQL. | Vincular la corrección mensual a DuckLake y al control de duplicados. Añadir «Ya sé SQL → Ver el plan de consulta» junto al itinerario. Mantener el paso a «Desde cero», las fuentes, licencias y documentación oficial. |

<details>
<summary>2–5 · Reloj, fases, fuentes y transformación del dato</summary>

![Paso 2. El reloj alinea los dos viajes y calcula 105 menos 13.](informe-home/02-reloj.jpg)

![Paso 3. La tabla resuelve la diferencia y el panel lateral muestra los límites de ADS-B y METAR.](informe-home/03-fases.jpg)

![Paso 4. La muestra BTS pide localizar DepTime en un CSV.](informe-home/04-fuentes.jpg)

![Paso 5. El recorrido convierte las horas y ofrece el primer enlace al editor de Inicio.](informe-home/05-recorrido.jpg)

</details>

<details>
<summary>6–8 · Editor, explicación de DuckLake, recorrido, decisiones y pie</summary>

![Paso 6. El editor funciona sobre vuelos.parquet. La explicación de DuckLake está cerrada.](informe-home/06-sql.jpg)

![Paso 6. Al desplegar la explicación se identifica el snapshot 7 y qué consulta el navegador.](informe-home/09-ducklake.jpg)

![Paso 7. Las seis páginas se presentan después del editor.](informe-home/07-ruta.jpg)

![Paso 8. Decisiones de ingeniería y enlaces del pie.](informe-home/08-decisiones.jpg)

</details>

## El recorrido que propondría

**Cabecera → SQL en vivo → versiones de DuckLake → caso visual → fuentes y transformación → recorrido y reto.** Un único editor reúne las cuatro consultas en la portada. Para profundizar se enlazan los ejercicios que ya existen. El menú general puede conservar su orden.

Para ganar espacio, explicaría la cobertura de septiembre una sola vez, al interpretar el recuento. Integraría la explicación de UTC en el recorrido del dato y dejaría el análisis detallado de viento y movimiento en [las evidencias del caso](https://rublaman.github.io/flight-anatomy/caso/#comparar). En Inicio conservaría la conclusión y la incertidumbre junto a las tres fases.

### 1. Empezar por una pregunta que se pueda ejecutar

**«Si hubo 874 salidas previstas, ¿sabemos cuánto tardaron en despegar las 874?»** Explicar que cada fila representa una operación prevista de JFK a LAX en septiembre de 2026. Preguntar si esperan que las dos columnas coincidan, sin bloquear el botón. Proponer este primer ejemplo en el editor existente.

```sql
SELECT COUNT(*) AS previstas,
       COUNT(tierra_salida_us) AS con_tiempo_en_jfk
FROM 'vuelos.parquet';
```

**Probado en la Home publicada.** El resultado es 874 y 869. El primer recuento incluye todas las filas. El segundo cuenta los valores presentes. Al agrupar por estado aparecen cuatro cancelaciones y un desvío sin duración en JFK en esta entrega. Esas cinco filas siguen en el archivo. Un dato ausente y una espera de cero minutos significan cosas distintas. [Cómo cuenta DuckDB 1.4](https://duckdb.org/docs/1.4/sql/functions/aggregates)

![Consulta propuesta ejecutada manualmente en la Home. Devuelve 874 y 869 en la misma fila.](informe-home/10-sql-propuesto.jpg)

La captura muestra una edición manual. **Hoy la primera consulta solo cuenta filas** y la tercera ya compara ambos recuentos agrupados por estado. Se puede publicar una primera mejora sin cambiar SQL, adelantando el editor y enlazando directamente a «Comparar los recuentos» después del primer resultado. Si se adopta el ejemplo doble, ajustar a la vez la pregunta del selector, la ayuda, el mensaje de resultado y el siguiente paso. Conservar «Ver cinco filas» para quien necesita ver los registros.

**Matiz de ingeniería.** Estos 869 tiempos en JFK coinciden aquí con los 869 vuelos comparables. La [regla de comparación](architecture.md) exige que los tres tramos estén en estado `ok`. Contar una columna aislada no demuestra esa condición. Preguntaría al lector si una salida con hora de despegue, pero sin hora de aterrizaje, serviría para comparar los tres tramos.

### 2. Conectar la consulta con los dos vuelos

«De esas 874 filas, ¿cuáles corresponden a los dos viernes?». La cuarta consulta de Inicio filtra por compañía, número y fechas. Devuelve 13 y 105 minutos. El enlace [Medir el plan](https://rublaman.github.io/flight-anatomy/tecnologia/?consulta=fases#motor) permite investigar por qué quitar las fechas deja 30 operaciones DL752 en septiembre y reponerlas deja dos. Así se aprende a elegir una clave de búsqueda y comprobar el efecto de un filtro.

El [taller SQL](https://rublaman.github.io/flight-anatomy/caso/#duckdb) convierte cuatro hitos en tres duraciones. Aquí recuperaría el reloj para contrastar el resultado. El reloj usa [un extracto CSV de dos filas](../web/src/datos/piloto/dl752.csv) y el editor consulta el Parquet del mes. Ambos derivan de BTS. Esta doble lectura comprueba el cálculo con dos representaciones de la misma fuente.

| Tramo | 18 de septiembre | 25 de septiembre | B − A |
|---|---:|---:|---:|
| Puerta a despegue | 13 min | 105 min | +92 min |
| En el aire | 299 min | 306 min | +7 min |
| Aterrizaje a puerta | 10 min | 8 min | −2 min |
| **Puerta a puerta** | **322 min** | **419 min** | **+97 min** |

El tiempo adicional en tierra suma 90 minutos. El día 25 llegó **49 minutos tarde** respecto a su horario. Los hitos permiten localizar la diferencia. Las posiciones de adsb.lol solo permiten estimar el movimiento durante parte de la espera y el METAR de IEM describe una observación meteorológica. Por sí solos, esos datos no establecen la causa.

### 3. Dar a DuckLake una pregunta propia

Colocaría esta invitación **junto al resultado de 105 minutos**, antes de las explicaciones largas. Es la pieza que más falta hace para dar sentido a la segunda tecnología.

> **¿Cómo recuperarías el informe de ayer?**
>
> El informe publicado dice 105 minutos. En una copia de prueba adelantamos el despegue y ahora salen 85. ¿Cómo volverías a ver los 105 sin deshacer la corrección?
>
> **[Comparar las dos versiones con DuckLake](https://rublaman.github.io/flight-anatomy/caso/#versiones)** · Grabación de un catálogo de prueba

Al alternar los snapshots 1 y 2 de esa grabación, el tiempo en tierra pasa de 105 a 85 y el tiempo en el aire de 306 a 326. Volver al primero recupera la lectura anterior. **El total sigue en 419 minutos.** Un informe que solo conserve el total ocultaría el cambio. Este ejemplo enseña por qué conviene guardar la consulta, identificar el catálogo y su versión, y conservar los datos necesarios para reproducirla.

Para profundizar, enlazar [Una corrección, tres totales](https://rublaman.github.io/flight-anatomy/laboratorio/#f4). En esa captura con salidas ficticias, la misma selección suma 16 minutos en V2 y 20 en V3. Leer todos los Parquet físicos de la prueba suma 30 porque incluye los 10 minutos sustituidos. El lector decide qué publicaría. Es un ejercicio distinto del DL752 real y de la copia de 105 y 85 minutos.

<details>
<summary>Guía, caso y laboratorio · Tres recursos que ya explican DuckLake</summary>

![La guía identifica DuckLake como formato y explica el papel de la extensión.](informe-home/11-guia-ducklake.jpg)

![Caso DL752. La interfaz distingue publicación, simulación y grabación independiente.](informe-home/14-caso.jpg)

![Laboratorio. La captura nativa compara varias versiones y los Parquet físicos con salidas ficticias.](informe-home/12-versiones.jpg)

</details>

## Qué información falta y dónde ponerla

**Una explicación corta de cómo encajan las piezas.** Hoy se reparte entre el editor, el desplegable y la guía. Pondría estas tres líneas cerca de «Ejecutar SQL». El resto puede quedarse en la guía.

| Texto visible propuesto | Qué debe quedar claro |
|---|---|
| **DuckDB ejecuta tu SQL aquí.** | El motor corre en el navegador mediante DuckDB-Wasm. SQL es el lenguaje. |
| **Parquet guarda los datos por columnas.** | Abres una exportación de septiembre. La web descarga y verifica el archivo completo. Seleccionar menos columnas no implica una descarga menor en esta implementación. |
| **DuckLake conserva versiones de la tabla.** | El catálogo SQL registra qué datos pertenecen a cada versión. Para esta publicación se exportó el snapshot 7 del catálogo local. El editor de Inicio lee esa exportación. |

En la ampliación técnica, distinguir el [formato de tablas DuckLake](https://ducklake.select/docs/stable/specification/introduction), la [extensión que usa DuckDB](https://ducklake.select/docs/stable/duckdb/introduction), el catálogo local de metadatos y los [archivos Parquet](https://duckdb.org/docs/1.4/data/parquet/overview). La [consulta histórica](https://ducklake.select/docs/stable/duckdb/usage/time_travel) requiere una versión conservada con sus datos. Para practicar realmente con el catálogo, ofrecer [Crear mi primer lago en local](https://rublaman.github.io/flight-anatomy/tecnologia/#local).

**Una indicación de modalidad en cada enlace.** «SQL en vivo» para lo que ejecuta la pestaña, «Grabación» para resultados obtenidos antes en un entorno nativo, «Simulación» para decisiones modeladas y «En tu equipo» para las prácticas que requieren instalación. Separar también el origen de la muestra, real o ficticia. Un ejercicio ficticio puede ejecutar SQL real.

**Un itinerario por objetivos y un resultado final.** Reutilizaría la lista de seis destinos de Inicio con estos textos. Quien empieza puede seguir el orden. Quien ya sabe SQL puede saltar directamente al motor o al catálogo.

| Destino | Texto propuesto para Inicio | Evidencia para el lector |
|---|---|---|
| [Desde cero](https://rublaman.github.io/flight-anatomy/aprende/) | Aprende a filtrar y sumar con tres filas ficticias. | Comprueba la suma a mano y con SQL. |
| [DuckDB y DuckLake](https://rublaman.github.io/flight-anatomy/tecnologia/) | Lee un plan de consulta y recupera una versión anterior. | Identifica qué filas devuelve un filtro y qué datos ve cada versión. |
| [Caso DL752](https://rublaman.github.io/flight-anatomy/caso/#duckdb) | Calcula tres duraciones con SQL y justifica la diferencia. | Explica qué miden 97 y 49 minutos. |
| [Arquitectura](https://rublaman.github.io/flight-anatomy/arquitectura/#mapa) | Sigue una fila hasta su publicación. Explora qué cambiaría en AWS. | Localiza una transformación y compara la web con el simulador de Athena. |
| [Laboratorio](https://rublaman.github.io/flight-anatomy/laboratorio/#sql-libre) | Escribe SQL, detecta duplicados y decide si publicar un lote. | Justifica cuándo cancelar una carga y qué versión conservar. |
| [Reto final](https://rublaman.github.io/flight-anatomy/otro-vuelo/) | Descarga un informe que otra persona pueda reproducir. | Aplica un filtro, compara otra pareja real, recupera un total histórico ficticio y defiende tus decisiones. |

**Una prueba de que sirve fuera de la aviación.** Una línea tras el ejemplo de versiones sería suficiente. «Si corriges un pedido después del cierre, ¿qué importe debe ver quien repita el informe del mes pasado?». La guía ya trabaja con ventas y el laboratorio con [cambios incrementales](https://rublaman.github.io/flight-anatomy/laboratorio/#incremental). Es una forma concreta de mostrar que el método se transfiere a otros datos.

## El papel de AWS

Incluiría **una ampliación breve en Arquitectura**, visible desde el itinerario de Inicio. El primer contacto sigue siendo DuckDB y DuckLake. En la Home revisada no se menciona AWS, aunque la web ya permite practicar una decisión útil.

> **¿Dónde se ejecutaría esta consulta en AWS?**
>
> Compara tu navegador con Amazon Athena. Elige entre una ruta de Amazon S3 y una tabla registrada en AWS Glue Data Catalog. Estima el coste de cómputo con datos ficticios.
>
> **[Simular en Athena](https://rublaman.github.io/flight-anatomy/arquitectura/#athena)** · Sin conexión a AWS ni credenciales

La lección clave consiste en decidir **qué publicar**. En el escenario de la [preview de Athena con DuckDB](https://docs.aws.amazon.com/athena/latest/ug/use-duckdb.html), el motor gestionado [no permite adjuntar un catálogo DuckLake](https://docs.aws.amazon.com/athena/latest/ug/duckdb-functions.html). Al elegir ese origen, el simulador explica el límite. Se resuelve la versión en local y se exportan solo las filas visibles a Parquet para una eventual lectura en S3. [Glue Data Catalog](https://docs.aws.amazon.com/athena/latest/ug/data-sources-glue.html) puede describir la tabla exportada. El historial de DuckLake queda en origen.

La [calculadora](https://rublaman.github.io/flight-anatomy/arquitectura/#coste-athena) modela el [consumo de cómputo en DPU](https://docs.aws.amazon.com/athena/latest/ug/duckdb-usage-and-costs.html) con parámetros ilustrativos. No hay un coste observado de este vuelo en AWS. Dejaría en las páginas interiores el ensayo externo opcional, los ejemplos con Lambda, el benchmark de S3, dbt, Quack y Frozen DuckLake. Enumerarlos todos al entrar volvería a dificultar la elección del primer ejercicio.

<details>
<summary>Motor en vivo y simulador de AWS · Dos modalidades que conviene anunciar antes de entrar</summary>

![La guía ejecuta version() con el recuento y muestra DuckDB v1.4.3 y 874 operaciones.](informe-home/15-version-motor.jpg)

![Arquitectura indica que la práctica de Athena es una simulación sin conexión ni credenciales.](informe-home/13-athena.jpg)

![Al elegir el catálogo DuckLake en Athena, el simulador explica que hay que resolver la versión antes de exportar.](informe-home/16-simulacion.jpg)

</details>

## Orden de ejecución y criterios de aceptación

| Prioridad | Intervención | Esfuerzo relativo | Cómo comprobarla |
|---|---|---|---|
| **P0 · Primera entrega** | Sustituir título, entradilla y acciones en EN y ES. Hacer visible el cometido de cada tecnología. Adelantar el editor existente, sin duplicarlo. | Bajo a medio | En móvil y escritorio se leen ambos nombres y se puede llegar a la práctica en una acción. El enlace de principiantes sigue disponible. |
| **P0 · Misma entrega** | Vincular los 105 minutos a la prueba 105 → 85 → 105 y rotular cada modalidad. | Bajo | Alguien que solo lee Inicio puede señalar qué ejecuta el navegador, qué está grabado y dónde practicar con el catálogo real. |
| **P1 · Segunda entrega** | Mejorar la secuencia de preguntas, introducir la predicción de recuentos y reescribir los seis objetivos. Incorporar el simulador y el informe descargable. | Medio | Se justifica la diferencia entre filas y duraciones. Se localizan el reto, el plan y Athena sin explorar todo el menú. |
| **P2 · Tras observar a lectores** | Acortar repeticiones de fuentes y horarios, ajustar ayudas o profundizar en el ejemplo de ventas según las dudas observadas. | Variable | Las dudas se reducen sin perder la trazabilidad, las tres fases, los hitos ni las advertencias de cobertura. |

**Dónde tocar en una futura implementación.** La [plantilla de Inicio](../web/index.html) contiene la jerarquía y los textos bilingües. Los objetivos del itinerario vienen de [guia.ts](../web/src/navegacion/guia.ts). [inicio-datos.ts](../web/src/paginas/inicio/inicio-datos.ts) coordina las consultas, las ayudas y las respuestas. [inicio.ts](../web/src/paginas/inicio/inicio.ts) vincula el icono del reloj a `#ir-reloj`. Al cambiar el botón principal conviene mover ese enlace con su icono al bloque del reloj y conservar los destinos existentes. Mantener el arranque del motor bajo demanda.

**Accesibilidad y navegación.** Mantener los encabezados en el mismo orden que la lectura visual y los enlaces directos a `#dos-vuelos`, `#datos`, `#originales`, `#recorrido`, `#primera-consulta` y `#stack`. Si se pasa del editor al reloj, ofrecer un enlace de regreso sin borrar el borrador. Revisar el foco al saltar con la cabecera fija, las etiquetas del editor y el anuncio del resultado. Identificar con texto la modalidad y las series A/B incluso si no se distinguen los colores.

### Cómo saber si la nueva Home enseña mejor

Probar la portada actual y la propuesta con grupos distintos de lectores que empiezan y de personas que ya conocen SQL. Alternar móvil y escritorio. Registrar las respuestas literales y el primer clic antes de explicar el producto. Estos umbrales son **criterios propuestos para una primera ronda**, pendientes de validación.

1. **Comprensión en cinco segundos.** Ocultar la pantalla y preguntar «¿Qué aprenderías aquí y para qué se usan los vuelos?». Objetivo inicial de 4 de 5 por perfil que identifiquen el propósito técnico y el papel del caso.
2. **Primera acción.** «Enséñame cómo consultarías un archivo sin instalar nada». Objetivo de 4 de 5 que encuentren el editor sin ayuda. Medir aparte el tiempo de búsqueda y el de arranque del motor.
3. **Diferenciar herramientas.** «¿Qué ejecutó la consulta? ¿Qué consultarías para ver cómo era la tabla ayer? ¿Has hecho una petición a AWS?». Registrar las tres respuestas por separado. Identificar confusiones entre archivo, motor, historial y simulación.
4. **Transferencia.** «Se corrige una venta después de cerrar el mes. ¿Cómo repetirías el informe anterior y cómo comprobarías la corrección?». Pedir que elijan y justifiquen la versión, sin pistas de aviación. Esta prueba evalúa lo aprendido más allá del recuerdo de dos marcas.

## Alcance y comprobaciones

- Se revisaron las ocho zonas de la [Home publicada](https://rublaman.github.io/flight-anatomy/), el acceso a las seis páginas interiores y ejemplos seleccionados. Se contrastaron la primera visita en inglés, español, tema claro y oscuro, y dos tamaños de ventana. Las capturas son de esta revisión.
- Se ejecutaron las cuatro consultas de Inicio y la consulta propuesta. Se probó `Ctrl+Enter` y se restauró la consulta. La [prueba del motor](https://rublaman.github.io/flight-anatomy/tecnologia/#por-que-duckdb) devolvió DuckDB v1.4.3 y 874 operaciones. El [paquete de la web](../web/package.json) fija [DuckDB-Wasm 1.32.0](https://github.com/duckdb/duckdb-wasm/blob/v1.32.0/README.md).
- Con DuckDB nativo 2.0.1 se verificaron los recuentos y tiempos del Parquet de septiembre, así como la cobertura de agosto. Las huellas SHA-256 de ambos archivos de vuelos coincidieron con sus manifiestos locales de [septiembre, snapshot 7](../web/public/datos/manifest.json) y [agosto, snapshot 13](../web/public/datos/2026-08/manifest.json). El manifiesto de septiembre identifica DuckLake 1.1 en la preparación.
- Se alternaron las dos versiones grabadas del caso y se probó la incompatibilidad en el simulador de Athena. No se abrió el catálogo de trabajo ni se ejecutaron servicios de AWS. La revisión de las páginas interiores fue selectiva. Quedan pendientes las pruebas con participantes, lectores de pantalla y dispositivos físicos. Las distancias medidas describen el diseño actual y no demuestran efectos en aprendizaje o conversión.
