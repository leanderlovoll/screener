-- Kjør dette i Supabase SQL Editor (Dashboard → SQL Editor → New query)

-- Tabell for brukerinnstillinger
create table bruker_innstillinger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  synlige_kolonner jsonb default '[]',
  favoritter jsonb default '[]',
  lagrede_filter jsonb default '[]',
  er_premium boolean default false,
  har_sett_onboarding boolean default false,
  opprettet_dato timestamptz default now(),
  oppdatert_dato timestamptz default now()
);

-- Aktiver Row Level Security
alter table bruker_innstillinger enable row level security;

-- Policies: bruker kan kun lese/skrive sine egne data
create policy "Brukere kan lese egne innstillinger"
  on bruker_innstillinger for select
  using (auth.uid() = user_id);

create policy "Brukere kan opprette egne innstillinger"
  on bruker_innstillinger for insert
  with check (auth.uid() = user_id);

create policy "Brukere kan oppdatere egne innstillinger"
  on bruker_innstillinger for update
  using (auth.uid() = user_id);

-- Indeks for rask oppslag
create index idx_bruker_innstillinger_user_id on bruker_innstillinger(user_id);
