-- ============================================
-- MedCards — Migration : chapitres
-- À exécuter dans le SQL Editor de Supabase si la base
-- a été créée avec la première version de schema.sql
-- ============================================

-- 1. Table des chapitres (frise chronologique)
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  order_index int not null,
  start_chunk int not null,
  end_chunk int not null,
  key_points jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.chapters enable row level security;

create policy "chapters: owner all" on public.chapters
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. Portée chapitre sur le contenu généré
alter table public.flashcards
  add column if not exists chapter_id uuid references public.chapters(id) on delete cascade;
alter table public.qcms
  add column if not exists chapter_id uuid references public.chapters(id) on delete cascade;
alter table public.summaries
  add column if not exists chapter_id uuid references public.chapters(id) on delete cascade;

-- 3. Une fiche par (cours, chapitre) au lieu d'une par cours
alter table public.summaries drop constraint if exists summaries_course_id_key;

create unique index if not exists summaries_course_chapter_key
  on public.summaries (course_id, coalesce(chapter_id, '00000000-0000-0000-0000-000000000000'::uuid));
