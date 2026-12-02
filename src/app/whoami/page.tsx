import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

// דף אבחון: מראה איך המערכת מזהה את המשתמש המחובר (רק נתונים שלו, דרך RLS)
export default async function WhoAmI() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: claimedCoach, error: claimErr } = await supabase.rpc("claim_coach_invite");
  const { data: members, error: memErr } = await supabase.from("coach_members").select("coach_id, role, user_id, coaches(name)");
  const mine = (members ?? []).filter((m) => m.user_id === user.id);
  const { data: clients } = await supabase.from("clients").select("id, full_name, email").eq("user_id", user.id);

  const row = (k: string, v: React.ReactNode) => (
    <div className="flex flex-wrap justify-between gap-2 border-t border-line py-3 first:border-t-0">
      <dt className="text-muted">{k}</dt>
      <dd className="font-semibold" dir="ltr">{v}</dd>
    </div>
  );

  const role = mine.some((m) => m.role === "coach") ? "מאמנת" : (clients ?? []).length ? "מתאמן" : "ללא תפקיד";

  return (
    <main className="mx-auto w-full max-w-xl p-6">
      <Link href="/" className="text-sm text-muted">→ חזרה</Link>
      <h1 className="mt-2 text-2xl font-bold">אבחון חשבון</h1>
      <p className="mt-1 text-sm text-muted">כך המערכת מזהה אותך כרגע. אפשר לשלוח צילום מסך של הדף.</p>
      <dl className="mt-6 rounded-2xl border border-line bg-card p-5 text-sm">
        {row("מייל", user.email)}
        {row("אומת", user.email_confirmed_at ? "כן" : "לא")}
        {row("מזהה משתמש", user.id.slice(0, 8) + "…")}
        {row("התפקיד שמזוהה", role)}
        {row("חברות בסביבות מאמנות (שלי)", mine.length ? mine.map((m) => `${(m.coaches as unknown as { name: string } | null)?.name ?? m.coach_id.slice(0, 6)} (${m.role})`).join(", ") : "אין")}
        {row("מספר חברים שאני רואה בסביבה", (members ?? []).length)}
        {row("כרטיסי מתאמן המקושרים אליי", (clients ?? []).length ? (clients ?? []).map((c) => c.full_name).join(", ") : "אין")}
        {row("הצטרפות מהזמנה עכשיו", String(claimedCoach ?? "0"))}
        {(memErr || claimErr) && row("שגיאות", [memErr?.message, claimErr?.message].filter(Boolean).join(" | "))}
      </dl>
    </main>
  );
}
