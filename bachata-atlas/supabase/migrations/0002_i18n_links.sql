-- =====================================================================
-- 0002_i18n_links.sql
-- 영어 표기(city_en, country_en), SNS 링크(social_url), 출처 확인일(source_checked_at) 추가
-- 주의: GO LATIN 기존 테이블은 건드리지 않는다. events 테이블과 events_public 뷰만 변경한다.
-- 여러 번 실행해도 안전(idempotent)하게 작성.
-- =====================================================================

alter table events add column if not exists city_en           text;
alter table events add column if not exists country_en        text;
alter table events add column if not exists social_url        text;   -- 인스타그램/페이스북 등 주최 SNS 링크
alter table events add column if not exists source_checked_at date;   -- 운영자가 출처·날짜를 마지막으로 대조한 날

-- 링크는 http(s) 만 허용 (javascript: 등 차단)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'events_social_url_http') then
    alter table events add constraint events_social_url_http
      check (social_url is null or social_url ~* '^https?://');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_official_url_http') then
    alter table events add constraint events_official_url_http
      check (official_url is null or official_url ~* '^https?://');
  end if;
end $$;

-- 검색 인덱스: 한글 + 영어 도시/국가 모두 검색되게 교체
drop index if exists idx_events_search;
create index if not exists idx_events_search on events
  using gin ((name || ' ' || city || ' ' || country || ' ' || coalesce(city_en,'') || ' ' || coalesce(country_en,'')) gin_trgm_ops);

-- events_public 는 e.* 로 만든 뷰라서 새 컬럼이 안 보인다 → 다시 만든다
drop view if exists events_public;
create view events_public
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

grant select on events_public to anon, authenticated;
