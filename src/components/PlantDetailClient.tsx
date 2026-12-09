"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, Check, Pencil, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CARE_PLANS, CARE_PLAN_MAP } from "@/lib/care-plans";
import type {
  Area,
  CareLog,
  CareProfile,
  Pathology,
  Plant,
  PlantPhoto,
  PlantStatus,
} from "@/types/database";
import { QuickCareModal } from "./QuickCareModal";
import { PhotoUploadModal } from "./PhotoUploadModal";
import { BeforeAfterComparator } from "./BeforeAfterComparator";
import { PhotoLightbox } from "./PhotoLightbox";
import { EditPlantModal } from "./EditPlantModal";
import { PathologyModal } from "./PathologyModal";

type PhotoWithUrl = PlantPhoto & { url: string };

type PlantDetailClientProps = {
  userId: string;
  initialPlant: Plant;
  areas: Area[];
  initialLogs: CareLog[];
  initialPathologies: Pathology[];
  initialPhotos: PhotoWithUrl[];
};

const STATUS_OPTIONS: PlantStatus[] = ["Saudável", "Atenção", "Em Tratamento"];

const PHOTO_TYPE_LABEL: Record<PlantPhoto["photo_type"], string> = {
  growth: "Crescimento",
  pathology: "Patologia",
  general: "Geral",
};

