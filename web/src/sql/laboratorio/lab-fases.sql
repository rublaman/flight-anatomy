SELECT dia::VARCHAR AS fecha,
       strftime(make_timestamp(despegue_us), '%H:%M') AS despegue,
       (despegue_us - salida_us) // 60000000 AS salida,
       (aterrizaje_us - despegue_us) // 60000000 AS aire,
       (llegada_us - aterrizaje_us) // 60000000 AS llegada
FROM vuelos ORDER BY dia;
