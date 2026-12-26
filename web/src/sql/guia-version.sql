SELECT version() AS motor,
       count(*) AS salidas
FROM 'vuelos.parquet';
