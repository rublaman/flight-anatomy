SELECT dof::VARCHAR AS fecha,
       tierra_salida_us / 60000000 AS minutos
FROM read_parquet('vuelos.parquet')
WHERE aerolinea = 'DL' AND numero = '752'
  AND dof IN (DATE '2026-09-18', DATE '2026-09-25')
ORDER BY dof;
