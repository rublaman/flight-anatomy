WITH viajes AS (
  SELECT vuelo, dia, salida, despegue + INTERVAL 1 MINUTE AS despegue,
    aterrizaje + INTERVAL 3 MINUTE AS aterrizaje, llegada + INTERVAL 6 MINUTE AS llegada
  FROM temp.main.viajes
)
