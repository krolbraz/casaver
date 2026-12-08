"use client";

import { useState } from "react";
import type { PlantPhoto } from "@/types/database";

type PhotoWithUrl = PlantPhoto & { url: string };

type BeforeAfterComparatorProps = {
  photos: PhotoWithUrl[];
};

export function BeforeAfterComparator({ photos }: BeforeAfterComparatorProps) {
  const chronological = [...photos].sort(
    (a, b) => new Date(a.taken_at).getTime() - new Date(b.taken_at).getTime()
  );

  const [beforeId, setBeforeId] = useState(chronological[0]?.id ?? "");
  const [afterId, setAfterId] = useState(
    chronological[chronological.length - 1]?.id ?? ""
  );
  const [slider, setSlider] = useState(50);
  const [viewMode, setViewMode] = useState<"slider" | "side">("slider");

  if (chronological.length < 2) return null;

  const beforePhoto =
    chronological.find((p) => p.id === beforeId) ?? chronological[0];
  const afterPhoto =
    chronological.find((p) => p.id === afterId) ??
    chronological[chronological.length - 1];

  function fmtDate(iso: string) {
    return new Date(iso).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="rounded-2xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#325E3C]">
            Comparador Antes e Depois
          </h3>
          <p className="text-xs text-[#373E39]/70">
            Compare o crescimento ou a evolução entre duas datas
          </p>
        </div>

        <div className="flex rounded-xl border border-[#CDBC99]/70 bg-white p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setViewMode("slider")}
            className={`rounded-lg px-3 py-1 font-medium transition ${
              viewMode === "slider"
                ? "bg-[#325E3C] text-white"
                : "text-[#373E39]/70"
            }`}
          >
            Sobreposição
          </button>
          <button
            type="button"
            onClick={() => setViewMode("side")}
            className={`rounded-lg px-3 py-1 font-medium transition ${
              viewMode === "side"
                ? "bg-[#325E3C] text-white"
                : "text-[#373E39]/70"
            }`}
          >
            Lado a lado
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-[#373E39]/70">
            Antes
          </label>
          <select
            value={beforePhoto.id}
            onChange={(e) => setBeforeId(e.target.value)}
            className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-xs text-[#373E39] outline-none focus:border-[#325E3C]"
          >
            {chronological.map((p) => (
              <option key={p.id} value={p.id}>
                {fmtDate(p.taken_at)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-[#373E39]/70">
            Depois
          </label>
          <select
            value={afterPhoto.id}
            onChange={(e) => setAfterId(e.target.value)}
            className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2 text-xs text-[#373E39] outline-none focus:border-[#325E3C]"
          >
            {chronological.map((p) => (
              <option key={p.id} value={p.id}>
                {fmtDate(p.taken_at)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {viewMode === "slider" ? (
        <div className="mx-auto max-w-[260px]">
          <div className="relative aspect-[9/16] w-full overflow-hidden rounded-xl border border-[#CDBC99]/60 bg-[#EDE9DD]">
            <img
              src={afterPhoto.url}
              alt="Depois"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}
            >
              <img
                src={beforePhoto.url}
                alt="Antes"
                className="h-full w-full object-cover"
              />
            </div>

            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
              style={{ left: `${slider}%` }}
            />

            <span className="absolute left-2 top-2 rounded-md bg-[#373E39]/75 px-2 py-0.5 text-[10px] font-medium text-white">
              {fmtDate(beforePhoto.taken_at)}
            </span>
            <span className="absolute right-2 top-2 rounded-md bg-[#325E3C]/85 px-2 py-0.5 text-[10px] font-medium text-white">
              {fmtDate(afterPhoto.taken_at)}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            value={slider}
            onChange={(e) => setSlider(Number(e.target.value))}
            aria-label="Controle de comparação Antes e Depois"
            className="mt-3 w-full accent-[#325E3C]"
          />
        </div>
      ) : (
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-3">
          <div>
            <div className="overflow-hidden rounded-xl border border-[#CDBC99]/60 bg-[#EDE9DD]">
              <img
                src={beforePhoto.url}
                alt="Antes"
                className="aspect-[9/16] w-full object-cover"
              />
            </div>
            <p className="mt-1.5 text-center text-xs text-[#373E39]/75">
              Antes · {fmtDate(beforePhoto.taken_at)}
            </p>
          </div>
          <div>
            <div className="overflow-hidden rounded-xl border border-[#CDBC99]/60 bg-[#EDE9DD]">
              <img
                src={afterPhoto.url}
                alt="Depois"
                className="aspect-[9/16] w-full object-cover"
              />
            </div>
            <p className="mt-1.5 text-center text-xs font-medium text-[#325E3C]">
              Depois · {fmtDate(afterPhoto.taken_at)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
