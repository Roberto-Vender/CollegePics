create extension if not exists pgcrypto;

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  year text not null check (
    year in ('First Year', 'Second Year', 'Third Year', 'Fourth Year')
  ),
  storage_path text not null unique,
  caption text not null default '',
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists photos_year_created_at_idx
  on public.photos (year, created_at desc);

create table if not exists public.photo_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

insert into public.photo_admins (user_id)
values ('e908686f-ecb9-4150-836b-b34bf62d290b')
on conflict do nothing;

alter table public.photo_admins enable row level security;
revoke all on public.photo_admins from public, anon, authenticated;
grant select on public.photo_admins to authenticated;

drop policy if exists "Users can check their own admin status" on public.photo_admins;
create policy "Users can check their own admin status"
  on public.photo_admins for select
  to authenticated
  using (user_id = auth.uid());

alter table public.photos enable row level security;

revoke all on public.photos from public, anon, authenticated;
grant select, insert, delete on public.photos to authenticated;

drop policy if exists "Anyone can view photos" on public.photos;
drop policy if exists "Signed-in users can view photos" on public.photos;
create policy "Signed-in users can view photos"
  on public.photos for select
  to authenticated
  using (true);

drop policy if exists "Uploaders can add their photos" on public.photos;
create policy "Uploaders can add their photos"
  on public.photos for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Uploaders can remove their photos" on public.photos;
drop policy if exists "Admins can delete photos" on public.photos;
create policy "Admins can delete photos"
  on public.photos for delete
  to authenticated
  using (
    exists (
      select 1
      from public.photo_admins
      where user_id = auth.uid()
    )
  );

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'college-photos',
  'college-photos',
  false,
  15728640,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view college photos" on storage.objects;
drop policy if exists "Signed-in users can view college photos" on storage.objects;
create policy "Signed-in users can view college photos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'college-photos');

drop policy if exists "Uploaders can add their own files" on storage.objects;
create policy "Uploaders can add their own files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'college-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Uploaders can remove their own files" on storage.objects;
drop policy if exists "Admins can remove college photos" on storage.objects;
create policy "Admins can remove college photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'college-photos'
    and exists (
      select 1
      from public.photo_admins
      where user_id = auth.uid()
    )
  );
