# MedCards

Transforme tes cours de médecine (PDF) en **flashcards** et **QCM** générés par IA, avec **validation croisée multi-modèles** et recherche de **sources web** pour approfondir.

- **Stack** : Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- **Backend** : Supabase (auth e-mail, Postgres, Storage pour les PDF)
- **IA** : OpenRouter — modèles gratuits, un modèle génère, un second vérifie
- **Design** : style Apple « glass », mobile-first

## Fonctionnalités

- Compte utilisateur (e-mail + mot de passe), données isolées par RLS
- **Dossiers** pour ranger les cours par sujet (ex. « Cardio » regroupe le cours
  de l'année + les annales des années précédentes) : glisser-déposer sur desktop,
  menu « Déplacer vers » au tactile
- **Barre de recherche** sur le titre, l'année, l'origine
- Upload de PDF (cours perso, annales) avec extraction du texte dans le navigateur (pdf.js — rien ne transite en clair par le serveur)
- Génération de flashcards et QCM depuis le texte du cours
- **Validation croisée** : un 2ᵉ modèle relit et corrige chaque carte (badge « Validée par 2 IA »)
- Recherche de sources fiables (HAS, OMS, manuels…) via le plugin web search d'OpenRouter
- Mode révision : cartes à retourner (flip), QCM corrigés avec explications et score
- Fallback automatique entre plusieurs modèles gratuits si l'un est indisponible

## Installation locale

```bash
npm install
cp .env.local.example .env.local   # puis remplir les valeurs
npm run dev
```

> **Note Windows/Kimi** : les scripts `dev`/`build` utilisent `--webpack` car le
> `node` du PATH local est un shim que Turbopack ne sait pas relancer.
> Sur Vercel ou une machine avec un Node standard, tu peux retirer ce flag
> pour profiter de Turbopack.

## Configuration Supabase (5 min)

1. Crée un projet gratuit sur [supabase.com](https://supabase.com)
2. **SQL Editor** → colle le contenu de `supabase/schema.sql` → Run
   (crée les tables, les politiques RLS et le bucket `pdfs`)
3. **Settings > API** → copie `Project URL` et `anon public key`
4. Pour un usage perso simple : **Authentication > Sign In / Providers** →
   désactive « Confirm email » (sinon il faut vérifier l'e-mail à l'inscription)

## Configuration OpenRouter (2 min)

1. Crée une clé sur [openrouter.ai/keys](https://openrouter.ai/keys) (gratuit)
2. Mets-la dans `OPENROUTER_API_KEY`
3. Les modèles par défaut sont des `:free`. Ils changent régulièrement :
   vérifie les IDs sur [openrouter.ai/models](https://openrouter.ai/models?q=free)
   et ajuste si besoin via les variables optionnelles
   `OPENROUTER_GENERATOR_MODELS` et `OPENROUTER_VALIDATOR_MODELS`
   (listes séparées par des virgules, essayées dans l'ordre).

> La recherche de sources utilise le plugin `web` d'OpenRouter
> (facturé quelques centimes par recherche sur les comptes payants,
> gratuit ou indisponible selon les modèles `:free` — le reste de l'app
> fonctionne sans).

## Déploiement Vercel

1. Pousse ce dossier sur GitHub (`git init` déjà fait)
2. Sur [vercel.com](https://vercel.com) : **Add New > Project** → importe le repo
3. Dans **Environment Variables**, ajoute :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENROUTER_API_KEY`
4. Deploy. C'est tout — les routes API serverless sont détectées automatiquement
   (`maxDuration = 60` déjà configuré pour laisser le temps aux 2 appels IA).

## Structure

```
src/
  app/
    page.tsx              # redirection / écran de config
    login/                # connexion + création de compte
    dashboard/            # liste des cours
    courses/new/          # upload PDF + extraction (pdf.js)
    courses/[id]/         # détail : génération IA, sources, aperçu
    study/[courseId]/     # révision : flashcards flip + QCM
    api/generate/         # génération + validation croisée multi-IA
    api/sources/          # recherche de sources web
  lib/
    openrouter.ts         # client OpenRouter avec fallback multi-modèles
    prompts.ts            # prompts génération / validation / sources
    supabase/             # clients browser + server
  components/             # UI (cartes verre, session de révision…)
proxy.ts                  # refresh de session + protection des routes
supabase/schema.sql       # tables + RLS + bucket Storage
```

## Limites connues

- Les PDF **scannés** (images) ne sont pas pris en charge : l'extraction texte
  renverra une erreur explicite. (Une passe OCR pourrait être ajoutée.)
- Le texte envoyé à l'IA est limité à ~40 000 caractères par génération
  (les très gros polycopiés sont tronqués proprement à la fin d'une phrase).
