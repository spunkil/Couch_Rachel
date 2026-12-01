"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function createWorkspace(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) redirect("/?error=name");
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_coach_workspace", { p_name: name });
  if (error) redirect(`/?error=create&detail=${encodeURIComponent(error.message)}`);
  redirect("/");
}
