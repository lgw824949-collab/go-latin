-- =====================================================================
-- Bachata Atlas (임시 이름) — 초기 스키마
-- Supabase(Postgres 15+) SQL Editor 또는 `supabase db push` 로 실행
-- 구성: 확장 → enum → 테이블(주최자·행사·광고슬롯·광고예약) → 인덱스
--       → 트리거 → 뷰/함수 → RLS → 광고 슬롯 1~5순위 시드
-- 행사 데이터(131건)는 data/events.json 을 scripts/seed-events.ts 로 넣는다.
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
create extension if not exists btree_gist;   -- 광고 기간 겹침 방지(EXCLUDE)용

-- ---------------------------------------------------------------------
-- 1. enum
-- ---------------------------------------------------------------------
do $$ begin
  create type continent_code as enum
    ('asia','europe','north_america','south_america','oceania','africa');
exception when duplicate_object then null; end $$;

do $$ begin
  create type listing_status as enum ('draft','pending','published','hidden');
exception when duplicate_object then null; end $$;

do $$ begin
  create type ad_booking_status as enum ('pending','approved','rejected','cancelled');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 2. 공통: updated_at 자동 갱신
-- ---------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 3. 관리자
-- ---------------------------------------------------------------------
create table if not exists admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- 4. 주최자 (organizers)
-- ---------------------------------------------------------------------
create table if not exists organizers (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid unique references auth.users(id) on delete set null,
  slug          text not null unique,
  name          text not null,
  description   text,
  contact_email text,                 -- 공개 금지 (organizers_public 뷰에서 제외)
  instagram_url text,
  website_url   text,
  logo_url      text,
  is_verified   boolean not null default false,   -- 운영자 확인 완료
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger trg_organizers_updated before update on organizers
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- 5. 행사 (events)  — data/events.json 의 필드와 1:1 대응
-- ---------------------------------------------------------------------
create table if not exists events (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,              -- JSON 의 id
  name           text not null,
  city           text not null,                     -- 한글 도시명
  country        text not null,                     -- 한글 국가명
  country_code   char(2) not null,                  -- ISO 3166-1 alpha-2
  continent      continent_code not null,
  start_date     date not null,
  end_date       date not null,
  date_label     text,                              -- 화면 표시용 "4월 30일~5월 3일"
  dance_types    text[] not null default '{}',      -- bachata, bachata_sensual, salsa, kizomba, zouk, cuban, latin_mix, afro_latin, bachata_traditional
  competition    text,                              -- "아시아컵 예선" 등 Bachata Social World Cup 연계 표기
  note           text,
  lat            numeric(9,6) not null,
  lng            numeric(9,6) not null,
  official_url   text,
  organizer_id   uuid references organizers(id) on delete set null,
  is_verified    boolean not null default false,    -- 주최 측/운영자 확인 여부
  needs_check    boolean not null default false,    -- 시안의 '확인 필요' 표기
  listing_status listing_status not null default 'published',
  source         text not null default 'admin',     -- 'seed' | 'organizer' | 'admin'
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint events_date_range check (end_date >= start_date),
  constraint events_lat_range  check (lat between -90 and 90),
  constraint events_lng_range  check (lng between -180 and 180)
);

create index if not exists idx_events_start     on events (start_date);
create index if not exists idx_events_continent on events (continent, start_date);
create index if not exists idx_events_country   on events (country_code);
create index if not exists idx_events_status    on events (listing_status);
create index if not exists idx_events_organizer on events (organizer_id);
create index if not exists idx_events_types     on events using gin (dance_types);
create index if not exists idx_events_search    on events
  using gin ((name || ' ' || city || ' ' || country) gin_trgm_ops);

create trigger trg_events_updated before update on events
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- 6. 광고 슬롯 (ad_slots) — 1~5순위 고정 슬롯
--    rank 1 이 가장 눈에 띄는 자리. 슬롯은 시드로 5개만 둔다.
-- ---------------------------------------------------------------------
create table if not exists ad_slots (
  id            uuid primary key default gen_random_uuid(),
  placement     text not null default 'home_main',   -- 노출 위치 키
  rank          smallint not null check (rank between 1 and 5),
  label         text not null,                       -- 예: "1순위 · 메인 최상단"
  description   text,
  price_krw     integer not null default 0 check (price_krw >= 0),  -- 기간 단위 기본가
  price_unit    text not null default 'week' check (price_unit in ('day','week','month')),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (placement, rank)
);

create trigger trg_ad_slots_updated before update on ad_slots
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- 7. 광고 예약 (ad_bookings)
--    한 슬롯에서 승인된 기간이 겹치지 않도록 DB 레벨에서 막는다.
-- ---------------------------------------------------------------------
create table if not exists ad_bookings (
  id            uuid primary key default gen_random_uuid(),
  slot_id       uuid not null references ad_slots(id) on delete restrict,
  event_id      uuid references events(id) on delete set null,
  organizer_id  uuid not null references organizers(id) on delete cascade,
  starts_at     timestamptz not null,
  ends_at       timestamptz not null,
  headline      text,                       -- 광고 제목 (없으면 행사명)
  image_url     text,
  link_url      text,                       -- 없으면 행사 official_url / 상세 페이지
  status        ad_booking_status not null default 'pending',
  paid_amount_krw integer check (paid_amount_krw >= 0),
  admin_memo    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint ad_bookings_range check (ends_at > starts_at),
  constraint ad_bookings_no_overlap exclude using gist (
    slot_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status = 'approved')
);

create index if not exists idx_ad_bookings_slot_time on ad_bookings (slot_id, starts_at, ends_at);
create index if not exists idx_ad_bookings_organizer on ad_bookings (organizer_id);
create index if not exists idx_ad_bookings_status    on ad_bookings (status);

create trigger trg_ad_bookings_updated before update on ad_bookings
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- 8. 뷰 / 함수
-- ---------------------------------------------------------------------
-- 8-1. 공개 주최자 (이메일 제외)
create or replace view organizers_public
with (security_invoker = false) as
  select id, slug, name, description, instagram_url, website_url, logo_url, is_verified
  from organizers;

-- 8-2. 공개 행사 + 진행 상태 계산 (live / upcoming / ended)
--      상태는 저장하지 않고 날짜로 계산한다. 기준일은 서울 시간.
create or replace view events_public
with (security_invoker = true) as
  select
    e.*,
    case
      when (now() at time zone 'Asia/Seoul')::date between e.start_date and e.end_date then 'live'
      when (now() at time zone 'Asia/Seoul')::date <  e.start_date then 'upcoming'
      else 'ended'
    end as status
  from events e
  where e.listing_status = 'published';

-- 8-3. 메인 광고: 현재 시각에 승인·진행 중인 광고를 1~5순위 순으로
create or replace function get_active_ads(p_placement text default 'home_main')
returns table (
  rank        smallint,
  booking_id  uuid,
  event_slug  text,
  headline    text,
  image_url   text,
  link_url    text,
  event_name  text,
  city        text,
  country     text,
  date_label  text
)
language sql stable security definer set search_path = public as $$
  select s.rank, b.id, e.slug,
         coalesce(b.headline, e.name), b.image_url,
         coalesce(b.link_url, e.official_url),
         e.name, e.city, e.country, e.date_label
  from ad_slots s
  join ad_bookings b on b.slot_id = s.id
       and b.status = 'approved'
       and now() >= b.starts_at and now() < b.ends_at
  left join events e on e.id = b.event_id
  where s.placement = p_placement and s.is_active
  order by s.rank;
$$;

-- ---------------------------------------------------------------------
-- 9. RLS
-- ---------------------------------------------------------------------
alter table admins       enable row level security;
alter table organizers   enable row level security;
alter table events       enable row level security;
alter table ad_slots     enable row level security;
alter table ad_bookings  enable row level security;

-- admins: 본인 행만 조회 (쓰기는 service_role 로만)
create policy admins_self_read on admins for select using (user_id = auth.uid());

-- organizers: 본인/관리자만 원본 접근. 공개 조회는 organizers_public 뷰 사용
create policy organizers_owner_select on organizers for select
  using (user_id = auth.uid() or is_admin());
create policy organizers_owner_insert on organizers for insert
  with check (user_id = auth.uid() or is_admin());
create policy organizers_owner_update on organizers for update
  using (user_id = auth.uid() or is_admin())
  with check (user_id = auth.uid() or is_admin());
create policy organizers_admin_delete on organizers for delete using (is_admin());

-- events: 공개 행사는 누구나 조회, 주최자는 본인 행사 등록/수정, 관리자는 전체
create policy events_public_read on events for select
  using (listing_status = 'published');
create policy events_owner_read on events for select
  using (is_admin() or exists (
    select 1 from organizers o where o.id = events.organizer_id and o.user_id = auth.uid()));
create policy events_owner_insert on events for insert
  with check (
    is_admin() or (
      listing_status in ('draft','pending')
      and is_verified = false
      and exists (select 1 from organizers o
                  where o.id = events.organizer_id and o.user_id = auth.uid())));
create policy events_owner_update on events for update
  using (is_admin() or exists (
    select 1 from organizers o where o.id = events.organizer_id and o.user_id = auth.uid()))
  with check (
    is_admin() or (
      listing_status in ('draft','pending')
      and is_verified = false
      and exists (select 1 from organizers o
                  where o.id = events.organizer_id and o.user_id = auth.uid())));
create policy events_admin_delete on events for delete using (is_admin());

-- ad_slots: 누구나 조회, 수정은 관리자
create policy ad_slots_read on ad_slots for select using (true);
create policy ad_slots_admin_write on ad_slots for all
  using (is_admin()) with check (is_admin());

-- ad_bookings: 주최자는 본인 예약 조회/신청(pending 만), 관리자는 전체
create policy ad_bookings_owner_read on ad_bookings for select
  using (is_admin() or exists (
    select 1 from organizers o where o.id = ad_bookings.organizer_id and o.user_id = auth.uid()));
create policy ad_bookings_owner_insert on ad_bookings for insert
  with check (
    is_admin() or (
      status = 'pending'
      and paid_amount_krw is null and admin_memo is null
      and exists (select 1 from organizers o
                  where o.id = ad_bookings.organizer_id and o.user_id = auth.uid())));
create policy ad_bookings_owner_cancel on ad_bookings for update
  using (exists (select 1 from organizers o
                 where o.id = ad_bookings.organizer_id and o.user_id = auth.uid())
         and status = 'pending')
  with check (status in ('pending','cancelled') and paid_amount_krw is null and admin_memo is null);
create policy ad_bookings_admin_all on ad_bookings for all
  using (is_admin()) with check (is_admin());

-- 공개 뷰/함수 권한
grant select on events_public, organizers_public to anon, authenticated;
grant execute on function get_active_ads(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 10. 시드: 광고 슬롯 1~5순위 (placement = home_main)
--     가격·설명은 운영하면서 admin 에서 수정. 0원은 "미정" 이라는 뜻.
-- ---------------------------------------------------------------------
insert into ad_slots (placement, rank, label, description, price_krw, price_unit) values
  ('home_main', 1, '1순위 · 메인 최상단', '메인 화면 가장 크게 노출되는 단독 슬롯', 0, 'week'),
  ('home_main', 2, '2순위 · 메인 상단',   '1순위 바로 아래 추천 행사 영역',           0, 'week'),
  ('home_main', 3, '3순위 · 메인 중단',   '추천 행사 영역 3번째 자리',                0, 'week'),
  ('home_main', 4, '4순위 · 메인 중단',   '추천 행사 영역 4번째 자리',                0, 'week'),
  ('home_main', 5, '5순위 · 메인 하단',   '추천 행사 영역 5번째 자리',                0, 'week')
on conflict (placement, rank) do nothing;
