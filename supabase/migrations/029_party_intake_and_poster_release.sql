begin;

alter table party_review.requests add column duplicate_of uuid;
alter table party_review.decisions add column applicant_feedback text
  check (length(applicant_feedback) between 1 and 1000);

create function party_review.source_key(link text)
returns text language sql immutable set search_path = '' as $$
  select lower(split_part(split_part(link, '#', 1), '/', 3))
    || regexp_replace(split_part(split_part(link, '#', 1), '?', 1), '^https?://[^/]+|/$', '', 'gi')
    || coalesce((select '?' || string_agg(param, '&' order by param)
                   from regexp_split_to_table(split_part(split_part(link, '#', 1), '?', 2), '&') param
                  where param <> '' and param !~* '^(utm_[^=]*|igsh|igshid|fbclid|gclid|mibextid)='), '')
$$;

create function party_review.screen_request()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  canonical uuid;
  footprint text;
begin
  if tg_op = 'UPDATE' and new.status = 'approved' then
    if new.duplicate_of is not null and exists (
      select 1 from party_review.requests r where r.id = new.duplicate_of and r.status <> 'rejected'
    ) then raise sqlstate 'PT409' using message = 'Review the linked request first'; end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.revision = old.revision then return new; end if;
  if new.owner_id is null then
    perform pg_advisory_xact_lock(hashtextextended('party_review_guest_budget', 0));
    if (select count(*) from party_review.requests r where r.owner_id is null
        and r.created_at > now() - interval '10 minutes') >= 100 then
      raise sqlstate 'PT429' using message = 'Too many reports right now. Try again shortly.';
    end if;
  end if;
  footprint := concat_ws('|', 'party_review', new.city_id, new.action, new.event_id::text,
    new.original_date::text, party_review.source_key(new.official_url));
  perform pg_advisory_xact_lock(hashtextextended(footprint, 0));
  select r.id into canonical from party_review.requests r
   where r.id <> new.id and r.status in ('pending','needs_changes','approved')
     and r.duplicate_of is null and r.created_at > now() - interval '48 hours'
     and r.city_id = new.city_id and r.action = new.action
     and r.event_id is not distinct from new.event_id and r.original_date is not distinct from new.original_date
     and party_review.source_key(r.official_url) = party_review.source_key(new.official_url)
     -- A single source can announce multiple parties. A link-only guest tip
     -- is compared to other guest tips when the occurrence is unspecified.
     and ((r.owner_id is null and new.owner_id is null)
       or (r.owner_id is not null and new.owner_id is not null
         and r.payload->>'starts_at' is not distinct from new.payload->>'starts_at'))
   order by r.created_at, r.id limit 1;
  new.duplicate_of := canonical;
  return new;
end;
$$;
create index guest_intake_window on party_review.requests(created_at) where owner_id is null;
create index request_source_candidates on party_review.requests(city_id, action, event_id, original_date);
create trigger screen_party_request before insert or update on party_review.requests
for each row execute function party_review.screen_request();

create function party_review.visible_feedback(request_id uuid, request_revision integer)
returns text language sql stable set search_path = '' as $$
  select applicant_feedback from party_review.decisions d
   where d.request_id = visible_feedback.request_id and d.revision = request_revision
   order by id desc limit 1
$$;

create or replace function public.party_tip_status(receipt text)
returns jsonb language sql volatile security definer set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('status', r.status, 'updated_at', r.updated_at,
    'applicant_feedback', party_review.visible_feedback(r.id, r.revision)))
    from party_review.requests r
   where coalesce(nullif(current_setting('request.method', true), ''), 'POST') = 'POST'
     and receipt ~ '^[0-9a-f]{64}$'
     and r.receipt_hash = sha256(convert_to(receipt,'UTF8'))
     and r.receipt_expires_at > now()
$$;

create or replace function public.list_my_party_requests()
returns setof jsonb language sql stable security definer set search_path = '' as $$
  select (to_jsonb(r) - 'owner_id' - 'receipt_hash' - 'receipt_expires_at' - 'duplicate_of')
    || jsonb_build_object('applicant_feedback', party_review.visible_feedback(r.id, r.revision))
    from party_review.requests r where auth.uid() is not null and r.owner_id = auth.uid()
   order by r.created_at desc
$$;

create function public.list_my_managed_parties()
returns setof jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'name', e.name, 'city_id', p.capital_id,
    'timezone', public.party_place_timezone(e.place_id), 'starts_at', e.starts_at,
    'ends_at', e.ends_at, 'repeats_until', e.repeats_until,
    'official_url', e.official_url, 'venue_name', e.venue_name, 'event_kind', e.event_kind,
    'dances', (select jsonb_agg(d.dance order by d.dance) from public.party_dances d where d.party_id=e.id))
    from party_review.event_managers m join public.parties e on e.id=m.event_id
      join public.party_places p on p.id=e.place_id
   where auth.uid() is not null and m.organizer_id=auth.uid()
   order by e.starts_at
$$;

