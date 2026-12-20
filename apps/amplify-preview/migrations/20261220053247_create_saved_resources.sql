create table public.saved_resources (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  url text not null check (char_length(url) <= 2048 and url ~ '^https://[^[:space:]]+$')
);

create index saved_resources_owner_idx on public.saved_resources (owner_id);
alter table public.saved_resources enable row level security;

create policy saved_resources_read_own on public.saved_resources
  for select to authenticated using ((select auth.uid()) = owner_id);

create policy saved_resources_add_own on public.saved_resources
  for insert to authenticated with check ((select auth.uid()) = owner_id);

grant select (id, title, url), insert (title, url) on public.saved_resources to authenticated;
