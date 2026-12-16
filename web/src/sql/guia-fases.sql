SELECT day(dof) AS dia,
       tierra_salida_us / 60000000 AS salida,
       aire_us / 60000000 AS aire,
       tierra_llegada_us / 60000000 AS llegada,
       total_reportado_min AS total,
       retraso_llegada_min AS retraso
FROM read_parquet('vuelos.parquet')
WHERE aerolinea = 'DL' AND numero = '752'
  AND dof IN (DATE '2026-09-18', DATE '2026-09-25')
ORDER BY dof;
