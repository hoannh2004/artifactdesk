-- Members let AI agents read and add artifacts over MCP (api/mcp.js) with a key of their own.
-- A key acts as the member who made it, limited to one group if they chose one, and only a hash is stored.

create table public.agent_keys (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null references auth."user" (id) on delete cascade,
  -- Null means everything the owner can see. Deleting the group deletes its keys, so none of them widens.
  group_id uuid references public.artifact_groups (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  key_hash bytea not null unique,
  can_write boolean not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_used_at timestamptz
);
create index agent_keys_owner_idx on public.agent_keys (owner_id);
create index agent_keys_group_idx on public.agent_keys (group_id);

alter table public.agent_keys enable row level security;
create policy agent_keys_read_own on public.agent_keys for select to authenticated
  using (owner_id = (select auth.uid()));
create policy agent_keys_delete_own on public.agent_keys for delete to authenticated
  using (owner_id = (select auth.uid()));
-- Nobody reads the hash back, and keys are only made by the function below.
grant select (id, owner_id, group_id, name, can_write, created_at, expires_at, last_used_at), delete
  on public.agent_keys to authenticated;

-- Makes a key and returns it. This is the only time it can be read.
create function public.create_agent_key(key_name text, target_group uuid, allow_write boolean, valid_days integer) returns text
  language plpgsql security definer set search_path = '' as $$
declare
  me text := (select auth.uid());
  secret text := 'adk_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if me is null or (target_group is not null and not private.in_group(target_group)) then
    raise exception 'Not allowed to make a key for that group' using errcode = '42501';
  end if;
  if valid_days is null or valid_days not between 1 and 365 then
    raise exception 'A key lasts 1 to 365 days' using errcode = '22023';
  end if;
  if (select count(*) from public.agent_keys k where k.owner_id = me) >= 20 then
    raise exception 'Each account can have 20 keys' using errcode = '54000';
  end if;
  insert into public.agent_keys (owner_id, group_id, name, key_hash, can_write, expires_at)
    values (me, target_group, btrim(key_name), sha256(convert_to(secret, 'UTF8')), allow_write, now() + make_interval(days => valid_days));
  return secret;
end;
$$;
revoke all on function public.create_agent_key(text, uuid, boolean, integer) from public;
grant execute on function public.create_agent_key(text, uuid, boolean, integer) to authenticated;

-- Finds the key and makes auth.uid() its owner until this transaction ends, so the rules, defaults and
-- triggers written for signed-in members hold for agents too. Every agent_* function starts here.
create function private.use_agent_key(secret text) returns public.agent_keys
  language plpgsql security definer set search_path = '' as $$
declare
  found_key public.agent_keys%rowtype;
begin
  select k.* into found_key from public.agent_keys k
    join auth."user" u on u.id = k.owner_id and u."emailVerified"
    where k.key_hash = sha256(convert_to(secret, 'UTF8')) and k.expires_at > now();
  if not found then
    raise exception 'AGENT_KEY_INVALID' using errcode = '28000';
  end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', found_key.owner_id)::text, true);
  if found_key.last_used_at is null or found_key.last_used_at < now() - interval '1 minute' then
    update public.agent_keys set last_used_at = now() where id = found_key.id;
  end if;
  return found_key;
end;
$$;

-- The same rows the artifacts_read policy shows the key's owner, narrowed to the key's group.
create function private.agent_artifacts(allowed_group uuid) returns setof public.artifacts
  language sql stable security definer set search_path = '' as $$
  select a.* from public.artifacts a
  where (allowed_group is null and a.owner_id = (select auth.uid()))
    or (a.group_id is not null and (allowed_group is null or a.group_id = allowed_group) and private.in_group(a.group_id));
$$;
revoke all on function private.use_agent_key(text) from public;
revoke all on function private.agent_artifacts(uuid) from public;

create function public.agent_access(secret text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  k public.agent_keys := private.use_agent_key(secret);
begin
  return jsonb_build_object(
    'key', k.name, 'can_write', k.can_write, 'expires_at', k.expires_at, 'only_group', k.group_id,
    'groups', coalesce((
      select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name) order by g.created_at)
      from public.artifact_groups g
      where (k.group_id is null or g.id = k.group_id) and private.in_group(g.id)
    ), '[]'::jsonb)
  );
end;
$$;

