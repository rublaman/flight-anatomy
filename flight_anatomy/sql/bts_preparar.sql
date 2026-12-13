CREATE OR REPLACE TEMP TABLE piloto_bts AS
WITH entrada AS (
    SELECT DISTINCT
        cast(FlightDate AS DATE) AS dof,
        Origin AS origen, Dest AS destino,
        nullif(trim(Reporting_Airline), '') AS aerolinea,
        entero_bts(DOT_ID_Reporting_Airline) AS aerolinea_dot,
        nullif(trim(Flight_Number_Reporting_Airline), '') AS numero,
        nullif(trim(Tail_Number), '') AS matricula,
        nullif(trim(CRSDepTime), '') AS programada,
        nullif(trim(CRSArrTime), '') AS llegada_programada,
        entero_bts(CRSElapsedTime) AS tiempo_programado,
        nullif(trim(DepTime), '') AS salida_local,
        nullif(trim(WheelsOff), '') AS despegue_local,
        nullif(trim(WheelsOn), '') AS aterrizaje_local,
        nullif(trim(ArrTime), '') AS llegada_local,
        entero_bts(DepDelay) AS retraso_salida_min,
        entero_bts(ArrDelay) AS retraso_llegada_min,
        entero_bts(NASDelay) AS retraso_nas_min,
        entero_bts(WeatherDelay) AS retraso_meteo_min,
        entero_bts(CarrierDelay) AS retraso_aerolinea_min,
        entero_bts(LateAircraftDelay) AS retraso_avion_anterior_min,
        nullif(trim(FirstDepTime), '') AS primera_salida_puerta_local,
        entero_bts(TotalAddGTime) AS tiempo_adicional_tierra_min,
        entero_bts(LongestAddGTime) AS mayor_tramo_adicional_tierra_min,
        nullif(trim(TaxiOut), '') AS taxi_out,
        nullif(trim(AirTime), '') AS air_time,
        nullif(trim(TaxiIn), '') AS taxi_in,
        entero_bts(ActualElapsedTime) AS total_reportado_min,
        CASE
            WHEN entero_bts(Cancelled) = 1 THEN 'cancelado'
            WHEN entero_bts(Diverted) = 1 THEN 'desviado'
            WHEN entero_bts(Cancelled) = 0 AND entero_bts(Diverted) = 0 THEN 'completado'
            ELSE error('Indicadores BTS de cancelación o desvío inválidos')
        END AS estado_operacion
    FROM read_csv($bts, header = true, all_varchar = true)
    WHERE Origin = $origen AND Dest = $destino
        AND cast(FlightDate AS DATE) >= $inicio AND cast(FlightDate AS DATE) < $fin
),
programacion AS (
    SELECT *,
        CASE WHEN aerolinea_dot IS NULL OR numero IS NULL OR minutos_reloj(programada) IS NULL
             THEN error('Clave de operación BTS incompleta')
             ELSE concat_ws('/', 'bts', dof::VARCHAR, aerolinea_dot::VARCHAR,
                 numero, origen, destino, programada)
        END AS id_vuelo,
        instante_local_univoco(dof + minutos_reloj(programada) * INTERVAL '1 minute', $zona_origen) AS prevista_salida
    FROM entrada
),
anclas AS (
    SELECT *,
        verifica_reloj(prevista_salida + retraso_salida_min * INTERVAL '1 minute',
            salida_local, $zona_origen) AS salida_utc,
        verifica_reloj(
            verifica_reloj(prevista_salida + tiempo_programado * INTERVAL '1 minute',
                llegada_programada, $zona_destino) + retraso_llegada_min * INTERVAL '1 minute',
            llegada_local, $zona_destino) AS llegada_utc
    FROM programacion
)
SELECT id_vuelo, dof, origen, destino, aerolinea, aerolinea_dot, numero, matricula,
    programada, estado_operacion, retraso_salida_min, retraso_llegada_min,
    retraso_nas_min, retraso_meteo_min, total_reportado_min,
    retraso_aerolinea_min, retraso_avion_anterior_min, primera_salida_puerta_local,
    tiempo_adicional_tierra_min, mayor_tramo_adicional_tierra_min,
    salida_local, despegue_local, aterrizaje_local, llegada_local,
    salida_utc, reloj_despues(salida_utc, despegue_local, $zona_origen) AS despegue_utc,
    reloj_antes(llegada_utc, aterrizaje_local, $zona_destino) AS aterrizaje_utc,
    llegada_utc, taxi_out, air_time, taxi_in
FROM anclas;

