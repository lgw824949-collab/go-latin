-- Simple host party listing for Seoul, Bangkok, and Hanoi.
-- Write access is restricted to administrators.
-- Does not alter capitals, venues, party_places, parties, dance enum,
-- bar RLS, or save_admin_bar. Does not GRANT insert on those tables.

begin;

create table public.simple_parties (
  id uuid primary key default gen_random_uuid(),
  capital_id text not null references public.capitals (id) on delete restrict,
  venue_id uuid references public.venues (id) on delete set null,
  venue_name text not null,
  sns_url text not null,
  poster_url text not null,
  starts_at timestamptz not null,
  genre text not null,
  created_at timestamptz not null default now(),
  constraint simple_parties_city check (capital_id in ('seoul', 'bangkok', 'hanoi')),
  constraint simple_parties_venue_name check (btrim(venue_name) <> ''),
  constraint simple_parties_genre check (genre in ('salsa', 'bachata', 'kizomba', 'mixed')),
  constraint simple_parties_sns_url check (sns_url ~* '^https?://[^[:space:]]+$'),
  constraint simple_parties_poster_url check (poster_url ~* '^https?://[^[:space:]]+$')
);

comment on table public.simple_parties is
  'Host-submitted party with one poster and minimum fields. Phase 1: Seoul, Bangkok, Hanoi only.';

create index simple_parties_city_starts_at_idx
  on public.simple_parties (capital_id, starts_at);

alter table public.simple_parties enable row level security;

create policy "public read simple_parties"
  on public.simple_parties for select
  using (true);

revoke all on table public.simple_parties from public, anon, authenticated;
grant select on table public.simple_parties to anon, authenticated;

create function public.submit_simple_party(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  city text;
  genre text;
  venue_name text;
  sns_url text;
  poster_url text;
  venue_id uuid;
  starts_at timestamptz;
  new_id uuid;
begin
  if auth.uid() is null or not public.is_go_latin_admin() then
    raise exception 'Administrator required' using errcode = '42501';
  end if;

  city := nullif(btrim(payload ->> 'capital_id'), '');
  genre := nullif(btrim(payload ->> 'genre'), '');
  venue_name := regexp_replace(btrim(payload ->> 'venue_name'), '\s+', ' ', 'g');
  sns_url := btrim(payload ->> 'sns_url');
  poster_url := btrim(payload ->> 'poster_url');
  starts_at := (payload ->> 'starts_at')::timestamptz;

  if payload ? 'venue_id' and nullif(btrim(payload ->> 'venue_id'), '') is not null then
    venue_id := (payload ->> 'venue_id')::uuid;
  else
    venue_id := null;
  end if;

  if city is null or city not in ('seoul', 'bangkok', 'hanoi') then
    raise exception 'city must be seoul, bangkok, or hanoi' using errcode = '23514';
  end if;
  if genre is null or genre not in ('salsa', 'bachata', 'kizomba', 'mixed') then
    raise exception 'genre must be salsa, bachata, kizomba, or mixed' using errcode = '23514';
  end if;
  if venue_name is null or venue_name = '' then
    raise exception 'venue name is required' using errcode = '23514';
  end if;
  if sns_url is null or sns_url !~* '^https?://[^[:space:]]+$' then
    raise exception 'sns url must be http or https' using errcode = '23514';
  end if;
  if poster_url is null or poster_url !~* '^https?://[^[:space:]]+$' then
    raise exception 'poster url must be http or https' using errcode = '23514';
  end if;
  if starts_at is null then
    raise exception 'start time is required' using errcode = '23514';
  end if;
  if venue_id is not null and not exists (
    select 1 from public.venues as venue
    where venue.id = venue_id and venue.capital_id = city
  ) then
    raise exception 'venue must belong to the selected city' using errcode = '23514';
  end if;

  insert into public.simple_parties (
    capital_id, venue_id, venue_name, sns_url, poster_url, starts_at, genre
  ) values (
    city, venue_id, venue_name, sns_url, poster_url, starts_at, genre
  ) returning id into new_id;

  return new_id;
end;
$$;

comment on function public.submit_simple_party(jsonb) is
  'Administrator-only registration for the legacy simple party directory.';

revoke all on function public.submit_simple_party(jsonb) from public, anon, authenticated;
grant execute on function public.submit_simple_party(jsonb) to authenticated;

insert into storage.buckets (id, name, public)
values ('simple-party-posters', 'simple-party-posters', true)
on conflict (id) do nothing;

commit;
