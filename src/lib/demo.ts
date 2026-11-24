import { cookies } from "next/headers";
import { DEMO_COOKIE } from "@/lib/demo-constants";
import type { Course, Flashcard, Folder, Qcm, WebSource } from "@/lib/types";

// Mode démo : activé en se connectant avec test@gmail.com / 0203.
// Permet d'explorer l'interface sans Supabase ni OpenRouter configurés.

export async function isDemoMode(): Promise<boolean> {
  const store = await cookies();
  return store.get(DEMO_COOKIE)?.value === "1";
}

const now = new Date().toISOString();

export const demoFolders: Folder[] = [
  { id: "folder-cardio", user_id: "demo", name: "Cardiologie", created_at: now },
  { id: "folder-anato", user_id: "demo", name: "Anatomie", created_at: now },
];

export const demoCourses: Course[] = [
  {
    id: "demo-course",
    user_id: "demo",
    title: "Cardiologie — Insuffisance cardiaque",
    year: "2024-2025",
    source: "Dr Martin, CHU",
    category: "perso",
    folder_id: "folder-cardio",
    file_path: null,
    content: null,
    created_at: now,
  },
  {
    id: "demo-annales",
    user_id: "demo",
    title: "Annales PASS — Anatomie du membre supérieur",
    year: "2022-2023",
    source: null,
    category: "annales",
    folder_id: "folder-anato",
    file_path: null,
    content: null,
    created_at: now,
  },
];

const cardioFlashcards: Flashcard[] = [
  {
    id: "f1",
    course_id: "demo-course",
    user_id: "demo",
    question: "Quelle est la définition de l'insuffisance cardiaque ?",
    answer:
      "Incapacité du cœur à assurer un débit cardiaque suffisant pour couvrir les besoins métaboliques de l'organisme, ou à n'y parvenir qu'au prix d'une élévation des pressions de remplissage.",
    cross_validated: true,
    created_at: now,
  },
  {
    id: "f2",
    course_id: "demo-course",
    user_id: "demo",
    question: "Quels sont les 4 signes fonctionnels majeurs de l'IC gauche ?",
    answer:
      "Dyspnée d'effort puis de repos, orthopnée, dyspnée paroxystique nocturne, toux (surtout en décubitus).",
    cross_validated: true,
    created_at: now,
  },
  {
    id: "f3",
    course_id: "demo-course",
    user_id: "demo",
    question: "Quel est le seuil de FEVG définissant l'IC à FEVG altérée (ICrEF) ?",
    answer: "FEVG ≤ 40 % (HFrEF). Entre 41 et 49 % on parle d'IC à FEVG modérément réduite (HFmrEF), et ≥ 50 % d'IC à FEVG préservée (HFpEF).",
    cross_validated: false,
    created_at: now,
  },
  {
    id: "f4",
    course_id: "demo-course",
    user_id: "demo",
    question: "Quelles sont les 4 classes de la classification NYHA ?",
    answer:
      "I : aucune limitation. II : gêne aux efforts importants. III : gêne aux efforts de la vie quotidienne. IV : symptômes au repos.",
    cross_validated: true,
    created_at: now,
  },
  {
    id: "f5",
    course_id: "demo-course",
    user_id: "demo",
    question: "Quels examens biologiques sont clés dans le diagnostic d'IC ?",
    answer:
      "BNP ou NT-proBNP (forte valeur prédictive négative), ionogramme, créatinine, NFS, TSH, glycémie, bilan hépatique.",
    cross_validated: true,
    created_at: now,
  },
  {
    id: "f6",
    course_id: "demo-course",
    user_id: "demo",
    question: "Quelles sont les 4 classes médicamenteuses de référence dans l'ICrEF ?",
    answer:
      "IEC/ARNI (sacubitril-valsartan), bêta-bloquants, antagonistes des récepteurs minéralocorticoïdes (spironolactone), inhibiteurs de SGLT2 (dapagliflozine, empagliflozine).",
    cross_validated: true,
    created_at: now,
  },
];

