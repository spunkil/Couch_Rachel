import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// מחזיר הקשר מאמנת מחוברת, או מפנה לדף הבית (שמטפל בכניסה/פתיחת סביבה)
export async function requireCoach() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: member } = await supabase
    .from("coach_members")
    .select("coach_id, coaches(name)")
    .eq("role", "coach")
    .maybeSingle();
  if (!member) redirect("/");

  return {
    supabase,
    coachId: member.coach_id as string,
    workspace: (member.coaches as unknown as { name: string } | null)?.name ?? "",
    userName: (user.user_metadata?.full_name as string | undefined) || user.email?.split("@")[0] || "",
  };
}
