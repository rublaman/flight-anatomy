CREATE OR REPLACE TEMP MACRO entero_bts(valor) AS (
    CASE WHEN regexp_full_match(trim(valor), '-?[0-9]+(\.0+)?')
         THEN try_cast(trim(valor) AS INTEGER) END
);
CREATE OR REPLACE TEMP MACRO minutos_reloj(valor) AS (
    CASE
        WHEN valor = '2400' THEN 1440
        WHEN regexp_full_match(valor, '[0-9]{4}')
            AND try_cast(left(valor, 2) AS INTEGER) < 24
            AND try_cast(right(valor, 2) AS INTEGER) < 60
            THEN try_cast(left(valor, 2) AS INTEGER) * 60 + try_cast(right(valor, 2) AS INTEGER)
    END
);
CREATE OR REPLACE TEMP MACRO instante_local_univoco(local_ts, zona) AS (
    CASE
        WHEN timezone(zona, timezone(zona, local_ts)) = local_ts
         AND timezone(zona, timezone(zona, local_ts) - INTERVAL '1 hour') <> local_ts
         AND timezone(zona, timezone(zona, local_ts) + INTERVAL '1 hour') <> local_ts
        THEN timezone(zona, local_ts)
    END
);
CREATE OR REPLACE TEMP MACRO fecha_reloj(ancla_utc, reloj, zona) AS (
    cast(timezone(zona, ancla_utc) AS DATE)
        + (minutos_reloj(reloj) % 1440) * INTERVAL '1 minute'
);
CREATE OR REPLACE TEMP MACRO reloj_despues(ancla_utc, reloj, zona) AS (
    instante_local_univoco(
        CASE WHEN fecha_reloj(ancla_utc, reloj, zona) < timezone(zona, ancla_utc)
             THEN fecha_reloj(ancla_utc, reloj, zona) + INTERVAL '1 day'
             ELSE fecha_reloj(ancla_utc, reloj, zona) END, zona
    )
);
CREATE OR REPLACE TEMP MACRO reloj_antes(ancla_utc, reloj, zona) AS (
    instante_local_univoco(
        CASE WHEN fecha_reloj(ancla_utc, reloj, zona) > timezone(zona, ancla_utc)
             THEN fecha_reloj(ancla_utc, reloj, zona) - INTERVAL '1 day'
             ELSE fecha_reloj(ancla_utc, reloj, zona) END, zona
    )
);
CREATE OR REPLACE TEMP MACRO verifica_reloj(instante, reloj, zona) AS (
    CASE WHEN strftime(timezone(zona, instante), '%H%M') = CASE WHEN reloj = '2400' THEN '0000' ELSE reloj END
         THEN instante END
);

