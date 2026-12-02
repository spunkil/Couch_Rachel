import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SessionRunner, type ExRow, type SetRow, type LastSet, type BankEx } from "@/components/SessionRunner";

export const instant = false;

export default async function SessionPage({ params }: PageProps<"/session/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: session } = await supabase
    .from("workout_sessions")
    .select("id, name, status, client_id")
    .eq("id", id)
    .maybeSingle();
  if (!session) notFound();

  const { data: exs } = await supabase
    .from("session_exercises")
    .select("id, exercise_id, planned_exercise_id, section_title, position, status, reason, note, planned")
    .eq("session_id", id)
    .order("position");
  const exerciseIds = [...new Set((exs ?? []).flatMap((e) => [e.exercise_id, e.planned_exercise_id].filter(Boolean)))] as string[];

  const [{ data: bank }, { data: sets }, { data: last }, { data: alts }] = await Promise.all([
    supabase.from("exercises").select("id, name, measure_type, instructions, cues").is("archived_at", null).order("name"),
    supabase.from("session_sets").select("id, session_exercise_id, set_no, weight_kg, reps, duration_sec, distance_m, is_completed, pain_flag").eq("session_id", id),
    supabase.rpc("get_last_performance", { p_client: session.client_id, p_exercise_ids: exerciseIds, p_exclude_session: id }),
    supabase.from("exercise_alternatives").select("exercise_id, alternative_id").in("exercise_id", exerciseIds),
  ]);

  // תרגילים שכבר בשימוש באימון (גם אם בארכיון) חייבים להיות ברשימה
  const known = new Map((bank ?? []).map((b) => [b.id, b]));
  const missing = exerciseIds.filter((x) => !known.has(x));
  if (missing.length) {
    const { data: extra } = await supabase.from("exercises").select("id, name, measure_type, instructions, cues").in("id", missing);
    (extra ?? []).forEach((b) => known.set(b.id, b));
  }

  const { data: coachRow } = await supabase.from("coach_members").select("id").eq("role", "coach").eq("user_id", user.id).limit(1);
  const backHref = coachRow && coachRow.length ? "/me" : "/";

  return (
    <SessionRunner
      backHref={backHref}
      userId={user.id}
      session={{ id: session.id, name: session.name, status: session.status, clientId: session.client_id }}
      exercises={(exs ?? []) as ExRow[]}
      sets={(sets ?? []) as SetRow[]}
      last={(last ?? []) as LastSet[]}
      bank={[...known.values()] as BankEx[]}
      alternatives={(alts ?? []) as { exercise_id: string; alternative_id: string }[]}
    />
  );
}
