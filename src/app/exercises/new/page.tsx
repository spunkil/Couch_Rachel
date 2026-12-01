import Link from "next/link";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { categories, measureHint, measureLabels, type MeasureType } from "@/lib/exercise-meta";
import { createExercise } from "../actions";

export const instant = false;

const input = "min-h-12 w-full rounded-xl border border-line bg-card px-4 text-base text-ink outline-none focus:border-dark";
const label = "flex flex-col gap-1.5 text-sm text-muted";

export default async function NewExercisePage({ searchParams }: PageProps<"/exercises/new">) {
  const { workspace, userName } = await requireCoach();
  const { error } = await searchParams;

  return (
    <CoachShell workspace={workspace} userName={userName} active="exercises">
      <Link href="/exercises" className="text-sm text-muted">→ חזרה לבנק</Link>
      <h1 className="mt-2 text-3xl font-bold">תרגיל חדש</h1>

      <form action={createExercise} className="mt-8 flex max-w-2xl flex-col gap-5">
        {error && (
          <p role="alert" className="rounded-xl bg-warn-bg p-4 text-warn">
            {error === "name" ? "צריך להזין שם." : error === "dup" ? "כבר קיים תרגיל בשם הזה. כדי לשמור על היסטוריה אחת, השתמש בקיים." : <code dir="ltr">{String(error)}</code>}
          </p>
        )}
        <label className={label}>שם התרגיל *<input name="name" required className={input} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>קטגוריה
            <select name="category" className={input} defaultValue="">
              <option value="">ללא</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className={label}>סוג מדידה
            <select name="measure_type" className={input} defaultValue="strength">
              {(Object.keys(measureLabels) as MeasureType[]).map((k) => (
                <option key={k} value={k}>{measureLabels[k]} ({measureHint[k]})</option>
              ))}
            </select>
          </label>
          <label className={label}>קבוצות שרירים (מופרד בפסיקים)<input name="muscle_groups" className={input} /></label>
          <label className={label}>ציוד (מופרד בפסיקים)<input name="equipment" className={input} /></label>
        </div>
        <label className={label}>תיאור קצר<textarea name="description" rows={2} className={`${input} py-3`} /></label>
        <label className={label}>הוראות ביצוע<textarea name="instructions" rows={3} className={`${input} py-3`} /></label>
        <label className={label}>דגשים<textarea name="cues" rows={2} className={`${input} py-3`} /></label>
        <div className="flex gap-3">
          <button className="min-h-12 rounded-xl bg-dark px-8 font-bold text-white">שמירה</button>
          <Link href="/exercises" className="inline-flex min-h-12 items-center px-4 font-semibold text-muted">ביטול</Link>
        </div>
      </form>
    </CoachShell>
  );
}
