"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// פותח אימון: יוצר Session עם Snapshot של האימון המתוכנן (אידמפוטנטי)
export async function startWorkout(formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_workout_session", {
    p_scheduled_id: String(formData.get("scheduled_id")),
  });
  if (error || !data) redirect(`/?error=${encodeURIComponent(error?.message ?? "start")}`);
  redirect(`/session/${data}`);
}
