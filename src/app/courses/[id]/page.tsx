import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDemoMode, demoCourses, demoFlashcardsByCourse, demoQcmsByCourse, demoSourcesByCourse } from "@/lib/demo";
import { GeneratePanel } from "@/components/generate-panel";
import { ArrowLeft, ExternalLink, Layers, ListChecks } from "lucide-react";
import type { Course, Flashcard, Qcm, WebSource } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CoursePage(props: PageProps<"/courses/[id]">) {
  const { id } = await props.params;
  const demo = await isDemoMode();

  let c: Course;
  let cards: Flashcard[];
  let qcmList: Qcm[];
  let sourceList: WebSource[];

  if (demo) {
    const found = demoCourses.find((dc) => dc.id === id);
    if (!found) notFound();
    c = found;
    cards = demoFlashcardsByCourse[id] ?? [];
    qcmList = demoQcmsByCourse[id] ?? [];
    sourceList = demoSourcesByCourse[id] ?? [];
  } else {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login");

    const [{ data: course }, { data: flashcards }, { data: qcms }, { data: sources }] =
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
          .from("sources")
          .select("*")
          .eq("course_id", id)
          .order("created_at", { ascending: false }),
      ]);

    if (!course) notFound();
    c = course as Course;
    cards = (flashcards ?? []) as Flashcard[];
    qcmList = (qcms ?? []) as Qcm[];
    sourceList = (sources ?? []) as WebSource[];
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
        />

        {/* Sources web */}
        <section className="rise">
          <h2 className="text-[18px] font-semibold tracking-tight">
            Sources pour approfondir
          </h2>
          {sourceList.length === 0 ? (
            <p className="mt-2 text-[14px] text-ink-soft">
              Aucune source pour l&apos;instant — utilise « Trouver des sources »
              ci-dessus.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {sourceList.map((s) => (
                <li key={s.id} className="glass rounded-[20px] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[15px] font-medium leading-snug">{s.title}</p>
                    {s.url && (
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Ouvrir ${s.title}`}
                        className="pressable glass-chip flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-accent"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  {s.snippet && (
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                      {s.snippet}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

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
