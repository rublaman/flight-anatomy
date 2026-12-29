SELECT
    id_vuelo, dof::VARCHAR AS dof, origen, aerolinea, numero, matricula, programada, estado_operacion,
    retraso_salida_min, retraso_llegada_min, retraso_nas_min, retraso_meteo_min,
    retraso_aerolinea_min, retraso_avion_anterior_min, primera_salida_puerta_local,
    tiempo_adicional_tierra_min, mayor_tramo_adicional_tierra_min, total_reportado_min,
    tierra_salida_us::VARCHAR AS tierra_salida_us, estado_tierra_salida,
    aire_us::VARCHAR AS aire_us, estado_aire,
    tierra_llegada_us::VARCHAR AS tierra_llegada_us, estado_tierra_llegada
FROM read_parquet('vuelos.parquet')
ORDER BY dof, programada, aerolinea, numero, id_vuelo
