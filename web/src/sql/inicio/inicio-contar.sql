SELECT COUNT(*) AS previstas,
       COUNT(tierra_salida_us) AS con_tiempo_en_jfk
FROM 'vuelos.parquet';
