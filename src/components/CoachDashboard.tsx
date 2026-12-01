import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CoachShell } from "@/components/Shell";
import { dayNames, ilDate, timeAgo, weekDays, windows } from "@/lib/dates";
import { reasonLabels, sessionStatusLabels, type Reason } from "@/lib/session-meta";

type Attention = { key: string; mark: string; title: string; text: string; at: string; href: string };

export async function CoachDashboard({
  supabase,
  workspace,
  userName,
}: {
  supabase: SupabaseClient;
  workspace: string;
  userName: string;
}) {
  const today = ilDate(new Date());
  const days = weekDays(today);
  const { since14, since7, stale, dayAgo } = windows();
  const weekStartIso = new Date(`${days[0]}T00:00:00Z`).toISOString();

  const [clientsR, schedR, sessR, painR, changeR, staleR, recentR] = await Promise.all([
    supabase.from("clients").select("id, full_name, goals").eq("status", "active").order("full_name"),
    supabase.from("scheduled_workouts").select("id, client_id, name, planned_date, status").gte("planned_date", days[0]).lte("planned_date", days[6]).neq("status", "cancelled"),
    supabase.from("workout_sessions").select("id, client_id, name, status, performed_at").gte("performed_at", dayAgo(new Date(weekStartIso).getTime())).neq("status", "in_progress"),
    supabase.from("notes").select("id, client_id, body, created_at").eq("is_pain_report", true).gte("created_at", since14).order("created_at", { ascending: false }).limit(5),
    supabase.from("change_events").select("id, client_id, session_id, action, reason, created_at").in("action", ["skip", "replace"]).gte("created_at", since7).order("created_at", { ascending: false }).limit(5),
    supabase.from("workout_sessions").select("id, client_id, name, started_at").eq("status", "in_progress").lt("started_at", stale).limit(5),
    supabase.from("workout_sessions").select("id, client_id, name, status, performed_at").neq("status", "in_progress").order("performed_at", { ascending: false }).limit(8),
  ]);

  const clients = clientsR.data ?? [];
  const name = new Map(clients.map((c) => [c.id as string, c.full_name as string]));
  const nm = (id: string | null) => (id && name.get(id)) || "מתאמן";

  const sched = schedR.data ?? [];
  const sessWeek = (sessR.data ?? []).filter((s) => days.includes(ilDate(s.performed_at)));

  // עמידה בתוכנית: עד היום בלבד
  const due = sched.filter((s) => s.planned_date! <= today);
  const dueDone = due.filter((s) => s.status === "completed" || s.status === "partial").length;
  const adherence = due.length ? Math.round((dueDone / due.length) * 100) : null;

  const attention: Attention[] = [
    ...(painR.data ?? []).map((n) => ({ key: `p${n.id}`, mark: "!", title: nm(n.client_id), text: n.body as string, at: n.created_at as string, href: `/clients/${n.client_id}` })),
    ...(changeR.data ?? []).map((c) => ({
      key: `c${c.id}`, mark: "↻", title: nm(c.client_id),
      text: `${c.action === "skip" ? "דילג על תרגיל" : "החליף תרגיל"}${c.reason ? ` · ${reasonLabels[c.reason as Reason]}` : ""}`,
      at: c.created_at as string, href: c.session_id ? `/session/${c.session_id}` : `/clients/${c.client_id}`,
    })),
    ...(staleR.data ?? []).map((s) => ({ key: `s${s.id}`, mark: "•", title: nm(s.client_id), text: `אימון "${s.name}" נשאר פתוח`, at: s.started_at as string, href: `/session/${s.id}` })),
  ]
    .sort((a, b) => +new Date(b.at) - +new Date(a.at))
    .slice(0, 6);

  // גרף שבועי
  const chart = days.map((d, i) => ({
    day: dayNames[i],
    planned: sched.filter((s) => s.planned_date === d).length,
    done: sessWeek.filter((s) => ilDate(s.performed_at) === d).length,
  }));
  const maxBar = Math.max(1, ...chart.flatMap((c) => [c.planned, c.done]));

  // היום
  const todays = sched.filter((s) => s.planned_date === today);
  const statusLabel: Record<string, string> = { planned: "מתוכנן", in_progress: "בביצוע", completed: "הושלם", partial: "חלקי", skipped: "דולג" };

  // לפי מתאמן
  const lastBy = new Map<string, string>();
  (recentR.data ?? []).forEach((s) => { if (!lastBy.has(s.client_id)) lastBy.set(s.client_id, s.performed_at); });

  const hour = Number(new Date().toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Jerusalem" }));
  const greeting = hour < 12 ? "בוקר טוב" : hour < 18 ? "צהריים טובים" : "ערב טוב";
  const card = "rounded-2xl border border-line bg-card p-4 md:p-6";

  const kpis = [
    { label: "מתאמנים פעילים", value: String(clients.length) },
    { label: "אימונים השבוע", value: String(sessWeek.length), sub: `מתוך ${sched.length} מתוכננים` },
    { label: "עמידה בתוכנית", value: adherence == null ? "—" : `${adherence}%`, sub: "אימונים מתוכננים עד היום" },
    { label: "דורשים תשומת לב", value: String(attention.length) },
  ];

  return (
    <CoachShell workspace={workspace} userName={userName} active="home">
      <h1 className="text-2xl font-bold md:text-3xl">{greeting}, {userName}.</h1>
      <p className="mt-1 text-sm text-muted">הנה מה שקורה אצל המתאמנים שלך.</p>

      <section aria-label="מדדים" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {kpis.map((k) => (
          <div key={k.label} className={card}>
            <span className="text-sm text-muted">{k.label}</span>
            <div className="mt-1 text-3xl font-bold md:text-4xl">{k.value}</div>
            {k.sub && <span className="text-xs text-muted">{k.sub}</span>}
          </div>
        ))}
      </section>

      <div className="mt-6 flex flex-wrap items-start gap-4">
        <section className={`${card} min-w-0 flex-[2_1_420px]`}>
          <h2 className="text-lg font-bold">קצב ההתקדמות</h2>
          <p className="mb-3 text-sm text-muted">אימונים מתוכננים מול אימונים שבוצעו, השבוע</p>
          <div className="mb-3 flex gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5"><i className="inline-block size-2.5 rounded-sm bg-soft" />מתוכנן</span>
            <span className="flex items-center gap-1.5"><i className="inline-block size-2.5 rounded-sm bg-dark" />בוצע</span>
          </div>
          <div className="flex h-56 gap-2">
            {chart.map((c) => (
              <div key={c.day} className="flex min-w-0 flex-1 flex-col justify-end gap-2">
                <div className="flex h-44 items-end justify-center gap-1 border-b border-line">
                  <div className="w-3.5 rounded-t bg-soft" style={{ height: `${(c.planned / maxBar) * 100}%` }} title={`מתוכנן: ${c.planned}`} />
                  <div className="w-3.5 rounded-t bg-dark" style={{ height: `${(c.done / maxBar) * 100}%` }} title={`בוצע: ${c.done}`} />
                </div>
                <span className="text-center text-xs text-muted">{c.day}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={`${card} min-w-0 flex-[1_1_300px]`}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-bold">כדאי לשים לב</h2>
            {attention.length > 0 && <span className="rounded-full bg-warn-bg px-3 py-0.5 text-xs font-semibold text-warn">{attention.length} פריטים</span>}
          </div>
          {attention.length === 0 && <p className="text-sm text-muted">אין כרגע דבר שדורש תשומת לב.</p>}
          {attention.map((a) => (
            <Link key={a.key} href={a.href} className="flex min-h-14 gap-3 border-t border-line py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-warn-bg font-extrabold text-warn">{a.mark}</span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <b className="text-sm">{a.title}</b>
                <span className="text-[13px] leading-snug text-muted">{a.text}</span>
                <span className="text-xs text-muted">{timeAgo(a.at)}</span>
              </span>
            </Link>
          ))}
        </section>
      </div>

      <div className="mt-4 flex flex-wrap items-start gap-4">
        <section className={`${card} min-w-0 flex-[1_1_320px]`}>
          <h2 className="text-lg font-bold">היום</h2>
          {todays.length === 0 && <p className="mt-2 text-sm text-muted">אין אימונים מתוכננים להיום.</p>}
          {todays.map((s) => (
            <Link key={s.id} href={`/clients/${s.client_id}`} className="flex min-h-12 items-center justify-between gap-3 border-t border-line py-3 first:mt-2">
              <span><b className="text-sm">{nm(s.client_id)}</b><span className="block text-xs text-muted">{s.name}</span></span>
              <span className="rounded-full bg-soft px-3 py-0.5 text-xs font-semibold text-dark">{statusLabel[s.status]}</span>
            </Link>
          ))}
        </section>

        <section className={`${card} min-w-0 flex-[1_1_320px]`}>
          <h2 className="text-lg font-bold">עדכונים אחרונים</h2>
          {(recentR.data ?? []).length === 0 && <p className="mt-2 text-sm text-muted">עוד לא בוצעו אימונים.</p>}
          {(recentR.data ?? []).map((s) => (
            <Link key={s.id} href={`/session/${s.id}`} className="flex min-h-12 items-center justify-between gap-3 border-t border-line py-3 first:mt-2">
              <span><b className="text-sm">{nm(s.client_id)}</b><span className="block text-xs text-muted">{s.name} · {timeAgo(s.performed_at)}</span></span>
              <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${s.status === "partial" ? "bg-warn-bg text-warn" : "bg-soft text-dark"}`}>{sessionStatusLabels[s.status]}</span>
            </Link>
          ))}
        </section>
      </div>

      <section className={`${card} mt-4`}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">המתאמנים שלי</h2>
          <Link href="/clients/new" className="min-h-11 rounded-xl bg-dark px-4 py-2.5 text-sm font-semibold text-white">+ הוספת מתאמן</Link>
        </div>
        {clients.length === 0 && <p className="text-sm text-muted">עוד אין מתאמנים.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <tbody>
              {clients.map((c) => {
                const mine = sched.filter((s) => s.client_id === c.id);
                const done = mine.filter((s) => s.status === "completed" || s.status === "partial").length;
                return (
                  <tr key={c.id} className="border-t border-line">
                    <td className="py-3"><Link href={`/clients/${c.id}`} className="font-bold">{c.full_name}</Link></td>
                    <td className="py-3 text-muted">{c.goals ?? "—"}</td>
                    <td className="py-3 text-muted">{mine.length ? `${done}/${mine.length} השבוע` : "אין אימונים השבוע"}</td>
                    <td className="py-3 text-muted">{lastBy.has(c.id) ? timeAgo(lastBy.get(c.id)!) : "עוד לא התאמן"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </CoachShell>
  );
}
