DELETE FROM activa WHERE mes = '2026-09';
INSERT INTO activa SELECT id, mes, vuelo,
  CASE WHEN id = 1 THEN 14 ELSE minutos END
FROM 'salidas.csv';
