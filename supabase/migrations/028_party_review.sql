begin;

create schema party_review;
revoke all on schema party_review from public, anon, authenticated;
-- Storage policy helper is executable, while private relations have no client grants.
grant usage on schema party_review to anon, authenticated;

create table party_review.organizers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  official_url text not null,
  verified_by uuid not null,
  verified_at timestamptz not null default now()
);

create table party_review.event_managers (
  event_id uuid primary key references public.parties(id) on delete cascade,
  organizer_id uuid not null references party_review.organizers(user_id) on delete cascade
);

create table party_review.requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  receipt_hash bytea unique,
  receipt_expires_at timestamptz,
  action text not null check (action in ('new_event', 'update_event', 'cancel_occurrence', 'change_occurrence')),
  city_id text not null references public.capitals(id),
  event_id uuid,
  original_date date,
  official_url text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending','needs_changes','rejected','approved')),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((owner_id is null) = (receipt_hash is not null)),
  check ((receipt_hash is null) = (receipt_expires_at is null))
);
create index requests_owner_created on party_review.requests (owner_id, created_at desc);
create index requests_pending_updated on party_review.requests (status, updated_at);

create table party_review.decisions (
  id bigint generated always as identity primary key,
  request_id uuid not null,
  revision integer not null,
  reviewer_id uuid not null,
  decision text not null check (decision in ('needs_changes','rejected','approved')),
  reason text not null,
  event_id uuid,
  reviewed_at timestamptz not null default now()
);
create index decisions_request on party_review.decisions(request_id, id);

alter table party_review.organizers enable row level security;
alter table party_review.event_managers enable row level security;
alter table party_review.requests enable row level security;
alter table party_review.decisions enable row level security;
revoke all on all tables in schema party_review from public, anon, authenticated;
revoke all on all sequences in schema party_review from public, anon, authenticated;

create function party_review.require_admin()
returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_go_latin_admin() then
    raise exception 'Administrator required' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

create function party_review.require_source(link text)
returns text language plpgsql immutable set search_path = '' as $$
begin
  if link is null or length(link) > 2048 or btrim(link) !~* '^https?://[^/?#@[:space:]]+([/?#][^[:space:]]*)?$' then
    raise exception 'An official HTTP(S) source is required' using errcode = '23514';
  end if;
  return btrim(link);
end;
$$;

