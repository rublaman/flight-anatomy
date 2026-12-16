SELECT day(v.dof) AS dia, h.reloj_local,
       h.viento_kt, h.racha_kt
FROM read_parquet('vuelos.parquet') AS v
JOIN read_parquet('hitos.parquet') AS h
  USING (id_vuelo)
WHERE v.aerolinea = 'DL' AND v.numero = '752'
  AND v.dof IN (DATE '2026-09-18', DATE '2026-09-25')
  AND h.tipo_hito = 'despegue'
ORDER BY v.dof;
