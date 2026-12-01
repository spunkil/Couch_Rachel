import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";
import { ClientFields } from "@/components/ClientForm";
import { updateClientProfile } from "../../actions";

export const instant = false;

export default async function EditClientPage({ params, searchParams }: PageProps<"/clients/[id]/edit">) {
  const { id } = await params;
  const { error } = await searchParams;
  const { supabase, workspace, userName } = await requireCoach();
  const { data: c } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();

  return (
    <CoachShell workspace={workspace} userName={userName} active="clients">
      <Link href={`/clients/${id}`} className="text-sm text-muted">→ חזרה ל{c.full_name}</Link>
      <h1 className="mt-2 text-2xl font-bold md:text-3xl">עריכת פרופיל</h1>
      <form action={updateClientProfile} className="mt-8 flex max-w-2xl flex-col gap-6">
        <input type="hidden" name="id" value={id} />
        {error && <p role="alert" className="rounded-xl bg-warn-bg p-4 text-warn">{error === "name" ? "צריך להזין שם." : <code dir="ltr">{String(error)}</code>}</p>}
        <ClientFields d={c} withStatus />
        <div className="flex gap-3">
          <button className="min-h-12 rounded-xl bg-dark px-8 font-bold text-white">שמירה</button>
          <Link href={`/clients/${id}`} className="inline-flex min-h-12 items-center px-4 font-semibold text-muted">ביטול</Link>
        </div>
      </form>
    </CoachShell>
  );
}
