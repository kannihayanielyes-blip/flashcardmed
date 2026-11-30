import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDemoMode, demoCourses, demoSummariesByCourse, demoChaptersByCourse } from "@/lib/demo";
import { ExportPdfButton } from "@/components/export-pdf-button";
import { ArrowLeft, BookmarkCheck } from "lucide-react";
import type { Course, Summary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function FichePage(props: PageProps<"/courses/[id]/fiche">) {
  const { id } = await props.params;
  const searchParams = await props.searchParams;
  const chapterParam = searchParams.chapter;
  const chapterId = Array.isArray(chapterParam) ? chapterParam[0] : chapterParam;
  const demo = await isDemoMode();

  let c: Pick<Course, "id" | "title">;
  let summary: Summary | null;
  let chapterTitle: string | null = null;

  if (demo) {
    const found = demoCourses.find((dc) => dc.id === id);
    if (!found) notFound();
    c = found;
    if (chapterId) {
      chapterTitle =
        (demoChaptersByCourse[id] ?? []).find((ch) => ch.id === chapterId)?.title ?? null;
      summary = null; // pas de fiche par chapitre en mode démo
    } else {
      summary = demoSummariesByCourse[id] ?? null;
    }
  } else {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login");

    let summariesQuery = supabase
      .from("summaries")
      .select("*")
      .eq("course_id", id)
      .order("created_at", { ascending: false })
      .limit(1);
    summariesQuery = chapterId
      ? summariesQuery.eq("chapter_id", chapterId)
      : summariesQuery.is("chapter_id", null);

    const [{ data: course }, { data: summaries }] = await Promise.all([
      supabase.from("courses").select("id, title").eq("id", id).single(),
      summariesQuery,
    ]);
    if (!course) notFound();
    c = course as Pick<Course, "id" | "title">;
    summary = (summaries?.[0] ?? null) as Summary | null;

    if (chapterId) {
      const { data: chapter } = await supabase
        .from("chapters")
        .select("title")
        .eq("id", chapterId)
        .eq("course_id", id)
        .single();
      chapterTitle = chapter?.title ?? null;
    }
  }

  return (
    <div className="min-h-dvh pb-24">
      <header className="glass sticky top-3 z-40 mx-3 flex items-center gap-3 rounded-full px-4 py-2.5 sm:mx-auto sm:max-w-2xl">
        <Link
          href={`/courses/${c.id}`}
          aria-label="Retour au cours"
          className="pressable glass-chip flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <span className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-tight">
          {chapterTitle ? `Fiche — ${chapterTitle}` : "Fiche de synthèse"}
        </span>
        {summary && <ExportPdfButton summary={summary} courseTitle={c.title} full />}
      </header>

      <main className="mx-auto mt-8 w-full max-w-2xl px-4">
        {!summary ? (
          <div className="glass rise rounded-[24px] p-6 text-center">
            <p className="text-[15px] text-ink-soft">
              {chapterTitle
                ? `Pas encore de fiche pour « ${chapterTitle} » — retourne sur la page du cours, sélectionne ce chapitre et lance « Générer la fiche de synthèse ».`
                : "Pas encore de fiche pour ce cours — retourne sur la page du cours et lance « Générer la fiche de synthèse »."}
            </p>
          </div>
        ) : (
          <article className="glass rise rounded-[24px] p-6">
            <h1 className="text-[22px] font-semibold leading-tight tracking-tight">
              {c.title}
            </h1>
            <p className="mt-1 text-[13px] text-ink-soft">
              {chapterTitle
                ? `Chapitre : ${chapterTitle} — les 20 % qui couvrent 80 % de l'essentiel`
                : "Les 20 % du cours qui couvrent 80 % de l'essentiel"}
            </p>

            <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">
              {summary.intro}
            </p>

            <div className="mt-6 space-y-6">
              {summary.sections.map((s, i) => (
                <section key={i}>
                  <h2 className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[12px] font-bold text-accent-deep">
                      {i + 1}
                    </span>
                    {s.heading}
                  </h2>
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
              <div className="mt-7 rounded-[18px] bg-accent/8 p-4 ring-1 ring-accent/15">
                <h2 className="flex items-center gap-2 text-[15px] font-semibold text-accent-deep">
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                  À retenir absolument
                </h2>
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
      </main>
    </div>
  );
}
