begin;

alter table public.parties
  drop constraint parties_event_kind_check,
  add constraint parties_event_kind_check
    check (event_kind in ('party', 'social', 'class', 'class_party')),
  add column venue_address text check (venue_address is null or btrim(venue_address) <> ''),
  add column venue_maps_url text check (venue_maps_url ~* '^https?://[^/?#@[:space:]]+([/?#][^[:space:]]*)?$'),
  add column class_starts_at timestamptz,
  add column party_starts_at timestamptz,
  add column price_currency text check (price_currency ~ '^[A-Z]{3}$'),
  add column entry_price numeric(12, 2) check (entry_price between 0 and 9999999999.99),
  add column class_price numeric(12, 2) check (class_price between 0 and 9999999999.99),
  add column salsa_class_price numeric(12, 2) check (salsa_class_price between 0 and 9999999999.99),
  add column bachata_class_price numeric(12, 2) check (bachata_class_price between 0 and 9999999999.99),
  add column package_price numeric(12, 2) check (package_price between 0 and 9999999999.99),
  add column entry_includes_class boolean,
  add constraint parties_price_requires_currency check (
    price_currency is not null or
    (entry_price is null and class_price is null and salsa_class_price is null
      and bachata_class_price is null and package_price is null)
  );

comment on column public.parties.entry_price is 'NULL is unknown; zero is confirmed free entry.';
comment on column public.parties.entry_includes_class is 'NULL is unknown; false means the entry price does not include a class.';

alter table public.party_occurrence_exceptions
  add column venue_address text check (venue_address is null or btrim(venue_address) <> ''),
  add column venue_maps_url text check (venue_maps_url ~* '^https?://[^/?#@[:space:]]+([/?#][^[:space:]]*)?$'),
  add constraint party_occurrence_cancelled_has_no_location check (
    not cancelled or (venue_address is null and venue_maps_url is null)
  );

-- Keep legacy columns and decisions. A gallery slot is only assigned to a
-- file that has its own rights record.
alter table party_review.poster_publications
  add column display_order smallint check (display_order between 1 and 5),
  add column is_representative boolean not null default false,
  add column poster_kind text check (poster_kind in ('event', 'class', 'price', 'schedule', 'other')),
  add column rights_evidence text,
  add column rights_scope text,
  add column revoked_at timestamptz,
  add constraint poster_gallery_requires_rights check (
    (display_order is null and not is_representative) or
    (display_order is not null and nullif(btrim(rights_evidence), '') is not null
      and nullif(btrim(rights_scope), '') is not null)
  );

create unique index poster_gallery_event_order
  on party_review.poster_publications(event_id, display_order)
  where display_order is not null and revoked_at is null;
create unique index poster_gallery_event_representative
  on party_review.poster_publications(event_id)
  where is_representative and revoked_at is null;

create function public.set_reviewed_poster_details(
  target_key text, gallery_position smallint, representative boolean, kind text, evidence text, scope text
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  reviewer uuid := party_review.require_admin();
  target_event uuid;
begin
  if gallery_position is null or gallery_position not between 1 and 5 or representative is null
     or nullif(btrim(evidence), '') is null or nullif(btrim(scope), '') is null then
    raise exception 'Gallery position and file-specific rights are required' using errcode = '23514';
  end if;
  select p.event_id into target_event from party_review.poster_publications p
   where p.object_key = target_key and p.reviewer_id = reviewer and p.revoked_at is null;
  if not found then
    raise exception 'Poster reservation is unavailable' using errcode = '42501';
  end if;

  -- Serialize changes to the same gallery, including a representative switch.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('party-gallery:' || target_event::text, 0)
  );
  if representative then
    update party_review.poster_publications p set is_representative = false
     where p.event_id = target_event and p.object_key <> target_key
       and p.is_representative and p.revoked_at is null;
  end if;
  update party_review.poster_publications p set
    display_order = gallery_position, is_representative = representative, poster_kind = kind,
    rights_evidence = btrim(evidence), rights_scope = btrim(scope), rights_confirmed_at = now()
   where p.object_key = target_key and p.reviewer_id = reviewer and p.revoked_at is null;
  if not found then
    raise exception 'Poster reservation is unavailable' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.set_reviewed_poster_details(text, smallint, boolean, text, text, text)
  from public, anon, authenticated;
grant execute on function public.set_reviewed_poster_details(text, smallint, boolean, text, text, text)
  to authenticated;

-- Existing private objects count toward the limit without moving or deleting them.
create table party_review.poster_upload_counts (
  request_id uuid primary key references party_review.requests(id) on delete cascade,
  file_count integer not null check (file_count >= 0)
);
alter table party_review.poster_upload_counts enable row level security;
revoke all on table party_review.poster_upload_counts from public, anon, authenticated;

-- Take the Storage writer lock before taking the initial count so an upload
-- cannot be omitted between the count and installing the trigger.
lock table storage.objects in share row exclusive mode;
insert into party_review.poster_upload_counts(request_id, file_count)
select r.id, count(*)::integer
  from storage.objects o
  join party_review.requests r on r.id::text = split_part(o.name, '/', 2)
 where o.bucket_id = 'party-submission-posters'
 group by r.id;

create function party_review.count_submission_poster()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  request uuid;
begin
  if tg_op = 'INSERT' then
    select r.id into request from party_review.requests r
     where r.id::text = split_part(new.name, '/', 2)
       and r.owner_id::text = split_part(new.name, '/', 1);
    if not found then
      raise exception 'Poster request not found' using errcode = '23503';
    end if;
    -- The row update locks and rechecks the cap for concurrent uploads.
    insert into party_review.poster_upload_counts as totals(request_id, file_count) values (request, 1)
    on conflict (request_id) do update set file_count = totals.file_count + 1
      where totals.file_count < 5;
    if not found then
      raise exception 'A request may have at most five posters' using errcode = '23514';
    end if;
    return new;
  end if;

  update party_review.poster_upload_counts as totals
     set file_count = totals.file_count - 1
    from party_review.requests r
   where totals.request_id = r.id
     and r.id::text = split_part(old.name, '/', 2)
     and totals.file_count > 0;
  return old;
