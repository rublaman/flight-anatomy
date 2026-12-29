SELECT
    id_vuelo, tipo_hito, campo_bts, reloj_local, aeropuerto,
    instante_utc_us::VARCHAR AS instante_utc_us, estado, id_evento,
    estado_meteo, metar_utc_us::VARCHAR AS metar_utc_us, metar,
    viento_direccion_grados, viento_kt, racha_kt, visibilidad_mi, techo_ft, fenomenos
FROM read_parquet('hitos.parquet')
WHERE id_vuelo IN (?, ?)
ORDER BY id_vuelo, CASE tipo_hito
    WHEN 'salida_puerta' THEN 1 WHEN 'despegue' THEN 2
    WHEN 'aterrizaje' THEN 3 WHEN 'llegada_puerta' THEN 4 END
