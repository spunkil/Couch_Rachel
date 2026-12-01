"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/coach";
import type { MeasureType } from "@/lib/exercise-meta";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
// undefined = השדה לא נשלח (לא נוגעים); null = ריק
const num = (f: FormData, k: string) => {
  if (!f.has(k)) return undefined;
  const v = str(f, k);
  if (v === "") return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const back = (tid: string) => revalidatePath(`/workouts/${tid}`);

export async function createTemplate(formData: FormData) {
  const { supabase, coachId } = await requireCoach();
  const name = str(formData, "name");
  if (!name) redirect("/workouts?error=name");

  const { data: t, error } = await supabase
    .from("workout_templates")
    .insert({ coach_id: coachId, name })
    .select("id")
    .single();
  if (error || !t) redirect(`/workouts?error=${encodeURIComponent(error?.message ?? "create")}`);

  await supabase.from("workout_sections").insert([
    { template_id: t.id, position: 1, kind: "warmup", title: "חימום" },
    { template_id: t.id, position: 2, kind: "strength", title: "עיקרי" },
  ]);
  redirect(`/workouts/${t.id}`);
}

export async function renameTemplate(formData: FormData) {
  const { supabase } = await requireCoach();
  const tid = str(formData, "tid");
  const name = str(formData, "name");
  if (name) await supabase.from("workout_templates").update({ name, description: str(formData, "description") || null }).eq("id", tid);
  back(tid);
}

export async function archiveTemplate(formData: FormData) {
  const { supabase } = await requireCoach();
  await supabase.from("workout_templates").update({ archived_at: new Date().toISOString() }).eq("id", str(formData, "tid"));
  revalidatePath("/workouts");
}

export async function duplicateTemplate(formData: FormData) {
  const { supabase, coachId } = await requireCoach();
  const tid = str(formData, "tid");
  const { data: src } = await supabase.from("workout_templates").select("name, description").eq("id", tid).single();
  if (!src) redirect("/workouts");
  const { data: copy } = await supabase
    .from("workout_templates")
    .insert({ coach_id: coachId, name: `${src.name} (עותק)`, description: src.description })
    .select("id")
    .single();
  if (!copy) redirect("/workouts");

  const { data: sections } = await supabase
    .from("workout_sections")
    .select("id, position, kind, title, workout_items(exercise_id, position, group_key, group_type, sets, reps_min, reps_max, weight_kg, duration_sec, distance_m, rest_sec, rpe, notes, params)")
    .eq("template_id", tid)
    .order("position");
  for (const s of sections ?? []) {
    const { data: ns } = await supabase
      .from("workout_sections")
      .insert({ template_id: copy.id, position: s.position, kind: s.kind, title: s.title })
      .select("id")
      .single();
    if (ns && s.workout_items.length) {
      await supabase.from("workout_items").insert(s.workout_items.map((i) => ({ ...i, section_id: ns.id })));
    }
  }
  redirect(`/workouts/${copy.id}`);
}

export async function addSection(formData: FormData) {
  const { supabase } = await requireCoach();
  const tid = str(formData, "tid");
  const title = str(formData, "title");
  if (!title) return back(tid);
  const { data: last } = await supabase
    .from("workout_sections").select("position").eq("template_id", tid).order("position", { ascending: false }).limit(1);
  await supabase.from("workout_sections").insert({ template_id: tid, title, kind: "custom", position: (last?.[0]?.position ?? 0) + 1 });
  back(tid);
}

export async function renameSection(formData: FormData) {
  const { supabase } = await requireCoach();
  const title = str(formData, "title");
  if (title) await supabase.from("workout_sections").update({ title }).eq("id", str(formData, "section_id"));
  back(str(formData, "tid"));
}

export async function moveSection(formData: FormData) {
  const { supabase } = await requireCoach();
  await supabase.rpc("move_workout_section", { p_section: str(formData, "section_id"), p_dir: Number(formData.get("dir")) });
  back(str(formData, "tid"));
}

export async function deleteSection(formData: FormData) {
  const { supabase } = await requireCoach();
  await supabase.from("workout_sections").delete().eq("id", str(formData, "section_id"));
  back(str(formData, "tid"));
}

const defaults: Record<MeasureType, Record<string, number>> = {
  strength: { sets: 3, reps_min: 8, reps_max: 12, rest_sec: 90 },
  bodyweight: { sets: 3, reps_min: 10, reps_max: 15, rest_sec: 60 },
  cardio: { duration_sec: 600 },
  flexibility: { sets: 2, duration_sec: 30 },
  skill: { sets: 3, reps_min: 5, reps_max: 8 },
};

export async function addItem(formData: FormData) {
  const { supabase } = await requireCoach();
  const tid = str(formData, "tid");
  const sectionId = str(formData, "section_id");
  const exerciseId = str(formData, "exercise_id");
  if (!exerciseId) return back(tid);

  const { data: ex } = await supabase.from("exercises").select("measure_type").eq("id", exerciseId).single();
  const { data: last } = await supabase
    .from("workout_items").select("position").eq("section_id", sectionId).order("position", { ascending: false }).limit(1);
  await supabase.from("workout_items").insert({
    section_id: sectionId,
    exercise_id: exerciseId,
    position: (last?.[0]?.position ?? 0) + 1,
    ...defaults[(ex?.measure_type as MeasureType) ?? "strength"],
  });
  back(tid);
}

export async function updateItem(formData: FormData) {
  const { supabase } = await requireCoach();
  const patch: Record<string, number | string | null> = {};
  for (const k of ["sets", "reps_min", "reps_max", "weight_kg", "duration_sec", "distance_m", "rest_sec"]) {
    const v = num(formData, k);
    if (v !== undefined) patch[k] = v;
  }
  if (formData.has("notes")) patch.notes = str(formData, "notes") || null;
  await supabase.from("workout_items").update(patch).eq("id", str(formData, "item_id"));
  back(str(formData, "tid"));
}

export async function moveItem(formData: FormData) {
  const { supabase } = await requireCoach();
  await supabase.rpc("move_workout_item", { p_item: str(formData, "item_id"), p_dir: Number(formData.get("dir")) });
  back(str(formData, "tid"));
}

export async function deleteItem(formData: FormData) {
  const { supabase } = await requireCoach();
  await supabase.from("workout_items").delete().eq("id", str(formData, "item_id"));
  back(str(formData, "tid"));
}
