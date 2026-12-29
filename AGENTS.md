# Instrucciones para Codex en Anatomía de un vuelo

## Trabajo en el repositorio

- Antes de editar, comprueba `git status --short --branch`. Nunca edites ni confirmes en `main`. Para tareas nuevas usa `git switch -c feature/<nombre>` o `git switch -c bugfix/<nombre>` si corriges un error. Escribe el nombre en minúsculas y separa las palabras con guiones. Continúa en la rama de la tarea si la retomas o así se solicita.
- Conserva los cambios ajenos y exclúyelos de tus commits. Incluye instrucciones, skills locales y lockfiles en la misma rama si cambian. No fusiones ni publiques sin petición expresa.
- En Windows usa PowerShell 7, Python con uv y Node.js independiente compatible con `web/package.json`. Respeta los lockfiles. Para instalar usa `uv sync --locked` o `npm --prefix web ci` según corresponda. Consulta comandos y búsqueda documental para Windows en README.md.

## Producto y web

- Consulta PRODUCT.md si cambia la experiencia. Conserva la comparación de tres fases y sus hitos entre dos vuelos reales de la misma ruta y mes. El piloto JFK → LAX incluye agosto y septiembre de 2026 y abre con los DL752 del 18 y 25 de septiembre.
- Mantén GitHub Pages estático con objetivo de 0 €/mes, DuckDB-Wasm en el worker y los recursos bajo `/flight-anatomy/`.
- Para cambios visuales, parte de los estilos y componentes existentes. Elige la composición según el objetivo. Conserva enlaces directos, acceso por teclado, fases comprensibles y estados visibles de evidencia insuficiente.
- En contenido didáctico escribe en español para quien aprende SQL y quien evalúa la ingeniería. Distingue motor, formato, catálogo y archivos, así como SQL en vivo, capturas y simulaciones. Sustenta las afirmaciones técnicas con fuentes oficiales de la versión aplicable. Distingue especificación de implementación. Para mejoras medidas indica datos, versiones, condiciones y métrica.

## Datos y contratos

- Consulta las secciones pertinentes de docs/architecture.md al tocar reglas, modelo o contrato. Actualízalas si cambian esas decisiones. Para cargas y retención consulta docs/datalake.md.
- Preserva originales por SHA-256, URL y cobertura. Mantén originales, catálogo y temporales fuera de Git. Conserva atribución a BTS, IEM y adsb.lol y ODbL 1.0 para trazas y derivados.
- Sustituye solo la ventana mensual semiabierta de fecha local BTS por ruta dirigida. Conserva todas las operaciones y su cobertura. Usa los cuatro relojes BTS con la zona de cada aeropuerto, UTC y microsegundos enteros. Distingue estimaciones ADS-B y observaciones METAR.
- Valida unicidad, referencias y recuentos antes del commit de datos. Compara reglas y exporta desde snapshots fijos. Si cambia el esquema público, versiónalo y actualiza exportador, interfaz y pruebas juntos. Antes de publicar verifica hashes y procedencia del snapshot.

## Verificación según el cambio

- Reglas o cargas → pruebas Python con casos sintéticos de límites, hitos ausentes, orden temporal, duplicados, reejecución, sustitución y rollback.
- Exportación, SQL web o actualización de motores → `npm --prefix web run check:data` sobre los mismos archivos en nativo y Wasm. Comprueba versiones efectivas y, si afecta al caso, tiempos, subfases y METAR del DL752.
- Web → `npm --prefix web run build` si afecta a la compilación. Para cambios visibles o interactivos comprueba el recorrido afectado en navegador, con teclado y en móvil. Revisa ambos temas si cambia la presentación.
- Indica qué verificaste y qué evidencia queda pendiente.

## graphify

- Para `$graphify` usa la skill local de `.agents/skills/graphify/SKILL.md`.
- Si existe `graphify-out/graph.json`, consulta primero el grafo para localizar código y relaciones con `graphify def NOMBRE`, `graphify callers NOMBRE`, `graphify outline ARCHIVO` o `graphify query "pregunta"`. Comprueba en las fuentes los resultados incompletos, especialmente en SQL.
- Tras cambiar código, actualiza el grafo local con `graphify update .`. Para instalar o actualizar Graphify con soporte para SQL, sigue los [pasos iniciales del README](README.md#ejecuta-la-web-en-local). Mantén `graphify-out/` fuera de Git.
