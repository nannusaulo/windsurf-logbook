-- Windsurf Logbook v0.3 — schema iniziale, per un progetto Supabase nuovo.
-- Eseguire una sola volta nel SQL Editor. In caso di errore, la transazione viene annullata.
begin;

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text
);
create table public.spots (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  name text not null check (length(btrim(name)) between 1 and 120),
  timezone text,
  weather_config jsonb check (weather_config is null or jsonb_typeof(weather_config) = 'object'),
  primary key (user_id,id)
);
create unique index logbook_spots_name on public.spots(user_id,lower(btrim(name)));

create table public.boards (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  name text not null check (length(btrim(name)) between 1 and 120),
  primary key (user_id,id)
);
create unique index logbook_boards_name on public.boards(user_id,lower(btrim(name)));

create table public.sails (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  name text not null check (length(btrim(name)) between 1 and 120),
  primary key (user_id,id)
);
create unique index logbook_sails_name on public.sails(user_id,lower(btrim(name)));

create table public.outings (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  outing_date date not null,
  spot_id text not null,
  outing_type text not null check (outing_type in ('Wave','Flatwater')),
  quality smallint not null check (quality between 0 and 5),
  crowd text check (crowd in ('Basso','Medio','Alto')),
  note text not null default '',
  revised_note text,
  created_at timestamptz not null default now(),
  primary key (user_id,id),
  unique (user_id,outing_date,spot_id),
  unique (user_id,id,quality),
  foreign key (user_id,spot_id) references public.spots(user_id,id),
  check (quality > 0 or crowd is null)
);
create index logbook_outings_date on public.outings(user_id,outing_date,id);
create index logbook_outings_spot on public.outings(user_id,spot_id);

create table public.sessions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  outing_id text not null,
  outing_quality smallint not null check (outing_quality between 1 and 5),
  session_order integer not null check (session_order >= 0),
  start_time time without time zone,
  end_time time without time zone,
  board_id text not null,
  sail_id text not null,
  primary key (user_id,id),
  unique (user_id,outing_id,session_order),
  foreign key (user_id,outing_id,outing_quality)
    references public.outings(user_id,id,quality) on delete cascade on update cascade,
  foreign key (user_id,board_id) references public.boards(user_id,id),
  foreign key (user_id,sail_id) references public.sails(user_id,id),
  check ((start_time is null and end_time is null) or
    (start_time is not null and end_time is not null and end_time > start_time))
);
create index logbook_sessions_board on public.sessions(user_id,board_id);
create index logbook_sessions_sail on public.sessions(user_id,sail_id);

-- RLS su ogni tabella: solo utenti autenticati e solo proprie righe.
-- Le chiavi esterne composte da user_id + id impediscono riferimenti tra utenti.
do $$
declare t text;
begin
  foreach t in array array['profiles','spots','boards','sails','outings','sessions'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on table public.%I from public, anon, authenticated',t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated',t);
    execute format('create policy own_select on public.%I for select to authenticated using ((select auth.uid()) = user_id)',t);
    execute format('create policy own_insert on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',t);
    execute format('create policy own_update on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',t);
    execute format('create policy own_delete on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',t);
  end loop;
end $$;

-- Progressivo dinamico: le uscite a qualità 0 non sono incluse.
-- Il tie-breaker per data uguale coincide con quello della versione locale (id).
create view public.annual_outings
with (security_invoker = true)
as
select user_id,id,outing_date,
       row_number() over(partition by user_id,extract(year from outing_date) order by outing_date,id) as annual_number
from public.outings where quality > 0;
revoke all on public.annual_outings from public, anon, authenticated;
grant select on public.annual_outings to authenticated;
commit;
