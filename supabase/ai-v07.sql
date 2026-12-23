-- v0.7: contatore delle richieste AI, senza testo dei commenti.
-- Eseguire una volta sul progetto esistente. Non modifica le tabelle delle uscite.
begin;
create table if not exists public.logbook_ai_usage (
  usage_day date not null,
  subject text not null,
  requests integer not null check (requests > 0),
  primary key (usage_day, subject)
);
alter table public.logbook_ai_usage enable row level security;
revoke all on public.logbook_ai_usage from public, anon, authenticated;

-- Un tentativo riserva una richiesta. Limiti UTC: 15 per utente, 100 totali al giorno.
-- Due incrementi atomici; se uno supera il limite si annullano entrambi.
create or replace function public.logbook_ai_reserve() returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  u uuid := auth.uid();
  d date := (now() at time zone 'UTC')::date;
begin
  if u is null then return false; end if;
  begin
    insert into public.logbook_ai_usage as t (usage_day,subject,requests)
      values (d,'global',1)
      on conflict (usage_day,subject) do update set requests=t.requests+1
      where t.requests<100;
    if not found then raise exception using errcode='PZ001',message='AI_QUOTA'; end if;
    insert into public.logbook_ai_usage as t (usage_day,subject,requests)
      values (d,u::text,1)
      on conflict (usage_day,subject) do update set requests=t.requests+1
      where t.requests<15;
    if not found then raise exception using errcode='PZ001',message='AI_QUOTA'; end if;
    return true;
  exception when sqlstate 'PZ001' then
    return false;
  end;
end;
$$;
revoke all on function public.logbook_ai_reserve() from public, anon, authenticated;
grant execute on function public.logbook_ai_reserve() to authenticated;
commit;
