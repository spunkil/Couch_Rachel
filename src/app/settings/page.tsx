import { headers } from "next/headers";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { adminEnabled } from "@/lib/supabase/admin";
import { cancelInvite, inviteCoach, resendInvite } from "./actions";

export const instant = false;

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const { supabase, workspace, userName } = await requireCoach();
  const { error, sent } = await searchParams;
  const canEmail = adminEnabled();
  const [{ data: invites }, { count }] = await Promise.all([
    supabase.from("coach_invites").select("id, email, claimed_at").order("created_at", { ascending: false }),
    supabase.from("coach_members").select("id", { count: "exact", head: true }).eq("role", "coach"),
  ]);

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const inviteText = (email: string) =>
    `היי, הוספתי אותך כמאמנת ב-CoachOS. היכנסי לכאן: ${origin}/login ולחצי "הרשמה" עם המייל ${email}. אחרי אימות המייל תיכנסי לסביבת העבודה.`;

  return (
    <CoachShell workspace={workspace} userName={userName} active="settings">
      <h1 className="text-2xl font-bold md:text-3xl">הגדרות</h1>
      <section className="mt-8 max-w-2xl rounded-2xl border border-line bg-card p-6">
        <h2 className="text-lg font-bold">מאמנות בסביבה</h2>
        <p className="mt-1 text-sm text-muted">{count ?? 1} מאמנות פעילות. מאמנת שמוזמנת רואה את כל המתאמנים, התרגילים והאימונים של הסביבה.</p>

        <form action={inviteCoach} className="mt-4 flex flex-wrap gap-3">
          <label className="sr-only" htmlFor="email">מייל להזמנה</label>
          <input id="email" name="email" type="email" dir="ltr" required placeholder="מייל של המאמנת" className="min-h-12 min-w-56 flex-1 rounded-xl border border-line bg-card px-4 outline-none focus:border-dark" />
          <button className="min-h-12 rounded-xl bg-dark px-6 font-bold text-white">הוספת מאמנת</button>
        </form>
        {typeof sent === "string" && <p role="status" className="mt-3 rounded-xl bg-soft p-3 text-sm text-dark">נשלח מייל הזמנה אל <span dir="ltr">{sent}</span>.</p>}
        {error && <p role="alert" className="mt-3 rounded-xl bg-warn-bg p-3 text-sm text-warn">{error === "email" ? "מייל לא תקין." : error === "dup" ? "המייל הזה כבר הוזמן." : error === "registered" ? "המייל הזה כבר רשום במערכת. אפשר להתחבר, והסביבה תתחבר אליו בכניסה." : error === "disabled" ? "שליחת מייל עדיין לא הוגדרה. שלח את ההזמנה ב-WhatsApp או במייל מהכפתורים." : <code dir="ltr">{String(error)}</code>}</p>}
        <p className="mt-3 text-sm text-muted">{canEmail ? "ההוספה שולחת לה מייל הזמנה עם קישור לקביעת סיסמה. אפשר גם לשלוח שוב או להשתמש ב-WhatsApp." : "שליחת מייל אוטומטית עדיין לא הוגדרה. ההוספה מאשרת למייל להירשם, ושולחים את ההזמנה בכפתורים שברשימה."}</p>

        <ul className="mt-4">
          {(invites ?? []).map((i) => (
            <li key={i.id} className="flex min-h-12 items-center justify-between gap-3 border-t border-line py-2">
              <span dir="ltr" className="text-sm">{i.email}</span>
              <span className="flex flex-wrap items-center gap-2 text-sm text-muted">
                {i.claimed_at ? "הצטרפה" : "ממתינה להרשמה"}
                {!i.claimed_at && canEmail && (
                  <form action={resendInvite}><input type="hidden" name="email" value={i.email} /><button className="min-h-11 rounded-lg bg-dark px-3 font-semibold text-white">שליחת מייל</button></form>
                )}
                {!i.claimed_at && (
                  <>
                    <a href={`https://wa.me/?text=${encodeURIComponent(inviteText(i.email))}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-lg bg-soft px-3 font-semibold text-dark">שליחה ב-WhatsApp</a>
                    <a href={`mailto:${i.email}?subject=${encodeURIComponent("הזמנה ל-CoachOS")}&body=${encodeURIComponent(inviteText(i.email))}`} className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 font-semibold text-ink">שליחה במייל</a>
                  </>
                )}
                {!i.claimed_at && (
                  <form action={cancelInvite}><input type="hidden" name="id" value={i.id} /><button className="min-h-11 px-2">ביטול</button></form>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-6 text-sm text-muted"><a href="/whoami" className="underline">אבחון חשבון</a> (לבדיקת תפקיד והרשאות)</p>
    </CoachShell>
  );
}
