import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { measureLabels, type MeasureType } from "@/lib/exercise-meta";
import {
  addItem, addSection, deleteItem, deleteSection, moveItem, moveSection,
  renameSection, renameTemplate, updateItem,
} from "../actions";

export const instant = false;

const fieldsFor: Record<MeasureType, string[]> = {
  strength: ["sets", "reps_min", "reps_max", "weight_kg", "rest_sec"],
  bodyweight: ["sets", "reps_min", "reps_max", "duration_sec", "rest_sec"],
  cardio: ["duration_sec", "distance_m"],
  flexibility: ["sets", "duration_sec"],
  skill: ["sets", "reps_min", "reps_max", "duration_sec"],
};
const fieldLabel: Record<string, string> = {
  sets: "סטים", reps_min: "חזרות מ-", reps_max: "עד", weight_kg: "משקל (ק״ג)",
  duration_sec: "שניות", distance_m: "מרחק (מ׳)", rest_sec: "מנוחה (שנ׳)",
};

const sectionPresets = ["חימום", "ניידות", "עיקרי", "אירובי", "גמישות", "עבודה מתקנת"];
const small = "min-h-10 rounded-lg border border-line bg-card px-2 text-sm outline-none focus:border-dark";
const iconBtn = "min-h-10 min-w-10 rounded-lg border border-line bg-card text-sm text-muted";

