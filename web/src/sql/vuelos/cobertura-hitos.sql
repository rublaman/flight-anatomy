SELECT CASE
  WHEN estado_meteo = 'ok' THEN 'con_informe'
  WHEN estado = 'no_aplica' THEN 'no_aplica'
  WHEN estado <> 'ok' THEN 'sin_hora'
  ELSE estado_meteo
END AS grupo, count(*)::INTEGER AS filas
FROM read_parquet('hitos.parquet')
GROUP BY grupo ORDER BY grupo;
