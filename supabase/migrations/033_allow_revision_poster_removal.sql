begin;

-- The organizer can remove a private attachment only while revising a
-- returned request. Postgres still denies ordinary reads through delete routes.
create function party_review.can_remove_submission_poster(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null
    and storage.allow_only_operation('storage.object.delete_many')
    and object_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
    and exists (
      select 1 from party_review.requests r
       where r.owner_id = auth.uid() and r.status = 'needs_changes'
         and split_part(object_name, '/', 1) = r.owner_id::text
         and split_part(object_name, '/', 2) = r.id::text
    )
$$;
revoke all on function party_review.can_remove_submission_poster(text) from public, anon, authenticated;
grant execute on function party_review.can_remove_submission_poster(text) to anon, authenticated;

create policy submission_posters_remove_read on storage.objects for select to authenticated
using (bucket_id = 'party-submission-posters' and party_review.can_remove_submission_poster(name));
alter policy submission_posters_read_guard on storage.objects
using (bucket_id <> 'party-submission-posters'
  or party_review.can_access_poster(name, false) or party_review.can_remove_submission_poster(name));

create policy submission_posters_remove on storage.objects for delete to authenticated
using (bucket_id = 'party-submission-posters' and party_review.can_remove_submission_poster(name));
alter policy submission_posters_delete_guard on storage.objects
using (bucket_id <> 'party-submission-posters' or party_review.can_remove_submission_poster(name));

commit;
