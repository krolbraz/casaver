"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { CareLog, Plant } from "@/types/database";

const CARE_TYPES = [
  "Rega e Hidratação",
  "Adubação Nutricional",
  "Controle de Pragas",
  "Manejo de Substrato",
  "Poda",
  "Monitoramento Geral",
];

type QuickCareModalProps = {
  plant: Plant | null;
  userId: string;
  onClose: () => void;
  onSaved: (log: CareLog) => void;
};

export function QuickCareModal({
  plant,
  userId,
  onClose,
  onSaved,
}: QuickCareModalProps) {
  const supabase = createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [careType, setCareType] = useState("Rega e Hidratação");
  const [performedAt, setPerformedAt] = useState(today);
  const [details, setDetails] = useState("");
  const [nextReviewAt, setNextReviewAt] = useState("");
  const [status, setStatus] = useState<"Concluído" | "Em Andamento">("Concluído");
  const [saving, setSaving] = useState(false);

  if (!plant) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!plant) return;
    setSaving(true);

    const { data, error } = await supabase
      .from("care_logs")
      .insert({
        user_id: userId,
        plant_id: plant.id,
        performed_at: performedAt,
        care_type: careType,
        details: details.trim() || `${careType} registrada pelo CasaVer.`,
        status,
        next_review_at: nextReviewAt || null,
      })
      .select()
      .single();

    setSaving(false);

    if (!error && data) {
      onSaved(data as CareLog);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#373E39]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-6 sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#325E3C]">{plant.code}</p>
            <h2 className="text-lg font-semibold text-[#325E3C]">
              Registrar Manejo · {plant.popular_name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#373E39]/70 transition hover:bg-[#EDE9DD]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Tipo de Manejo
            </label>
            <select
              value={careType}
              onChange={(e) => setCareType(e.target.value)}
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            >
              {CARE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Data
              </label>
              <input
                type="date"
                required
                value={performedAt}
                onChange={(e) => setPerformedAt(e.target.value)}
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Próxima Revisão
              </label>
              <input
                type="date"
                value={nextReviewAt}
                onChange={(e) => setNextReviewAt(e.target.value)}
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Status
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "Concluído" | "Em Andamento")
              }
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            >
              <option value="Concluído">Concluído</option>
              <option value="Em Andamento">Em Andamento</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Detalhes / Produto utilizado
            </label>
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Ex: Rega abundante + óleo de neem 1%"
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#325E3C] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar registro
          </button>
        </form>
      </div>
    </div>
  );
}
