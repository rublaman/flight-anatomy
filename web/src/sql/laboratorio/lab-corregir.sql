UPDATE vuelos
SET despegue_us = salida_us + $minutos * 60000000::BIGINT
WHERE dia = DATE '2026-09-25';
