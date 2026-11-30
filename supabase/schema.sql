-- ============================================
-- MedCards — Schéma Supabase
-- À exécuter dans le SQL Editor de Supabase
-- ============================================

-- Dossiers pour ranger les cours (ex: "Cardio" regroupe le cours de cette
-- année ET les annales des années précédentes du même sujet)
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- Table des cours (PDF uploadés + texte extrait)
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  year text,                    -- ex: "2023-2024", "PASS 2022"
  source text,                  -- précision libre (prof, fac...)
  category text not null default 'perso'
    check (category in ('perso', 'annales')),  -- badge 'perso' / 'annales'
  folder_id uuid references public.folders(id) on delete set null,
  file_path text,               -- chemin dans le bucket Storage "pdfs"
  content text,                 -- texte extrait du PDF
  created_at timestamptz not null default now()
);

-- Chapitres détectés par l'IA (frise chronologique du cours)
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  order_index int not null,         -- position dans le cours (frise)
  start_chunk int not null,         -- plage de morceaux de texte (chunks de ~18k car.)
  end_chunk int not null,
  key_points jsonb not null,        -- ["point clé", ...]
  created_at timestamptz not null default now()
);

-- Flashcards générées (chapter_id null = portée "tout le cours")
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  question text not null,
  answer text not null,
  cross_validated boolean not null default false,  -- validée par un 2e modèle
  created_at timestamptz not null default now()
);

-- QCM générés (chapter_id null = portée "tout le cours")
create table if not exists public.qcms (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  question text not null,
  options jsonb not null,           -- ["choix A", "choix B", ...]
  correct_indices jsonb not null,   -- [0, 2] (index des bonnes réponses)
  explanation text,
  cross_validated boolean not null default false,
  created_at timestamptz not null default now()
);

-- Fiche de synthèse Pareto : une par cours OU par chapitre (chapter_id null = globale)
create table if not exists public.summaries (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  intro text not null,              -- 2-3 phrases de contexte
  sections jsonb not null,          -- [{"heading","content","key_points":[...]}]
  must_remember jsonb not null,     -- ["l'absolu à retenir", ...]
  created_at timestamptz not null default now()
);

create unique index if not exists summaries_course_chapter_key
  on public.summaries (course_id, coalesce(chapter_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- ============================================
-- Row Level Security : chacun ne voit que ses données
-- ============================================

alter table public.courses enable row level security;
alter table public.folders enable row level security;
alter table public.flashcards enable row level security;
alter table public.qcms enable row level security;
alter table public.summaries enable row level security;
alter table public.chapters enable row level security;

create policy "folders: owner all" on public.folders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "courses: owner all" on public.courses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "flashcards: owner all" on public.flashcards
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "qcms: owner all" on public.qcms
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "summaries: owner all" on public.summaries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "chapters: owner all" on public.chapters
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================
-- Bucket Storage pour les PDF (privé)
-- ============================================

insert into storage.buckets (id, name, public)
values ('pdfs', 'pdfs', false)
on conflict (id) do nothing;

create policy "pdfs: owner read" on storage.objects
  for select using (
    bucket_id = 'pdfs' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "pdfs: owner insert" on storage.objects
  for insert with check (
    bucket_id = 'pdfs' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "pdfs: owner delete" on storage.objects
  for delete using (
    bucket_id = 'pdfs' and auth.uid()::text = (storage.foldername(name))[1]
  );
