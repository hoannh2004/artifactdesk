-- The library form sends artifacts as base64 of {"title", "description", "html"}, as agents already do:
-- the firewall in front of the backend answers 403 to a request body that shows HTML.
-- Both functions run as the signed-in member, so the same policies, grants and limits apply.
grant execute on function private.agent_draft(text) to authenticated;

create function public.create_artifact_draft(draft text, new_group uuid) returns void
  language sql set search_path = '' as $$
  insert into public.artifacts (group_id, title, description, html)
    select new_group, content->>'title', coalesce(content->>'description', ''), content->>'html'
    from (select private.agent_draft(draft) as content) decoded;
$$;

-- Like save_artifact: false when someone else saved the artifact since `expected` was read.
create function public.save_artifact_draft(target uuid, expected uuid, draft text, new_group uuid) returns boolean
  language sql set search_path = '' as $$
  select public.save_artifact(target, expected, content->>'title', coalesce(content->>'description', ''), content->>'html', new_group)
    from (select private.agent_draft(draft) as content) decoded;
$$;

revoke all on function public.create_artifact_draft(text, uuid) from public;
revoke all on function public.save_artifact_draft(uuid, uuid, text, uuid) from public;
grant execute on function public.create_artifact_draft(text, uuid) to authenticated;
grant execute on function public.save_artifact_draft(uuid, uuid, text, uuid) to authenticated;
