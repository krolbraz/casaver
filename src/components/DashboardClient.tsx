"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Camera, Check, Loader2, Plus, Search, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CARE_PLANS } from "@/lib/care-plans";
import type {
  Area,
  CareLog,
  CareProfile,
  Plant,
  PlantStatus,
} from "@/types/database";
import { AreaManagerModal } from "./AreaManagerModal";
import { NewPlantModal } from "./NewPlantModal";

type DashboardClientProps = {
  userId: string;
  initialAreas: Area[];
  initialPlants: Plant[];
  initialPendingLogs: CareLog[];
  initialPhotoUrls: Record<string, string>;
};

export function DashboardClient({
  userId,
  initialAreas,
  initialPlants,
  initialPendingLogs,
  initialPhotoUrls,
}: DashboardClientProps) {
  const supabase = createClient();

  const [areas, setAreas] = useState<Area[]>(initialAreas);
  const [plants, setPlants] = useState<Plant[]>(initialPlants);
  const [pendingLogs] = useState<CareLog[]>(initialPendingLogs);

  const [selectedAreaId, setSelectedAreaId] = useState<string>("all");
  const [selectedProfile, setSelectedProfile] = useState<"all" | CareProfile>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | PlantStatus>("all");
  const [search, setSearch] = useState("");

  const [areasModalOpen, setAreasModalOpen] = useState(false);
  const [newPlantModalOpen, setNewPlantModalOpen] = useState(false);

  // Modo Rega / Adubação em lote
  const [batchMode, setBatchMode] = useState(false);
  const [batchAction, setBatchAction] = useState<
    "Rega e Hidratação" | "Adubação Nutricional"
  >("Rega e Hidratação");
  const [batchNotes, setBatchNotes] = useState("");
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [savingBatch, setSavingBatch] = useState(false);
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);

  const areaMap = useMemo(
    () => Object.fromEntries(areas.map((a) => [a.id, a])),
    [areas]
  );

  const attentionPlants = useMemo(
    () => plants.filter((p) => p.status !== "Saudável"),
    [plants]
  );

  const filteredPlants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plants.filter((p) => {
      if (selectedAreaId !== "all" && p.area_id !== selectedAreaId) return false;
      if (selectedProfile !== "all" && p.care_profile !== selectedProfile)
        return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.code} ${p.popular_name} ${p.scientific_name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [plants, selectedAreaId, selectedProfile, statusFilter, search]);

  const selectedCount = useMemo(
    () => Object.values(selectedIds).filter(Boolean).length,
    [selectedIds]
  );

  function toggleSelectPlant(id: string) {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function selectAllVisible() {
    const next: Record<string, boolean> = { ...selectedIds };
    for (const p of filteredPlants) {
      next[p.id] = true;
    }
    setSelectedIds(next);
  }

  async function handleSaveBatch() {
    const ids = Object.entries(selectedIds)
      .filter(([, checked]) => checked)
      .map(([id]) => id);

    if (ids.length === 0) return;

    setSavingBatch(true);
    const today = new Date().toISOString().slice(0, 10);
    const defaultNote =
      batchAction === "Rega e Hidratação"
        ? "Rega registrada em lote no Modo Rega."
        : "Adubação registrada em lote no Modo Rega.";

    const rows = ids.map((plantId) => ({
      user_id: userId,
      plant_id: plantId,
      performed_at: today,
      care_type: batchAction,
      details: batchNotes.trim() || defaultNote,
      status: "Concluído" as const,
    }));

    const { error } = await supabase.from("care_logs").insert(rows);
    setSavingBatch(false);

    if (!error) {
      setBatchFeedback(
        `${batchAction === "Rega e Hidratação" ? "Rega" : "Adubação"} registrada em ${ids.length} ${
          ids.length === 1 ? "planta" : "plantas"
        }.`
      );
      setSelectedIds({});
      setBatchNotes("");
      setBatchMode(false);
      setTimeout(() => setBatchFeedback(null), 4000);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-7">
      {batchFeedback && (
        <div className="flex items-center justify-between rounded-xl border border-[#325E3C]/25 bg-[#F7F5EE] px-4 py-3 text-xs font-medium text-[#325E3C]">
          <span>{batchFeedback}</span>
          <button
            type="button"
            onClick={() => setBatchFeedback(null)}
            className="text-[#373E39]/60 hover:text-[#373E39]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Atenção e acompanhamento — layout editorial leve sem caixas aninhadas */}
      {attentionPlants.length > 0 && !batchMode && (
        <section className="border-l-2 border-[#325E3C] pl-4">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#325E3C]">
              Em acompanhamento ({attentionPlants.length})
            </h2>
            <span className="text-xs text-[#373E39]/60">
              {pendingLogs.length} ações em andamento
            </span>
          </div>

          <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {attentionPlants.map((plant) => {
              const area = plant.area_id ? areaMap[plant.area_id] : null;
              return (
                <Link
                  key={plant.id}
                  href={`/plants/${plant.id}`}
                  className="group flex items-baseline justify-between gap-3 border-b border-[#CDBC99]/40 py-2 transition hover:border-[#325E3C]"
                >
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-[#325E3C] group-hover:underline">
                      {plant.popular_name}
                    </span>
                    <span className="ml-2 text-xs text-[#373E39]/60">
                      {area ? area.name : plant.code}
                    </span>
                    {plant.current_diagnosis && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#373E39]/75">
                        {plant.current_diagnosis}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-[#373E39]/75">
                    {plant.status}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Navegação por Áreas + Ações */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CDBC99]/50 pb-2">
          <nav
            aria-label="Áreas da casa"
            className="flex gap-5 overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setSelectedAreaId("all")}
              className={`shrink-0 border-b-2 pb-2 text-xs font-medium transition ${
                selectedAreaId === "all"
                  ? "border-[#325E3C] text-[#325E3C]"
                  : "border-transparent text-[#373E39]/65 hover:text-[#373E39]"
              }`}
            >
              Todas ({plants.length})
            </button>

            {areas.map((area) => {
              const count = plants.filter((p) => p.area_id === area.id).length;
              const active = selectedAreaId === area.id;
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => setSelectedAreaId(area.id)}
                  className={`shrink-0 border-b-2 pb-2 text-xs font-medium transition ${
                    active
                      ? "border-[#325E3C] text-[#325E3C]"
                      : "border-transparent text-[#373E39]/65 hover:text-[#373E39]"
                  }`}
                >
                  {area.name} ({count})
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 pb-1.5">
            <button
              type="button"
              onClick={() => setAreasModalOpen(true)}
              className="text-xs font-medium text-[#373E39]/75 transition hover:text-[#325E3C]"
            >
              Gerenciar áreas
            </button>

            <button
              type="button"
              onClick={() => {
                setBatchMode((v) => !v);
                setSelectedIds({});
                setSelectedProfile("all");
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                batchMode
                  ? "border-[#325E3C] bg-[#325E3C] text-white"
                  : "border-[#CDBC99] bg-[#F7F5EE] text-[#325E3C] hover:bg-[#CDBC99]/25"
              }`}
            >
              {batchMode ? "Concluir rega" : "Modo Rega / Adubação"}
            </button>
          </div>
        </div>

        {/* Painel do Modo Rega / Adubação em Lote */}
        {batchMode && (
          <div className="space-y-4 rounded-2xl border border-[#CDBC99]/70 bg-[#F7F5EE] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#325E3C]">
                  Plano de Rega e Adubação
                </p>
                <p className="text-xs text-[#373E39]/70">
                  Selecione um grupo de necessidade ou toque nas plantas para registrar juntas
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBatchAction("Rega e Hidratação")}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                    batchAction === "Rega e Hidratação"
                      ? "bg-[#325E3C] text-white"
                      : "border border-[#CDBC99] bg-white text-[#373E39]"
                  }`}
                >
                  Reguei hoje
                </button>
                <button
                  type="button"
                  onClick={() => setBatchAction("Adubação Nutricional")}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                    batchAction === "Adubação Nutricional"
                      ? "bg-[#325E3C] text-white"
                      : "border border-[#CDBC99] bg-white text-[#373E39]"
                  }`}
                >
                  Adubei hoje
                </button>
                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="rounded-xl border border-[#CDBC99] bg-white px-3 py-1.5 text-xs font-medium text-[#373E39] hover:bg-[#EDE9DD]"
                >
                  Selecionar visíveis
                </button>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {CARE_PLANS.map((plan) => {
                const groupPlants = plants.filter(
                  (p) => p.care_profile === plan.profile
                );
                const isGroupActive = selectedProfile === plan.profile;
                return (
                  <div
                    key={plan.profile}
                    className={`flex flex-col justify-between rounded-xl border p-3 transition ${
                      isGroupActive
                        ? "border-[#325E3C] bg-white"
                        : "border-[#CDBC99]/55 bg-white/70"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[#325E3C]">
                          {plan.label}
                        </span>
                        <span className="text-[11px] text-[#373E39]/60">
                          {groupPlants.length}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#373E39]/80">
                        {batchAction === "Rega e Hidratação"
                          ? plan.wateringPlan
                          : plan.fertilizationPlan}
                      </p>
                    </div>

                    <div className="mt-3 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedProfile(isGroupActive ? "all" : plan.profile)
                        }
                        className={`flex-1 rounded-lg py-1 text-[11px] font-medium transition ${
                          isGroupActive
                            ? "bg-[#325E3C] text-white"
                            : "border border-[#CDBC99]/80 bg-[#F7F5EE] text-[#373E39]"
                        }`}
                      >
                        {isGroupActive ? "Todas" : "Filtrar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProfile(plan.profile);
                          const next = { ...selectedIds };
                          for (const gp of groupPlants) next[gp.id] = true;
                          setSelectedIds(next);
                        }}
                        className="rounded-lg border border-[#325E3C]/35 px-2.5 py-1 text-[11px] font-medium text-[#325E3C] hover:bg-[#325E3C]/10"
                      >
                        Marcar grupo
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={batchNotes}
                onChange={(e) => setBatchNotes(e.target.value)}
                placeholder={
                  batchAction === "Rega e Hidratação"
                    ? "Observação opcional (ex: rega leve)"
                    : "Produto utilizado (ex: NPK 10-10-10)"
                }
                className="flex-1 rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2 text-xs text-[#373E39] outline-none focus:border-[#325E3C]"
              />
              <button
                type="button"
                disabled={selectedCount === 0 || savingBatch}
                onClick={handleSaveBatch}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#325E3C] px-5 py-2 text-xs font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-50"
              >
                {savingBatch && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Salvar em {selectedCount}{" "}
                {selectedCount === 1 ? "planta" : "plantas"}
              </button>
            </div>
          </div>
        )}

        {/* Busca, Filtro e Nova Planta */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#373E39]/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome ou código..."
              className="w-full rounded-xl border border-[#CDBC99]/60 bg-[#F7F5EE] py-2 pl-10 pr-4 text-sm text-[#373E39] outline-none transition focus:border-[#325E3C] focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | PlantStatus)
              }
              className="rounded-xl border border-[#CDBC99]/60 bg-[#F7F5EE] px-3.5 py-2 text-xs font-medium text-[#373E39] outline-none focus:border-[#325E3C]"
            >
              <option value="all">Todos os status</option>
              <option value="Saudável">Saudável</option>
              <option value="Atenção">Atenção</option>
              <option value="Em Tratamento">Em Tratamento</option>
            </select>

            <button
              type="button"
              onClick={() => setNewPlantModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#325E3C] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#274a2f]"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova planta
            </button>
          </div>
        </div>
      </section>

      {/* Grade de Plantas — visual limpo de diário botânico */}
      {filteredPlants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CDBC99] bg-[#F7F5EE] p-10 text-center">
          <p className="text-sm font-medium text-[#325E3C]">
            Nenhuma planta encontrada
          </p>
          <p className="mt-1 text-xs text-[#373E39]/70">
            Ajuste os filtros ou cadastre uma nova planta nesta área.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {filteredPlants.map((plant) => {
            const area = plant.area_id ? areaMap[plant.area_id] : null;
            const photoUrl = initialPhotoUrls[plant.id];
            const isSelected = !!selectedIds[plant.id];

            const cardContent = (
              <>
                <div
                  className={`relative aspect-[9/16] w-full overflow-hidden rounded-xl border bg-[#F7F5EE] transition ${
                    isSelected
                      ? "border-[#325E3C] ring-2 ring-[#325E3C]/25"
                      : "border-[#CDBC99]/50 group-hover:border-[#325E3C]/50"
                  }`}
                >
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={plant.popular_name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                      <Camera className="h-5 w-5 text-[#CDBC99]" />
                      <span className="mt-2 text-[11px] text-[#373E39]/50">
                        Sem foto
                      </span>
                    </div>
                  )}

                  {batchMode && (
                    <div
                      className={`absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border transition ${
                        isSelected
                          ? "border-[#325E3C] bg-[#325E3C] text-white"
                          : "border-[#CDBC99] bg-white/90 text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>

                <div className="mt-2.5 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#373E39]/60">
                    <span>
                      {plant.code}
                      {area ? ` · ${area.name}` : ""}
                    </span>
                    {plant.status !== "Saudável" && (
                      <span className="font-medium text-[#325E3C]">
                        {plant.status}
                      </span>
                    )}
                  </div>
                  <h3 className="line-clamp-1 text-sm font-semibold text-[#325E3C]">
                    {plant.popular_name}
                  </h3>
                  {plant.scientific_name && (
                    <p className="line-clamp-1 text-xs italic text-[#373E39]/65">
                      {plant.scientific_name}
                    </p>
                  )}
                </div>
              </>
            );

            if (batchMode) {
              return (
                <button
                  key={plant.id}
                  type="button"
                  onClick={() => toggleSelectPlant(plant.id)}
                  className="group text-left"
                >
                  {cardContent}
                </button>
              );
            }

            return (
              <Link
                key={plant.id}
                href={`/plants/${plant.id}`}
                className="group block"
              >
                {cardContent}
              </Link>
            );
          })}
        </div>
      )}

      <AreaManagerModal
        open={areasModalOpen}
        onClose={() => setAreasModalOpen(false)}
        areas={areas}
        userId={userId}
        onAreasChange={setAreas}
      />

      <NewPlantModal
        open={newPlantModalOpen}
        onClose={() => setNewPlantModalOpen(false)}
        areas={areas}
        existingCodesCount={plants.length}
        userId={userId}
        onCreated={(plant) => setPlants((prev) => [...prev, plant])}
        onAreaCreated={(area) => setAreas((prev) => [...prev, area])}
      />
    </div>
  );
}
