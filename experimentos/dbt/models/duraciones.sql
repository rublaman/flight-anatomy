with relojes as (
    select id_vuelo,
           max(instante_utc_us) filter (tipo_hito = 'salida_puerta') as salida,
           max(instante_utc_us) filter (tipo_hito = 'despegue') as despegue,
           max(instante_utc_us) filter (tipo_hito = 'aterrizaje') as aterrizaje,
           max(instante_utc_us) filter (tipo_hito = 'llegada_puerta') as llegada
    from {{ ref('hitos') }}
    group by id_vuelo
)
select id_vuelo, dof,
       case when estado_tierra_salida = 'ok' then despegue - salida end as tierra_salida_us,
       case when estado_aire = 'ok' then aterrizaje - despegue end as aire_us,
       case when estado_tierra_llegada = 'ok' then llegada - aterrizaje end as tierra_llegada_us
from {{ ref('preparacion') }}
left join relojes using (id_vuelo)
