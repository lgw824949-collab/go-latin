begin;

-- The public API returns only active, attached files. Preserve a single
-- previously reviewed poster when there is no new gallery.
create or replace function public.list_party_gallery(target_event uuid)
returns table(object_key text, display_order smallint, is_representative boolean, poster_kind text)
language sql stable security definer set search_path = '' as $$
  with active as (
    select p.object_key, p.display_order, p.is_representative, p.poster_kind
      from party_review.poster_publications p
     where p.event_id = target_event and p.attached_at is not null and p.revoked_at is null
       and exists (select 1 from storage.objects o where o.bucket_id = 'party-posters' and o.name = p.object_key)
  )
  select a.object_key, a.display_order, a.is_representative, a.poster_kind
    from active a where a.display_order is not null
  union all
  select a.object_key, 1::smallint, true, a.poster_kind
    from active a join public.parties e on e.id = target_event
   where a.display_order is null
     and substring(e.poster_url from '^https?://[^/@?#[:space:]]+(/.*)$') =
       '/storage/v1/object/public/party-posters/' || a.object_key
     and not exists (select 1 from active where display_order is not null)
  order by display_order
$$;

create index poster_publications_active_event
  on party_review.poster_publications(event_id) where attached_at is not null and revoked_at is null;

create function public.list_party_covers(target_events uuid[])
returns table(event_id uuid, object_key text)
language sql stable security definer set search_path = '' as $$
  select events.id, cover.object_key
  from (select distinct id from unnest(target_events) as input(id) where id is not null limit 100) events
  cross join lateral (
    select g.object_key from public.list_party_gallery(events.id) g
    order by g.is_representative desc, g.display_order
    limit 1
  ) cover
$$;
revoke all on function public.list_party_covers(uuid[]) from public, anon, authenticated;
grant execute on function public.list_party_covers(uuid[]) to anon, authenticated;

commit;
