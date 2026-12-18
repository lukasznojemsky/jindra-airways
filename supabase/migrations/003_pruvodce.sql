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
