SELECT v.id_vuelo, v.minutos,
       h.tipo_hito, h.viento_kt
FROM vuelos v
JOIN hitos h ON v.id_vuelo = h.id_vuelo
ORDER BY v.id_vuelo, h.tipo_hito
