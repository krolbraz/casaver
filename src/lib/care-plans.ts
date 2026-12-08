import type { CareProfile } from "@/types/database";

export type CarePlanInfo = {
  profile: CareProfile;
  label: string;
  wateringPlan: string;
  fertilizationPlan: string;
  examples: string;
};

export const CARE_PLANS: CarePlanInfo[] = [
  {
    profile: "Alta umidade",
    label: "Alta umidade",
    wateringPlan: "2x por semana (a cada 3–4 dias), mantendo substrato úmido sem encharcar.",
    fertilizationPlan: "Adubação orgânica ou NPK equilibrado diluído a cada 30 dias na primavera/verão.",
    examples: "Palmeira Leque, Antúrio",
  },
  {
    profile: "Moderada",
    label: "Moderada (Tropicais)",
    wateringPlan: "1 a 2x por semana (a cada 5–7 dias), aguardando secar os 2–3 cm superficiais.",
    fertilizationPlan: "NPK 10-10-10 ou húmus/Ca+Mg a cada 30–45 dias em fase de crescimento.",
    examples: "Monsteras, Jibóias, Singônio, Guaibê, Hera",
  },
  {
    profile: "Epífitas",
    label: "Epífitas",
    wateringPlan: "A cada 7–10 dias (imersão para orquídeas quando raízes acinzentarem; rega leve no Rhipsalis).",
    fertilizationPlan: "Adubo específico para orquídeas/epífitas bem diluído a cada 15–30 dias.",
    examples: "Orquídea Borboleta, Cacto Macarrão",
  },
  {
    profile: "Baixa",
    label: "Baixa (Suculentas & Terrário)",
    wateringPlan: "A cada 10–21 dias (somente com substrato 100% seco nas suculentas; borrifação rara no terrário).",
    fertilizationPlan: "Adubo para cactos/suculentas a cada 60–90 dias (não adubar terrário fechado).",
    examples: "Orelha de Shrek, Rabo de Burro, Terrário",
  },
];

export const CARE_PLAN_MAP = Object.fromEntries(
  CARE_PLANS.map((plan) => [plan.profile, plan])
) as Record<CareProfile, CarePlanInfo>;