export default async function WorkoutEditor({ params }: PageProps<"/workouts/[id]">) {
  const { id } = await params;
  const { supabase, workspace, userName } = await requireCoach();

  const { data: t } = await supabase.from("workout_templates").select("id, name, description").eq("id", id).maybeSingle();
  if (!t) notFound();

  const [{ data: sections }, { data: bank }] = await Promise.all([
    supabase
      .from("workout_sections")
      .select("id, title, position, workout_items(id, position, sets, reps_min, reps_max, weight_kg, duration_sec, distance_m, rest_sec, notes, exercises(name, measure_type))")
      .eq("template_id", id)
      .order("position"),
    supabase.from("exercises").select("id, name, category").is("archived_at", null).order("name"),
  ]);

  return (
    <CoachShell workspace={workspace} userName={userName} active="workouts">
      <Link href="/workouts" className="text-sm text-muted">→ חזרה לאימונים</Link>
      <form action={renameTemplate} className="mt-2 flex flex-wrap items-center gap-3">
        <input type="hidden" name="tid" value={t.id} />
        <label className="sr-only" htmlFor="tname">שם האימון</label>
        <input id="tname" name="name" defaultValue={t.name} className="min-h-12 min-w-64 flex-1 rounded-xl border border-transparent bg-transparent px-2 text-2xl font-bold md:text-3xl outline-none hover:border-line focus:border-dark" />
        <label className="sr-only" htmlFor="tdesc">תיאור האימון</label>
        <input id="tdesc" name="description" defaultValue={t.description ?? ""} placeholder="תיאור קצר (אופציונלי)" className="min-h-10 min-w-64 flex-1 basis-full rounded-lg border border-line bg-card px-3 text-sm outline-none focus:border-dark" />
        <button className="min-h-10 rounded-lg border border-line bg-card px-4 text-sm font-semibold">שמירת שם ותיאור</button>
      </form>
      <p className="mt-1 text-sm text-muted">כל שינוי נשמר מיד בלחיצה על &quot;שמירה&quot; בשורה, ושינוי באימון לא משנה אימונים שכבר בוצעו.</p>

      <div className="mt-8 flex flex-col gap-6">
        {(sections ?? []).map((s) => {
          const items = [...s.workout_items].sort((a, b) => a.position - b.position);
          return (
            <section key={s.id} className="rounded-2xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <form action={renameSection} className="flex flex-1 flex-wrap items-center gap-2">
                  <input type="hidden" name="tid" value={t.id} />
                  <input type="hidden" name="section_id" value={s.id} />
                  <label className="sr-only" htmlFor={`st-${s.id}`}>שם החלק</label>
                  <input id={`st-${s.id}`} name="title" defaultValue={s.title} className="min-h-10 min-w-40 flex-1 rounded-lg border border-transparent bg-transparent px-2 text-lg font-bold outline-none hover:border-line focus:border-dark" />
                  <button className={`${iconBtn} px-3`}>שמירה</button>
                </form>
                <form action={moveSection} className="flex gap-1">
                  <input type="hidden" name="tid" value={t.id} />
                  <input type="hidden" name="section_id" value={s.id} />
                  <button name="dir" value="-1" aria-label="הזזת חלק למעלה" className={iconBtn}>↑</button>
                  <button name="dir" value="1" aria-label="הזזת חלק למטה" className={iconBtn}>↓</button>
                  <button formAction={deleteSection} aria-label="מחיקת חלק" className={iconBtn}>✕</button>
                </form>
              </div>

              {items.length === 0 && <p className="mt-4 text-sm text-muted">אין תרגילים בחלק הזה.</p>}
              <div className="mt-3 flex flex-col">
                {items.map((i) => {
                  const ex = i.exercises as unknown as { name: string; measure_type: MeasureType };
                  const vals = i as unknown as Record<string, number | null>;
                  return (
                    <form key={i.id} action={updateItem} className="flex flex-wrap items-end gap-3 border-t border-line py-4">
                      <input type="hidden" name="tid" value={t.id} />
                      <input type="hidden" name="item_id" value={i.id} />
                      <div className="min-w-40 flex-1">
                        <b>{ex.name}</b>
                        <div className="text-xs text-muted">{measureLabels[ex.measure_type]}</div>
                      </div>
                      {fieldsFor[ex.measure_type].map((f) => (
                        <label key={f} className="flex w-20 flex-col gap-1 text-xs text-muted">
                          {fieldLabel[f]}
                          <input name={f} type="number" inputMode="decimal" step="any" min={0} defaultValue={vals[f] ?? ""} className={small} />
                        </label>
                      ))}
                      <label className="flex min-w-32 flex-1 flex-col gap-1 text-xs text-muted">
                        הערה
                        <input name="notes" defaultValue={i.notes ?? ""} className={small} />
                      </label>
                      <div className="flex gap-1">
                        <button className="min-h-10 rounded-lg bg-dark px-3 text-sm font-semibold text-white">שמירה</button>
                        <button formAction={moveItem} name="dir" value="-1" aria-label="הזזה למעלה" className={iconBtn}>↑</button>
                        <button formAction={moveItem} name="dir" value="1" aria-label="הזזה למטה" className={iconBtn}>↓</button>
                        <button formAction={deleteItem} aria-label={`הסרת ${ex.name}`} className={iconBtn}>✕</button>
                      </div>
                    </form>
                  );
                })}
              </div>

              <form action={addItem} className="mt-3 flex flex-wrap gap-2 border-t border-line pt-4">
                <input type="hidden" name="tid" value={t.id} />
                <input type="hidden" name="section_id" value={s.id} />
                <label className="sr-only" htmlFor={`ex-${s.id}`}>תרגיל להוספה</label>
                <select id={`ex-${s.id}`} name="exercise_id" required defaultValue="" className="min-h-11 min-w-56 flex-1 rounded-xl border border-line bg-card px-3">
                  <option value="" disabled>בחירת תרגיל מהבנק…</option>
                  {(bank ?? []).map((e) => <option key={e.id} value={e.id}>{e.name}{e.category ? ` · ${e.category}` : ""}</option>)}
                </select>
                <button className="min-h-11 rounded-xl bg-soft px-5 font-semibold text-dark">+ הוספה</button>
              </form>
            </section>
          );
        })}
      </div>

      {(bank ?? []).length === 0 && (
        <p className="mt-6 rounded-xl bg-soft p-4 text-sm text-dark">
          בנק התרגילים ריק. <Link href="/exercises" className="font-bold underline">הוסף תרגילים</Link> כדי לבנות אימון.
        </p>
      )}

      <form action={addSection} className="mt-6 flex flex-wrap gap-2">
        <input type="hidden" name="tid" value={t.id} />
        <label className="sr-only" htmlFor="newsec">שם חלק חדש</label>
        <input id="newsec" name="title" list="presets" required placeholder="חלק חדש (חימום, אירובי…)" className="min-h-11 min-w-56 rounded-xl border border-line bg-card px-4 outline-none focus:border-dark" />
        <datalist id="presets">{sectionPresets.map((p) => <option key={p} value={p} />)}</datalist>
        <button className="min-h-11 rounded-xl border border-line bg-card px-5 font-semibold">+ הוספת חלק</button>
      </form>
    </CoachShell>
  );
}
