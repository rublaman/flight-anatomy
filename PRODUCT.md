# Anatomía de un vuelo

## Propósito y usuarios
Portfolio de ingeniería de datos. Una persona que empieza puede pasar de tres filas a justificar dos viajes reales. Quien evalúa la parte técnica puede revisar cómo se obtienen, versionan, exportan y consultan los datos.

## Plataforma y límites
Web estática con TypeScript, Vite, DuckDB-Wasm y Plotly. Python, SQL, DuckDB y DuckLake preparan los datos fuera del navegador. Se conservan las ventanas, licencias y reglas de AGENTS.md y docs/architecture.md. Las prácticas distinguen la publicación, la copia temporal y las grabaciones. Mantener el acceso por teclado y la lectura en móvil.

## Recorrido
La web abre en inglés en la primera visita. El botón ES o EN junto al tema indica el idioma al que se puede cambiar. La elección se guarda en el navegador y es independiente del tema. Se conservan las rutas, los parámetros de comparación y los enlaces a capítulos. El buscador, los textos y los formatos de fechas y números siguen el idioma de la página. Los identificadores SQL, las muestras y los datos originales son comunes a ambos idiomas.

Inicio, Desde cero, DuckDB y DuckLake, Caso DL752, Arquitectura, Laboratorio y Reto final. La portada, el menú y los enlaces entre páginas siguen ese orden. Las páginas interiores tienen un índice de capítulos. El caso reúne los seis pasos en una página continua. Su índice se genera a partir de las secciones y destaca la que se está leyendo. El laboratorio ofrece SQL libre y prácticas independientes.

La lupa y el atajo Ctrl o ⌘ + K permiten localizar capítulos, prácticas y conceptos desde cualquier página. El índice de búsqueda se construye en el navegador. El reto final muestra las cuatro partes y enlaza a la primera pendiente. Una edición invalida la respuesta afectada y retira la descarga hasta comprobarla de nuevo.

El reloj de Inicio abre en el minuto 80. Se puede avanzar entre hitos o mover el reloj minuto a minuto. La comparación de puerta y despegue identifica BTS y muestra la resta sin desplegables. Las tres fuentes incluyen una pregunta sobre la muestra. Las cuatro consultas de septiembre conservan cada borrador mientras se cambia de pregunta en la página.

En el caso se puede destacar la hora local o UTC y cambiar de tramo. A identifica al día 18 y B al 25 en el ejemplo. El mapa de Arquitectura permite recorrer las siete etapas manualmente o en secuencia. Conserva el tramo y enlaza al gráfico. Al cambiar los vuelos en el comparador, el enlace conserva el mes, el orden A/B y la fase elegida. Los enlaces del informe siguen identificando la pareja original.

Inicio, Horarios y el mapa calculan las duraciones con el extracto real `dl752.csv`. El comparador consulta los Parquet del mes. El taller opera sobre una copia temporal. Desde cero parte de tres filas ficticias. La guía técnica explica cómo DuckDB ejecuta una consulta y cómo DuckLake publica y reconstruye versiones. Compara los formatos de tabla y, por separado, los motores de consulta. La tienda y los vuelos sirven para poner a prueba esos conceptos. El proyecto usa DuckDB local como catálogo. PostgreSQL y SQLite se presentan como alternativas.

La guía de DuckDB abre con una consulta en vivo que identifica el motor y cuenta las operaciones de septiembre. Explica las novedades de 2.0 y compara la ejecución local, en el navegador, en AWS Lambda y en un servidor. Lambda es un ejemplo de arquitectura. Los ejercicios de SQL en el navegador agrupan el código y los controles en un panel azul con borde. Las recetas para ejecutar en local se presentan por separado.

Desde el taller del DL752 se puede abrir «¿Son 97 minutos de retraso?» en la guía. El lector predice cuántos vuelos quedan sin fechas, alterna el filtro y conserva la tabla al inspeccionar el plan en vivo o las capturas nativas. Comprueba los recuentos y los ocho hitos, interpreta las tres diferencias y justifica la comparación inversa. Puede restaurar la práctica por separado y volver al informe M8.

En el benchmark se alternan tamaño y tiempo de consulta para seis disposiciones de Parquet medidas por DuckDB en S3. En DuckLake, la matriz de rutas y meses muestra cómo cambian los archivos leídos y las operaciones contadas al combinar origen y fecha con AND u OR. Usa capturas nativas del snapshot 13 y enlaza con el inventario de Arquitectura.

