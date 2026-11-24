import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDemoMode, demoCourses, demoFlashcardsByCourse, demoQcmsByCourse, demoSummariesByCourse } from "@/lib/demo";
import { GeneratePanel } from "@/components/generate-panel";
import { ArrowLeft, BookmarkCheck, Layers, ListChecks } from "lucide-react";
import type { Course, Flashcard, Qcm, Summary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CoursePage(props: PageProps<"/courses/[id]">) {
  const { id } = await props.params;
  const demo = await isDemoMode();

  let c: Course;
  let cards: Flashcard[];
  let qcmList: Qcm[];
  let summary: Summary | null;

  if (demo) {
    const found = demoCourses.find((dc) => dc.id === id);
    if (!found) notFound();
    c = found;
    cards = demoFlashcardsByCourse[id] ?? [];
    qcmList = demoQcmsByCourse[id] ?? [];
    summary = demoSummariesByCourse[id] ?? null;
  } else {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login");

    const [{ data: course }, { data: flashcards }, { data: qcms }, { data: summaries }] =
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
          .order("created_at", { ascending: false })
          .limit(1),
      ]);

    if (!course) notFound();
    c = course as Course;
    cards = (flashcards ?? []) as Flashcard[];
    qcmList = (qcms ?? []) as Qcm[];
    summary = (summaries?.[0] ?? null) as Summary | null;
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
            <article className="glass mt-3 rounded-[24px] p-5">
              <p className="text-[15px] leading-relaxed text-ink-soft">
                {summary.intro}
              </p>

              <div className="mt-5 space-y-5">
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
                <div className="mt-6 rounded-[18px] bg-accent/8 p-4 ring-1 ring-accent/15">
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
            </article>
          )}
        </section>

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
