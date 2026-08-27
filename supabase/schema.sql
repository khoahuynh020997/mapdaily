-- Chạy trong Supabase Dashboard → SQL Editor → New query → Run
-- Project: itwsbfhacdfayrlbbaqt

create extension if not exists "pgcrypto";

create table if not exists public.districts (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.agents (
  id text primary key,
  district text not null,
  name text not null,
  owner text default '',
  phone text default '',
  address text default '',
  map_query text default '',
  note text default '',
  target_sales numeric not null default 0,
  daily_sales jsonb not null default '{}'::jsonb,
  image text default '',
  farmers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists agents_district_idx on public.agents (district);
create index if not exists agents_name_idx on public.agents (name);

alter table public.districts enable row level security;
alter table public.agents enable row level security;

drop policy if exists "districts_anon_all" on public.districts;
create policy "districts_anon_all"
  on public.districts for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists "agents_anon_all" on public.agents;
create policy "agents_anon_all"
  on public.agents for all
  to anon, authenticated
  using (true) with check (true);

grant select, insert, update, delete on public.districts to anon, authenticated;
grant select, insert, update, delete on public.agents to anon, authenticated;

-- ========== STORAGE: ảnh đại lý & nông dân ==========
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'images',
  'images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "images_public_read" on storage.objects;
create policy "images_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'images');

drop policy if exists "images_anon_insert" on storage.objects;
create policy "images_anon_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'images');

drop policy if exists "images_anon_update" on storage.objects;
create policy "images_anon_update"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'images');

drop policy if exists "images_anon_delete" on storage.objects;
create policy "images_anon_delete"
  on storage.objects for delete
  to anon, authenticated
  using (bucket_id = 'images');
