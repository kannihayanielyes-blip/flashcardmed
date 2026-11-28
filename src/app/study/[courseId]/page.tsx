import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { StudySession } from "@/components/study-session";
import { isDemoMode, demoCourses, demoFlashcardsByCourse, demoQcmsByCourse, demoSummariesByCourse } from "@/lib/demo";
import type { Course, Flashcard, Qcm, Summary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function StudyPage(props: PageProps<"/study/[courseId]">) {
  const { courseId } = await props.params;
  const { mode } = await props.searchParams;
  const demo = await isDemoMode();
  const initialMode = mode === "qcm" ? "qcm" : "flashcards";

  if (demo) {
    const found = demoCourses.find((dc) => dc.id === courseId);
    if (!found) notFound();
    return (
      <StudySession
        course={found}
        flashcards={demoFlashcardsByCourse[courseId] ?? []}
        qcms={demoQcmsByCourse[courseId] ?? []}
        summary={demoSummariesByCourse[courseId] ?? null}
        initialMode={initialMode}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: course } = await supabase
    .from("courses")
    .select("id, title")
    .eq("id", courseId)
    .single();
  if (!course) notFound();

  const [{ data: flashcards }, { data: qcms }, { data: summaries }] = await Promise.all([
    supabase
      .from("flashcards")
      .select("*")
      .eq("course_id", courseId)
      .order("created_at", { ascending: true }),
    supabase
      .from("qcms")
      .select("*")
      .eq("course_id", courseId)
      .order("created_at", { ascending: true }),
    supabase
      .from("summaries")
      .select("*")
      .eq("course_id", courseId)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  return (
    <StudySession
      course={course as Pick<Course, "id" | "title">}
      flashcards={(flashcards ?? []) as Flashcard[]}
      qcms={(qcms ?? []) as Qcm[]}
      summary={(summaries?.[0] ?? null) as Summary | null}
      initialMode={initialMode}
    />
  );
}
