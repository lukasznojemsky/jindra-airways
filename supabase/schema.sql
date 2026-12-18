-- Jindra Airways: návrh databáze pro Supabase (PostgreSQL).
-- Jeden společný účet pro Jirku a Drahu: každý řádek patří účtu (owner_id),
-- pravidla RLS pustí k datům jen přihlášený účet.
-- Doklady: ukládá se jen typ, komu patří a datum platnosti. Žádná čísla ani skeny.

create extension if not exists "pgcrypto";

create table trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  country_code char(2) not null,
  trip_type text check (trip_type in ('moře', 'poznávací', 'hory', 'exotika', 'plavba')),
  start_date date not null,
  end_date date not null,
  dest_airport char(3),          -- cílové letiště, z něj se bere země, časové pásmo a počasí
  created_at timestamptz not null default now()
);

create table schedule_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null references trips on delete cascade,
  kind text not null check (kind in ('flight', 'hotel', 'transfer', 'excursion', 'other')),
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  local_timezone text,          -- např. 'Asia/Bangkok'
  from_airport char(3),
  to_airport char(3),
  booking_ref text,             -- rezervační kód
  agency text,
  checkin_opens_at timestamptz, -- pro upozornění na online check-in
  needs_review boolean not null default false, -- položka z e-mailu čeká na potvrzení
  source_email_id uuid,
  created_at timestamptz not null default now()
);

create table checklist_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid references trips on delete cascade, -- null = checklist domova / obecný
  category text not null default 'Ostatní',
  text text not null,
  done boolean not null default false,
  done_by text check (done_by in ('Jirka', 'Draha')),
  done_at timestamptz,
  position int not null default 0
);

create table checklist_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,           -- např. 'Exotika', 'Domov'
  items jsonb not null default '[]' -- [{category, text}]
);

create table travel_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('Pas', 'Občanský průkaz', 'Kartička zdravotního pojištění',
    'Cestovní pojištění', 'Řidičský průkaz', 'Mezinárodní řidičský průkaz', 'Vízum', 'ESTA')),
  holder text not null check (holder in ('Jirka', 'Draha', 'oba')),
  valid_until date not null
);

create table flight_history (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  from_place text not null,     -- kód letiště nebo město
  to_place text not null,
  year int,                     -- nepovinné
  distance_km int not null,     -- dopočítá aplikace vzdušnou čarou
  trip_id uuid references trips on delete set null -- let zapsaný z proběhlé cesty
);

create table medications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  holder text not null check (holder in ('Jirka', 'Draha')),
  name text not null,
  times_home text[] not null,   -- časy podle pražského času, např. {'08:00','20:00'}
  mode text not null default 'local' check (mode in ('local', 'home')) -- na cestě podle místních hodin / držet pražský čas
);

create table contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  role text not null default 'Ostatní', -- Cestovka, Pojišťovna, Ambasáda, Hotel, Rodina, Ostatní
  phone text,
  email text,
  note text
);

create table inbound_emails (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  received_at timestamptz not null default now(),
  sender text not null,
  subject text,
  status text not null default 'new' check (status in ('new', 'parsed', 'needs_review', 'failed')),
  summary text                  -- co z e-mailu vzniklo; samotný e-mail se po zpracování maže
);

create table push_tokens (
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  token text primary key,
  device text                   -- 'Jirka Android', 'Draha iPhone'
);

-- Řádkové zabezpečení: každý účet vidí a mění jen svá data.
do $$
declare t text;
begin
  foreach t in array array['trips','schedule_items','checklist_items','checklist_templates',
    'travel_documents','flight_history','medications','inbound_emails','push_tokens','contacts']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "vlastník" on %I for all using (owner_id = auth.uid()) with check (owner_id = auth.uid())', t);
  end loop;
end $$;

-- Změny se pošlou na druhý telefon v reálném čase.
alter publication supabase_realtime add table checklist_items, schedule_items, trips, travel_documents, flight_history, medications, contacts;
-- Průvodce destinací od Clauda: uložené výsledky a počítadlo dotazů (limit proti zneužití).
create table if not exists destination_guides (
  trip_id uuid primary key references trips on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  content jsonb not null,
  created_at timestamptz not null default now()
);
alter table destination_guides enable row level security;
do $$ begin
  create policy "vlastník" on destination_guides for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
exception when duplicate_object then null; end $$;

-- Počítadlo zapisuje jen server (Edge Function se servisním klíčem), aplikace k němu nemá přístup.
create table if not exists ai_requests (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
alter table ai_requests enable row level security;

do $$ begin
  alter publication supabase_realtime add table destination_guides;
exception when duplicate_object then null; end $$;
