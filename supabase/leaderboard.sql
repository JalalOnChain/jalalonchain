-- Blockchain Runner: worldwide leaderboard
-- Run this once in Supabase: SQL Editor -> New query -> paste everything -> Run.
-- Players are anonymous: each device gets a random id. Only the investigator name and scores are public.

grant usage on schema public to anon, authenticated;

create table if not exists public.runs (
  id         bigint generated always as identity primary key,
  player     uuid        not null,
  name       text        not null check (char_length(name) between 1 and 20),
  level      int         not null check (level between 1 and 100),
  score      int         not null check (score between 0 and 5000 + level * 500),
  stars      int         not null check (stars between 0 and 3),
  created_at timestamptz not null default now()
);
create index if not exists runs_player_level on public.runs (player, level);
create index if not exists runs_level_score  on public.runs (level, score desc);
create index if not exists runs_created      on public.runs (created_at);

-- Row level security: the game may ADD runs, but nobody can read, edit or delete raw rows through the API.
alter table public.runs enable row level security;
drop policy if exists "game can add runs" on public.runs;
create policy "game can add runs" on public.runs for insert to anon, authenticated with check (true);
revoke select, update, delete on public.runs from anon, authenticated;
grant insert on public.runs to anon, authenticated;

-- Basic guard against spam: tidy the name, server sets the time, max 1 run every 5 s and 400 a day per player.
create or replace function public.runs_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.name := left(btrim(regexp_replace(regexp_replace(new.name, '<[^>]*>', '', 'g'), '[[:cntrl:]<>]', '', 'g')), 20);
  if new.name = '' then new.name := 'Investigator'; end if;
  new.created_at := now();
  if exists (select 1 from public.runs where player = new.player and created_at > now() - interval '5 seconds') then
    raise exception 'slow down';
  end if;
  if (select count(*) from public.runs where player = new.player and created_at > now() - interval '1 day') >= 400 then
    raise exception 'daily limit';
  end if;
  return new;
end $$;
drop trigger if exists runs_guard on public.runs;
create trigger runs_guard before insert on public.runs for each row execute function public.runs_guard();

-- All-time or weekly top 10 (week starts Monday 00:00 IST), plus your own place if you're outside the top 10.
-- Total = sum of each player's best score on every block. Also: best single run, highest block cleared, stars.
create or replace function public.board(kind text default 'all', me uuid default null)
returns table (rank bigint, name text, total bigint, best_run int, top_block int, stars bigint, is_me boolean)
language sql stable security definer set search_path = public as $$
  with src as (
    select * from public.runs
    where kind <> 'week'
       or created_at >= (date_trunc('week', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')
  ), best as (
    select player, level, max(score) as s, max(stars) as st from src group by player, level
  ), agg as (
    select player, sum(s) as total, max(s) as best_run,
           coalesce(max(level) filter (where st > 0), 0) as top_block, sum(st) as stars
    from best group by player
  ), ranked as (
    select a.*, rank() over (order by a.total desc, a.best_run desc) as rnk from agg a
  )
  select r.rnk,
         (select x.name from public.runs x where x.player = r.player order by x.created_at desc, x.id desc limit 1),
         r.total, r.best_run, r.top_block, r.stars, coalesce(r.player = me, false)
  from ranked r
  where r.rnk <= 10 or r.player = me
  order by r.rnk, r.best_run desc
  limit 11
$$;

-- Top 10 on one block (each player's best run there), plus your own place if you're outside the top 10.
create or replace function public.block_board(lvl int, me uuid default null)
returns table (rank bigint, name text, score int, stars int, is_me boolean)
language sql stable security definer set search_path = public as $$
  with best as (
    select distinct on (player) player, score, stars, created_at
    from public.runs where level = lvl
    order by player, score desc, created_at
  ), ranked as (
    select b.*, rank() over (order by b.score desc, b.created_at) as rnk from best b
  )
  select r.rnk,
         (select x.name from public.runs x where x.player = r.player order by x.created_at desc, x.id desc limit 1),
         r.score, r.stars, coalesce(r.player = me, false)
  from ranked r
  where r.rnk <= 10 or r.player = me
  order by r.rnk
  limit 11
$$;

revoke all on function public.board(text, uuid) from public;
revoke all on function public.block_board(int, uuid) from public;
grant execute on function public.board(text, uuid) to anon, authenticated;
grant execute on function public.block_board(int, uuid) to anon, authenticated;
