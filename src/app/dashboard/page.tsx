import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDemoMode, demoCourses, demoFolders, demoCounts } from "@/lib/demo";
import { AppHeader } from "@/components/app-header";
import { DashboardClient } from "@/components/dashboard-client";
import type { CourseCounts } from "@/components/course-card";
import { BookOpen, Plus, Sparkles } from "lucide-react";
import type { Course, Flashcard, Folder, Qcm } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const demo = await isDemoMode();

  let email: string | undefined = "test@gmail.com";
  let courseList: Course[] = [];
  let folderList: Folder[] = [];
  let totalCards = 0;
  let totalQcms = 0;
  const counts: Record<string, CourseCounts> = {};

  if (demo) {
    courseList = demoCourses;
    folderList = demoFolders;
    for (const [id, c] of demoCounts()) counts[id] = c;
    totalCards = demoCourses.reduce(
      (n, c) => n + (counts[c.id]?.cards ?? 0),
      0
    );
    totalQcms = demoCourses.reduce((n, c) => n + (counts[c.id]?.qcms ?? 0), 0);
  } else {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login");
    email = user.email;

    const [{ data: courses }, { data: folders }, { data: flashcards }, { data: qcms }] =
      await Promise.all([
        supabase
          .from("courses")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("folders").select("*").order("created_at", { ascending: true }),
        supabase.from("flashcards").select("id, course_id"),
        supabase.from("qcms").select("id, course_id"),
      ]);

    for (const f of (flashcards ?? []) as Pick<Flashcard, "id" | "course_id">[]) {
      const c = counts[f.course_id] ?? { cards: 0, qcms: 0 };
      c.cards++;
      counts[f.course_id] = c;
    }
    for (const q of (qcms ?? []) as Pick<Qcm, "id" | "course_id">[]) {
      const c = counts[q.course_id] ?? { cards: 0, qcms: 0 };
      c.qcms++;
      counts[q.course_id] = c;
    }

    totalCards = flashcards?.length ?? 0;
    totalQcms = qcms?.length ?? 0;
    courseList = (courses ?? []) as Course[];
    folderList = (folders ?? []) as Folder[];
  }

  return (
    <div className="min-h-dvh pb-24">
      <AppHeader email={email} />

      <main className="mx-auto mt-8 w-full max-w-2xl px-4">
        <div className="rise">
          <h1 className="text-[28px] font-semibold tracking-tight">Mes cours</h1>
          <p className="mt-1 text-[15px] text-ink-soft">
            {courseList.length} cours · {totalCards} flashcards · {totalQcms} QCM
          </p>
        </div>

        <Link
          href="/courses/new"
          className="pressable rise mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-[16px] font-semibold text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          Ajouter un cours (PDF)
        </Link>

        {courseList.length === 0 ? (
          <div className="glass rise mt-8 flex flex-col items-center rounded-[28px] p-10 text-center">
            <div className="glass-strong flex h-16 w-16 items-center justify-center rounded-[22px]">
              <BookOpen className="h-8 w-8 text-accent" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-xl font-semibold tracking-tight">
              Aucun cours pour l&apos;instant
            </h2>
            <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-ink-soft">
              Ajoute ton premier PDF — un cours perso ou des annales — et
              l&apos;IA générera automatiquement des flashcards et des QCM,
              vérifiés par un second modèle.
            </p>
            <div className="glass-chip mt-5 flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium text-ink-soft">
              <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
              Validation croisée multi-IA
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <DashboardClient
              initialCourses={courseList}
              initialFolders={folderList}
              counts={counts}
              demo={demo}
            />
          </div>
        )}
      </main>
    </div>
  );
}
