WITH dl752 AS (
  SELECT dof, tierra_salida_us
  FROM read_parquet('vuelos.parquet')
  WHERE aerolinea = 'DL' AND numero = '752'
)
SELECT v.dof::VARCHAR AS fecha, v.tierra_salida_us,
       p.dof::VARCHAR AS anterior
FROM dl752 v ASOF LEFT JOIN dl752 p ON v.dof > p.dof
WHERE v.dof IN (DATE '2026-09-18', DATE '2026-09-25')
ORDER BY v.dof;
