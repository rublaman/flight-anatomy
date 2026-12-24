SELECT vuelo, count(*) AS viajes,
       count(minutos) AS medidos,
       sum(minutos)::INT AS suma,
       avg(minutos) AS media
FROM 'salidas.csv'
GROUP BY vuelo ORDER BY vuelo;
