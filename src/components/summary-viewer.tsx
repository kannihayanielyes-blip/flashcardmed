"use client";

import { useState } from "react";
import {
  BookOpenCheck,
  BookmarkCheck,
  ChevronUp,
  FileDown,
  Minus,
  X,
} from "lucide-react";
import type { Summary } from "@/lib/types";

type ViewerState = "closed" | "open" | "minimized";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPdfHtml(summary: Summary, courseTitle: string): string {
  const sections = summary.sections
    .map(
      (s, i) => `
      <section>
        <h2><span class="num">${i + 1}</span>${escapeHtml(s.heading)}</h2>
        <p>${escapeHtml(s.content)}</p>
        ${
          s.key_points.length > 0
            ? `<ul>${s.key_points.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>`
            : ""
        }
      </section>`
    )
    .join("");

  const mustRemember =
    summary.must_remember.length > 0
      ? `<div class="box">
          <h2>À retenir absolument</h2>
          <ul>${summary.must_remember.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}</ul>
        </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<title>Fiche de synthèse — ${escapeHtml(courseTitle)}</title>
<style>
  body { font-family: -apple-system, "Segoe UI", sans-serif; color: #1d1d1f;
         max-width: 640px; margin: 40px auto; padding: 0 24px; line-height: 1.6; }
  h1 { font-size: 22px; letter-spacing: -0.02em; }
  .sub { color: #6e6e73; font-size: 14px; margin-top: 4px; }
  h2 { font-size: 16px; margin: 24px 0 8px; display: flex; align-items: center; gap: 8px; }
  .num { display: inline-flex; align-items: center; justify-content: center;
         width: 22px; height: 22px; border-radius: 50%; background: #e8f0fe;
         color: #0a58ca; font-size: 12px; font-weight: 700; }
  p, li { font-size: 14px; }
  ul { padding-left: 20px; }
  li { margin: 4px 0; }
  .box { background: #eef4ff; border: 1px solid #c7dbff; border-radius: 14px;
         padding: 16px 20px; margin-top: 28px; }
  .box h2 { margin-top: 0; color: #0a58ca; }
  footer { margin-top: 40px; font-size: 12px; color: #86868b; text-align: center; }
</style>
</head>
<body>
  <h1>Fiche de synthèse</h1>
  <p class="sub">${escapeHtml(courseTitle)} — les 20 % du cours qui couvrent 80 % de l'essentiel</p>
  <p>${escapeHtml(summary.intro)}</p>
  ${sections}
  ${mustRemember}
  <footer>Générée par MedCards — vérifiée par validation croisée multi-IA</footer>
</body>
</html>`;
}

export function SummaryViewer({
  summary,
  courseTitle,
  variant,
}: {
  summary: Summary;
  courseTitle: string;
  variant: "card" | "floating";
}) {
  const [state, setState] = useState<ViewerState>("closed");

  function exportPdf() {
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(buildPdfHtml(summary, courseTitle));
    win.document.close();
    win.focus();
    // Laisse le temps au document de se rendre avant d'ouvrir la boîte d'impression.
    setTimeout(() => win.print(), 300);
  }

  return (
    <>
      {/* Déclencheur — carte inline (page cours) ou bouton flottant (révision) */}
      {state === "closed" && variant === "card" && (
        <div className="glass mt-3 rounded-[24px] p-5">
          <p className="line-clamp-2 text-[14px] leading-relaxed text-ink-soft">
            {summary.intro}
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setState("open")}
              className="pressable flex flex-1 items-center justify-center gap-2 rounded-full bg-accent py-3 text-[15px] font-semibold text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep"
            >
              <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
              Voir la fiche ({summary.sections.length} sections)
            </button>
            <button
              type="button"
              onClick={exportPdf}
              aria-label="Exporter la fiche en PDF"
              className="pressable glass-chip flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {state === "closed" && variant === "floating" && (
        <button
          type="button"
          onClick={() => setState("open")}
          aria-label="Ouvrir la fiche de synthèse"
          className="pressable glass-strong fixed bottom-5 right-4 z-40 flex items-center gap-2 rounded-full px-4 py-3 text-[14px] font-semibold shadow-xl shadow-black/10"
        >
          <BookOpenCheck className="h-4 w-4 text-accent" aria-hidden="true" />
          Fiche
        </button>
      )}

      {/* État réduit : petite barre flottante qui ne gêne pas la révision */}
      {state === "minimized" && (
        <button
          type="button"
          onClick={() => setState("open")}
          aria-label="Rouvrir la fiche de synthèse"
          className="pressable glass-strong fixed bottom-5 right-4 z-40 flex items-center gap-2 rounded-full py-2.5 pl-4 pr-3 text-[13px] font-semibold shadow-xl shadow-black/10"
        >
          <BookOpenCheck className="h-4 w-4 text-accent" aria-hidden="true" />
          Fiche de synthèse
          <ChevronUp className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
        </button>
      )}

      {/* Panneau plein écran (glass) */}
      {state === "open" && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/35 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Fiche de synthèse"
          onClick={() => setState("minimized")}
        >
          <div className="flex min-h-full items-end justify-center sm:items-center sm:p-6">
            <article
              className="glass-modal flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-[28px] sm:rounded-[28px]"
              onClick={(e) => e.stopPropagation()}
            >
            <header className="flex items-center gap-2 border-b border-black/8 px-5 py-3.5">
              <BookOpenCheck className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <h2 className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-tight">
                Fiche de synthèse
              </h2>
              <button
                type="button"
                onClick={exportPdf}
                aria-label="Exporter la fiche en PDF"
                className="pressable glass-chip flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setState("minimized")}
                aria-label="Réduire la fiche"
                className="pressable glass-chip flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setState("closed")}
                aria-label="Fermer la fiche"
                className="pressable glass-chip flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="overflow-y-auto px-5 py-4">
              <p className="text-[15px] leading-relaxed text-ink-soft">
                {summary.intro}
              </p>

              <div className="mt-5 space-y-5 pb-2">
                {summary.sections.map((s, i) => (
                  <section key={i}>
                    <h3 className="flex items-center gap-2 text-[16px] font-semibold tracking-tight">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[12px] font-bold text-accent-deep">
                        {i + 1}
                      </span>
                      {s.heading}
                    </h3>
                    <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
                      {s.content}
                    </p>
                    {s.key_points.length > 0 && (
                      <ul className="mt-2.5 space-y-1.5">
                        {s.key_points.map((p, j) => (
                          <li
                            key={j}
                            className="flex items-start gap-2 text-[14px] leading-snug"
                          >
                            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                            {p}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>

              {summary.must_remember.length > 0 && (
                <div className="mb-2 mt-5 rounded-[18px] bg-accent/8 p-4 ring-1 ring-accent/15">
                  <h3 className="flex items-center gap-2 text-[15px] font-semibold text-accent-deep">
                    <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                    À retenir absolument
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {summary.must_remember.map((m, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-[14px] font-medium leading-snug"
                      >
                        <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-deep" />
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            </article>
          </div>
        </div>
      )}
    </>
  );
}
