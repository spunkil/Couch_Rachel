import Link from "next/link";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { categories, measureLabels, type MeasureType } from "@/lib/exercise-meta";
import { addStarterExercises, archiveExercise, restoreExercise } from "./actions";

export const instant = false;

export default async function ExercisesPage({ searchParams }: PageProps<"/exercises">) {
  const { supabase, workspace, userName } = await requireCoach();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const cat = typeof sp.cat === "string" ? sp.cat : "";

  const showArchived = sp.arch === "1";
  const base = supabase.from("exercises").select("id, name, category, equipment, measure_type");
  let query = (showArchived ? base.not("archived_at", "is", null) : base.is("archived_at", null)).order("name");
  if (q) query = query.ilike("name", `%${q.replace(/[%_]/g, "")}%`);
  if (cat) query = query.eq("category", cat);
  const { data: exercises, error } = await query;

  const filtered = Boolean(q || cat);
  const field = "min-h-11 rounded-xl border border-line bg-card px-4 text-base outline-none focus:border-dark";

  return (
    <CoachShell workspace={workspace} userName={userName} active="exercises">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">בנק תרגילים</h1>
          <p className="mt-1 text-sm text-muted">{exercises?.length ?? 0} תרגילים{showArchived ? " בארכיון" : ""}</p>
        </div>
        <Link href={showArchived ? "/exercises" : "/exercises?arch=1"} className="inline-flex min-h-11 items-center px-2 text-sm text-muted">{showArchived ? "חזרה לפעילים" : "הצגת ארכיון"}</Link>
        <Link href="/exercises/new" className="inline-flex min-h-11 items-center rounded-xl bg-dark px-5 font-semibold text-white">
          + תרגיל חדש
        </Link>
      </header>

      <form className="mt-6 flex flex-wrap gap-3" role="search">
        <label className="sr-only" htmlFor="q">חיפוש תרגיל</label>
        <input id="q" name="q" defaultValue={q} placeholder="חיפוש תרגיל…" className={`${field} min-w-56 flex-1`} />
        <label className="sr-only" htmlFor="cat">קטגוריה</label>
        <select id="cat" name="cat" defaultValue={cat} className={field}>
          <option value="">כל הקטגוריות</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="min-h-11 rounded-xl border border-line bg-card px-5 font-semibold">סינון</button>
        {filtered && <Link href="/exercises" className="inline-flex min-h-11 items-center px-2 text-sm text-muted">ניקוי</Link>}
      </form>

      {error && <p role="alert" className="mt-6 rounded-xl bg-warn-bg p-4 text-warn" dir="ltr">{error.message}</p>}

      {exercises && exercises.length === 0 && !filtered && !showArchived && (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-muted p-8 text-center">
          <p className="text-muted">הבנק ריק. אפשר להתחיל מרשימת תרגילים נפוצים (ואפשר לערוך ולארכב אחר כך), או ליצור תרגיל ראשון.</p>
          <form action={addStarterExercises}>
            <button className="min-h-11 rounded-xl bg-soft px-5 font-semibold text-dark">הוספת 12 תרגילים נפוצים</button>
          </form>
        </div>
      )}
      {exercises && exercises.length === 0 && filtered && (
        <p className="mt-8 text-center text-muted">לא נמצאו תרגילים.</p>
      )}

      {exercises && exercises.length > 0 && (
        <ul className="mt-6 flex flex-col overflow-hidden rounded-2xl border border-line bg-card">
          {exercises.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-4 border-b border-line p-4 last:border-b-0">
              <div className="min-w-40 flex-1">
                <Link href={`/exercises/${e.id}/edit`} className="font-bold underline-offset-2 hover:underline">{e.name}</Link>
                <div className="text-sm text-muted">
                  {[e.category, (e.equipment as string[]).join(", ")].filter(Boolean).join(" · ")}
                </div>
              </div>
              <span className="rounded-full bg-soft px-3 py-0.5 text-xs font-semibold text-dark">
                {measureLabels[e.measure_type as MeasureType]}
              </span>
              <Link href={`/exercises/${e.id}/edit`} className="inline-flex min-h-11 items-center px-2 text-sm text-muted">עריכה</Link>
              <form action={showArchived ? restoreExercise : archiveExercise}>
                <input type="hidden" name="id" value={e.id} />
                <button className="min-h-11 px-2 text-sm text-muted" aria-label={`${showArchived ? "שחזור" : "ארכוב"} ${e.name}`}>{showArchived ? "שחזור" : "ארכוב"}</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </CoachShell>
  );
}
