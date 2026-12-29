SELECT v.id_vuelo, v.dia, v.minutos,
       h.tipo_hito, h.reloj_local, h.estado, h.viento_kt
FROM vuelos v
JOIN hitos h ON v.id_vuelo = h.id_vuelo
ORDER BY v.dia, CASE h.tipo_hito
  WHEN 'salida_puerta' THEN 1 WHEN 'despegue' THEN 2
  WHEN 'aterrizaje' THEN 3 ELSE 4 END
