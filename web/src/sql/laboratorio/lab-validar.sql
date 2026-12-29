SELECT count(*) = 2 AND count(DISTINCT dia) = 2
   AND count(*) FILTER (WHERE salida_us <= despegue_us
       AND despegue_us <= aterrizaje_us
       AND aterrizaje_us <= llegada_us) = 2 AS valido
FROM vuelos;
