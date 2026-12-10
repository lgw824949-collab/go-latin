begin;

alter table party_review.poster_publications
  add column published_url text,
  add column cover_requested boolean not null default false,
  add column revoked_by uuid,
  add column revocation_reason text,
  add column storage_removed_at timestamptz;

create function public.list_party_poster_reviews(target_request uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform party_review.require_admin();
  return (select coalesce(jsonb_agg(to_jsonb(p) order by p.display_order nulls last, p.rights_confirmed_at, p.object_key), '[]')
    from party_review.poster_publications p where p.request_id = target_request);
end;
$$;

-- Reuse the existing reservation and eligibility checks. The same reserved
-- object survives a failed transfer, even if another administrator resumes it.
create function public.prepare_party_gallery_poster(
  target_request uuid, target_path text, file_order integer, cover boolean,
  category text, evidence text, rights_text text
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  reviewer uuid := party_review.require_admin();
  item party_review.requests;
  reservation party_review.poster_publications;
  destination text;
begin
  if file_order is null or file_order not between 1 and 5 or cover is null
     or coalesce(length(btrim(evidence)), 0) not between 1 and 2000
     or coalesce(length(btrim(rights_text)), 0) not between 1 and 500 then
    raise exception 'Order and file-specific rights evidence and scope are required' using errcode='23514';
  end if;
  select * into item from party_review.requests r
   where r.id = target_request and r.status = 'approved' and r.owner_id is not null for update;
  if not found then raise exception 'Approved organizer request required' using errcode='42501'; end if;
  if item.payload ? 'poster_order' and
    (item.payload -> 'poster_order' ->> (file_order - 1)) is distinct from split_part(target_path, '/', 3) then
    raise exception 'Poster is not in the approved request at this position' using errcode='23514';
  end if;

  select p.* into reservation from party_review.poster_publications p
   where p.request_id = target_request and p.staged_path = target_path
   order by p.rights_confirmed_at desc limit 1 for update;
  if found then
    if reservation.revoked_at is not null then
      raise exception 'A revoked file requires a new submission' using errcode='42501';
    end if;
    if reservation.attached_at is not null then
      return jsonb_build_object('object_key', reservation.object_key, 'uploaded', true, 'attached', true);
    end if;
    destination := reservation.object_key;
    update party_review.poster_publications set reviewer_id = reviewer where object_key = destination;
  else
    destination := public.reserve_reviewed_party_poster(target_request, target_path, true);
  end if;

  perform public.set_reviewed_poster_details(destination, file_order::smallint, false, category, evidence, rights_text);
  update party_review.poster_publications p set cover_requested = cover where p.object_key = destination;
  return jsonb_build_object('object_key', destination, 'attached', false, 'uploaded',
    exists (select 1 from storage.objects o where o.bucket_id = 'party-posters' and o.name = destination));
end;
$$;

create or replace function public.attach_reviewed_party_poster(object_key text, public_url text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  reviewer uuid := party_review.require_admin();
  reservation party_review.poster_publications;
  target_event uuid;
  suffix text := '/storage/v1/object/public/party-posters/' || object_key;
begin
  select p.event_id into target_event from party_review.poster_publications p
    where p.object_key = attach_reviewed_party_poster.object_key and p.reviewer_id = reviewer;
  perform 1 from public.parties e where e.id = target_event for update;
  select * into reservation from party_review.poster_publications p
   where p.object_key = attach_reviewed_party_poster.object_key and p.reviewer_id = reviewer for update;
  if not found or reservation.revoked_at is not null then
    raise exception 'Poster reservation is unavailable' using errcode='42501';
  end if;
  if reservation.attached_at is not null then
    return reservation.event_id;
  end if;
  if public_url is null or public_url !~ '^https?://[^/@?#[:space:]]+/' or public_url ~ '[?#[:space:]]'
     or substring(public_url from '^https?://[^/@?#[:space:]]+(/.*)$') is distinct from suffix
     or not exists (
       select 1 from storage.objects destination join storage.objects original
         on original.bucket_id = 'party-submission-posters' and original.name = reservation.staged_path
        where destination.bucket_id = 'party-posters' and destination.name = reservation.object_key
          and destination.metadata->>'eTag' = original.metadata->>'eTag'
          and destination.metadata->>'size' = original.metadata->>'size'
          and destination.metadata->>'mimetype' = original.metadata->>'mimetype'
     ) then
    raise exception 'Published poster object and canonical URL are required' using errcode='23514';
  end if;
  if reservation.cover_requested then
    update party_review.poster_publications p set is_representative = false
     where p.event_id = reservation.event_id and p.object_key <> reservation.object_key
       and p.revoked_at is null and p.is_representative;
  end if;
  update public.parties e set poster_url = public_url where e.id = reservation.event_id
    and (reservation.display_order is null or reservation.cover_requested or reservation.is_representative or e.poster_url is null);
  update party_review.poster_publications p set attached_at = now(), published_url = public_url,
    is_representative = reservation.cover_requested or reservation.is_representative
    where p.object_key = reservation.object_key;
  return reservation.event_id;
end;
$$;

create function public.revoke_party_gallery_poster(target_key text, reason text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  reviewer uuid := party_review.require_admin();
  reservation party_review.poster_publications;
  target_event uuid;
begin
  if coalesce(length(btrim(reason)), 0) not between 1 and 1000 then
    raise exception 'Revocation reason is required' using errcode='23514';
  end if;
  select p.event_id into target_event from party_review.poster_publications p where p.object_key = target_key;
  perform 1 from public.parties e where e.id = target_event for update;
  select * into reservation from party_review.poster_publications p where p.object_key = target_key for update;
  if not found then raise exception 'Poster reservation is unavailable' using errcode='42501'; end if;
  if reservation.revoked_at is not null then return; end if;
  update party_review.poster_publications set revoked_at = now(), revoked_by = reviewer, revocation_reason = btrim(reason)
   where object_key = target_key;
  update public.parties e set poster_url = (
    select p.published_url from party_review.poster_publications p
     where p.event_id = e.id and p.revoked_at is null and p.attached_at is not null and p.published_url is not null
       and exists (select 1 from storage.objects o where o.bucket_id = 'party-posters' and o.name = p.object_key)
     order by p.is_representative desc, p.display_order nulls last, p.attached_at
     limit 1
  ) where e.id = reservation.event_id
    and substring(e.poster_url from '^https?://[^/@?#[:space:]]+(/.*)$') = '/storage/v1/object/public/party-posters/' || target_key;
end;
$$;

create function public.confirm_party_poster_removal(target_key text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform party_review.require_admin();
  update party_review.poster_publications p set storage_removed_at = coalesce(p.storage_removed_at, now())
   where p.object_key = target_key and p.revoked_at is not null
     and not exists (select 1 from storage.objects o where o.bucket_id = 'party-posters' and o.name = target_key);
  if not found then raise exception 'Revoked poster file still exists or was not found' using errcode='23514'; end if;
end;
$$;

revoke all on function public.list_party_poster_reviews(uuid),
  public.prepare_party_gallery_poster(uuid, text, integer, boolean, text, text, text),
  public.revoke_party_gallery_poster(text, text), public.confirm_party_poster_removal(text)
  from public, anon, authenticated;
grant execute on function public.list_party_poster_reviews(uuid),
  public.prepare_party_gallery_poster(uuid, text, integer, boolean, text, text, text),
  public.revoke_party_gallery_poster(text, text), public.confirm_party_poster_removal(text)
  to authenticated;

commit;
