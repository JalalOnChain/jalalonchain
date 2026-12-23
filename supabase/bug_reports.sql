-- Blockchain Climber: bug reports from the in-game "Report a bug" form.
-- Run once in Supabase (JOC project) > SQL Editor.
-- Visitors can only ADD a report. Nobody can read, change or delete reports
-- through the public key; you read them in Table Editor > bug_reports.

create table if not exists public.bug_reports (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  message    text not null check (char_length(message) between 3 and 1000),
  contact    text check (contact is null or char_length(contact) <= 120),
  block      int  check (block is null or block between 1 and 100),
  world      int  check (world is null or world between 1 and 10),
  screen     text check (screen is null or char_length(screen) <= 20),
  device     text check (device is null or char_length(device) <= 400),
  viewport   text check (viewport is null or char_length(viewport) <= 20),
  version    text check (version is null or char_length(version) <= 20),
  player     text check (player is null or char_length(player) <= 64),
  status     text not null default 'new'   -- for you: new / seen / fixed
);

alter table public.bug_reports enable row level security;

drop policy if exists "visitors can file a bug report" on public.bug_reports;
create policy "visitors can file a bug report"
  on public.bug_reports for insert
  to anon, authenticated
  with check (status = 'new');

grant insert (message, contact, block, world, screen, device, viewport, version, player)
  on public.bug_reports to anon, authenticated;
