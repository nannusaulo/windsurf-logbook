-- Da eseguire DOPO schema.sql della v0.3. Migrazione v0.4.
begin;

-- La tabella di revisioni tutela da aggiornamenti concorrenti di due dispositivi.
create table public.logbook_revisions (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 0 check (revision >= 0)
);
alter table public.logbook_revisions enable row level security;
revoke all on public.logbook_revisions from public, anon, authenticated;
grant select,insert,update on public.logbook_revisions to authenticated;
create policy revision_select on public.logbook_revisions for select to authenticated using ((select auth.uid())=user_id);
create policy revision_insert on public.logbook_revisions for insert to authenticated with check ((select auth.uid())=user_id);
create policy revision_update on public.logbook_revisions for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

-- Restituisce una fotografia coerente del solo archivio dell'utente connesso.
create function public.logbook_load() returns jsonb
language sql stable security invoker set search_path = ''
as $$
select jsonb_build_object(
 'revision',coalesce((select revision from public.logbook_revisions where user_id=auth.uid()),0),
 'initialized', exists(select 1 from public.logbook_revisions where user_id=auth.uid())
   or exists(select 1 from public.spots where user_id=auth.uid())
   or exists(select 1 from public.boards where user_id=auth.uid())
   or exists(select 1 from public.sails where user_id=auth.uid())
   or exists(select 1 from public.outings where user_id=auth.uid()),
 'state',jsonb_build_object(
  'schemaVersion',1,
  'spots',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'timezone',timezone,'weatherConfig',weather_config) order by name,id) from public.spots where user_id=auth.uid()),'[]'::jsonb),
  'boards',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name) order by name,id) from public.boards where user_id=auth.uid()),'[]'::jsonb),
  'sails',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name) order by name,id) from public.sails where user_id=auth.uid()),'[]'::jsonb),
  'outings',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'date',o.outing_date,'spotId',o.spot_id,'type',o.outing_type,'quality',o.quality,'crowd',coalesce(o.crowd,''),'note',o.note,'revisedNote',o.revised_note,'createdAt',o.created_at,
    'sessions',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'start',coalesce(left(s.start_time::text,5),''),'end',coalesce(left(s.end_time::text,5),''),'boardId',s.board_id,'sailId',s.sail_id) order by s.session_order) from public.sessions s where s.user_id=o.user_id and s.outing_id=o.id),'[]'::jsonb)
   ) order by o.outing_date,o.id) from public.outings o where o.user_id=auth.uid()),'[]'::jsonb)
 ));
$$;

-- Scrittura atomica dell'archivio v0.4, senza fidarsi di user_id dal client.
-- I vincoli e le policy della v0.3 continuano a valere.
create function public.logbook_save(p_state jsonb,p_expected_revision bigint) returns bigint
language plpgsql security invoker set search_path = ''
as $$
declare
 u uuid := auth.uid();
 v bigint;
 k text;
begin
 if u is null then raise exception 'AUTH_REQUIRED'; end if;
 if p_state is null or p_state->>'schemaVersion' is distinct from '1' then raise exception 'INVALID_SCHEMA'; end if;
 foreach k in array array['spots','boards','sails','outings'] loop
  if jsonb_typeof(p_state->k) is distinct from 'array' then raise exception 'INVALID_ARCHIVE'; end if;
 end loop;
 if exists(select 1 from jsonb_array_elements(p_state->'outings') o where jsonb_typeof(o->'sessions') is distinct from 'array') then
  raise exception 'INVALID_SESSIONS';
 end if;
 insert into public.logbook_revisions(user_id) values(u) on conflict(user_id) do nothing;
 select revision into v from public.logbook_revisions where user_id=u for update;
 if p_expected_revision is distinct from v then raise exception 'LOGBOOK_CONFLICT'; end if;

 -- Solo righe del proprietario, stessa transazione: qualsiasi errore annulla tutto.
 delete from public.sessions where user_id=u;
 delete from public.outings where user_id=u;
 delete from public.spots where user_id=u;
 delete from public.boards where user_id=u;
 delete from public.sails where user_id=u;

 insert into public.spots(user_id,id,name,timezone,weather_config)
 select u,x->>'id',x->>'name',x->>'timezone',nullif(x->'weatherConfig','null'::jsonb) from jsonb_array_elements(p_state->'spots') x;
 insert into public.boards(user_id,id,name)
 select u,x->>'id',x->>'name' from jsonb_array_elements(p_state->'boards') x;
 insert into public.sails(user_id,id,name)
 select u,x->>'id',x->>'name' from jsonb_array_elements(p_state->'sails') x;
 insert into public.outings(user_id,id,outing_date,spot_id,outing_type,quality,crowd,note,revised_note,created_at)
 select u,o->>'id',(o->>'date')::date,o->>'spotId',o->>'type',(o->>'quality')::smallint,nullif(o->>'crowd',''),coalesce(o->>'note',''),o->>'revisedNote',coalesce((o->>'createdAt')::timestamptz,now())
 from jsonb_array_elements(p_state->'outings') o;
 insert into public.sessions(user_id,id,outing_id,outing_quality,session_order,start_time,end_time,board_id,sail_id)
 select u,s->>'id',o->>'id',(o->>'quality')::smallint,(ordinality-1)::integer,
 nullif(s->>'start','')::time,nullif(s->>'end','')::time,s->>'boardId',s->>'sailId'
 from jsonb_array_elements(p_state->'outings') o
 cross join lateral jsonb_array_elements(o->'sessions') with ordinality as ss(s,ordinality);
 if exists(select 1 from public.outings o where o.user_id=u and o.quality>0 and not exists(select 1 from public.sessions s where s.user_id=u and s.outing_id=o.id)) then
   raise exception 'SESSION_REQUIRED';
 end if;
 if exists(select 1 from public.sessions a join public.sessions b on a.user_id=b.user_id and a.outing_id=b.outing_id and a.id<b.id
 where a.user_id=u and a.start_time<b.end_time and b.start_time<a.end_time) then
   raise exception 'SESSION_OVERLAP';
 end if;
 update public.logbook_revisions set revision=v+1 where user_id=u;
 return v+1;
end;
$$;
revoke all on function public.logbook_load() from public, anon, authenticated;
revoke all on function public.logbook_save(jsonb,bigint) from public, anon, authenticated;
grant execute on function public.logbook_load() to authenticated;
grant execute on function public.logbook_save(jsonb,bigint) to authenticated;
commit;