El reloj de los hilos simula la lectura de cuatro grupos de Parquet con tres latencias. Señala en qué pasos el hilo de trabajo procesa datos o carece de ellos y qué adelantan los hilos de E/S. En la comparativa de motores se sigue la pregunta por el tiempo en JFK a través de los datos, el cálculo y el resultado. Se puede cambiar de motor manteniendo el paso actual.

Junto a la entrega de Arquitectura, dos simulaciones de Athena siguen el método de seis etapas. El lector predice dónde se filtran los dos DL752 de septiembre y comprueba qué se transfiere al cambiar el cliente, la fuente, la unión o el máximo de DPU. Después estima el coste de cómputo con una tarifa ilustrativa y distingue una medida pendiente de un consumo cero. Cada práctica conserva su propio borrador y pide justificar una variante sin pistas. El ensayo externo es opcional. La web únicamente verifica los archivos de septiembre y prepara una ficha descargable. No solicita credenciales ni ejecuta consultas en AWS.

Los tres experimentos opcionales de Arquitectura reproducen capturas locales. El lector comprueba si Wasm abre un catálogo congelado, sigue la suma de minutos del DL752 en dos clientes Quack y revisa cómo dbt reconstruye los dos meses tras detectar errores. En cada caso elige adoptar, aplazar o descartar la alternativa, justifica su decisión y la compara con la del piloto. La web conserva la entrega actual y las cuatro partes del reto final.

Desde cero distingue el recuento de viajes del de duraciones medidas. En Laboratorio, Filas y archivos agrupa F1, M1, F2 y M2. El lector predice el resultado, ejecuta SQL en el navegador y puede restaurar una práctica sin borrar el trabajo de SQL libre. M2 simula la decisión de publicación con envíos ficticios.

La guía técnica incluye F3 y M3 junto a las consultas de vuelos. Desde el taller del caso se pueden explorar los ocho hitos del DL752 y corregir una unión en SQL. El editor guarda el borrador en la pestaña y contrasta septiembre con dos vuelos ficticios de igual duración.

Desde el historial del Laboratorio se llega al ensayo de volcado (F6). La guía muestra el inventario de catálogo y Parquet junto a una única lectura lógica. Desde la entrega de Arquitectura se accede a la previsión de retención (M6). La dependencia del informe bloquea el plan de siete días en la simulación. El piloto conserva sus snapshots. Ambas prácticas recuperan la selección local y se pueden restablecer por separado.

La tabla y las barras de contribuciones del comparador actualizan las horas BTS, el parte METAR y las estimaciones ADS-B. El retraso se mide respecto al horario de cada operación. Arquitectura incluye F8 para comparar cobertura por operación o por hito. M8 usa la pareja seleccionada y conserva la conclusión en la pestaña. Se puede acceder desde el caso o desde el reto sin añadir una quinta parte obligatoria.

El Laboratorio permite seguir una salida ficticia y comparar dos versiones con capturas nativas (F4 y M4). En DuckDB y DuckLake, F5 contrasta predicciones con una consulta en el navegador y M5 aplica un filtro común a dos disposiciones de las mismas ventas. El modelo, el ensayo nativo y el perfil del lago se identifican por separado. Estas prácticas admiten acceso directo, restauración y progreso local.

En F4, el lector predice los totales del DL752 de septiembre, alterna entre dos versiones y los Parquet físicos, localiza la corrección por archivo y posición y decide qué exportar. Puede descargar las cinco salidas ficticias de V3 y contrastar los snapshots del piloto real. M4 conecta el mapa por ID con una simulación de consumo incremental. Permite repetir un cambio, saltar varias versiones y reconstruir la copia si falta historial. La predicción y la conclusión se evalúan por separado. Las variantes de V4 y V5 piden una justificación personal sin pistas.

Desde Cargar un lote se puede abrir F7 o ir directamente a M7 desde el índice. La simulación opcional usa puertas ficticias. El lector compara la propuesta con Operaciones, revisa por celda y distingue la consulta del informe anterior. El borrador se recupera localmente y cada nuevo aviso obliga a revisar de nuevo.

En Ingeniería de datos, el lector valida avisos ficticios, audita una corrección y comprueba qué conserva un informe al añadir una columna y compactar archivos. M7 permite cancelar una propuesta obsoleta o revisarla de nuevo sin perder la última puerta confirmada. La búsqueda de vuelos similares compara las tres duraciones de cada DL752 con las de otras operaciones completas del mismo mes y ruta. Las prácticas distinguen la simulación de M7 de las capturas nativas y mantienen predicción, comprobación y justificación personal de una variante sin pistas.
