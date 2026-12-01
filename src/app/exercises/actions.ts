"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/coach";
import { measureLabels, type MeasureType } from "@/lib/exercise-meta";

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};
const list = (v: string | null) =>
  (v ?? "").split(/[,،\n]/).map((s) => s.trim()).filter(Boolean);

export async function createExercise(formData: FormData) {
  const { supabase, coachId } = await requireCoach();
  const name = text(formData, "name");
  if (!name) redirect("/exercises/new?error=name");

  const measure = String(formData.get("measure_type")) as MeasureType;
  const { error } = await supabase.from("exercises").insert({
    coach_id: coachId,
    name,
    category: text(formData, "category"),
    muscle_groups: list(text(formData, "muscle_groups")),
    equipment: list(text(formData, "equipment")),
    description: text(formData, "description"),
    instructions: text(formData, "instructions"),
    cues: text(formData, "cues"),
    measure_type: measure in measureLabels ? measure : "strength",
  });
  if (error) {
    redirect(`/exercises/new?error=${error.code === "23505" ? "dup" : encodeURIComponent(error.message)}`);
  }
  redirect("/exercises");
}

// ארכוב במקום מחיקה: ההיסטוריה של התרגיל נשמרת
export async function archiveExercise(formData: FormData) {
  const { supabase } = await requireCoach();
  const id = String(formData.get("id"));
  await supabase.from("exercises").update({ archived_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/exercises");
}

export async function updateExercise(formData: FormData) {
  const { supabase } = await requireCoach();
  const id = String(formData.get("id"));
  const name = text(formData, "name");
  if (!name) redirect(`/exercises/${id}/edit?error=name`);
  const measure = String(formData.get("measure_type")) as MeasureType;
  const { error } = await supabase.from("exercises").update({
    name,
    category: text(formData, "category"),
    muscle_groups: list(text(formData, "muscle_groups")),
    equipment: list(text(formData, "equipment")),
    description: text(formData, "description"),
    instructions: text(formData, "instructions"),
    cues: text(formData, "cues"),
    measure_type: measure in measureLabels ? measure : "strength",
  }).eq("id", id);
  if (error) redirect(`/exercises/${id}/edit?error=${error.code === "23505" ? "dup" : encodeURIComponent(error.message)}`);
  redirect("/exercises");
}

export async function restoreExercise(formData: FormData) {
  const { supabase } = await requireCoach();
  await supabase.from("exercises").update({ archived_at: null }).eq("id", String(formData.get("id")));
  revalidatePath("/exercises");
}

// חלופות הן הדדיות: שמירה בשני הכיוונים
export async function addAlternative(formData: FormData) {
  const { supabase } = await requireCoach();
  const id = String(formData.get("id"));
  const alt = String(formData.get("alternative_id") ?? "");
  if (alt && alt !== id) {
    await supabase.from("exercise_alternatives").upsert(
      [{ exercise_id: id, alternative_id: alt }, { exercise_id: alt, alternative_id: id }],
      { onConflict: "exercise_id,alternative_id", ignoreDuplicates: true },
    );
  }
  revalidatePath(`/exercises/${id}/edit`);
}

export async function removeAlternative(formData: FormData) {
  const { supabase } = await requireCoach();
  const id = String(formData.get("id"));
  const alt = String(formData.get("alternative_id"));
  await supabase.from("exercise_alternatives").delete().or(`and(exercise_id.eq.${id},alternative_id.eq.${alt}),and(exercise_id.eq.${alt},alternative_id.eq.${id})`);
  revalidatePath(`/exercises/${id}/edit`);
}

const starter: { name: string; category: string; muscle_groups: string[]; equipment: string[]; measure_type: MeasureType }[] = [
  { name: "סקוואט", category: "רגליים", muscle_groups: ["ירכיים", "ישבן"], equipment: ["מוט"], measure_type: "strength" },
  { name: "דדליפט רומני", category: "רגליים", muscle_groups: ["המסטרינג", "גב תחתון"], equipment: ["מוט"], measure_type: "strength" },
  { name: "לחיצת חזה", category: "חזה", muscle_groups: ["חזה", "כתפיים", "טריצפס"], equipment: ["מוט", "ספסל"], measure_type: "strength" },
  { name: "שכיבות סמיכה", category: "חזה", muscle_groups: ["חזה", "טריצפס"], equipment: [], measure_type: "bodyweight" },
  { name: "משיכה בכבל לחזה", category: "גב", muscle_groups: ["גב רחב", "ביצפס"], equipment: ["מכונת כבלים"], measure_type: "strength" },
  { name: "חתירה בדמבל", category: "גב", muscle_groups: ["גב", "ביצפס"], equipment: ["דמבלים"], measure_type: "strength" },
  { name: "לחיצת כתפיים בדמבלים", category: "כתפיים", muscle_groups: ["כתפיים"], equipment: ["דמבלים"], measure_type: "strength" },
  { name: "מכרעים", category: "רגליים", muscle_groups: ["ירכיים", "ישבן"], equipment: [], measure_type: "bodyweight" },
  { name: "גשר ישבן", category: "ישבן", muscle_groups: ["ישבן"], equipment: [], measure_type: "bodyweight" },
  { name: "פלנק", category: "בטן וליבה", muscle_groups: ["בטן", "ליבה"], equipment: [], measure_type: "bodyweight" },
  { name: "ריצה על הליכון", category: "אירובי", muscle_groups: [], equipment: ["הליכון"], measure_type: "cardio" },
  { name: "מתיחת ירך קדמית", category: "גמישות וניידות", muscle_groups: ["ירכיים"], equipment: [], measure_type: "flexibility" },
];

export async function addStarterExercises() {
  const { supabase, coachId } = await requireCoach();
  const { data: existing } = await supabase.from("exercises").select("name").is("archived_at", null);
  const have = new Set((existing ?? []).map((e) => e.name.toLowerCase()));
  const rows = starter.filter((e) => !have.has(e.name.toLowerCase())).map((e) => ({ ...e, coach_id: coachId }));
  if (rows.length) await supabase.from("exercises").insert(rows);
  revalidatePath("/exercises");
}
