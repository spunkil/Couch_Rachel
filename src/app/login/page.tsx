"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const supabase = createClient();

    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage({ text: "המייל או הסיסמה שגויים, או שהמייל עדיין לא אומת.", error: true });
      } else {
        router.push("/");
        router.refresh();
        return;
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        const notInvited = /database error|not_invited/i.test(error.message);
        setMessage({
          text: notInvited
            ? "המייל הזה לא רשום במערכת. בקש מהמאמנת להוסיף אותו, ואז נסה שוב."
            : "ההרשמה נכשלה. בדוק את המייל ושהסיסמה באורך 6 תווים לפחות.",
          error: true,
        });
      } else if (data.session) {
        router.push("/");
        router.refresh();
        return;
      } else {
        setMessage({ text: "שלחנו קישור אימות למייל. לחץ עליו ואז התחבר.", error: false });
      }
    }
    setBusy(false);
  }

  const field =
    "min-h-12 w-full rounded-xl border border-line bg-card px-4 text-base outline-none focus:border-dark";

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-line bg-card p-8">
        <span className="self-start rounded-xl bg-dark px-3 py-1.5 text-lg font-extrabold text-soft">coachOS</span>
        <h1 className="text-2xl font-bold">{mode === "signin" ? "כניסה" : "הרשמה"}</h1>

        {mode === "signup" && (
          <label className="flex flex-col gap-1.5 text-sm text-muted">
            שם מלא
            <input className={field} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm text-muted">
          מייל
          <input className={field} type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="flex flex-col gap-1.5 text-sm text-muted">
          סיסמה
          <input className={field} type="password" dir="ltr" minLength={6} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>

        {message && (
          <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.error ? "bg-warn-bg text-warn" : "bg-soft text-dark"}`}>
            {message.text}
          </p>
        )}

        <button disabled={busy} className="min-h-12 rounded-xl bg-dark font-bold text-white disabled:opacity-60">
          {busy ? "רגע…" : mode === "signin" ? "כניסה" : "יצירת חשבון"}
        </button>
        <button
          type="button"
          onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(null); }}
          className="min-h-11 text-sm font-semibold text-dark"
        >
          {mode === "signin" ? "אין לי חשבון, הרשמה" : "יש לי חשבון, כניסה"}
        </button>
      </form>
    </main>
  );
}
