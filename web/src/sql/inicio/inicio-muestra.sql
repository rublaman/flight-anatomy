SELECT dof::VARCHAR AS fecha, aerolinea, numero
FROM 'vuelos.parquet'
ORDER BY dof, programada, id_vuelo
LIMIT 5;
