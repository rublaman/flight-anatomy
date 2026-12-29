SELECT id, vista.minutos AS actual, copia.minutos AS guardado
FROM vista JOIN copia USING (id)
ORDER BY id;
