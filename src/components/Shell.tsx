import Link from "next/link";
import { signOut } from "@/app/actions";

type Item = { key: string; label: string; href: string; icon: React.ReactNode };

const icon = (d: string) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const main: Item[] = [
  { key: "home", label: "בית", href: "/", icon: icon("M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10") },
  { key: "clients", label: "מתאמנים", href: "/clients", icon: icon("M16 20v-1.5a3.5 3.5 0 00-3.5-3.5h-5A3.5 3.5 0 004 18.5V20M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7M20 20v-1.5a3.5 3.5 0 00-2.5-3.3M15.5 4.2a3.5 3.5 0 010 6.6") },
  { key: "workouts", label: "אימונים", href: "/workouts", icon: icon("M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12") },
  { key: "exercises", label: "תרגילים", href: "/exercises", icon: icon("M4 6h16M4 12h16M4 18h10") },
];
const more: Item[] = [
  { key: "settings", label: "הגדרות", href: "/settings", icon: icon("M12 15a3 3 0 100-6 3 3 0 000 6M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z") },
  { key: "me", label: "תצוגת מתאמן (לבדיקה)", href: "/me", icon: icon("M12 12a4 4 0 100-8 4 4 0 000 8M4 21a8 8 0 0116 0") },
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
  const link = (n: Item, extra = "") => (
    <Link
      key={n.key}
      href={n.href}
      aria-current={n.key === active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] ${n.key === active ? "bg-soft font-bold text-dark" : "text-muted hover:bg-bg"} ${extra}`}
    >
      {n.icon}
      {n.label}
    </Link>
  );

  return (
    <div className="flex min-h-screen flex-1 bg-bg">
      {/* מחשב: סרגל צד */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 border-e border-line bg-card p-6 md:flex">
        <span className="self-start rounded-xl bg-dark px-3 py-1.5 text-lg font-extrabold text-soft">coachOS</span>
        <div className="rounded-2xl bg-bg p-3">
          <b className="block text-sm">{userName}</b>
          <span className="text-xs text-muted">{workspace}</span>
        </div>
        <nav aria-label="ניווט ראשי" className="flex flex-col gap-1">
          {[...main, ...more.slice(0, 1)].map((n) => link(n))}
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          {link(more[1])}
          <form action={signOut}><button className="min-h-11 px-4 text-sm font-semibold text-muted">התנתקות</button></form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* נייד: סרגל עליון קומפקטי */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-card/95 px-5 py-3 backdrop-blur md:hidden">
          <span className="rounded-lg bg-dark px-2.5 py-1 text-base font-extrabold text-soft">coachOS</span>
          <span className="text-sm text-muted">{userName}</span>
        </header>

        <main className="mx-auto w-full max-w-5xl min-w-0 flex-1 p-5 pb-28 md:p-10">{children}</main>
      </div>

      {/* נייד: ניווט תחתון */}
      <nav aria-label="ניווט ראשי" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {main.map((n) => (
          <Link key={n.key} href={n.href} aria-current={n.key === active ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${n.key === active ? "text-dark" : "text-muted"}`}>
            <span className={`flex h-8 w-14 items-center justify-center rounded-full ${n.key === active ? "bg-soft" : ""}`}>{n.icon}</span>
            {n.label}
          </Link>
        ))}
        <details className="group relative">
          <summary className={`flex min-h-16 cursor-pointer list-none flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${active === "settings" ? "text-dark" : "text-muted"}`}>
            <span className={`flex h-8 w-14 items-center justify-center rounded-full ${active === "settings" ? "bg-soft" : ""}`}>{icon("M5 12h.01M12 12h.01M19 12h.01")}</span>
            עוד
          </summary>
          <div className="absolute bottom-full end-2 mb-2 flex w-60 flex-col gap-1 rounded-2xl border border-line bg-card p-2 shadow-lg">
            {more.map((n) => link(n))}
            <form action={signOut}><button className="min-h-12 w-full px-4 text-start text-[15px] text-muted">התנתקות</button></form>
          </div>
        </details>
      </nav>
    </div>
  );
}
