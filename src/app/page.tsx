import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createWorkspace, signOut } from "./actions";
import { CoachDashboard } from "@/components/CoachDashboard";
import { ClientHome } from "@/components/ClientHome";

export const instant = false; // דף אישי: תמיד דינמי

export default async function Home({ searchParams }: PageProps<"/">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const displayName =
    (user.user_metadata?.full_name as string | undefined) || user.email?.split("@")[0] || "";

  // מאמנת
  const { data: member, error: memberError } = await supabase
    .from("coach_members")
    .select("coach_id, coaches(name)")
    .eq("role", "coach")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!member && !memberError) {
    const { data: claimed } = await supabase.rpc("claim_coach_invite");
    if (typeof claimed === "number" && claimed > 0) redirect("/");
  }

  if (memberError) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="max-w-md rounded-2xl bg-warn-bg p-6 text-warn">
          שגיאה בטעינת הנתונים. <code dir="ltr" className="mt-2 block break-words text-xs">{memberError.message}</code>
        </p>
      </main>
    );
  }

  if (member) {
    const workspace = (member.coaches as unknown as { name: string } | null)?.name ?? "";
    return <CoachDashboard supabase={supabase} workspace={workspace} userName={displayName} />;
  }

  // מתאמן: קישור הכרטיס לפי מייל מאומת
  await supabase.rpc("claim_client_profile");
  const { data: client } = await supabase.from("clients").select("id, full_name").maybeSingle();
  if (client) {
    const { error: homeError } = await searchParams;
    return <ClientHome supabase={supabase} client={client} error={typeof homeError === "string" ? homeError : undefined} />;
  }

  // משתמש חדש בלי סביבה ובלי כרטיס
  const { error, detail } = await searchParams;
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <form action={createWorkspace} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-line bg-card p-8">
        <h1 className="text-2xl font-bold">פתיחת סביבת מאמנת</h1>
        <p className="text-sm text-muted">אין כרטיס מתאמן על המייל הזה. אפשר לפתוח סביבת עבודה חדשה.</p>
        <label className="flex flex-col gap-1.5 text-sm text-muted">
          שם הסביבה
          <input name="name" required defaultValue="CoachOS" className="min-h-12 rounded-xl border border-line px-4 text-base text-ink outline-none focus:border-dark" />
        </label>
        {error && <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn">לא הצלחנו ליצור את הסביבה. נסה שוב.{typeof detail === "string" && <code dir="ltr" className="mt-2 block break-words text-xs">{detail}</code>}</p>}
        <button className="min-h-12 rounded-xl bg-dark font-bold text-white">יצירה</button>
        <button formAction={signOut} className="min-h-11 text-sm font-semibold text-muted">התנתקות</button>
      </form>
    </main>
  );
}
