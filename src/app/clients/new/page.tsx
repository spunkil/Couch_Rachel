import Link from "next/link";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { createClientProfile } from "../actions";
import { ClientFields } from "@/components/ClientForm";

export const instant = false;


export default async function NewClientPage({ searchParams }: PageProps<"/clients/new">) {
  const { workspace, userName } = await requireCoach();
  const { error } = await searchParams;

  return (
    <CoachShell workspace={workspace} userName={userName} active="clients">
      <Link href="/clients" className="text-sm text-muted">→ חזרה לרשימה</Link>
      <h1 className="mt-2 text-2xl font-bold md:text-3xl">מתאמן חדש</h1>

      <form action={createClientProfile} className="mt-8 flex max-w-2xl flex-col gap-6">
        {error && (
          <p role="alert" className="rounded-xl bg-warn-bg p-4 text-warn">
            {error === "name" ? "צריך להזין שם." : <code dir="ltr">{String(error)}</code>}
          </p>
        )}

        <ClientFields />

        <div className="flex gap-3">
          <button className="min-h-12 rounded-xl bg-dark px-8 font-bold text-white">שמירה</button>
          <Link href="/clients" className="inline-flex min-h-12 items-center px-4 font-semibold text-muted">ביטול</Link>
        </div>
      </form>
    </CoachShell>
  );
}
