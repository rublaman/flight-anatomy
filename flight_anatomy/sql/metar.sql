INSERT INTO piloto_metar
WITH proyectado AS (
    SELECT
        regexp_replace(upper(trim(station)), '^K([A-Z]{3})$', '\1') AS aeropuerto,
        timezone('UTC', try_cast(valid AS TIMESTAMP)) AS instante,
        trim(metar) AS texto,
        CASE WHEN contains(metar, ' VRB') THEN NULL ELSE try_cast(drct AS INTEGER) END AS viento_direccion_grados,
        try_cast(sknt AS DOUBLE) AS viento_kt, try_cast(gust AS DOUBLE) AS racha_kt,
        try_cast(vsby AS DOUBLE) AS visibilidad_mi,
        least(
            CASE WHEN skyc1 IN ('BKN', 'OVC', 'VV') THEN try_cast(skyl1 AS INTEGER) END,
            CASE WHEN skyc2 IN ('BKN', 'OVC', 'VV') THEN try_cast(skyl2 AS INTEGER) END,
            CASE WHEN skyc3 IN ('BKN', 'OVC', 'VV') THEN try_cast(skyl3 AS INTEGER) END,
            CASE WHEN skyc4 IN ('BKN', 'OVC', 'VV') THEN try_cast(skyl4 AS INTEGER) END
        ) AS techo_ft,
        nullif(trim(wxcodes), '') AS fenomenos,
        f.sha256 AS fuente_sha256
    FROM read_csv($archivos, header = true, all_varchar = true, filename = true) m
    JOIN piloto_metar_fuentes f ON replace(m.filename, chr(92), '/') = f.archivo
)
SELECT aeropuerto, instante, texto, viento_direccion_grados, viento_kt, racha_kt,
    visibilidad_mi, techo_ft, fenomenos, min(fuente_sha256)
FROM proyectado
WHERE aeropuerto IN ($origen, $destino)
    AND instante IS NOT NULL AND starts_with(texto, 'K' || aeropuerto || ' ')
GROUP BY aeropuerto, instante, texto, viento_direccion_grados, viento_kt, racha_kt,
    visibilidad_mi, techo_ft, fenomenos;
