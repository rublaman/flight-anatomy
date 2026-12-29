CREATE OR REPLACE TEMP TABLE vuelos AS
SELECT 'DL752' AS vuelo, day(dia) AS dia,
       salida, despegue, aterrizaje, llegada
FROM read_csv('dl752.csv', header = true);
