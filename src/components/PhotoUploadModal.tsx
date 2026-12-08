"use client";

import { useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, Loader2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Pathology, Plant, PlantPhoto } from "@/types/database";

type PhotoUploadModalProps = {
  open: boolean;
  onClose: () => void;
  plant: Plant;
  userId: string;
  pathologies?: Pathology[];
  defaultType?: "growth" | "pathology" | "general";
  onUploaded: (photo: PlantPhoto, signedUrl: string, updatedCoverPath?: string) => void;
};

export function PhotoUploadModal({
  open,
  onClose,
  plant,
  userId,
  pathologies = [],
  defaultType = "growth",
  onUploaded,
}: PhotoUploadModalProps) {
  const supabase = createClient();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoType, setPhotoType] = useState<"growth" | "pathology" | "general">(
    defaultType
  );
  const [pathologyId, setPathologyId] = useState<string>("");
  const [heightCm, setHeightCm] = useState("");
  const [leafCount, setLeafCount] = useState("");
  const [notes, setNotes] = useState("");
  const [setAsCover, setSetAsCover] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setErrorMsg(null);
    const url = URL.createObjectURL(selected);
    setPreviewUrl(url);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setErrorMsg("Selecione ou tire uma foto primeiro.");
      return;
    }

    setUploading(true);
    setErrorMsg(null);

    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.35,
        maxWidthOrHeight: 1440,
        useWebWorker: true,
        fileType: "image/webp",
      });

      const storagePath = `${userId}/${plant.id}/${Date.now()}.webp`;

      const { error: uploadError } = await supabase.storage
        .from("plant-photos")
        .upload(storagePath, compressed, {
          contentType: "image/webp",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: photoRow, error: dbError } = await supabase
        .from("plant_photos")
        .insert({
          user_id: userId,
          plant_id: plant.id,
          pathology_id: photoType === "pathology" && pathologyId ? pathologyId : null,
          storage_path: storagePath,
          taken_at: new Date().toISOString(),
          photo_type: photoType,
          height_cm: heightCm ? Number(heightCm) : null,
          leaf_count: leafCount ? Number(leafCount) : null,
          notes: notes.trim() || null,
        })
        .select()
        .single();

      if (dbError) throw dbError;

      let updatedCoverPath: string | undefined;
      if (setAsCover) {
        await supabase
          .from("plants")
          .update({
            cover_photo_path: storagePath,
            updated_at: new Date().toISOString(),
          })
          .eq("id", plant.id);
        updatedCoverPath = storagePath;
      }

      const { data: signedData } = await supabase.storage
        .from("plant-photos")
        .createSignedUrl(storagePath, 60 * 60);

      onUploaded(
        photoRow as PlantPhoto,
        signedData?.signedUrl ?? previewUrl ?? "",
        updatedCoverPath
      );

      setFile(null);
      setPreviewUrl(null);
      setHeightCm("");
      setLeafCount("");
      setNotes("");
      onClose();
    } catch {
      setErrorMsg("Não foi possível enviar a foto. Tente novamente.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#373E39]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-6 sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#325E3C]">{plant.code}</p>
            <h2 className="text-lg font-semibold text-[#325E3C]">
              Registrar Foto · {plant.popular_name}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-2xl border border-dashed border-[#CDBC99] bg-[#EDE9DD]/50 p-4 text-center">
            {previewUrl ? (
              <div className="mx-auto w-40 overflow-hidden rounded-2xl border border-[#CDBC99]/60 bg-white">
                <img
                  src={previewUrl}
                  alt="Pré-visualização"
                  className="aspect-[9/16] w-full object-cover"
                />
              </div>
            ) : (
              <div className="mx-auto flex aspect-[9/16] w-36 flex-col items-center justify-center rounded-2xl border border-[#CDBC99]/50 bg-[#F7F5EE] p-3">
                <Camera className="h-6 w-6 text-[#325E3C]" />
                <p className="mt-2 text-[11px] font-medium text-[#325E3C]">
                  Sugestão: 16:9 vertical
                </p>
                <p className="mt-0.5 text-[10px] text-[#373E39]/70">
                  Ideal para o comparador e cards da tela inicial
                </p>
              </div>
            )}

            <div className="mt-3 flex justify-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#325E3C] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#274a2f]">
                <Camera className="h-3.5 w-3.5" />
                Tirar foto
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#CDBC99] bg-white px-4 py-2 text-xs font-medium text-[#373E39] transition hover:bg-[#EDE9DD]">
                <Upload className="h-3.5 w-3.5" />
                Galeria
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Tipo de registro
              </label>
              <select
                value={photoType}
                onChange={(e) =>
                  setPhotoType(
                    e.target.value as "growth" | "pathology" | "general"
                  )
                }
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              >
                <option value="growth">Crescimento</option>
                <option value="pathology">Patologia</option>
                <option value="general">Geral</option>
              </select>
            </div>

            {photoType === "pathology" && pathologies.length > 0 ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                  Patologia vinculada
                </label>
                <select
                  value={pathologyId}
                  onChange={(e) => setPathologyId(e.target.value)}
                  className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
                >
                  <option value="">Sem vínculo</option>
                  {pathologies.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                  Altura (cm, opcional)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="Ex: 34"
                  className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
                />
              </div>
            )}
          </div>

          {photoType === "growth" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
                Número de folhas (opcional)
              </label>
              <input
                type="number"
                min={0}
                value={leafCount}
                onChange={(e) => setLeafCount(e.target.value)}
                placeholder="Ex: 12"
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#373E39]/80">
              Observações
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Folha nova abrindo, sem sinais de praga"
              className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3 py-2.5 text-sm text-[#373E39] outline-none focus:border-[#325E3C]"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#373E39]">
            <input
              type="checkbox"
              checked={setAsCover}
              onChange={(e) => setSetAsCover(e.target.checked)}
              className="h-4 w-4 accent-[#325E3C]"
            />
            Usar como foto atual na tela inicial
          </label>

          {errorMsg && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#325E3C] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-60"
          >
            {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
            {uploading ? "Comprimindo e enviando..." : "Salvar foto"}
          </button>
        </form>
      </div>
    </div>
  );
}
