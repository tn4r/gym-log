-- Gym Log: cloud schema.
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- It is safe to run more than once.
--
-- Design: one generic `records` table holds every kind of data (workouts, sets,
-- exercises, weigh-ins...). The app keeps the real structure on the phone; the
-- cloud is a synced copy. New features therefore never need new SQL.

create table if not exists public.records (
  id                uuid        primary key,
  user_id           uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  kind              text        not null,
  data              jsonb       not null default '{}'::jsonb,
  updated_at        timestamptz not null,               -- when the phone last edited it
  deleted           boolean     not null default false, -- soft delete (tombstone)
  server_updated_at timestamptz not null default clock_timestamp() -- when the server stored it
);

create index if not exists records_user_server_ts on public.records (user_id, server_updated_at, id);
create index if not exists records_user_kind on public.records (user_id, kind);

-- Keep the newest edit and stamp the server time.
-- If an older phone uploads a stale copy, the update is skipped (newest edit wins).
create or replace function public.records_before_write()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then
      return null; -- stale write: keep what we have
    end if;
    new.user_id := old.user_id; -- a row can never change owner
  end if;
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists records_before_write on public.records;
create trigger records_before_write
  before insert or update on public.records
  for each row execute function public.records_before_write();

-- Row Level Security: only the signed-in owner can see or change their rows.
alter table public.records enable row level security;

drop policy if exists "own rows: select" on public.records;
drop policy if exists "own rows: insert" on public.records;
drop policy if exists "own rows: update" on public.records;
drop policy if exists "own rows: delete" on public.records;

create policy "own rows: select" on public.records
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own rows: insert" on public.records
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own rows: update" on public.records
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows: delete" on public.records
  for delete to authenticated using (user_id = (select auth.uid()));

-- Nobody who isn't signed in gets any access.
revoke all on public.records from anon;
grant select, insert, update, delete on public.records to authenticated;
