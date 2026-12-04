"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/Logo";

export default function SetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setError("לא הצלחנו לשמור את הסיסמה. הקישור אולי פג תוקף, בקש הזמנה חדשה.");
      setBusy(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-line bg-card p-8">
        <Logo />
        <h1 className="text-2xl font-bold">ברוכה הבאה, קובעים סיסמה</h1>
        <p className="text-sm text-muted">הסיסמה תשמש אותך לכניסה בפעם הבאה.</p>
        <label className="flex flex-col gap-1.5 text-sm text-muted">
          סיסמה חדשה (לפחות 6 תווים)
          <input type="password" dir="ltr" minLength={6} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-12 w-full rounded-xl border border-line bg-card px-4 text-base text-ink outline-none focus:border-dark" />
        </label>
        {error && <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn">{error}</p>}
        <button disabled={busy} className="min-h-12 rounded-xl bg-dark font-bold text-white disabled:opacity-60">{busy ? "רגע…" : "שמירה וכניסה"}</button>
      </form>
    </main>
  );
}
