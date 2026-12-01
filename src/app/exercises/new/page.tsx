import Link from "next/link";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { createExercise } from "../actions";
import { ExerciseFields } from "@/components/ExerciseForm";

export const instant = false;


export default async function NewExercisePage({ searchParams }: PageProps<"/exercises/new">) {
  const { workspace, userName } = await requireCoach();
  const { error } = await searchParams;

  return (
    <CoachShell workspace={workspace} userName={userName} active="exercises">
      <Link href="/exercises" className="text-sm text-muted">→ חזרה לבנק</Link>
      <h1 className="mt-2 text-2xl font-bold md:text-3xl">תרגיל חדש</h1>

      <form action={createExercise} className="mt-8 flex max-w-2xl flex-col gap-5">
        {error && (
          <p role="alert" className="rounded-xl bg-warn-bg p-4 text-warn">
            {error === "name" ? "צריך להזין שם." : error === "dup" ? "כבר קיים תרגיל בשם הזה. כדי לשמור על היסטוריה אחת, השתמש בקיים." : <code dir="ltr">{String(error)}</code>}
          </p>
        )}
        <ExerciseFields />
        <div className="flex gap-3">
          <button className="min-h-12 rounded-xl bg-dark px-8 font-bold text-white">שמירה</button>
          <Link href="/exercises" className="inline-flex min-h-12 items-center px-4 font-semibold text-muted">ביטול</Link>
        </div>
      </form>
    </CoachShell>
  );
}
