import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ClientHome } from "@/components/ClientHome";

export const instant = false;

// תצוגת מתאמן. גם מאמנת שמקושרת לכרטיס מתאמן (בדיקות) יכולה להיכנס לכאן.
export default async function MePage({ searchParams }: PageProps<"/me">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.rpc("claim_client_profile");
  const { data: client } = await supabase
    .from("clients")
    .select("id, full_name")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  const { error } = await searchParams;

  if (!client) {
    return (
      <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
        <p className="text-muted">אין כרטיס מתאמן שמקושר למייל שלך. הוסף את המייל שלך בכרטיס מתאמן ונסה שוב.</p>
        <Link href="/" className="min-h-11 font-semibold text-dark">חזרה</Link>
      </main>
    );
  }
  return (
    <>
      <div className="bg-soft p-2 text-center text-sm text-dark">
        תצוגת מתאמן · <Link href="/" className="font-bold underline">חזרה למצב מאמנת</Link>
      </div>
      <ClientHome supabase={supabase} client={client} error={typeof error === "string" ? error : undefined} />
    </>
  );
}
