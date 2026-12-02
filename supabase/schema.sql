-- TradeMaster AI · Supabase schema
-- Run in the Supabase SQL editor (or `supabase db push`). Safe to re-run.
--
-- The app currently syncs the whole AppState snapshot as one JSON document per user
-- (public.user_state). The normalised tables further down are OPTIONAL, for future
-- features such as server-side analytics; the app does not require them.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at current on every UPDATE
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- user_state: one row per user holding the full app snapshot
-- ---------------------------------------------------------------------------
create table if not exists public.user_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

drop policy if exists "user_state_select_own" on public.user_state;
create policy "user_state_select_own" on public.user_state
  for select using (auth.uid() = user_id);

drop policy if exists "user_state_insert_own" on public.user_state;
create policy "user_state_insert_own" on public.user_state
  for insert with check (auth.uid() = user_id);

drop policy if exists "user_state_update_own" on public.user_state;
create policy "user_state_update_own" on public.user_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "user_state_delete_own" on public.user_state;
create policy "user_state_delete_own" on public.user_state
  for delete using (auth.uid() = user_id);

drop trigger if exists user_state_updated_at on public.user_state;
create trigger user_state_updated_at
  before update on public.user_state
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- OPTIONAL normalised tables (future use). Not required by the current app.
-- ===========================================================================

-- Journal trades -------------------------------------------------------------
create table if not exists public.journal_trades (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  client_id   text,                               -- id used in the browser store
  traded_at   timestamptz not null,
  simulated   boolean not null default true,
  instrument  text not null,
  session     text,
  strategy    text,
  direction   text check (direction in ('long', 'short')),
  entry       numeric,
  stop        numeric,
  target      numeric,
  exit        numeric,
  risk_pct    numeric,
  r_multiple  numeric,
  result      text check (result in ('win', 'loss', 'breakeven', 'open')),
  pnl         numeric,
  followed_plan boolean,
  data        jsonb not null default '{}'::jsonb,   -- remaining fields (notes, emotion, mistakes…)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists journal_trades_user_time on public.journal_trades (user_id, traded_at desc);

-- Quiz attempts --------------------------------------------------------------
create table if not exists public.quiz_attempts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  question_id  text not null,
  concept_id   text not null,
  correct      boolean not null,
  source       text,                               -- quiz | lesson | exam | review | video
  answered_at  timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists quiz_attempts_user_concept on public.quiz_attempts (user_id, concept_id);

-- Notes ----------------------------------------------------------------------
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  client_id   text,
  title       text not null default '',
  body        text not null default '',
  tags        text[] not null default '{}',
  link        jsonb,
  pinned      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, client_id)
);

-- RLS + own-row policies + updated_at triggers for the optional tables
do $$
declare
  t text;
begin
  foreach t in array array['journal_trades', 'quiz_attempts', 'notes'] loop
    execute format('alter table public.%I enable row level security', t);

    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format('create policy %I on public.%I for select using (auth.uid() = user_id)', t || '_select_own', t);

    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format('create policy %I on public.%I for insert with check (auth.uid() = user_id)', t || '_insert_own', t);

    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format('create policy %I on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t || '_update_own', t);

    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);
    execute format('create policy %I on public.%I for delete using (auth.uid() = user_id)', t || '_delete_own', t);

    execute format('drop trigger if exists %I on public.%I', t || '_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_updated_at', t);
  end loop;
end;
$$;
