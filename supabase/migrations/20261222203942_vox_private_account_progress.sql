-- Apply to the project's Supabase database, never to an unrelated project.
create table if not exists public.vox_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and data->>'version' = '1' and octet_length(data::text) <= 524288),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table public.vox_progress enable row level security;
revoke all on public.vox_progress from anon, authenticated;
grant select on public.vox_progress to authenticated;
create policy "Read own Vox progress" on public.vox_progress for select to authenticated
  using ((select auth.uid()) = user_id);

-- The browser never supplies a user ID to this write function.
-- Writes compare revisions atomically, so a stale phone cannot erase newer work.
create schema if not exists vox_private;
revoke all on schema vox_private from public, anon;
grant usage on schema vox_private to authenticated;

create or replace function vox_private.save_progress(progress_data jsonb, expected_revision bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  saved_revision bigint;
  saved_at timestamptz;
begin
  if owner_id is null then raise exception 'Sign in before saving progress' using errcode = '42501'; end if;
  if expected_revision is null or expected_revision < 0 or expected_revision > 9007199254740990 then
    raise exception 'Invalid progress revision' using errcode = '22023';
  end if;
  if progress_data is null or jsonb_typeof(progress_data) <> 'object'
    or coalesce(progress_data->>'version','') <> '1'
    or jsonb_typeof(progress_data->'courses') is distinct from 'object'
    or jsonb_typeof(progress_data->'activity') is distinct from 'object'
    or octet_length(progress_data::text) > 524288 then
    raise exception 'Invalid progress document' using errcode = '22023';
  end if;
  if expected_revision = 0 then
    insert into public.vox_progress(user_id,data,revision)
      values(owner_id,progress_data,1)
      on conflict (user_id) do nothing
      returning revision,updated_at into saved_revision,saved_at;
  else
    update public.vox_progress
      set data=progress_data, revision=revision+1, updated_at=now()
      where user_id=owner_id and revision=expected_revision
      returning revision,updated_at into saved_revision,saved_at;
  end if;
  if saved_revision is null then
    raise exception 'Progress changed on another device' using errcode = '40001';
  end if;
  return jsonb_build_object('revision',saved_revision,'updated_at',saved_at);
end;
$$;
revoke all on function vox_private.save_progress(jsonb,bigint) from public, anon;
grant execute on function vox_private.save_progress(jsonb,bigint) to authenticated;

-- Keep the Data API entry point unprivileged. The private helper owns writes
-- and checks auth.uid(); neither function accepts a caller-supplied user ID.
create or replace function public.vox_save_progress(progress_data jsonb, expected_revision bigint)
returns jsonb language sql security invoker set search_path = '' as $$
  select vox_private.save_progress(progress_data, expected_revision);
$$;
revoke all on function public.vox_save_progress(jsonb,bigint) from public, anon;
grant execute on function public.vox_save_progress(jsonb,bigint) to authenticated;
