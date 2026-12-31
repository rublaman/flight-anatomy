with esperado as (
    select id_vuelo, dof, tierra_salida_us, aire_us, tierra_llegada_us
    from origen_vuelos
), calculado as (
    select * from {{ ref('duraciones') }}
)
(select * from esperado except all select * from calculado)
union all
(select * from calculado except all select * from esperado)
