"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenCheck, ListTree, Loader2, RefreshCw } from "lucide-react";
import { hasDemoCookieClient } from "@/lib/demo-constants";
import type { Chapter } from "@/lib/types";

interface ChunkAnalysis {
  title: string;
  key_points: string[];
}

async function parseApiResponse(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `Le serveur n'a pas répondu correctement (${res.status}). Réessaie dans une minute.`
    );
  }
}

// Les modèles gratuits ont des pics de saturation : 3 essais espacés
// de 6 s avant d'abandonner un morceau.
async function analyzeWithRetry(courseId: string, chunkIndex: number) {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      await new Promise((r) => setTimeout(r, 6000));
    }
    try {
      return await analyzeChunk(courseId, chunkIndex);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

async function analyzeChunk(courseId: string, chunkIndex: number) {
  const res = await fetch("/api/chapters", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ courseId, chunkIndex, step: "analyze" }),
  });
  const data = await parseApiResponse(res);
  if (!res.ok) throw new Error(data.error ?? "L'analyse a échoué");
  return data as {
    chunkIndex: number;
    totalChunks: number;
    title: string;
    key_points: string[];
  };
}

export function ChapterSection({
  courseId,
  chapters,
  hasContent,
  summarizedChapterIds = [],
}: {
  courseId: string;
  chapters: Chapter[];
  hasContent: boolean;
  summarizedChapterIds?: string[];
}) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function analyze() {
    setRunning(true);
    setError(null);
    setProgress("Préparation de l'analyse…");
    try {
      // Premier appel pour connaître le nombre de morceaux
      const first = await analyzeWithRetry(courseId, 0);
      const total = first.totalChunks;
      const analyses: (ChunkAnalysis | null)[] = new Array(total).fill(null);
      analyses[0] = { title: first.title, key_points: first.key_points };
      setProgress(`Analyse du cours… 1/${total}`);

      // Les morceaux restants sont analysés 2 par 2 (plus rapide sur les
      // gros PDF) avec une seconde chance par morceau en cas d'échec.
      let analyzed = 1;
      let next = 1;
      async function worker() {
        while (next < total) {
          const i = next++;
          const a = await analyzeWithRetry(courseId, i);
          analyses[i] = { title: a.title, key_points: a.key_points };
          analyzed++;
          setProgress(`Analyse du cours… ${analyzed}/${total}`);
        }
      }
      await Promise.all([worker(), worker()]);

      const finalAnalyses = analyses.filter(
        (a): a is ChunkAnalysis => a !== null
      );

      setProgress("Fusion en chapitres…");
      const res2 = await fetch("/api/chapters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, step: "finalize", chunks: finalAnalyses }),
      });
      const done = await parseApiResponse(res2);
      if (!res2.ok) throw new Error(done.error ?? "La fusion a échoué");

      setProgress(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
      setProgress(null);
    } finally {
      setRunning(false);
    }
  }

  if (!hasContent) return null;

  const demo = typeof window !== "undefined" && hasDemoCookieClient();

  return (
    <section className="glass rise rounded-[24px] p-5">
      <div className="flex items-center gap-2">
        <ListTree className="h-5 w-5 text-accent" aria-hidden="true" />
        <h2 className="text-[17px] font-semibold tracking-tight">
          Chapitres du cours
        </h2>
      </div>

      {chapters.length === 0 ? (
        <>
          <p className="mt-1 text-[13px] text-ink-soft">
            L&apos;IA lit tout le PDF et le découpe en chapitres avec leurs
            points clés. Tu pourras ensuite générer fiches, flashcards et QCM
            chapitre par chapitre — sans tout relire à chaque fois.
          </p>
          {!demo && (
            <button
              type="button"
              onClick={analyze}
              disabled={running}
              className="pressable mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-[15px] font-semibold text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep disabled:opacity-60"
            >
              {running ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ListTree className="h-4 w-4" aria-hidden="true" />
              )}
              {running ? "Analyse en cours…" : "Découper le cours en chapitres"}
            </button>
          )}
        </>
      ) : (
        <>
          {/* Frise chronologique */}
          <ol className="mt-4 space-y-0">
            {chapters.map((ch, i) => (
              <li key={ch.id} className="relative flex gap-3 pb-5 last:pb-0">
                {/* Ligne verticale de la frise */}
                {i < chapters.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[13px] top-7 h-[calc(100%-1.4rem)] w-px bg-accent/25"
                  />
                )}
                <span className="z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white shadow-sm">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[15px] font-semibold leading-tight">
                      {ch.title}
                    </p>
                    {summarizedChapterIds.includes(ch.id) && (
                      <Link
                        href={`/courses/${courseId}/fiche?chapter=${ch.id}`}
                        className="pressable glass-chip flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-accent-deep transition hover:text-accent"
                      >
                        <BookOpenCheck className="h-3 w-3" aria-hidden="true" />
                        Fiche
                      </Link>
                    )}
                  </div>
                  {ch.key_points.length > 0 && (
                    <ul className="mt-1.5 space-y-1">
                      {ch.key_points.map((p, j) => (
                        <li
                          key={j}
                          className="flex items-start gap-2 text-[13px] leading-snug text-ink-soft"
                        >
                          <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-accent/60" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {!demo && (
            <button
              type="button"
              onClick={analyze}
              disabled={running}
              className="pressable glass-chip mt-3 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[13px] font-semibold text-ink-soft transition hover:text-ink disabled:opacity-60"
            >
              {running ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {running ? "Réanalyse en cours…" : "Réanalyser le cours"}
            </button>
          )}
        </>
      )}

      {progress && (
        <p role="status" className="mt-3 rounded-2xl bg-accent/8 px-4 py-3 text-[14px] text-accent-deep">
          {progress}
          {chapters.length === 0 && (
            <span className="mt-1 block text-[12px] text-ink-soft">
              Un gros PDF peut prendre plusieurs minutes — tu peux laisser la
              page ouverte.
            </span>
          )}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
