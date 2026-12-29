CREATE TEMP TABLE ejemplo_bts AS
SELECT DISTINCT
  CAST(FlightDate AS DATE) AS dof,
  Origin AS origen, Dest AS destino,
  DOT_ID_Reporting_Airline::INT AS aerolinea_dot,
  trim(Flight_Number_Reporting_Airline) AS numero,
  trim(CRSDepTime) AS programada,
  NULLIF(trim(DepTime), '') AS salida_local,
  NULLIF(trim(WheelsOff), '') AS despegue_local,
  NULLIF(trim(WheelsOn), '') AS aterrizaje_local,
  NULLIF(trim(ArrTime), '') AS llegada_local
FROM read_csv($bts, header = true,
              all_varchar = true)
WHERE Origin = $origen AND Dest = $destino
  AND CAST(FlightDate AS DATE) >= $inicio
  AND CAST(FlightDate AS DATE) < $fin;
