"use server";

import { createClient } from "@/lib/supabase/server";

/**
 * Inscription protégée par un code d'invitation.
 * Le code est vérifié côté serveur (surchargeable via la variable SIGNUP_CODE).
 */
export async function signUpWithInvite(
  email: string,
  password: string,
  inviteCode: string
): Promise<{ error?: string }> {
  const expected = process.env.SIGNUP_CODE ?? "0203";

  if (inviteCode.trim() !== expected) {
    return { error: "Code d'invitation incorrect." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return { error: error.message };
  }

  if (!data.session) {
    // Pas de session immédiate = la confirmation par e-mail est encore activée.
    return {
      error:
        "Compte créé, mais Supabase demande une confirmation par e-mail. Désactive « Confirm email » dans Authentication → Providers → Email pour une connexion directe.",
    };
  }

  // Session créée et cookies posés : l'utilisateur arrive directement sur son espace.
  return {};
}
