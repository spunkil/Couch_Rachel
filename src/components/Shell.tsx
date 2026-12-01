import Link from "next/link";
import { signOut } from "@/app/actions";

const nav = [
  { key: "home", label: "סקירה כללית", href: "/" },
  { key: "clients", label: "המתאמנים שלי", href: "/clients" },
  { key: "workouts", label: "אימונים ותוכניות", href: "/workouts" },
  { key: "exercises", label: "בנק תרגילים", href: "/exercises" },
  { key: "settings", label: "הגדרות", href: "/settings" },
];

export function CoachShell({
  workspace,
  userName,
  active = "home",
  children,
}: {
  workspace: string;
  userName: string;
  active?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-1 flex-wrap bg-bg">
      <aside className="flex min-w-56 flex-1 basis-60 flex-col gap-6 border-e border-line bg-card p-6 md:max-w-64">
        <span className="self-start rounded-xl bg-dark px-3 py-1.5 text-lg font-extrabold text-soft">coachOS</span>
        <div className="rounded-2xl bg-bg p-3">
          <b className="block text-sm">{userName}</b>
          <span className="text-xs text-muted">{workspace}</span>
        </div>
        <nav aria-label="ניווט ראשי" className="flex flex-col gap-1">
          {nav.map((n) => {
            const cls = `block rounded-xl px-4 py-3 text-[15px] ${n.key === active ? "bg-soft font-bold text-dark" : "text-muted"}`;
            return n.href ? (
              <Link key={n.key} href={n.href} aria-current={n.key === active ? "page" : undefined} className={cls}>
                {n.label}
              </Link>
            ) : (
              <span key={n.key} className={`${cls} opacity-60`} title="בקרוב">
                {n.label}
              </span>
            );
          })}
        </nav>
        <Link href="/me" className="mt-auto block rounded-xl px-4 py-3 text-sm text-muted">תצוגת מתאמן (לבדיקה)</Link>
        <form action={signOut}>
          <button className="min-h-11 text-sm font-semibold text-muted">התנתקות</button>
        </form>
      </aside>
      <main className="min-w-0 flex-[999_1_560px] p-6 md:p-10">{children}</main>
    </div>
  );
}
