-- À exécuter une fois dans Supabase : SQL Editor > New query > coller > Run.
-- Une ligne par utilisateur, contenant toutes ses données (profil, objectif, séances, repas, pesées).

create table if not exists public.app_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

-- Chaque utilisateur ne peut lire et modifier QUE ses propres données.
drop policy if exists "lecture de ses données" on public.app_state;
create policy "lecture de ses données" on public.app_state
  for select using (auth.uid() = user_id);

drop policy if exists "création de ses données" on public.app_state;
create policy "création de ses données" on public.app_state
  for insert with check (auth.uid() = user_id);

drop policy if exists "modification de ses données" on public.app_state;
create policy "modification de ses données" on public.app_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "suppression de ses données" on public.app_state;
create policy "suppression de ses données" on public.app_state
  for delete using (auth.uid() = user_id);
