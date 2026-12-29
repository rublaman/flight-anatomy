CREATE TEMP TABLE origen AS
SELECT * FROM 'salidas.csv';

CREATE TEMP VIEW vista AS
SELECT id, minutos FROM origen
WHERE vuelo = 'DL752';

CREATE TEMP TABLE copia AS
SELECT * FROM vista;
