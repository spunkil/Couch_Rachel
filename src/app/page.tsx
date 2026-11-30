import { Suspense } from "react";

async function ConnectionStatus() {
  let ok = false;
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
      cache: "no-store",
    });
    ok = res.ok;
  } catch {
    ok = false;
  }
  return (
    <p className="rounded-full bg-soft px-4 py-1 text-sm font-semibold text-dark">
      {ok ? "מחובר ל-Supabase" : "אין חיבור ל-Supabase"}
    </p>
  );
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <span className="rounded-xl bg-dark px-4 py-2 text-xl font-extrabold text-soft">coachOS</span>
      <h1 className="text-3xl font-bold">תוכניות טובות. התקדמות אמיתית.</h1>
      <Suspense fallback={<p className="text-sm text-muted">בודק חיבור…</p>}>
        <ConnectionStatus />
      </Suspense>
    </main>
  );
}
