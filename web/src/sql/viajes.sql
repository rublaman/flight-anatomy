CREATE OR REPLACE TEMP VIEW viajes AS
SELECT v.aerolinea || v.numero AS vuelo, day(v.dof)::INTEGER AS dia,
       make_timestamp(max(h.instante_utc_us) FILTER (WHERE h.tipo_hito = 'salida_puerta')) AS salida,
       make_timestamp(max(h.instante_utc_us) FILTER (WHERE h.tipo_hito = 'despegue')) AS despegue,
       make_timestamp(max(h.instante_utc_us) FILTER (WHERE h.tipo_hito = 'aterrizaje')) AS aterrizaje,
       make_timestamp(max(h.instante_utc_us) FILTER (WHERE h.tipo_hito = 'llegada_puerta')) AS llegada
FROM read_parquet('vuelos.parquet') AS v
JOIN read_parquet('hitos.parquet') AS h USING (id_vuelo)
WHERE v.estado_operacion = 'completado' AND h.estado = 'ok'
  AND v.estado_tierra_salida = 'ok' AND v.estado_aire = 'ok' AND v.estado_tierra_llegada = 'ok'
GROUP BY v.id_vuelo, v.aerolinea, v.numero, v.dof
HAVING count(DISTINCT h.tipo_hito) = 4;
