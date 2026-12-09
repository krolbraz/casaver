"use client";

import { useState } from "react";
import { Loader2, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Plant } from "@/types/database";

type EditPlantModalProps = {
  open: boolean;
  onClose: () => void;
  plant: Plant;
  onUpdated: (updated: Plant) => void;
  onDeleted: () => void;
};

export function EditPlantModal({
  open,
  onClose,
  plant,
  onUpdated,
  onDeleted,
}: EditPlantModalProps) {
  const supabase = createClient();

  const [code, setCode] = useState(plant.code);
  const [popularName, setPopularName] = useState(plant.popular_name);
  const [scientificName, setScientificName] = useState(plant.scientific_name ?? "");
  const [origin, setOrigin] = useState(plant.origin ?? "");
  const [botanicalSummary, setBotanicalSummary] = useState(
    plant.botanical_summary ?? ""
  );
  const [wateringDays, setWateringDays] = useState(
    plant.watering_interval_days ? String(plant.watering_interval_days) : ""
  );
  const [wateringNotes, setWateringNotes] = useState(plant.watering_notes ?? "");
  const [idealSubstrate, setIdealSubstrate] = useState(plant.ideal_substrate ?? "");
  const [lastFertilization, setLastFertilization] = useState(
    plant.last_fertilization_notes ?? ""
  );
  const [currentDiagnosis, setCurrentDiagnosis] = useState(
    plant.current_diagnosis ?? ""
  );

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!popularName.trim()) return;
    setSaving(true);
    setErrorMsg(null);

    const payload = {
      code: code.trim() || plant.code,
      popular_name: popularName.trim(),
      scientific_name: scientificName.trim() || null,
      origin: origin.trim() || null,
      botanical_summary: botanicalSummary.trim() || null,
      watering_interval_days: wateringDays ? Number(wateringDays) : null,
      watering_notes: wateringNotes.trim() || null,
      ideal_substrate: idealSubstrate.trim() || null,
      last_fertilization_notes: lastFertilization.trim() || null,
      current_diagnosis: currentDiagnosis.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("plants")
      .update(payload)
      .eq("id", plant.id)
      .select()
      .single();

    setSaving(false);

    if (error) {
      setErrorMsg("Não foi possível atualizar os dados da planta.");
      return;
    }

    onUpdated(data as Plant);
    onClose();
  }

  async function handleDelete() {
    setDeleting(true);
    const { error } = await supabase.from("plants").delete().eq("id", plant.id);
    setDeleting(false);
    if (!error) {
      onDeleted();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#373E39]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-6 sm:rounded-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#325E3C]">
            Editar Ficha
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#373E39]/70 transition hover:bg-[#EDE9DD]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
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
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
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
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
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
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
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
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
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
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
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
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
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
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Substrato Ideal
            </label>
            <input
              type="text"
              value={idealSubstrate}
              onChange={(e) => setIdealSubstrate(e.target.value)}
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Última Adubação (nota)
            </label>
            <input
              type="text"
              value={lastFertilization}
              onChange={(e) => setLastFertilization(e.target.value)}
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Estado / Diagnóstico Atual
            </label>
            <textarea
              rows={2}
              value={currentDiagnosis}
              onChange={(e) => setCurrentDiagnosis(e.target.value)}
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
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
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#325E3C] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar alterações
          </button>
        </form>

        <div className="mt-5 border-t border-[#CDBC99]/45 pt-4">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-1.5 text-xs font-medium text-red-700 hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Excluir planta
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-red-50 px-3 py-2.5">
              <span className="text-xs text-red-800">
                Apagar esta planta e todo o histórico?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-[#373E39]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="rounded-lg bg-red-700 px-3 py-1 text-xs font-medium text-white"
                >
                  {deleting ? "Apagando..." : "Confirmar"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
