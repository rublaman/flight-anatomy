SELECT CASE
  WHEN estado_operacion <> 'completado' THEN estado_operacion
  WHEN estado_tierra_salida = 'ok' AND estado_aire = 'ok'
    AND estado_tierra_llegada = 'ok' THEN 'comparable'
  ELSE 'incompleto'
END AS grupo, count(*)::INTEGER AS filas
FROM read_parquet('vuelos.parquet')
GROUP BY grupo ORDER BY grupo;
