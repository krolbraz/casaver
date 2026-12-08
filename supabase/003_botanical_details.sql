-- ============================================================================
-- CasaVer · Atualização 003: Origem, Resumo Botânico e Data de Aquisição
-- Rode no SQL Editor do Supabase (é idempotente).
-- ============================================================================

alter table public.plants
  add column if not exists origin text,
  add column if not exists botanical_summary text,
  add column if not exists acquired_at date;

-- Preenche origem e resumo curto para as espécies já importadas
update public.plants
set
  origin = 'América Central e do Sul',
  botanical_summary = 'Trepadeira tropical conhecida pelas folhas perfuradas (fenestrações) que ajudam a luz a alcançar as folhas inferiores na mata.'
where scientific_name = 'Monstera adansonii' and origin is null;

update public.plants
set
  origin = 'Sul do México e Panamá',
  botanical_summary = 'Planta vigorosa de folhas amplas e recortadas que desenvolve raízes aéreas para escalar troncos em florestas úmidas.'
where scientific_name = 'Monstera deliciosa' and origin is null;

update public.plants
set
  origin = 'Europa e Ásia Ocidental',
  botanical_summary = 'Trepadeira perene de crescimento pendente ou escalador, muito resistente a ambientes internos com boa luminosidade indireta.'
where scientific_name = 'Hedera helix' and origin is null;

update public.plants
set
  origin = 'Ilhas Salomão (Polinésia)',
  botanical_summary = 'Uma das plantas de interior mais adaptáveis; suas folhas em formato de coração purificam o ar e sinalizam sede murchando levemente.'
where scientific_name = 'Epipremnum aureum' and origin is null;

update public.plants
set
  origin = 'Ilhas Vanuatu (Pacífico Sul)',
  botanical_summary = 'Palmeira de sub-bosque com folhas plissadas em formato de leque circular; aprecia umidade constante e proteção contra correntes de ar.'
where scientific_name = 'Licuala grandis' and origin is null;

update public.plants
set
  origin = 'América Tropical (México ao Brasil)',
  botanical_summary = 'Famosa pelas folhas em forma de ponta de flecha que mudam de formato conforme a planta amadurece e começa a escalar.'
where scientific_name = 'Syngonium podophyllum' and origin is null;

update public.plants
set
  origin = 'América do Sul (Andes e Amazônia)',
  botanical_summary = 'Microecossistema fechado onde musgos e fitônias reciclam a própria umidade através da condensação nas paredes de vidro.'
where scientific_name like 'Fittonia%' and origin is null;

update public.plants
set
  origin = 'Sudeste Asiático e Austrália',
  botanical_summary = 'Orquídea epífita que na natureza cresce agarrada a árvores; suas raízes realizam fotossíntese e ficam prateadas quando pedem água.'
where scientific_name = 'Phalaenopsis sp.' and origin is null;

update public.plants
set
  origin = 'Colômbia e Equador',
  botanical_summary = 'Conhecido pelas espatas cerosas e duradouras; prefere substrato bem aerado que imite a serrapilheira das florestas nubladas.'
where scientific_name = 'Anthurium andraeanum' and origin is null;

update public.plants
set
  origin = 'África do Sul',
  botanical_summary = 'Suculenta escultural de folhas tubulares que armazenam água; precisa de sol suave e intervalos longos de solo seco.'
where scientific_name like 'Crassula ovata%' and origin is null;

update public.plants
set
  origin = 'Mata Atlântica (Brasil)',
  botanical_summary = 'Cacto epífito sem espinhos agressivos, de ramos pendentes; ao contrário dos cactos de deserto, prefere luz filtrada e umidade moderada.'
where scientific_name = 'Rhipsalis baccifera' and origin is null;

update public.plants
set
  origin = 'Sudeste Asiático',
  botanical_summary = 'Trepadeira de folhas aveludadas com manchas prateadas; enrola levemente as folhas para dentro quando precisa de rega.'
where scientific_name = 'Scindapsus pictus' and origin is null;

update public.plants
set
  origin = 'Tailândia e Malásia',
  botanical_summary = 'Trepadeira rápida de folhas recortadas em miniatura; responde muito bem a tutores de fibra de coco ou madeira.'
where scientific_name = 'Rhaphidophora tetrasperma' and origin is null;

update public.plants
set
  origin = 'Brasil, Paraguai e Argentina',
  botanical_summary = 'Filodendro nativo de porte escultórico e folhas profundamente lobadas que formam um caule lenhoso marcado ao longo dos anos.'
where scientific_name = 'Thaumatophyllum bipinnatifidum' and origin is null;

update public.plants
set
  origin = 'Sul do México',
  botanical_summary = 'Suculenta pendente de folhas carnudas azul-esverdeadas; suas folhas se soltam com facilidade ao toque e enraízam rápido.'
where scientific_name = 'Sedum morganianum' and origin is null;

update public.plants
set
  origin = 'África Central (Camarões)',
  botanical_summary = 'Apesar do nome popular, é uma dracena muito resistente a interiores com meia-sombra, associada à harmonia e renovação.'
where scientific_name = 'Dracaena sanderiana' and origin is null;
