"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { signUpWithInvite } from "./actions";
import { DEMO_EMAIL, DEMO_PASSWORD, DEMO_COOKIE } from "@/lib/demo-constants";
import { GraduationCap, KeyRound, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    // Mode démo : accès de prévisualisation sans Supabase.
    if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
      document.cookie = `${DEMO_COOKIE}=1; path=/; max-age=86400; samesite=lax`;
      router.replace("/dashboard");
      router.refresh();
      return;
    }

    try {
      if (mode === "signin") {
        const supabase = createClient();
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/dashboard");
        router.refresh();
      } else {
        // Inscription : le code d'invitation est vérifié côté serveur.
        const result = await signUpWithInvite(email, password, inviteCode);
        if (result.error) throw new Error(result.error);
        // Session déjà active : direction l'espace perso.
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Une erreur est survenue",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center p-6">
      <div className="rise w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="glass-strong mb-4 flex h-16 w-16 items-center justify-center rounded-[22px]">
            <GraduationCap className="h-8 w-8 text-accent" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">MedCards</h1>
          <p className="mt-2 text-[15px] text-ink-soft">
            Tes cours de médecine, transformés en fiches, flashcards et QCM.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="glass-strong rounded-[28px] p-6">
          <label className="block text-[13px] font-medium text-ink-soft" htmlFor="email">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-black/10 bg-white/70 px-4 py-3 text-[16px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15"
            placeholder="prenom@exemple.fr"
          />

          <label
            className="mt-4 block text-[13px] font-medium text-ink-soft"
            htmlFor="password"
          >
            Mot de passe
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-black/10 bg-white/70 px-4 py-3 text-[16px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15"
            placeholder="6 caractères minimum"
          />

          {mode === "signup" && (
            <div className="rise">
              <label
                className="mt-4 block text-[13px] font-medium text-ink-soft"
                htmlFor="invite-code"
              >
                Code d&apos;invitation
              </label>
              <div className="relative mt-1.5">
                <KeyRound
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft"
                  aria-hidden="true"
                />
                <input
                  id="invite-code"
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="off"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="w-full rounded-2xl border border-black/10 bg-white/70 py-3 pl-11 pr-4 text-[16px] tracking-[0.3em] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15"
                  placeholder="••••"
                />
              </div>
              <p className="mt-1.5 text-[12px] text-ink-soft">
                L&apos;inscription est réservée : demande le code à un membre.
              </p>
            </div>
          )}

          {message && (
            <p
              role={message.kind === "error" ? "alert" : "status"}
              className={`mt-4 rounded-2xl px-4 py-3 text-[14px] ${
                message.kind === "error"
                  ? "bg-red-50 text-red-700"
                  : "bg-green-50 text-green-700"
              }`}
            >
              {message.text}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="pressable mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-[16px] font-semibold text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {mode === "signin" ? "Se connecter" : "Créer mon espace"}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setMessage(null);
            }}
            className="mt-4 w-full text-center text-[14px] font-medium text-accent transition hover:text-accent-deep"
          >
            {mode === "signin"
              ? "Pas de compte ? Créer un compte"
              : "Déjà un compte ? Se connecter"}
          </button>
        </form>
      </div>
    </main>
  );
}
