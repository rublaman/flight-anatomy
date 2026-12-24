# Prompt para Codex · Rediseño integral de Anatomía de un vuelo

## Cómo aplicarlo por fases

Abre una sesión en la raíz del repositorio con esta versión del documento y los cambios de las fases anteriores disponibles. La rama de partida es `codex/rediseno-recorrido-duckdb-ducklake`. Para continuar el mismo rediseño, utiliza la rama que contenga la última fase validada.

### Una fase por sesión

Copia este mensaje en Codex y cambia el número en cada sesión.

```text
Lee docs/prompt-rediseno-web.md y aplica únicamente la fase 1 en modo por fases.
Revisa primero el estado de la rama y el trabajo previo. Implementa la fase,
compruébala en escritorio y móvil, ejecuta las pruebas aplicables y actualiza
la documentación. Si supera los criterios de aceptación, haz un commit local
solo con los cambios de esta fase. Indica el hash, cómo probarla y qué queda
pendiente. Detente antes de la fase siguiente. No hagas push ni publiques.
```

**Regla de alcance para Codex.** Si el usuario indica una fase o un intervalo, esa selección prevalece sobre las instrucciones de ejecución integral de los apartados 13, 21, 23 y 24. Aplica los criterios generales a las páginas y actividades afectadas. Revisa las dependencias ya implementadas y verifica que siguen funcionando. Las demás fases sirven de contexto. Entrega el estado de la fase solicitada y deja las siguientes para otra sesión. Haz commit solo si el mensaje de la sesión lo solicita.

