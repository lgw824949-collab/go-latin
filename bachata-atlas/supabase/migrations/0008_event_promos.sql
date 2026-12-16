begin;
-- Requires 0007. Lock out writes while copying and removing the old fields.
set local lock_timeout = '5s';
lock table public.events in access exclusive mode;

create table public.event_promos (
  event_id uuid primary key references public.events(id) on delete cascade,
  promo_code text check (char_length(promo_code) between 1 and 40),
  promo_discount_text text check (char_length(promo_discount_text) between 1 and 80),
  promo_url text check (promo_url is null or promo_url ~ '^https://'),
  promo_active boolean not null default false,
  promo_expires_at timestamptz,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.event_promos enable row level security;
revoke all on public.event_promos from public, anon, authenticated, service_role;

insert into public.event_promos
  (event_id, promo_code, promo_discount_text, promo_url, promo_active, promo_expires_at)
select id, promo_code, promo_discount_text, promo_url, promo_active, promo_expires_at
from public.events
where promo_active or promo_code is not null or promo_discount_text is not null
   or promo_url is not null or promo_expires_at is not null;

-- RESTRICT prevents dropping dependent objects. Preserve the original view ACL.
drop view public.events_public;
create view public.events_public with (security_invoker = true) as
  select e.id, e.slug, e.name, e.city, e.country, e.country_code, e.continent,
    e.start_date, e.end_date, e.date_label, e.dance_types, e.competition,
    e.note, e.lat, e.lng, e.official_url, e.organizer_id, e.is_verified,
    e.needs_check, e.listing_status, e.source, e.created_at, e.updated_at,
    e.city_en, e.country_en, e.social_url, e.source_checked_at,
    case
      when (now() at time zone 'Asia/Seoul')::date between e.start_date and e.end_date then 'live'
      when (now() at time zone 'Asia/Seoul')::date < e.start_date then 'upcoming'
      else 'ended'
    end as status
  from public.events e
  where e.listing_status = 'published';
grant all on public.events_public to anon, authenticated, service_role;

alter table public.events
  drop column promo_code,
  drop column promo_discount_text,
  drop column promo_url,
  drop column promo_active,
  drop column promo_expires_at;

-- Owner privileges are intentional. Expose only eligible promos for published events.
create view public.event_promos_public
with (security_invoker = false, security_barrier = true) as
  select p.event_id, p.promo_code, p.promo_discount_text, p.promo_url
  from public.event_promos p
  join public.events_public e on e.id = p.event_id
  where p.promo_active
    and (p.promo_expires_at is null or p.promo_expires_at > now())
    and p.promo_url ~ '^https://[^[:space:]/?#]+';
revoke all on public.event_promos_public from public, anon, authenticated, service_role;
grant select on public.event_promos_public to anon, authenticated;

create or replace function public.log_event_click(p_event_id text, p_link_type text, p_lang text)
returns void language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_id uuid;
  v_time timestamptz;
begin
  if p_link_type is null or p_link_type not in ('official','social','promo')
     or p_lang is null or p_lang not in ('en','ko') then return; end if;
  v_id := p_event_id::uuid;
  if not exists (
    select 1 from public.events_public e where e.id = v_id
    and case when p_link_type = 'promo' then exists (
               select 1 from public.event_promos_public p where p.event_id = v_id
             )
             else (case p_link_type when 'official' then e.official_url else e.social_url end)
               ~* '^https?://[^[:space:]/?#]+'
        end
  ) then return; end if;

  -- Serialize each event/link pair, including concurrent RPC calls.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_id::text || ':' || p_link_type, 0));
  v_time := clock_timestamp();
  if (select count(*) from public.event_clicks
      where event_id = v_id and link_type = p_link_type
        and clicked_at > v_time - interval '60 seconds') >= 20 then return; end if;
  insert into public.event_clicks(event_id,link_type,lang,clicked_at)
  values (v_id,p_link_type,p_lang,v_time);
exception when others then
  return;
end;
$$;

create function public.admin_get_promo(p_event_id uuid)
returns table(promo_code text, promo_discount_text text, promo_url text,
              promo_active boolean, promo_expires_at timestamptz)
language plpgsql security definer set search_path = pg_catalog as $$
begin
  if public.is_admin() is not true then
    raise exception 'Admin required' using errcode = '42501';
  end if;
  return query
    select p.promo_code, p.promo_discount_text, p.promo_url, p.promo_active, p.promo_expires_at
    from public.event_promos p where p.event_id = p_event_id;
end;
$$;

create function public.admin_set_promo(p_event_id uuid, p_code text, p_discount text,
  p_url text, p_active boolean, p_expires timestamptz)
returns void language plpgsql security definer set search_path = pg_catalog as $$
begin
  if public.is_admin() is not true then
    raise exception 'Admin required' using errcode = '42501';
  end if;
  insert into public.event_promos
    (event_id, promo_code, promo_discount_text, promo_url, promo_active, promo_expires_at,
     updated_at, updated_by)
  values (p_event_id, p_code, p_discount, p_url, p_active, p_expires, clock_timestamp(), auth.uid())
  on conflict (event_id) do update set
    promo_code = excluded.promo_code,
    promo_discount_text = excluded.promo_discount_text,
    promo_url = excluded.promo_url,
    promo_active = excluded.promo_active,
    promo_expires_at = excluded.promo_expires_at,
    updated_at = excluded.updated_at,
    updated_by = excluded.updated_by;
end;
$$;
revoke all on function public.admin_get_promo(uuid),
  public.admin_set_promo(uuid,text,text,text,boolean,timestamptz)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_get_promo(uuid),
  public.admin_set_promo(uuid,text,text,text,boolean,timestamptz) to authenticated;

revoke truncate, references, trigger on
  public.events, public.organizers, public.ad_slots, public.ad_bookings, public.admins,
  public.event_clicks, public.email_subscribers, public.promo_sales_reports, public.event_promos
  from anon, authenticated;
commit;
