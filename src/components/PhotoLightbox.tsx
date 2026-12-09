"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import type { PlantPhoto } from "@/types/database";

type PhotoWithUrl = PlantPhoto & { url: string };

type PhotoLightboxProps = {
  photos: PhotoWithUrl[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (idx: number) => void;
};

const TAG_LABEL: Record<PlantPhoto["photo_type"], string> = {
  growth: "Crescimento",
  pathology: "Patologia",
  general: "Geral",
};

export function PhotoLightbox({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
}: PhotoLightboxProps) {
  const [zoomed, setZoomed] = useState(false);

  if (activeIndex === null || !photos[activeIndex]) return null;

  const photo = photos[activeIndex];
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < photos.length - 1;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#17231c]/95 p-4 text-white backdrop-blur-sm"
    >
      {/* Topo */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex items-center justify-between"
      >
        <div className="text-xs">
          <span className="font-medium">
            {new Date(photo.taken_at).toLocaleDateString("pt-BR", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>
          <span className="ml-2 text-white/65">
            {TAG_LABEL[photo.photo_type]}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
            title={zoomed ? "Reduzir zoom" : "Ampliar zoom"}
          >
            {zoomed ? (
              <ZoomOut className="h-4 w-4" />
            ) : (
              <ZoomIn className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
            title="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Imagem central */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-1 items-center justify-center overflow-auto py-3"
      >
        {hasPrev && (
          <button
            type="button"
            onClick={() => {
              setZoomed(false);
              onChangeIndex(activeIndex - 1);
            }}
            className="absolute left-1 z-10 rounded-full bg-black/40 p-2 text-white hover:bg-black/60"
            aria-label="Foto anterior"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <img
          src={photo.url}
          alt={photo.notes || "Foto da planta"}
          onClick={() => setZoomed((z) => !z)}
          className={`max-h-[78vh] rounded-xl object-contain transition-transform duration-200 ${
            zoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
          }`}
        />

        {hasNext && (
          <button
            type="button"
            onClick={() => {
              setZoomed(false);
              onChangeIndex(activeIndex + 1);
            }}
            className="absolute right-1 z-10 rounded-full bg-black/40 p-2 text-white hover:bg-black/60"
            aria-label="Próxima foto"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Legenda */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-auto max-w-md text-center text-xs text-white/80"
      >
        {photo.notes && <p>{photo.notes}</p>}
        <p className="mt-1 text-[11px] text-white/50">
          {activeIndex + 1} de {photos.length} · Toque na foto para dar zoom
        </p>
      </div>
    </div>
  );
}
