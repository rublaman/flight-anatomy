# Hoja de ruta de DuckDB, DuckLake y Athena

**30 de diciembre de 2026 · 17 propuestas en 5 fases.** Todas las ampliaciones están pendientes. El [informe de investigación](informe-duckdb-ducklake-athena.md) contiene el SQL, las fuentes y los resultados de los ensayos locales.

**Primera entrega recomendada.** Seguir los dos DL752 desde la consulta hasta las filas que justifican los 97 minutos de diferencia. A continuación, mostrar cómo una corrección cambia el informe y qué archivo se puede publicar con confianza. Las dos primeras fases se pueden completar sin cuenta de AWS.

| Fase | Pregunta que debe resolver el lector | Entrega | Prioridad |
|---|---|---|---|
| 1 · DuckDB | ¿Cómo llega el motor de 874 operaciones a dos vuelos? | Plan y perfil de una misma consulta | Alta |
| 2 · DuckLake | ¿Por qué una corrección puede dar tres totales? | Explorador de versiones, archivos y cambios | Alta |
| 3 · Ingeniería de datos | ¿Qué pasa si el siguiente lote cambia o se contradice? | Ensayos de carga, auditoría y mantenimiento | Media |
| 4 · Athena | ¿Dónde se ejecuta la consulta y qué se factura? | Simulador gratuito, calculadora y prueba opcional | Alta para el simulador |
| 5 · Arquitecturas avanzadas | ¿Qué ganamos al cambiar la arquitectura? | Tres experimentos independientes | Exploratoria |

El orden sigue el aprendizaje. El simulador de la fase 4 puede adelantarse al terminar la fase 2. El esfuerzo es relativo. **Bajo** indica que basta ampliar una práctica o captura, **medio** requiere una interacción o un ensayo nuevo y **alto** implica probar otra integración.

## Fase 1 · Entender el motor

