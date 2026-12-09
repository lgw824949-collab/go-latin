begin;

-- Resuming a reviewed upload keeps its rights record and object key.
create function public.prepare_reviewed_party_poster(request_id uuid, staged_path text, rights_confirmed boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  reviewer uuid := party_review.require_admin();
  reservation party_review.poster_publications;
  destination text;
begin
  if rights_confirmed is distinct from true then
    raise exception 'Poster publication rights must be confirmed' using errcode='23514';
  end if;
  perform 1 from party_review.requests r where r.id=request_id and r.status='approved' for update;
  if not found then raise exception 'Approved organizer request required' using errcode='42501'; end if;
  select p.* into reservation from party_review.poster_publications p
   where p.request_id=prepare_reviewed_party_poster.request_id
     and p.staged_path=prepare_reviewed_party_poster.staged_path and p.reviewer_id=reviewer
   order by p.rights_confirmed_at desc limit 1;
  if not found then
    destination := public.reserve_reviewed_party_poster(request_id, staged_path, rights_confirmed);
    return jsonb_build_object('object_key', destination, 'uploaded', false, 'attached', false);
  end if;
  return jsonb_build_object(
    'object_key', reservation.object_key,
    'uploaded', exists (select 1 from storage.objects o where o.bucket_id='party-posters' and o.name=reservation.object_key),
    'attached', reservation.attached_at is not null
  );
end;
$$;

revoke all on function public.prepare_reviewed_party_poster(uuid,text,boolean) from public, anon, authenticated;
grant execute on function public.prepare_reviewed_party_poster(uuid,text,boolean) to authenticated;

commit;

