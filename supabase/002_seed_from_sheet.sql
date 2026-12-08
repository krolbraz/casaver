-- ============================================================================
-- PlantCare · Etapa 1: Importação inicial da planilha para o Supabase
-- Pré-requisito:
--   1. Já ter rodado o arquivo 001_schema.sql
--   2. Já ter criado a sua conta em Authentication -> Users no Supabase
-- Este script pega automaticamente o primeiro usuário cadastrado em auth.users
-- e importa as 4 Áreas, 20 Plantas, 3 Patologias ativas e 6 Históricos.
-- ============================================================================

do $$
declare
  v_user_id uuid;
  v_area_cozinha uuid;
  v_area_sala uuid;
  v_area_corredor uuid;
  v_area_escritorio uuid;
  v_pat_pln07 uuid;
  v_pat_pln13 uuid;
  v_pat_pln20 uuid;
begin
  select id into v_user_id from auth.users order by created_at asc limit 1;
  if v_user_id is null then
    raise exception 'Nenhum usuário encontrado em auth.users. Crie sua conta em Authentication -> Users antes de rodar este script.';
  end if;

  -- 1) Áreas
  insert into public.areas (user_id, name, icon, sort_order) values
    (v_user_id, 'Cozinha', '🍳', 1),
    (v_user_id, 'Sala', '🛋️', 2),
    (v_user_id, 'Corredor', '🚪', 3),
    (v_user_id, 'Escritório', '💻', 4)
  on conflict (user_id, name) do nothing;

  select id into v_area_cozinha from public.areas where user_id = v_user_id and name = 'Cozinha';
  select id into v_area_sala from public.areas where user_id = v_user_id and name = 'Sala';
  select id into v_area_corredor from public.areas where user_id = v_user_id and name = 'Corredor';
  select id into v_area_escritorio from public.areas where user_id = v_user_id and name = 'Escritório';

  -- 2) 20 Plantas do Prontuário
  insert into public.plants (user_id, area_id, code, popular_name, scientific_name, watering_interval_days, watering_notes, ideal_substrate, last_fertilization_notes, status, current_diagnosis)
  values
    (v_user_id, v_area_cozinha, 'PLN-01', 'Costela de Eva (Cozinha)', 'Monstera adansonii', 5, '1 a 2x por semana (substrato levemente úmido)', 'Rico em matéria orgânica, fibra de coco e perlita', 'Sem registro recente', 'Saudável', 'Folhagem bem adaptada, sem pragas visíveis.'),
    (v_user_id, v_area_sala, 'PLN-02', 'Costela de Adão', 'Monstera deliciosa', 7, '1x por semana (secar 2 a 3 cm superficiais)', 'Aerado com húmus de minhoca, perlita e casca de pinus', 'Outubro/2026 (Granulado Ca 32% + Mg 2%)', 'Atenção', 'Sinais clínicos de desidratação foliar; adubada há ~1 mês com Ca/Mg. Ajustar rega.'),
    (v_user_id, v_area_sala, 'PLN-03', 'Hera Inglesa', 'Hedera helix', 5, '1 a 2x por semana (borrifar em dias secos)', 'Fértil, drenante com terra vegetal, matéria orgânica e areia', 'Sem registro recente', 'Saudável', 'Crescimento pendente estável e folhagem viçosa.'),
    (v_user_id, v_area_sala, 'PLN-04', 'Jibóia (Sala 1)', 'Epipremnum aureum', 7, '1x por semana (secar camada superficial)', 'Leve e drenante com terra vegetal, composto e perlita', 'Sem registro recente', 'Saudável', 'Folhas variegadas bem nutridas e brotações ativas.'),
    (v_user_id, v_area_sala, 'PLN-05', 'Jibóia (Sala 2)', 'Epipremnum aureum', 7, '1x por semana (secar camada superficial)', 'Leve e drenante com terra vegetal, composto e perlita', 'Sem registro recente', 'Saudável', 'Bom enraizamento e folhagem túrgida sem manchas.'),
    (v_user_id, v_area_sala, 'PLN-06', 'Costela de Eva (Sala)', 'Monstera adansonii', 5, '1 a 2x por semana (umidade moderada, sem encharcar)', 'Rico em matéria orgânica, fibra de coco, perlita e casca de pinus', 'Sem registro recente', 'Saudável', 'Folhas fenestradas perfeitas em crescimento ativo.'),
    (v_user_id, v_area_sala, 'PLN-07', 'Palmeira Leque', 'Licuala grandis', 3, '2x por semana (solo constantemente levemente úmido)', 'Drenante com areia grossa, terra vegetal e húmus', 'Sem registro recente', 'Em Tratamento', 'Infestação de cochonilha; em isolamento e tratamento com óleo de neem.'),
    (v_user_id, v_area_sala, 'PLN-08', 'Singônio', 'Syngonium podophyllum', 5, '1 a 2x por semana (substrato levemente úmido)', 'Rico em matéria orgânica, turfa, terra vegetal e perlita', 'Sem registro recente', 'Saudável', 'Folhas com excelente coloração e brotações constantes.'),
    (v_user_id, v_area_sala, 'PLN-09', 'Terrário Misto (Fitônias & Musgos)', 'Fittonia albivenis / Musgos', 21, 'Quinzenal / Mensal (borrifação suave conforme condensação)', 'Camadas drenantes: seixos, carvão ativado e esfagno/terra leve', 'Não recomendada', 'Saudável', 'Microecossistema equilibrado com condensação adequada.'),
    (v_user_id, v_area_sala, 'PLN-10', 'Orquídea Borboleta', 'Phalaenopsis sp.', 8, 'A cada 7 a 10 dias (por imersão quando raízes acinzentarem)', 'Específico epífito: casca de pinus, carvão e musgo esfagno', 'Sem registro recente', 'Saudável', 'Raízes verdes e firmes, repouso vegetativo equilibrado.'),
    (v_user_id, v_area_sala, 'PLN-11', 'Antúrio', 'Anthurium andraeanum', 3, '2x por semana (substrato úmido, sem água acumulada)', 'Fibroso e aerado: composto orgânico, casca triturada e fibra de coco', 'Sem registro recente', 'Saudável', 'Folhagem firme com espatas saudáveis e sem manchas.'),
    (v_user_id, v_area_corredor, 'PLN-12', 'Orelha de Shrek', 'Crassula ovata ''Gollum''', 12, 'A cada 10 a 15 dias (apenas com substrato 100% seco)', 'Suculentas: 50% terra vegetal, 50% areia grossa e pedrisco', 'Sem registro recente', 'Saudável', 'Folhas tubulares carnosas com excelente turgor.'),
    (v_user_id, v_area_corredor, 'PLN-13', 'Cacto Macarrão', 'Rhipsalis baccifera', 7, '1x por semana (cacto epífito; evitar ressecamento total)', 'Substrato epífito aerado com terra vegetal e carvão vegetal', 'Sem registro recente', 'Em Tratamento', 'Terra mofada por excesso de umidade; camada trocada e aeração ampliada.'),
    (v_user_id, v_area_escritorio, 'PLN-14', 'Jibóia Prateada', 'Scindapsus pictus', 7, '1x por semana (após secar os 2 a 3 cm superiores)', 'Leve e rico em matéria orgânica, perlita e casca de pinus', 'Sem registro recente', 'Saudável', 'Padrão prateado vívido e boa expansão foliar.'),
    (v_user_id, v_area_escritorio, 'PLN-15', 'Jibóia Comum (Escritório)', 'Epipremnum aureum', 7, '1x por semana (secagem superficial entre regas)', 'Fértil e drenante com terra vegetal e condicionador de solo', 'Sem registro recente', 'Saudável', 'Vigoroso e adaptado à luminosidade indireta.'),
    (v_user_id, v_area_escritorio, 'PLN-16', 'Mini Costela de Adão', 'Rhaphidophora tetrasperma', 5, '1 a 2x por semana (substrato levemente úmido)', 'Aerado com composto orgânico, casca de pinus e perlita', 'Sem registro recente', 'Saudável', 'Folhas recortadas saudáveis com suporte vertical.'),
    (v_user_id, v_area_escritorio, 'PLN-17', 'Guaibê (Escritório 1)', 'Thaumatophyllum bipinnatifidum', 5, '1 a 2x por semana (moderado; reduzir no inverno)', 'Rico em matéria orgânica, terra vegetal, esterco curtido e areia', 'Sem registro recente', 'Saudável', 'Folhas recortadas exuberantes e caule firme.'),
    (v_user_id, v_area_escritorio, 'PLN-18', 'Guaibê (Escritório 2)', 'Thaumatophyllum bipinnatifidum', 5, '1 a 2x por semana (solo moderadamente úmido)', 'Rico em matéria orgânica, terra vegetal, húmus e perlita', 'Sem registro recente', 'Saudável', 'Desenvolvimento vegetativo excelente, sem sintomas de deficiência.'),
    (v_user_id, v_area_escritorio, 'PLN-19', 'Rabo de Burro', 'Sedum morganianum', 12, 'A cada 10 a 14 dias (secar 100% entre regas)', 'Altamente drenável: areia grossa, pedriscos e substrato para cactos', 'Sem registro recente', 'Saudável', 'Hastes pendentes densas e folhas carnosas bem fixadas.'),
    (v_user_id, v_area_escritorio, 'PLN-20', 'Bambu da Sorte', 'Dracaena sanderiana', 7, '1x por semana (substrato úmido, evitar água parada)', 'Terra vegetal leve com turfa e areia, drenagem facilitada', 'Sem registro recente', 'Em Tratamento', 'Terra com mofo amarelo; suspensa rega, raspada crosta e aplicado antifúngico.')
  on conflict (user_id, code) do nothing;

  -- 3) 3 Patologias ativas iniciais (PLN-07, PLN-13, PLN-20)
  insert into public.pathologies (user_id, plant_id, title, severity, status, diagnosis, treatment_protocol, started_at)
  select v_user_id, id, 'Infestação de cochonilha', 'Moderada', 'Ativo',
    'Detecção de foco de cochonilhas nas bainhas foliares.',
    'Isolamento da planta, remoção mecânica e pulverização de óleo de neem a 1%.',
    '2026-11-03'
  from public.plants where user_id = v_user_id and code = 'PLN-07'
  and not exists (select 1 from public.pathologies p where p.plant_id = plants.id and p.title = 'Infestação de cochonilha')
  returning id into v_pat_pln07;

  insert into public.pathologies (user_id, plant_id, title, severity, status, diagnosis, treatment_protocol, started_at)
  select v_user_id, id, 'Mofo no substrato por ventilação insuficiente', 'Leve', 'Ativo',
    'Terra mofada por excesso de umidade e ventilação insuficiente.',
    'Removida camada superficial de terra, polvilhada canela em pó e melhorada a ventilação.',
    '2026-11-04'
  from public.plants where user_id = v_user_id and code = 'PLN-13'
  and not exists (select 1 from public.pathologies p where p.plant_id = plants.id and p.title = 'Mofo no substrato por ventilação insuficiente')
  returning id into v_pat_pln13;

  insert into public.pathologies (user_id, plant_id, title, severity, status, diagnosis, treatment_protocol, started_at)
  select v_user_id, id, 'Mofo amarelo sobre o solo', 'Moderada', 'Ativo',
    'Proliferação de mofo amarelo sobre o solo.',
    'Raspagem da camada fúngica, suspensão temporária da rega e aplicação de antifúngico.',
    '2026-11-05'
  from public.plants where user_id = v_user_id and code = 'PLN-20'
  and not exists (select 1 from public.pathologies p where p.plant_id = plants.id and p.title = 'Mofo amarelo sobre o solo')
  returning id into v_pat_pln20;

  -- 4) 6 Registros do Histórico de Manutenção
  insert into public.care_logs (user_id, plant_id, pathology_id, code, performed_at, care_type, details, status, next_review_at)
  select v_user_id, p.id, null, 'MAN-001', '2026-10-20', 'Adubação Nutricional',
    'Aplicação de adubo granulado rico em Cálcio (32%) e Magnésio (2%) para fortalecimento da estrutura foliar.',
    'Concluído', '2026-11-20'
  from public.plants p where p.user_id = v_user_id and p.code = 'PLN-02'
  and not exists (select 1 from public.care_logs c where c.user_id = v_user_id and c.code = 'MAN-001');

  insert into public.care_logs (user_id, plant_id, pathology_id, code, performed_at, care_type, details, status, next_review_at)
  select v_user_id, p.id, null, 'MAN-002', '2026-11-01', 'Rega e Hidratação',
    'Constatada leve desidratação foliar. Realizada hidratação profunda em vaso e pulverização hídrica nas folhas aéreas.',
    'Em Andamento', '2026-11-08'
  from public.plants p where p.user_id = v_user_id and p.code = 'PLN-02'
  and not exists (select 1 from public.care_logs c where c.user_id = v_user_id and c.code = 'MAN-002');

  insert into public.care_logs (user_id, plant_id, pathology_id, code, performed_at, care_type, details, status, next_review_at)
  select v_user_id, p.id, v_pat_pln07, 'MAN-003', '2026-11-03', 'Controle de Pragas',
    'Detecção de foco de cochonilhas nas bainhas foliares. Efetuada remoção mecânica e pulverização de óleo de neem a 1%.',
    'Em Andamento', '2026-11-10'
  from public.plants p where p.user_id = v_user_id and p.code = 'PLN-07'
  and not exists (select 1 from public.care_logs c where c.user_id = v_user_id and c.code = 'MAN-003');

  insert into public.care_logs (user_id, plant_id, pathology_id, code, performed_at, care_type, details, status, next_review_at)
  select v_user_id, p.id, v_pat_pln13, 'MAN-004', '2026-11-04', 'Manejo de Substrato',
    'Terra mofada por ventilação insuficiente. Removida a camada superficial de terra, polvilhada canela em pó e melhorada a ventilação.',
    'Em Andamento', '2026-11-11'
  from public.plants p where p.user_id = v_user_id and p.code = 'PLN-13'
  and not exists (select 1 from public.care_logs c where c.user_id = v_user_id and c.code = 'MAN-004');

  insert into public.care_logs (user_id, plant_id, pathology_id, code, performed_at, care_type, details, status, next_review_at)
  select v_user_id, p.id, v_pat_pln20, 'MAN-005', '2026-11-05', 'Manejo de Substrato',
    'Proliferação de mofo amarelo sobre o solo. Raspagem da camada fúngica, suspensão temporária da rega e aplicação de antifúngico.',
    'Em Andamento', '2026-11-12'
  from public.plants p where p.user_id = v_user_id and p.code = 'PLN-20'
  and not exists (select 1 from public.care_logs c where c.user_id = v_user_id and c.code = 'MAN-005');

  insert into public.care_logs (user_id, plant_id, pathology_id, code, performed_at, care_type, details, status, next_review_at)
  select v_user_id, p.id, null, 'MAN-006', '2026-11-02', 'Monitoramento Geral',
    'Inspeção de umidade interna e equilíbrio do microclima fechado. Condensação homogênea, sem proliferação fúngica.',
    'Concluído', '2026-12-02'
  from public.plants p where p.user_id = v_user_id and p.code = 'PLN-09'
  and not exists (select 1 from public.care_logs c where c.user_id = v_user_id and c.code = 'MAN-006');

end $$;
