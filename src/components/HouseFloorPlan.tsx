"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Area, Plant } from "@/types/database";

type HouseFloorPlanProps = {
  areas: Area[];
  plants: Plant[];
  photoUrls: Record<string, string>;
  onPlantMoved: (updated: Plant, newAreaName: string | null) => void;
  onAreaMoved: (updated: Area) => void;
  onQuickPhoto: (plant: Plant) => void;
};

const DRAG_THRESHOLD_PX = 8;

export function HouseFloorPlan({
  areas,
  plants,
  photoUrls,
  onPlantMoved,
  onAreaMoved,
  onQuickPhoto,
}: HouseFloorPlanProps) {
  const supabase = createClient();
  const mapRef = useRef<HTMLDivElement>(null);

  const [draggingPlantId, setDraggingPlantId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [editRooms, setEditRooms] = useState(false);

  const [draggingAreaId, setDraggingAreaId] = useState<string | null>(null);
  const [resizingAreaId, setResizingAreaId] = useState<string | null>(null);
  const [areaDragOffset, setAreaDragOffset] = useState<{
    dx: number;
    dy: number;
  }>({ dx: 0, dy: 0 });
  const [feedback, setFeedback] = useState<string | null>(null);

  const dragStartPxRef = useRef<{ x: number; y: number } | null>(null);
  const dragMovedRef = useRef(false);

  function getPercentCoords(clientX: number, clientY: number) {
    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 50 };
    const x = Math.min(96, Math.max(4, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(96, Math.max(4, ((clientY - rect.top) / rect.height) * 100));
    return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
  }

  function findAreaAt(x: number, y: number): Area | null {
    return (
      areas.find(
        (a) =>
          x >= Number(a.map_x) &&
          x <= Number(a.map_x) + Number(a.map_w) &&
          y >= Number(a.map_y) &&
          y <= Number(a.map_y) + Number(a.map_h)
      ) ?? null
    );
  }

  function handlePlantPointerDown(
    e: React.PointerEvent,
    plant: Plant,
    curX: number,
    curY: number
  ) {
    if (editRooms) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStartPxRef.current = { x: e.clientX, y: e.clientY };
    dragMovedRef.current = false;
    setDraggingPlantId(plant.id);
    setDragPos({ x: curX, y: curY });
  }

  function handlePlantPointerMove(e: React.PointerEvent) {
    if (!draggingPlantId) return;
    if (!dragMovedRef.current && dragStartPxRef.current) {
      const dist = Math.hypot(
        e.clientX - dragStartPxRef.current.x,
        e.clientY - dragStartPxRef.current.y
      );
      if (dist < DRAG_THRESHOLD_PX) return;
      dragMovedRef.current = true;
    }
    setDragPos(getPercentCoords(e.clientX, e.clientY));
  }

  async function handlePlantPointerUp(e: React.PointerEvent, plant: Plant) {
    if (!draggingPlantId) return;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);

    if (!dragMovedRef.current) {
      setSelectedPlantId(plant.id);
      setDraggingPlantId(null);
      setDragPos(null);
      return;
    }

    const finalPos = dragPos ?? getPercentCoords(e.clientX, e.clientY);
    const targetArea = findAreaAt(finalPos.x, finalPos.y);
    const nextAreaId = targetArea ? targetArea.id : plant.area_id;
    const areaChanged = targetArea && targetArea.id !== plant.area_id;

    setDraggingPlantId(null);
    setDragPos(null);

    const updatedPlant: Plant = {
      ...plant,
      pos_x: finalPos.x,
      pos_y: finalPos.y,
      area_id: nextAreaId,
    };

    onPlantMoved(updatedPlant, areaChanged ? targetArea.name : null);

    if (areaChanged) {
      setFeedback(`${plant.popular_name} movida para ${targetArea.name}.`);
      setTimeout(() => setFeedback(null), 3500);
    }

    await supabase
      .from("plants")
      .update({
        pos_x: finalPos.x,
        pos_y: finalPos.y,
        area_id: nextAreaId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", plant.id);
  }

  // Arrastar cômodo
  function handleAreaPointerDown(e: React.PointerEvent, area: Area) {
    if (!editRooms || resizingAreaId) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const pt = getPercentCoords(e.clientX, e.clientY);
    setDraggingAreaId(area.id);
    setAreaDragOffset({
      dx: pt.x - Number(area.map_x),
      dy: pt.y - Number(area.map_y),
    });
  }

  function handleAreaPointerMove(e: React.PointerEvent, area: Area) {
    if (draggingAreaId !== area.id) return;
    const pt = getPercentCoords(e.clientX, e.clientY);
    const nextX = Math.min(100 - Number(area.map_w), Math.max(0, pt.x - areaDragOffset.dx));
    const nextY = Math.min(100 - Number(area.map_h), Math.max(0, pt.y - areaDragOffset.dy));
    onAreaMoved({
      ...area,
      map_x: Number(nextX.toFixed(2)),
      map_y: Number(nextY.toFixed(2)),
    });
  }

  async function handleAreaPointerUp(e: React.PointerEvent, area: Area) {
    if (draggingAreaId !== area.id) return;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    setDraggingAreaId(null);

    await supabase
      .from("areas")
      .update({ map_x: area.map_x, map_y: area.map_y })
      .eq("id", area.id);
  }

  // Redimensionar cômodo pelo canto inferior direito
  function handleResizePointerDown(e: React.PointerEvent, area: Area) {
    if (!editRooms) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setResizingAreaId(area.id);
  }

  function handleResizePointerMove(e: React.PointerEvent, area: Area) {
    if (resizingAreaId !== area.id) return;
    e.stopPropagation();
    const pt = getPercentCoords(e.clientX, e.clientY);
    const nextW = Math.min(100 - Number(area.map_x), Math.max(16, pt.x - Number(area.map_x)));
    const nextH = Math.min(100 - Number(area.map_y), Math.max(14, pt.y - Number(area.map_y)));
    onAreaMoved({
      ...area,
      map_w: Number(nextW.toFixed(2)),
      map_h: Number(nextH.toFixed(2)),
    });
  }

  async function handleResizePointerUp(e: React.PointerEvent, area: Area) {
    if (resizingAreaId !== area.id) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    setResizingAreaId(null);

    await supabase
      .from("areas")
      .update({ map_w: area.map_w, map_h: area.map_h })
      .eq("id", area.id);
  }

  const selectedPlant = plants.find((p) => p.id === selectedPlantId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#373E39]/75">
          {editRooms
            ? "Arraste os cômodos para mover ou puxe o canto inferior direito para redimensionar."
            : "Arraste qualquer planta para mudar de lugar ou cômodo. Toque para selecionar."}
        </p>

        <button
          type="button"
          onClick={() => {
            setEditRooms((v) => !v);
            setSelectedPlantId(null);
          }}
          className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
            editRooms
              ? "border-[#325E3C] bg-[#325E3C] text-white"
              : "border-[#CDBC99] bg-[#F7F5EE] text-[#373E39] hover:bg-[#CDBC99]/25"
          }`}
        >
          {editRooms ? "Concluir layout" : "Ajustar cômodos"}
        </button>
      </div>

      {feedback && (
        <p className="rounded-xl border border-[#325E3C]/25 bg-[#F7F5EE] px-3.5 py-2 text-xs font-medium text-[#325E3C]">
          {feedback}
        </p>
      )}

      {/* Planta Baixa */}
      <div
        ref={mapRef}
        onClick={() => setSelectedPlantId(null)}
        className="relative h-[520px] w-full overflow-hidden rounded-2xl border border-[#CDBC99] bg-[#EDE9DD] select-none sm:h-[580px]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(205, 188, 153, 0.45) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      >
        {/* Cômodos */}
        {areas.map((area) => {
          const count = plants.filter((p) => p.area_id === area.id).length;
          return (
            <div
              key={area.id}
              onPointerDown={(e) => handleAreaPointerDown(e, area)}
              onPointerMove={(e) => handleAreaPointerMove(e, area)}
              onPointerUp={(e) => handleAreaPointerUp(e, area)}
              style={{
                left: `${area.map_x}%`,
                top: `${area.map_y}%`,
                width: `${area.map_w}%`,
                height: `${area.map_h}%`,
                touchAction: editRooms ? "none" : "auto",
              }}
              className={`absolute rounded-xl border-2 bg-[#F7F5EE]/80 p-2.5 transition-colors ${
                editRooms
                  ? "cursor-move border-dashed border-[#325E3C]"
                  : "border-[#CDBC99]"
              }`}
            >
              <div className="flex items-baseline justify-between gap-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#325E3C]">
                  {area.name}
                </span>
                <span className="text-[10px] text-[#373E39]/55">{count}</span>
              </div>
              {area.light_level && (
                <span className="block text-[10px] text-[#373E39]/55">
                  {area.light_level}
                </span>
              )}

              {editRooms && (
                <div
                  onPointerDown={(e) => handleResizePointerDown(e, area)}
                  onPointerMove={(e) => handleResizePointerMove(e, area)}
                  onPointerUp={(e) => handleResizePointerUp(e, area)}
                  title="Redimensionar cômodo"
                  style={{ touchAction: "none" }}
                  className="absolute bottom-1 right-1 flex h-5 w-5 cursor-nwse-resize items-end justify-end rounded p-0.5 text-[#325E3C]"
                >
                  <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M2 10L10 2M6 10L10 6"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              )}
            </div>
          );
        })}

        {/* Plantas posicionadas */}
        {plants.map((plant, idx) => {
          const isDragging = draggingPlantId === plant.id && dragMovedRef.current;
          const fallbackX = 10 + (idx % 4) * 20;
          const fallbackY = 15 + Math.floor(idx / 4) * 16;
          const x = isDragging && dragPos ? dragPos.x : (plant.pos_x ?? fallbackX);
          const y = isDragging && dragPos ? dragPos.y : (plant.pos_y ?? fallbackY);
          const photoUrl = photoUrls[plant.id];
          const isSelected = selectedPlantId === plant.id;

          return (
            <div
              key={plant.id}
              onPointerDown={(e) => handlePlantPointerDown(e, plant, x, y)}
              onPointerMove={handlePlantPointerMove}
              onPointerUp={(e) => handlePlantPointerUp(e, plant)}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                transform: "translate(-50%, -50%)",
                touchAction: "none",
              }}
              className={`absolute z-10 flex flex-col items-center ${
                editRooms
                  ? "pointer-events-none opacity-45"
                  : "cursor-grab active:cursor-grabbing"
              } ${isDragging ? "z-30 scale-110" : ""}`}
            >
              <div
                className={`flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 bg-white shadow-sm transition ${
                  isSelected
                    ? "border-[#325E3C] ring-2 ring-[#325E3C]/30"
                    : plant.status !== "Saudável"
                    ? "border-amber-600"
                    : "border-[#325E3C]/70"
                }`}
              >
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={plant.popular_name}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] font-semibold text-[#325E3C]">
                    {plant.code.replace("PLN-", "")}
                  </span>
                )}
              </div>
              <span className="mt-0.5 max-w-[90px] truncate rounded bg-[#F7F5EE]/95 px-1.5 py-0.5 text-[10px] font-medium text-[#373E39]">
                {plant.popular_name.split(" (")[0]}
              </span>
            </div>
          );
        })}
      </div>

      {/* Barra rápida da planta selecionada no mapa */}
      {selectedPlant && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CDBC99] bg-[#F7F5EE] px-4 py-3">
          <div>
            <p className="text-[11px] text-[#373E39]/60">
              {selectedPlant.code}
            </p>
            <p className="text-sm font-semibold text-[#325E3C]">
              {selectedPlant.popular_name}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onQuickPhoto(selectedPlant)}
              className="flex items-center gap-1.5 rounded-xl border border-[#CDBC99] bg-white px-3 py-1.5 text-xs font-medium text-[#373E39] hover:bg-[#EDE9DD]"
            >
              <Camera className="h-3.5 w-3.5" />
              Foto
            </button>
            <Link
              href={`/plants/${selectedPlant.id}`}
              className="rounded-xl bg-[#325E3C] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#274a2f]"
            >
              Abrir prontuário
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
