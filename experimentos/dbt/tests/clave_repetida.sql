select id_vuelo
from {{ ref('preparacion') }}
group by id_vuelo
having count(*) > 1 or id_vuelo is null