function formatTimeAtHome(dateStr: string | null) {
  if (!dateStr) return null;
  const start = new Date(`${dateStr}T12:00:00`);
  const now = new Date();
  const months =
    (now.getFullYear() - start.getFullYear()) * 12 +
    (now.getMonth() - start.getMonth());
  if (months < 1) return "há menos de 1 mês";
  if (months < 12) return `há ${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return rem > 0
    ? `há ${years} ${years === 1 ? "ano" : "anos"} e ${rem} ${rem === 1 ? "mês" : "meses"}`
    : `há ${years} ${years === 1 ? "ano" : "anos"}`;
}

export function PlantDetailClient({
  userId,
  initialPlant,
  areas,
  initialLogs,
  initialPathologies,
  initialPhotos,
}: PlantDetailClientProps) {
  const router = useRouter();
  const supabase = createClient();

  const [plant, setPlant] = useState<Plant>(initialPlant);
  const [logs, setLogs] = useState<CareLog[]>(initialLogs);
  const [pathologies, setPathologies] =
    useState<Pathology[]>(initialPathologies);
  const [photos, setPhotos] = useState<PhotoWithUrl[]>(initialPhotos);
  const [photoTagFilter, setPhotoTagFilter] = useState<
    "all" | PlantPhoto["photo_type"]
  >("all");
  const [tab, setTab] = useState<"fotos" | "manejo" | "patologias">("fotos");

  const [careModalOpen, setCareModalOpen] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [pathologyModalOpen, setPathologyModalOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [savingField, setSavingField] = useState(false);

  const area = areas.find((a) => a.id === plant.area_id);

  const filteredPhotos = photos.filter(
    (p) => photoTagFilter === "all" || p.photo_type === photoTagFilter
  );

  async function handleStatusChange(newStatus: PlantStatus) {
    setSavingField(true);
    setPlant((prev) => ({ ...prev, status: newStatus }));
    await supabase
      .from("plants")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", plant.id);
    setSavingField(false);
  }

  async function handleAreaChange(newAreaId: string) {
    setSavingField(true);
    setPlant((prev) => ({ ...prev, area_id: newAreaId || null }));
    await supabase
      .from("plants")
      .update({
        area_id: newAreaId || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", plant.id);
    setSavingField(false);
  }

  async function handleAcquiredAtChange(newDate: string) {
    setSavingField(true);
    setPlant((prev) => ({ ...prev, acquired_at: newDate || null }));
    await supabase
      .from("plants")
      .update({
        acquired_at: newDate || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", plant.id);
    setSavingField(false);
  }

  async function handleCareProfileChange(newProfile: string) {
    const val = (newProfile || null) as CareProfile | null;
    setSavingField(true);
    setPlant((prev) => ({ ...prev, care_profile: val }));
    await supabase
      .from("plants")
      .update({
        care_profile: val,
        updated_at: new Date().toISOString(),
      })
      .eq("id", plant.id);
    setSavingField(false);
  }

  async function handleDeletePhoto(photo: PhotoWithUrl) {
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    await supabase.storage.from("plant-photos").remove([photo.storage_path]);
    await supabase.from("plant_photos").delete().eq("id", photo.id);

    if (plant.cover_photo_path === photo.storage_path) {
      const nextCover =
        photos.find((p) => p.id !== photo.id)?.storage_path ?? null;
      await supabase
        .from("plants")
        .update({ cover_photo_path: nextCover })
        .eq("id", plant.id);
      setPlant((prev) => ({ ...prev, cover_photo_path: nextCover }));
    }
  }

  async function handleDeleteLog(logId: string) {
    setLogs((prev) => prev.filter((l) => l.id !== logId));
    await supabase.from("care_logs").delete().eq("id", logId);
  }

  async function handleResolvePathology(pat: Pathology) {
    const today = new Date().toISOString().slice(0, 10);
    const updatedList = pathologies.map((p) =>
      p.id === pat.id ? { ...p, status: "Resolvido" as const, resolved_at: today } : p
    );
    setPathologies(updatedList);

    await supabase
      .from("pathologies")
      .update({
        status: "Resolvido",
        resolved_at: today,
        updated_at: new Date().toISOString(),
      })
      .eq("id", pat.id);

    const stillActive = updatedList.some((p) => p.status !== "Resolvido");
    if (!stillActive && plant.status !== "Saudável") {
      setPlant((prev) => ({ ...prev, status: "Saudável" }));
      await supabase
        .from("plants")
        .update({
          status: "Saudável",
          updated_at: new Date().toISOString(),
        })
        .eq("id", plant.id);
    }
  }

  const timeAtHome = formatTimeAtHome(plant.acquired_at);

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-7">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#373E39]/70 transition hover:text-[#325E3C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Todas as plantas
        </Link>

        <button
          type="button"
          onClick={() => setEditModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#CDBC99]/80 bg-[#F7F5EE] px-3 py-1.5 text-xs font-medium text-[#373E39] transition hover:bg-[#CDBC99]/25"
        >
          <Pencil className="h-3.5 w-3.5" />
          Editar ficha
        </button>
      </div>

      {/* Cabeçalho editorial do Prontuário */}
      <section className="space-y-6 rounded-2xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#373E39]/60">
              {plant.code}
              {area ? ` · ${area.name}` : ""}
              {savingField ? " · Salvando..." : ""}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#325E3C]">
              {plant.popular_name}
            </h1>
            {plant.scientific_name && (
              <p className="text-sm italic text-[#373E39]/70">
                {plant.scientific_name}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={plant.area_id ?? ""}
              onChange={(e) => handleAreaChange(e.target.value)}
              aria-label="Área da planta"
              className="rounded-xl border border-[#CDBC99]/75 bg-white px-3 py-1.5 text-xs font-medium text-[#373E39] outline-none focus:border-[#325E3C]"
            >
              <option value="">Sem área</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <select
              value={plant.status}
              onChange={(e) => handleStatusChange(e.target.value as PlantStatus)}
              aria-label="Status geral"
              className="rounded-xl border border-[#CDBC99]/75 bg-white px-3 py-1.5 text-xs font-medium text-[#373E39] outline-none focus:border-[#325E3C]"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <select
              value={plant.care_profile ?? ""}
              onChange={(e) => handleCareProfileChange(e.target.value)}
              aria-label="Nível de necessidade"
              className="rounded-xl border border-[#CDBC99]/75 bg-white px-3 py-1.5 text-xs font-medium text-[#373E39] outline-none focus:border-[#325E3C]"
            >
              <option value="">Plano de cuidado</option>
              {CARE_PLANS.map((plan) => (
                <option key={plan.profile} value={plan.profile}>
                  {plan.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Origem, Resumo Botânico e Tempo na Casa */}
        <div className="space-y-3 border-t border-[#CDBC99]/40 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-medium text-[#325E3C]">Origem: </span>
              <span className="text-[#373E39]">
                {plant.origin || "Não informada"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="acquired-at"
                className="font-medium text-[#325E3C]"
              >
                Na casa desde:
              </label>
              <input
                id="acquired-at"
                type="date"
                value={plant.acquired_at ?? ""}
                onChange={(e) => handleAcquiredAtChange(e.target.value)}
                className="rounded-lg border border-[#CDBC99]/70 bg-white px-2 py-1 text-xs text-[#373E39] outline-none focus:border-[#325E3C]"
              />
              {timeAtHome && (
                <span className="text-[11px] text-[#373E39]/65">
                  ({timeAtHome})
                </span>
              )}
            </div>
          </div>

          {plant.botanical_summary && (
            <p className="text-sm leading-relaxed text-[#373E39]/85">
              {plant.botanical_summary}
            </p>
          )}
        </div>

        {/* Ficha Agronômica */}
        <dl className="grid gap-5 border-t border-[#CDBC99]/40 pt-5 sm:grid-cols-3">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#325E3C]">
              Rega Ideal
            </dt>
            <dd className="mt-1 text-xs leading-relaxed text-[#373E39]">
              {plant.watering_notes || "Não informado"}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#325E3C]">
              Substrato Ideal
            </dt>
            <dd className="mt-1 text-xs leading-relaxed text-[#373E39]">
              {plant.ideal_substrate || "Não informado"}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#325E3C]">
              Última Adubação
            </dt>
            <dd className="mt-1 text-xs leading-relaxed text-[#373E39]">
              {plant.last_fertilization_notes || "Sem registro recente"}
            </dd>
          </div>
        </dl>

        {(plant.current_diagnosis ||
          (plant.care_profile && CARE_PLAN_MAP[plant.care_profile])) && (
          <div className="space-y-2 border-t border-[#CDBC99]/40 pt-4 text-xs leading-relaxed text-[#373E39]">
            {plant.current_diagnosis && (
              <p>
                <span className="font-semibold text-[#325E3C]">
                  Estado atual:{" "}
                </span>
                {plant.current_diagnosis}
              </p>
            )}
            {plant.care_profile && CARE_PLAN_MAP[plant.care_profile] && (
              <p className="text-[#373E39]/80">
                <span className="font-semibold text-[#325E3C]">
                  Plano {CARE_PLAN_MAP[plant.care_profile].label}:{" "}
                </span>
                {CARE_PLAN_MAP[plant.care_profile].wateringPlan}{" "}
                {CARE_PLAN_MAP[plant.care_profile].fertilizationPlan}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Abas em linha limpa */}
      <div className="flex gap-6 border-b border-[#CDBC99]/50">
        <button
          type="button"
          onClick={() => setTab("fotos")}
          className={`border-b-2 pb-2.5 text-xs font-medium transition ${
            tab === "fotos"
              ? "border-[#325E3C] text-[#325E3C]"
              : "border-transparent text-[#373E39]/65 hover:text-[#373E39]"
          }`}
        >
          Crescimento ({photos.length})
        </button>

        <button
          type="button"
          onClick={() => setTab("manejo")}
          className={`border-b-2 pb-2.5 text-xs font-medium transition ${
            tab === "manejo"
              ? "border-[#325E3C] text-[#325E3C]"
              : "border-transparent text-[#373E39]/65 hover:text-[#373E39]"
          }`}
        >
          Manejos ({logs.length})
        </button>

        <button
          type="button"
          onClick={() => setTab("patologias")}
          className={`border-b-2 pb-2.5 text-xs font-medium transition ${
            tab === "patologias"
              ? "border-[#325E3C] text-[#325E3C]"
              : "border-transparent text-[#373E39]/65 hover:text-[#373E39]"
          }`}
        >
          Patologias ({pathologies.length})
        </button>
      </div>

      {/* Aba Crescimento (Fotos + Comparador + Lightbox) */}
      {tab === "fotos" && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#325E3C]">
                Galeria de Acompanhamento
              </h2>
              <p className="text-xs text-[#373E39]/70">
                Toque em qualquer foto para ampliar e inspecionar detalhes
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#325E3C] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#274a2f]"
            >
              <Camera className="h-3.5 w-3.5" />
              Nova foto
            </button>
          </div>

          {photos.length >= 2 && <BeforeAfterComparator photos={photos} />}

          {photos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "Todas"],
                  ["growth", "Crescimento"],
                  ["pathology", "Patologia"],
                  ["general", "Geral"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPhotoTagFilter(val)}
                  className={`rounded-xl border px-3 py-1 text-xs font-medium transition ${
                    photoTagFilter === val
                      ? "border-[#325E3C] bg-[#325E3C] text-white"
                      : "border-[#CDBC99]/70 bg-[#F7F5EE] text-[#373E39]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {photos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CDBC99] bg-[#F7F5EE] p-10 text-center">
              <Camera className="mx-auto h-6 w-6 text-[#CDBC99]" />
              <p className="mt-2 text-sm font-medium text-[#325E3C]">
                Nenhuma foto registrada ainda
              </p>
              <p className="mt-1 text-xs text-[#373E39]/70">
                Adicione a primeira foto para iniciar o diário visual desta planta.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {filteredPhotos.map((photo, idx) => (
                <article key={photo.id} className="space-y-2">
                  <div className="relative aspect-[9/16] w-full overflow-hidden rounded-xl border border-[#CDBC99]/50 bg-[#F7F5EE]">
                    {photo.url && (
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        className="block h-full w-full"
                      >
                        <img
                          src={photo.url}
                          alt={photo.notes || plant.popular_name}
                          className="h-full w-full object-cover transition duration-200 hover:scale-[1.02]"
                        />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo)}
                      title="Excluir foto"
                      className="absolute right-2 top-2 rounded-lg bg-[#F7F5EE]/90 p-1.5 text-[#373E39]/75 transition hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[#325E3C]">
                        {new Date(photo.taken_at).toLocaleDateString("pt-BR")}
                      </span>
                      <span className="text-[#373E39]/60">
                        {PHOTO_TYPE_LABEL[photo.photo_type]}
                      </span>
                    </div>
                    {photo.notes && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#373E39]/85">
                        {photo.notes}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Aba Manejos */}
      {tab === "manejo" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#325E3C]">
              Histórico de Manutenção
            </h2>
            <button
              type="button"
              onClick={() => setCareModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#325E3C] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#274a2f]"
            >
              <Plus className="h-3.5 w-3.5" />
              Registrar manejo
            </button>
          </div>

          {logs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CDBC99] bg-[#F7F5EE] p-8 text-center text-xs text-[#373E39]/70">
              Nenhum manejo registrado para esta planta ainda.
            </div>
          ) : (
            <div className="divide-y divide-[#CDBC99]/40 rounded-2xl border border-[#CDBC99]/55 bg-[#F7F5EE]">
              {logs.map((log) => (
                <div key={log.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {log.code && (
                        <span className="text-[11px] text-[#373E39]/60">
                          {log.code}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-[#325E3C]">
                        {log.care_type}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#373E39]/70">
                      <span>
                        {new Date(`${log.performed_at}T12:00:00`).toLocaleDateString(
                          "pt-BR"
                        )}
                      </span>
                      <span className="font-medium text-[#325E3C]">
                        {log.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.id)}
                        title="Excluir registro"
                        className="text-[#373E39]/50 transition hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {log.details && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#373E39]/85">
                      {log.details}
                    </p>
                  )}

                  {log.next_review_at && (
                    <p className="mt-1.5 text-[11px] text-[#325E3C]">
                      Próxima revisão:{" "}
                      {new Date(`${log.next_review_at}T12:00:00`).toLocaleDateString(
                        "pt-BR"
                      )}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Aba Patologias */}
      {tab === "patologias" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#325E3C]">
              Acompanhamento Clínico
            </h2>
            <button
              type="button"
              onClick={() => setPathologyModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#325E3C] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#274a2f]"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova patologia
            </button>
          </div>

          {pathologies.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CDBC99] bg-[#F7F5EE] p-8 text-center text-xs text-[#373E39]/70">
              Nenhuma patologia registrada para esta planta.
            </div>
          ) : (
            <div className="divide-y divide-[#CDBC99]/40 rounded-2xl border border-[#CDBC99]/55 bg-[#F7F5EE]">
              {pathologies.map((pat) => (
                <div key={pat.id} className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#325E3C]">
                        {pat.title}
                      </h3>
                      <p className="text-[11px] text-[#373E39]/60">
                        Início:{" "}
                        {new Date(`${pat.started_at}T12:00:00`).toLocaleDateString(
                          "pt-BR"
                        )}
                        {pat.resolved_at &&
                          ` · Resolvido em ${new Date(
                            `${pat.resolved_at}T12:00:00`
                          ).toLocaleDateString("pt-BR")}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-[#373E39]/75">
                        {pat.status} · {pat.severity}
                      </span>
                      {pat.status !== "Resolvido" && (
                        <button
                          type="button"
                          onClick={() => handleResolvePathology(pat)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#325E3C]/35 bg-white px-2.5 py-1 text-[11px] font-medium text-[#325E3C] transition hover:bg-[#325E3C] hover:text-white"
                        >
                          <Check className="h-3 w-3" />
                          Marcar como resolvida
                        </button>
                      )}
                    </div>
                  </div>

                  {pat.diagnosis && (
                    <p className="text-xs text-[#373E39]/85">
                      <span className="font-medium text-[#325E3C]">
                        Diagnóstico:{" "}
                      </span>
                      {pat.diagnosis}
                    </p>
                  )}
                  {pat.treatment_protocol && (
                    <p className="text-xs text-[#373E39]/85">
                      <span className="font-medium text-[#325E3C]">
                        Protocolo:{" "}
                      </span>
                      {pat.treatment_protocol}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <QuickCareModal
        plant={careModalOpen ? plant : null}
        userId={userId}
        onClose={() => setCareModalOpen(false)}
        onSaved={(log) => setLogs((prev) => [log, ...prev])}
      />

      <PhotoUploadModal
        open={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        plant={plant}
        userId={userId}
        onUploaded={(_plantId, photo, signedUrl, updatedCoverPath) => {
          setPhotos((prev) => [{ ...photo, url: signedUrl }, ...prev]);
          setPlant((prev) => ({
            ...prev,
            cover_photo_path: updatedCoverPath,
          }));
        }}
      />

      <EditPlantModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        plant={plant}
        onUpdated={(updated) => setPlant(updated)}
        onDeleted={() => {
          router.push("/");
          router.refresh();
        }}
      />

      <PathologyModal
        open={pathologyModalOpen}
        onClose={() => setPathologyModalOpen(false)}
        plant={plant}
        userId={userId}
        onCreated={(pat) => {
          setPathologies((prev) => [pat, ...prev]);
          setPlant((prev) => ({ ...prev, status: "Em Tratamento" }));
        }}
      />

      <PhotoLightbox
        photos={filteredPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </main>
  );
}