create function party_review.validate_target(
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
   where e.id = target and p.capital_id = request_city;
  if not found then raise exception 'Event is unavailable in this city' using errcode = '23514'; end if;
  if request_action = 'update_event' and original_day is null then return; end if;
  if request_action in ('cancel_occurrence','change_occurrence')
     and original_day between anchor and coalesce(final_day, anchor)
     and (original_day - anchor) % 7 = 0 then return; end if;
  raise exception 'Invalid original occurrence date' using errcode = '23514';
end;
$$;

create function public.submit_party_tip(
  city_id text, official_url text, action text default 'new_event',
  event_id uuid default null, original_date date default null, note text default ''
)
returns text language plpgsql security definer set search_path = '' as $$
declare
  receipt text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  perform party_review.validate_target(action, city_id, event_id, original_date);
  if length(coalesce(note, '')) > 1000 then raise exception 'Note is too long' using errcode = '23514'; end if;
  insert into party_review.requests (receipt_hash, receipt_expires_at, action, city_id, event_id, original_date, official_url, payload)
  values (sha256(convert_to(receipt,'UTF8')), now() + interval '30 days', action, city_id, event_id, original_date,
    party_review.require_source(official_url), jsonb_build_object('note', coalesce(note, '')));
  return receipt;
end;
$$;

-- Transport the receipt in a POST body. Link UIs should keep it in the URL fragment.
create function public.party_tip_status(receipt text)
returns jsonb language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object('status', r.status, 'updated_at', r.updated_at)
    from party_review.requests r
   where coalesce(nullif(current_setting('request.method', true), ''), 'POST') = 'POST'
     and receipt ~ '^[0-9a-f]{64}$'
     and r.receipt_hash = sha256(convert_to(receipt,'UTF8'))
     and r.receipt_expires_at > now()
$$;

create function public.save_party_request(
  request_id uuid, revision integer, city_id text, official_url text, action text,
  event_id uuid, original_date date, payload jsonb
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  saved uuid;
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
     where k not in ('name','venue_name','starts_at','ends_at','event_kind','repeats_until','dances','note')
  ) then raise exception 'Invalid request details' using errcode = '23514'; end if;
  if request_id is null then
    insert into party_review.requests (owner_id, action, city_id, event_id, original_date, official_url, payload)
    values (actor, action, city_id, event_id, original_date, party_review.require_source(official_url), payload)
    returning id into saved;
  else
    update party_review.requests r set action = save_party_request.action, city_id = save_party_request.city_id,
      event_id = save_party_request.event_id, original_date = save_party_request.original_date,
      official_url = party_review.require_source(save_party_request.official_url), payload = save_party_request.payload,
      status = 'pending', revision = r.revision + 1, updated_at = now()
    where r.id = request_id returning r.id into saved;
  end if;
  return saved;
end;
$$;

create function public.list_my_party_requests()
returns setof jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(r) - 'owner_id' - 'receipt_hash' - 'receipt_expires_at'
    from party_review.requests r where auth.uid() is not null and r.owner_id = auth.uid()
   order by r.created_at desc
$$;

create function public.list_party_review_requests()
returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform party_review.require_admin();
  return query select to_jsonb(r) - 'receipt_hash' - 'receipt_expires_at'
    from party_review.requests r
   order by (r.action in ('cancel_occurrence','change_occurrence')) desc, r.updated_at;
end;
$$;

create function public.party_review_history(request_id uuid)
returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform party_review.require_admin();
  return query select to_jsonb(d) from party_review.decisions d
   where d.request_id = party_review_history.request_id order by d.id;
end;
$$;

create function public.verify_party_organizer(organizer_id uuid, official_url text, event_id uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  reviewer uuid := party_review.require_admin();
begin
  insert into party_review.organizers (user_id, official_url, verified_by)
  values (organizer_id, party_review.require_source(official_url), reviewer)
  on conflict (user_id) do update set official_url = excluded.official_url,
    verified_by = excluded.verified_by, verified_at = now();
  if event_id is not null then
    -- Existing ownership is never reassigned by verification.
    insert into party_review.event_managers values (event_id, organizer_id);
  end if;
end;
$$;

create function public.review_party_request(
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
    perform party_review.validate_target(item.action, item.city_id, item.event_id, item.original_date);
    published := item.event_id;
    if item.action in ('new_event','update_event') then
      if jsonb_typeof(publication) is distinct from 'object' or coalesce(cardinality(dances),0) = 0 then
        raise exception 'Reviewed event details and dances are required' using errcode = '23514';
      end if;
      event_row := jsonb_populate_record(null::public.parties, publication - 'poster_url');
      if not exists (
        select 1 from public.party_places p where p.id = event_row.place_id and p.capital_id = item.city_id
      ) then raise exception 'Reviewed city must match the request' using errcode = '23514'; end if;
      perform party_review.require_source(event_row.official_url);
      -- Preserve the previous public poster. Private files never become public through approval.
      published := public.save_party_event(item.event_id, (publication - 'poster_url') ||
        jsonb_build_object('poster_url', poster), dances);
    else
      occurrence := jsonb_populate_record(null::public.party_occurrence_exceptions, publication);
      insert into public.party_occurrence_exceptions
        (party_id, original_date, cancelled, starts_at, ends_at, venue_name)
      values (item.event_id, item.original_date, item.action = 'cancel_occurrence',
        case when item.action = 'change_occurrence' then occurrence.starts_at end,
        case when item.action = 'change_occurrence' then occurrence.ends_at end,
        case when item.action = 'change_occurrence' then occurrence.venue_name end)
      on conflict (party_id, original_date) do update
        set cancelled = excluded.cancelled, starts_at = excluded.starts_at,
            ends_at = excluded.ends_at, venue_name = excluded.venue_name;
    end if;
  end if;
  update party_review.requests set status = decision, updated_at = now() where id = item.id;
  insert into party_review.decisions (request_id, revision, reviewer_id, decision, reason, event_id)
  values (item.id, item.revision, reviewer, decision, btrim(reason), published);
  return published;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('party-submission-posters', 'party-submission-posters', false, 4194304,
  array['image/jpeg', 'image/png', 'image/webp']);

create function party_review.can_access_poster(object_name text, is_upload boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and case when is_upload then storage.allow_only_operation('storage.object.upload')
      else storage.allow_any_operation(array['storage.object.get_authenticated',
        'storage.object.list', 'storage.object.list_v2', 'storage.object.upload'])
    end
    and exists (
    select 1 from party_review.requests r
     where r.owner_id is not null
       and split_part(object_name, '/', 1) = r.owner_id::text
       and split_part(object_name, '/', 2) = r.id::text
       and object_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
       and (
         (is_upload and r.owner_id = auth.uid() and r.status in ('pending','needs_changes'))
         or (not is_upload and (r.owner_id = auth.uid() or public.is_go_latin_admin()))
       )
  )
$$;

create policy submission_posters_read on storage.objects for select to authenticated
using (bucket_id = 'party-submission-posters' and party_review.can_access_poster(name, false));
create policy submission_posters_read_guard on storage.objects as restrictive for select to public
using (bucket_id <> 'party-submission-posters' or party_review.can_access_poster(name, false));

create policy submission_posters_insert on storage.objects for insert to authenticated
with check (bucket_id = 'party-submission-posters' and party_review.can_access_poster(name, true));
create policy submission_posters_insert_guard on storage.objects as restrictive for insert to public
with check (bucket_id <> 'party-submission-posters' or party_review.can_access_poster(name, true));

create policy submission_posters_update_guard on storage.objects as restrictive for update to public
using (bucket_id <> 'party-submission-posters') with check (bucket_id <> 'party-submission-posters');
create policy submission_posters_delete_guard on storage.objects as restrictive for delete to public
using (bucket_id <> 'party-submission-posters');

revoke all on all functions in schema party_review from public, anon, authenticated;
grant execute on function party_review.can_access_poster(text, boolean) to anon, authenticated;

revoke all on function public.submit_party_tip(text,text,text,uuid,date,text),
  public.party_tip_status(text), public.save_party_request(uuid,integer,text,text,text,uuid,date,jsonb),
  public.list_my_party_requests(), public.list_party_review_requests(), public.party_review_history(uuid),
  public.verify_party_organizer(uuid,text,uuid), public.review_party_request(uuid,integer,text,text,jsonb,public.dance[])
  from public, anon, authenticated;
grant execute on function public.submit_party_tip(text,text,text,uuid,date,text), public.party_tip_status(text) to anon, authenticated;
grant execute on function public.save_party_request(uuid,integer,text,text,text,uuid,date,jsonb),
  public.list_my_party_requests(), public.list_party_review_requests(), public.party_review_history(uuid),
  public.verify_party_organizer(uuid,text,uuid), public.review_party_request(uuid,integer,text,text,jsonb,public.dance[]) to authenticated;

commit;

