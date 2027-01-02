# Inicio · Aprender DuckDB y DuckLake

Implementación de P0 y P1 del [informe de Inicio](informe-home-aprendizaje.md) en `feature/informe-home-aprendizaje`. La primera acción abre el editor de SQL en vivo. El caso del DL752 sirve para comprobar los cálculos y explicar qué versión conservar. La web sigue siendo estática bajo `/flight-anatomy/`.

## Distancia al editor

Se compararon dos compilaciones locales, la de `95b77cb` antes de editar y la de esta entrega. Se usaron Windows, Node.js 26.13.1, Vite 8.4.6, Playwright 1.66.1 y Chromium 161.0.8219.4 sin interfaz gráfica. En móvil se emularon la ventana, el tacto y el modo móvil. Se mantuvo la misma combinación de idioma y tema en cada par de mediciones.

| Vista | Editor en la web del informe | Antes en local | Después en local | Alturas de pantalla en local |
|---|---:|---:|---:|---:|
| Inglés · 1280 × 720 · oscuro | 3711 px | 3687 px | **701 px** | 5,12 → 0,97 |
| Español · 1280 × 720 · claro | 3687 px | 3687 px | **701 px** | 5,12 → 0,97 |
| Inglés · 390 × 844 · oscuro | 6336 px | 6259 px | **1250 px** | 7,42 → 1,48 |
| Español · 390 × 844 · oscuro | 6136 px | 6089 px | **1250 px** | 7,21 → 1,48 |

Se midió el borde superior de `#sql-inicio` desde el principio del documento, en píxeles CSS, con las fuentes listas, el menú móvil cerrado y antes de ejecutar SQL. La primera columna numérica reproduce la referencia publicada del informe. Las alturas comparan solo las dos mediciones locales. Para repetir la medida, abre Inicio sin fragmento y ejecuta en la consola del navegador lo siguiente.

```js
await document.fonts.ready
Math.round(document.querySelector("#sql-inicio").getBoundingClientRect().top + scrollY)
```

En las dos ventanas se ven las dos tecnologías y ambas acciones de la portada. Al seguir el enlace principal quedan visibles el editor y el botón de ejecución. La práctica empieza a 528 px en escritorio y 719 px en móvil. El bloque de versiones está abierto a la lectura. El itinerario de seis destinos aparece más abajo. En español, el inicio de `#stack` pasa de 4053 a 4662 px en escritorio y de 6442 a 7996 px en móvil. La distancia mide la disposición del contenido. Queda por observar cómo afecta a la navegación.

## Capturas comparables

Se mantiene la numeración del informe para facilitar la comparación. La tabla sigue el nuevo orden de lectura. Las portadas y las vistas móviles muestran la ventana completa. Los demás recortes muestran los bloques completos a 1280 px de ancho.

| Bloque | Referencia anterior | Nueva interfaz |
|---|---|---|
| 1 · Portada en inglés | [Escritorio](informe-home/01-home-en.jpg) · [Móvil](informe-home/01-home-en-movil.jpg) | [Escritorio](home-aprendizaje/01-home-en.jpg) · [Móvil](home-aprendizaje/01-home-en-movil.jpg) |
| 1 · Portada en español | [Escritorio](informe-home/01-home-es.jpg) · [Móvil](informe-home/01-home-es-movil.jpg) | [Escritorio](home-aprendizaje/01-home-es.jpg) · [Móvil](home-aprendizaje/01-home-es-movil.jpg) |
| 6 · Práctica y versiones | [Editor](informe-home/06-sql.jpg) · [Desplegable](informe-home/09-ducklake.jpg) | [Editor y grabación](home-aprendizaje/06-sql.jpg) · [Primer salto en móvil](home-aprendizaje/06-sql-movil.jpg) · [Detalle técnico](home-aprendizaje/09-ducklake.jpg) |
| 6 · SQL ejecutado | [Propuesta escrita a mano](informe-home/10-sql-propuesto.jpg) | [Recuentos](home-aprendizaje/10-recuentos.jpg) · [Móvil](home-aprendizaje/10-recuentos-movil.jpg) · [Dos viernes](home-aprendizaje/11-viernes.jpg) · [Móvil](home-aprendizaje/11-viernes-movil.jpg) |
| 2 · Reloj | [Antes](informe-home/02-reloj.jpg) | [Comprobar el cálculo](home-aprendizaje/02-reloj.jpg) |
| 3 · Fases | [Antes](informe-home/03-fases.jpg) | [Duración y retraso](home-aprendizaje/03-fases.jpg) |
| 4 · Fuentes | [Antes](informe-home/04-fuentes.jpg) | [Qué representa cada fila](home-aprendizaje/04-fuentes.jpg) |
| 5 · Normalización | [Antes](informe-home/05-recorrido.jpg) | [De la hora local a la publicación](home-aprendizaje/05-recorrido.jpg) |
| 7 · Itinerario | [Antes](informe-home/07-ruta.jpg) | [Seis objetivos, informe y AWS opcional](home-aprendizaje/07-ruta.jpg) |
| 8 · Decisiones y pie | [Antes](informe-home/08-decisiones.jpg) | [Corrección mensual, duplicados y vuelta al editor](home-aprendizaje/08-decisiones.jpg) |

