-- Tabel resep dari user ThinkCook.
-- Jalankan sekali di Supabase Dashboard > SQL Editor > Run.

create table if not exists public.user_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null default '',
  title text not null,
  category text not null default 'Resep Saya',
  ingredients text not null,
  instructions text not null,
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.user_recipes enable row level security;

-- Semua user login boleh membaca resep semua orang.
drop policy if exists "user_recipes_select_all" on public.user_recipes;
create policy "user_recipes_select_all"
  on public.user_recipes for select
  to authenticated
  using (true);

-- User hanya boleh menambah resep atas namanya sendiri.
drop policy if exists "user_recipes_insert_own" on public.user_recipes;
create policy "user_recipes_insert_own"
  on public.user_recipes for insert
  to authenticated
  with check (auth.uid() = user_id);

-- User hanya boleh menghapus resepnya sendiri.
drop policy if exists "user_recipes_delete_own" on public.user_recipes;
create policy "user_recipes_delete_own"
  on public.user_recipes for delete
  to authenticated
  using (auth.uid() = user_id);

-- User hanya boleh mengedit resepnya sendiri.
drop policy if exists "user_recipes_update_own" on public.user_recipes;
create policy "user_recipes_update_own"
  on public.user_recipes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Kalau tabelnya sudah terlanjur dibuat sebelum ada foto:
alter table public.user_recipes add column if not exists image_url text;
