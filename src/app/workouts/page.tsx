import Link from "next/link";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { archiveTemplate, createTemplate, duplicateTemplate } from "./actions";

export const instant = false;

export default async function WorkoutsPage({ searchParams }: PageProps<"/workouts">) {
  const { supabase, workspace, userName } = await requireCoach();
  const { error } = await searchParams;
  const { data: templates, error: loadError } = await supabase
    .from("workout_templates")
    .select("id, name, updated_at, workout_sections(id, workout_items(id))")
    .is("archived_at", null)
    .order("updated_at", { ascending: false });

  return (
    <CoachShell workspace={workspace} userName={userName} active="workouts">
      <h1 className="text-2xl font-bold md:text-3xl">תבניות אימון</h1>
      <p className="mt-1 text-sm text-muted">אימון הוא מבנה לשימוש חוזר. אחר כך משבצים אותו למתאמן.</p>

      <form action={createTemplate} className="mt-6 flex flex-wrap gap-3">
        <label className="sr-only" htmlFor="name">שם האימון</label>
        <input id="name" name="name" required placeholder="שם אימון חדש, למשל: כוח עליון א׳" className="min-h-12 min-w-64 flex-1 rounded-xl border border-line bg-card px-4 outline-none focus:border-dark" />
        <button className="min-h-12 rounded-xl bg-dark px-6 font-bold text-white">+ יצירת אימון</button>
      </form>
      {error && <p role="alert" className="mt-4 rounded-xl bg-warn-bg p-4 text-warn">{error === "name" ? "צריך להזין שם." : <code dir="ltr">{String(error)}</code>}</p>}
      {loadError && <p role="alert" className="mt-4 rounded-xl bg-warn-bg p-4 text-warn" dir="ltr">{loadError.message}</p>}

      {templates && templates.length === 0 && (
        <p className="mt-8 rounded-2xl border border-dashed border-muted p-8 text-center text-muted">עוד אין אימונים. צור את הראשון.</p>
      )}
      {templates && templates.length > 0 && (
        <ul className="mt-8 flex flex-col overflow-hidden rounded-2xl border border-line bg-card">
          {templates.map((t) => {
            const items = t.workout_sections.reduce((n, s) => n + s.workout_items.length, 0);
            return (
              <li key={t.id} className="flex flex-wrap items-center gap-3 border-b border-line p-4 last:border-b-0">
                <Link href={`/workouts/${t.id}`} className="min-w-48 flex-1">
                  <b>{t.name}</b>
                  <div className="text-sm text-muted">{t.workout_sections.length} חלקים · {items} תרגילים</div>
                </Link>
                <form action={duplicateTemplate}><input type="hidden" name="tid" value={t.id} /><button className="min-h-11 px-2 text-sm text-muted">שכפול</button></form>
                <form action={archiveTemplate}><input type="hidden" name="tid" value={t.id} /><button className="min-h-11 px-2 text-sm text-muted">ארכוב</button></form>
              </li>
            );
          })}
        </ul>
      )}
    </CoachShell>
  );
}
