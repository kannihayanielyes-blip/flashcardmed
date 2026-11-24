import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/demo";
import { SetupScreen } from "@/components/setup-screen";

export default async function Home() {
  if (await isDemoMode()) {
    redirect("/dashboard");
  }

  if (!isSupabaseConfigured()) {
    return <SetupScreen />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  redirect(user ? "/dashboard" : "/login");
}
