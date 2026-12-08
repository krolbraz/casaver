import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/Header";
import { PlantDetailClient } from "@/components/PlantDetailClient";
import type { Area, CareLog, Pathology, Plant, PlantPhoto } from "@/types/database";

export default async function PlantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: plant },
    { data: areas },
    { data: logs },
    { data: pathologies },
    { data: photos },
  ] = await Promise.all([
    supabase.from("plants").select("*").eq("id", id).single(),
    supabase
      .from("areas")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("care_logs")
      .select("*")
      .eq("plant_id", id)
      .order("performed_at", { ascending: false }),
    supabase
      .from("pathologies")
      .select("*")
      .eq("plant_id", id)
      .order("started_at", { ascending: false }),
    supabase
      .from("plant_photos")
      .select("*")
      .eq("plant_id", id)
      .order("taken_at", { ascending: false }),
  ]);

  if (!plant) {
    notFound();
  }

  const photoRows = (photos as PlantPhoto[]) ?? [];
  const paths = photoRows.map((p) => p.storage_path);
  const urlByPath: Record<string, string> = {};

  if (paths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("plant-photos")
      .createSignedUrls(paths, 60 * 60);

    for (const item of signedList ?? []) {
      if (item.path && item.signedUrl) {
        urlByPath[item.path] = item.signedUrl;
      }
    }
  }

  const photosWithUrls = photoRows.map((p) => ({
    ...p,
    url: urlByPath[p.storage_path] ?? "",
  }));

  return (
    <div className="min-h-screen pb-16">
      <Header userEmail={user.email} />
      <PlantDetailClient
        userId={user.id}
        initialPlant={plant as Plant}
        areas={(areas as Area[]) ?? []}
        initialLogs={(logs as CareLog[]) ?? []}
        initialPathologies={(pathologies as Pathology[]) ?? []}
        initialPhotos={photosWithUrls}
      />
    </div>
  );
}
