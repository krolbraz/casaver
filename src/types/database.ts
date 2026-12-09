export type LightLevel =
  | "Sol pleno"
  | "Luz indireta forte"
  | "Meia-sombra"
  | "Sombra";

export type PlantStatus = "Saudável" | "Atenção" | "Em Tratamento";

export type CareProfile = "Alta umidade" | "Moderada" | "Epífitas" | "Baixa";

export type Area = {
  id: string;
  user_id: string;
  name: string;
  icon: string | null;
  light_level: LightLevel | null;
  environment_notes: string | null;
  sort_order: number;
  map_x: number;
  map_y: number;
  map_w: number;
  map_h: number;
  created_at: string;
};

export type Plant = {
  id: string;
  user_id: string;
  area_id: string | null;
  code: string;
  popular_name: string;
  scientific_name: string | null;
  origin: string | null;
  botanical_summary: string | null;
  acquired_at: string | null;
  care_profile: CareProfile | null;
  watering_interval_days: number | null;
  watering_notes: string | null;
  ideal_substrate: string | null;
  last_fertilization_notes: string | null;
  status: PlantStatus;
  current_diagnosis: string | null;
  cover_photo_path: string | null;
  pos_x: number | null;
  pos_y: number | null;
  created_at: string;
  updated_at: string;
};

export type CareLog = {
  id: string;
  user_id: string;
  plant_id: string;
  pathology_id: string | null;
  code: string | null;
  performed_at: string;
  care_type: string;
  details: string | null;
  status: "Concluído" | "Em Andamento" | "Agendado";
  next_review_at: string | null;
  created_at: string;
};

export type Pathology = {
  id: string;
  user_id: string;
  plant_id: string;
  title: string;
  severity: "Leve" | "Moderada" | "Alta";
  status: "Ativo" | "Em Observação" | "Resolvido";
  diagnosis: string | null;
  treatment_protocol: string | null;
  started_at: string;
  resolved_at: string | null;
  created_at: string;
};

export type PlantPhoto = {
  id: string;
  user_id: string;
  plant_id: string;
  pathology_id: string | null;
  care_log_id: string | null;
  storage_path: string;
  taken_at: string;
  photo_type: "growth" | "pathology" | "general";
  height_cm: number | null;
  leaf_count: number | null;
  notes: string | null;
  created_at: string;
};
