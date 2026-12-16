# Anatomía de un vuelo

## Propósito y usuarios
Portfolio de ingeniería de datos. Una persona que empieza puede pasar de tres filas a justificar dos viajes reales. Quien evalúa la parte técnica puede revisar cómo se obtienen, versionan, exportan y consultan los datos.

## Plataforma y límites
Web estática con TypeScript, Vite, DuckDB-Wasm y Plotly. Python, SQL, DuckDB y DuckLake preparan los datos fuera del navegador. Se conservan las ventanas, licencias y reglas de AGENTS.md y docs/architecture.md. Las prácticas distinguen la publicación, la copia temporal y las grabaciones. Mantener el acceso por teclado y la lectura en móvil.

## Recorrido
Inicio, Desde cero, DuckDB y DuckLake, Caso DL752, Arquitectura, Laboratorio y Reto final. La portada, el menú y los enlaces entre páginas siguen ese orden. Las páginas interiores tienen un índice de capítulos. El caso reúne los seis pasos en una página continua. Su índice se genera a partir de las secciones y destaca la que se está leyendo. El laboratorio ofrece SQL libre y prácticas independientes.

La portada sincroniza las salidas del DL752 y permite ir directamente al caso. Desde cero parte de tres filas ficticias. La guía técnica explica cómo DuckDB ejecuta una consulta y cómo DuckLake publica y reconstruye versiones. Compara los formatos de tabla y, por separado, los motores de consulta. La tienda y los vuelos sirven para poner a prueba esos conceptos. El proyecto usa DuckDB local como catálogo. PostgreSQL y SQLite se presentan como alternativas.
