import Link from "next/link";
import { requireCoach } from "@/lib/coach";
import { CoachShell } from "@/components/Shell";

export const instant = false;

const statusLabel = { active: "פעיל", paused: "מושהה", archived: "בארכיון" } as const;

export default async function ClientsPage({ searchParams }: PageProps<"/clients">) {
  const sp = await searchParams;
  const showArchived = sp.arch === "1";
  const { supabase, workspace, userName } = await requireCoach();
  const base = supabase.from("clients").select("id, full_name, goals, status, phone, email, user_id, joined_at");
  const { data: clients, error } = await (showArchived ? base.eq("status", "archived") : base.neq("status", "archived")).order("full_name");

  return (
    <CoachShell workspace={workspace} userName={userName} active="clients">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">המתאמנים שלי</h1>
          <p className="mt-1 text-sm text-muted">{clients?.length ?? 0} מתאמנים{showArchived ? " בארכיון" : ""}</p>
        </div>
        <Link href={showArchived ? "/clients" : "/clients?arch=1"} className="inline-flex min-h-11 items-center px-2 text-sm text-muted">{showArchived ? "חזרה לפעילים" : "הצגת ארכיון"}</Link>
        <Link href="/clients/new" className="inline-flex min-h-11 items-center rounded-xl bg-dark px-5 font-semibold text-white">
          + הוספת מתאמן
        </Link>
      </header>

      {error && <p role="alert" className="mt-6 rounded-xl bg-warn-bg p-4 text-warn" dir="ltr">{error.message}</p>}

      {clients && clients.length === 0 && (
        <p className="mt-8 rounded-2xl border border-dashed border-muted p-8 text-center text-muted">
          עוד אין מתאמנים. לחץ על &quot;הוספת מתאמן&quot; כדי להתחיל.
        </p>
      )}

      {clients && clients.length > 0 && (
        <ul className="mt-8 flex flex-col overflow-hidden rounded-2xl border border-line bg-card">
          {clients.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-4 border-b border-line p-4 last:border-b-0">
              <span className="flex size-10 items-center justify-center rounded-full bg-soft font-bold text-dark">
                {c.full_name.trim().slice(0, 1)}
              </span>
              <Link href={`/clients/${c.id}`} className="min-w-40 flex-1">
                <b>{c.full_name}</b>
                <div className="text-sm text-muted">{c.goals ?? "ללא מטרה מוגדרת"}</div>
              </Link>
              <span className="text-sm text-muted" dir="ltr">{c.phone ?? c.email ?? ""}</span>
              <span className="rounded-full bg-soft px-3 py-0.5 text-xs font-semibold text-dark">
                {statusLabel[c.status as keyof typeof statusLabel]}
              </span>
              {!c.user_id && c.email && <span className="text-xs text-muted">טרם התחבר</span>}
            </li>
          ))}
        </ul>
      )}
    </CoachShell>
  );
}
