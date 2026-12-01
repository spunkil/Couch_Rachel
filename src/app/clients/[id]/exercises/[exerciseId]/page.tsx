import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { exerciseStatusLabels, reasonLabels, type Reason } from "@/lib/session-meta";

export const instant = false;

const fmt = (iso: string) => iso.split("T")[0].split("-").reverse().join("/");

// היסטוריית תרגיל: לפי מתאמן ותרגיל, בכל האימונים
export default async function ExerciseHistory({ params }: PageProps<"/clients/[id]/exercises/[exerciseId]">) {
  const { id, exerciseId } = await params;
  const { supabase, workspace, userName } = await requireCoach();

  const [{ data: client }, { data: ex }] = await Promise.all([
    supabase.from("clients").select("full_name").eq("id", id).maybeSingle(),
    supabase.from("exercises").select("name, measure_type").eq("id", exerciseId).maybeSingle(),
  ]);
  if (!client || !ex) notFound();

  const { data: ses } = await supabase
    .from("session_exercises")
    .select("id, session_id, status, reason, note")
    .eq("client_id", id)
    .eq("exercise_id", exerciseId)
    .neq("status", "pending");
  const seIds = (ses ?? []).map((s) => s.id);
  const sessionIds = [...new Set((ses ?? []).map((s) => s.session_id))];

  const [{ data: sets }, { data: sessions }] = await Promise.all([
    seIds.length
      ? supabase.from("session_sets").select("session_exercise_id, set_no, weight_kg, reps, duration_sec, distance_m, pain_flag, is_completed").in("session_exercise_id", seIds).order("set_no")
      : Promise.resolve({ data: [] as never[] }),
    sessionIds.length
      ? supabase.from("workout_sessions").select("id, name, performed_at").in("id", sessionIds)
      : Promise.resolve({ data: [] as never[] }),
  ]);
  const sessById = new Map((sessions ?? []).map((s: { id: string; name: string; performed_at: string }) => [s.id, s]));

  const rows = (ses ?? [])
    .map((s) => ({ ...s, session: sessById.get(s.session_id) }))
    .filter((r) => r.session)
    .sort((a, b) => +new Date(b.session!.performed_at) - +new Date(a.session!.performed_at));

  const fmtSet = (s: { weight_kg: number | null; reps: number | null; duration_sec: number | null; distance_m: number | null; pain_flag: boolean }) => {
    const parts = [
      s.weight_kg != null && s.reps != null ? `${s.weight_kg}×${s.reps}` : s.reps != null ? `${s.reps}` : null,
      s.weight_kg != null && s.reps == null ? `${s.weight_kg} ק״ג` : null,
      s.duration_sec != null ? `${s.duration_sec} שנ׳` : null,
      s.distance_m != null ? `${s.distance_m} מ׳` : null,
    ].filter(Boolean);
    return parts.join(" ") + (s.pain_flag ? " (כאב)" : "");
  };

  return (
    <CoachShell workspace={workspace} userName={userName} active="clients">
      <Link href={`/clients/${id}`} className="text-sm text-muted">→ חזרה ל{client.full_name}</Link>
      <h1 className="mt-2 text-2xl font-bold md:text-3xl">{ex.name}</h1>
      <p className="mt-1 text-sm text-muted">היסטוריה של {client.full_name}, בכל האימונים</p>

      {rows.length === 0 && <p className="mt-8 rounded-2xl border border-dashed border-muted p-6 text-muted">עוד אין ביצועים לתרגיל הזה.</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-bg text-xs text-muted">
            <tr><th className="p-3 text-start">תאריך</th><th className="p-3 text-start">אימון</th><th className="p-3 text-start">סטים</th><th className="p-3 text-start">סטטוס והערות</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const mine = (sets ?? []).filter((x: { session_exercise_id: string; is_completed: boolean }) => x.session_exercise_id === r.id && x.is_completed);
              return (
                <tr key={r.id} className="border-t border-line align-top">
                  <td className="p-3 whitespace-nowrap">{fmt(r.session!.performed_at)}</td>
                  <td className="p-3"><Link href={`/session/${r.session_id}`} className="underline">{r.session!.name}</Link></td>
                  <td className="p-3 font-semibold" dir="ltr" style={{ textAlign: "start" }}>{mine.length ? mine.map((m: Parameters<typeof fmtSet>[0]) => fmtSet(m)).join(" · ") : "—"}</td>
                  <td className="p-3 text-muted">
                    {exerciseStatusLabels[r.status]}{r.reason ? ` · ${reasonLabels[r.reason as Reason]}` : ""}
                    {r.note && <span className="block">{r.note}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </CoachShell>
  );
}
