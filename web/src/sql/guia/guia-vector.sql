SELECT day(dof) AS dia, tierra_salida_us AS microsegundos
FROM read_parquet('vuelos.parquet')
WHERE aerolinea = 'DL' AND numero = '752'
  AND dayofweek(dof) = 5
ORDER BY dof;
