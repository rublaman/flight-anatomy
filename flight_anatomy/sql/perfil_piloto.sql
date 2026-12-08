WITH tipos_hito(tipo) AS (
    VALUES ('exit-parking_position'), ('take-off'), ('landing'), ('entry-parking_position')
),
eventos AS (
    SELECT
        CAST(e.flight_id AS BIGINT) AS id_vuelo,
        CAST(e.id AS BIGINT) AS id_evento,
        CAST(e.type AS VARCHAR) AS tipo
    FROM read_parquet($archivos) AS e
    SEMI JOIN vuelos_elegibles AS v ON e.flight_id = v.id_vuelo
),
candidatos AS (
    SELECT e.id_vuelo, e.id_evento, e.tipo
    FROM eventos AS e
    INNER JOIN tipos_hito USING (tipo)
),
recuentos AS (
    SELECT
        t.tipo,
        count(c.tipo) AS filas,
        count(DISTINCT c.id_evento) AS ids_evento,
        count(DISTINCT c.id_vuelo) AS vuelos
    FROM tipos_hito AS t
    LEFT JOIN candidatos AS c USING (tipo)
    GROUP BY t.tipo
),
vuelos_con_cuatro_tipos AS (
    SELECT id_vuelo
    FROM candidatos
    GROUP BY id_vuelo
    HAVING count(DISTINCT tipo) = (SELECT count(*) FROM tipos_hito)
)
SELECT
    (SELECT count(*) FROM vuelos_elegibles) AS vuelos_elegibles,
    (SELECT count(DISTINCT id_vuelo) FROM eventos) AS vuelos_con_algun_evento,
    (SELECT count(*) FROM vuelos_con_cuatro_tipos) AS vuelos_con_los_cuatro_tipos,
    (SELECT list(r ORDER BY tipo) FROM recuentos AS r) AS candidatos_por_tipo;
