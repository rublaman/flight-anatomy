SELECT dof::VARCHAR AS fecha, tierra_salida_us, aire_us, tierra_llegada_us
FROM read_parquet('vuelos.parquet')
WHERE aerolinea = 'DL' AND numero = '752'
  AND dof IN (DATE '2026-09-18', DATE '2026-09-25')
ORDER BY dof;