create function public.agent_list_artifacts(secret text, search text, in_group uuid, max_rows integer) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  k public.agent_keys := private.use_agent_key(secret);
begin
  return coalesce((
    select jsonb_agg(to_jsonb(item) order by item.updated_at desc) from (
      select a.id, a.title, a.description, a.group_id, g.name as group_name, u.name as creator,
        a.owner_id = k.owner_id as mine, a.updated_at
      from private.agent_artifacts(k.group_id) a
        left join public.artifact_groups g on g.id = a.group_id
        join auth."user" u on u.id = a.owner_id
      where (agent_list_artifacts.in_group is null or a.group_id = agent_list_artifacts.in_group)
        and (coalesce(search, '') = '' or strpos(lower(a.title || ' ' || a.description), lower(search)) > 0)
      order by a.updated_at desc
      limit least(greatest(coalesce(max_rows, 50), 1), 200)
    ) item
  ), '[]'::jsonb);
end;
$$;

create function public.agent_read_artifact(secret text, target uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  k public.agent_keys := private.use_agent_key(secret);
begin
  return (
    select jsonb_build_object('id', a.id, 'title', a.title, 'description', a.description, 'group_id', a.group_id,
      'version', a.version, 'updated_at', a.updated_at, 'html', a.html)
    from private.agent_artifacts(k.group_id) a where a.id = target
  );
end;
$$;

-- Drafts arrive as base64 of {"title", "description", "html"}: the firewall in front of the backend
-- answers 403 to a request body that shows a <script> tag, which is what most artifacts contain.
create function private.agent_draft(draft text) returns jsonb
  language sql immutable set search_path = '' as $$
  select convert_from(decode(draft, 'base64'), 'UTF8')::jsonb;
$$;
revoke all on function private.agent_draft(text) from public;

create function public.agent_create_artifact(secret text, draft text, target_group uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  k public.agent_keys := private.use_agent_key(secret);
  content jsonb := private.agent_draft(draft);
  destination uuid := coalesce(target_group, k.group_id);
  created public.artifacts%rowtype;
begin
  if not k.can_write then
    raise exception 'AGENT_KEY_READ_ONLY' using errcode = '42501';
  end if;
  if destination is not null and (destination is distinct from coalesce(k.group_id, destination) or not private.in_group(destination)) then
    raise exception 'AGENT_GROUP_DENIED' using errcode = '42501';
  end if;
  if private.artifact_count() >= 200 then
    raise exception 'AGENT_LIMIT' using errcode = '54000';
  end if;
  insert into public.artifacts (owner_id, group_id, title, description, html)
    values (k.owner_id, destination, btrim(content->>'title'), btrim(coalesce(content->>'description', '')), content->>'html')
    returning * into created;
  return jsonb_build_object('id', created.id, 'version', created.version, 'group_id', created.group_id);
end;
$$;

-- Fields the draft leaves out keep their value, and the artifact stays where it is. Returns null when
-- the artifact is gone or was saved by someone else since `expected` was read.
create function public.agent_save_artifact(secret text, target uuid, expected uuid, draft text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  k public.agent_keys := private.use_agent_key(secret);
  content jsonb := private.agent_draft(draft);
  existing public.artifacts%rowtype;
begin
  if not k.can_write then
    raise exception 'AGENT_KEY_READ_ONLY' using errcode = '42501';
  end if;
  select * into existing from private.agent_artifacts(k.group_id) a where a.id = target;
  if not found or not public.save_artifact(target, expected,
    coalesce(btrim(content->>'title'), existing.title), coalesce(btrim(content->>'description'), existing.description),
    coalesce(content->>'html', existing.html), existing.group_id) then
    return null;
  end if;
  return (select jsonb_build_object('id', a.id, 'version', a.version, 'group_id', a.group_id) from public.artifacts a where a.id = target);
end;
$$;

revoke all on function public.agent_access(text) from public;
revoke all on function public.agent_list_artifacts(text, text, uuid, integer) from public;
revoke all on function public.agent_read_artifact(text, uuid) from public;
revoke all on function public.agent_create_artifact(text, text, uuid) from public;
revoke all on function public.agent_save_artifact(text, uuid, uuid, text) from public;
-- The MCP route calls these with the publishable key alone; the agent key inside decides what they do.
grant execute on function public.agent_access(text) to anon;
grant execute on function public.agent_list_artifacts(text, text, uuid, integer) to anon;
grant execute on function public.agent_read_artifact(text, uuid) to anon;
grant execute on function public.agent_create_artifact(text, text, uuid) to anon;
grant execute on function public.agent_save_artifact(text, uuid, uuid, text) to anon;
