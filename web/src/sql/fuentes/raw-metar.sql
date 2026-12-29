SET TimeZone = 'UTC';
CREATE TEMP TABLE ejemplo_metar AS
SELECT
  regexp_replace(upper(trim(station)),
    '^K([A-Z]{3})$', '\1') AS aeropuerto,
  timezone('UTC', try_cast(valid AS TIMESTAMP))
    AS instante,
  try_cast(sknt AS DOUBLE) AS viento_kt,
  try_cast(gust AS DOUBLE) AS racha_kt
FROM read_csv($archivos, header = true,
              all_varchar = true);