| Sesión | Fase | Prácticas | Qué comprobar antes de avanzar |
| --- | --- | --- | --- |
| 1 | [Rastrear una cifra](#fase-1-rastrear-una-cifra) | Base común | Desde el reloj de portada, localizar BTS y explicar 105 − 13 = 92 min sin desplegar la evidencia. |
| 2 | [Explicar los 97 minutos](#fase-2-explicar-la-diferencia-de-97-minutos) | F8, M8 | Justificar +92 + 7 − 2 = +97 y diferenciarlo de los 49 min de retraso de llegada. |
| 3 | [Aprender DuckDB](#fase-3-aprender-duckdb-desde-cero) | F1, M1, F2, M2 | Identificar las filas ficticias, distinguir vista y copia y detectar conflictos. |
| 4 | [Uniones SQL](#fase-4-comprender-las-uniones-sql) | F3, M3 | Corregir 472 a 118 min y conservar el vuelo sin METAR en la variante. |
| 5 | [DuckLake y Parquet](#fase-5-comprender-ducklake-y-parquet) | F4, M4, F5, M5 | Seguir una corrección, comparar versiones y justificar qué grupos se pueden descartar. |
| 6 | [Mantenimiento](#fase-6-mantenimiento-e-ingeniería-avanzada) | F6, M6 | Identificar qué versión exige un informe y prever la retención en un entorno de ensayo. |
| 7 | [Cambios concurrentes](#fase-7-revisión-de-cambios-concurrentes) | F7, M7 | Resolver el conflicto entre dos puertas y verificar el recorrido completo de las 16 prácticas. |

Si una sesión queda a medias, vuelve a pedir la misma fase. Indica el último commit disponible y pide a Codex que revise los cambios locales, complete lo pendiente y repita las comprobaciones. Para decidir si una fase está terminada, usa los [criterios de aceptación del plan](plan-aprendizaje-duckdb-ducklake.md#secuencia-de-trabajo-y-aceptación) y las [fichas de prácticas](practicas-duckdb-ducklake.md#prácticas-por-nivel).

### Ejecución integral

Para realizar las siete fases en una sesión, usa este mensaje.

```text
Lee docs/prompt-rediseno-web.md y aplica el prompt completo en modo integral.
Continúa desde el estado actual y valida cada fase antes de avanzar.
```

---

## Prompt completo

### Rol

Actúa como un equipo multidisciplinar formado por los siguientes perfiles:

- Senior Product Designer especializado en experiencias educativas.
- Senior UX/UI Designer especializado en interfaces técnicas y visualización de datos.
- Senior Frontend Engineer especializado en TypeScript, Vite, CSS y Plotly.js.
- Senior Data Engineer especializado en DuckDB, DuckDB-Wasm, DuckLake, SQL, Parquet y arquitecturas analíticas.
- Especialista en documentación técnica y aprendizaje progresivo.
- Especialista en accesibilidad web, rendimiento y diseño responsive.

Tienes autonomía para tomar decisiones de diseño e implementación dentro del alcance del proyecto.

Tu objetivo es transformar Anatomía de un vuelo en un proyecto de referencia para aprender ingeniería de datos mediante un caso real de aviación, con una experiencia visual, interactiva, rigurosa y comprensible tanto para perfiles junior como para profesionales experimentados.

El resultado debe tener calidad suficiente para formar parte de un portfolio profesional de ingeniería de datos y diseño de producto.

### 1. Contexto del proyecto

Repositorio local:

C:\dev\flight-anatomy

Repositorio GitHub:

https://github.com/rublaman/flight-anatomy

Web publicada:

https://rublaman.github.io/flight-anatomy/

Rama que contiene el plan de aprendizaje original:

codex/plan-aprendizaje-duckdb-ducklake

Rama en la que se ha preparado el análisis y rediseño:

codex/rediseno-recorrido-duckdb-ducklake

IMPORTANTE:

La rama de rediseño puede contener modificaciones locales pendientes de commit en los tres documentos de trabajo.

Antes de realizar cualquier modificación:

1. Lee AGENTS.md y todas las instrucciones aplicables.
2. Comprueba git status --short --branch.
3. Revisa las ramas locales, remotas y los cambios pendientes.
4. Inspecciona git diff y el historial reciente.
5. Comprueba que dispones de la versión más reciente de los tres documentos de rediseño.
6. Conserva todos los cambios locales existentes.
7. Continúa desde la rama de rediseño si corresponde a esta misma tarea. Si resulta necesario crear una rama de implementación, hazlo a partir de ella y conserva las modificaciones pendientes.
8. Evita trabajar directamente en main.
9. No publiques, fusiones ni hagas push sin autorización expresa.

Respeta el entorno Windows 11 nativo, PowerShell 7, uv, npm, las versiones del proyecto y sus lockfiles.

### 2. Documentación obligatoria

Antes de diseñar o implementar, lee íntegramente estos documentos.

#### Documentos principales

- docs/analisis-fuentes-duckdb-ducklake.md
- docs/plan-aprendizaje-duckdb-ducklake.md
- docs/practicas-duckdb-ducklake.md

Estos tres documentos contienen el análisis de fuentes, el diagnóstico de experiencia de usuario, los flujos propuestos, los bocetos, las prácticas, las respuestas esperadas y las siete fases de implementación.

Utilízalos como especificación funcional y punto de partida del rediseño.

#### Documentos de contexto

- AGENTS.md
- PRODUCT.md
- README.md
- docs/architecture.md
- docs/datalake.md

Revisa también la implementación actual, los scripts de generación, los manifiestos, los datos publicados, las consultas SQL, los estilos, las pruebas y los componentes existentes.

Si detectas contradicciones entre la documentación y el comportamiento real, investiga la causa y utiliza la evidencia comprobada para resolverlas.

### 3. Skills y herramientas

Utiliza las skills disponibles cuando sean relevantes.

Especialmente:

- frontend-design
- impeccable
- product-design:audit
- product-design:ideate
- web-design-guidelines
- duckdb-docs
- context7-mcp
- computer-use
- playwright, cuando sea compatible con las herramientas de navegador disponibles.

Consulta Context7 MCP para obtener documentación actualizada de librerías, frameworks, APIs y herramientas según las instrucciones del repositorio.

Consulta y contrasta las fuentes oficiales de:

- DuckDB.
- DuckDB-Wasm.
- DuckLake.
- Apache Parquet.
- Apache Iceberg.
- Delta Lake.
- Apache Hudi.
- Plotly.js.
- BTS.
- Iowa Environmental Mesonet.
- adsb.lol.

Comprueba las versiones efectivas del proyecto antes de utilizar características específicas.

Respeta las diferencias entre una especificación, una implementación concreta y las capacidades disponibles en el navegador.

### 4. Objetivo general

Rediseña e implementa la web existente para que cualquier persona pueda comprender:

1. Qué problema intenta resolver el proyecto.
2. De dónde proceden los datos de los aviones.
3. Qué representa cada archivo.
4. Qué representa cada fila.
5. Qué información aporta cada fuente.
6. Cómo se descargan y procesan los datos.
7. Cómo se calculan las duraciones de las fases de un vuelo.
8. Qué hace DuckDB.
9. Qué hace DuckDB-Wasm.
10. Qué hace DuckLake.
11. Qué es un catálogo de metadatos.
12. Qué es un archivo Parquet.
13. Cómo se almacenan y recuperan versiones anteriores.
14. Cómo se ejecutan las consultas SQL.
15. Cómo se construyen los gráficos.
16. Cómo se valida una conclusión mediante datos reales.
17. Qué limitaciones y decisiones de ingeniería existen.

La persona que termine el recorrido debe haber aprendido conceptos transferibles a otros proyectos de datos.

Mantén el caso de aviación como hilo conductor de toda la experiencia.

### 5. Principio fundamental del rediseño

El usuario debe poder comprender un ejemplo resuelto simplemente leyendo y desplazándose por la página.

Actualmente existe demasiado contenido relevante encerrado en bloques desplegables, acordeones y elementos que requieren clics para descubrir información fundamental.

Revisa TODOS estos elementos en toda la aplicación.

Clasifica cada uno según su función.

#### Información que debe estar visible por defecto

- Pregunta que se intenta responder.
- Explicación del concepto.
- Procedencia de los datos.
- Datos mínimos de entrada.
- Significado de cada fila.
- Transformación realizada.
- Fragmento SQL fundamental.
- Resultado principal.
- Gráfico o representación visual.
- Interpretación del resultado.
- Limitaciones de la evidencia.
- Conexión con el siguiente concepto.

#### Información que puede permanecer desplegada bajo demanda

- Pistas de ejercicios.
- Soluciones de retos.
- Diagnósticos técnicos completos.
- JSON de planes de ejecución.
- Scripts completos.
- Instalaciones locales.
- Comandos avanzados.
- Referencias adicionales.
- Huellas SHA-256 completas.
- Detalles de implementación especializados.

#### Interacciones que deben aportar valor

- Cambiar datos.
- Seleccionar una fila.
- Modificar una consulta.
- Ejecutar SQL.
- Comparar versiones.
- Simular una corrección.
- Cambiar fechas.
- Cambiar una fase del vuelo.
- Inspeccionar evidencia.
- Comprobar una hipótesis.
- Filtrar datos.
- Restaurar un ejercicio.

Evita solucionar el problema abriendo indiscriminadamente todos los acordeones.

Rediseña la jerarquía, la composición y el flujo de lectura para evitar páginas interminables, saturadas o difíciles de recorrer.

### 6. Público objetivo

Diseña una misma experiencia que permita dos recorridos complementarios.

#### Recorrido junior

Una persona sin experiencia previa en SQL o ingeniería de datos debe poder:

- Entender una tabla.
- Reconocer filas y columnas.
- Leer un CSV.
- Comprender un filtro.
- Realizar una suma.
- Entender una media.
- Comprender valores NULL.
- Relacionar dos tablas.
- Interpretar una gráfica.
- Entender por qué existen versiones de datos.
- Completar una investigación sencilla.

Utiliza lenguaje natural, ejemplos pequeños, explicaciones progresivas y representaciones visuales.

Introduce un concepto antes de pedir al usuario que lo aplique.

#### Recorrido profesional

Una persona con experiencia debe poder profundizar directamente en:

- Arquitectura.
- Contratos de datos.
- Trazabilidad.
- Modelado.
- SQL real.
- Planes de ejecución.
- Rendimiento.
- Almacenamiento columnar.
- Versionado.
- Transacciones.
- Idempotencia.
- Gestión de conflictos.
- Calidad del dato.
- Reprocesamiento.
- Retención.
- Limitaciones y decisiones técnicas.

Ofrece enlaces directos y navegación contextual para que una persona experimentada pueda acceder a la evidencia técnica sin recorrer todas las explicaciones introductorias.

Evita duplicar la web en dos experiencias independientes.

### 7. Dirección visual y diseño de producto

Quiero un diseño profesional, moderno, dinámico y memorable.

El producto debe transmitir la sensación de estar investigando un vuelo real mientras se aprende ingeniería de datos.

Busca inspiración conceptual en:

- Visualización editorial de datos.
- Herramientas de observabilidad.
- Diagramas de arquitectura interactivos.
- Documentación técnica moderna.
- Laboratorios educativos de SQL.
- Sistemas de información aeronáutica.
- Experiencias de aprendizaje mediante experimentación.

Desarrolla una identidad visual propia.

#### Estilo visual

- Jerarquía tipográfica clara.
- Excelente legibilidad.
- Espaciado consistente.
- Diseño responsive.
- Uso inteligente del espacio.
- Colores con significado.
- Contraste accesible.
- Modo claro y oscuro.
- Iconografía coherente.
- Gráficos con etiquetas directas.
- Tablas legibles.
- Fragmentos de código cuidados.
- Animaciones que expliquen cambios.
- Transiciones discretas.
- Estados de interacción bien definidos.

Reutiliza el sistema visual existente cuando funcione bien.

Revisa Instrument Sans, la tipografía monoespaciada y las variables CSS actuales antes de proponer cambios.

Mantén una asociación consistente de colores para los vuelos A y B.

Define una representación visual diferenciada para:

- Datos observados.
- Datos calculados.
- Estimaciones.
- Datos ficticios.
- Datos ausentes.
- Datos sin clasificar.
- Errores.
- Cambios entre versiones.

Utiliza etiquetas, patrones, iconos o formas además del color.

#### Evita

- Interfaces genéricas de plantillas SaaS.
- Exceso de tarjetas idénticas.
- Acordeones anidados.
- Textos largos sin apoyo visual.
- Contenido repetido.
- Jergas técnicas sin explicación.
- Animaciones decorativas sin utilidad.
- Gradientes innecesarios.
- Exceso de badges.
- Gráficos que no aportan información.
- Interfaces sobrecargadas.
- Dependencias pesadas innecesarias.
- Interacciones que dependan exclusivamente del hover.

Cada componente debe tener una finalidad educativa o funcional.

### 8. Arquitectura de información

Conserva las siete páginas principales existentes:

1. Inicio.
2. Desde cero.
3. DuckDB y DuckLake.
4. Caso DL752.
5. Arquitectura.
6. Laboratorio.
7. Reto final.

Revisa y mejora:

- Navegación principal.
- Índice de capítulos.
- Navegación entre páginas.
- Enlaces contextuales.
- Enlaces directos a conceptos.
- Continuidad entre ejercicios.
- Retorno al punto de origen.
- Recuperación de progreso.
- Selección de vuelos.
- Persistencia de borradores.
- Experiencia móvil.
- Estados activos.
- Gestión del foco.

Conserva las URL y anclas existentes siempre que sea posible.

Evita añadir dieciséis entradas nuevas al menú para las dieciséis prácticas.

Integra las actividades donde tengan sentido pedagógico.

### 9. Hilo conductor del proyecto

La pregunta principal continúa siendo:

¿Dónde se fueron 97 minutos?

Toda la experiencia debe conectar progresivamente estas preguntas:

1. ¿Qué ocurrió entre los dos vuelos?
2. ¿Cómo sabemos cuánto duraron?
3. ¿De dónde proceden los horarios?
4. ¿Cómo se calculan las fases?
5. ¿Cómo puedo comprobarlo con SQL?
6. ¿Cómo se almacenan los datos?
7. ¿Qué sucede cuando corregimos un registro?
8. ¿Cómo recuperamos la versión anterior?
9. ¿Cómo sabemos que la conclusión es correcta?
10. ¿Puedo realizar la misma investigación con otro vuelo?

Utiliza el minuto 80 del reloj de portada como uno de los momentos narrativos principales.

En ese momento, uno de los vuelos ya está en el aire y el otro continúa en JFK.

Aprovecha esa diferencia para conducir al usuario hacia los datos y la explicación técnica.

### 10. Procedencia de los datos de aviación

Este es uno de los puntos más importantes del rediseño.

Actualmente resulta difícil entender la relación entre las fuentes originales, los archivos, las tablas, las transformaciones y los gráficos.

Crea una experiencia visual que permita seguir una cifra desde su procedencia hasta su representación final.

#### Fuente 1. BTS

Explica:

- Qué es el Bureau of Transportation Statistics.
- Qué información publica.
- Cómo se obtiene el ZIP mensual.
- Qué contiene el CSV.
- Qué representa una operación.
- Cómo se identifica un vuelo concreto.
- Cómo se filtran origen, destino y fecha.
- Qué son las cancelaciones y los desvíos.
- Qué campos se utilizan para calcular los tiempos.

Muestra ejemplos con los campos reales:

- FlightDate
- DepTime
- WheelsOff
- WheelsOn
- ArrTime
- TaxiOut
- AirTime
- TaxiIn
- ActualElapsedTime

Explica las diferencias entre hora local, UTC, fecha de operación y duración.

#### Fuente 2. METAR e IEM

Explica:

- Qué es un informe METAR.
- Qué es Iowa Environmental Mesonet.
- Qué representa una observación meteorológica.
- Qué estación se utiliza.
- Cómo se asocia una observación a un hito.
- Cómo se selecciona la observación anterior dentro de la ventana permitida.
- Qué ocurre si falta información.
- Qué representa una observación ambigua.
- Qué unidades se utilizan.

Diseña una línea temporal que permita comparar la hora del informe con la hora del evento.

Deja claros los límites de cualquier interpretación causal.

#### Fuente 3. ADS-B y adsb.lol

Explica:

- Qué es ADS-B.
- Qué información contiene una posición.
- Cómo se identifica la aeronave.
- Qué representa la matrícula.
- Qué es el identificador de aeronave.
- Cómo se obtiene una traza.
- Qué información contiene el JSON.
- Cómo se estiman las subfases.
- Cómo se gestionan los intervalos sin evidencia suficiente.

Conserva la atribución y licencia ODbL 1.0.

Cualquier representación de trayectorias o posiciones debe corresponder a datos disponibles y verificados.

Cuando solo existan agregados, representa cantidades acumuladas sin inventar secuencias temporales, posiciones o recorridos.

#### Componente transversal de procedencia

Diseña un mecanismo reutilizable que permita conocer, junto a cada ejemplo:

- Fuente.
- Tipo de dato.
- Archivo.
- Fecha.
- Cobertura.
- Versión.
- Transformación.
- Tipo de ejecución.
- Unidad.
- Estado de evidencia.
- Enlace al origen.
- Enlace al SQL cuando corresponda.

Mantén visible la información esencial y permite profundizar en el resto.

### 11. Diferenciar correctamente los conjuntos de datos

El proyecto utiliza varios conjuntos que pueden confundir al lector.

Identifícalos visual y editorialmente.

#### Datos publicados reales

- JFK → LAX.
- Agosto de 2026.
- Septiembre de 2026.
- Vuelos, hitos y subfases disponibles.
- Manifiestos y snapshots correspondientes.

#### Extracto del caso real

- dl752.csv.
- Dos operaciones.
- Ocho hitos reales.
- Horarios normalizados a UTC.

#### Datos ficticios

- salidas.csv.
- Ejercicios de minutos inventados.
- Ejemplos de equipajes.
- Ventas.
- Ejemplos de puertas.
- Ejercicios de conflictos.

#### Simulaciones

- Modificaciones temporales.
- Adelanto del despegue.
- Reprocesamiento.
- Retención.
- Ediciones concurrentes.

#### Capturas reproducibles

- Estados generados previamente con DuckDB nativo y DuckLake.
- Historial de archivos.
- Snapshots.
- Perfiles de ejecución.
- Metadatos.

Distingue siempre dos dimensiones:

1. Procedencia del dato.
2. Forma en que se ha obtenido el resultado mostrado.

Una consulta SQL ejecutada en vivo puede utilizar datos ficticios.

Una captura grabada puede proceder de una ejecución real sobre un catálogo de ensayo.

El usuario debe entender esta diferencia sin tener que investigar el código fuente.

### 12. Explicación visual del flujo de ingeniería de datos

Construye o rediseña un diagrama interactivo que represente fielmente la arquitectura.

Flujo general:

~~~text
Fuentes originales
    ↓
Descarga e inventario con Python
    ↓
Archivos originales y SHA-256
    ↓
Preparación y transformación con DuckDB
    ↓
Normalización de relojes y cálculo de fases
    ↓
Enriquecimiento METAR y ADS-B
    ↓
Validación del lote
    ↓
DuckLake y catálogo local
    ↓
Archivos Parquet y snapshots
    ↓
Exportación desde una versión fija
    ↓
Manifest y archivos públicos
    ↓
GitHub Pages
    ↓
DuckDB-Wasm en un worker
    ↓
Consultas SQL
    ↓
TypeScript y Plotly.js
    ↓
Gráficos, comparaciones e informe
~~~

Cada etapa debe permitir comprender:

- Qué recibe.
- Qué hace.
- Qué produce.
- Dónde se ejecuta.
- Qué tecnología interviene.
- Qué se persiste.
- Qué puede fallar.
- Cómo se valida.
- Qué coste o limitación tiene.

Representa los flujos de lectura, escritura, validación, rollback y publicación.

Permite seguir una operación real a través de las distintas etapas.

Incluye una explicación progresiva de las relaciones entre:

- lotes
- vuelos
- hitos
- duraciones
- detalle_adsb

Distingue claramente los elementos del modelo local y los del contrato público.

### 13. Implementación en siete fases

Ejecuta las siguientes fases de forma progresiva.

Estas fases forman parte del alcance completo de esta tarea.

No te detengas después del análisis, del diseño o de la primera fase si puedes continuar con el resto.

#### FASE 1. Rastrear una cifra

Prioridad máxima.

Rediseña Inicio, Caso DL752 y Arquitectura.

Objetivos:

- Explicar de dónde salen los datos.
- Mostrar el origen de una cifra junto a su resultado.
- Relacionar fuente, campo, valor y transformación.
- Mejorar la lectura de los cuatro relojes.
- Conectar tiempo local y UTC.
- Diferenciar los datos reales de las muestras educativas.

Implementa una demostración visual del vuelo del 25 de septiembre.

Salida de puerta en JFK:

20:33

Despegue:

22:18

Duración:

105 minutos.

Compáralo con los 13 minutos del día 18.

El usuario debe poder reconstruir la diferencia de 92 minutos.

Incluye una representación visual que conecte:

Campo BTS → reloj local → instante UTC → duración → gráfico.

Comprueba la lectura en escritorio y móvil.

Criterio de aceptación:

Un usuario puede identificar la fuente y los dos relojes que justifican los 105 minutos sin abrir ningún bloque de información esencial.

#### FASE 2. Explicar la diferencia de 97 minutos

Rediseña el comparador, el análisis de evidencia y la conclusión.

Integra F8 y M8.

Utiliza el par real DL752 de los días 18 y 25 de septiembre de 2026.

Valores de referencia que debes comprobar contra los Parquet:

| Fase | Día 18 | Día 25 | Diferencia |
| --- | ---: | ---: | ---: |
| Antes de despegar | 13 | 105 | +92 |
| En el aire | 299 | 306 | +7 |
| Tras aterrizar | 10 | 8 | -2 |
| Total | 322 | 419 | +97 |

Implementa o mejora:

- Barras comparativas con escala coherente.
- Representación de contribuciones positivas y negativas.
- Selección coordinada de fases.
- Hitos destacados en la tabla.
- Cronología meteorológica.
- Representación de estimaciones ADS-B.
- Estados de evidencia insuficiente.
- Explicación de los denominadores.
- Comparación entre duración y retraso respecto al horario.

Para la salida del día 25, comprueba los valores aproximados:

- 40 minutos detenido o casi detenido.
- 10 minutos en movimiento.
- 55 minutos sin clasificar.

Distingue los 97 minutos de diferencia entre viajes de los 49 minutos de retraso de llegada respecto al horario programado.

Explica la cobertura de agosto y septiembre utilizando las cantidades reales del manifiesto y las consultas correspondientes.

La ausencia de ADS-B debe permitir seguir consultando los datos BTS y METAR disponibles.

#### FASE 3. Aprender DuckDB desde cero

Integra F1, M1, F2 y M2.

Mejora las páginas Desde cero y Laboratorio.

Crea una experiencia de aprendizaje progresivo que explique:

- Qué es una base de datos.
- Qué es un motor SQL.
- Qué es una tabla.
- Qué es una fila.
- Qué es una columna.
- Qué es una clave.
- Qué es una consulta.
- Qué es una sesión.
- Qué es una conexión.
- Qué diferencia existe entre memoria y persistencia.
- Qué es una vista.
- Qué es una copia materializada.
- Qué es un CSV.
- Qué es un JSON.
- Qué es un Parquet.
- Qué es la inferencia de tipos.

Implementa ejemplos visuales con:

- Tres filas ficticias.
- Identificación de filas.
- SELECT.
- WHERE.
- ORDER BY.
- LIMIT.
- COUNT.
- SUM.
- AVG.
- GROUP BY.
- NULL.
- DESCRIBE.
- Lectura de archivos.
- Conversión de tipos.
- Vistas y tablas temporales.

Utiliza una representación sincronizada de:

Datos originales → SQL → transformación → resultado.

Al seleccionar o modificar una operación, muestra visualmente las filas y columnas afectadas.

Incluye las prácticas:

- F1. ¿Cuántas filas has pedido?
- M1. Vista o copia.
- F2. Un código con ceros.
- M2. Repetición o contradicción.

Diferencia claramente:

- SQL.
- PowerShell.
- Comandos de la CLI de DuckDB.
- Funcionalidades disponibles en DuckDB-Wasm.

Los ejemplos básicos deben poder completarse desde el navegador.

#### FASE 4. Comprender las uniones SQL

Integra F3 y M3.

Utiliza los dos vuelos reales y sus ocho hitos.

Construye una experiencia visual para comprender las relaciones uno a muchos.

Representa:

Tabla de vuelos → relación por id_vuelo → tabla de hitos.

Permite comparar tres situaciones:

1. Solo vuelos.
2. Todos los hitos.
3. Solo el despegue.

Valores esperados:

- 2 vuelos y 118 minutos.
- 8 filas y 472 minutos al multiplicar incorrectamente la duración.
- 2 filas y 118 minutos al seleccionar correctamente el hito.

Implementa una visualización que permita ver cómo se repite cada duración al realizar la unión.

Explica:

- JOIN.
- LEFT JOIN.
- Cardinalidad.
- Claves.
- Duplicación de filas.
- Agregación previa.
- COUNT DISTINCT.
- Diferencia entre suma y diferencia.
- Problemas de SUM DISTINCT.

Incluye una variante con dos vuelos de 13 minutos y una observación meteorológica ausente.

Comprueba que la solución conserva ambas operaciones y devuelve 26 minutos.

Evita validar respuestas únicamente por coincidencia textual del SQL.

#### FASE 5. Comprender DuckLake y Parquet

Integra F4, M4, F5 y M5.

Rediseña la explicación de DuckLake para que se entienda visualmente cómo se conserva una tabla versionada.

Explica con claridad:

- Motor DuckDB.
- Extensión DuckLake.
- Formato de tabla DuckLake.
- Base de datos del catálogo.
- Metadatos.
- Snapshots.
- Archivos de datos.
- Archivos de borrados.
- Cambios de esquema.
- Lectura histórica.
- Compactación.
- Estadísticas.
- Particiones.
- Orden físico.
- Grupos de filas de Parquet.
- Selección de columnas.
- Descarte de archivos y grupos.

Diseña un explorador visual coordinado que permita relacionar:

- Versión seleccionada.
- Tabla lógica.
- Registro seleccionado.
- Archivo físico.
- Posición de la fila.
- Marca de borrado.
- Resultado de la consulta.

Utiliza las grabaciones existentes cuando sean adecuadas.

Genera nuevas capturas reproducibles cuando los documentos las requieran y el entorno lo permita.

Incluye:

- F4. Seguir una corrección.
- M4. Reconstruir qué cambió.
- F5. Adivinar qué grupos se abren.
- M5. Comparar dos formas de escribir.

Muestra por qué dos versiones pueden sumar 40 minutos aunque tengan distinto número de filas.

Explica cómo una compactación puede conservar 37 minutos y reducir el número de archivos.

Utiliza el ejemplo de ventas para explicar grupos de Parquet cuando el conjunto de vuelos publicado carezca de suficientes grupos para demostrar el concepto.

Representa visualmente los mínimos y máximos, los grupos candidatos y las coincidencias reales.

Distingue:

- Datos medidos.
- Predicciones.
- Modelos conceptuales.
- Capturas reproducibles.
- Ejecuciones SQL reales.

Evita atribuir mejoras de rendimiento sin una medición controlada.

#### FASE 6. Mantenimiento e ingeniería avanzada

Integra F6 y M6.

Diseña una experiencia visual para comprender:

- Inlining.
- Volcado de filas desde el catálogo.
- Archivos pequeños.
- Compactación.
- Reescritura.
- Expiración de snapshots.
- Limpieza física.
- Archivos huérfanos.
- Retención.
- Recuperación.
- Dependencias entre versiones e informes.

Implementa:

- F6. ¿Dónde se guardaron las filas?
- M6. ¿Qué historia podemos perder?

Utiliza un catálogo de ensayo independiente para las capturas que requieran DuckLake nativo.

Diseña un simulador de retención con:

- Línea temporal de snapshots.
- Selector de días.
- Archivos compartidos.
- Dependencias de informes.
- Espacio ocupado.
- Espacio potencialmente recuperable.
- Versiones que se perderían.
- Advertencias explicadas.

Limita las operaciones de mantenimiento a entornos desechables o modelos simulados.

Conserva la política de retención del piloto.

Mejora la comparativa técnica entre:

- DuckLake.
- Apache Iceberg.
- Delta Lake.
- Apache Hudi.

Compara tecnologías equivalentes según:

- Metadatos.
- Publicación de cambios.
- Lectura.
- Escritura.
- Evolución del esquema.
- Recuperación histórica.
- Operaciones de mantenimiento.
- Costes y limitaciones.

Mantén separada la comparación de motores de consulta y bases de datos del catálogo.

#### FASE 7. Revisión de cambios concurrentes

Integra F7 y M7 como una experiencia opcional dentro del recorrido educativo, pero inclúyela en la implementación solicitada.

Construye una simulación conceptual basada en las prácticas de los documentos.

Utiliza asignaciones ficticias de puertas.

Implementa:

- F7. Una vista previa completa.
- M7. Resolver una edición concurrente.

Permite comparar:

- Estado inicial.
- Propuesta.
- Estado actual.
- Conflicto.
- Decisión.
- Resultado.
- Informe publicado anteriormente.

Incluye un ejemplo donde dos propuestas tengan una cobertura del 100 % y una de ellas contenga un valor incorrecto.

Representa los cambios por celda y su procedencia.

Explica la diferencia entre:

- Snapshot.
- Rama de datos.
- Transacción.
- Propuesta.
- Revisión.
- Publicación.
- Exportación.

Identifica explícitamente el comportamiento conceptual inspirado en QoD.

Evita atribuir a DuckLake o DuckDB-Wasm funcionalidades de autorización, ramas o aprobación que correspondan a servicios externos.

### 14. Diseño de las 16 prácticas

Implementa las dieciséis prácticas descritas en:

docs/practicas-duckdb-ducklake.md

Respeta sus datos, respuestas, condiciones y variantes de contraste.

Cada práctica debe presentar una estructura coherente:

1. Pregunta o problema.
2. Nivel de dificultad.
3. Tiempo orientativo.
4. Concepto que se va a aprender.
5. Procedencia de los datos.
6. Datos de partida visibles.
7. Ejemplo resuelto.
8. Explicación visual.
9. Predicción del usuario.
10. Ejercicio interactivo.
11. Resultado.
12. Interpretación.
13. Variante de comprobación.
14. Pistas opcionales.
15. Solución razonada.
16. Posibilidad de restaurar.
17. Siguiente paso recomendado.

Adapta la composición a cada ejercicio para evitar que todos parezcan formularios idénticos.

Utiliza dificultad Fácil y Media.

Los ejercicios fáciles deben favorecer la intuición y la comprensión.

Los ejercicios medios deben exigir aplicar el concepto, detectar errores o tomar decisiones.

Permite acceder directamente al nivel medio cuando el usuario tenga conocimientos suficientes.

### 15. Visualizaciones dinámicas

Utiliza la representación más adecuada para cada problema.

Considera:

- Diagramas de flujo.
- Diagramas de relaciones.
- Líneas temporales.
- Barras horizontales.
- Barras divergentes.
- Barras apiladas.
- Comparaciones antes y después.
- Tablas coordinadas.
- Matrices de cambios.
- Diagramas de almacenamiento columnar.
- Exploradores de archivos.
- Representaciones de grupos de Parquet.
- Diagramas de ejecución.
- Líneas de versiones.
- Representaciones de cardinalidad.
- Simuladores de retención.
- Resaltado sincronizado de SQL y datos.

Prioriza Plotly.js para gráficos cuantitativos donde resulte apropiado.

Puedes utilizar HTML semántico, CSS y representaciones vectoriales propias para diagramas técnicos e interacciones educativas cuando resulten más adecuados.

Cada gráfico debe indicar:

- Qué representa.
- Qué unidad utiliza.
- Qué conjunto de datos emplea.
- Qué periodo cubre.
- Qué se ha seleccionado.
- Qué significa el resultado.

Proporciona una alternativa tabular accesible para las visualizaciones cuantitativas.

Las animaciones deben ayudar a entender una transformación.

Ejemplos:

- Las filas descartadas por WHERE pierden protagonismo.
- Las columnas seleccionadas por SELECT se destacan.
- Una unión muestra cómo se multiplica una fila.
- Una corrección mantiene visible el registro anterior en la versión histórica.
- Una compactación reorganiza los archivos conservando las filas lógicas.
- Un filtro permite identificar los grupos incompatibles con la consulta.

Respeta prefers-reduced-motion.

### 16. Rendimiento y arquitectura técnica

Conserva la arquitectura estática del proyecto y su objetivo de coste de 0 €/mes.

Mantén el stack existente:

- Python.
- uv.
- DuckDB nativo.
- DuckLake.
- SQL.
- Parquet.
- TypeScript.
- Vite.
- Plotly.js.
- DuckDB-Wasm.
- Web Workers.
- GitHub Pages.

Prioriza la reutilización de componentes, módulos, consultas y estilos actuales.

Evita incorporar frameworks, servicios externos o dependencias adicionales cuando la implementación existente permita resolver el problema.

Mantén:

- La base /flight-anatomy/.
- La carga diferida de recursos pesados.
- La ejecución SQL en el worker.
- Los contratos públicos existentes.
- La integridad de los manifiestos.
- La verificación de hashes.
- La trazabilidad de los snapshots.
- La separación entre datos publicados y temporales.
- El aislamiento entre ejercicios.
- La recuperación de borradores.
- La compatibilidad con los enlaces existentes.

Revisa especialmente:

- Respuestas asíncronas que lleguen fuera de orden.
- Cambios rápidos de filtros.
- Cambio de mes.
- Estados de carga.
- Errores de descarga.
- Ausencia de archivos opcionales.
- Errores de integridad.
- Recursos que se cargan varias veces.
- Inicialización innecesaria de motores.
- Consumo de memoria.
- Tamaño de los recursos.
- Tiempo hasta la primera interacción.
- Persistencia del estado existente.

Si modificas la estructura de almacenamiento de los ejercicios o sus identificadores, implementa una migración compatible con los borradores y el progreso anteriores.

### 17. Rigor de ingeniería de datos

Respeta estrictamente las reglas de docs/architecture.md y AGENTS.md.

Conserva:

- Ventanas mensuales semiabiertas.
- Fecha local BTS.
- Ruta dirigida.
- Cuatro relojes operativos.
- Normalización UTC.
- Intercambio en microsegundos enteros.
- Validación temporal.
- Estados explícitos de evidencia insuficiente.
- Reprocesamiento por ventana.
- Idempotencia.
- Transacciones.
- Rollback.
- Integridad referencial.
- Snapshots fijos para exportaciones.
- Atribución y licencias.

Nunca inventes observaciones, horarios, posiciones, mediciones, estadísticas de rendimiento ni resultados de consultas.

Los datos sintéticos deben estar identificados como tales.

Si una demostración requiere una captura nativa, genera una captura reproducible.

Si una funcionalidad requiere una infraestructura incompatible con GitHub Pages, implementa una simulación pedagógica claramente identificada cuando esté contemplada en el diseño.

Documenta las limitaciones reales que encuentres.

### 18. Accesibilidad y responsive

Comprueba la experiencia como mínimo en los siguientes escenarios:

- Móvil de 390 px.
- Tablet.
- Escritorio.
- Pantallas anchas.
- Tema claro.
- Tema oscuro.
- Navegación exclusivamente por teclado.
- Movimiento reducido.

Garantiza:

- Contraste suficiente.
- Foco visible.
- Orden lógico de navegación.
- Etiquetas comprensibles.
- HTML semántico.
- Gráficos interpretables sin depender del color.
- Navegación por teclado en controles y selecciones.
- Mensajes de error comprensibles.
- Anuncios accesibles de resultados.
- Botones y controles adecuados para pantallas táctiles.
- Tablas legibles en móvil.
- Ausencia de desbordamientos horizontales de página.

Cuida especialmente los editores SQL, gráficos y diagramas técnicos en móvil.

### 19. Metodología de trabajo

Trabaja en las siguientes etapas.

#### Etapa A. Auditoría inicial

Antes de modificar el frontend:

1. Ejecuta la aplicación actual en local.
2. Recorre todas las páginas.
3. Examina el comportamiento en móvil y escritorio.
4. Identifica los componentes existentes.
5. Revisa todos los acordeones y desplegables.
6. Identifica los contenidos repetidos.
7. Localiza los puntos donde se pierde el contexto.
8. Revisa los datos reales y ficticios.
9. Comprueba la arquitectura y los contratos.
10. Detecta posibles errores funcionales y visuales relevantes.
11. Obtén capturas de referencia cuando resulte útil.

Presenta un diagnóstico breve y continúa con el diseño.

#### Etapa B. Diseño

Define antes de implementar:

- Arquitectura de información.
- Recorrido junior.
- Recorrido profesional.
- Jerarquía de contenidos.
- Sistema visual.
- Componentes reutilizables.
- Diseño de las interacciones.
- Estrategia responsive.
- Política de contenido visible y opcional.
- Integración de las dieciséis prácticas.

Revisa el diseño frente a los documentos y las características reales del proyecto.

#### Etapa C. Implementación

Implementa progresivamente las siete fases.

Divide el trabajo en cambios coherentes y verificables.

Prioriza la funcionalidad completa de cada experiencia.

Evita dejar componentes provisionales, botones sin funcionamiento, datos de relleno o gráficos desconectados de los datos.

#### Etapa D. Revisión visual

Después de cada fase:

1. Abre la aplicación real en el navegador.
2. Comprueba escritorio y móvil.
3. Revisa las capturas.
4. Comprueba las interacciones.
5. Valida la lectura y la jerarquía visual.
6. Identifica problemas de diseño.
7. Corrige los problemas encontrados.
8. Vuelve a verificar.

Actúa como un diseñador crítico con tu propio trabajo.

Una compilación correcta por sí sola resulta insuficiente para considerar terminada una fase de diseño.

#### Etapa E. Validación final

Recorre la web completa utilizando los flujos de un usuario junior y de uno experimentado.

Comprueba que todas las prácticas sean accesibles y que las conexiones entre conceptos tengan sentido.

### 20. Pruebas obligatorias

Ejecuta las comprobaciones definidas por el repositorio y las que resulten necesarias para validar los cambios.

Incluye:

- Pruebas Python existentes mediante uv.
- npm --prefix web run check:data
- npm --prefix web run build
- git diff --check

Si modificas SQL de la web o archivos exportados, comprueba la paridad entre DuckDB nativo y DuckDB-Wasm utilizando los mismos datos.

Verifica especialmente:

- Las dos operaciones DL752.
- Sus ocho hitos.
- Las seis duraciones principales.
- Las observaciones METAR.
- Las subfases ADS-B.
- La suma de subfases en microsegundos.
- Los 97 minutos.
- Los 92 minutos.
- Los 49 minutos.
- La diferencia entre 472 y 118 minutos.
- Los escenarios de datos insuficientes.
- Duplicados y conflictos.
- Reejecución.
- Rollback.
- Recuperación de borradores.
- Enlaces directos.
- Cambio de tema.
- Cambio de mes.
- Funcionamiento bajo la base de GitHub Pages.

Añade pruebas específicas cuando sean necesarias para cubrir regresiones que las pruebas actuales no detecten.

### 21. Criterios de calidad y aceptación

Considera completado el rediseño cuando se cumplan estas condiciones:

1. Una persona puede entender de dónde salen los datos del vuelo.
2. Puede reconstruir los 105 minutos utilizando dos relojes.
3. Puede explicar la diferencia de 97 minutos.
4. Distingue duración de retraso.
5. Distingue datos reales de ficticios.
6. Distingue capturas, simulaciones y consultas en vivo.
7. Comprende las funciones de DuckDB, DuckDB-Wasm, DuckLake y Parquet.
8. Puede seguir una cifra desde el origen hasta el gráfico.
9. Puede resolver las prácticas fáciles sin conocimientos previos especializados.
10. Puede profundizar en las prácticas medias.
11. Puede investigar una versión histórica.
12. Comprende el problema de la multiplicación de filas.
13. Puede interpretar las limitaciones de la evidencia.
14. Puede navegar por el contenido esencial sin abrir acordeones.
15. Puede utilizar la aplicación mediante teclado.
16. Puede completar el recorrido desde un móvil.
17. Puede recuperar su progreso.
18. La web mantiene la calidad e integridad de los datos.
19. Las siete fases están implementadas y verificadas.
20. Las dieciséis prácticas están integradas y operativas.

Distingue las comprobaciones técnicas realizadas por ti de las pruebas de comprensión que requieran participantes humanos.

### 22. Actualización de documentación

Actualiza la documentación relevante para reflejar el producto finalmente implementado.

En particular:

- docs/plan-aprendizaje-duckdb-ducklake.md
- docs/practicas-duckdb-ducklake.md
- docs/analisis-fuentes-duckdb-ducklake.md
- docs/architecture.md, si cambian decisiones de arquitectura.
- PRODUCT.md, si cambian los recorridos o el comportamiento del producto.
- README.md, si cambian los procedimientos de ejecución o uso.

Conserva el contenido útil existente.

Diferencia claramente:

- Funcionalidades implementadas.
- Funcionalidades verificadas.
- Simulaciones.
- Capturas reproducibles.
- Limitaciones.
- Trabajo pendiente real.

### 23. Forma de ejecución y autonomía

Esta es una tarea de implementación integral.

Tienes autorización para analizar, diseñar, modificar el código local, reorganizar componentes, mejorar estilos, implementar las prácticas, ejecutar pruebas y corregir los problemas encontrados dentro del alcance descrito.

Puedes utilizar agentes especializados en paralelo para tareas independientes, coordinando sus cambios y evitando conflictos entre archivos.

Comparte avances breves al completar cada etapa o descubrir una decisión relevante.

Mantén una lista de progreso de las siete fases y las dieciséis prácticas.

Continúa de forma autónoma hasta completar el alcance.

No limites tu respuesta a un análisis, una propuesta, una lista de recomendaciones o un prototipo parcial.

Evita solicitar confirmación para decisiones rutinarias de diseño o implementación.

Si encuentras un bloqueo técnico, investiga alternativas compatibles con el proyecto y continúa con las tareas independientes.

Respeta los cambios previos del usuario.

Mantén los cambios en la rama de trabajo y evita cualquier publicación o modificación del repositorio remoto sin autorización expresa.

### 24. Entrega final

Al terminar, proporciona un informe en español que incluya:

1. Resumen ejecutivo del rediseño.
2. Problemas encontrados y soluciones aplicadas.
3. Estado de cada una de las siete fases.
4. Estado de cada una de las dieciséis prácticas.
5. Cambios realizados por página.
6. Mejoras de navegación y experiencia de usuario.
7. Mejoras de accesibilidad y responsive.
8. Mejoras de visualización de datos.
9. Decisiones de ingeniería y arquitectura.
10. Componentes creados o reutilizados.
11. Archivos modificados.
12. Pruebas ejecutadas y resultados.
13. Capturas representativas de escritorio y móvil.
14. Limitaciones reales y evidencia pendiente.
15. URL local para revisar el resultado.
16. Estado de Git y rama de trabajo.

Incluye una tabla resumen con las fases completadas, las comprobaciones realizadas y cualquier trabajo pendiente.

### Resultado esperado

Quiero que Anatomía de un vuelo sea una experiencia en la que alguien entre por curiosidad para descubrir qué ocurrió con dos aviones y termine entendiendo cómo funciona un proyecto moderno de ingeniería de datos.

Debe ser visualmente atractivo, técnicamente riguroso, educativo, interactivo y fácil de recorrer.

Cada concepto debe tener una explicación clara.
Cada ejemplo debe tener una procedencia identificable.
Cada gráfico debe responder una pregunta.
Cada interacción debe ayudar a comprender algo.
Cada conclusión debe poder justificarse con evidencia.

Empieza revisando el repositorio, los tres documentos principales y la web actual. Después ejecuta el rediseño completo siguiendo las fases descritas.
