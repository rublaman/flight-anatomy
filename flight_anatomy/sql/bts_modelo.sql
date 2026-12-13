CREATE OR REPLACE TEMP TABLE piloto_vuelos AS
SELECT id_vuelo, dof, origen, destino, aerolinea, aerolinea_dot, numero,
    matricula, programada, estado_operacion, retraso_salida_min, retraso_llegada_min,
    retraso_nas_min, retraso_meteo_min, retraso_aerolinea_min, retraso_avion_anterior_min,
    primera_salida_puerta_local, tiempo_adicional_tierra_min, mayor_tramo_adicional_tierra_min,
    total_reportado_min
FROM piloto_bts;

CREATE OR REPLACE TEMP TABLE piloto_hitos AS
WITH seleccion AS (
    SELECT b.id_vuelo, h.tipo_hito, h.campo_bts, h.reloj_local, h.aeropuerto,
        CASE WHEN b.estado_operacion = 'completado' THEN h.instante END AS instante,
        CASE
            WHEN b.estado_operacion <> 'completado' THEN 'no_aplica'
            WHEN h.reloj_local IS NULL THEN 'ausente'
            WHEN minutos_reloj(h.reloj_local) IS NULL THEN 'inconsistente'
            WHEN h.instante IS NOT NULL THEN 'ok'
            WHEN h.campo_bts IN ('WheelsOff', 'WheelsOn') THEN 'ausente'
            ELSE 'inconsistente'
        END AS estado
    FROM piloto_bts b
    CROSS JOIN LATERAL (VALUES
        ('salida_puerta', 'DepTime', b.salida_local, b.origen, b.salida_utc),
        ('despegue', 'WheelsOff', b.despegue_local, b.origen, b.despegue_utc),
        ('aterrizaje', 'WheelsOn', b.aterrizaje_local, b.destino, b.aterrizaje_utc),
        ('llegada_puerta', 'ArrTime', b.llegada_local, b.destino, b.llegada_utc)
    ) h(tipo_hito, campo_bts, reloj_local, aeropuerto, instante)
)
SELECT h.id_vuelo, h.tipo_hito, h.campo_bts, h.reloj_local, h.aeropuerto,
    epoch_us(h.instante) AS instante_utc_us, h.estado,
    CASE WHEN h.reloj_local IS NOT NULL THEN h.id_vuelo || '/' || h.campo_bts END AS id_evento,
    CASE WHEN metar.variantes = 1 THEN 'ok'
         WHEN metar.variantes > 1 THEN 'ambiguo' ELSE 'sin_datos' END AS estado_meteo,
    CASE WHEN metar.variantes = 1 THEN epoch_us(metar.instante) END AS metar_utc_us,
    CASE WHEN metar.variantes = 1 THEN metar.texto END AS metar,
    CASE WHEN metar.variantes = 1 THEN metar.viento_direccion_grados END AS viento_direccion_grados,
    CASE WHEN metar.variantes = 1 THEN metar.viento_kt END AS viento_kt,
    CASE WHEN metar.variantes = 1 THEN metar.racha_kt END AS racha_kt,
    CASE WHEN metar.variantes = 1 THEN metar.visibilidad_mi END AS visibilidad_mi,
    CASE WHEN metar.variantes = 1 THEN metar.techo_ft END AS techo_ft,
    CASE WHEN metar.variantes = 1 THEN metar.fenomenos END AS fenomenos,
    CASE WHEN metar.variantes = 1 THEN metar.fuente_sha256 END AS metar_sha256
FROM seleccion h
LEFT JOIN LATERAL (
    SELECT m.instante, count(*) AS variantes, any_value(m.texto) AS texto,
        any_value(m.viento_direccion_grados) AS viento_direccion_grados,
        any_value(m.viento_kt) AS viento_kt, any_value(m.racha_kt) AS racha_kt,
        any_value(m.visibilidad_mi) AS visibilidad_mi, any_value(m.fenomenos) AS fenomenos,
        any_value(m.techo_ft) AS techo_ft,
        min(m.fuente_sha256) AS fuente_sha256
    FROM piloto_metar m
    WHERE m.aeropuerto = h.aeropuerto
       AND m.instante BETWEEN h.instante - INTERVAL '60 minutes' AND h.instante
    GROUP BY m.instante
    ORDER BY m.instante DESC
    LIMIT 1
) metar ON true;

CREATE OR REPLACE TEMP TABLE piloto_duraciones AS
WITH comparacion AS (
    SELECT b.id_vuelo, f.fase, f.hito_inicio, f.hito_fin,
        f.minutos_reportados,
        fin.instante_utc_us - inicio.instante_utc_us AS calculada_us,
        inicio.estado AS estado_inicio, fin.estado AS estado_fin
    FROM piloto_bts b
    CROSS JOIN LATERAL (VALUES
        ('tierra_salida', 'salida_puerta', 'despegue', b.taxi_out),
        ('aire', 'despegue', 'aterrizaje', b.air_time),
        ('tierra_llegada', 'aterrizaje', 'llegada_puerta', b.taxi_in)
    ) f(fase, hito_inicio, hito_fin, minutos_reportados)
    JOIN piloto_hitos inicio ON inicio.id_vuelo = b.id_vuelo AND inicio.tipo_hito = f.hito_inicio
    JOIN piloto_hitos fin ON fin.id_vuelo = b.id_vuelo AND fin.tipo_hito = f.hito_fin
),
estados AS (
    SELECT *, CASE
        WHEN 'no_aplica' IN (estado_inicio, estado_fin) THEN 'no_aplica'
        WHEN 'inconsistente' IN (estado_inicio, estado_fin) THEN 'inconsistente'
        WHEN calculada_us IS NULL THEN 'ausente'
        WHEN calculada_us < 0 THEN 'orden_invalido'
        WHEN minutos_reportados IS NOT NULL AND calculada_us IS DISTINCT FROM
            cast(entero_bts(minutos_reportados) AS BIGINT) * 60000000 THEN 'inconsistente'
        ELSE 'ok'
    END AS estado
    FROM comparacion
)
SELECT id_vuelo, fase, hito_inicio, hito_fin, estado,
    CASE WHEN estado = 'ok' THEN calculada_us END AS duracion_us
FROM estados;
