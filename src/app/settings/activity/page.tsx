import Link from "next/link";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";

export const instant = false;

const entity: Record<string, string> = {
  clients: "מתאמן", exercises: "תרגיל", exercise_alternatives: "חלופה לתרגיל", workout_templates: "אימון (תבנית)",
  workout_sections: "חלק באימון", workout_items: "תרגיל באימון", programs: "תוכנית", program_weeks: "שבוע בתוכנית",
  scheduled_workouts: "אימון מתוכנן", workout_sessions: "אימון שבוצע", session_exercises: "תרגיל באימון שבוצע",
  coach_invites: "הזמנת מאמנת", coach_members: "חברות בסביבה", body_measurements: "מדידת משקל", notes: "הערה",
};
const verb: Record<string, string> = { insert: "נוסף", update: "עודכן", delete: "הוסר" };
const fieldLabel: Record<string, string> = {
  name: "שם", full_name: "שם", title: "כותרת", goals: "מטרות", status: "סטטוס", phone: "טלפון", email: "מייל",
  sets: "סטים", reps_min: "חזרות מ-", reps_max: "חזרות עד", weight_kg: "משקל", duration_sec: "שניות", distance_m: "מרחק",
  rest_sec: "מנוחה", notes: "הערות", note: "הערה", body: "תוכן", position: "סדר", planned_date: "תאריך מתוכנן",
  is_flexible: "תאריך גמיש", actual_date: "תאריך ביצוע", category: "קטגוריה", measure_type: "סוג מדידה",
  description: "תיאור", instructions: "הוראות", cues: "דגשים", archived_at: "ארכוב", equipment: "ציוד",
  limitations: "מגבלות", experience: "ניסיון", fitness_level: "רמת כושר", weekly_frequency: "אימונים בשבוע",
  training_location: "מקום אימון", role: "תפקיד", reason: "סיבה", ended_at: "סיום", claimed_at: "הצטרפות",
  weeks: "שבועות", start_date: "תחילה", kind: "סוג", muscle_groups: "קבוצות שרירים", weight_tracking_enabled: "מעקב משקל",
  is_pain_report: "דיווח כאב", performed_at: "זמן ביצוע",
};

const fmtVal = (v: unknown) => {
  if (v === null || v === undefined || v === "") return "ריק";
  if (typeof v === "boolean") return v ? "כן" : "לא";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "ריק";
  const s = String(v);
  return s.length > 80 ? s.slice(0, 80) + "…" : s;
};

type Change = { old?: unknown; new?: unknown };

function details(action: string, changes: Record<string, unknown> | null): string[] {
  if (!changes) return [];
  const out: string[] = [];
  for (const [k, v] of Object.entries(changes)) {
    const label = fieldLabel[k];
    if (!label) continue;
    if (action === "update") {
      const c = v as Change;
      out.push(`${label}: ${fmtVal(c.old)} ← ${fmtVal(c.new)}`);
    } else if (fmtVal(v) !== "ריק") {
      out.push(`${label}: ${fmtVal(v)}`);
    }
  }
  return out;
}

const when = (iso: string) => new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" });

export default async function ActivityPage({ searchParams }: PageProps<"/settings/activity">) {
  const { supabase, workspace, userName } = await requireCoach();
  const sp = await searchParams;
  const actor = typeof sp.actor === "string" ? sp.actor : "";
  const before = typeof sp.before === "string" ? sp.before : "";

  let q = supabase.from("audit_log").select("id, actor_email, table_name, action, label, changes, created_at").order("created_at", { ascending: false }).limit(101);
  if (actor) q = q.eq("actor_email", actor);
  if (before) q = q.lt("created_at", before);
  const { data, error } = await q;
  const rows = (data ?? []).slice(0, 100);
  const hasMore = (data ?? []).length > 100;

  const { data: actors } = await supabase.from("audit_log").select("actor_email").order("created_at", { ascending: false }).limit(500);
  const emails = [...new Set((actors ?? []).map((a) => a.actor_email as string | null).filter(Boolean) as string[])];

  return (
    <CoachShell workspace={workspace} userName={userName} active="settings">
      <Link href="/settings" className="text-sm text-muted">→ חזרה להגדרות</Link>
      <h1 className="mt-2 text-2xl font-bold md:text-3xl">יומן פעילות</h1>
      <p className="mt-1 text-sm text-muted">כל שינוי בנתונים נרשם כאן אוטומטית: מי עשה, מתי, ומה השתנה.</p>

      <form className="mt-5 flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor="actor">משתמש</label>
        <select id="actor" name="actor" defaultValue={actor} className="min-h-11 rounded-xl border border-line bg-card px-3 text-sm">
          <option value="">כל המשתמשים</option>
          {emails.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <button className="min-h-11 rounded-xl border border-line bg-card px-5 text-sm font-semibold">סינון</button>
      </form>

      {error && <p role="alert" className="mt-4 rounded-xl bg-warn-bg p-4 text-warn" dir="ltr">{error.message}</p>}
      {rows.length === 0 && !error && <p className="mt-8 text-muted">עוד אין פעילות רשומה.</p>}

      <ul className="mt-6 overflow-hidden rounded-2xl border border-line bg-card">
        {rows.map((r) => {
          const d = details(r.action, r.changes as Record<string, unknown> | null);
          return (
            <li key={r.id} className="border-b border-line p-4 last:border-b-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span>
                  <b>{entity[r.table_name] ?? r.table_name}</b> {verb[r.action]}{r.label ? `: ${r.label}` : ""}
                </span>
                <span className="text-xs text-muted">{when(r.created_at)}</span>
              </div>
              <div className="mt-0.5 text-xs text-muted" dir="ltr" style={{ textAlign: "start" }}>{r.actor_email ?? "מערכת"}</div>
              {d.length > 0 && (
                <details className="mt-1 text-sm text-muted">
                  <summary className="inline-flex min-h-9 cursor-pointer items-center">פרטים</summary>
                  <ul className="mt-1 list-disc ps-5">{d.map((x, i) => <li key={i}>{x}</li>)}</ul>
                </details>
              )}
            </li>
          );
        })}
      </ul>

      {hasMore && (
        <Link href={`/settings/activity?${new URLSearchParams({ ...(actor ? { actor } : {}), before: rows[rows.length - 1].created_at }).toString()}`} className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-line bg-card px-5 font-semibold">
          פעילות ישנה יותר
        </Link>
      )}
    </CoachShell>
  );
}
