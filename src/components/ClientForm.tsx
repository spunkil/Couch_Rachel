const input = "min-h-12 w-full rounded-xl border border-line bg-card px-4 text-base text-ink outline-none focus:border-dark";
const label = "flex flex-col gap-1.5 text-sm text-muted";

export type ClientDefaults = Partial<{
  full_name: string; phone: string | null; email: string | null; goals: string | null; experience: string | null;
  fitness_level: string | null; weekly_frequency: number | null; training_location: string | null;
  equipment: string[]; limitations: string | null; notes: string | null; weight_tracking_enabled: boolean; status: string;
}>;

export function ClientFields({ d = {}, withStatus = false }: { d?: ClientDefaults; withStatus?: boolean }) {
  return (
    <>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-bold text-ink">פרטים בסיסיים</legend>
        <label className={`${label} sm:col-span-2`}>שם מלא *<input name="full_name" required defaultValue={d.full_name ?? ""} className={input} /></label>
        <label className={label}>טלפון<input name="phone" type="tel" dir="ltr" defaultValue={d.phone ?? ""} className={input} /></label>
        <label className={label}>מייל (לכניסת המתאמן)<input name="email" type="email" dir="ltr" defaultValue={d.email ?? ""} className={input} /></label>
        {withStatus && (
          <label className={label}>סטטוס
            <select name="status" defaultValue={d.status ?? "active"} className={input}>
              <option value="active">פעיל</option>
              <option value="paused">מושהה</option>
              <option value="archived">בארכיון</option>
            </select>
          </label>
        )}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 font-bold text-ink">פרופיל מקצועי</legend>
        <label className={`${label} sm:col-span-2`}>מטרות<textarea name="goals" rows={2} defaultValue={d.goals ?? ""} className={`${input} py-3`} /></label>
        <label className={label}>ניסיון<input name="experience" defaultValue={d.experience ?? ""} className={input} /></label>
        <label className={label}>רמת כושר<input name="fitness_level" defaultValue={d.fitness_level ?? ""} className={input} /></label>
        <label className={label}>אימונים בשבוע<input name="weekly_frequency" type="number" min={1} max={14} defaultValue={d.weekly_frequency ?? ""} className={input} /></label>
        <label className={label}>מקום אימון<input name="training_location" defaultValue={d.training_location ?? ""} className={input} /></label>
        <label className={`${label} sm:col-span-2`}>ציוד זמין (מופרד בפסיקים)<input name="equipment" defaultValue={(d.equipment ?? []).join(", ")} className={input} /></label>
        <label className={`${label} sm:col-span-2`}>מגבלות ופציעות<textarea name="limitations" rows={2} defaultValue={d.limitations ?? ""} className={`${input} py-3`} /></label>
        <label className={`${label} sm:col-span-2`}>הערות<textarea name="notes" rows={2} defaultValue={d.notes ?? ""} className={`${input} py-3`} /></label>
      </fieldset>

      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" name="weight_tracking_enabled" defaultChecked={d.weight_tracking_enabled} className="size-5" />
        לאפשר למתאמן להזין משקל גוף
      </label>
    </>
  );
}
