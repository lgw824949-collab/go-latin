-- PARTY places and aliases. Not applied by this migration's authoring task.
-- Does not change capitals, venues, bar RLS, bar grants, or save_admin_bar.
-- Does not create parties or party_ads.
-- A place delete is rejected once those later tables have rows in place_id.
-- Later migrations must also reference party_places(id) on delete restrict.

begin;

create function public.party_fold(raw text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when raw is null then null
    else regexp_replace(
      regexp_replace(
        lower(normalize(btrim(raw), nfd)),
        '[' || chr(768) || '-' || chr(879) || ']',
        '',
        'g'
      ),
      '\s+',
      ' ',
      'g'
    )
  end;
$$;

comment on function public.party_fold(text) is
  'Case- and accent-insensitive place key. Trims and collapses whitespace. Does not transliterate letters that Unicode leaves unchanged, such as đ.';

revoke all on function public.party_fold(text) from public;
revoke all on function public.party_fold(text) from anon;
grant execute on function public.party_fold(text) to authenticated;

create function public.party_places_enforce()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  folded_city text;
begin
  if new.capital_id is not null then
    if new.city is not null
      or new.admin_area is not null
      or new.country is not null
      or new.iso2 is not null
      or new.timezone is not null
    then
      raise exception 'capital party place stores only capital_id'
        using errcode = '23514';
    end if;
    return new;
  end if;

  new.city := regexp_replace(btrim(new.city), '\s+', ' ', 'g');
  new.country := regexp_replace(btrim(new.country), '\s+', ' ', 'g');
  new.timezone := btrim(new.timezone);
  if new.admin_area is not null then
    new.admin_area := nullif(regexp_replace(btrim(new.admin_area), '\s+', ' ', 'g'), '');
  end if;
  if new.iso2 is not null then
    new.iso2 := upper(btrim(new.iso2::text));
  end if;

  folded_city := public.party_fold(new.city);
  if folded_city is not null and folded_city <> '' then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended('go-latin-party-name:' || folded_city, 0)
    );
  end if;

  if new.timezone is null
    or not exists (
      select 1
      from pg_catalog.pg_timezone_names
      where name = new.timezone
    )
  then
    raise exception 'timezone must be an IANA name'
      using errcode = '23514';
  end if;

  if exists (
    select 1
    from public.capitals as capital
    where capital.iso2 = new.iso2
      and public.party_fold(capital.city) = folded_city
  ) then
    raise exception 'city matches a capital; use capital_id'
      using errcode = '23505';
  end if;

  if exists (
    select 1
    from public.party_place_aliases as alias_row
    where public.party_fold(alias_row.alias) = folded_city
  ) then
    raise exception 'city matches a party place alias'
      using errcode = '23505';
  end if;

  return new;
end;
$$;

create function public.party_place_aliases_enforce()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  folded text;
begin
  new.alias := regexp_replace(btrim(new.alias), '\s+', ' ', 'g');
  folded := public.party_fold(new.alias);

  if folded is not null and folded <> '' then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended('go-latin-party-name:' || folded, 0)
    );
  end if;

  if exists (
    select 1
    from public.party_places as place
    where place.capital_id is null
      and public.party_fold(place.city) = folded
  ) or exists (
    select 1
    from public.capitals as capital
    where public.party_fold(capital.city) = folded
  ) then
    raise exception 'alias matches an official place name'
      using errcode = '23505';
  end if;

  return new;
end;
$$;

create function public.party_place_delete_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  child_count bigint;
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'parties'
      and column_name = 'place_id'
  ) then
    execute 'select count(*) from public.parties where place_id = $1'
      into child_count
      using old.id;
    if child_count > 0 then
      raise exception 'party place is referenced by parties'
        using errcode = '23503';
    end if;
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'party_ads'
      and column_name = 'place_id'
  ) then
    execute 'select count(*) from public.party_ads where place_id = $1'
      into child_count
      using old.id;
    if child_count > 0 then
      raise exception 'party place is referenced by party ads'
        using errcode = '23503';
    end if;
  end if;

  return old;
