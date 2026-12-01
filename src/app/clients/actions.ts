"use server";

import { redirect } from "next/navigation";
import { requireCoach } from "@/lib/coach";

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

export async function createClientProfile(formData: FormData) {
  const { supabase, coachId } = await requireCoach();
  const fullName = text(formData, "full_name");
  if (!fullName) redirect("/clients/new?error=name");

  const freq = Number(text(formData, "weekly_frequency"));
  const equipment = (text(formData, "equipment") ?? "")
    .split(/[,،\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const { error } = await supabase.from("clients").insert({
    coach_id: coachId,
    full_name: fullName,
    phone: text(formData, "phone"),
    email: text(formData, "email")?.toLowerCase() ?? null,
    goals: text(formData, "goals"),
    experience: text(formData, "experience"),
    fitness_level: text(formData, "fitness_level"),
    weekly_frequency: Number.isFinite(freq) && freq > 0 ? freq : null,
    training_location: text(formData, "training_location"),
    equipment,
    limitations: text(formData, "limitations"),
    notes: text(formData, "notes"),
    weight_tracking_enabled: formData.get("weight_tracking_enabled") === "on",
  });
  if (error) redirect(`/clients/new?error=${encodeURIComponent(error.message)}`);
  redirect("/clients");
}

export async function updateClientProfile(formData: FormData) {
  const { supabase } = await requireCoach();
  const id = String(formData.get("id"));
  const fullName = text(formData, "full_name");
  if (!fullName) redirect(`/clients/${id}/edit?error=name`);

  const freq = Number(text(formData, "weekly_frequency"));
  const equipment = (text(formData, "equipment") ?? "").split(/[,،\n]/).map((s) => s.trim()).filter(Boolean);
  const status = String(formData.get("status"));

  const { error } = await supabase.from("clients").update({
    full_name: fullName,
    phone: text(formData, "phone"),
    email: text(formData, "email")?.toLowerCase() ?? null,
    goals: text(formData, "goals"),
    experience: text(formData, "experience"),
    fitness_level: text(formData, "fitness_level"),
    weekly_frequency: Number.isFinite(freq) && freq > 0 ? freq : null,
    training_location: text(formData, "training_location"),
    equipment,
    limitations: text(formData, "limitations"),
    notes: text(formData, "notes"),
    weight_tracking_enabled: formData.get("weight_tracking_enabled") === "on",
    ...(["active", "paused", "archived"].includes(status) ? { status } : {}),
  }).eq("id", id);
  if (error) redirect(`/clients/${id}/edit?error=${encodeURIComponent(error.message)}`);
  redirect(`/clients/${id}`);
}
