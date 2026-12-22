-- Members create HTML artifacts and share them in groups, with the rules of the Docker vault:
-- an artifact is seen by its creator and, when it is in a group, by the group's members.
-- Its creator and the group owner may edit or delete it; only its creator moves it to another group.

create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.artifact_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user" (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create index artifact_groups_owner_idx on public.artifact_groups (owner_id);

create table public.artifact_group_members (
  group_id uuid not null references public.artifact_groups (id) on delete cascade,
  member_id text not null references auth."user" (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (group_id, member_id)
);
create index artifact_group_members_member_idx on public.artifact_group_members (member_id);

create table public.artifacts (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user" (id) on delete cascade,
  -- Deleting a group gives its artifacts back to the people who made them.
  group_id uuid references public.artifact_groups (id) on delete set null,
  title text not null check (title = btrim(title) and char_length(title) between 1 and 160),
  description text not null default '' check (char_length(description) <= 800),
  html text not null check (btrim(html) <> '' and octet_length(html) <= 2097152),
  -- Changes on every save, so an edit started from an older version is refused.
  version uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index artifacts_owner_idx on public.artifacts (owner_id);
create index artifacts_group_idx on public.artifacts (group_id);

alter table public.artifact_groups enable row level security;
alter table public.artifact_group_members enable row level security;
alter table public.artifacts enable row level security;

-- Policies call these instead of reading the tables themselves, which would recurse through their policies.
create function private.in_group(target uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.artifact_group_members m where m.group_id = target and m.member_id = (select auth.uid())
  );
$$;

create function private.group_owner(target uuid) returns text
  language sql stable security definer set search_path = '' as $$
  select g.owner_id from public.artifact_groups g where g.id = target;
$$;

create function private.artifact_count() returns bigint
  language sql stable security definer set search_path = '' as $$
  select count(*) from public.artifacts a where a.owner_id = (select auth.uid());
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

create function private.add_group_owner() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.artifact_group_members (group_id, member_id) values (new.id, new.owner_id);
  return null;
end;
$$;
revoke all on function private.add_group_owner() from public;

create trigger artifact_groups_add_owner after insert on public.artifact_groups
  for each row execute function private.add_group_owner();

create function private.stamp_artifact() returns trigger
  language plpgsql set search_path = '' as $$
begin
  -- A group owner may edit someone else's artifact or take it out of the group, but not move it elsewhere.
  if new.group_id is distinct from old.group_id and new.group_id is not null
    and old.owner_id is distinct from (select auth.uid()) then
    raise exception 'Only the creator can move an artifact to another group' using errcode = '42501';
  end if;
  new.version := gen_random_uuid();
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.stamp_artifact() from public;

create trigger artifacts_stamp before update on public.artifacts
  for each row execute function private.stamp_artifact();

-- The owner may always read a group they created, even before the trigger above adds them to it.
create policy artifact_groups_read on public.artifact_groups for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.in_group(id)));
create policy artifact_groups_create on public.artifact_groups for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy artifact_groups_delete on public.artifact_groups for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy artifact_group_members_read on public.artifact_group_members for select to authenticated
  using ((select private.in_group(group_id)));
-- Members leave on their own; the owner removes anyone but themselves.
create policy artifact_group_members_remove on public.artifact_group_members for delete to authenticated
  using (
    member_id <> (select private.group_owner(group_id))
    and (member_id = (select auth.uid()) or (select private.group_owner(group_id)) = (select auth.uid()))
  );

create policy artifacts_read on public.artifacts for select to authenticated
  using (owner_id = (select auth.uid()) or (group_id is not null and (select private.in_group(group_id))));
create policy artifacts_create on public.artifacts for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (group_id is null or (select private.in_group(group_id)))
    and (select private.artifact_count()) < 200
  );
create policy artifacts_delete on public.artifacts for delete to authenticated
  using (owner_id = (select auth.uid()) or (select private.group_owner(group_id)) = (select auth.uid()));