## Evidencia técnica

- **SQL en vivo.** La [primera consulta](../web/src/sql/inicio/inicio-contar.sql) cuenta 874 filas y 869 valores presentes. En esta entrega faltan las duraciones de cuatro cancelaciones y un desvío. Cero minutos sí cuentan. El [manifiesto de septiembre](../web/public/datos/manifest.json) identifica el snapshot 7 y 869 vuelos comparables. La [regla](architecture.md) exige los tres estados de fase en `ok`. Consulta las [funciones de agregación](https://duckdb.org/docs/1.4/sql/functions/aggregates) y la [lectura de Parquet](https://duckdb.org/docs/1.4/data/parquet/overview) de DuckDB 1.4.
- **Dos vuelos reales.** El filtro devuelve 13 y 105 minutos. El [CSV del reloj](../web/src/datos/piloto/dl752.csv) y el Parquet proceden de BTS. Las diferencias de +92, +7 y −2 minutos explican los 97 minutos adicionales. El horario propio del 25 explica los 49 de retraso. El METAR y las estimaciones ADS-B dejan abierta la causa de la espera.
- **Grabación independiente.** Al pasar por las versiones 1 → 2 → 1 del catálogo de prueba, el despegue volvió de 01:58 a 02:18 UTC y se recuperaron los 105 minutos. La publicación de septiembre permaneció intacta. La [especificación de DuckLake 1.1](https://ducklake.select/docs/stable/specification/introduction) describe el formato. La [extensión de DuckDB](https://ducklake.select/docs/stable/duckdb/introduction) permite [consultar snapshots conservados](https://ducklake.select/docs/stable/duckdb/usage/time_travel).
- **Simulaciones.** El escenario de Arquitectura aplica los [límites de la versión preliminar de Athena con DuckDB](https://docs.aws.amazon.com/athena/latest/ug/duckdb-functions.html). Se exportan las filas visibles y se compara la ruta de S3 con una tabla en [AWS Glue Data Catalog](https://docs.aws.amazon.com/athena/latest/ug/data-sources-glue.html). La estimación de [cómputo en DPU](https://docs.aws.amazon.com/athena/latest/ug/duckdb-usage-and-costs.html) usa parámetros ilustrativos. No se ejecutaron servicios de AWS ni se observaron costes.

## Verificación

| Comprobación | Resultado |
|---|---|
| `npm --prefix web run build` | TypeScript y Vite completados. Se mantiene el aviso por el tamaño de Plotly, también presente antes de los cambios. |
| `npm --prefix web run check:data` | Paridad en agosto y septiembre con los mismos archivos verificados por SHA-256. DuckDB nativo 2.0.1 y DuckDB-Wasm 1.32.0 con motor 1.4.3 en las variantes MVP y EH. Se comprobaron los recuentos, el par, las fases, las subfases y METAR. |
| `npm --prefix web run check:browser` | Pasaron las diez suites. El [recorrido](../web/tests/revisar-recorrido.cjs) cubre el salto al editor, la carga bajo demanda, las cuatro consultas, la edición, errores, foco, restauración, borradores y vuelta desde el reloj. |
| Navegación adicional en Chromium | Las dos ventanas, los dos idiomas y ambos temas superaron la comprobación de los seis fragmentos de Inicio. Se abrieron los 26 destinos internos distintos del contenido estático de Inicio en español. |
| Comparador y reto | Se comprobaron los dos selectores con 874 operaciones en septiembre y 916 en agosto. Se cambió de pareja en agosto. Se completaron las cuatro partes del reto con los AA171 del 1 y 2 de septiembre y se verificó que el TXT descargado coincidía con el informe visible. |

## Pendiente con lectores

Los cambios observados acreditan visibilidad, navegación y resultados reproducibles en este entorno. Falta medir comprensión en cinco segundos, primera acción sin ayuda, distinción entre motor, archivo, catálogo y simulación, y transferencia al cierre de ventas. Las hipótesis P2 del [informe](informe-home-aprendizaje.md) quedan para esas sesiones. También faltan pruebas con lectores de pantalla y dispositivos físicos.