const annalesFlashcards: Flashcard[] = [
  {
    id: "fa1",
    course_id: "demo-annales",
    user_id: "demo",
    question: "Quels sont les 3 nerfs principaux du membre supérieur ?",
    answer:
      "Le nerf médian, le nerf ulnaire (cubital) et le nerf radial — tous issus du plexus brachial.",
    cross_validated: true,
    created_at: now,
  },
  {
    id: "fa2",
    course_id: "demo-annales",
    user_id: "demo",
    question: "Que contient le canal carpien ?",
    answer:
      "Les 9 tendons fléchisseurs (4 FDS, 4 FDP, 1 FPL) et le nerf médian. Sa compression donne le syndrome du canal carpien.",
    cross_validated: true,
    created_at: now,
  },
  {
    id: "fa3",
    course_id: "demo-annales",
    user_id: "demo",
    question: "Quelle artère principale vascularise le membre supérieur ?",
    answer:
      "L'artère axillaire, qui devient artère brachiale au bras, puis se divise en artères radiale et ulnaire au coude.",
    cross_validated: false,
    created_at: now,
  },
];

const cardioQcms: Qcm[] = [
  {
    id: "q1",
    course_id: "demo-course",
    user_id: "demo",
    question: "Concernant l'insuffisance cardiaque à FEVG préservée (HFpEF), quelles propositions sont exactes ?",
    options: [
      "La FEVG est ≥ 50 %",
      "Elle survient préférentiellement chez le sujet jeune sportif",
      "L'HTA et l'obésité sont des facteurs de risque majeurs",
      "Les IEC ont démontré une réduction de mortalité dans cette forme",
      "Les iSGLT2 réduisent les hospitalisations pour IC",
    ],
    correct_indices: [0, 2, 4],
    explanation:
      "HFpEF = FEVG ≥ 50 %, touchant plutôt le sujet âgé avec HTA/obésité/diabète. Les IEC n'ont pas montré de bénéfice en mortalité ; les iSGLT2 réduisent les hospitalisations.",
    cross_validated: true,
    created_at: now,
  },
  {
    id: "q2",
    course_id: "demo-course",
    user_id: "demo",
    question: "Quels éléments orientent vers une insuffisance cardiaque droite ?",
    options: [
      "Turgescence jugulaire",
      "Reflux hépato-jugulaire",
      "Crépitants bilatéraux des bases",
      "Œdèmes bilatéraux des membres inférieurs",
      "Hépatomégalie douloureuse",
    ],
    correct_indices: [0, 1, 3, 4],
    explanation:
      "Les crépitants bilatéraux des bases relèvent de l'IC gauche (stase pulmonaire). Les autres signes traduisent la stase veineuse systémique de l'IC droite.",
    cross_validated: true,
    created_at: now,
  },
  {
    id: "q3",
    course_id: "demo-course",
    user_id: "demo",
    question: "Un patient est NYHA III. Cela signifie :",
    options: [
      "Il est asymptomatique au quotidien",
      "Il est gêné uniquement lors d'efforts importants",
      "Il est gêné dans les activités de la vie quotidienne",
      "Il présente des symptômes au repos",
    ],
    correct_indices: [2],
    explanation:
      "NYHA III = limitation marquée : les activités ordinaires (habillage, marche lente) provoquent les symptômes. Le stade IV correspond aux symptômes au repos.",
    cross_validated: false,
    created_at: now,
  },
  {
    id: "q4",
    course_id: "demo-course",
    user_id: "demo",
    question: "Dans la prise en charge de l'ICrEF, quelles molécules ont prouvé un bénéfice pronostique ?",
    options: [
      "Sacubitril-valsartan",
      "Bisoprolol",
      "Furosémide",
      "Dapagliflozine",
      "Digoxine en première intention",
    ],
    correct_indices: [0, 1, 3],
    explanation:
      "Les 4 piliers pronostiques : ARNI/IEC, bêta-bloquant, ARM, iSGLT2. Le furosémide soulage les symptômes sans bénéfice pronostique ; la digoxine est réservée à des cas particuliers.",
    cross_validated: true,
    created_at: now,
  },
];

