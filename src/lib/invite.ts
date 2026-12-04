import { headers } from "next/headers";
import { adminEnabled, createAdminClient } from "@/lib/supabase/admin";

// שולח מייל הזמנה דרך Supabase. המוזמן/ת לוחץ על הקישור, קובע סיסמה ונכנס/ת.
export async function sendInviteEmail(email: string): Promise<{ ok: true } | { ok: false; reason: "disabled" | "exists" | "failed"; message?: string }> {
  if (!adminEnabled()) return { ok: false, reason: "disabled" };
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const { error } = await createAdminClient().auth.admin.inviteUserByEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/set-password`,
  });
  if (!error) return { ok: true };
  if (/already|registered|exists/i.test(error.message)) return { ok: false, reason: "exists", message: error.message };
  return { ok: false, reason: "failed", message: error.message };
}
