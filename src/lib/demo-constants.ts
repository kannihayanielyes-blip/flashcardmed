// Constantes du mode démo — importables côté client ET serveur.
export const DEMO_COOKIE = "medcards-demo";
export const DEMO_EMAIL = "test@gmail.com";
export const DEMO_PASSWORD = "0203";

export function hasDemoCookieClient(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split("; ").some((c) => c === `${DEMO_COOKIE}=1`);
}