const annalesQcms: Qcm[] = [
  {
    id: "qa1",
    course_id: "demo-annales",
    user_id: "demo",
    question: "Concernant le plexus brachial, quelles propositions sont exactes ?",
    options: [
      "Il naît des racines C5 à T1",
      "Il chemine dans l'aisselle autour de l'artère axillaire",
      "Il innerve uniquement les muscles de la main",
      "Une lésion du nerf radial donne une « main tombante »",
    ],
    correct_indices: [0, 1, 3],
    explanation:
      "Le plexus brachial (C5-T1) innerve tout le membre supérieur, pas seulement la main. La paralysie radiale entraîne l'impossibilité d'extension du poignet (« main tombante »).",
    cross_validated: true,
    created_at: now,
  },
  {
    id: "qa2",
    course_id: "demo-annales",
    user_id: "demo",
    question: "Le syndrome du canal carpien touche :",
    options: [
      "Le nerf ulnaire",
      "Le nerf médian",
      "Le territoire des 3 premiers doigts",
      "Le territoire du 5e doigt",
    ],
    correct_indices: [1, 2],
    explanation:
      "Compression du nerf médian dans le canal carpien : paresthésies des 3 premiers doigts et de la moitié radiale du 4e. Le 5e doigt (ulnaire) est épargné.",
    cross_validated: true,
    created_at: now,
  },
];

const cardioSources: WebSource[] = [
  {
    id: "s1",
    course_id: "demo-course",
    user_id: "demo",
    title: "HAS — Prise en charge de l'insuffisance cardiaque",
    url: "https://www.has-sante.fr/jcms/p_3164880/fr/insuffisance-cardiaque",
    snippet:
      "Recommandations officielles françaises : diagnostic, classification, traitement médicamenteux et suivi.",
    created_at: now,
  },
  {
    id: "s2",
    course_id: "demo-course",
    user_id: "demo",
    title: "ESC Guidelines 2021 — Heart Failure",
    url: "https://academic.oup.com/eurheartj/article/42/36/3599/6358045",
    snippet:
      "Référence européenne sur l'IC : définitions des phénotypes (HFrEF, HFmrEF, HFpEF) et les 4 piliers thérapeutiques.",
    created_at: now,
  },
  {
    id: "s3",
    course_id: "demo-course",
    user_id: "demo",
    title: "Collège des Enseignants de Cardiologie — UE Insuffisance cardiaque",
    url: null,
    snippet:
      "Chapitre du référentiel de 2e cycle (DFGSM/DFASM) : l'item exact tombable au concours. Cherche « Collège cardiologie insuffisance cardiaque PDF ».",
    created_at: now,
  },
];

const annalesSources: WebSource[] = [
  {
    id: "sa1",
    course_id: "demo-annales",
    user_id: "demo",
    title: "Collège des Anatomistes — Membre supérieur (référentiel R2C)",
    url: null,
    snippet:
      "Les items d'anatomie du membre supérieur du référentiel de 1re année, fréquents aux concours PASS/LAS.",
    created_at: now,
  },
];

export const demoFlashcardsByCourse: Record<string, Flashcard[]> = {
  "demo-course": cardioFlashcards,
  "demo-annales": annalesFlashcards,
};

export const demoQcmsByCourse: Record<string, Qcm[]> = {
  "demo-course": cardioQcms,
  "demo-annales": annalesQcms,
};

export const demoSourcesByCourse: Record<string, WebSource[]> = {
  "demo-course": cardioSources,
  "demo-annales": annalesSources,
};

export function demoCounts() {
  const counts = new Map<string, { cards: number; qcms: number }>();
  for (const c of demoCourses) {
    counts.set(c.id, {
      cards: demoFlashcardsByCourse[c.id]?.length ?? 0,
      qcms: demoQcmsByCourse[c.id]?.length ?? 0,
    });
  }
  return counts;
}
