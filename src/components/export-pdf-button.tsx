"use client";

import { FileDown } from "lucide-react";
import type { Summary } from "@/lib/types";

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

export function exportSummaryPdf(summary: Summary, courseTitle: string) {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(buildPdfHtml(summary, courseTitle));
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

export function ExportPdfButton({
  summary,
  courseTitle,
  full = false,
}: {
  summary: Summary;
  courseTitle: string;
  full?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => exportSummaryPdf(summary, courseTitle)}
      aria-label="Exporter la fiche en PDF"
      className={
        full
          ? "pressable glass-chip flex items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-semibold text-ink-soft transition hover:text-ink"
          : "pressable glass-chip flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
      }
    >
      <FileDown className="h-4 w-4" aria-hidden="true" />
      {full && "Exporter en PDF"}
    </button>
  );
}
