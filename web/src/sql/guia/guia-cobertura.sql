SELECT estado_operacion AS estado,
       count(*) AS vuelos,
       count(tierra_salida_us) AS con_duracion
FROM read_parquet('vuelos.parquet')
GROUP BY estado_operacion
ORDER BY estado_operacion;
