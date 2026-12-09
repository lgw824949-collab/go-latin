begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('party-posters', 'party-posters', true, 4194304,
  array['image/jpeg', 'image/png', 'image/webp']);

create policy party_posters_read
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'party-posters');

create policy party_posters_admin_write
  on storage.objects for all to authenticated
  using (bucket_id = 'party-posters' and public.is_go_latin_admin())
  with check (bucket_id = 'party-posters' and public.is_go_latin_admin());

-- Keep unrelated buckets subject to their existing policies. The restrictive
-- policies protect this bucket even if another policy grants broader access.
create policy party_posters_insert_guard
  on storage.objects as restrictive for insert to public
  with check (bucket_id <> 'party-posters' or coalesce(
    (select auth.jwt()) ->> 'role' = 'authenticated'
    and (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin', false));

create policy party_posters_update_guard
  on storage.objects as restrictive for update to public
  using (bucket_id <> 'party-posters' or coalesce(
    (select auth.jwt()) ->> 'role' = 'authenticated'
    and (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin', false))
  with check (bucket_id <> 'party-posters' or coalesce(
    (select auth.jwt()) ->> 'role' = 'authenticated'
    and (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin', false));

create policy party_posters_delete_guard
  on storage.objects as restrictive for delete to public
  using (bucket_id <> 'party-posters' or coalesce(
    (select auth.jwt()) ->> 'role' = 'authenticated'
    and (select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin', false));

commit;
