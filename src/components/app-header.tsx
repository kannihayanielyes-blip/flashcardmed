"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { DEMO_COOKIE, hasDemoCookieClient } from "@/lib/demo-constants";
import { GraduationCap, LogOut } from "lucide-react";

export function AppHeader({ email }: { email?: string }) {
  const router = useRouter();

  async function signOut() {
    if (hasDemoCookieClient()) {
      document.cookie = `${DEMO_COOKIE}=; path=/; max-age=0`;
      router.replace("/login");
      router.refresh();
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="glass sticky top-3 z-40 mx-3 flex items-center justify-between rounded-full px-4 py-2.5 sm:mx-auto sm:max-w-2xl sm:px-5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent/10">
          <GraduationCap className="h-4.5 w-4.5 text-accent" aria-hidden="true" />
        </div>
        <span className="text-[16px] font-semibold tracking-tight">MedCards</span>
      </div>
      <div className="flex items-center gap-3">
        {email && (
          <span className="hidden max-w-[180px] truncate text-[13px] text-ink-soft sm:block">
            {email}
          </span>
        )}
        <button
          type="button"
          onClick={signOut}
          aria-label="Se déconnecter"
          className="pressable glass-chip flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
