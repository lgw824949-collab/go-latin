begin;

alter table party_review.requests
  alter column city_id drop not null,
  add column place_id uuid references public.party_places(id) on delete restrict,
  add constraint requests_one_city check ((city_id is null) <> (place_id is null));

create index requests_place_source_candidates
  on party_review.requests(place_id, action, event_id, original_date) where place_id is not null;

-- The existing RPC argument accepts capital keys and, for independent cities, place UUIDs.
create function party_review.independent_place(city_key text)
returns uuid language sql stable set search_path = '' as $$
  select id from public.party_places
   where id = case when city_key ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then city_key::uuid end
     and capital_id is null
$$;

revoke all on function party_review.independent_place(text) from public, anon, authenticated;


create or replace function party_review.validate_target(
  request_action text, request_city text, target uuid, original_day date
)
returns void language plpgsql stable set search_path = '' as $$
declare
  anchor date;
  final_day date;
begin
  if request_action = 'new_event' and target is null and original_day is null then
    return;
  end if;
  if request_action not in ('update_event','cancel_occurrence','change_occurrence')
      or request_action is null or target is null then
    raise exception 'Invalid request target' using errcode = '23514';
  end if;

  select (e.starts_at at time zone public.party_place_timezone(e.place_id))::date, e.repeats_until
    into anchor, final_day
    from public.parties e join public.party_places p on p.id = e.place_id
   where e.id = target and (p.capital_id = request_city or p.id = party_review.independent_place(request_city));
  if not found then raise exception 'Event is unavailable in this city' using errcode = '23514'; end if;
  if request_action = 'update_event' and original_day is null then return; end if;
  if request_action in ('cancel_occurrence','change_occurrence')
     and original_day between anchor and coalesce(final_day, anchor)
     and (original_day - anchor) % 7 = 0 then return; end if;
  raise exception 'Invalid original occurrence date' using errcode = '23514';
end;
$$;

create or replace function public.submit_party_tip(
  city_id text, official_url text, action text default 'new_event',
  event_id uuid default null, original_date date default null, note text default ''
)
returns text language plpgsql security definer set search_path = '' as $$
declare
  receipt text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  independent uuid := party_review.independent_place(city_id);
begin
  perform party_review.validate_target(action, city_id, event_id, original_date);
  if length(coalesce(note, '')) > 1000 then raise exception 'Note is too long' using errcode = '23514'; end if;
  insert into party_review.requests (receipt_hash, receipt_expires_at, action, city_id, place_id, event_id, original_date, official_url, payload)
  values (sha256(convert_to(receipt,'UTF8')), now() + interval '30 days', action, case when independent is null then city_id end, independent, event_id, original_date,
    party_review.require_source(official_url), jsonb_build_object('note', coalesce(note, '')));
  return receipt;
end;
$$;

create or replace function public.save_party_request(
  request_id uuid, revision integer, city_id text, official_url text, action text,
  event_id uuid, original_date date, payload jsonb
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  saved uuid;
  independent uuid := party_review.independent_place(city_id);
begin
  if actor is null then raise exception 'Sign-in required' using errcode = '42501'; end if;
  if request_id is not null then
    perform 1 from party_review.requests r where r.id = request_id and r.owner_id = actor
      and r.revision = save_party_request.revision and r.status in ('pending','needs_changes') for update;
    if not found then raise exception 'Request unavailable for editing' using errcode = '42501'; end if;
  end if;
  if event_id is not null and not exists (
    select 1 from party_review.event_managers m where m.event_id = save_party_request.event_id and m.organizer_id = actor
  ) then raise exception 'Verified event management required' using errcode = '42501'; end if;
  perform party_review.validate_target(action, city_id, event_id, original_date);
  if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text) > 5000 or exists (
    select 1 from jsonb_object_keys(payload) k
     where k not in ('name','venue_name','starts_at','ends_at','event_kind','repeats_until','dances','note',
       'venue_address','venue_maps_url','class_starts_at','party_starts_at','price_currency',
       'entry_price','class_price','salsa_class_price','bachata_class_price','package_price',
       'entry_includes_class','poster_order','representative_poster')
  ) then raise exception 'Invalid request details' using errcode = '23514'; end if;
  if payload ? 'poster_order' and (case
    when jsonb_typeof(payload -> 'poster_order') = 'array'
      then jsonb_array_length(payload -> 'poster_order') > 5
    else true end)
  then raise exception 'Poster order must contain at most five entries' using errcode = '23514'; end if;
  if request_id is null then
    insert into party_review.requests (owner_id, action, city_id, place_id, event_id, original_date, official_url, payload)
    values (actor, action, case when independent is null then city_id end, independent, event_id, original_date, party_review.require_source(official_url), payload)
    returning id into saved;
  else
    update party_review.requests r set action = save_party_request.action, city_id = case when independent is null then save_party_request.city_id end, place_id = independent,
      event_id = save_party_request.event_id, original_date = save_party_request.original_date,
      official_url = party_review.require_source(save_party_request.official_url), payload = save_party_request.payload,
      status = 'pending', revision = r.revision + 1, updated_at = now()
    where r.id = request_id returning r.id into saved;
  end if;
  return saved;
