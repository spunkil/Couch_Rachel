import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// מחזיר הקשר מאמנת מחוברת, או מפנה לדף הבית (שמטפל בכניסה/פתיחת סביבה)
export const requireCoach = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: member } = await supabase
    .from("coach_members")
    .select("coach_id, coaches(name)")
    .eq("role", "coach")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (!member) redirect("/");

  return {
    supabase,
    coachId: member.coach_id as string,
    workspace: (member.coaches as unknown as { name: string } | null)?.name ?? "",
    userName: (user.user_metadata?.full_name as string | undefined) || user.email?.split("@")[0] || "",
  };
});
