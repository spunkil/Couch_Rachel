"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCoach } from "@/lib/coach";
import { sendInviteEmail } from "@/lib/invite";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (cid: string) => revalidatePath(`/clients/${cid}`);

export async function createProgram(formData: FormData) {
  const { supabase, coachId } = await requireCoach();
  const cid = str(formData, "cid");
  const name = str(formData, "name");
  if (!name) redirect(`/clients/${cid}?error=program`);
  const weeks = Number(str(formData, "weeks"));
  const { error } = await supabase.from("programs").insert({
    coach_id: coachId,
    client_id: cid,
    name,
    weeks: Number.isFinite(weeks) && weeks > 0 ? weeks : null,
    start_date: str(formData, "start_date") || null,
    status: "active",
  });
  if (error) redirect(`/clients/${cid}?error=${encodeURIComponent(error.message)}`);
  back(cid);
}

export async function scheduleWorkout(formData: FormData) {
  const { supabase, coachId } = await requireCoach();
  const cid = str(formData, "cid");
  const templateId = str(formData, "template_id");
  if (!templateId) redirect(`/clients/${cid}?error=template`);

  const { data: tpl } = await supabase.from("workout_templates").select("name").eq("id", templateId).single();
  const { data: prog } = await supabase
    .from("programs").select("id").eq("client_id", cid).eq("status", "active").order("created_at", { ascending: false }).limit(1);

  const date = str(formData, "planned_date");
  const flexible = formData.get("is_flexible") === "on" || !date;
  const { error } = await supabase.from("scheduled_workouts").insert({
    coach_id: coachId,
    client_id: cid,
    program_id: prog?.[0]?.id ?? null,
    template_id: templateId,
    name: tpl?.name ?? "אימון",
    planned_date: date || null,
    is_flexible: flexible,
  });
  if (error) redirect(`/clients/${cid}?error=${encodeURIComponent(error.message)}`);
  back(cid);
}

export async function updateScheduled(formData: FormData) {
  const { supabase } = await requireCoach();
  const date = str(formData, "planned_date");
  await supabase
    .from("scheduled_workouts")
    .update({ planned_date: date || null, is_flexible: formData.get("is_flexible") === "on" || !date })
    .eq("id", str(formData, "id"))
    .eq("status", "planned");
  back(str(formData, "cid"));
}

// ביטול ולא מחיקה: נשמר ברשומה
export async function cancelScheduled(formData: FormData) {
  const { supabase } = await requireCoach();
  await supabase
    .from("scheduled_workouts")
    .update({ status: "cancelled" })
    .eq("id", str(formData, "id"))
    .eq("status", "planned");
  back(str(formData, "cid"));
}

export async function updateContact(formData: FormData) {
  const { supabase } = await requireCoach();
  const cid = str(formData, "cid");
  await supabase
    .from("clients")
    .update({ email: str(formData, "email").toLowerCase() || null, phone: str(formData, "phone") || null })
    .eq("id", cid);
  back(cid);
}

export async function emailClientInvite(formData: FormData) {
  const { supabase } = await requireCoach();
  const cid = str(formData, "cid");
  const { data: c } = await supabase.from("clients").select("email").eq("id", cid).maybeSingle();
  if (!c?.email) redirect(`/clients/${cid}?error=noemail`);
  const res = await sendInviteEmail(c.email);
  if (res.ok) redirect(`/clients/${cid}?sent=1`);
  redirect(`/clients/${cid}?error=${res.reason === "exists" ? "registered" : res.reason === "disabled" ? "disabled" : encodeURIComponent(res.message ?? "send")}`);
}
