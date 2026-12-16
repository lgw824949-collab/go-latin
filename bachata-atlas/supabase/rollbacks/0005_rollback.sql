begin;
lock table public.email_subscribers, public.promo_sales_reports,
  public.events, public.event_clicks in access exclusive mode;
do $$
begin
  if exists (select from public.email_subscribers)
     or exists (select from public.promo_sales_reports)
     or exists (select from public.events where registration_count <> 0)
     or exists (select from public.event_clicks where link_type = 'promo') then
    raise exception 'Rollback blocked: preserve 0005 data first';
  end if;
end;
$$;

create or replace function public.log_event_click(p_event_id text, p_link_type text, p_lang text)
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
alter table public.event_clicks drop constraint event_clicks_link_type_check,
  add constraint event_clicks_link_type_check check (link_type in ('official','social'));
drop trigger guard_registration_count_anon on public.events;
drop trigger guard_registration_count on public.events;
drop function public.guard_registration_count();
alter table public.events drop column registration_count;
drop table public.promo_sales_reports;
drop function public.subscribe_request(text,text);
drop function public.subscribe_confirm(text,text);
drop function public.unsubscribe(text,text);
drop function festival_mail.act(text,text,text);
drop function festival_mail.issue(uuid);
drop schema festival_mail;
drop table public.email_subscribers;
commit;
