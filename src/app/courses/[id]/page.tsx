import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDemoMode, demoCourses, demoFlashcardsByCourse, demoQcmsByCourse, demoSummariesByCourse, demoChaptersByCourse } from "@/lib/demo";
import { GeneratePanel } from "@/components/generate-panel";
import { ChapterSection } from "@/components/chapter-section";
import { ExportPdfButton } from "@/components/export-pdf-button";
import { ArrowLeft, BookOpenCheck, Layers, ListChecks } from "lucide-react";
import type { Chapter, Course, Flashcard, Qcm, Summary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CoursePage(props: PageProps<"/courses/[id]">) {
  const { id } = await props.params;
  const demo = await isDemoMode();

  let c: Course;
  let cards: Flashcard[];
  let qcmList: Qcm[];
  let summary: Summary | null;
  let chapters: Chapter[];
  let summarizedChapterIds: string[] = [];

  if (demo) {
    const found = demoCourses.find((dc) => dc.id === id);
    if (!found) notFound();
    c = found;
    cards = demoFlashcardsByCourse[id] ?? [];
    qcmList = demoQcmsByCourse[id] ?? [];
    summary = demoSummariesByCourse[id] ?? null;
    chapters = demoChaptersByCourse[id] ?? [];
  } else {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login");

    const [{ data: course }, { data: flashcards }, { data: qcms }, { data: summaries }, { data: chapterRows }] =
      await Promise.all([
        supabase.from("courses").select("*").eq("id", id).single(),
        supabase
          .from("flashcards")
          .select("*")
          .eq("course_id", id)
          .order("created_at", { ascending: false }),
        supabase
          .from("qcms")
          .select("*")
          .eq("course_id", id)
          .order("created_at", { ascending: false }),
        supabase
          .from("summaries")
          .select("*")
          .eq("course_id", id)
          .is("chapter_id", null)
          .order("created_at", { ascending: false })
          .limit(1),
        supabase
          .from("chapters")
          .select("*")
          .eq("course_id", id)
          .order("order_index", { ascending: true }),
      ]);

    if (!course) notFound();
    c = course as Course;
    cards = (flashcards ?? []) as Flashcard[];
    qcmList = (qcms ?? []) as Qcm[];
    summary = (summaries?.[0] ?? null) as Summary | null;
    chapters = (chapterRows ?? []) as Chapter[];

    if (chapters.length > 0) {
      const { data: chapterSummaries } = await supabase
        .from("summaries")
        .select("chapter_id")
        .eq("course_id", id)
        .not("chapter_id", "is", null);
      summarizedChapterIds = (chapterSummaries ?? [])
        .map((s) => s.chapter_id as string | null)
        .filter((cid): cid is string => Boolean(cid));
    }
  }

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
        <span className="truncate text-[16px] font-semibold tracking-tight">
          {c.title}
        </span>
      </header>

      <main className="mx-auto mt-8 w-full max-w-2xl space-y-6 px-4">
        <div className="rise">
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              c.category === "annales"
                ? "bg-violet-100 text-violet-700"
                : "bg-accent/10 text-accent-deep"
            }`}
          >
            {c.category === "annales" ? "Années précédentes" : "Mes cours"}
          </span>
          <h1 className="mt-2 text-[26px] font-semibold leading-tight tracking-tight">
            {c.title}
          </h1>
          <p className="mt-1 text-[14px] text-ink-soft">
            {[c.year, c.source].filter(Boolean).join(" · ")}
          </p>
        </div>

        {/* Fiche de synthèse Pareto */}
        <section className="rise">
          <h2 className="text-[18px] font-semibold tracking-tight">
            Fiche de synthèse
          </h2>
          {!summary ? (
            <p className="mt-2 text-[14px] text-ink-soft">
              Pas encore de fiche — lance « Générer la fiche de synthèse »
              ci-dessous : les 20&nbsp;% du cours qui couvrent 80&nbsp;% de
              l&apos;essentiel, avec les nuances importantes.
            </p>
          ) : (
            <div className="glass mt-3 rounded-[24px] p-5">
              <p className="line-clamp-2 text-[14px] leading-relaxed text-ink-soft">
                {summary.intro}
              </p>
              <div className="mt-4 flex gap-2">
                <Link
                  href={`/courses/${c.id}/fiche`}
                  className="pressable flex flex-1 items-center justify-center gap-2 rounded-full bg-accent py-3 text-[15px] font-semibold text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep"
                >
                  <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
                  Voir la fiche ({summary.sections.length} sections)
                </Link>
                <ExportPdfButton summary={summary} courseTitle={c.title} />
              </div>
            </div>
          )}
        </section>

        {/* Chapitres détectés (frise + points clés) */}
        <ChapterSection
          courseId={c.id}
          chapters={chapters}
          hasContent={demo || Boolean(c.content && c.content.length > 200)}
          summarizedChapterIds={summarizedChapterIds}
        />

        {/* Actions de révision */}
        <div className="rise grid grid-cols-2 gap-3">
          <Link
            href={`/study/${c.id}?mode=flashcards`}
            className={`glass lift flex flex-col items-center rounded-[24px] p-5 text-center ${
              cards.length === 0 ? "pointer-events-none opacity-50" : ""
            }`}
            aria-disabled={cards.length === 0}
          >
            <Layers className="h-6 w-6 text-accent" aria-hidden="true" />
            <span className="mt-2 text-[15px] font-semibold">Flashcards</span>
            <span className="mt-0.5 text-[13px] text-ink-soft">
              {cards.length} cartes
            </span>
          </Link>
          <Link
            href={`/study/${c.id}?mode=qcm`}
            className={`glass lift flex flex-col items-center rounded-[24px] p-5 text-center ${
              qcmList.length === 0 ? "pointer-events-none opacity-50" : ""
            }`}
            aria-disabled={qcmList.length === 0}
          >
            <ListChecks className="h-6 w-6 text-accent" aria-hidden="true" />
            <span className="mt-2 text-[15px] font-semibold">QCM</span>
            <span className="mt-0.5 text-[13px] text-ink-soft">
              {qcmList.length} questions
            </span>
          </Link>
        </div>

        {/* Génération IA */}
        <GeneratePanel
          courseId={c.id}
          hasContent={demo || Boolean(c.content && c.content.length > 200)}
          hasSummary={summary !== null}
          chapters={chapters}
        />

        {/* Aperçu du contenu */}
        {cards.length > 0 && (
          <section className="rise">
            <h2 className="text-[18px] font-semibold tracking-tight">
              Dernières flashcards
            </h2>
            <ul className="mt-3 space-y-2">
              {cards.slice(0, 5).map((f) => (
                <li key={f.id} className="glass rounded-[20px] p-4">
                  <p className="text-[15px] font-medium">{f.question}</p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">
                    {f.answer}
                  </p>
                  {f.cross_validated && (
                    <span className="mt-2 inline-block rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-semibold text-green-700">
                      Validée par 2 IA
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
