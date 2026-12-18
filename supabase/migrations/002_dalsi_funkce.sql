-- Jindra Airways: rozšíření pro ruční zadávání cest, historii letů, léky a kontakty.
-- Bezpečné spustit i opakovaně.

alter table trips add column if not exists dest_airport char(3);
alter table flight_history add column if not exists trip_id uuid references trips on delete set null;
alter table medications add column if not exists mode text not null default 'local';
do $$ begin
  alter table medications add constraint medications_mode_check check (mode in ('local', 'home'));
exception when duplicate_object then null; end $$;

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  role text not null default 'Ostatní',
  phone text,
  email text,
  note text
);
alter table contacts enable row level security;
do $$ begin
  create policy "vlastník" on contacts for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
exception when duplicate_object then null; end $$;

-- Změny se pošlou na druhý telefon v reálném čase.
do $$
declare t text;
begin
  foreach t in array array['trips','travel_documents','flight_history','medications','contacts'] loop
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
