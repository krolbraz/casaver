"use client";

import { useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CARE_PLANS } from "@/lib/care-plans";
import type { Area, CareProfile, Plant, PlantStatus } from "@/types/database";

type NewPlantModalProps = {
  open: boolean;
  onClose: () => void;
  areas: Area[];
  existingCodesCount: number;
  userId: string;
  onCreated: (plant: Plant) => void;
  onAreaCreated: (area: Area) => void;
};

export function NewPlantModal({
  open,
  onClose,
  areas,
  existingCodesCount,
  userId,
  onCreated,
  onAreaCreated,
}: NewPlantModalProps) {
  const supabase = createClient();

  const nextCode = `PLN-${String(existingCodesCount + 1).padStart(2, "0")}`;

  const [code, setCode] = useState(nextCode);
  const [popularName, setPopularName] = useState("");
  const [scientificName, setScientificName] = useState("");
  const [origin, setOrigin] = useState("");
  const [botanicalSummary, setBotanicalSummary] = useState("");
  const [acquiredAt, setAcquiredAt] = useState("");
  const [areaId, setAreaId] = useState(areas[0]?.id ?? "");
  const [newAreaName, setNewAreaName] = useState("");
  const [creatingArea, setCreatingArea] = useState(false);
  const [wateringDays, setWateringDays] = useState("7");
  const [wateringNotes, setWateringNotes] = useState("");
  const [idealSubstrate, setIdealSubstrate] = useState("");
  const [careProfile, setCareProfile] = useState<CareProfile>("Moderada");
  const [status, setStatus] = useState<PlantStatus>("Saudável");
  const [diagnosis, setDiagnosis] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  async function handleQuickAreaCreate() {
    if (!newAreaName.trim()) return;
    setCreatingArea(true);
    const { data, error } = await supabase
      .from("areas")
      .insert({
        user_id: userId,
        name: newAreaName.trim(),
        icon: null,
        sort_order: areas.length + 1,
      })
      .select()
      .single();
    setCreatingArea(false);

    if (!error && data) {
      const created = data as Area;
      onAreaCreated(created);
      setAreaId(created.id);
      setNewAreaName("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!popularName.trim()) return;

    setSaving(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from("plants")
      .insert({
        user_id: userId,
        area_id: areaId || null,
        code: code.trim() || nextCode,
        popular_name: popularName.trim(),
        scientific_name: scientificName.trim() || null,
        origin: origin.trim() || null,
        botanical_summary: botanicalSummary.trim() || null,
        acquired_at: acquiredAt || null,
        care_profile: careProfile,
        watering_interval_days: wateringDays ? Number(wateringDays) : null,
        watering_notes: wateringNotes.trim() || null,
        ideal_substrate: idealSubstrate.trim() || null,
        status,
        current_diagnosis: diagnosis.trim() || null,
      })
      .select()
      .single();

    setSaving(false);

    if (error) {
      setErrorMsg(
        error.code === "23505"
          ? "Já existe uma planta com esse código."
          : "Não foi possível salvar a planta."
      );
      return;
    }

    onCreated(data as Plant);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#373E39]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-6 sm:rounded-3xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#325E3C]">
              Nova Planta
            </h2>
            <p className="text-xs text-[#373E39]/75">
              Escolha a área e registre a ficha inicial
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#373E39]/70 transition hover:bg-[#EDE9DD]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Código
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>

            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Nome Popular *
              </label>
              <input
                type="text"
                required
                value={popularName}
                onChange={(e) => setPopularName(e.target.value)}
                placeholder="Ex: Zamioculca"
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Nome Científico
              </label>
              <input
                type="text"
                value={scientificName}
                onChange={(e) => setScientificName(e.target.value)}
                placeholder="Ex: Zamioculcas zamiifolia"
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Origem
              </label>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="Ex: África Oriental"
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Sobre a planta
            </label>
            <textarea
              rows={2}
              value={botanicalSummary}
              onChange={(e) => setBotanicalSummary(e.target.value)}
              placeholder="Breve descrição sobre características ou cuidados da espécie"
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Na casa desde
              </label>
              <input
                type="date"
                value={acquiredAt}
                onChange={(e) => setAcquiredAt(e.target.value)}
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Status Inicial
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PlantStatus)}
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              >
                <option value="Saudável">Saudável</option>
                <option value="Atenção">Atenção</option>
                <option value="Em Tratamento">Em Tratamento</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-[#CDBC99]/50 bg-[#EDE9DD]/60 p-3.5">
            <label className="mb-1.5 block text-xs font-medium text-[#325E3C]">
              Área da Casa
            </label>
            <select
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            >
              <option value="">Sem área definida</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={newAreaName}
                onChange={(e) => setNewAreaName(e.target.value)}
                placeholder="Ou crie uma área rápida (ex: Varanda)"
                className="flex-1 rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-xs text-[#373E39] outline-none focus:border-[#325E3C]"
              />
              <button
                type="button"
                onClick={handleQuickAreaCreate}
                disabled={creatingArea || !newAreaName.trim()}
                className="flex items-center gap-1 rounded-full bg-[#CDBC99]/40 px-3.5 py-2 text-xs font-medium text-[#325E3C] transition hover:bg-[#CDBC99]/60 disabled:opacity-50"
              >
                {creatingArea ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Criar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Rega (dias)
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={wateringDays}
                onChange={(e) => setWateringDays(e.target.value)}
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>

            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Frequência de Rega
              </label>
              <input
                type="text"
                value={wateringNotes}
                onChange={(e) => setWateringNotes(e.target.value)}
                placeholder="Ex: 1x por semana (secar topo)"
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Plano de Cuidado (Nível de Necessidade)
            </label>
            <select
              value={careProfile}
              onChange={(e) => setCareProfile(e.target.value as CareProfile)}
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            >
              {CARE_PLANS.map((plan) => (
                <option key={plan.profile} value={plan.profile}>
                  {plan.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Substrato Ideal
            </label>
            <input
              type="text"
              value={idealSubstrate}
              onChange={(e) => setIdealSubstrate(e.target.value)}
              placeholder="Ex: Terra vegetal, perlita e casca de pinus"
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Observação / Estado Atual
            </label>
            <textarea
              rows={2}
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="Como ela está hoje?"
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          {errorMsg && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#325E3C] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar planta
          </button>
        </form>
      </div>
    </div>
  );
}
