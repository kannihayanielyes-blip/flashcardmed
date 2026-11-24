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
} from "@/lib/prompts";
import type { Course, SummarySection } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // Vercel : laisse le temps aux 2 appels IA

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

export async function POST(request: Request) {
  try {
    const { courseId, type, count } = (await request.json()) as {
      courseId?: string;
      type?: "flashcards" | "qcm" | "summary";
      count?: number;
    };

    if (!courseId || (type !== "flashcards" && type !== "qcm" && type !== "summary")) {
      return NextResponse.json(
        { error: "Paramètres invalides (courseId, type)." },
        { status: 400 }
      );
    }

    const wanted = Math.min(Math.max(count ?? 10, 1), 25);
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
    const excerpt = courseExcerpt(c.content ?? "");
    if (excerpt.length < 200) {
      return NextResponse.json(
        { error: "Le texte du cours est trop court pour générer du contenu." },
        { status: 422 }
      );
    }

    // ============================================================
    // FICHE DE SYNTHÈSE PARETO (une par cours, régénérée = remplacée)
    // ============================================================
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
        maxTokens: 8000,
        reasoningEffort: "low",
      });

      let fiche = extractJson<SummaryDraft>(generated.content);

      // Validation croisée par un second modèle
      let validatedBy: string | null = null;
      try {
        const validation = await chatWithFallback(
          validatorModels(generated.model),
          {
            messages: [
              { role: "system", content: SUMMARY_VALIDATOR_SYSTEM },
              {
                role: "user",
                content: `TEXTE SOURCE :\n${excerpt.slice(0, 20000)}\n\nFICHE À VÉRIFIER :\n${JSON.stringify(fiche)}`,
              },
            ],
            temperature: 0.1,
            maxTokens: 8000,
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
        throw new Error("Le modèle n'a renvoyé aucune fiche exploitable.");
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

      // Une seule fiche par cours : on remplace l'existante.
      await supabase.from("summaries").delete().eq("course_id", courseId);
      const { error } = await supabase.from("summaries").insert({
        course_id: courseId,
        intro: String(fiche.intro),
        sections,
        must_remember: mustRemember,
      });
      if (error) throw new Error(`Enregistrement impossible : ${error.message}`);

      return NextResponse.json({
        count: sections.length,
        generator: generated.model,
        validator: validatedBy ?? "aucun (validation indisponible)",
      });
    }

    // ============================================================
    // FLASHCARDS / QCM
    // ============================================================

    // --- Étape 1 : génération (avec fallback entre modèles gratuits) ---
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
      maxTokens: 6000,
      reasoningEffort: "low",
    });

    let items = extractJson<FlashcardDraft[] | QcmDraft[]>(generated.content);
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("Le modèle n'a renvoyé aucune carte exploitable.");
    }
    items = items.slice(0, wanted);

    // --- Étape 2 : validation croisée par un second modèle ---
    let validatedBy: string | null = null;
    try {
      const validation = await chatWithFallback(
        validatorModels(generated.model),
        {
          messages: [
            { role: "system", content: VALIDATOR_SYSTEM },
            {
              role: "user",
              content: `TEXTE SOURCE :\n${excerpt.slice(0, 20000)}\n\nÉLÉMENTS À VÉRIFIER :\n${JSON.stringify(items)}`,
            },
          ],
          temperature: 0.1,
          maxTokens: 6000,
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

    // --- Étape 3 : enregistrement ---
    if (type === "flashcards") {
      const rows = (items as FlashcardDraft[])
        .filter((i) => i.question && i.answer)
        .map((i) => ({
          course_id: courseId,
          question: String(i.question),
          answer: String(i.answer),
          cross_validated: validatedBy !== null,
        }));
      const { error } = await supabase.from("flashcards").insert(rows);
      if (error) throw new Error(`Insertion impossible : ${error.message}`);

      return NextResponse.json({
        count: rows.length,
        generator: generated.model,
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
      generator: generated.model,
      validator: validatedBy ?? "aucun (validation indisponible)",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erreur interne du serveur";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
