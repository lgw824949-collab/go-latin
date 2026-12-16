begin;
set local lock_timeout = '5s';
lock table public.events, public.event_promos in access exclusive mode;
do $guard$
begin
  if exists (select from public.event_promos) then
    raise exception 'Rollback blocked: event_promos is not empty';
  end if;
end;
$guard$;

drop view public.event_promos_public;
drop function public.admin_get_promo(uuid);
drop function public.admin_set_promo(uuid,text,text,text,boolean,timestamptz);

alter table public.events
  add column promo_code text check (char_length(promo_code) between 1 and 40),
  add column promo_discount_text text check (char_length(promo_discount_text) between 1 and 80),
  add column promo_url text check (promo_url is null or promo_url ~ '^https://'),
  add column promo_active boolean not null default false,
  add column promo_expires_at timestamptz;

-- Preserve the 28 original fields; visibility here applies only to the view.
create or replace view public.events_public with (security_invoker = true) as
  select e.id, e.slug, e.name, e.city, e.country, e.country_code, e.continent,
    e.start_date, e.end_date, e.date_label, e.dance_types, e.competition,
    e.note, e.lat, e.lng, e.official_url, e.organizer_id, e.is_verified,
    e.needs_check, e.listing_status, e.source, e.created_at, e.updated_at,
    e.city_en, e.country_en, e.social_url, e.source_checked_at,
    case
      when (now() at time zone 'Asia/Seoul')::date between e.start_date and e.end_date then 'live'
      when (now() at time zone 'Asia/Seoul')::date < e.start_date then 'upcoming'
      else 'ended'
    end as status,
    case when e.promo_active and (e.promo_expires_at is null or e.promo_expires_at > now())
      then e.promo_code end as promo_code,
    case when e.promo_active and (e.promo_expires_at is null or e.promo_expires_at > now())
      then e.promo_discount_text end as promo_discount_text,
    case when e.promo_active and (e.promo_expires_at is null or e.promo_expires_at > now())
      then e.promo_url end as promo_url
  from public.events e
  where e.listing_status = 'published';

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
    and case when p_link_type = 'promo' then e.promo_url is not null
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

-- Only these five tables had these grants before 0008.
grant truncate, references, trigger on
  public.events, public.organizers, public.ad_slots, public.ad_bookings, public.admins
  to anon, authenticated;

drop table public.event_promos;
commit;
