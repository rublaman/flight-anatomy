SELECT v.id_vuelo, v.minutos,
       h.tipo_hito, h.viento_kt
FROM vuelos v
LEFT JOIN hitos h ON v.id_vuelo = h.id_vuelo
  AND h.tipo_hito = 'despegue'
ORDER BY v.id_vuelo
