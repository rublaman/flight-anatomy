CREATE OR REPLACE TEMP TABLE vuelos AS
SELECT dia, epoch_us(salida) AS salida_us,
       epoch_us(despegue) AS despegue_us,
       epoch_us(aterrizaje) AS aterrizaje_us,
       epoch_us(llegada) AS llegada_us
FROM read_csv('dl752.csv', header = true,
    columns = {'dia': 'DATE', 'salida': 'TIMESTAMP',
               'despegue': 'TIMESTAMP', 'aterrizaje': 'TIMESTAMP',
               'llegada': 'TIMESTAMP'});
