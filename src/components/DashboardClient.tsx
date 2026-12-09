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
import { PhotoUploadModal } from "./PhotoUploadModal";
import { HouseFloorPlan } from "./HouseFloorPlan";

type DashboardClientProps = {
  userId: string;
  initialAreas: Area[];
  initialPlants: Plant[];
  initialPendingLogs: CareLog[];
  initialPhotoUrls: Record<string, string>;
  initialLastWatered: Record<string, string>;
};

function daysSince(dateStr?: string) {
  if (!dateStr) return null;
  const then = new Date(`${dateStr}T12:00:00`);
  const now = new Date();
  const diff = Math.floor(
    (now.getTime() - then.getTime()) / (1000 * 60 * 60 * 24)
  );
  return Math.max(0, diff);
}

export function DashboardClient({
  userId,
  initialAreas,
  initialPlants,
  initialPendingLogs,
  initialPhotoUrls,
  initialLastWatered,
}: DashboardClientProps) {
  const supabase = createClient();

  const [areas, setAreas] = useState<Area[]>(initialAreas);
  const [plants, setPlants] = useState<Plant[]>(initialPlants);
  const [pendingLogs] = useState<CareLog[]>(initialPendingLogs);
  const [photoUrls, setPhotoUrls] =
    useState<Record<string, string>>(initialPhotoUrls);

  const [viewMode, setViewMode] = useState<"rooms" | "map">("rooms");
  const [selectedProfile, setSelectedProfile] = useState<"all" | CareProfile>(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | PlantStatus>("all");
  const [search, setSearch] = useState("");

  const [areasModalOpen, setAreasModalOpen] = useState(false);
  const [newPlantModalOpen, setNewPlantModalOpen] = useState(false);
  const [photoModalPlant, setPhotoModalPlant] = useState<Plant | null>(null);

  // Modo Rega / Adubação em lote
  const todayStr = new Date().toISOString().slice(0, 10);
  const [batchMode, setBatchMode] = useState(false);
  const [batchAction, setBatchAction] = useState<
    "Rega e Hidratação" | "Adubação Nutricional"
  >("Rega e Hidratação");
  const [batchDate, setBatchDate] = useState(todayStr);
  const [batchNotes, setBatchNotes] = useState("");
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [savingBatch, setSavingBatch] = useState(false);
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);
  const [lastBatchUndo, setLastBatchUndo] = useState<{
    logIds: string[];
    prevWatered: Record<string, string>;
  } | null>(null);
  const [lastWatered, setLastWatered] =
    useState<Record<string, string>>(initialLastWatered);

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
      if (selectedProfile !== "all" && p.care_profile !== selectedProfile)
        return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.code} ${p.popular_name} ${p.scientific_name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [plants, selectedProfile, statusFilter, search]);

  // Agrupa plantas por cômodo (espaços separados)
  const roomSections = useMemo(() => {
    const sections = areas.map((area) => ({
      area,
      items: filteredPlants.filter((p) => p.area_id === area.id),
    }));
    const unassigned = filteredPlants.filter(
      (p) => !p.area_id || !areaMap[p.area_id]
    );
    return { sections, unassigned };
  }, [areas, areaMap, filteredPlants]);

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
    const defaultNote =
      batchAction === "Rega e Hidratação"
        ? "Rega registrada em lote no Modo Rega."
        : "Adubação registrada em lote no Modo Rega.";

    const rows = ids.map((plantId) => ({
      user_id: userId,
      plant_id: plantId,
      performed_at: batchDate || todayStr,
      care_type: batchAction,
      details: batchNotes.trim() || defaultNote,
      status: "Concluído" as const,
    }));

    const { data: inserted, error } = await supabase
      .from("care_logs")
      .insert(rows)
      .select("id");
    setSavingBatch(false);

    if (!error) {
      const prevWatered = { ...lastWatered };
      if (batchAction === "Rega e Hidratação") {
        const nextWatered = { ...lastWatered };
        for (const id of ids) {
          if (!nextWatered[id] || batchDate >= nextWatered[id]) {
            nextWatered[id] = batchDate;
          }
        }
        setLastWatered(nextWatered);
      }
      setLastBatchUndo({
        logIds: (inserted ?? []).map((r) => r.id),
        prevWatered,
      });
      setBatchFeedback(
        `${batchAction === "Rega e Hidratação" ? "Rega" : "Adubação"} registrada em ${ids.length} ${
          ids.length === 1 ? "planta" : "plantas"
        }.`
      );
      setSelectedIds({});
      setBatchNotes("");
      setBatchMode(false);
    }
  }

  async function handleUndoBatch() {
    if (!lastBatchUndo) return;
    if (lastBatchUndo.logIds.length > 0) {
      await supabase
        .from("care_logs")
        .delete()
        .in("id", lastBatchUndo.logIds);
    }
    setLastWatered(lastBatchUndo.prevWatered);
    setLastBatchUndo(null);
    setBatchFeedback(null);
  }

  function renderPlantCard(plant: Plant) {
    const photoUrl = photoUrls[plant.id];
    const isSelected = !!selectedIds[plant.id];

    return (
      <article key={plant.id} className="group">
        <div
          onClick={batchMode ? () => toggleSelectPlant(plant.id) : undefined}
          className={`relative aspect-[9/16] w-full overflow-hidden rounded-xl border bg-[#F7F5EE] transition ${
            batchMode ? "cursor-pointer" : ""
          } ${
            isSelected
              ? "border-[#325E3C] ring-2 ring-[#325E3C]/25"
              : "border-[#CDBC99]/50 group-hover:border-[#325E3C]/50"
          }`}
        >
          {batchMode ? (
            photoUrl ? (
              <img
                src={photoUrl}
                alt={plant.popular_name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                <Camera className="h-5 w-5 text-[#CDBC99]" />
                <span className="mt-2 text-[11px] text-[#373E39]/50">
                  Sem foto
                </span>
              </div>
            )
          ) : (
            <Link href={`/plants/${plant.id}`} className="block h-full w-full">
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
                    Adicionar foto
                  </span>
                </div>
              )}
            </Link>
          )}

          {/* Botão direto de câmera para adicionar foto na hora */}
          {!batchMode && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setPhotoModalPlant(plant);
              }}
              title="Adicionar foto"
              className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-xl border border-[#CDBC99]/80 bg-[#F7F5EE]/95 text-[#325E3C] transition hover:bg-white"
            >
              <Camera className="h-4 w-4" />
            </button>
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

        <Link
          href={`/plants/${plant.id}`}
          onClick={
            batchMode
              ? (e) => {
                  e.preventDefault();
                  toggleSelectPlant(plant.id);
                }
              : undefined
          }
          className="mt-2.5 block space-y-0.5"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#373E39]/60">
            <span>{plant.code}</span>
            {plant.status !== "Saudável" && (
              <span className="font-medium text-[#325E3C]">{plant.status}</span>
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
          {(() => {
            const d = daysSince(lastWatered[plant.id]);
            if (d === null) return null;
            const overdue =
              plant.watering_interval_days !== null &&
              d > plant.watering_interval_days;
            return (
              <p
                className={`pt-0.5 text-[11px] ${
                  overdue ? "font-medium text-amber-800" : "text-[#373E39]/55"
                }`}
              >
                {d === 0
                  ? "Regada hoje"
                  : overdue
                  ? `Regada há ${d}d (ideal ${plant.watering_interval_days}d)`
                  : `Regada há ${d}d`}
              </p>
            );
          })()}
        </Link>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-7">
      {batchFeedback && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#325E3C]/25 bg-[#F7F5EE] px-4 py-3 text-xs font-medium text-[#325E3C]">
          <span>{batchFeedback}</span>
          <div className="flex items-center gap-3">
            {lastBatchUndo && (
              <button
                type="button"
                onClick={handleUndoBatch}
                className="underline hover:text-[#274a2f]"
              >
                Desfazer
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setBatchFeedback(null);
                setLastBatchUndo(null);
              }}
              className="text-[#373E39]/60 hover:text-[#373E39]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Atenção e acompanhamento */}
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

      {/* Barra principal: Cômodos vs Planta da Casa + Ações */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CDBC99]/50 pb-2">
          <nav aria-label="Visualização" className="flex gap-6">
            <button
              type="button"
              onClick={() => setViewMode("rooms")}
              className={`border-b-2 pb-2 text-xs font-medium transition ${
                viewMode === "rooms"
                  ? "border-[#325E3C] text-[#325E3C]"
                  : "border-transparent text-[#373E39]/65 hover:text-[#373E39]"
              }`}
            >
              Por Cômodo
            </button>

            <button
              type="button"
              onClick={() => {
                setViewMode("map");
                setBatchMode(false);
              }}
              className={`border-b-2 pb-2 text-xs font-medium transition ${
                viewMode === "map"
                  ? "border-[#325E3C] text-[#325E3C]"
                  : "border-transparent text-[#373E39]/65 hover:text-[#373E39]"
              }`}
            >
              Planta da Casa
            </button>
          </nav>

          <div className="flex items-center gap-3 pb-1.5">
            <button
              type="button"
              onClick={() => setAreasModalOpen(true)}
              className="text-xs font-medium text-[#373E39]/75 transition hover:text-[#325E3C]"
            >
              Gerenciar áreas
            </button>

            {viewMode === "rooms" && (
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
            )}
          </div>
        </div>

        {/* Painel do Modo Rega / Adubação em Lote */}
        {batchMode && viewMode === "rooms" && (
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
                type="date"
                value={batchDate}
                max={todayStr}
                onChange={(e) => setBatchDate(e.target.value)}
                aria-label="Data do registro"
                className="rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-xs text-[#373E39] outline-none focus:border-[#325E3C]"
              />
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

        {/* Busca e Nova Planta */}
        {viewMode === "rooms" && (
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
        )}
      </section>

      {/* Conteúdo: Planta da Casa OU Espaços Separados por Cômodo */}
      {viewMode === "map" ? (
        <HouseFloorPlan
          areas={areas}
          plants={plants}
          photoUrls={photoUrls}
          onPlantMoved={(updated) => {
            setPlants((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p))
            );
          }}
          onAreaMoved={(updatedArea) => {
            setAreas((prev) =>
              prev.map((a) => (a.id === updatedArea.id ? updatedArea : a))
            );
          }}
          onQuickPhoto={(plant) => setPhotoModalPlant(plant)}
        />
      ) : filteredPlants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CDBC99] bg-[#F7F5EE] p-10 text-center">
          <p className="text-sm font-medium text-[#325E3C]">
            Nenhuma planta encontrada
          </p>
          <p className="mt-1 text-xs text-[#373E39]/70">
            Ajuste os filtros ou cadastre uma nova planta.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {roomSections.sections.map(({ area, items }) => {
            if (items.length === 0 && search.trim()) return null;
            return (
              <section key={area.id} className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#CDBC99]/40 pb-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#325E3C]">
                      {area.name}
                    </h2>
                    {(area.light_level || area.environment_notes) && (
                      <p className="text-xs text-[#373E39]/65">
                        {[area.light_level, area.environment_notes]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-[#373E39]/60">
                    {items.length} {items.length === 1 ? "planta" : "plantas"}
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="text-xs text-[#373E39]/55">
                    Nenhuma planta neste cômodo ainda.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
                    {items.map(renderPlantCard)}
                  </div>
                )}
              </section>
            );
          })}

          {roomSections.unassigned.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#CDBC99]/40 pb-2">
                <h2 className="text-base font-semibold text-[#325E3C]">
                  Sem área definida
                </h2>
                <span className="text-xs text-[#373E39]/60">
                  {roomSections.unassigned.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
                {roomSections.unassigned.map(renderPlantCard)}
              </div>
            </section>
          )}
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

      <PhotoUploadModal
        open={!!photoModalPlant}
        onClose={() => setPhotoModalPlant(null)}
        plant={photoModalPlant}
        userId={userId}
        onUploaded={(plantId, _photo, signedUrl, updatedCoverPath) => {
          setPhotoUrls((prev) => ({ ...prev, [plantId]: signedUrl }));
          setPlants((prev) =>
            prev.map((p) =>
              p.id === plantId
                ? { ...p, cover_photo_path: updatedCoverPath }
                : p
            )
          );
        }}
      />
    </div>
  );
}
