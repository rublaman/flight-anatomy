WITH vuelos AS (
  SELECT * REPLACE (CASE WHEN dia = 18 THEN llegada + INTERVAL '2 hours'
             ELSE llegada END AS llegada)
  FROM vuelos
)
