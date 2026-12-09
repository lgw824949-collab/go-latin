-- Adds countries from the current capital rows and marks those rows as capitals.
-- Does not change capital ids, stored country names, images, or venue rows.
-- capitals.iso2 keeps check capitals_iso2. That check is a format check, not a unique constraint.
-- One country can hold more than one city. This file does not add a unique index on capitals.iso2.
-- Requires the 195-capital directory and preserves the venue IDs and links present at execution.
-- A later statement failure rolls the whole call back.
-- Run again only while the capital count still matches and every capital remains is_capital true.

begin;

do $guard$
declare
  v_capitals integer;
  v_conflict integer;
begin
  select count(*) into v_capitals from public.capitals;
  if v_capitals <> 195 then
    raise exception 'capital count is %', v_capitals;
  end if;

  select count(*) into v_conflict
  from (
    select iso2
    from public.capitals
    group by iso2
    having count(distinct country) > 1
        or count(distinct continent) > 1
  ) as conflicts;

  if v_conflict <> 0 then
    raise exception 'an iso2 belongs to more than one country';
  end if;
end
$guard$;

create temporary table country_migration_capitals on commit drop as
select id, iso2, country, city
from public.capitals;

create temporary table country_migration_venues on commit drop as
select id, capital_id
from public.venues;

create table if not exists public.countries (
  iso2 char(2) primary key,
  name text not null,
  continent public.continent not null,
  slug text not null,
  constraint countries_iso2 check (iso2 ~ '^[A-Z]{2}$'),
  constraint countries_name check (btrim(name) <> ''),
  constraint countries_slug check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint countries_slug_key unique (slug)
);

insert into public.countries (iso2, name, continent, slug)
select
  source.iso2,
  source.country,
  source.continent,
  trim(both '-' from regexp_replace(
    lower(translate(source.country, 'üãéí', 'uaei')),
    '[^a-z0-9]+',
    '-',
    'g'
  ))
from (
  select
    iso2,
    min(country) as country,
    min(continent) as continent
  from public.capitals
  group by iso2
) as source
on conflict (iso2) do nothing;

alter table public.capitals
  add column if not exists is_capital boolean not null default true;

do $fkey$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'capitals_iso2_country_fkey'
      and conrelid = 'public.capitals'::regclass
  ) then
    alter table public.capitals
      add constraint capitals_iso2_country_fkey
      foreign key (iso2) references public.countries (iso2);
  end if;
end
$fkey$;

alter table public.countries enable row level security;

drop policy if exists "public read countries" on public.countries;
create policy "public read countries"
  on public.countries
  for select
  to anon, authenticated
  using (true);

revoke all on table public.countries from public, anon, authenticated;
grant select on table public.countries to anon, authenticated;

do $check$
declare
  v_capitals integer;
  v_countries integer;
  v_changed integer;
  v_unmarked integer;
  v_unlinked integer;
begin
  select count(*) into v_capitals from public.capitals;
  select count(*) into v_countries from public.countries;
  if v_capitals <> 195 then
    raise exception 'capital count is %', v_capitals;
  end if;
  if v_countries <> 195 then
    raise exception 'country count is %', v_countries;
  end if;

  select count(*) into v_changed
  from country_migration_capitals as before
  full join public.capitals as after on after.id = before.id
  where before.id is null
     or after.id is null
     or before.iso2 is distinct from after.iso2
     or before.country is distinct from after.country
     or before.city is distinct from after.city;

  if v_changed <> 0 then
    raise exception 'capital identity changed';
  end if;

  select count(*) into v_changed
  from country_migration_venues as before
  full join public.venues as after on after.id = before.id
  where before.id is null
     or after.id is null
     or before.capital_id is distinct from after.capital_id;

  if v_changed <> 0 then
    raise exception 'venue link changed';
  end if;

  select count(*) into v_unmarked
  from public.capitals
  where is_capital is distinct from true;

  if v_unmarked <> 0 then
    raise exception 'existing capital flag changed';
  end if;

  select count(*) into v_unlinked
  from public.capitals as city
  left join public.countries as country on country.iso2 = city.iso2
  where country.iso2 is null;

  if v_unlinked <> 0 then
    raise exception 'capital iso2 is missing a country';
  end if;
end
$check$;

commit;
