import { categories, measureHint, measureLabels, type MeasureType } from "@/lib/exercise-meta";

const input = "min-h-12 w-full rounded-xl border border-line bg-card px-4 text-base text-ink outline-none focus:border-dark";
const label = "flex flex-col gap-1.5 text-sm text-muted";

export type ExerciseDefaults = Partial<{
  name: string; category: string | null; measure_type: string; muscle_groups: string[]; equipment: string[];
  description: string | null; instructions: string | null; cues: string | null;
}>;

export function ExerciseFields({ d = {} }: { d?: ExerciseDefaults }) {
  return (
    <>
      <label className={label}>שם התרגיל *<input name="name" required defaultValue={d.name ?? ""} className={input} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>קטגוריה
          <select name="category" className={input} defaultValue={d.category ?? ""}>
            <option value="">ללא</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            {d.category && !categories.includes(d.category) && <option value={d.category}>{d.category}</option>}
          </select>
        </label>
        <label className={label}>סוג מדידה
          <select name="measure_type" className={input} defaultValue={d.measure_type ?? "strength"}>
            {(Object.keys(measureLabels) as MeasureType[]).map((k) => (
              <option key={k} value={k}>{measureLabels[k]} ({measureHint[k]})</option>
            ))}
          </select>
        </label>
        <label className={label}>קבוצות שרירים (מופרד בפסיקים)<input name="muscle_groups" defaultValue={(d.muscle_groups ?? []).join(", ")} className={input} /></label>
        <label className={label}>ציוד (מופרד בפסיקים)<input name="equipment" defaultValue={(d.equipment ?? []).join(", ")} className={input} /></label>
      </div>
      <label className={label}>תיאור קצר<textarea name="description" rows={2} defaultValue={d.description ?? ""} className={`${input} py-3`} /></label>
      <label className={label}>הוראות ביצוע<textarea name="instructions" rows={3} defaultValue={d.instructions ?? ""} className={`${input} py-3`} /></label>
      <label className={label}>דגשים<textarea name="cues" rows={2} defaultValue={d.cues ?? ""} className={`${input} py-3`} /></label>
    </>
  );
}
