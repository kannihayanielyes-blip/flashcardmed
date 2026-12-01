// Test réel du pipeline chapitres : mêmes appels IA que src/app/api/chapters/route.ts
// Usage : npx tsx --env-file=.env.local scripts/test-chapters.mts
import { readFileSync } from "node:fs";
import { chatWithFallback, extractJson, generatorModels } from "../src/lib/openrouter";
import {
  CHUNK_ANALYSIS_SYSTEM,
  CHAPTER_MERGE_SYSTEM,
  chunkText,
  totalChunks,
} from "../src/lib/prompts";

interface ChunkAnalysis { title: string; key_points: string[] }
interface ChapterDraft { title: string; start_chunk: number; end_chunk: number }

const content = readFileSync("scripts/fixture-cours.txt", "utf-8");
const total = totalChunks(content);
console.log(`Cours : ${content.length} caractères → ${total} morceaux\n`);

async function analyzeOne(i: number) {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      console.log(`[${i + 1}/${total}] nouvel essai après saturation…`);
      await new Promise((r) => setTimeout(r, 6000));
    }
    try {
      return await chatWithFallback(generatorModels(), {
        messages: [
          { role: "system", content: CHUNK_ANALYSIS_SYSTEM },
          { role: "user", content: `Morceau ${i + 1}/${total} d'un cours de médecine :\n\n---\n${chunkText(content, i)}` },
        ],
        temperature: 0.2,
        maxTokens: 1200,
        reasoningEffort: "low",
        timeoutMs: 24000,
      });
    } catch (err) {
      lastErr = err;
      console.log(`[${i + 1}/${total}] échec : ${err instanceof Error ? err.message.slice(0, 120) : err}`);
    }
  }
  throw lastErr;
}

const analyses: ChunkAnalysis[] = [];
for (let i = 0; i < total; i++) {
  const t0 = Date.now();
  const result = await analyzeOne(i);
  const a = extractJson<ChunkAnalysis>(result.content);
  analyses.push({ title: String(a.title), key_points: a.key_points.map(String) });
  console.log(`[${i + 1}/${total}] ${((Date.now() - t0) / 1000).toFixed(1)}s — ${a.title} (${a.key_points.length} points, modèle: ${result.model ?? "?"})`);
}

const listing = analyses.map((c, i) => `Morceau ${i} : « ${c.title} »`).join("\n");

const t1 = Date.now();
const merged = await chatWithFallback(generatorModels(), {
  messages: [
    { role: "system", content: CHAPTER_MERGE_SYSTEM },
    { role: "user", content: `Le cours comporte ${analyses.length} morceaux (index 0 à ${analyses.length - 1}). Voici leurs sujets :\n\n${listing}` },
  ],
  temperature: 0.2,
  maxTokens: 800,
  reasoningEffort: "none",
  timeoutMs: 24000,
});
console.log(`\nFusion : ${((Date.now() - t1) / 1000).toFixed(1)}s (modèle: ${merged.model ?? "?"})\n`);

const drafts = extractJson<ChapterDraft[]>(merged.content);
const sanitized = drafts
  .filter((d) => d.title && typeof d.start_chunk === "number")
  .map((d) => ({
    title: String(d.title),
    start_chunk: Math.max(0, Math.min(Math.round(d.start_chunk), analyses.length - 1)),
    end_chunk: Math.max(0, Math.min(Math.round(d.end_chunk ?? d.start_chunk), analyses.length - 1)),
  }))
  .sort((a, b) => a.start_chunk - b.start_chunk);
let cursor = 0;
for (const ch of sanitized) {
  ch.start_chunk = Math.max(ch.start_chunk, cursor);
  ch.end_chunk = Math.max(ch.end_chunk, ch.start_chunk);
  cursor = ch.end_chunk + 1;
}
if (sanitized.length > 0) sanitized[sanitized.length - 1].end_chunk = analyses.length - 1;

console.log("===== CHAPITRES FINAUX =====");
for (const [i, ch] of sanitized.entries()) {
  // Points clés assemblés mécaniquement (comme dans la route API)
  const seen = new Set<string>();
  const keyPoints: string[] = [];
  for (let c = ch.start_chunk; c <= ch.end_chunk && keyPoints.length < 8; c++) {
    for (const p of analyses[c]?.key_points ?? []) {
      const k = p.trim().toLowerCase();
      if (p.trim() && !seen.has(k)) {
        seen.add(k);
        keyPoints.push(p.trim());
        if (keyPoints.length >= 8) break;
      }
    }
  }
  console.log(`\n${i + 1}. ${ch.title}  (morceaux ${ch.start_chunk}→${ch.end_chunk})`);
  for (const p of keyPoints) console.log(`   • ${p}`);
}
