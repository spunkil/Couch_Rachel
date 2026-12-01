import Link from "next/link";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { createClientProfile } from "../actions";

export const instant = false;

const input = "min-h-12 w-full rounded-xl border border-line bg-card px-4 text-base text-ink outline-none focus:border-dark";
const label = "flex flex-col gap-1.5 text-sm text-muted";

export default async function NewClientPage({ searchParams }: PageProps<"/clients/new">) {
  const { workspace, userName } = await requireCoach();
  const { error } = await searchParams;

  return (
    <CoachShell workspace={workspace} userName={userName} active="clients">
      <Link href="/clients" className="text-sm text-muted">→ חזרה לרשימה</Link>
      <h1 className="mt-2 text-3xl font-bold">מתאמן חדש</h1>

      <form action={createClientProfile} className="mt-8 flex max-w-2xl flex-col gap-6">
        {error && (
          <p role="alert" className="rounded-xl bg-warn-bg p-4 text-warn">
            {error === "name" ? "צריך להזין שם." : <code dir="ltr">{String(error)}</code>}
          </p>
        )}

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 font-bold text-ink">פרטים בסיסיים</legend>
          <label className={`${label} sm:col-span-2`}>שם מלא *<input name="full_name" required className={input} /></label>
          <label className={label}>טלפון<input name="phone" type="tel" dir="ltr" className={input} /></label>
          <label className={label}>מייל (לכניסת המתאמן)<input name="email" type="email" dir="ltr" className={input} /></label>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 font-bold text-ink">פרופיל מקצועי</legend>
          <label className={`${label} sm:col-span-2`}>מטרות<textarea name="goals" rows={2} className={`${input} py-3`} /></label>
          <label className={label}>ניסיון<input name="experience" className={input} /></label>
          <label className={label}>רמת כושר<input name="fitness_level" className={input} /></label>
          <label className={label}>אימונים בשבוע<input name="weekly_frequency" type="number" min={1} max={14} className={input} /></label>
          <label className={label}>מקום אימון<input name="training_location" className={input} /></label>
          <label className={`${label} sm:col-span-2`}>ציוד זמין (מופרד בפסיקים)<input name="equipment" className={input} /></label>
          <label className={`${label} sm:col-span-2`}>מגבלות ופציעות<textarea name="limitations" rows={2} className={`${input} py-3`} /></label>
          <label className={`${label} sm:col-span-2`}>הערות<textarea name="notes" rows={2} className={`${input} py-3`} /></label>
        </fieldset>

        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" name="weight_tracking_enabled" className="size-5" />
          לאפשר למתאמן להזין משקל גוף
        </label>

        <div className="flex gap-3">
          <button className="min-h-12 rounded-xl bg-dark px-8 font-bold text-white">שמירה</button>
          <Link href="/clients" className="inline-flex min-h-12 items-center px-4 font-semibold text-muted">ביטול</Link>
        </div>
      </form>
    </CoachShell>
  );
}
