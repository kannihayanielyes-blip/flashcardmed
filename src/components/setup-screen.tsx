import { TriangleAlert } from "lucide-react";

// Affiché tant que les variables Supabase ne sont pas renseignées.
export function SetupScreen() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="glass-strong rise w-full max-w-lg rounded-[28px] p-8">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100">
          <TriangleAlert className="h-6 w-6 text-amber-600" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Configuration requise
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
          MedCards a besoin de Supabase et d&apos;une clé OpenRouter pour
          fonctionner. Renseigne les variables suivantes dans ton fichier{" "}
          <code className="rounded bg-black/5 px-1.5 py-0.5 text-[13px]">
            .env.local
          </code>{" "}
          (et dans Vercel pour la production) :
        </p>
        <ul className="mt-4 space-y-2 text-[14px]">
          <li>
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-[13px]">
              NEXT_PUBLIC_SUPABASE_URL
            </code>
          </li>
          <li>
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-[13px]">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>
          </li>
          <li>
            <code className="rounded bg-black/5 px-1.5 py-0.5 text-[13px]">
              OPENROUTER_API_KEY
            </code>
          </li>
        </ul>
        <p className="mt-4 text-[13px] text-ink-soft">
          Toutes les étapes sont détaillées dans le README du projet.
        </p>
      </div>
    </main>
  );
}
