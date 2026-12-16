begin;
-- Exclude concurrent writes between the data guard and column removal.
lock table public.events in access exclusive mode;
do $guard$
begin
  if exists (select from public.events where promo_active or promo_code is not null
      or promo_discount_text is not null or promo_url is not null or promo_expires_at is not null)
  then raise exception 'Rollback blocked: promo data exists'; end if;
end;
$guard$;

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
    and (p_link_type = 'promo' or (case p_link_type when 'official' then e.official_url else e.social_url end)
      ~* '^https?://[^[:space:]/?#]+')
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

-- PostgreSQL cannot remove view columns with CREATE OR REPLACE. No CASCADE.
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
commit;
