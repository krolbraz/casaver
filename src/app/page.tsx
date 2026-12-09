import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/Header";
import { DashboardClient } from "@/components/DashboardClient";
import type { Area, CareLog, Plant } from "@/types/database";

export default async function HomePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: areas },
    { data: plants },
    { data: pendingLogs },
    { data: latestPhotos },
    { data: wateringLogs },
  ] = await Promise.all([
    supabase
      .from("areas")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase.from("plants").select("*").order("code", { ascending: true }),
    supabase
      .from("care_logs")
      .select("*")
      .eq("status", "Em Andamento")
      .order("next_review_at", { ascending: true }),
    supabase
      .from("plant_photos")
      .select("plant_id, storage_path, taken_at")
      .order("taken_at", { ascending: false }),
    supabase
      .from("care_logs")
      .select("plant_id, performed_at")
      .eq("care_type", "Rega e Hidratação")
      .order("performed_at", { ascending: false }),
  ]);

  const plantList = (plants as Plant[]) ?? [];

  const lastWateredByPlant: Record<string, string> = {};
  for (const row of wateringLogs ?? []) {
    if (!lastWateredByPlant[row.plant_id]) {
      lastWateredByPlant[row.plant_id] = row.performed_at;
    }
  }

  // Descobre o caminho da última foto de cada planta (cover_photo_path ou foto mais recente)
  const latestByPlant: Record<string, string> = {};
  for (const row of latestPhotos ?? []) {
    if (!latestByPlant[row.plant_id]) {
      latestByPlant[row.plant_id] = row.storage_path;
    }
  }
  for (const p of plantList) {
    if (p.cover_photo_path) {
      latestByPlant[p.id] = p.cover_photo_path;
    }
  }

  const paths = Array.from(new Set(Object.values(latestByPlant)));
  const photoUrlMap: Record<string, string> = {};

  if (paths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("plant-photos")
      .createSignedUrls(paths, 60 * 60);

    const pathToUrl: Record<string, string> = {};
    for (const item of signedList ?? []) {
      if (item.path && item.signedUrl) {
        pathToUrl[item.path] = item.signedUrl;
      }
    }

    for (const [plantId, path] of Object.entries(latestByPlant)) {
      if (pathToUrl[path]) {
        photoUrlMap[plantId] = pathToUrl[path];
      }
    }
  }

  return (
    <div className="min-h-screen pb-24">
      <Header userEmail={user.email} />
      <DashboardClient
        userId={user.id}
        initialAreas={(areas as Area[]) ?? []}
        initialPlants={plantList}
        initialPendingLogs={(pendingLogs as CareLog[]) ?? []}
        initialPhotoUrls={photoUrlMap}
        initialLastWatered={lastWateredByPlant}
      />
    </div>
  );
}