Ampliar el [caso DL752](../web/caso/index.html) y la [guía técnica](../web/tecnologia/index.html) con el [taller 2 del informe](informe-duckdb-ducklake-athena.md#taller-2--lo-que-estima-el-motor-y-lo-que-ocurrió--10-minutos). Mantener la consulta del alumno visible mientras cambia la representación.

| Entrega | Qué se añade | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 1.1 · Optimizador | Alternar SQL original, reescritura de `EXPLAIN (SQL)` y plan físico. Destacar filtros y columnas al seleccionar un paso. | Ambas consultas devuelven los mismos dos viajes y duraciones en nativo. En la web, quitar el filtro de fechas devuelve 30 DL752 en septiembre y restaurarlo deja 2. | Medio |
| 1.2 · Perfilador | Superponer las filas estimadas y observadas por operador. Mostrar el tiempo y los grupos de Parquet examinados en la captura. | Distinguir las 30 filas que entrega la lectura de las 2 que pasan el filtro de fechas. Las 34 estimadas pertenecen a la captura de 2.0.1. El ejercicio acepta otras estimaciones al cambiar de versión. | Medio |

**Comprobación de salida.** El lector reconstruye +92 minutos antes de despegar, +7 en el aire y −2 tras aterrizar. Explica por qué +97 mide la diferencia de duración entre los viajes del 18 y el 25 de septiembre. La evidencia meteorológica por sí sola no determina la causa.

## Fase 2 · Reconstruir una versión

Ampliar F4 y M4 del [Laboratorio](../web/laboratorio/index.html) y conectar su historial con el inventario de [Arquitectura](../web/arquitectura/index.html). Usar el catálogo ficticio del [taller 1](informe-duckdb-ducklake-athena.md#taller-1--qué-cambió-y-qué-publicarías--15-minutos) para el cálculo. Cada captura conserva su propio identificador de catálogo y versión.

| Entrega | Qué se añade | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 2.1 · Explorador | Seleccionar versión, tabla y fila. Iluminar su archivo de datos y el registro que deja de hacerla visible. | El lector sigue el ID 1 desde los 10 minutos originales hasta los 14 corregidos y localiza qué versión respalda cada valor. | Medio |
| 2.2 · Lectura de Parquet | Alternar informe original, informe corregido y suma directa de los archivos del ensayo. | Reproducir 16, 20 y 30 minutos. Identificar el doble conteo y elegir la exportación correcta para el informe actual. | Bajo |
| 2.3 · Cambios incrementales | Mostrar altas, bajas y valores anteriores y posteriores de una actualización mediante `table_changes`. Permitir repetir el lote. | Aplicar el cambio una vez da 20. Repetirlo conserva 20. Contrastar con la lectura completa de la versión y avisar si falta historial. | Medio |

**Comprobación de salida.** El lector explica qué información aporta el catálogo y elige un Parquet exportado de un snapshot fijo para compartirlo. En el piloto real identifica septiembre con el snapshot 7 y agosto con el 13.

## Fase 3 · Practicar ingeniería de datos

Partir de Cargar un lote, F6/M6 y F7/M7. Usar datos ficticios y catálogos temporales para las escrituras. Conservar las [reglas de carga y retención](datalake.md#5-retención-y-reglas-de-sustitución) del piloto.

| Entrega | Qué se añade | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 3.1 · `VARIANT` | Inspeccionar avisos ficticios con campos opcionales, extraer los campos estables y validar los tipos. | Distinguir cero, ausencia y valor inválido. Conservar el aviso original y separar los rechazos. | Bajo |
| 3.2 · Auditoría | En DuckDB nativo, revisar duplicados antes de `MERGE` y registrar correcciones con un trigger. | Invertir dos avisos contradictorios mantiene el rechazo. Una corrección válida registra el antes y el después. Una reversión deshace ambas escrituras. | Bajo |
| 3.3 · Evolución de esquema | Añadir una columna meteorológica opcional en una copia de DuckLake y comparar esquemas por versión. | Recuperar el informe anterior y distinguir los datos ausentes de los observados. El contrato público sigue intacto. | Medio |
| 3.4 · Compactación | Comparar en una copia los archivos y filas antes y después de compactar. Separar compactación, expiración y limpieza. | Las filas visibles coinciden por clave y valor. Se recupera el informe del snapshot conservado y se explica qué archivos siguen referenciados. | Medio |
| 3.5 · Concurrencia | Ampliar la simulación de puertas con dos editores que parten de la misma versión. | Ante dos cambios incompatibles, detectar el conflicto y permitir revisar, reintentar o cancelar sin perder la primera corrección. | Medio |
| 3.6 · Vuelos similares | Probar `NEAREST JOIN` en nativo con una distancia basada en las tres duraciones. Mostrar la contribución de cada fase. | Excluir el propio vuelo y los casos incompletos, mantener ruta y mes, resolver empates de forma reproducible y explicar el orden obtenido. | Medio |

## Fase 4 · Del portátil a Athena

Partir de la exportación de la fase 2. El [taller 3](informe-duckdb-ducklake-athena.md#taller-3--el-mismo-informe-en-athena--15-minutos) recoge los límites de la preview y las fuentes de AWS. Revisarlos al preparar la práctica. La experiencia pública seguirá funcionando sin cuenta ni credenciales.

| Entrega | Qué se añade | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 4.1 · Simulador | Elegir navegador, cliente local o Athena. Alternar catálogo DuckLake, ruta S3 y tabla de Glue. Resaltar dónde se filtran y transfieren los datos. | Distinguir ejecución local, remota y distribuida. Explicar por qué la preview documentada requiere exportar el snapshot y por qué registrar una tabla no garantiza varios nodos. | Medio |
| 4.2 · Calculadora | Introducir consumo en DPU·ms, tarifa regional y frecuencia. Separar cómputo, almacenamiento y solicitudes. | Con 8 000 DPU·ms y 0,35 USD por DPU·h, obtener unos 0,00078 USD por ejecución. Etiquetar la estimación y distinguirla del pico de DPU. | Bajo |
| 4.3 · Laboratorio real opcional | Con presupuesto acordado, probar el mismo Parquet en S3 y mediante Glue. Registrar región, motor, hash, consulta y consumo. | Verificar 874 operaciones y 869 mediciones por fase en septiembre, más las dos filas exactas del DL752. Documentar diferencias y retirar los recursos de prueba. | Alto |

## Fase 5 · Evaluar otras arquitecturas

Cada experimento termina con la decisión de adoptar, aplazar o descartar la alternativa y con la evidencia que la justifica. Ninguno condiciona la publicación en Pages.

| Entrega | Qué se compara | Criterio de aceptación | Esfuerzo |
|---|---|---|---|
| 5.1 · Frozen DuckLake | Catálogo público aislado de solo lectura frente a manifiesto y Parquet actuales. | Verificar compatibilidad con Wasm y lecturas HTTP por rango. Si funcionan, contrastar paridad, bytes, solicitudes y mediana de cinco cargas en frío con el mismo dispositivo y consulta. | Alto |
| 5.2 · Quack | Agregación local frente a una consulta a un servidor de ensayo en el equipo. | Dos clientes obtienen el mismo resultado. Identificar dónde se ejecuta la agregación, medir la transferencia y cerrar el servidor. | Alto |
| 5.3 · dbt-duckdb | Modelos de preparación, hitos y duraciones sobre una copia aislada de la entrega. | Mostrar dependencias, detectar una clave repetida y un hito huérfano, y reproducir los resultados de ambos meses tras reejecutar. | Alto |

## Cómo cerrar cada entrega

- **Aprendizaje.** Pedir una predicción, permitir la comprobación y pedir una explicación. Ofrecer una pista y restaurar solo el ejercicio actual. Mantener las cuatro partes del reto final.
- **Evidencia.** Identificar SQL en vivo, captura nativa, simulación o ensayo externo. Registrar versión, consulta y datos de cada captura. Un cambio de filtro sin captura equivalente debe indicarse. Los tiempos dependen del entorno.
- **Datos.** Para cambios de SQL web, exportaciones o motor, ejecutar `npm --prefix web run check:data`. Para cargas y reglas, cubrir límites, ausencias, duplicados, orden temporal, reejecución, sustitución y reversión con las [pruebas Python](../tests/).
- **Web.** Si afecta a la compilación, ejecutar `npm --prefix web run build`. En cambios interactivos comprobar enlaces directos, teclado, móvil, español e inglés, ambos temas y restauración. Conservar el worker de DuckDB-Wasm y las rutas bajo `/flight-anatomy/`.
- **Seguimiento.** Al terminar una propuesta, añadir junto a su número la revisión, el enlace al ejercicio o ensayo y el resultado de la comprobación. Revisar versiones y fuentes al actualizar el [informe](informe-duckdb-ducklake-athena.md#lecturas-prácticas-adicionales--30-de-diciembre-de-2026).
