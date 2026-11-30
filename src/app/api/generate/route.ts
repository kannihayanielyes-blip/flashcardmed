import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  chatWithFallback,
  extractJson,
  generatorModels,
  validatorModels,
} from "@/lib/openrouter";
import {
  FLASHCARD_GENERATOR_SYSTEM,
  QCM_GENERATOR_SYSTEM,
  VALIDATOR_SYSTEM,
  SUMMARY_GENERATOR_SYSTEM,
  SUMMARY_VALIDATOR_SYSTEM,
  courseExcerpt,
  CHUNK_SIZE,
} from "@/lib/prompts";
import type { Course, SummarySection } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // Vercel Hobby : une fonction vit max 60 s

interface FlashcardDraft {
  question: string;
  answer: string;
}

interface QcmDraft {
  question: string;
  options: string[];
  correct_indices: number[];
  explanation?: string;
}

interface SummaryDraft {
  intro: string;
  sections: { heading: string; content: string; key_points?: string[] }[];
  must_remember?: string[];
}

type GenerateType = "flashcards" | "qcm" | "summary";
type Step = "generate" | "validate";

// Vercel Hobby tue toute fonction à 60 s : la génération et la validation
// croisée sont donc deux appels séparés, orchestrés par le client.

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      courseId?: string;
      type?: GenerateType;
      count?: number;
      step?: Step;
      chapterId?: string; // si fourni, la génération ne lit que ce chapitre
      items?: unknown; // fourni par le client à l'étape "validate"
      generator?: string; // modèle ayant généré (pour l'exclure des validateurs)
    };

    const { courseId, type } = body;
    const step: Step = body.step === "validate" ? "validate" : "generate";

    if (!courseId || (type !== "flashcards" && type !== "qcm" && type !== "summary")) {
      return NextResponse.json(
        { error: "Paramètres invalides (courseId, type)." },
        { status: 400 }
      );
    }

    const wanted = Math.min(Math.max(body.count ?? 10, 1), 25);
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

    // Portée : tout le cours, ou uniquement le texte du chapitre choisi.
    let scopedContent = c.content ?? "";
    if (body.chapterId) {
      const { data: chapter } = await supabase
        .from("chapters")
        .select("start_chunk, end_chunk")
        .eq("id", body.chapterId)
        .eq("course_id", courseId)
        .single();
      if (chapter) {
        scopedContent = scopedContent.slice(
          chapter.start_chunk * CHUNK_SIZE,
          (chapter.end_chunk + 1) * CHUNK_SIZE
        );
      }
    }

    const excerpt = courseExcerpt(scopedContent, step === "generate" ? 25000 : 15000);
    if (excerpt.length < 200) {
      return NextResponse.json(
        { error: "Le texte du cours est trop court pour générer du contenu." },
        { status: 422 }
      );
    }

    // ============================================================
    // ÉTAPE 1 : génération (renvoie les éléments bruts, sans sauvegarde)
    // ============================================================
    if (step === "generate") {
      if (type === "summary") {
        const generated = await chatWithFallback(generatorModels(), {
          messages: [
            { role: "system", content: SUMMARY_GENERATOR_SYSTEM },
            {
              role: "user",
              content: `Voici un extrait de cours de médecine. Rédige la fiche de synthèse.\n\n---\n${excerpt}`,
            },
          ],
          temperature: 0.4,
          maxTokens: 5000,
          reasoningEffort: "low",
        });
        const fiche = extractJson<SummaryDraft>(generated.content);
        if (!fiche.intro || !Array.isArray(fiche.sections) || fiche.sections.length === 0) {
          throw new Error("Le modèle n'a renvoyé aucune fiche exploitable.");
        }
        return NextResponse.json({ items: fiche, generator: generated.model });
      }

      const generatorSystem =
        type === "flashcards" ? FLASHCARD_GENERATOR_SYSTEM : QCM_GENERATOR_SYSTEM;

      const generated = await chatWithFallback(generatorModels(), {
        messages: [
          { role: "system", content: generatorSystem },
          {
            role: "user",
            content: `Voici un extrait de cours de médecine. Génère ${wanted} ${
              type === "flashcards" ? "flashcards" : "QCM"
            }.\n\n---\n${excerpt}`,
          },
        ],
        temperature: 0.4,
        maxTokens: 5000,
        reasoningEffort: "low",
      });

      let items = extractJson<FlashcardDraft[] | QcmDraft[]>(generated.content);
      if (!Array.isArray(items) || items.length === 0) {
        throw new Error("Le modèle n'a renvoyé aucune carte exploitable.");
      }
      items = items.slice(0, wanted);
      return NextResponse.json({ items, generator: generated.model });
    }

    // ============================================================
    // ÉTAPE 2 : validation croisée + enregistrement
    // ============================================================
    if (body.items === undefined || body.items === null) {
      return NextResponse.json(
        { error: "Aucun élément à valider (items manquant)." },
        { status: 400 }
      );
    }

    if (type === "summary") {
      let fiche = body.items as SummaryDraft;
      let validatedBy: string | null = null;

      try {
        const validation = await chatWithFallback(
          validatorModels(body.generator),
          {
            messages: [
              { role: "system", content: SUMMARY_VALIDATOR_SYSTEM },
              {
                role: "user",
                content: `TEXTE SOURCE :\n${excerpt}\n\nFICHE À VÉRIFIER :\n${JSON.stringify(fiche)}`,
              },
            ],
            temperature: 0.1,
            maxTokens: 5000,
            reasoningEffort: "low",
          }
        );
        const checked = extractJson<SummaryDraft>(validation.content);
        if (checked && checked.intro && Array.isArray(checked.sections) && checked.sections.length > 0) {
          fiche = checked;
          validatedBy = validation.model;
        }
      } catch {
        // Le validateur a échoué : on garde la fiche initiale.
      }

      if (!fiche.intro || !Array.isArray(fiche.sections) || fiche.sections.length === 0) {
        throw new Error("La fiche reçue n'est pas exploitable.");
      }

      const sections: SummarySection[] = fiche.sections
        .filter((s) => s.heading && s.content)
        .map((s) => ({
          heading: String(s.heading),
          content: String(s.content),
          key_points: Array.isArray(s.key_points) ? s.key_points.map(String).filter(Boolean) : [],
        }));
      const mustRemember = Array.isArray(fiche.must_remember)
        ? fiche.must_remember.map(String).filter(Boolean)
        : [];

      // Une seule fiche par (cours, chapitre) : on remplace l'existante.
      let del = supabase.from("summaries").delete().eq("course_id", courseId);
      del = body.chapterId
        ? del.eq("chapter_id", body.chapterId)
        : del.is("chapter_id", null);
      await del;
      const { error } = await supabase.from("summaries").insert({
        course_id: courseId,
        chapter_id: body.chapterId ?? null,
        intro: String(fiche.intro),
        sections,
        must_remember: mustRemember,
      });
      if (error) throw new Error(`Enregistrement impossible : ${error.message}`);

      return NextResponse.json({
        count: sections.length,
        validator: validatedBy ?? "aucun (validation indisponible)",
      });
    }

    // Flashcards / QCM
    let items = body.items as FlashcardDraft[] | QcmDraft[];
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Aucun élément à valider (items vide)." },
        { status: 400 }
      );
    }
    items = items.slice(0, 25);

    let validatedBy: string | null = null;
    try {
      const validation = await chatWithFallback(
        validatorModels(body.generator),
        {
          messages: [
            { role: "system", content: VALIDATOR_SYSTEM },
            {
              role: "user",
              content: `TEXTE SOURCE :\n${excerpt}\n\nÉLÉMENTS À VÉRIFIER :\n${JSON.stringify(items)}`,
            },
          ],
          temperature: 0.1,
          maxTokens: 5000,
          reasoningEffort: "low",
        }
      );
      const checked = extractJson<typeof items>(validation.content);
      if (Array.isArray(checked) && checked.length > 0) {
        items = checked;
        validatedBy = validation.model;
      }
    } catch {
      // Le validateur a échoué : on garde la génération initiale (cross_validated = false).
    }

    if (type === "flashcards") {
      const rows = (items as FlashcardDraft[])
        .filter((i) => i.question && i.answer)
        .map((i) => ({
          course_id: courseId,
          chapter_id: body.chapterId ?? null,
          question: String(i.question),
          answer: String(i.answer),
          cross_validated: validatedBy !== null,
        }));
      const { error } = await supabase.from("flashcards").insert(rows);
      if (error) throw new Error(`Insertion impossible : ${error.message}`);

      return NextResponse.json({
        count: rows.length,
        validator: validatedBy ?? "aucun (validation indisponible)",
      });
    }

    const rows = (items as QcmDraft[])
      .filter(
        (i) =>
          i.question &&
          Array.isArray(i.options) &&
          i.options.length >= 2 &&
          Array.isArray(i.correct_indices) &&
          i.correct_indices.length > 0
      )
      .map((i) => ({
        course_id: courseId,
        chapter_id: body.chapterId ?? null,
        question: String(i.question),
        options: i.options.map(String),
        correct_indices: i.correct_indices
          .map(Number)
          .filter((n) => n >= 0 && n < i.options.length),
        explanation: i.explanation ? String(i.explanation) : null,
        cross_validated: validatedBy !== null,
      }))
      .filter((i) => i.correct_indices.length > 0);

    const { error } = await supabase.from("qcms").insert(rows);
    if (error) throw new Error(`Insertion impossible : ${error.message}`);

    return NextResponse.json({
      count: rows.length,
      validator: validatedBy ?? "aucun (validation indisponible)",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erreur interne du serveur";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
