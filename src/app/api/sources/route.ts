import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatWithFallback, extractJson, searchModel } from "@/lib/openrouter";
import { SOURCES_SYSTEM, courseExcerpt } from "@/lib/prompts";
import type { Course } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface SourceDraft {
  title: string;
  url?: string | null;
  snippet?: string;
}

export async function POST(request: Request) {
  try {
    const { courseId } = (await request.json()) as { courseId?: string };
    if (!courseId) {
      return NextResponse.json({ error: "courseId manquant." }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
    }

    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("*")
      .eq("id", courseId)
      .single();
    if (courseError || !course) {
      return NextResponse.json({ error: "Cours introuvable." }, { status: 404 });
    }

    const c = course as Course;
    const excerpt = courseExcerpt(c.content ?? "", 8000);

    const result = await chatWithFallback([searchModel()], {
      webSearch: true,
      messages: [
        { role: "system", content: SOURCES_SYSTEM },
        {
          role: "user",
          content: `Cours : « ${c.title} »${c.year ? ` (${c.year})` : ""}\n\nRésumé du contenu :\n${excerpt}\n\nTrouve 5 sources fiables pour approfondir ce cours.`,
        },
      ],
      temperature: 0.2,
      maxTokens: 3000,
    });

    const sources = extractJson<SourceDraft[]>(result.content);
    if (!Array.isArray(sources) || sources.length === 0) {
      throw new Error("Aucune source trouvée par le modèle.");
    }

    const rows = sources
      .filter((s) => s.title)
      .slice(0, 8)
      .map((s) => ({
        course_id: courseId,
        title: String(s.title),
        url:
          typeof s.url === "string" && /^https?:\/\//.test(s.url)
            ? s.url
            : null,
        snippet: s.snippet ? String(s.snippet) : null,
      }));

    const { error } = await supabase.from("sources").insert(rows);
    if (error) throw new Error(`Insertion impossible : ${error.message}`);

    return NextResponse.json({ count: rows.length, generator: result.model });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erreur interne du serveur";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
