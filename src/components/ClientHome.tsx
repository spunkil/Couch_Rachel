import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { signOut } from "@/app/actions";
import { startWorkout } from "@/app/session/actions";
import { fmtDate, sessionStatusLabels } from "@/lib/session-meta";

export async function ClientHome({
  supabase,
  client,
  error,
}: {
  supabase: SupabaseClient;
  client: { id: string; full_name: string };
  error?: string;
}) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

  const [{ data: scheduled }, { data: open }, { data: recent }] = await Promise.all([
    supabase
      .from("scheduled_workouts")
      .select("id, name, planned_date, is_flexible, status")
      .eq("client_id", client.id)
      .in("status", ["planned", "in_progress"])
      .order("planned_date", { ascending: true, nullsFirst: false }),
    supabase.from("workout_sessions").select("id, scheduled_workout_id").eq("client_id", client.id).eq("status", "in_progress"),
    supabase
      .from("workout_sessions")
      .select("id, name, status, performed_at")
      .eq("client_id", client.id)
      .neq("status", "in_progress")
      .order("performed_at", { ascending: false })
      .limit(5),
  ]);

  const openBySched = new Map((open ?? []).map((s) => [s.scheduled_workout_id as string, s.id as string]));
  const list = scheduled ?? [];
  // הבא: אימון בביצוע, אחר כך הקרוב ביותר שמגיע לו (תאריך מהיום והלאה או גמיש)
  const next =
    list.find((s) => openBySched.has(s.id)) ??
    list.find((s) => !s.planned_date || s.planned_date >= today) ??
    list[0];
  const upcoming = list.filter((s) => s.id !== next?.id).slice(0, 4);
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Jerusalem" }));
  const greeting = hour < 12 ? "בוקר טוב" : hour < 18 ? "צהריים טובים" : "ערב טוב";

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 p-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <span className="text-sm text-muted">{fmtDate(today)}</span>
          <h1 className="text-2xl font-bold">{greeting}, {client.full_name.split(" ")[0]}</h1>
        </div>
        <form action={signOut}><button className="min-h-11 px-2 text-sm text-muted">התנתקות</button></form>
      </header>

      {error && <p role="alert" className="rounded-xl bg-warn-bg p-4 text-sm text-warn" dir="ltr">{error}</p>}

      {next ? (
        <section className="flex flex-col gap-2 rounded-3xl bg-dark p-6 text-white">
          <span className="text-sm font-semibold text-soft">
            {openBySched.has(next.id) ? "אימון בביצוע" : next.planned_date === today ? "האימון שלך להיום" : "האימון הבא שלך"}
          </span>
          <h2 className="text-2xl font-bold">{next.name}</h2>
          <span className="text-sm text-white/80">{fmtDate(next.planned_date)}</span>
          {openBySched.has(next.id) ? (
            <Link href={`/session/${openBySched.get(next.id)}`} className="mt-3 flex min-h-14 items-center justify-center rounded-2xl bg-soft text-lg font-extrabold text-dark">
              המשך אימון
            </Link>
          ) : (
            <form action={startWorkout}>
              <input type="hidden" name="scheduled_id" value={next.id} />
              <button className="mt-3 flex min-h-14 w-full items-center justify-center rounded-2xl bg-soft text-lg font-extrabold text-dark">
                התחלת אימון
              </button>
            </form>
          )}
        </section>
      ) : (
        <p className="rounded-2xl border border-dashed border-muted p-6 text-center text-muted">
          אין כרגע אימון מתוכנן. המאמנת תשבץ לך אימון והוא יופיע כאן.
        </p>
      )}

      {upcoming.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-bold">בקרוב</h2>
          <ul className="mt-2">
            {upcoming.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-b-0">
                <b className="text-[15px]">{s.name}</b>
                <span className="text-sm text-muted">{fmtDate(s.planned_date)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(recent ?? []).length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-bold">האחרונים</h2>
          <ul className="mt-2">
            {(recent ?? []).map((s) => (
              <li key={s.id}>
                <Link href={`/session/${s.id}`} className="flex min-h-12 items-center justify-between gap-3 border-b border-line py-2 last:border-b-0">
                  <span><b className="text-[15px]">{s.name}</b><span className="block text-xs text-muted">{fmtDate(s.performed_at)}</span></span>
                  <span className="rounded-full bg-soft px-3 py-0.5 text-xs font-semibold text-dark">{sessionStatusLabels[s.status]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
