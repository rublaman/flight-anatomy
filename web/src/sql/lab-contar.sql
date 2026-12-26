SELECT count(*) AS viajes,
       count(DISTINCT vuelo) AS numeros_de_vuelo
FROM 'salidas.csv';
