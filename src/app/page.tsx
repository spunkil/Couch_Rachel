import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createWorkspace, signOut } from "./actions";
import { CoachShell } from "@/components/Shell";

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
    .maybeSingle();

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
    const { count } = await supabase
      .from("clients")
      .select("id", { count: "exact", head: true })
      .eq("status", "active");
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "בוקר טוב" : hour < 18 ? "צהריים טובים" : "ערב טוב";

    return (
      <CoachShell workspace={workspace} userName={displayName}>
        <h1 className="text-3xl font-bold">{greeting}, {displayName}.</h1>
        <p className="mt-1 text-sm text-muted">הנה מה שקורה אצל המתאמנים שלך.</p>
        <section className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <div className="rounded-2xl border border-line bg-card p-5">
            <span className="text-sm text-muted">מתאמנים פעילים</span>
            <div className="mt-1 text-4xl font-bold">{count ?? 0}</div>
          </div>
        </section>
        {(count ?? 0) === 0 && (
          <p className="mt-6 rounded-2xl border border-dashed border-muted p-6 text-muted">
            עוד אין מתאמנים. עבור ל"המתאמנים שלי" כדי להוסיף את הראשון.
          </p>
        )}
      </CoachShell>
    );
  }

  // מתאמן: קישור הכרטיס לפי מייל מאומת
  await supabase.rpc("claim_client_profile");
  const { data: client } = await supabase.from("clients").select("id, full_name").maybeSingle();
  if (client) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
        <h1 className="text-2xl font-bold">שלום, {client.full_name}</h1>
        <p className="text-muted">מסך המתאמן ייבנה בשלב הבא.</p>
        <form action={signOut}><button className="min-h-11 font-semibold text-dark">התנתקות</button></form>
      </main>
    );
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
