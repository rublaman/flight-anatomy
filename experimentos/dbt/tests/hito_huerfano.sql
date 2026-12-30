select h.id_vuelo, h.tipo_hito
from {{ ref('hitos') }} h
anti join {{ ref('preparacion') }} v using (id_vuelo)