end;
$$;

comment on function public.party_place_delete_guard() is
  'Rejects a place delete when public.parties.place_id or public.party_ads.place_id points at it. Those tables are not created here.';

revoke all on function public.party_places_enforce() from public, anon, authenticated;
revoke all on function public.party_place_aliases_enforce() from public, anon, authenticated;
revoke all on function public.party_place_delete_guard() from public, anon, authenticated;

create table public.party_places (
  id uuid primary key default gen_random_uuid(),
  capital_id text unique references public.capitals (id) on delete restrict,
  city text,
  admin_area text,
  country text,
  iso2 char(2),
  timezone text,
  constraint party_places_kind check (
    (
      capital_id is not null
      and city is null
      and admin_area is null
      and country is null
      and iso2 is null
      and timezone is null
    )
    or (
      capital_id is null
      and city is not null
      and country is not null
      and iso2 is not null
      and timezone is not null
    )
  ),
  constraint party_places_iso2 check (iso2 is null or iso2 ~ '^[A-Z]{2}$'),
  constraint party_places_city_folded check (city is null or public.party_fold(city) <> ''),
  constraint party_places_admin_folded check (
    admin_area is null or public.party_fold(admin_area) <> ''
  ),
  constraint party_places_country_folded check (
    country is null or public.party_fold(country) <> ''
  )
);

comment on table public.party_places is
  'One PARTY place. Capital places store only capital_id. Other cities store their own country, name, and IANA timezone.';

create unique index party_places_free_city_key
  on public.party_places (
    iso2,
    public.party_fold(city),
    public.party_fold(coalesce(admin_area, ''))
  )
  where capital_id is null;

create trigger party_places_enforce
  before insert or update on public.party_places
  for each row
  execute function public.party_places_enforce();

create trigger party_places_delete_guard
  before delete on public.party_places
  for each row
  execute function public.party_place_delete_guard();

create table public.party_place_aliases (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.party_places (id) on delete cascade,
  alias text not null,
  constraint party_place_aliases_folded check (public.party_fold(alias) <> '')
);

comment on table public.party_place_aliases is
  'Alternate spellings of a PARTY place. Folded aliases are unique and cannot copy an official city name.';

create unique index party_place_aliases_fold_key
  on public.party_place_aliases (public.party_fold(alias));

create index party_place_aliases_place_id_idx
  on public.party_place_aliases (place_id);

create trigger party_place_aliases_enforce
  before insert or update on public.party_place_aliases
  for each row
  execute function public.party_place_aliases_enforce();

alter table public.party_places enable row level security;
alter table public.party_place_aliases enable row level security;

create policy "public read party_places"
  on public.party_places for select
  using (true);

create policy "admin insert party_places"
  on public.party_places for insert
  to authenticated
  with check (public.is_go_latin_admin());

create policy "admin update party_places"
  on public.party_places for update
  to authenticated
  using (public.is_go_latin_admin())
  with check (public.is_go_latin_admin());

create policy "admin delete party_places"
  on public.party_places for delete
  to authenticated
  using (public.is_go_latin_admin());

create policy "public read party_place_aliases"
  on public.party_place_aliases for select
  using (true);

create policy "admin insert party_place_aliases"
  on public.party_place_aliases for insert
  to authenticated
  with check (public.is_go_latin_admin());

create policy "admin update party_place_aliases"
  on public.party_place_aliases for update
  to authenticated
  using (public.is_go_latin_admin())
  with check (public.is_go_latin_admin());

create policy "admin delete party_place_aliases"
  on public.party_place_aliases for delete
  to authenticated
  using (public.is_go_latin_admin());

revoke all on table public.party_places from public, anon, authenticated;
revoke all on table public.party_place_aliases from public, anon, authenticated;

grant select on table public.party_places to anon, authenticated;
grant select on table public.party_place_aliases to anon, authenticated;
grant insert, update, delete on table public.party_places to authenticated;
grant insert, update, delete on table public.party_place_aliases to authenticated;

commit;
