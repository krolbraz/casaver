"use client";

import { useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, Loader2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Plant, PlantPhoto } from "@/types/database";

type PhotoUploadModalProps = {
  open: boolean;
  onClose: () => void;
  plant: Plant | null;
  userId: string;
  onUploaded: (
    plantId: string,
    photo: PlantPhoto,
    signedUrl: string,
    updatedCoverPath: string
  ) => void;
};

const TAGS: { value: PlantPhoto["photo_type"]; label: string }[] = [
  { value: "growth", label: "Crescimento" },
  { value: "pathology", label: "Patologia" },
  { value: "general", label: "Geral" },
];

export function PhotoUploadModal({
  open,
  onClose,
  plant,
  userId,
  onUploaded,
}: PhotoUploadModalProps) {
  const supabase = createClient();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoType, setPhotoType] =
    useState<PlantPhoto["photo_type"]>("growth");
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open || !plant) return null;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setErrorMsg(null);
    setPreviewUrl(URL.createObjectURL(selected));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!plant) return;
    if (!file) {
      setErrorMsg("Escolha ou tire uma foto primeiro.");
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
          storage_path: storagePath,
          taken_at: new Date().toISOString(),
          photo_type: photoType,
          notes: notes.trim() || null,
        })
        .select()
        .single();

      if (dbError) throw dbError;

      await supabase
        .from("plants")
        .update({
          cover_photo_path: storagePath,
          updated_at: new Date().toISOString(),
        })
        .eq("id", plant.id);

      const { data: signedData } = await supabase.storage
        .from("plant-photos")
        .createSignedUrl(storagePath, 60 * 60);

      onUploaded(
        plant.id,
        photoRow as PlantPhoto,
        signedData?.signedUrl ?? previewUrl ?? "",
        storagePath
      );

      setFile(null);
      setPreviewUrl(null);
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
      <div className="max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-t-2xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-5 sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-[#373E39]/60">
              {plant.code}
            </p>
            <h2 className="text-base font-semibold text-[#325E3C]">
              {plant.popular_name}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-dashed border-[#CDBC99] bg-[#EDE9DD]/50 p-4 text-center">
            {previewUrl ? (
              <div className="mx-auto w-36 overflow-hidden rounded-xl border border-[#CDBC99]/60 bg-white">
                <img
                  src={previewUrl}
                  alt="Pré-visualização"
                  className="aspect-[9/16] w-full object-cover"
                />
              </div>
            ) : (
              <div className="mx-auto flex aspect-[9/16] w-32 flex-col items-center justify-center rounded-xl border border-[#CDBC99]/50 bg-[#F7F5EE] p-3">
                <Camera className="h-5 w-5 text-[#325E3C]" />
                <p className="mt-2 text-[11px] font-medium text-[#325E3C]">
                  Sugestão: 16:9 vertical
                </p>
              </div>
            )}

            <div className="mt-3 flex justify-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#325E3C] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#274a2f]">
                <Camera className="h-3.5 w-3.5" />
                Câmera
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#CDBC99] bg-white px-3.5 py-2 text-xs font-medium text-[#373E39] transition hover:bg-[#EDE9DD]">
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

          {/* Tags simples */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#373E39]/75">Tag</p>
            <div className="flex gap-2">
              {TAGS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setPhotoType(t.value)}
                  className={`flex-1 rounded-xl border py-2 text-xs font-medium transition ${
                    photoType === t.value
                      ? "border-[#325E3C] bg-[#325E3C] text-white"
                      : "border-[#CDBC99]/70 bg-white text-[#373E39] hover:border-[#325E3C]/50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Nota curta opcional (ex: folha nova)"
            className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2.5 text-xs text-[#373E39] outline-none focus:border-[#325E3C]"
          />

          {errorMsg && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#325E3C] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-60"
          >
            {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
            {uploading ? "Salvando..." : "Salvar foto"}
          </button>
        </form>
      </div>
    </div>
  );
}
