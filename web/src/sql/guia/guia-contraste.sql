WITH vuelos(id_vuelo, dia, minutos) AS (
  VALUES ('X', 1, 13), ('Y', 2, 13)
), hitos(id_vuelo, tipo_hito, reloj_local, estado, viento_kt) AS (
  VALUES ('X', 'despegue', NULL, 'sin_hora', 9),
         ('Y', 'aterrizaje', NULL, 'sin_hora', 6)
)
