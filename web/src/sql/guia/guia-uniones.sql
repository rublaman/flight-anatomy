WITH vuelos AS (
  SELECT id_vuelo, day(dof)::INTEGER AS dia,
         tierra_salida_us / 60000000 AS minutos
  FROM read_parquet('vuelos.parquet')
  WHERE aerolinea = 'DL' AND numero = '752'
    AND dof IN (DATE '2026-09-18', DATE '2026-09-25')
), hitos AS (
  SELECT id_vuelo, tipo_hito, reloj_local, estado, viento_kt
  FROM read_parquet('hitos.parquet')
)
