SELECT
    id_vuelo, fase, subfase, estado, duracion_us::VARCHAR AS duracion_us,
    inicio_utc_us::VARCHAR AS inicio_utc_us, fin_utc_us::VARCHAR AS fin_utc_us
FROM read_parquet('adsb.parquet')
WHERE id_vuelo IN (?, ?)
ORDER BY id_vuelo, fase, subfase