grant select (id, owner_id, name, created_at), insert (name), delete on public.artifact_groups to authenticated;
grant select (group_id, member_id, added_at), delete on public.artifact_group_members to authenticated;
grant select (id, owner_id, group_id, title, description, html, version, created_at, updated_at),
  insert (group_id, title, description, html), delete
  on public.artifacts to authenticated;

-- Group owners add people by the email they signed up with. Returns false when no verified account uses it.
create function public.add_artifact_group_member(target uuid, email text) returns boolean
  language plpgsql security definer set search_path = '' as $$
declare
  found text;
begin
  if (select private.group_owner(target)) is distinct from (select auth.uid()) then
    raise exception 'Only the group owner can add members' using errcode = '42501';
  end if;
  select u.id into found from auth."user" u
    where lower(u.email) = lower(btrim(add_artifact_group_member.email)) and u."emailVerified";
  if found is null then
    return false;
  end if;
  insert into public.artifact_group_members (group_id, member_id) values (target, found) on conflict do nothing;
  return true;
end;
$$;

-- The people in each of the caller's groups, with the name and email they signed up with.
create function public.artifact_group_roster() returns table (group_id uuid, member_id text, name text, email text)
  language sql stable security definer set search_path = '' as $$
  select m.group_id, u.id, u.name, u.email
  from public.artifact_group_members m join auth."user" u on u.id = m.member_id
  where exists (
    select 1 from public.artifact_group_members mine where mine.group_id = m.group_id and mine.member_id = (select auth.uid())
  )
  order by lower(u.name), lower(u.email);
$$;

-- Saves an edit only if nobody saved the artifact since `expected` was read, and says whether it did.
-- Edits go through here rather than a row policy, because a group owner who takes someone else's
-- artifact out of the group can no longer see the row they saved.
create function public.save_artifact(target uuid, expected uuid, new_title text, new_description text, new_html text, new_group uuid)
  returns boolean language plpgsql security definer set search_path = '' as $$
declare
  me text := (select auth.uid());
  existing public.artifacts%rowtype;
  changed integer;
begin
  select * into existing from public.artifacts a where a.id = target for update;
  if not found or not (existing.owner_id = me or (existing.group_id is not null and private.in_group(existing.group_id))) then
    return false;
  end if;
  if existing.owner_id <> me and (existing.group_id is null or private.group_owner(existing.group_id) is distinct from me) then
    raise exception 'Only the creator or the group owner can edit this artifact' using errcode = '42501';
  end if;
  if new_group is not null and (
    -- Someone who left a group can no longer change what it sees, only take their artifact out of it.
    (existing.owner_id = me and not private.in_group(new_group))
    or (existing.owner_id <> me and new_group is distinct from existing.group_id)
  ) then
    raise exception 'Not allowed to put this artifact in that group' using errcode = '42501';
  end if;
  update public.artifacts
    set title = new_title, description = new_description, html = new_html, group_id = new_group
    where id = target and version = expected;
  get diagnostics changed = row_count;
  return changed = 1;
end;
$$;

create function public.delete_artifact(target uuid, expected uuid) returns boolean
  language plpgsql set search_path = '' as $$
declare
  changed integer;
begin
  delete from public.artifacts where id = target and version = expected;
  get diagnostics changed = row_count;
  return changed = 1;
end;
$$;

revoke all on function public.add_artifact_group_member(uuid, text) from public;
revoke all on function public.artifact_group_roster() from public;
revoke all on function public.save_artifact(uuid, uuid, text, text, text, uuid) from public;
revoke all on function public.delete_artifact(uuid, uuid) from public;
grant execute on function public.add_artifact_group_member(uuid, text) to authenticated;
grant execute on function public.artifact_group_roster() to authenticated;
grant execute on function public.save_artifact(uuid, uuid, text, text, text, uuid) to authenticated;
grant execute on function public.delete_artifact(uuid, uuid) to authenticated;
