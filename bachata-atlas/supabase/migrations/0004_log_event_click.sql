create function public.log_event_click(p_event_id text, p_link_type text, p_lang text)
returns void language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
  v_time timestamptz;
begin
  if p_link_type is null or p_link_type not in ('official','social')
     or p_lang is null or p_lang not in ('en','ko') then return; end if;
  v_id := p_event_id::uuid;
  if not exists (
    select 1 from public.events_public e where e.id = v_id
    and (case p_link_type when 'official' then e.official_url else e.social_url end)
      ~* '^https?://[^[:space:]/?#]+'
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
revoke all on function public.log_event_click(text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.log_event_click(text,text,text) to anon, authenticated;
revoke all on public.event_clicks from public, anon, authenticated;

create or replace view public.event_click_counts with (security_barrier = true) as
select event_id, date_trunc('month', clicked_at at time zone 'Asia/Seoul')::date as month,
       link_type, count(*) as clicks
from public.event_clicks
where current_user = 'service_role' or (select public.is_admin())
group by 1, 2, 3;
revoke all on public.event_click_counts from public, anon;
grant select on public.event_click_counts to service_role;
