"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Pathology, Plant } from "@/types/database";

type PathologyModalProps = {
  open: boolean;
  onClose: () => void;
  plant: Plant;
  userId: string;
  onCreated: (pathology: Pathology) => void;
};

export function PathologyModal({
  open,
  onClose,
  plant,
  userId,
  onCreated,
}: PathologyModalProps) {
  const supabase = createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<Pathology["severity"]>("Moderada");
  const [startedAt, setStartedAt] = useState(today);
  const [diagnosis, setDiagnosis] = useState("");
  const [protocol, setProtocol] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);

    const { data, error } = await supabase
      .from("pathologies")
      .insert({
        user_id: userId,
        plant_id: plant.id,
        title: title.trim(),
        severity,
        status: "Ativo",
        diagnosis: diagnosis.trim() || null,
        treatment_protocol: protocol.trim() || null,
        started_at: startedAt,
      })
      .select()
      .single();

    if (!error && data) {
      await supabase
        .from("plants")
        .update({
          status: "Em Tratamento",
          current_diagnosis: diagnosis.trim() || title.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", plant.id);

      onCreated(data as Pathology);
      setTitle("");
      setDiagnosis("");
      setProtocol("");
      onClose();
    }

    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#373E39]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-6 sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-[#373E39]/60">
              {plant.code} · {plant.popular_name}
            </p>
            <h2 className="text-base font-semibold text-[#325E3C]">
              Registrar Patologia
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#373E39]/70 transition hover:bg-[#EDE9DD]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Ocorrência *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Cochonilha nas folhas"
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Severidade
              </label>
              <select
                value={severity}
                onChange={(e) =>
                  setSeverity(e.target.value as Pathology["severity"])
                }
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              >
                <option value="Leve">Leve</option>
                <option value="Moderada">Moderada</option>
                <option value="Alta">Alta</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Data inicial
              </label>
              <input
                type="date"
                required
                value={startedAt}
                onChange={(e) => setStartedAt(e.target.value)}
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Diagnóstico / Sinais observados
            </label>
            <textarea
              rows={2}
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="Descreva manchas, pragas ou sintomas"
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Protocolo de tratamento
            </label>
            <textarea
              rows={2}
              value={protocol}
              onChange={(e) => setProtocol(e.target.value)}
              placeholder="Ex: Isolamento + óleo de neem 1% semanal"
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#325E3C] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Abrir acompanhamento
          </button>
        </form>
      </div>
    </div>
  );
}
