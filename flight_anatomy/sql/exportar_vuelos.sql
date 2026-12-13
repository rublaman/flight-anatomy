SELECT v.id_vuelo, v.dof, v.origen, v.destino, v.aerolinea, v.numero, v.matricula,
    v.programada, v.estado_operacion, v.retraso_salida_min, v.retraso_llegada_min,
    v.retraso_nas_min, v.retraso_meteo_min, v.retraso_aerolinea_min, v.retraso_avion_anterior_min,
    v.primera_salida_puerta_local, v.tiempo_adicional_tierra_min, v.mayor_tramo_adicional_tierra_min,
    v.total_reportado_min, d.tierra_salida_us, d.estado_tierra_salida, d.aire_us, d.estado_aire,
    d.tierra_llegada_us, d.estado_tierra_llegada
FROM lote_vuelos v JOIN (
    SELECT id_vuelo, id_lote,
        max(duracion_us) FILTER (WHERE fase = 'tierra_salida') AS tierra_salida_us,
        max(estado) FILTER (WHERE fase = 'tierra_salida') AS estado_tierra_salida,
        max(duracion_us) FILTER (WHERE fase = 'aire') AS aire_us,
        max(estado) FILTER (WHERE fase = 'aire') AS estado_aire,
        max(duracion_us) FILTER (WHERE fase = 'tierra_llegada') AS tierra_llegada_us,
        max(estado) FILTER (WHERE fase = 'tierra_llegada') AS estado_tierra_llegada
    FROM lote_duraciones GROUP BY id_vuelo, id_lote
) d USING (id_vuelo, id_lote)
ORDER BY v.id_vuelo