create function public.review_party_request_with_feedback(
  request_id uuid, revision integer, decision text, reason text,
  applicant_feedback text, publication jsonb default null, dances public.dance[] default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare published uuid;
begin
  perform party_review.require_admin();
  if decision in ('needs_changes','rejected') and coalesce(length(btrim(applicant_feedback)),0) not between 1 and 1000 then
    raise exception 'Applicant feedback is required' using errcode = '23514';
  end if;
  published := public.review_party_request(request_id, revision, decision, reason, publication, dances);
  if decision in ('needs_changes','rejected') then
    update party_review.decisions d set applicant_feedback=btrim(review_party_request_with_feedback.applicant_feedback)
     where d.request_id=review_party_request_with_feedback.request_id and d.revision=review_party_request_with_feedback.revision
       and d.decision=review_party_request_with_feedback.decision;
  end if;
  return published;
end;
$$;

create table party_review.poster_publications (
  object_key text primary key,
  request_id uuid not null references party_review.requests(id) on delete cascade,
  event_id uuid not null references public.parties(id) on delete cascade,
  staged_path text not null,
  reviewer_id uuid not null,
  rights_confirmed_at timestamptz not null default now(),
  attached_at timestamptz
);
alter table party_review.poster_publications enable row level security;
revoke all on party_review.poster_publications from public, anon, authenticated;

create function public.reserve_reviewed_party_poster(request_id uuid, staged_path text, rights_confirmed boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  reviewer uuid := party_review.require_admin();
  item party_review.requests;
  published uuid;
  destination text;
begin
  if rights_confirmed is distinct from true then
    raise exception 'Poster publication rights must be confirmed' using errcode='23514';
  end if;
  select * into item from party_review.requests r where r.id=request_id and r.status='approved' and r.owner_id is not null for update;
  if not found then raise exception 'Approved organizer request required' using errcode='42501'; end if;
  select d.event_id into published from party_review.decisions d where d.request_id=item.id and d.decision='approved';
  if published is null
     or split_part(staged_path,'/',1) <> item.owner_id::text or split_part(staged_path,'/',2) <> item.id::text
     or staged_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
     or not exists(select 1 from storage.objects o where o.bucket_id='party-submission-posters' and o.name=staged_path) then
    raise exception 'Verified private poster required' using errcode='23514';
  end if;
  destination := 'reviewed/' || item.id::text || '/' || gen_random_uuid()::text || '.' || split_part(staged_path,'.',2);
  insert into party_review.poster_publications(object_key,request_id,event_id,staged_path,reviewer_id)
  values(destination,item.id,published,staged_path,reviewer);
  return destination;
end;
$$;

create function party_review.can_upload_reviewed_poster(target_key text)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and public.is_go_latin_admin()
    and storage.allow_only_operation('storage.object.upload')
    and exists(select 1 from party_review.poster_publications p join party_review.requests r on r.id=p.request_id
               where p.object_key=target_key and p.reviewer_id=auth.uid() and p.attached_at is null and r.status='approved')
$$;

create policy reviewed_poster_upload_guard on storage.objects as restrictive for insert to public
with check (bucket_id <> 'party-posters' or name not like 'reviewed/%' or party_review.can_upload_reviewed_poster(name));
create policy reviewed_poster_update_guard on storage.objects as restrictive for update to public
using (bucket_id <> 'party-posters' or name not like 'reviewed/%')
with check (bucket_id <> 'party-posters' or name not like 'reviewed/%');

create function public.attach_reviewed_party_poster(object_key text, public_url text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  reviewer uuid := party_review.require_admin();
  reservation party_review.poster_publications;
  suffix text := '/storage/v1/object/public/party-posters/' || object_key;
begin
  select * into reservation from party_review.poster_publications p
   where p.object_key=attach_reviewed_party_poster.object_key and p.reviewer_id=reviewer for update;
  if not found or reservation.attached_at is not null then
    raise exception 'Poster reservation is unavailable' using errcode='42501';
  end if;
  if public_url is null or public_url !~ '^https?://[^/@?#[:space:]]+/' or public_url ~ '[?#[:space:]]'
     or substring(public_url from '^https?://[^/@?#[:space:]]+(/.*)$') is distinct from suffix
     or not exists (
       select 1 from storage.objects destination join storage.objects original
         on original.bucket_id='party-submission-posters' and original.name=reservation.staged_path
        where destination.bucket_id='party-posters' and destination.name=reservation.object_key
          and destination.metadata->>'eTag' = original.metadata->>'eTag'
          and destination.metadata->>'size' = original.metadata->>'size'
          and destination.metadata->>'mimetype' = original.metadata->>'mimetype'
     ) then
    raise exception 'Published poster object and canonical URL are required' using errcode='23514';
  end if;
  update public.parties set poster_url=public_url where id=reservation.event_id;
  update party_review.poster_publications p set attached_at=now() where p.object_key=reservation.object_key;
  return reservation.event_id;
end;
$$;

revoke all on function party_review.source_key(text), party_review.screen_request(),
  party_review.visible_feedback(uuid,integer), party_review.can_upload_reviewed_poster(text)
  from public, anon, authenticated;
grant execute on function party_review.can_upload_reviewed_poster(text) to anon, authenticated;
revoke all on function public.list_my_managed_parties(),
  public.review_party_request_with_feedback(uuid,integer,text,text,text,jsonb,public.dance[]),
  public.reserve_reviewed_party_poster(uuid,text,boolean), public.attach_reviewed_party_poster(text,text)
  from public, anon, authenticated;
grant execute on function public.list_my_managed_parties(),
  public.review_party_request_with_feedback(uuid,integer,text,text,text,jsonb,public.dance[]),
  public.reserve_reviewed_party_poster(uuid,text,boolean), public.attach_reviewed_party_poster(text,text) to authenticated;

commit;

