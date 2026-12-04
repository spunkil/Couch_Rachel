import { createClient } from "@supabase/supabase-js";

// שרת בלבד. המפתח הזה עוקף את כללי ההרשאות, לכן לעולם לא מייבאים אותו מקוד לקוח.
export function adminEnabled() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
