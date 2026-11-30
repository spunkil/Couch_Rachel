import { signOut } from "@/app/actions";

const nav = [
  { label: "סקירה כללית", active: true },
  { label: "המתאמנים שלי" },
  { label: "אימונים ותוכניות" },
  { label: "בנק תרגילים" },
];

export function CoachShell({ workspace, userName, children }: { workspace: string; userName: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-wrap bg-bg">
      <aside className="flex min-w-56 flex-1 basis-60 flex-col gap-6 border-e border-line bg-card p-6 md:max-w-64">
        <span className="self-start rounded-xl bg-dark px-3 py-1.5 text-lg font-extrabold text-soft">coachOS</span>
        <div className="rounded-2xl bg-bg p-3">
          <b className="block text-sm">{userName}</b>
          <span className="text-xs text-muted">{workspace}</span>
        </div>
        <nav aria-label="ניווט ראשי" className="flex flex-col gap-1">
          {nav.map((n) => (
            <span
              key={n.label}
              aria-current={n.active ? "page" : undefined}
              className={`rounded-xl px-4 py-3 text-[15px] ${n.active ? "bg-soft font-bold text-dark" : "text-muted"}`}
            >
              {n.label}
            </span>
          ))}
        </nav>
        <form action={signOut} className="mt-auto">
          <button className="min-h-11 text-sm font-semibold text-muted">התנתקות</button>
        </form>
      </aside>
      <main className="min-w-0 flex-[999_1_560px] p-6 md:p-10">{children}</main>
    </div>
  );
}
