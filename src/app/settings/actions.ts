"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/coach";
import { sendInviteEmail } from "@/lib/invite";

export async function inviteCoach(formData: FormData) {
  const { supabase, coachId } = await requireCoach();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !email.includes("@")) redirect("/settings?error=email");
  const { error } = await supabase.from("coach_invites").insert({ coach_id: coachId, email });
  if (error) redirect(`/settings?error=${error.code === "23505" ? "dup" : encodeURIComponent(error.message)}`);
  const res = await sendInviteEmail(email);
  if (res.ok) redirect(`/settings?sent=${encodeURIComponent(email)}`);
  if (res.reason === "exists") redirect("/settings?error=registered");
  revalidatePath("/settings");
}

export async function resendInvite(formData: FormData) {
  await requireCoach();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const res = await sendInviteEmail(email);
  if (res.ok) redirect(`/settings?sent=${encodeURIComponent(email)}`);
  redirect(`/settings?error=${res.reason === "exists" ? "registered" : res.reason === "disabled" ? "disabled" : encodeURIComponent(res.message ?? "send")}`);
}

export async function cancelInvite(formData: FormData) {
  const { supabase } = await requireCoach();
  await supabase.from("coach_invites").delete().eq("id", String(formData.get("id")));
  revalidatePath("/settings");
}
