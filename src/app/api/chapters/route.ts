import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatWithFallback, extractJson, generatorModels } from "@/lib/openrouter";
import {
  CHUNK_ANALYSIS_SYSTEM,
  CHAPTER_MERGE_SYSTEM,
  chunkText,
  totalChunks,
} from "@/lib/prompts";
import type { Course } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // chaque appel ne traite qu'UN morceau → sous la limite

interface ChunkAnalysis {
  title: string;
  key_points: string[];
}

interface ChapterDraft {
  title: string;
  start_chunk: number;
  end_chunk: number;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      courseId?: string;
      chunkIndex?: number;
      step?: "analyze" | "finalize";
      chunks?: ChunkAnalysis[]; // analyses accumulées côté client, renvoyées à finalize
    };

    if (!body.courseId) {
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
      .eq("id", body.courseId)
      .single();
    if (courseError || !course) {
      return NextResponse.json({ error: "Cours introuvable." }, { status: 404 });
    }

    const content = (course as Course).content ?? "";
    const total = totalChunks(content);
    if (content.length < 200) {
      return NextResponse.json(
        { error: "Le texte du cours est trop court pour être analysé." },
        { status: 422 }
      );
    }

    // ============================================================
    // Étape « analyze » : un seul morceau par appel (rapide)
    // ============================================================
    if (body.step !== "finalize") {
      const index = Math.max(0, Math.min(body.chunkIndex ?? 0, total - 1));
      const text = chunkText(content, index);

      const result = await chatWithFallback(generatorModels(), {
        messages: [
          { role: "system", content: CHUNK_ANALYSIS_SYSTEM },
          {
            role: "user",
            content: `Morceau ${index + 1}/${total} d'un cours de médecine :\n\n---\n${text}`,
          },
        ],
        temperature: 0.2,
        // 1600 pour éviter les JSON tronqués quand le morceau est dense.
        maxTokens: 1600,
        reasoningEffort: "low",
        // 2 tentatives max (24 s × 2) pour rester sous la limite Vercel de 60 s.
        timeoutMs: 24000,
      });

      const analysis = extractJson<ChunkAnalysis>(result.content);
      if (!analysis.title || !Array.isArray(analysis.key_points)) {
        throw new Error("Analyse illisible pour ce morceau.");
      }

      return NextResponse.json({
        chunkIndex: index,
        totalChunks: total,
        title: String(analysis.title),
        key_points: analysis.key_points.map(String).filter(Boolean),
      });
    }

    // ============================================================
    // Étape « finalize » : fusion des morceaux en chapitres
    // ============================================================
    const chunks = body.chunks ?? [];
    if (chunks.length === 0) {
      return NextResponse.json(
        { error: "Aucune analyse de morceau fournie." },
        { status: 400 }
      );
    }

    const listing = chunks.map((c, i) => `Morceau ${i} : « ${c.title} »`).join("\n");

    // La fusion ne sort QUE les frontières + titres (réponse minuscule =
    // rapide, sous la limite Vercel). Les points clés de chaque chapitre
    // sont assemblés mécaniquement depuis les analyses des morceaux.
    const merged = await chatWithFallback(generatorModels(), {
      messages: [
        { role: "system", content: CHAPTER_MERGE_SYSTEM },
        {
          role: "user",
          content: `Le cours comporte ${chunks.length} morceaux (index 0 à ${chunks.length - 1}). Voici leurs sujets :\n\n${listing}`,
        },
      ],
      temperature: 0.2,
      maxTokens: 800,
      reasoningEffort: "none",
      timeoutMs: 24000,
    });

    let drafts = extractJson<ChapterDraft[]>(merged.content);
    if (!Array.isArray(drafts) || drafts.length === 0) {
      throw new Error("La fusion en chapitres a échoué.");
    }

    // Assainissement : partition continue et bornes valides, même si le modèle dévie.
    const sanitized = drafts
      .filter((d) => d.title && typeof d.start_chunk === "number")
      .map((d) => ({
        title: String(d.title),
        start_chunk: Math.max(0, Math.min(Math.round(d.start_chunk), chunks.length - 1)),
        end_chunk: Math.max(0, Math.min(Math.round(d.end_chunk ?? d.start_chunk), chunks.length - 1)),
      }))
      .sort((a, b) => a.start_chunk - b.start_chunk);

    // Répare la continuité : chaque chapitre commence après le précédent.
    let cursor = 0;
    for (const ch of sanitized) {
      ch.start_chunk = Math.max(ch.start_chunk, cursor);
      ch.end_chunk = Math.max(ch.end_chunk, ch.start_chunk);
      cursor = ch.end_chunk + 1;
    }
    if (sanitized.length > 0) {
      sanitized[sanitized.length - 1].end_chunk = chunks.length - 1;
    }

    // Points clés du chapitre = union des points de ses morceaux
    // (dédoublonnés, 8 max), sans nouvel appel IA.
    const rows = sanitized.map((ch, i) => {
      const seen = new Set<string>();
      const key_points: string[] = [];
      for (let c = ch.start_chunk; c <= ch.end_chunk && key_points.length < 8; c++) {
        for (const p of chunks[c]?.key_points ?? []) {
          const k = p.trim().toLowerCase();
          if (p.trim() && !seen.has(k)) {
            seen.add(k);
            key_points.push(p.trim());
            if (key_points.length >= 8) break;
          }
        }
      }
      return {
        course_id: body.courseId,
        title: ch.title,
        order_index: i,
        start_chunk: ch.start_chunk,
        end_chunk: ch.end_chunk,
        key_points,
      };
    });

    // Remplace les anciens chapitres (les cartes liées aux anciens chapitres
    // sont supprimées en cascade ; les cartes globales sont conservées).
    await supabase.from("chapters").delete().eq("course_id", body.courseId);

    const { data: inserted, error } = await supabase
      .from("chapters")
      .insert(rows)
      .select("id, title, order_index, start_chunk, end_chunk, key_points");
    if (error) throw new Error(`Enregistrement des chapitres impossible : ${error.message}`);

    return NextResponse.json({ chapters: inserted, count: inserted?.length ?? 0 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erreur interne du serveur";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
