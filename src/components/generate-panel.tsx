"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpenCheck, Layers, ListChecks, Loader2, Sparkles } from "lucide-react";
import { hasDemoCookieClient } from "@/lib/demo-constants";
import type { Chapter } from "@/lib/types";

type Action = "flashcards" | "qcm" | "summary";

// "nvidia/nemotron-3-ultra-550b-a55b:free" → "nemotron-3-ultra-550b-a55b"
function shortModel(id: string | undefined): string {
  if (!id) return "?";
  const bare = id.replace(/:free$/, "");
  const slash = bare.indexOf("/");
  return slash >= 0 ? bare.slice(slash + 1) : bare;
}

// Vercel renvoie une page HTML (pas du JSON) quand une fonction crashe ou
// dépasse la limite de temps — on transforme ça en message compréhensible.
async function parseApiResponse(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `Le serveur n'a pas répondu correctement (${res.status}). Réessaie dans une minute — les modèles gratuits ont parfois des pics de saturation.`
    );
  }
}

export function GeneratePanel({
  courseId,
  hasContent,
  hasSummary,
  chapters = [],
}: {
  courseId: string;
  hasContent: boolean;
  hasSummary: boolean;
  chapters?: Chapter[];
}) {
  const router = useRouter();
  const [running, setRunning] = useState<Action | null>(null);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [scope, setScope] = useState<string>(""); // "" = tout le cours, sinon chapter id

  async function run(action: Action) {
    if (hasDemoCookieClient()) {
      setMessage({
        kind: "info",
        text: "Mode démo : la génération IA est désactivée. Configure Supabase et OpenRouter (voir README) pour l'activer.",
      });
      return;
    }
    setRunning(action);
    setMessage(null);
    try {
      // Étape 1 : génération (appel séparé pour rester sous la limite de 60 s)
      const res1 = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          type: action,
          count: action === "qcm" ? 8 : 12,
          step: "generate",
          ...(scope ? { chapterId: scope } : {}),
        }),
      });
      const gen = await parseApiResponse(res1);
      if (!res1.ok) throw new Error(gen.error ?? "La génération a échoué");

      setMessage({
        kind: "info",
        text: `Contenu généré par ${shortModel(gen.generator)} — vérification par une seconde IA…`,
      });

      // Étape 2 : validation croisée + enregistrement
      const res2 = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          type: action,
          step: "validate",
          items: gen.items,
          generator: gen.generator,
          ...(scope ? { chapterId: scope } : {}),
        }),
      });
      const done = await parseApiResponse(res2);
      if (!res2.ok) throw new Error(done.error ?? "La validation a échoué");

      if (action === "summary") {
        setMessage({
          kind: "info",
          text: `Fiche de synthèse enregistrée (${done.count} sections), générée par ${shortModel(gen.generator)}, vérifiée par ${shortModel(done.validator)}.`,
        });
      } else {
        setMessage({
          kind: "info",
          text: `${done.count} ${action === "qcm" ? "QCM" : "flashcards"} généré${done.count > 1 ? "s" : ""} par ${shortModel(gen.generator)}, vérifié${done.count > 1 ? "s" : ""} par ${shortModel(done.validator)}.`,
        });
      }
      router.refresh();
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Une erreur est survenue",
      });
    } finally {
      setRunning(null);
    }
  }

  if (!hasContent) {
    return (
      <section className="glass rise rounded-[24px] p-5">
        <p className="text-[14px] text-ink-soft">
          Ce cours ne contient pas assez de texte exploitable pour générer du
          contenu (PDF scanné ?).
        </p>
      </section>
    );
  }

  const buttons: { action: Action; label: string; sub: string; icon: React.ReactNode }[] = [
    {
      action: "summary",
      label: hasSummary ? "Régénérer la fiche" : "Générer la fiche de synthèse",
      sub: "Les 20 % du cours qui couvrent 80 % de l'essentiel",
      icon: <BookOpenCheck className="h-5 w-5 text-accent" aria-hidden="true" />,
    },
    {
      action: "flashcards",
      label: "Générer des flashcards",
      sub: "12 cartes, vérifiées par 2 IA",
      icon: <Layers className="h-5 w-5 text-accent" aria-hidden="true" />,
    },
    {
      action: "qcm",
      label: "Générer des QCM",
      sub: "8 questions type concours",
      icon: <ListChecks className="h-5 w-5 text-accent" aria-hidden="true" />,
    },
  ];

  return (
    <section className="glass-strong rise rounded-[24px] p-5">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-accent" aria-hidden="true" />
        <h2 className="text-[17px] font-semibold tracking-tight">
          Génération IA
        </h2>
      </div>
      <p className="mt-1 text-[13px] text-ink-soft">
        Un premier modèle génère, un second vérifie chaque élément contre le cours.
      </p>

      {chapters.length > 0 && (
        <label className="mt-3 block">
          <span className="sr-only">Portée de la génération</span>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            disabled={running !== null}
            className="glass w-full rounded-2xl px-4 py-2.5 text-[14px] font-medium text-ink outline-none focus:ring-2 focus:ring-accent/40"
          >
            <option value="">Tout le cours</option>
            {chapters.map((ch, i) => (
              <option key={ch.id} value={ch.id}>
                Chapitre {i + 1} — {ch.title}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="mt-4 space-y-2">
        {buttons.map((b) => (
          <button
            key={b.action}
            type="button"
            onClick={() => run(b.action)}
            disabled={running !== null}
            className="glass lift flex w-full items-center gap-3 rounded-[18px] px-4 py-3.5 text-left disabled:opacity-60"
          >
            {running === b.action ? (
              <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
            ) : (
              b.icon
            )}
            <span className="flex-1">
              <span className="block text-[15px] font-semibold">{b.label}</span>
              <span className="block text-[12px] text-ink-soft">{b.sub}</span>
            </span>
          </button>
        ))}
      </div>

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
    </section>
  );
}
