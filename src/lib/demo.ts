import { cookies } from "next/headers";
import { DEMO_COOKIE } from "@/lib/demo-constants";
import type { Chapter, Course, Flashcard, Folder, Qcm, Summary } from "@/lib/types";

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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
    user_id: "demo",
    question: "Quel est le seuil de FEVG définissant l'IC à FEVG altérée (ICrEF) ?",
    answer: "FEVG ≤ 40 % (HFrEF). Entre 41 et 49 % on parle d'IC à FEVG modérément réduite (HFmrEF), et ≥ 50 % d'IC à FEVG préservée (HFpEF).",
    cross_validated: false,
    created_at: now,
  },
  {
    id: "f4",
    course_id: "demo-course",
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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
    chapter_id: null,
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

const cardioSummary: Summary = {
  id: "sum1",
  course_id: "demo-course",
  chapter_id: null,
  user_id: "demo",
  intro:
    "L'insuffisance cardiaque (IC) est l'incapacité du cœur à assurer un débit adapté aux besoins de l'organisme. C'est l'un des items les plus rentables du concours : la classification par la FEVG et les 4 piliers thérapeutiques structurent tout le chapitre.",
  sections: [
    {
      heading: "Définition et physiopathologie",
      content:
        "L'IC est définie par l'incapacité du cœur à fournir un débit cardiaque suffisant, ou à n'y parvenir qu'au prix d'une élévation des pressions de remplissage. On distingue l'IC gauche (stase pulmonaire : dyspnée) de l'IC droite (stase veineuse systémique : œdèmes, turgescence jugulaire). La réponse neuro-hormonale (système rénine-angiotensine-aldostérone, sympathique) aggrave le remodelage ventriculaire — c'est la cible des traitements de fond.",
      key_points: [
        "IC = débit insuffisant ou pressions de remplissage élevées",
        "Gauche → poumons ; droite → stase systémique",
        "L'activation SRAA/sympathique aggrave le remodelage",
      ],
    },
    {
      heading: "Classification par la FEVG",
      content:
        "La fraction d'éjection ventriculaire gauche classe l'IC en trois phénotypes : FEVG ≤ 40 % = IC à FEVG altérée (ICrEF/HFrEF), 41-49 % = FEVG modérément réduite (HFmrEF), ≥ 50 % = FEVG préservée (HFpEF). Cette classification guide le traitement : les preuves pronostiques concernent surtout l'ICrEF.",
      key_points: [
        "≤ 40 % = HFrEF · 41-49 % = HFmrEF · ≥ 50 % = HFpEF",
        "Les traitements de référence ont leurs preuves dans l'HFrEF",
      ],
    },
    {
      heading: "Diagnostic : clinique + BNP + échographie",
      content:
        "La dyspnée d'effort, l'orthopnée et les DPN orientent cliniquement. Le BNP ou NT-proBNP a une forte valeur prédictive négative : un BNP normal rend l'IC improbable. L'échographie cardiaque confirme, mesure la FEVG et cherche la cause (valvulopathie, séquelle d'IDM…). La sévérité se cote par la classification NYHA (I : aucune limitation → IV : symptômes au repos).",
      key_points: [
        "BNP normal → IC très improbable (VPN élevée)",
        "Échographie = examen clé (FEVG + cause)",
        "NYHA I→IV cote la sévérité fonctionnelle",
      ],
    },
    {
      heading: "Traitement : les 4 piliers de l'ICrEF",
      content:
        "Quatre classes ont démontré un bénéfice pronostique dans l'IC à FEVG altérée : IEC ou ARNI (sacubitril-valsartan), bêta-bloquants, antagonistes des récepteurs minéralocorticoïdes (spironolactone), inhibiteurs de SGLT2 (dapagliflozine, empagliflozine). Le furosémide soulage les symptômes congestifs mais n'a aucun bénéfice pronostique — nuance classique au concours.",
      key_points: [
        "4 piliers pronostiques : ARNI/IEC + BB + ARM + iSGLT2",
        "Furosémide = symptomatique uniquement",
      ],
    },
  ],
  must_remember: [
    "FEVG ≤ 40 % définit l'ICrEF, ≥ 50 % l'ICpEF — seuil tombable au concours.",
    "BNP/NT-proBNP normal exclut pratiquement le diagnostic.",
    "NYHA IV = symptômes au repos ; NYHA II = efforts importants.",
    "Les 4 piliers pronostiques : ARNI/IEC, bêta-bloquant, ARM, iSGLT2.",
    "Le furosémide soulage mais ne prolonge pas la survie.",
  ],
  created_at: now,
};

const annalesSummary: Summary = {
  id: "sum2",
  course_id: "demo-annales",
  chapter_id: null,
  user_id: "demo",
  intro:
    "L'anatomie du membre supérieur est un classique des annales PASS : le plexus brachial, le canal carpien et les rapports vasculo-nerveux concentrent l'essentiel des questions.",
  sections: [
    {
      heading: "Plexus brachial : l'origine de toute l'innervation",
      content:
        "Le plexus brachial naît des racines C5 à T1 et chemine dans l'aisselle autour de l'artère axillaire. Il donne les trois nerfs majeurs du membre : le nerf médian, le nerf ulnaire (cubital) et le nerf radial. Une lésion du nerf radial entraîne l'impossibilité d'extension du poignet — la « main tombante » caractéristique.",
      key_points: [
        "Racines C5-T1, trajet axillaire",
        "3 nerfs majeurs : médian, ulnaire, radial",
        "Lésion radiale = main tombante",
      ],
    },
    {
      heading: "Canal carpien et nerf médian",
      content:
        "Le canal carpien contient les 9 tendons fléchisseurs (4 FDS, 4 FDP, 1 FPL) et le nerf médian. Sa compression donne le syndrome du canal carpien : paresthésies des 3 premiers doigts et de la moitié radiale du 4e. Le 5e doigt, innervé par le nerf ulnaire, est épargné — distinction tombable.",
      key_points: [
        "9 tendons + nerf médian",
        "Paresthésies doigts I-III + moitié radiale du IV",
        "Le 5e doigt (ulnaire) est épargné",
      ],
    },
    {
      heading: "Vascularisation : le trajet axillaire → brachial",
      content:
        "L'artère axillaire devient artère brachiale au bras, puis se divise au coude en artères radiale et ulnaire. Les rapports artère-nerfs du plexus à l'aisselle expliquent les atteintes combinées en cas de traumatisme de l'aisselle.",
      key_points: [
        "Axillaire → brachiale → radiale + ulnaire",
        "Rapports étroits avec le plexus à l'aisselle",
      ],
    },
  ],
  must_remember: [
    "Plexus brachial = racines C5 à T1.",
    "Canal carpien = 9 tendons fléchisseurs + nerf médian.",
    "Syndrome du canal carpien : le 5e doigt est épargné.",
    "Lésion du nerf radial = main tombante (perte d'extension du poignet).",
  ],
  created_at: now,
};

export const demoFlashcardsByCourse: Record<string, Flashcard[]> = {
  "demo-course": cardioFlashcards,
  "demo-annales": annalesFlashcards,
};

export const demoQcmsByCourse: Record<string, Qcm[]> = {
  "demo-course": cardioQcms,
  "demo-annales": annalesQcms,
};

export const demoSummariesByCourse: Record<string, Summary> = {
  "demo-course": cardioSummary,
  "demo-annales": annalesSummary,
};

export const demoChaptersByCourse: Record<string, Chapter[]> = {
  "demo-course": [
    {
      id: "ch1",
      course_id: "demo-course",
      user_id: "demo",
      title: "Définition et physiopathologie",
      order_index: 0,
      start_chunk: 0,
      end_chunk: 0,
      key_points: [
        "IC = débit insuffisant ou pressions de remplissage élevées",
        "Gauche → stase pulmonaire ; droite → stase systémique",
        "L'activation SRAA/sympathique aggrave le remodelage",
      ],
      created_at: now,
    },
    {
      id: "ch2",
      course_id: "demo-course",
      user_id: "demo",
      title: "Diagnostic et classification",
      order_index: 1,
      start_chunk: 1,
      end_chunk: 1,
      key_points: [
        "BNP normal → IC très improbable",
        "Échographie = examen clé (FEVG + cause)",
        "FEVG ≤ 40 % = HFrEF · ≥ 50 % = HFpEF",
        "NYHA I→IV cote la sévérité",
      ],
      created_at: now,
    },
    {
      id: "ch3",
      course_id: "demo-course",
      user_id: "demo",
      title: "Traitement",
      order_index: 2,
      start_chunk: 2,
      end_chunk: 2,
      key_points: [
        "4 piliers pronostiques : ARNI/IEC + BB + ARM + iSGLT2",
        "Furosémide = symptomatique uniquement",
      ],
      created_at: now,
    },
  ],
  "demo-annales": [
    {
      id: "ch4",
      course_id: "demo-annales",
      user_id: "demo",
      title: "Plexus brachial et nerfs",
      order_index: 0,
      start_chunk: 0,
      end_chunk: 0,
      key_points: [
        "Racines C5-T1, trajet axillaire",
        "3 nerfs majeurs : médian, ulnaire, radial",
      ],
      created_at: now,
    },
    {
      id: "ch5",
      course_id: "demo-annales",
      user_id: "demo",
      title: "Canal carpien et vascularisation",
      order_index: 1,
      start_chunk: 1,
      end_chunk: 1,
      key_points: [
        "Canal carpien = 9 tendons + nerf médian",
        "Le 5e doigt (ulnaire) est épargné",
      ],
      created_at: now,
    },
  ],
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