end;
$$;

create or replace function public.review_party_request(
  request_id uuid, revision integer, decision text, reason text,
  publication jsonb default null, dances public.dance[] default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  reviewer uuid := party_review.require_admin();
  item party_review.requests;
  event_row public.parties;
  occurrence public.party_occurrence_exceptions;
  published uuid;
  poster text;
begin
  if decision is null or decision not in ('needs_changes','rejected','approved')
     or coalesce(length(btrim(reason)),0) not between 1 and 2000 then
    raise exception 'A review decision and reason are required' using errcode = '23514';
  end if;
  select * into item from party_review.requests r where r.id = request_id for update;
  if not found or item.status <> 'pending' or item.revision is distinct from revision then
    raise sqlstate 'PT409' using message = 'Request has changed or been reviewed';
  end if;
  if decision = 'approved' then
    if item.event_id is not null then
      select poster_url into poster from public.parties where id = item.event_id for update;
    end if;
    perform party_review.validate_target(item.action, coalesce(item.city_id, item.place_id::text), item.event_id, item.original_date);
    published := item.event_id;
    if item.action in ('new_event','update_event') then
      if jsonb_typeof(publication) is distinct from 'object' or coalesce(cardinality(dances),0) = 0 then
        raise exception 'Reviewed event details and dances are required' using errcode = '23514';
      end if;
      event_row := jsonb_populate_record(null::public.parties, publication - 'poster_url');
      if not exists (
        select 1 from public.party_places p where p.id = event_row.place_id and (p.capital_id = item.city_id or (p.capital_id is null and p.id = item.place_id))
      ) then raise exception 'Reviewed city must match the request' using errcode = '23514'; end if;
      perform party_review.require_source(event_row.official_url);
      -- Preserve the previous public poster. Private files never become public through approval.
      published := public.save_party_event(item.event_id, (publication - 'poster_url') ||
        jsonb_build_object('poster_url', poster), dances);
    else
      occurrence := jsonb_populate_record(null::public.party_occurrence_exceptions, publication);
      insert into public.party_occurrence_exceptions as existing
        (party_id, original_date, cancelled, starts_at, ends_at, venue_name, venue_address, venue_maps_url)
      values (item.event_id, item.original_date, item.action = 'cancel_occurrence',
        case when item.action = 'change_occurrence' then occurrence.starts_at end,
        case when item.action = 'change_occurrence' then occurrence.ends_at end,
        case when item.action = 'change_occurrence' then occurrence.venue_name end,
        case when item.action = 'change_occurrence' then occurrence.venue_address end,
        case when item.action = 'change_occurrence' then occurrence.venue_maps_url end)
      on conflict (party_id, original_date) do update
        set cancelled = excluded.cancelled, starts_at = excluded.starts_at,
            ends_at = excluded.ends_at, venue_name = excluded.venue_name,
            venue_address = case when excluded.cancelled or publication ? 'venue_address' then excluded.venue_address
              when existing.venue_name is not distinct from excluded.venue_name then existing.venue_address end,
            venue_maps_url = case when excluded.cancelled or publication ? 'venue_maps_url' then excluded.venue_maps_url
              when existing.venue_name is not distinct from excluded.venue_name then existing.venue_maps_url end;
    end if;
  end if;
  update party_review.requests set status = decision, updated_at = now() where id = item.id;
  insert into party_review.decisions (request_id, revision, reviewer_id, decision, reason, event_id)
  values (item.id, item.revision, reviewer, decision, btrim(reason), published);
  return published;
end;
$$;

create or replace function party_review.screen_request()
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
  footprint := concat_ws('|', 'party_review', coalesce(new.city_id, new.place_id::text), new.action, new.event_id::text,
    new.original_date::text, party_review.source_key(new.official_url));
  perform pg_advisory_xact_lock(hashtextextended(footprint, 0));
  select r.id into canonical from party_review.requests r
   where r.id <> new.id and r.status in ('pending','needs_changes','approved')
     and r.duplicate_of is null and r.created_at > now() - interval '48 hours'
     and r.city_id is not distinct from new.city_id and r.place_id is not distinct from new.place_id and r.action = new.action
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

create or replace function public.list_my_managed_parties()
returns setof jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'name', e.name, 'city_id', p.capital_id, 'place_id', case when p.capital_id is null then p.id end,
    'timezone', public.party_place_timezone(e.place_id), 'starts_at', e.starts_at,
    'ends_at', e.ends_at, 'repeats_until', e.repeats_until,
    'official_url', e.official_url, 'venue_name', e.venue_name, 'event_kind', e.event_kind,
    'dances', (select jsonb_agg(d.dance order by d.dance) from public.party_dances d where d.party_id=e.id))
    from party_review.event_managers m join public.parties e on e.id=m.event_id
      join public.party_places p on p.id=e.place_id
   where auth.uid() is not null and m.organizer_id=auth.uid()
   order by e.starts_at
$$;

commit;
