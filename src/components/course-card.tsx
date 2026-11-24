"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { FileText, FolderInput, Layers, ListChecks, Trash2 } from "lucide-react";
import type { Course, Folder } from "@/lib/types";

export interface CourseCounts {
  cards: number;
  qcms: number;
}

export function CourseCard({
  course,
  cardCount,
  qcmCount,
  demo = false,
  folders,
  onMove,
  draggable = false,
  onDragStart,
}: {
  course: Course;
  cardCount: number;
  qcmCount: number;
  demo?: boolean;
  folders?: Folder[];
  onMove?: (folderId: string | null) => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);

  async function handleDelete() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setDeleting(true);
    const supabase = createClient();
    if (course.file_path) {
      await supabase.storage.from("pdfs").remove([course.file_path]);
    }
    await supabase.from("courses").delete().eq("id", course.id);
    router.refresh();
  }

  function chooseFolder(folderId: string | null) {
    setMoveOpen(false);
    onMove?.(folderId);
  }

  const canMove = Boolean(onMove);

  return (
    <div
      className="glass lift relative rounded-[24px] p-5"
      draggable={draggable}
      onDragStart={onDragStart}
    >
      <Link href={`/courses/${course.id}`} className="block">
        <div className="flex items-start gap-4">
          <div className="glass-strong flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
            <FileText className="h-5.5 w-5.5 text-accent" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 pr-16">
            <h3 className="truncate text-[17px] font-semibold tracking-tight">
              {course.title}
            </h3>
            <span
              className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                course.category === "annales"
                  ? "bg-violet-100 text-violet-700"
                  : "bg-accent/10 text-accent-deep"
              }`}
            >
              {course.category === "annales" ? "Années précédentes" : "Mes cours"}
            </span>
            <p className="mt-1 text-[13px] text-ink-soft">
              {[course.year, course.source].filter(Boolean).join(" · ") ||
                new Date(course.created_at).toLocaleDateString("fr-FR")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="glass-chip flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium text-ink-soft">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                {cardCount} cartes
              </span>
              <span className="glass-chip flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium text-ink-soft">
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                {qcmCount} QCM
              </span>
            </div>
          </div>
        </div>
      </Link>

      <div className="absolute right-4 top-4 flex items-center gap-2">
        {canMove && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoveOpen((o) => !o)}
              aria-label="Déplacer vers un dossier"
              aria-expanded={moveOpen}
              className="pressable glass-chip flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:text-accent"
            >
              <FolderInput className="h-4 w-4" aria-hidden="true" />
            </button>
            {moveOpen && (
              <>
                <button
                  type="button"
                  aria-label="Fermer le menu"
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setMoveOpen(false)}
                />
                <div className="glass-strong rise absolute right-0 top-11 z-50 w-56 rounded-[18px] p-2">
                  <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
                    Déplacer vers
                  </p>
                  <button
                    type="button"
                    onClick={() => chooseFolder(null)}
                    className="pressable flex w-full items-center rounded-xl px-3 py-2.5 text-left text-[14px] font-medium transition hover:bg-black/5"
                  >
                    Sans dossier
                  </button>
                  {(folders ?? []).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => chooseFolder(f.id)}
                      className={`pressable flex w-full items-center rounded-xl px-3 py-2.5 text-left text-[14px] font-medium transition hover:bg-black/5 ${
                        course.folder_id === f.id ? "text-accent" : ""
                      }`}
                    >
                      {f.name}
                      {course.folder_id === f.id && (
                        <span className="ml-auto text-[11px]">actuel</span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
        {!demo && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            aria-label={confirming ? "Confirmer la suppression" : "Supprimer ce cours"}
            className={`pressable flex h-9 items-center justify-center rounded-full text-[12px] font-medium transition ${
              confirming
                ? "w-auto bg-red-500 px-3 text-white"
                : "glass-chip w-9 text-ink-soft hover:text-danger"
            } disabled:opacity-50`}
          >
            {confirming ? (
              deleting ? "…" : "Supprimer ?"
            ) : (
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
