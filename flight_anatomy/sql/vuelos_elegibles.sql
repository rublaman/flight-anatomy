CREATE OR REPLACE TEMP TABLE vuelos_elegibles AS
WITH ids_elegibles AS (
    SELECT DISTINCT id
    FROM read_parquet($archivo)
    WHERE adep = $origen
      AND ades = $destino
      AND CAST(dof AS DATE) >= $inicio
      AND CAST(dof AS DATE) < $fin
),
variantes AS (
    SELECT DISTINCT
        CAST(f.id AS BIGINT) AS id_vuelo,
        CAST(f.dof AS DATE) AS dof,
        f.adep,
        f.ades,
        f.icao24,
        rtrim(f.flt_id) AS indicativo,
        epoch_us(CAST(f.first_seen AS TIMESTAMP)) AS primer_instante_utc_us,
        epoch_us(CAST(f.last_seen AS TIMESTAMP)) AS ultimo_instante_utc_us
    FROM read_parquet($archivo) AS f
    SEMI JOIN ids_elegibles AS e ON f.id IS NOT DISTINCT FROM e.id
)
SELECT CASE
    WHEN id_vuelo IS NULL THEN error('Hay un vuelo elegible sin FLIGHT.id')
    WHEN count(*) > 1 THEN error('FLIGHT.id con datos contradictorios: ' || id_vuelo::VARCHAR)
    ELSE id_vuelo
END AS id_vuelo
FROM variantes
GROUP BY id_vuelo;
