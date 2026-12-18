-- Ultra AI Team Manager: private per-user workspace sync.
-- Run this migration in the Supabase SQL Editor for your own project.
-- The browser must use a publishable key only. Never use service_role/secret keys here.

create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  revision bigint not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now(),
  constraint user_workspaces_payload_is_object check (jsonb_typeof(payload) = 'object')
);

alter table public.user_workspaces enable row level security;

drop policy if exists user_workspaces_select_own on public.user_workspaces;
create policy user_workspaces_select_own
  on public.user_workspaces for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists user_workspaces_insert_own on public.user_workspaces;
create policy user_workspaces_insert_own
  on public.user_workspaces for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists user_workspaces_update_own on public.user_workspaces;
create policy user_workspaces_update_own
  on public.user_workspaces for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.user_workspaces from anon;
revoke all on public.user_workspaces from authenticated;
grant select, insert, update on public.user_workspaces to authenticated;

create or replace function public.sync_my_workspace(
  p_payload jsonb,
  p_expected_revision bigint
)
returns table (revision bigint, updated_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_revision bigint;
  v_updated_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_payload is null or jsonb_typeof(p_payload) is distinct from 'object' then
    raise exception 'Workspace payload must be a JSON object' using errcode = '22023';
  end if;

  if octet_length(p_payload::text) > 5242880 then
    raise exception 'Workspace payload exceeds the 5 MB sync limit' using errcode = '22001';
  end if;

  if p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'Expected revision must be zero or greater' using errcode = '22023';
  end if;

  if p_expected_revision = 0 then
    insert into public.user_workspaces(user_id, payload, revision, updated_at)
    values (auth.uid(), p_payload, 1, now())
    on conflict (user_id) do nothing
    returning user_workspaces.revision, user_workspaces.updated_at
      into v_revision, v_updated_at;
  else
    update public.user_workspaces as w
      set payload = p_payload,
          revision = w.revision + 1,
          updated_at = now()
      where w.user_id = auth.uid()
        and w.revision = p_expected_revision
    returning w.revision, w.updated_at
      into v_revision, v_updated_at;
  end if;

  -- No returned row means another device created/updated the workspace.
  -- Client must fetch the current version and resolve it explicitly.
  if not found then
    return;
  end if;

  return query select v_revision, v_updated_at;
end;
$$;

revoke all on function public.sync_my_workspace(jsonb, bigint) from public;
revoke all on function public.sync_my_workspace(jsonb, bigint) from anon;
grant execute on function public.sync_my_workspace(jsonb, bigint) to authenticated;

comment on table public.user_workspaces is
  'One private JSON workspace snapshot per authenticated user. RLS restricts rows to auth.uid().';
comment on function public.sync_my_workspace(jsonb, bigint) is
  'Optimistic-concurrency sync. Returns no row on revision conflict; callers must not overwrite blindly.';
