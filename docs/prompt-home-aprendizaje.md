# Prompt para Codex · Aprender DuckDB y DuckLake desde Inicio

## Rol

Actúa como especialista sénior en ingeniería de datos con experiencia en DuckDB, DuckDB-Wasm, DuckLake, SQL, Parquet y AWS. Combina ese conocimiento con diseño de producto educativo, desarrollo frontend en TypeScript y accesibilidad. Explica cada concepto con una pregunta, una acción que el lector pueda realizar y un resultado que pueda interpretar. Escribe para quien empieza con SQL y para quien quiere evaluar las decisiones de ingeniería.

## Contexto

Trabaja en `C:\dev\flight-anatomy`. Antes de editar, ejecuta `git status --short --branch`. **Continúa todo el trabajo en `feature/informe-home-aprendizaje`**, la misma rama que contiene el informe, las capturas y este prompt. Conserva los cambios ajenos. No crees otra rama, no trabajes en `main` y no hagas merge, push ni despliegue.

Lee [AGENTS.md](../AGENTS.md), [PRODUCT.md](../PRODUCT.md) y el [informe de la Home](informe-home-aprendizaje.md), incluidas las capturas de sus ocho bloques. Contrasta las recomendaciones con el código actual. El [README](../README.md) y la guía de Tecnología ya explican qué se aprende. Usa esa promesa como punto de partida.

La portada actual invita a investigar los 97 minutos de diferencia entre dos vuelos. El visitante puede resolver el caso antes de ejecutar SQL. En móvil, el menú plegado oculta los nombres de las tecnologías y el editor aparece a más de siete alturas de pantalla. La explicación de DuckLake queda dentro de un desplegable.

El proyecto ya dispone de consultas editables, un reloj, un comparador, capturas de DuckLake, un simulador de Athena y un reto con informe descargable. Aprovecha esos recursos. Mantén la identidad de «Anatomía de un vuelo» y utiliza los vuelos como caso práctico para enseñar competencias aplicables a otros datos.

## Objetivo

**Implementa y verifica una Home completa que enseñe a consultar archivos con DuckDB y a reproducir resultados con DuckLake.** Desde la primera pantalla debe quedar claro qué se aprende, para qué sirve cada tecnología y cómo empezar sin instalar nada. Al terminar el recorrido, el lector debería poder explicar qué datos consultó, qué versión necesita para repetir un informe y qué cambia al trasladar la consulta a AWS.

Aplica las prioridades P0 y P1 del informe en una sola entrega. Reserva para validación con lectores las hipótesis de P2. Limita los cambios a Inicio y a los componentes, textos compartidos, pruebas y documentación necesarios.

### Recorrido que debes construir

1. **Presenta el aprendizaje.** Abre con «Aprende DuckDB y DuckLake» y su equivalente en inglés. Explica en dos frases qué podrá hacer el lector. Usa los 97 minutos como pregunta de aplicación. Destaca «Probar DuckDB en el navegador» hacia `#primera-consulta`, conserva «Aprender SQL desde cero» y deja «Ver el minuto 80» junto al reloj. Revisa también el título de la pestaña.
2. **Adelanta la práctica.** Sitúa el editor existente bajo la cabecera. Invita a predecir si todas las salidas previstas tienen un tiempo registrado en JFK. Compara `COUNT(*)` y `COUNT(tierra_salida_us)` sobre `vuelos.parquet`. El informe incluye una consulta probada. Explica las 874 operaciones y las 869 duraciones de septiembre, las cuatro cancelaciones y el desvío. Distingue un valor ausente de un cero. La comparabilidad exige las tres fases válidas. Conserva las cuatro prácticas, la ayuda, los borradores, la restauración y las respuestas coherentes con el SQL ejecutado.
3. **Conecta DuckDB con DuckLake.** Filtra los dos DL752 y recupera los 13 y 105 minutos. Junto al resultado pregunta «Si mañana corregimos 105 a 85 minutos, ¿cómo recuperarías el informe de ayer?». Enlaza `caso/#versiones` como grabación de un catálogo de prueba. Aclara que el editor consulta la exportación de septiembre del snapshot 7, mientras que la corrección ficticia pertenece a otro catálogo. Ofrece `tecnologia/#local` para practicar con un catálogo propio.
4. **Usa el gráfico para comprobar el cálculo.** Conserva los cuatro hitos y las tres fases de los vuelos reales del 18 y 25 de septiembre de 2026. Explica cómo +92, +7 y −2 minutos dan +97 de duración y por qué el retraso de llegada fue de 49 minutos. Mantén el reloj en el minuto 80, el comparador de agosto y septiembre y la selección de dos vuelos de la misma ruta dirigida y mes.
5. **Enseña cómo se preparan los datos.** Muestra qué representa una fila de cada fuente, cómo se normalizan las horas y cómo se pasa de los originales a una tabla versionada y a su exportación. Distingue el motor DuckDB, el formato de tablas DuckLake, su extensión, el catálogo SQL y los archivos Parquet. Conserva la atribución, las licencias y los límites de la evidencia BTS, METAR y ADS-B.
6. **Orienta el siguiente paso.** Reescribe los seis destinos del itinerario en su orden actual con una tarea y un resultado observable por destino. Haz visible el informe descargable del reto. Incluye una pregunta breve sobre cómo reproducir un cierre de ventas después de corregir un pedido. Presenta Athena, S3 y Glue en Arquitectura como ampliación opcional. Enlaza `arquitectura/#athena` y `arquitectura/#coste-athena` indicando que son simulaciones sin conexión a AWS ni costes observados.

### Criterios de aceptación

- En español e inglés, a 390 × 844 y 1280 × 720, se leen los nombres de las dos tecnologías y se llega al editor en una acción. Comprueba el resultado con el menú móvil cerrado. Mantén el inglés de primera visita y la preferencia de idioma.
- El lector distingue SQL en vivo, grabaciones, simulaciones y prácticas locales antes de abrirlas. Identifica también cuándo los datos son reales o ficticios. Sustenta las afirmaciones técnicas con documentación oficial de las versiones aplicables.
- Reutiliza los componentes y estilos del proyecto. Evita duplicar el editor o añadir bloques que repitan la misma explicación. Mantén GitHub Pages estático, la ruta `/flight-anatomy/`, DuckDB-Wasm en el worker bajo demanda y el objetivo de 0 €/mes.
- Conserva los enlaces a `#dos-vuelos`, `#datos`, `#originales`, `#recorrido`, `#primera-consulta` y `#stack`. Comprueba navegación por teclado, foco, resultados y errores, ambos temas y la lectura en móvil.

### Verificación y entrega

Ejecuta `npm --prefix web run build` y las pruebas de navegador aplicables. Si cambia el SQL web, ejecuta también `npm --prefix web run check:data` sobre los mismos archivos en nativo y Wasm. Actualiza el grafo con `graphify update .` tras cambiar código.

Entrega un resumen de lo implementado, capturas comparables con las del informe, la distancia al editor antes y después y las pruebas con sus resultados. Separa las mejoras observadas en la interfaz de la comprensión que todavía habrá que validar con lectores. Indica qué evidencia queda pendiente y confirma la rama utilizada.
