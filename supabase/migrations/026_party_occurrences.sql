begin;

alter table public.parties
  alter column ends_at drop not null,
  add column event_kind text not null default 'party'
    check (event_kind in ('party', 'social')),
  add column repeats_until date;

-- Preserve exact-start duplicate protection when an end time is unknown.
create or replace function public.parties_enforce()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  folded_name text;
  folded_venue text;
begin
  new.name := regexp_replace(btrim(new.name), '\s+', ' ', 'g');
  new.venue_name := regexp_replace(btrim(new.venue_name), '\s+', ' ', 'g');
  new.source := regexp_replace(btrim(new.source), '\s+', ' ', 'g');
  new.official_url := btrim(new.official_url);

  if new.poster_url is null or btrim(new.poster_url) = '' then
    new.poster_url := null;
  elsif btrim(new.poster_url) ~* '^https?://[^[:space:]]+$' then
    new.poster_url := btrim(new.poster_url);
  else
    new.poster_url := null;
  end if;

  if new.official_url !~* '^https?://[^[:space:]]+$' then
    raise exception 'official url must be http or https'
      using errcode = '23514';
  end if;

  folded_name := public.party_fold(new.name);
  folded_venue := public.party_fold(new.venue_name);
  if folded_name is not null and folded_name <> ''
    and folded_venue is not null and folded_venue <> ''
  then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(
        'go-latin-party-event:'
          || new.place_id::text
          || ':'
          || folded_name
          || ':'
          || folded_venue,
        0
      )
    );
  end if;

  if exists (
    select 1
    from public.parties as existing
    where existing.place_id = new.place_id
      and public.party_fold(existing.name) = folded_name
      and public.party_fold(existing.venue_name) = folded_venue
      and (existing.starts_at = new.starts_at or (existing.starts_at < coalesce(new.ends_at, new.starts_at)
      and new.starts_at < coalesce(existing.ends_at, existing.starts_at)))
      and existing.id is distinct from new.id
  ) then
    raise exception 'party overlaps an existing party with the same name and venue'
      using errcode = '23505';
  end if;

  return new;
end;
$$;

create table public.party_occurrence_exceptions (
  party_id uuid not null references public.parties(id) on delete cascade,
  original_date date not null,
  cancelled boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  venue_name text,
  primary key (party_id, original_date),
  check (ends_at is null or (starts_at is not null and starts_at < ends_at)),
  check (venue_name is null or btrim(venue_name) <> ''),
  check (
    (cancelled and starts_at is null and ends_at is null and venue_name is null)
    or (not cancelled and starts_at is not null)
  )
);

alter table public.party_occurrence_exceptions enable row level security;
create policy "public read party occurrence exceptions"
  on public.party_occurrence_exceptions for select to anon, authenticated using (true);
create policy "admin write party occurrence exceptions"
  on public.party_occurrence_exceptions for all to authenticated
  using (public.is_go_latin_admin()) with check (public.is_go_latin_admin());
revoke all on public.party_occurrence_exceptions from public, anon, authenticated;
grant select on public.party_occurrence_exceptions to anon, authenticated;
grant insert, update, delete on public.party_occurrence_exceptions to authenticated;

-- An event and its required dances must be saved in one transaction.
create function public.save_party_event(event_id uuid, payload jsonb, dances public.dance[])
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
      official_url, source, source_checked, poster_url, event_kind, repeats_until)
    values (event_row.place_id, event_row.name, event_row.venue_name, event_row.starts_at,
      event_row.ends_at, event_row.official_url, event_row.source, event_row.source_checked,
      event_row.poster_url, coalesce(event_row.event_kind, 'party'), event_row.repeats_until)
    returning id into saved_id;
  else
    update public.parties set
      place_id = event_row.place_id, name = event_row.name, venue_name = event_row.venue_name,
      starts_at = event_row.starts_at, ends_at = event_row.ends_at,
      official_url = event_row.official_url, source = event_row.source,
      source_checked = event_row.source_checked, poster_url = event_row.poster_url,
      event_kind = coalesce(event_row.event_kind, 'party'), repeats_until = event_row.repeats_until
    where id = event_id returning id into strict saved_id;
  end if;
  delete from public.party_dances where party_id = saved_id;
  insert into public.party_dances (party_id, dance)
    select distinct saved_id, dance from unnest(dances) as entries(dance);
  return saved_id;
end;
$$;

revoke all on function public.save_party_event(uuid, jsonb, public.dance[]) from public, anon, authenticated;
grant execute on function public.save_party_event(uuid, jsonb, public.dance[]) to authenticated;

commit;

