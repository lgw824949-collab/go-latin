-- PARTY events and dances. Does not alter party places, capitals, venues,
-- bar RLS, or save_admin_bar. Does not create party ads.
-- Instants are absolute. Local dates use party_place_timezone().
-- A bad poster URL is cleared. It does not reject the event.
-- The same place, folded name, folded venue name, and overlapping
-- half-open interval is rejected. A different venue name is not.

begin;

create function public.party_place_timezone(place_id uuid)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select case
    when place.capital_id is null then place.timezone
    else (
      select capital.timezone
      from public.capitals as capital
      where capital.id = place.capital_id
    )
  end
  from public.party_places as place
  where place.id = party_place_timezone.place_id;
$$;

comment on function public.party_place_timezone(uuid) is
  'IANA timezone for a PARTY place. Capital places read capitals.timezone.';

revoke all on function public.party_place_timezone(uuid) from public;
grant execute on function public.party_place_timezone(uuid) to anon, authenticated;

create function public.parties_enforce()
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
      and existing.starts_at < new.ends_at
      and new.starts_at < existing.ends_at
      and existing.id is distinct from new.id
  ) then
    raise exception 'party overlaps an existing party with the same name and venue'
      using errcode = '23505';
  end if;

  return new;
end;
$$;

create function public.parties_require_dance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  party uuid;
begin
  if tg_table_name = 'parties' then
    party := coalesce(new.id, old.id);
  else
    party := coalesce(new.party_id, old.party_id);
  end if;

  if not exists (
    select 1
    from public.parties
    where id = party
  ) then
    return null;
  end if;

  if not exists (
    select 1
    from public.party_dances
    where party_id = party
  ) then
    raise exception 'party needs at least one dance'
      using errcode = '23514';
  end if;

  return null;
end;
$$;

revoke all on function public.parties_enforce() from public, anon, authenticated;
revoke all on function public.parties_require_dance() from public, anon, authenticated;

create table public.parties (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.party_places (id) on delete restrict,
  name text not null,
  venue_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  official_url text not null,
  source text not null,
  source_checked date not null,
  poster_url text,
  constraint parties_interval check (starts_at < ends_at),
  constraint parties_name_folded check (public.party_fold(name) <> ''),
  constraint parties_venue_folded check (public.party_fold(venue_name) <> ''),
  constraint parties_source_folded check (public.party_fold(source) <> ''),
  constraint parties_official_url check (official_url ~* '^https?://[^[:space:]]+$'),
  constraint parties_poster_url check (
    poster_url is null or poster_url ~* '^https?://[^[:space:]]+$'
  )
);

comment on table public.parties is
  'One PARTY event. starts_at and ends_at are absolute and half-open. venue_name is the event venue, not a BAR row.';

comment on column public.parties.poster_url is
  'Optional http(s) poster. An invalid value is stored as null and does not reject the event.';

create index parties_place_id_starts_at_idx
  on public.parties (place_id, starts_at);

create trigger parties_enforce
  before insert or update on public.parties
  for each row
  execute function public.parties_enforce();

create constraint trigger parties_require_dance
  after insert or update on public.parties
  deferrable initially deferred
  for each row
  execute function public.parties_require_dance();

create table public.party_dances (
  party_id uuid not null references public.parties (id) on delete cascade,
  dance public.dance not null,
  primary key (party_id, dance)
);

comment on table public.party_dances is
  'Dances for one PARTY event. A saved event has at least one of salsa, bachata, or kizomba.';

create constraint trigger party_dances_require_dance
  after insert or update or delete on public.party_dances
  deferrable initially deferred
  for each row
  execute function public.parties_require_dance();

alter table public.parties enable row level security;
alter table public.party_dances enable row level security;

create policy "public read parties"
  on public.parties for select
  using (true);

create policy "admin insert parties"
  on public.parties for insert
  to authenticated
  with check (public.is_go_latin_admin());

create policy "admin update parties"
  on public.parties for update
  to authenticated
  using (public.is_go_latin_admin())
  with check (public.is_go_latin_admin());

create policy "admin delete parties"
  on public.parties for delete
  to authenticated
  using (public.is_go_latin_admin());

create policy "public read party_dances"
  on public.party_dances for select
  using (true);

create policy "admin insert party_dances"
  on public.party_dances for insert
  to authenticated
  with check (public.is_go_latin_admin());

create policy "admin update party_dances"
  on public.party_dances for update
  to authenticated
  using (public.is_go_latin_admin())
  with check (public.is_go_latin_admin());

create policy "admin delete party_dances"
  on public.party_dances for delete
  to authenticated
  using (public.is_go_latin_admin());

revoke all on table public.parties from public, anon, authenticated;
revoke all on table public.party_dances from public, anon, authenticated;

grant select on table public.parties to anon, authenticated;
grant select on table public.party_dances to anon, authenticated;
grant insert, update, delete on table public.parties to authenticated;
grant insert, update, delete on table public.party_dances to authenticated;

commit;
