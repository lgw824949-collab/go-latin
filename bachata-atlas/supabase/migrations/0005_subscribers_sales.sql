begin;
create schema festival_mail;
revoke all on schema festival_mail from public, anon, authenticated;
grant usage on schema festival_mail to service_role;

create table public.email_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email))),
  lang text not null check (lang in ('en','ko')),
  status text not null default 'pending'
    check (status in ('pending','confirmed','unsubscribed')),
  confirm_token_hash bytea,
  unsub_token_hash bytea,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  requested_at timestamptz not null default now(),
  issued_at timestamptz,
  requests timestamptz[] not null default '{}',
  confirmations timestamptz[] not null default '{}',
  cancellations timestamptz[] not null default '{}'
);
alter table public.email_subscribers enable row level security;
revoke all on public.email_subscribers from public, anon, authenticated, service_role;

-- Mail worker only. Send both links privately. Never log the result.
create function festival_mail.issue(p_id uuid)
returns table(recipient text, locale text, confirmation text, cancellation text)
language plpgsql security definer set search_path = pg_catalog as $$
begin
  confirmation := gen_random_uuid()::text || gen_random_uuid()::text;
  cancellation := gen_random_uuid()::text || gen_random_uuid()::text;
  update public.email_subscribers s set
    confirm_token_hash = sha256(convert_to(confirmation,'UTF8')),
    unsub_token_hash = sha256(convert_to(cancellation,'UTF8')),
    issued_at = clock_timestamp()
  where s.id = p_id and s.status = 'pending'
    and (s.issued_at is null or s.issued_at < s.requested_at)
  returning s.email,s.lang into recipient,locale;
  if found then return next; end if;
end;
$$;
revoke all on function festival_mail.issue(uuid) from public, anon, authenticated, service_role;
grant execute on function festival_mail.issue(uuid) to service_role;

create function festival_mail.act(op text, address text, arg text)
returns void language plpgsql security invoker set search_path = pg_catalog as $$
declare
  e text := lower(btrim(address));
  s public.email_subscribers%rowtype;
  t timestamptz;
  hits timestamptz[];
  h bytea;
begin
  if e is null or length(e) > 254 or e !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
     or arg is null then return; end if;
  if op = 'request' then
    if arg not in ('ko','en') then return; end if;
    insert into public.email_subscribers(email,lang) values (e,arg)
      on conflict (email) do nothing;
  end if;
  select * into s from public.email_subscribers where email = e for update;
  if not found then return; end if;
  t := clock_timestamp();
  select array(select v from unnest(case op
    when 'request' then s.requests when 'confirm' then s.confirmations
    else s.cancellations end) as u(v)
    where v > t - interval '1 hour') into hits;
  if cardinality(hits) >= 5 then return; end if;
  hits := array_append(hits,t);
  if op = 'request' then
    update public.email_subscribers set requests = hits where id = s.id;
    if s.status = 'confirmed' then return; end if;
    update public.email_subscribers set status = 'pending', lang = arg,
      requested_at = t, confirmed_at = null where id = s.id;
    perform pg_notify('festival_mail_request',s.id::text);
    return;
  end if;
  if length(arg) = 72 then h := sha256(convert_to(arg,'UTF8')); end if;
  if op = 'confirm' then
    update public.email_subscribers set confirmations = hits where id = s.id;
    if s.status = 'pending' and h = s.confirm_token_hash
       and s.issued_at > t - interval '24 hours' then
      update public.email_subscribers set status = 'confirmed',
        confirmed_at = t, confirm_token_hash = null where id = s.id;
    end if;
  elsif op = 'unsubscribe' then
    update public.email_subscribers set cancellations = hits where id = s.id;
    if h = s.unsub_token_hash then
      update public.email_subscribers set status = 'unsubscribed',
        confirm_token_hash = null, unsub_token_hash = null where id = s.id;
    end if;
  end if;
end;
$$;
revoke all on function festival_mail.act(text,text,text)
  from public, anon, authenticated, service_role;

create function public.subscribe_request(p_email text,p_lang text)
returns void language sql security definer set search_path = pg_catalog
as $$ select festival_mail.act('request',$1,$2) $$;
create function public.subscribe_confirm(p_email text,p_token text)
returns void language sql security definer set search_path = pg_catalog
as $$ select festival_mail.act('confirm',$1,$2) $$;
create function public.unsubscribe(p_email text,p_token text)
returns void language sql security definer set search_path = pg_catalog
as $$ select festival_mail.act('unsubscribe',$1,$2) $$;
revoke all on function public.subscribe_request(text,text),
  public.subscribe_confirm(text,text), public.unsubscribe(text,text)
  from public, anon, authenticated, service_role;
grant execute on function public.subscribe_request(text,text),
  public.subscribe_confirm(text,text), public.unsubscribe(text,text) to anon;

create table public.promo_sales_reports (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id),
  reported_count integer not null check (reported_count > 0),
  reported_at timestamptz not null default now(),
  note text,
  created_by uuid not null default auth.uid() references auth.users(id)
);
create index promo_sales_event_time on public.promo_sales_reports(event_id,reported_at);
alter table public.promo_sales_reports enable row level security;
revoke all on public.promo_sales_reports from public, anon, authenticated, service_role;
grant select, insert(event_id,reported_count,note) on public.promo_sales_reports to authenticated;
create policy sales_read on public.promo_sales_reports for select to authenticated
  using ((select public.is_admin()));
create policy sales_add on public.promo_sales_reports for insert to authenticated
  with check ((select public.is_admin()) and created_by = (select auth.uid()));

alter table public.events add column registration_count integer not null default 0
  check (registration_count >= 0);
create function public.guard_registration_count()
returns trigger language plpgsql security invoker set search_path = pg_catalog as $$
begin
  if tg_level = 'STATEMENT' then
    if current_user = 'anon' then
      raise exception 'registration_count is read-only' using errcode = '42501';
    end if;
    return null;
  end if;
  if current_user in ('anon','authenticated') then
    if tg_op = 'INSERT' and new.registration_count <> 0 then
      raise exception 'registration_count is read-only';
    elsif tg_op = 'UPDATE' and new.registration_count is distinct from old.registration_count then
      raise exception 'registration_count is read-only';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_registration_count() from public, anon, authenticated;
create trigger guard_registration_count before insert or update on public.events
  for each row execute function public.guard_registration_count();
create trigger guard_registration_count_anon before update of registration_count on public.events
  for each statement execute function public.guard_registration_count();

alter table public.event_clicks drop constraint event_clicks_link_type_check,
  add constraint event_clicks_link_type_check check (link_type in ('official','social','promo'));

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
commit;
