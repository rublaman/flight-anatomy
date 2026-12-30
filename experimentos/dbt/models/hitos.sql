-- Conservar también los huérfanos para que los detecte la prueba.
select h.id_vuelo, h.tipo_hito, h.instante_utc_us, v.dof
from origen_hitos h
left join {{ ref('preparacion') }} v using (id_vuelo)
