import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { sessionStatusLabels } from "@/lib/session-meta";
import { adminEnabled } from "@/lib/supabase/admin";
import { cancelScheduled, createProgram, emailClientInvite, scheduleWorkout, updateContact, updateScheduled } from "./actions";

export const instant = false;

const statusLabel: Record<string, string> = {
  planned: "מתוכנן", in_progress: "בביצוע", completed: "הושלם", partial: "חלקי", skipped: "דולג", cancelled: "בוטל",
};
const fmt = (d: string | null) => (d ? d.split("-").reverse().join("/") : "תאריך גמיש");
const input = "min-h-11 rounded-xl border border-line bg-card px-3 outline-none focus:border-dark";

export default async function ClientPage({ params, searchParams }: PageProps<"/clients/[id]">) {
  const { id } = await params;
  const { error, sent } = await searchParams;
  const { supabase, workspace, userName } = await requireCoach();

  const { data: c } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();

  const [{ data: programs }, { data: scheduled }, { data: templates }, { data: sessions }, { data: doneEx }] = await Promise.all([
    supabase.from("programs").select("id, name, weeks, start_date, status").eq("client_id", id).eq("status", "active").order("created_at", { ascending: false }),
    supabase.from("scheduled_workouts").select("id, name, planned_date, is_flexible, status").eq("client_id", id)
      .order("planned_date", { ascending: true, nullsFirst: false }),
    supabase.from("workout_templates").select("id, name").is("archived_at", null).order("name"),
    supabase.from("workout_sessions").select("id, name, status, performed_at").eq("client_id", id).order("performed_at", { ascending: false }).limit(10),
    supabase.from("session_exercises").select("exercise_id, session_id").eq("client_id", id).in("status", ["as_planned", "partial", "modified", "substituted"]),
  ]);
  const exCount = new Map<string, number>();
  (doneEx ?? []).forEach((e) => exCount.set(e.exercise_id, (exCount.get(e.exercise_id) ?? 0) + 1));
  const { data: exNames } = exCount.size
    ? await supabase.from("exercises").select("id, name").in("id", [...exCount.keys()]).order("name")
    : { data: [] as { id: string; name: string }[] };
  const program = programs?.[0];
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const inviteText = `היי ${c.full_name.split(" ")[0]}, הוספתי אותך ל-CoachOS לניהול האימונים שלך. היכנס לכאן: ${origin}/login ולחץ "הרשמה" עם המייל ${c.email ?? ""}. אחרי אימות המייל תראה את האימון שלך.`;

  const details = [
    ["מטרות", c.goals], ["ניסיון", c.experience], ["רמת כושר", c.fitness_level],
    ["אימונים בשבוע", c.weekly_frequency], ["מקום אימון", c.training_location],
    ["ציוד", (c.equipment as string[]).join(", ")], ["מגבלות", c.limitations], ["הערות", c.notes],
  ].filter(([, v]) => v);

  return (
    <CoachShell workspace={workspace} userName={userName} active="clients">
      <Link href="/clients" className="text-sm text-muted">→ חזרה לכל המתאמנים</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold md:text-3xl">{c.full_name}</h1>
        <Link href={`/clients/${id}/edit`} className="inline-flex min-h-11 items-center rounded-xl border border-line bg-card px-5 text-sm font-semibold">עריכת פרופיל</Link>
      </div>
      <p className="mt-1 text-sm text-muted" dir="ltr" style={{ textAlign: "start" }}>{[c.phone, c.email].filter(Boolean).join(" · ")}</p>

      {sent && <p role="status" className="mt-4 rounded-xl bg-soft p-4 text-dark">נשלח מייל הזמנה למתאמן.</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-warn-bg p-4 text-warn">
        {error === "template" ? "צריך לבחור אימון." : error === "noemail" ? "אין מייל בכרטיס." : error === "registered" ? "המייל הזה כבר רשום במערכת, והמתאמן יכול להתחבר." : error === "disabled" ? "שליחת מייל עדיין לא הוגדרה. אפשר לשלוח ב-WhatsApp." : error === "program" ? "צריך להזין שם לתוכנית." : <code dir="ltr">{String(error)}</code>}
      </p>}

      <div className="mt-8 flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[2_1_440px] flex-col gap-6">
          <section className="rounded-2xl border border-line bg-card p-6">
            <h2 className="text-lg font-bold">פרטי קשר וכניסה</h2>
            <form action={updateContact} className="mt-3 flex flex-wrap items-end gap-3">
              <input type="hidden" name="cid" value={id} />
              <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm text-muted">מייל (לכניסת המתאמן)
                <input name="email" type="email" dir="ltr" defaultValue={c.email ?? ""} className={input} /></label>
              <label className="flex min-w-40 flex-col gap-1 text-sm text-muted">טלפון
                <input name="phone" type="tel" dir="ltr" defaultValue={c.phone ?? ""} className={input} /></label>
              <button className="min-h-11 rounded-xl border border-line px-5 font-semibold">שמירה</button>
            </form>
            {!c.user_id && c.email && (
              <div className="mt-3 rounded-xl bg-bg p-3">
                <p className="text-sm font-semibold">הזמנה למתאמן</p>
                {adminEnabled() && (
                  <form action={emailClientInvite} className="mt-2"><input type="hidden" name="cid" value={id} /><button className="min-h-11 rounded-xl bg-dark px-4 text-sm font-semibold text-white">שליחת מייל הזמנה</button></form>
                )}
                <textarea readOnly rows={3} value={inviteText} className="mt-2 w-full rounded-lg border border-line bg-card p-2 text-sm" aria-label="נוסח הזמנה" />
                <a href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center rounded-xl bg-soft px-4 text-sm font-semibold text-dark">שליחה ב-WhatsApp</a>
                <a href={`mailto:${c.email}?subject=${encodeURIComponent("הזמנה ל-CoachOS")}&body=${encodeURIComponent(inviteText)}`} className="mr-2 mt-2 inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold">שליחה במייל</a>
              </div>
            )}
            <p className="mt-2 text-xs text-muted">{c.user_id ? "המתאמן כבר מחובר לכרטיס." : "רק מייל שנשמר כאן יכול להירשם. אחרי ההרשמה הכרטיס מתחבר אליו אוטומטית."}</p>
          </section>

          <section className="rounded-2xl border border-line bg-card p-6">
            <h2 className="text-lg font-bold">תוכנית פעילה</h2>
            {program ? (
              <p className="mt-2">
                <b>{program.name}</b>
                <span className="text-sm text-muted">
                  {program.weeks ? ` · ${program.weeks} שבועות` : ""}{program.start_date ? ` · מ-${fmt(program.start_date)}` : ""}
                </span>
              </p>
            ) : (
              <form action={createProgram} className="mt-3 flex flex-wrap items-end gap-3">
                <input type="hidden" name="cid" value={id} />
                <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm text-muted">שם התוכנית
                  <input name="name" required placeholder="למשל: כוח 8 שבועות" className={input} /></label>
                <label className="flex w-24 flex-col gap-1 text-sm text-muted">שבועות
                  <input name="weeks" type="number" min={1} className={input} /></label>
                <label className="flex flex-col gap-1 text-sm text-muted">תחילה
                  <input name="start_date" type="date" className={input} /></label>
                <button className="min-h-11 rounded-xl bg-dark px-5 font-bold text-white">יצירת תוכנית</button>
              </form>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-card p-6">
            <h2 className="text-lg font-bold">אימונים מתוכננים</h2>
            {(scheduled ?? []).length === 0 && <p className="mt-3 text-sm text-muted">עוד לא שויכו אימונים.</p>}
            <ul className="mt-2 flex flex-col">
              {(scheduled ?? []).map((s) => (
                <li key={s.id} className={`flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-b-0 ${s.status === "cancelled" ? "opacity-50" : ""}`}>
                  <div className="min-w-40 flex-1">
                    <b>{s.name}</b>
                    <div className="text-sm text-muted">{fmt(s.planned_date)}{s.is_flexible && s.planned_date ? " (גמיש)" : ""}</div>
                  </div>
                  <span className="rounded-full bg-soft px-3 py-0.5 text-xs font-semibold text-dark">{statusLabel[s.status]}</span>
                  {s.status === "planned" && (
                    <>
                      <form action={updateScheduled} className="flex items-center gap-2">
                        <input type="hidden" name="cid" value={id} />
                        <input type="hidden" name="id" value={s.id} />
                        <label className="sr-only" htmlFor={`d-${s.id}`}>תאריך חדש</label>
                        <input id={`d-${s.id}`} type="date" name="planned_date" defaultValue={s.planned_date ?? ""} className={`${input} min-h-10`} />
                        <button className="min-h-10 rounded-lg border border-line px-3 text-sm">עדכון</button>
                      </form>
                      <form action={cancelScheduled}>
                        <input type="hidden" name="cid" value={id} />
                        <input type="hidden" name="id" value={s.id} />
                        <button className="min-h-10 px-2 text-sm text-muted">ביטול</button>
                      </form>
                    </>
                  )}
                </li>
              ))}
            </ul>

            <form action={scheduleWorkout} className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
              <input type="hidden" name="cid" value={id} />
              <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm text-muted">שיוך אימון
                <select name="template_id" required defaultValue="" className={input}>
                  <option value="" disabled>בחירת אימון…</option>
                  {(templates ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select></label>
              <label className="flex flex-col gap-1 text-sm text-muted">תאריך (אפשר להשאיר ריק)
                <input name="planned_date" type="date" className={input} /></label>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" name="is_flexible" className="size-5" /> תאריך גמיש
              </label>
              <button className="min-h-11 rounded-xl bg-dark px-5 font-bold text-white">שיוך</button>
            </form>
            {(templates ?? []).length === 0 && (
              <p className="mt-3 text-sm text-muted">אין עדיין אימונים. <Link href="/workouts" className="font-bold underline">צור אימון</Link> כדי לשייך.</p>
            )}
          </section>
          <section className="rounded-2xl border border-line bg-card p-6">
            <h2 className="text-lg font-bold">אימונים שבוצעו</h2>
            {(sessions ?? []).length === 0 && <p className="mt-3 text-sm text-muted">עוד לא בוצעו אימונים.</p>}
            <ul className="mt-2">
              {(sessions ?? []).map((x) => (
                <li key={x.id}>
                  <Link href={`/session/${x.id}`} className="flex min-h-12 items-center justify-between gap-3 border-b border-line py-3 last:border-b-0">
                    <span><b>{x.name}</b><span className="block text-xs text-muted">{fmt(x.performed_at)}</span></span>
                    <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${x.status === "partial" ? "bg-warn-bg text-warn" : "bg-soft text-dark"}`}>{sessionStatusLabels[x.status]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-line bg-card p-6">
            <h2 className="text-lg font-bold">היסטוריית תרגילים</h2>
            {(exNames ?? []).length === 0 && <p className="mt-3 text-sm text-muted">ההיסטוריה תתחיל להיבנות אחרי האימון הראשון.</p>}
            <ul className="mt-2">
              {(exNames ?? []).map((e) => (
                <li key={e.id}>
                  <Link href={`/clients/${id}/exercises/${e.id}`} className="flex min-h-12 items-center justify-between gap-3 border-b border-line py-3 last:border-b-0">
                    <b>{e.name}</b><span className="text-sm text-muted">{exCount.get(e.id)} אימונים</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="min-w-0 flex-[1_1_280px] rounded-2xl border border-line bg-card p-6">
          <h2 className="text-lg font-bold">פרופיל מקצועי</h2>
          {details.length === 0 && <p className="mt-2 text-sm text-muted">לא הוזנו פרטים.</p>}
          <dl className="mt-3 flex flex-col gap-3">
            {details.map(([k, v]) => (
              <div key={String(k)}><dt className="text-xs text-muted">{k}</dt><dd className="text-[15px]">{String(v)}</dd></div>
            ))}
          </dl>
        </aside>
      </div>
    </CoachShell>
  );
}
