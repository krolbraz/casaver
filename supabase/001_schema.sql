-- ============================================================================
-- PlantCare · Etapa 1: Estrutura do Banco de Dados + Storage (Supabase)
-- Como usar:
--   1. No painel do Supabase, abra "SQL Editor" -> "New query"
--   2. Cole TODO este arquivo e clique em "Run"
--   3. Pode rodar mais de uma vez sem quebrar (idempotente)
-- ============================================================================

-- Extensão para gerar UUIDs automaticamente
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1) ÁREAS (estilo app de IoT: cômodos/ambientes onde as plantas ficam)
-- ----------------------------------------------------------------------------
create table if not exists public.areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text default '🪴',
  light_level text check (light_level in ('Sol pleno', 'Luz indireta forte', 'Meia-sombra', 'Sombra')),
  environment_notes text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

-- ----------------------------------------------------------------------------
-- 2) PLANTAS (prontuário botânico de cada exemplar)
-- ----------------------------------------------------------------------------
create table if not exists public.plants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  area_id uuid references public.areas(id) on delete set null,
  code text not null, -- ex: PLN-01
  popular_name text not null,
  scientific_name text,
  watering_interval_days int, -- ex: 7 (para lembretes automáticos)
  watering_notes text,        -- ex: "1x por semana (secar 2 a 3 cm superficiais)"
  ideal_substrate text,
  last_fertilization_notes text,
  status text not null default 'Saudável'
    check (status in ('Saudável', 'Atenção', 'Em Tratamento')),
  current_diagnosis text,
  cover_photo_path text,      -- caminho no bucket 'plant-photos'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, code)
);

-- ----------------------------------------------------------------------------
-- 3) PATOLOGIAS (episódios clínicos: pragas, fungos, desidratação, etc.)
-- ----------------------------------------------------------------------------
create table if not exists public.pathologies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plant_id uuid not null references public.plants(id) on delete cascade,
  title text not null,
  severity text not null default 'Moderada'
    check (severity in ('Leve', 'Moderada', 'Alta')),
  status text not null default 'Ativo'
    check (status in ('Ativo', 'Em Observação', 'Resolvido')),
  diagnosis text,
  treatment_protocol text,
  started_at date not null default current_date,
  resolved_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4) HISTÓRICO DE MANEJO (regas, adubações, podas, tratamentos)
-- ----------------------------------------------------------------------------
create table if not exists public.care_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plant_id uuid not null references public.plants(id) on delete cascade,
  pathology_id uuid references public.pathologies(id) on delete set null,
  code text, -- ex: MAN-001
  performed_at date not null default current_date,
  care_type text not null, -- Rega, Adubação Nutricional, Controle de Pragas, Manejo de Substrato, Monitoramento Geral, Poda
  details text,
  status text not null default 'Concluído'
    check (status in ('Concluído', 'Em Andamento', 'Agendado')),
  next_review_at date,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5) FOTOS (acompanhamento de crescimento e evolução de patologias)
-- ----------------------------------------------------------------------------
create table if not exists public.plant_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plant_id uuid not null references public.plants(id) on delete cascade,
  pathology_id uuid references public.pathologies(id) on delete set null,
  care_log_id uuid references public.care_logs(id) on delete set null,
  storage_path text not null,
  taken_at timestamptz not null default now(),
  photo_type text not null default 'growth'
    check (photo_type in ('growth', 'pathology', 'general')),
  height_cm numeric(6,2),
  leaf_count int,
  notes text,
  created_at timestamptz not null default now()
);

-- Índices para deixar timelines e filtros rápidos
create index if not exists idx_plants_user_area on public.plants(user_id, area_id);
create index if not exists idx_pathologies_plant on public.pathologies(plant_id, status);
create index if not exists idx_care_logs_plant_date on public.care_logs(plant_id, performed_at desc);
create index if not exists idx_plant_photos_plant_date on public.plant_photos(plant_id, taken_at desc);

-- ----------------------------------------------------------------------------
-- 6) SEGURANÇA (RLS - Row Level Security): cada usuário só vê/edita o que é seu
-- ----------------------------------------------------------------------------
alter table public.areas enable row level security;
alter table public.plants enable row level security;
alter table public.pathologies enable row level security;
alter table public.care_logs enable row level security;
alter table public.plant_photos enable row level security;

drop policy if exists "areas_own_all" on public.areas;
create policy "areas_own_all" on public.areas
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "plants_own_all" on public.plants;
create policy "plants_own_all" on public.plants
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "pathologies_own_all" on public.pathologies;
create policy "pathologies_own_all" on public.pathologies
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "care_logs_own_all" on public.care_logs;
create policy "care_logs_own_all" on public.care_logs
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "plant_photos_own_all" on public.plant_photos;
create policy "plant_photos_own_all" on public.plant_photos
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 7) STORAGE (Bucket privado para as fotos das plantas)
--    Regra de caminho: <user_id>/<plant_id>/<arquivo>.webp
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('plant-photos', 'plant-photos', false)
on conflict (id) do nothing;

drop policy if exists "plant_photos_bucket_select" on storage.objects;
create policy "plant_photos_bucket_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'plant-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "plant_photos_bucket_insert" on storage.objects;
create policy "plant_photos_bucket_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'plant-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "plant_photos_bucket_delete" on storage.objects;
create policy "plant_photos_bucket_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'plant-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
