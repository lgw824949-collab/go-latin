create table public.event_clicks (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id),
  link_type text not null check (link_type in ('official', 'social')),
  lang text not null check (lang in ('ko', 'en')),
  clicked_at timestamptz not null default now()
);
create index event_clicks_event_time_idx on public.event_clicks (event_id, clicked_at);
alter table public.event_clicks enable row level security;
revoke all on public.event_clicks from public, anon, authenticated, service_role;
grant insert on public.event_clicks to service_role;

-- Only the aggregate is exposed to signed-in admins. The view owner reads
-- the underlying rows because clients have no raw table privileges.
create view public.event_click_counts with (security_barrier = true) as
select event_id, date_trunc('month', clicked_at at time zone 'Asia/Seoul')::date as month,
       link_type, count(*) as clicks
from public.event_clicks
where (select public.is_admin())
group by 1, 2, 3;
revoke all on public.event_click_counts from public, anon, authenticated, service_role;
grant select on public.event_click_counts to authenticated;
