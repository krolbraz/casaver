-- ============================================================================
-- CasaVer · Atualização 005: Planta da Casa (Coordenadas de Áreas e Plantas)
-- Rode no SQL Editor do Supabase (é idempotente).
-- ============================================================================

alter table public.areas
  add column if not exists map_x numeric(5,2) not null default 5,
  add column if not exists map_y numeric(5,2) not null default 5,
  add column if not exists map_w numeric(5,2) not null default 42,
  add column if not exists map_h numeric(5,2) not null default 42;

alter table public.plants
  add column if not exists pos_x numeric(5,2),
  add column if not exists pos_y numeric(5,2);

-- Layout inicial sugerido para os 4 cômodos (em % do mapa 100x100)
update public.areas set map_x = 4,  map_y = 4,  map_w = 44, map_h = 40 where name = 'Cozinha';
update public.areas set map_x = 52, map_y = 4,  map_w = 44, map_h = 54 where name = 'Sala';
update public.areas set map_x = 4,  map_y = 48, map_w = 44, map_h = 20 where name = 'Corredor';
update public.areas set map_x = 4,  map_y = 72, map_w = 92, map_h = 24 where name = 'Escritório';

-- Posiciona automaticamente as plantas sem coordenadas dentro de suas áreas
with numbered as (
  select
    p.id,
    a.map_x,
    a.map_y,
    a.map_w,
    a.map_h,
    row_number() over (partition by p.area_id order by p.code) - 1 as idx,
    count(*) over (partition by p.area_id) as total
  from public.plants p
  join public.areas a on a.id = p.area_id
  where p.pos_x is null or p.pos_y is null
)
update public.plants p
set
  pos_x = round((n.map_x + 8 + ((n.idx % 3) * greatest(10, (n.map_w - 16) / 3)))::numeric, 2),
  pos_y = round((n.map_y + 12 + (floor(n.idx / 3.0) * 11))::numeric, 2)
from numbered n
where p.id = n.id;
