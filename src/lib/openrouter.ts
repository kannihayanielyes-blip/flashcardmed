// Couche OpenRouter — appels multi-modèles avec fallback automatique.
// Les modèles gratuits changent régulièrement : tout est surchargeable
// via les variables d'environnement OPENROUTER_* (voir .env.local.example).

import { jsonrepair } from "jsonrepair";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

const DEFAULT_GENERATORS = [
  // Testés en conditions réelles (nov. 2026) : l'Ultra répond vite et bien.
  // Gemma est souvent rate-limited (429) sur le tier gratuit → en dernier.
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "google/gemma-4-31b-it:free",
];

const DEFAULT_VALIDATORS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "nvidia/nemotron-3.5-super-vl:free",
];

function modelList(envVar: string | undefined, defaults: string[]): string[] {
  if (!envVar) return defaults;
  const list = envVar.split(",").map((m) => m.trim()).filter(Boolean);
  return list.length > 0 ? list : defaults;
}

export function generatorModels(): string[] {
  return modelList(process.env.OPENROUTER_GENERATOR_MODELS, DEFAULT_GENERATORS);
}

export function validatorModels(exclude?: string): string[] {
  const list = modelList(process.env.OPENROUTER_VALIDATOR_MODELS, DEFAULT_VALIDATORS);
  return exclude ? list.filter((m) => m !== exclude) : list;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatOptions {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  reasoningEffort?: "low" | "none"; // bride la réflexion des reasoning models
  timeoutMs?: number; // abandonne si le modèle rame (défaut 45 s)
}

export class OpenRouterError extends Error {
  constructor(
    message: string,
    public status?: number,
    public model?: string
  ) {
    super(message);
  }
}

async function chatOnce(options: ChatOptions): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey.startsWith("sk-or-v1-xxxx")) {
    throw new OpenRouterError(
      "Clé OpenRouter manquante. Ajoutez OPENROUTER_API_KEY dans les variables d'environnement."
    );
  }

  const body: Record<string, unknown> = {
    model: options.model,
    messages: options.messages,
    temperature: options.temperature ?? 0.4,
    max_tokens: options.maxTokens ?? 4096,
  };

  // Bride la chaîne de raisonnement : la génération doit rester ancrée
  // dans le texte source, rapide et factuelle — pas de réflexion étendue.
  if (options.reasoningEffort === "none") {
    body.reasoning = { enabled: false };
  } else if (options.reasoningEffort === "low") {
    body.reasoning = { effort: "low" };
  }

  // Timeout par tentative : sur Vercel Hobby, une fonction vit max 60 s —
  // 28 s permet d'essayer 2 modèles dans une même requête si le premier rame.
  const timeoutMs = options.timeoutMs ?? 28000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://medcards.app",
        "X-Title": "MedCards",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (controller.signal.aborted) {
      throw new OpenRouterError(
        `Modèle trop lent (>${Math.round(timeoutMs / 1000)} s)`,
        undefined,
        options.model
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new OpenRouterError(
      `OpenRouter ${res.status}: ${text.slice(0, 200)}`,
      res.status,
      options.model
    );
  }

  const data = await res.json();

  // OpenRouter renvoie parfois une erreur métier dans un corps HTTP 200.
  if (data?.error) {
    throw new OpenRouterError(
      `OpenRouter: ${data.error.message ?? "erreur inconnue"}`,
      typeof data.error.code === "number" ? data.error.code : undefined,
      options.model
    );
  }

  // Certains modèles renvoient le contenu en segments [{type:"text", text:...}]
  // au lieu d'une simple chaîne.
  const rawContent = data?.choices?.[0]?.message?.content;
  const content =
    typeof rawContent === "string"
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent
            .map((p: unknown) =>
              typeof p === "string"
                ? p
                : ((p as { text?: string })?.text ?? "")
            )
            .join("")
        : undefined;

  if (!content || !content.trim()) {
    throw new OpenRouterError(
      "Réponse vide du modèle",
      undefined,
      options.model
    );
  }
  return content;
}

/** chatOnce + une seconde chance sans le bridage de raisonnement :
 *  certains modèles gratuits renvoient une réponse vide quand on leur
 *  passe le paramètre "reasoning". */
async function chatOnceResilient(options: ChatOptions): Promise<string> {
  try {
    return await chatOnce(options);
  } catch (err) {
    if (
      options.reasoningEffort &&
      err instanceof OpenRouterError &&
      err.message.includes("Réponse vide")
    ) {
      return await chatOnce({ ...options, reasoningEffort: undefined });
    }
    throw err;
  }
}

/**
 * Essaie chaque modèle de la liste dans l'ordre jusqu'au premier succès.
 * Renvoie le contenu et le modèle qui a répondu.
 */
export async function chatWithFallback(
  models: string[],
  options: Omit<ChatOptions, "model">
): Promise<{ content: string; model: string }> {
  const errors: string[] = [];
  for (const model of models) {
    try {
      const content = await chatOnceResilient({ ...options, model });
      return { content, model };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${model}: ${msg}`);
      // Clé absente : inutile d'essayer les autres modèles. Les autres
      // erreurs sans statut (réponse vide, timeout) → modèle suivant.
      if (
        err instanceof OpenRouterError &&
        err.message.includes("Clé OpenRouter manquante")
      )
        throw err;
    }
  }
  throw new OpenRouterError(
    `Tous les modèles ont échoué — ${errors.join(" | ")}`
  );
}

/**
 * Extrait un tableau/objet JSON d'une réponse de modèle
 * (gère les blocs ```json, le texte parasite, et répare les JSON
 * malformés ou tronqués — fréquent avec les modèles gratuits).
 */
export function extractJson<T>(raw: string): T {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : raw;

  const firstArray = candidate.indexOf("[");
  const firstObject = candidate.indexOf("{");
  let start = -1;
  if (firstArray === -1 && firstObject === -1) {
    throw new Error("Aucun JSON trouvé dans la réponse du modèle");
  } else if (firstArray === -1) {
    start = firstObject;
  } else if (firstObject === -1) {
    start = firstArray;
  } else {
    start = Math.min(firstArray, firstObject);
  }

  const fragment = candidate.slice(start);

  // 1. Parsing strict du fragment jusqu'au dernier crochet/accolade fermant.
  const closer = fragment[0] === "[" ? "]" : "}";
  const end = fragment.lastIndexOf(closer);
  if (end > 0) {
    try {
      return JSON.parse(fragment.slice(0, end + 1)) as T;
    } catch {
      // Malformé : on tente la réparation ci-dessous.
    }
  }

  // 2. Réparation : guillemets non échappés, virgules manquantes,
  //    JSON tronqué par la limite de tokens, etc.
  try {
    return JSON.parse(jsonrepair(fragment)) as T;
  } catch {
    throw new Error("JSON illisible dans la réponse du modèle (même après réparation)");
  }
}
