WITH primero AS (
  SELECT 'A' AS archivo, * FROM 'salidas.csv'
), segundo AS (
  SELECT 'B' AS archivo, * FROM (VALUES
    (3, '2026-09', 'DL752', 6),
    (1, '2026-09', 'DL752', 14)
  ) AS envio(id, mes, vuelo, minutos)
), candidatos AS (
  SELECT * FROM primero
  UNION ALL
  SELECT * FROM segundo
)
SELECT id,
  max(minutos) FILTER (archivo = 'A') AS a,
  max(minutos) FILTER (archivo = 'B') AS b,
  count(*) AS filas,
  count(DISTINCT (mes, vuelo, minutos)) AS variantes
FROM candidatos
GROUP BY id
ORDER BY id;
