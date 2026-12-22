-- Eseguire una sola volta DOPO schema.sql e cloud-v04.sql.
begin;
create table public.media (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]+$'),
  outing_id text not null check (outing_id ~ '^[A-Za-z0-9_-]+$'),
  kind text not null check (kind in ('photo','video')),
  mime_type text not null check (mime_type in ('image/jpeg','video/mp4','video/quicktime','video/webm')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 20971520),
  original_name text not null check (length(original_name) between 1 and 200),
  object_path text not null unique,
  created_at timestamptz not null default now(),
  primary key(user_id,id),
  -- L'RPC v0.4 ricrea le righe delle uscite in una singola transazione.
  -- NO ACTION differibile mantiene il collegamento se l'identificativo è reinserito.
  -- Un'uscita con media non può invece essere definitivamente eliminata.
  constraint media_outing_fk foreign key(user_id,outing_id)
      references public.outings(user_id,id) on delete no action deferrable initially deferred,
  check ((kind='photo' and mime_type='image/jpeg') or (kind='video' and mime_type like 'video/%')),
  check (object_path = user_id::text || '/' || outing_id || '/' || id ||
    case mime_type when 'image/jpeg' then '.jpg' when 'video/mp4' then '.mp4'
      when 'video/quicktime' then '.mov' when 'video/webm' then '.webm' end)
);
create index media_outing_idx on public.media(user_id,outing_id);
alter table public.media enable row level security;
revoke all on public.media from public, anon, authenticated;
grant select,insert,delete on public.media to authenticated;
create policy media_select on public.media for select to authenticated using ((select auth.uid())=user_id);
create policy media_insert on public.media for insert to authenticated with check ((select auth.uid())=user_id);
create policy media_delete on public.media for delete to authenticated using ((select auth.uid())=user_id);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('windsurf-media','windsurf-media',false,20971520,
array['image/jpeg','video/mp4','video/quicktime','video/webm']);

-- Lo Storage accetta upload solo se già registrati nella tabella media del proprietario.
create policy windsurf_media_upload on storage.objects for insert to authenticated
with check (
 bucket_id='windsurf-media' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists (select 1 from public.media m where m.user_id=(select auth.uid()) and m.object_path=storage.objects.name)
);
create policy windsurf_media_read on storage.objects for select to authenticated
using (bucket_id='windsurf-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy windsurf_media_remove on storage.objects for delete to authenticated
using (bucket_id='windsurf-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
