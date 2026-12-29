WITH etiquetas AS (
  SELECT lote, try_cast(lote AS INTEGER) AS numero
  FROM read_csv('equipajes.csv', header = true, all_varchar = true)
)
SELECT lote, numero,
  count(numero) OVER (PARTITION BY numero) AS coincidencias
FROM etiquetas ORDER BY lote;
