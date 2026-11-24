"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { hasDemoCookieClient } from "@/lib/demo-constants";
import { ArrowLeft, BookOpen, FileUp, History, Loader2 } from "lucide-react";
import type { CourseCategory } from "@/lib/types";

type Phase = "idle" | "extracting" | "uploading" | "saving";

export default function NewCoursePage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [year, setYear] = useState("");
  const [category, setCategory] = useState<CourseCategory>("perso");
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    if (f && !title) {
      setTitle(f.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " "));
    }
  }

  async function extractText(pdfFile: File): Promise<string> {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

    const data = await pdfFile.arrayBuffer();
    const doc = await pdfjs.getDocument({ data }).promise;
    const parts: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      setProgress(`Extraction du texte — page ${i}/${doc.numPages}`);
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      parts.push(text);
    }
    return parts.join("\n\n").replace(/\s{3,}/g, "  ").trim();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setError(null);

    if (hasDemoCookieClient()) {
      setError(
        "Mode démo : l'upload de PDF est désactivé. Configure Supabase (voir README) pour ajouter tes propres cours."
      );
      return;
    }

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Session expirée, reconnecte-toi.");

      setPhase("extracting");
      setProgress("Lecture du PDF…");
      const content = await extractText(file);
      if (content.length < 200) {
        throw new Error(
          "Très peu de texte extrait — ce PDF est peut-être un scan d'images (non pris en charge pour l'instant)."
        );
      }

      setPhase("uploading");
      setProgress("Envoi du PDF…");
      const filePath = `${user.id}/${crypto.randomUUID()}.pdf`;
      const { error: upError } = await supabase.storage
        .from("pdfs")
        .upload(filePath, file, { contentType: "application/pdf" });
      if (upError) throw new Error(`Upload impossible : ${upError.message}`);

      setPhase("saving");
      setProgress("Enregistrement du cours…");
      const { data: course, error: dbError } = await supabase
        .from("courses")
        .insert({
          title: title.trim() || file.name,
          year: year.trim() || null,
          category,
          file_path: filePath,
          content,
        })
        .select("id")
        .single();
      if (dbError) throw new Error(`Enregistrement impossible : ${dbError.message}`);

      router.replace(`/courses/${course.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
      setPhase("idle");
      setProgress("");
    }
  }

  const busy = phase !== "idle";

  return (
    <div className="min-h-dvh pb-24">
      <header className="glass sticky top-3 z-40 mx-3 flex items-center gap-3 rounded-full px-4 py-2.5 sm:mx-auto sm:max-w-2xl">
        <Link
          href="/dashboard"
          aria-label="Retour au tableau de bord"
          className="pressable glass-chip flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <span className="text-[16px] font-semibold tracking-tight">
          Nouveau cours
        </span>
      </header>

      <main className="mx-auto mt-8 w-full max-w-2xl px-4">
        <form onSubmit={handleSubmit} className="glass-strong rise rounded-[28px] p-6">
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            onChange={onFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="lift flex w-full flex-col items-center rounded-[24px] border-2 border-dashed border-black/10 bg-white/40 px-6 py-10 text-center transition hover:border-accent/40"
          >
            <div className="glass-strong flex h-14 w-14 items-center justify-center rounded-2xl">
              <FileUp className="h-6 w-6 text-accent" aria-hidden="true" />
            </div>
            {file ? (
              <>
                <p className="mt-4 text-[16px] font-semibold">{file.name}</p>
                <p className="mt-1 text-[13px] text-ink-soft">
                  {(file.size / 1024 / 1024).toFixed(1)} Mo — toucher pour changer
                </p>
              </>
            ) : (
              <>
                <p className="mt-4 text-[16px] font-semibold">
                  Choisis un PDF de cours
                </p>
                <p className="mt-1 text-[13px] text-ink-soft">
                  Cours perso, annales des années précédentes…
                </p>
              </>
            )}
          </button>

          <div className="mt-6 space-y-4">
            {/* Onglets de catégorie */}
            <div
              className="glass flex rounded-full p-1"
              role="tablist"
              aria-label="Type de cours"
            >
              {(
                [
                  { id: "perso" as CourseCategory, label: "Mes cours", icon: BookOpen },
                  { id: "annales" as CourseCategory, label: "Années précédentes", icon: History },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={category === t.id}
                  onClick={() => setCategory(t.id)}
                  className={`pressable flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-semibold transition sm:text-[14px] ${
                    category === t.id
                      ? "bg-white text-ink shadow-sm"
                      : "text-ink-soft hover:text-ink"
                  }`}
                >
                  <t.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="title" className="block text-[13px] font-medium text-ink-soft">
                Titre du cours
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  category === "annales"
                    ? "Ex : Annales PASS 2023 — Anatomie"
                    : "Ex : Cardiologie — Insuffisance cardiaque"
                }
                className="mt-1.5 w-full rounded-2xl border border-black/10 bg-white/70 px-4 py-3 text-[16px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15"
              />
            </div>
            <div>
              <label htmlFor="year" className="block text-[13px] font-medium text-ink-soft">
                Année universitaire
              </label>
              <input
                id="year"
                type="text"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder={category === "annales" ? "2022-2023" : "2024-2025"}
                className="mt-1.5 w-full rounded-2xl border border-black/10 bg-white/70 px-4 py-3 text-[16px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-700">
              {error}
            </p>
          )}
          {busy && progress && (
            <p role="status" className="mt-5 flex items-center gap-2 rounded-2xl bg-accent/10 px-4 py-3 text-[14px] text-accent-deep">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {progress}
            </p>
          )}

          <button
            type="submit"
            disabled={!file || busy}
            className="pressable mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-[16px] font-semibold text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
            {busy ? "Traitement en cours…" : "Enregistrer le cours"}
          </button>
        </form>
      </main>
    </div>
  );
}
