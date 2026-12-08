-- ============================================================================
-- CasaVer · Atualização 004: Planos de Rega e Adubação por Nível de Necessidade
-- Rode no SQL Editor do Supabase (é idempotente).
-- ============================================================================

alter table public.plants
  add column if not exists care_profile text
  check (care_profile in ('Alta umidade', 'Moderada', 'Epífitas', 'Baixa'));

-- Classificação automática das 20 plantas iniciais
update public.plants
set care_profile = 'Alta umidade'
where code in ('PLN-07', 'PLN-11') and care_profile is null;

update public.plants
set care_profile = 'Epífitas'
where code in ('PLN-10', 'PLN-13') and care_profile is null;

update public.plants
set care_profile = 'Baixa'
where code in ('PLN-09', 'PLN-12', 'PLN-19') and care_profile is null;

update public.plants
set care_profile = 'Moderada'
where care_profile is null;
