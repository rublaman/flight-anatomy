SELECT 'anterior' AS estado, sum(minutos) AS total
FROM lago.main.salidas AT (VERSION => 1)
WHERE vuelo = 'DL752'
UNION ALL
SELECT 'actual', sum(minutos)
FROM lago.main.salidas
WHERE vuelo = 'DL752';
