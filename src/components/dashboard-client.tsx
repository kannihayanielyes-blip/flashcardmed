"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CourseCard } from "@/components/course-card";
import type { CourseCounts } from "@/components/course-card";
import { Check, Folder, FolderPlus, Search, Trash2, X } from "lucide-react";
import type { Course, Folder as FolderType } from "@/lib/types";

export function DashboardClient({
  initialCourses,
  initialFolders,
  counts,
  demo,
}: {
  initialCourses: Course[];
  initialFolders: FolderType[];
  counts: Record<string, CourseCounts>;
  demo: boolean;
}) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [folders, setFolders] = useState<FolderType[]>(initialFolders);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [dragOverId, setDragOverId] = useState<string | "none" | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const searching = query.trim().length > 0;

  const visibleCourses = useMemo(() => {
    if (!searching) return courses;
    const q = query.trim().toLowerCase();
    return courses.filter((c) =>
      [c.title, c.year ?? "", c.source ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [courses, query, searching]);

  const unfiled = useMemo(
    () => visibleCourses.filter((c) => !c.folder_id),
    [visibleCourses]
  );

  async function moveCourse(courseId: string, folderId: string | null) {
    // Mise à jour locale immédiate (optimiste)
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, folder_id: folderId } : c))
    );
    if (demo) return;
    const supabase = createClient();
    await supabase.from("courses").update({ folder_id: folderId }).eq("id", courseId);
  }

  async function createFolder() {
    const name = folderName.trim();
    if (!name) return;
    if (demo) {
      setFolders((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          user_id: "demo",
          name,
          created_at: new Date().toISOString(),
        },
      ]);
    } else {
      const supabase = createClient();
      const { data } = await supabase
        .from("folders")
        .insert({ name })
        .select()
        .single();
      if (data) setFolders((prev) => [...prev, data as FolderType]);
    }
    setFolderName("");
    setCreating(false);
  }

  async function deleteFolder(folderId: string) {
    if (confirmDeleteId !== folderId) {
      setConfirmDeleteId(folderId);
      return;
    }
    setConfirmDeleteId(null);
    // Les cours du dossier repassent en « Sans dossier » (FK on delete set null)
    setCourses((prev) =>
      prev.map((c) => (c.folder_id === folderId ? { ...c, folder_id: null } : c))
    );
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    if (demo) return;
    const supabase = createClient();
    await supabase.from("folders").delete().eq("id", folderId);
  }

  function handleDrop(e: React.DragEvent, folderId: string | null) {
    e.preventDefault();
    setDragOverId(null);
    const courseId = e.dataTransfer.getData("text/course-id");
    if (courseId) moveCourse(courseId, folderId);
  }

  function dropZoneProps(folderId: string | null) {
    const key = folderId ?? "none";
    return {
      onDragOver: (e: React.DragEvent) => {
        e.preventDefault();
        setDragOverId(key);
      },
      onDragLeave: () => setDragOverId((cur) => (cur === key ? null : cur)),
      onDrop: (e: React.DragEvent) => handleDrop(e, folderId),
    };
  }

  function renderCard(course: Course, i: number) {
    return (
      <li key={course.id} className="rise" style={{ animationDelay: `${i * 40}ms` }}>
        <CourseCard
          course={course}
          cardCount={counts[course.id]?.cards ?? 0}
          qcmCount={counts[course.id]?.qcms ?? 0}
          demo={demo}
          folders={folders}
          onMove={(fid) => moveCourse(course.id, fid)}
          draggable
          onDragStart={(e) =>
            e.dataTransfer.setData("text/course-id", course.id)
          }
        />
      </li>
    );
  }

  return (
    <div className="space-y-6">
      {/* Barre de recherche */}
      <div className="glass rise flex items-center gap-3 rounded-full px-4 py-3">
        <Search className="h-4.5 w-4.5 shrink-0 text-ink-soft" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un cours, une année…"
          aria-label="Rechercher un cours"
          className="w-full bg-transparent text-[16px] outline-none placeholder:text-ink-soft/70"
        />
        {searching && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Effacer la recherche"
            className="pressable glass-chip flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-soft"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Création de dossier */}
      {creating ? (
        <div className="glass-strong rise flex items-center gap-2 rounded-full p-1.5 pl-4">
          <Folder className="h-4.5 w-4.5 shrink-0 text-accent" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") createFolder();
              if (e.key === "Escape") {
                setCreating(false);
                setFolderName("");
              }
            }}
            placeholder="Nom du dossier (ex : Cardio)"
            aria-label="Nom du dossier"
            className="w-full bg-transparent text-[16px] outline-none placeholder:text-ink-soft/70"
          />
          <button
            type="button"
            onClick={createFolder}
            disabled={!folderName.trim()}
            aria-label="Créer le dossier"
            className="pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white transition disabled:opacity-40"
          >
            <Check className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCreating(false);
              setFolderName("");
            }}
            aria-label="Annuler"
            className="pressable glass-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-soft"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="glass lift rise flex w-full items-center justify-center gap-2 rounded-full py-3 text-[15px] font-semibold text-accent transition"
        >
          <FolderPlus className="h-4.5 w-4.5" aria-hidden="true" />
          Créer un dossier
        </button>
      )}

      {/* Résultats de recherche : liste à plat */}
      {searching ? (
        visibleCourses.length === 0 ? (
          <p className="glass rise rounded-[24px] p-6 text-center text-[14px] text-ink-soft">
            Aucun cours ne correspond à « {query.trim()} ».
          </p>
        ) : (
          <ul className="space-y-3">{visibleCourses.map(renderCard)}</ul>
        )
      ) : (
        <>
          {/* Dossiers */}
          {folders.map((folder) => {
            const folderCourses = courses.filter((c) => c.folder_id === folder.id);
            return (
              <section
                key={folder.id}
                {...dropZoneProps(folder.id)}
                className={`rise rounded-[26px] p-4 transition ${
                  dragOverId === folder.id
                    ? "glass-strong ring-2 ring-accent"
                    : "glass"
                }`}
              >
                <div className="flex items-center gap-2.5 px-1 pb-3">
                  <Folder className="h-5 w-5 text-accent" aria-hidden="true" />
                  <h2 className="text-[17px] font-semibold tracking-tight">
                    {folder.name}
                  </h2>
                  <span className="text-[13px] text-ink-soft">
                    {folderCourses.length} cours
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteFolder(folder.id)}
                    aria-label={
                      confirmDeleteId === folder.id
                        ? "Confirmer la suppression du dossier"
                        : "Supprimer le dossier"
                    }
                    className={`pressable ml-auto flex h-8 items-center justify-center rounded-full text-[12px] font-medium transition ${
                      confirmDeleteId === folder.id
                        ? "w-auto bg-red-500 px-3 text-white"
                        : "glass-chip w-8 text-ink-soft hover:text-danger"
                    }`}
                  >
                    {confirmDeleteId === folder.id ? (
                      "Supprimer ?"
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {folderCourses.length === 0 ? (
                  <p className="rounded-[18px] border-2 border-dashed border-black/8 px-4 py-5 text-center text-[13px] text-ink-soft">
                    Glisse un cours ici pour le ranger
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {folderCourses.map(renderCard)}
                  </ul>
                )}
              </section>
            );
          })}

          {/* Sans dossier */}
          <section
            {...dropZoneProps(null)}
            className={`rise rounded-[26px] p-1 transition ${
              dragOverId === "none" ? "ring-2 ring-accent rounded-[26px]" : ""
            }`}
          >
            {(folders.length > 0 || unfiled.length > 0) && (
              <h2 className="px-2 pb-3 pt-1 text-[13px] font-semibold uppercase tracking-widest text-ink-soft">
                Sans dossier
              </h2>
            )}
            {unfiled.length === 0 ? (
              folders.length > 0 ? (
                <p className="px-2 text-[14px] text-ink-soft">
                  Tous tes cours sont rangés dans des dossiers.
                </p>
              ) : null
            ) : (
              <ul className="space-y-3">{unfiled.map(renderCard)}</ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
