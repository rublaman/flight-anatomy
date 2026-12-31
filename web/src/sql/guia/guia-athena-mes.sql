SELECT count(*) AS operaciones,
       count(DISTINCT id_vuelo) AS ids,
       count(tierra_salida_us) AS salidas_medidas,
       count(aire_us) AS vuelos_medidos,
       count(tierra_llegada_us) AS llegadas_medidas
FROM read_parquet('vuelos.parquet');
