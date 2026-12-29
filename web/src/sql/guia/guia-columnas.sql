SELECT path_in_schema AS columna,
       count(*) AS grupos,
       sum(total_compressed_size)::INTEGER AS bytes
FROM parquet_metadata('vuelos.parquet')
GROUP BY path_in_schema
ORDER BY columna;
