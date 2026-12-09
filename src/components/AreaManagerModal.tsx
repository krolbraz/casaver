"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Area, LightLevel } from "@/types/database";

const LIGHT_OPTIONS: LightLevel[] = [
  "Sol pleno",
  "Luz indireta forte",
  "Meia-sombra",
  "Sombra",
];

type AreaManagerModalProps = {
  open: boolean;
  onClose: () => void;
  areas: Area[];
  userId: string;
  onAreasChange: (areas: Area[]) => void;
};

export function AreaManagerModal({
  open,
  onClose,
  areas,
  userId,
  onAreasChange,
}: AreaManagerModalProps) {
  const supabase = createClient();

  const [name, setName] = useState("");
  const [lightLevel, setLightLevel] = useState<LightLevel | "">("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setErrorMsg(null);

    const offsetIndex = areas.length % 4;
    const { data, error } = await supabase
      .from("areas")
      .insert({
        user_id: userId,
        name: name.trim(),
        icon: null,
        light_level: lightLevel || null,
        environment_notes: notes.trim() || null,
        sort_order: areas.length + 1,
        map_x: 8 + offsetIndex * 10,
        map_y: 8 + offsetIndex * 10,
        map_w: 38,
        map_h: 26,
      })
      .select()
      .single();

    setSaving(false);

    if (error) {
      setErrorMsg(
        error.code === "23505"
          ? "Já existe uma área com esse nome."
          : "Não foi possível criar a área."
      );
      return;
    }

    onAreasChange([...areas, data as Area]);
    setName("");
    setNotes("");
    setLightLevel("");
  }

  async function handleDelete(areaId: string) {
    setDeletingId(areaId);
    const { error } = await supabase.from("areas").delete().eq("id", areaId);
    setDeletingId(null);

    if (!error) {
      onAreasChange(areas.filter((a) => a.id !== areaId));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#373E39]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-6 sm:rounded-3xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#325E3C]">
              Áreas da Casa
            </h2>
            <p className="text-xs text-[#373E39]/75">
              Organize os ambientes antes de cadastrar suas plantas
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

        <form
          onSubmit={handleCreate}
          className="mb-6 space-y-3 rounded-2xl border border-[#CDBC99]/50 bg-[#EDE9DD]/60 p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-[#325E3C]">
            Nova área
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome (ex: Varanda)"
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />

            <select
              value={lightLevel}
              onChange={(e) => setLightLevel(e.target.value as LightLevel | "")}
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            >
              <option value="">Luminosidade (opcional)</option>
              {LIGHT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notas do ambiente (ex: ventilação baixa, sol da manhã)"
            className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
          />

          {errorMsg && (
            <p className="text-xs font-medium text-red-700">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#325E3C] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Adicionar área
          </button>
        </form>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#373E39]/70">
            Áreas cadastradas ({areas.length})
          </p>
          {areas.map((area) => (
            <div
              key={area.id}
              className="flex items-center justify-between rounded-2xl border border-[#CDBC99]/50 bg-white px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-[#325E3C]">
                  {area.name}
                </p>
                {(area.light_level || area.environment_notes) && (
                  <p className="text-xs text-[#373E39]/75">
                    {[area.light_level, area.environment_notes]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={deletingId === area.id}
                onClick={() => handleDelete(area.id)}
                title="Remover área"
                className="rounded-full p-2 text-[#373E39]/60 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
              >
                {deletingId === area.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
