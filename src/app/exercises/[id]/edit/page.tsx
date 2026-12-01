import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { ExerciseFields } from "@/components/ExerciseForm";
import { addAlternative, removeAlternative, updateExercise } from "../../actions";

export const instant = false;

export default async function EditExercisePage({ params, searchParams }: PageProps<"/exercises/[id]/edit">) {
  const { id } = await params;
  const { error } = await searchParams;
  const { supabase, workspace, userName } = await requireCoach();

  const { data: ex } = await supabase.from("exercises").select("*").eq("id", id).maybeSingle();
  if (!ex) notFound();

  const [{ data: alts }, { data: bank }] = await Promise.all([
    supabase.from("exercise_alternatives").select("alternative_id").eq("exercise_id", id),
    supabase.from("exercises").select("id, name").is("archived_at", null).neq("id", id).order("name"),
  ]);
  const altIds = new Set((alts ?? []).map((a) => a.alternative_id as string));
  const names = new Map((bank ?? []).map((b) => [b.id as string, b.name as string]));
  const { data: archivedAlts } = altIds.size ? await supabase.from("exercises").select("id, name").in("id", [...altIds]) : { data: [] };
  (archivedAlts ?? []).forEach((a) => names.set(a.id, a.name));

  return (
    <CoachShell workspace={workspace} userName={userName} active="exercises">
      <Link href="/exercises" className="text-sm text-muted">→ חזרה לבנק</Link>
      <h1 className="mt-2 text-2xl font-bold md:text-3xl">עריכת תרגיל</h1>
      <p className="mt-1 text-sm text-muted">שינוי שם או הוראות לא משנה את ההיסטוריה של המתאמנים, והיא נשארת מקושרת לאותו תרגיל.</p>

      <form action={updateExercise} className="mt-8 flex max-w-2xl flex-col gap-5">
        <input type="hidden" name="id" value={id} />
        {error && <p role="alert" className="rounded-xl bg-warn-bg p-4 text-warn">{error === "name" ? "צריך להזין שם." : error === "dup" ? "כבר קיים תרגיל אחר בשם הזה." : <code dir="ltr">{String(error)}</code>}</p>}
        <ExerciseFields d={ex} />
        <div className="flex gap-3">
          <button className="min-h-12 rounded-xl bg-dark px-8 font-bold text-white">שמירה</button>
          <Link href="/exercises" className="inline-flex min-h-12 items-center px-4 font-semibold text-muted">ביטול</Link>
        </div>
      </form>

      <section className="mt-10 max-w-2xl rounded-2xl border border-line bg-card p-6">
        <h2 className="text-lg font-bold">תרגילים חלופיים</h2>
        <p className="mt-1 text-sm text-muted">אלה ההצעות שהמתאמן יראה כשהוא מחליף תרגיל באמצע אימון.</p>
        <ul className="mt-3">
          {[...altIds].map((a) => (
            <li key={a} className="flex min-h-12 items-center justify-between gap-3 border-t border-line py-2">
              <span>{names.get(a) ?? "תרגיל"}</span>
              <form action={removeAlternative}>
                <input type="hidden" name="id" value={id} /><input type="hidden" name="alternative_id" value={a} />
                <button className="min-h-11 px-2 text-sm text-muted">הסרה</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addAlternative} className="mt-3 flex flex-wrap gap-2 border-t border-line pt-4">
          <input type="hidden" name="id" value={id} />
          <label className="sr-only" htmlFor="alt">הוספת חלופה</label>
          <select id="alt" name="alternative_id" required defaultValue="" className="min-h-11 min-w-56 flex-1 rounded-xl border border-line bg-card px-3">
            <option value="" disabled>בחירת תרגיל חלופי…</option>
            {(bank ?? []).filter((b) => !altIds.has(b.id)).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button className="min-h-11 rounded-xl bg-soft px-5 font-semibold text-dark">+ הוספה</button>
        </form>
      </section>
    </CoachShell>
  );
}