end;
$$;
revoke all on function party_review.count_submission_poster() from public, anon, authenticated;

create trigger count_submission_poster_insert after insert on storage.objects
  for each row when (new.bucket_id = 'party-submission-posters')
  execute function party_review.count_submission_poster();
create trigger count_submission_poster_delete after delete on storage.objects
  for each row when (old.bucket_id = 'party-submission-posters')
  execute function party_review.count_submission_poster();

-- Keep the original upload gate and make a revocation effective for reservations
-- that have not yet been uploaded.
create or replace function party_review.can_upload_reviewed_poster(target_key text)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and public.is_go_latin_admin()
    and storage.allow_only_operation('storage.object.upload')
    and exists (
      select 1 from party_review.poster_publications p
      join party_review.requests r on r.id = p.request_id
      where p.object_key = target_key and p.reviewer_id = auth.uid()
        and p.attached_at is null and p.revoked_at is null and r.status = 'approved'
    )
$$;

-- Expose only presentation fields for attached, active and verified files.
create function public.list_party_gallery(target_event uuid)
returns table(object_key text, display_order smallint, is_representative boolean, poster_kind text)
language sql stable security definer set search_path = '' as $$
  select p.object_key, p.display_order, p.is_representative, p.poster_kind
    from party_review.poster_publications p
   where p.event_id = target_event
     and p.display_order is not null and p.attached_at is not null and p.revoked_at is null
     and exists (select 1 from storage.objects o where o.bucket_id = 'party-posters' and o.name = p.object_key)
   order by p.display_order
$$;
revoke all on function public.list_party_gallery(uuid) from public, anon, authenticated;
grant execute on function public.list_party_gallery(uuid) to anon, authenticated;

-- Extend the existing database entry points while preserving older payloads.
create or replace function public.save_party_event(event_id uuid, payload jsonb, dances public.dance[])
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  saved_id uuid;
  event_row public.parties;
begin
  if not coalesce(public.is_go_latin_admin(), false) then
    raise exception 'Admin access is required' using errcode = '42501';
  end if;
  event_row := jsonb_populate_record(null::public.parties, payload);
  if event_row.repeats_until is not null and event_row.repeats_until <
    (event_row.starts_at at time zone public.party_place_timezone(event_row.place_id))::date then
    raise exception 'Repeat end date precedes the first occurrence' using errcode = '23514';
  end if;
  if event_id is null then
    insert into public.parties (place_id, name, venue_name, starts_at, ends_at,
      official_url, source, source_checked, poster_url, event_kind, repeats_until,
      venue_address, venue_maps_url, class_starts_at, party_starts_at, price_currency,
      entry_price, class_price, salsa_class_price, bachata_class_price, package_price, entry_includes_class)
    values (event_row.place_id, event_row.name, event_row.venue_name, event_row.starts_at,
      event_row.ends_at, event_row.official_url, event_row.source, event_row.source_checked,
      event_row.poster_url, coalesce(event_row.event_kind, 'party'), event_row.repeats_until,
      event_row.venue_address, event_row.venue_maps_url, event_row.class_starts_at,
      event_row.party_starts_at, event_row.price_currency, event_row.entry_price, event_row.class_price,
      event_row.salsa_class_price, event_row.bachata_class_price, event_row.package_price, event_row.entry_includes_class)
    returning id into saved_id;
  else
    update public.parties as existing set
      place_id = event_row.place_id, name = event_row.name, venue_name = event_row.venue_name,
      starts_at = event_row.starts_at, ends_at = event_row.ends_at,
      official_url = event_row.official_url, source = event_row.source,
      source_checked = event_row.source_checked, poster_url = event_row.poster_url,
      event_kind = coalesce(event_row.event_kind, existing.event_kind), repeats_until = event_row.repeats_until,
      venue_address = case when payload ? 'venue_address' then event_row.venue_address
        when existing.venue_name = event_row.venue_name then existing.venue_address end,
      venue_maps_url = case when payload ? 'venue_maps_url' then event_row.venue_maps_url
        when existing.venue_name = event_row.venue_name then existing.venue_maps_url end,
      class_starts_at = case when payload ? 'class_starts_at' then event_row.class_starts_at else existing.class_starts_at end,
      party_starts_at = case when payload ? 'party_starts_at' then event_row.party_starts_at else existing.party_starts_at end,
      price_currency = case when payload ? 'price_currency' then event_row.price_currency else existing.price_currency end,
      entry_price = case when payload ? 'entry_price' then event_row.entry_price else existing.entry_price end,
      class_price = case when payload ? 'class_price' then event_row.class_price else existing.class_price end,
      salsa_class_price = case when payload ? 'salsa_class_price' then event_row.salsa_class_price else existing.salsa_class_price end,
      bachata_class_price = case when payload ? 'bachata_class_price' then event_row.bachata_class_price else existing.bachata_class_price end,
      package_price = case when payload ? 'package_price' then event_row.package_price else existing.package_price end,
      entry_includes_class = case when payload ? 'entry_includes_class' then event_row.entry_includes_class else existing.entry_includes_class end
    where existing.id = event_id returning existing.id into strict saved_id;
  end if;
  delete from public.party_dances where party_id = saved_id;
  insert into public.party_dances (party_id, dance)
    select distinct saved_id, dance from unnest(dances) as entries(dance);
  return saved_id;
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

commit;
