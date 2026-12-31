# AGENTS.md — GO LATIN Festivals

이 파일은 Codex가 이 저장소에서 작업할 때 가장 먼저 읽는 기준 문서다.
충돌이 있으면 이 문서 → `design/reference-pc.html` → 기존 코드 순으로 따른다.

---

## 1. 프로젝트 목적

전 세계 바차타 파티·페스티벌 정보를 **한 곳에 모아 보여주는 웹 플랫폼**.

- 인스타그램, 각국 홈페이지에 흩어진 행사 일정을 **대륙별**로 모은다.
- 홈에서는 지금 어디서 행사가 열리는지 대륙 사진과 목록으로 보여 준다. 도트 지도는 2026-12-31에 뺐다.
- 수익 모델: 메인 화면 **광고 슬롯 1~5순위**를 주최자에게 판매한다.
- 대상: 해외 여행 중 파티를 찾는 댄서, 행사를 알리고 싶은 주최자.
- 화면은 영어만 보여 준다. 한국어 문구는 보관하고 koreanEnabled로 다시 켤 수 있다. 개인정보 안내만 한국어도 제공한다. 이용자는 무료, 주최자는 유료다.
- 핵심 가치는 정확성, 신속성, 안전성이다.
- 한 번에 한 작업을 수행하고 완료 후 검증 수치를 보고한다.
- GO LATIN의 기존 테이블은 수정하거나 삭제하지 않는다. Vercel은 GO LATIN과 연결하지 않은 새 프로젝트를 사용한다.
- Secret key는 .env.local에만 두고 출력, 커밋, 클라이언트 번들, Vercel 환경변수에 포함하지 않는다. Vercel에는 Supabase URL과 publishable key만 설정한다.

## 2. 기술 구조

| 영역 | 선택 |
|---|---|
| 프레임워크 | Next.js (App Router) + TypeScript (strict) |
| 스타일 | Tailwind CSS + CSS 변수(디자인 토큰, 아래 5장) |
| DB / 인증 | Supabase (Postgres, Auth, RLS) — `@supabase/ssr`, `@supabase/supabase-js` |
| 배포 | Vercel (GitHub 연동 자동 배포, main = production, PR = preview) |
| 소스 관리 | GitHub |
| 패키지 매니저 | npm |

### 저장소 구조

```
/
├─ AGENTS.md
├─ data/events.json                      # 행사 시드 데이터 (131건)
├─ design/reference-pc.html              # PC 디자인 기준 시안 (원본, 수정 금지)
├─ supabase/migrations/0001_init.sql     # DB 스키마 + RLS + 광고 슬롯 시드
├─ scripts/seed-events.ts                # events.json → Supabase 업서트
├─ src/
│  ├─ app/                               # 라우트 (page.tsx, layout.tsx, /events/[slug], /host, /admin)
│  ├─ components/                        # NavBar, Hero, StatsBar, EventList, ContinentGrid, AdStrip, HostCta, Footer
│  ├─ lib/supabase/                      # server.ts, client.ts (분리)
│  ├─ lib/events.ts                      # 조회 함수, 필터, 검색
│  ├─ lib/continents.ts                  # 대륙 코드/한글명/국가 매핑
│  └─ types/db.ts                        # DB 타입 (supabase gen types 결과)
└─ .env.local                            # 커밋 금지
```

### 환경 변수

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # 로컬 서버 전용. 시드 스크립트·관리자 작업에서만 사용
NEXT_PUBLIC_SITE_URL=
```

- `SUPABASE_SERVICE_ROLE_KEY`는 클라이언트 번들에 절대 들어가면 안 된다. `NEXT_PUBLIC_` 접두사 금지.
- `.env.example`을 만들어 키 이름만 남기고 값은 비운다.

## 3. 데이터 모델 (요약)

상세는 `supabase/migrations/0001_init.sql`. 코드에서 테이블을 바꾸려면 **새 마이그레이션 파일**을 추가한다 (0001 수정 금지).

- `events` — 행사. `slug`(URL용), `name`, `city`, `country`, `country_code`, `continent`, `start_date`, `end_date`, `date_label`, `dance_types[]`, `competition`, `note`, `lat`, `lng`, `official_url`, `organizer_id`, `is_verified`, `needs_check`, `listing_status`
- `organizers` — 주최자. 이메일은 비공개, 공개 조회는 `organizers_public` 뷰만 사용
- `ad_slots` — 광고 슬롯. `placement = 'home_main'`, `rank` 1~5 (시드로 5개 고정)
- `ad_bookings` — 광고 예약. 슬롯별 **승인된 기간은 겹칠 수 없다** (DB EXCLUDE 제약)
- `admins` — 관리자 user_id
- 뷰 `events_public` — 공개 행사 + 계산된 `status` (`live` / `upcoming` / `ended`)
- 함수 `get_active_ads('home_main')` — 지금 노출 중인 광고를 1~5순위 순으로 반환

### 행사 데이터 규칙 (중요)

- 주최자 공식 채널에서 연도까지 날짜가 확인된 행사만 공개한다. 미확인 행사는 DB에서 지우지 않고 `src/lib/hiddenEvents.ts`에 slug를 추가한 뒤 확인되면 뺀다.

1. **진행 상태는 저장하지 않는다.** 항상 `start_date`/`end_date`로 계산한다 (`events_public.status`, 서울 시간 기준). 시안에 있던 "진행 중/신청 중/예정" 고정 값은 쓰지 않는다.
2. 목록 기본값은 `live` + `upcoming`, 시작일 오름차순. `ended`는 "지난 행사 보기" 토글로만 노출한다.
3. 시드 데이터는 공개 정보를 모은 것이라 **모두 `is_verified = false`**. 화면에 "주최 측 확인 전" 표기 또는 인증 배지 유무로 구분한다.
4. 공식 사이트 버튼은 official_url을 우선하고 없으면 social_url을 사용한다. 둘 다 없으면 버튼을 숨기고 ‘링크 없음’을 표시한다. URL은 추측하지 않는다.
   - 주최자 본인의 공식 사이트, Instagram 또는 Facebook에서 연도까지 행사 날짜를 확인한 경우에만 source_checked_at을 설정하고 ‘확인 YYYY.MM.DD’를 표시한다. SalsaVida, GoAndDance 등 집계 사이트만 일치하면 미확인으로 둔다.
   - is_verified는 주최자가 직접 확인한 경우에만 true로 설정한다.
5. `needs_check = true`인 행사는 이름 옆에 "확인 필요" 작은 표기를 붙인다.
6. **행사 정보를 새로 지어내거나 `events.json`에 없는 행사를 임의로 추가하지 않는다.** 값이 틀려 보이면 수정하지 말고 보고한다.
7. 대륙은 6개: `asia` 아시아, `europe` 유럽, `north_america` 북중미, `south_america` 남미, `oceania` 오세아니아, `africa` 아프리카. (도미니카공화국은 북중미, 이집트는 아프리카로 분류돼 있다.)
8. `dance_types` 코드: `bachata`, `bachata_sensual`, `bachata_traditional`, `salsa`, `kizomba`, `zouk`, `cuban`, `latin_mix`, `afro_latin`. 화면 표기는 `events.json`의 `meta.dance_type_codes` 한글명을 사용한다.
9. `competition`은 Bachata Social World Cup 연계 표기(예: "아시아컵 예선")이며 일반 행사는 `null`.

## 4. 기능 범위

### 1단계 — PC 홈 (시안 그대로)
시안 `design/reference-pc.html`의 구성을 **데이터만 DB로 바꿔서** 그대로 구현한다.

1. 상단 고정 네비게이션 (행사 찾기 / 대륙별 / 행사 등록 / KO·EN / "행사 올리기" 버튼)
2. Hero: 좌측 카피 + CTA 2개
3. 통계 바: 등록된 행사 / 나라 / 대륙 / 지금 진행 중 (DB에서 계산)
4. 대륙별 카드 6개 (대륙명과 행사 수, 높이 80~100px)
5. "곧 열리는 행사" 목록: 대륙 탭 + 검색(행사명·도시·나라) + 행 클릭 시 공식 사이트, "지도에서 보기" 버튼
6. "페스티벌 등록" CTA 배너
7. 푸터

### 2단계 — 광고 슬롯 (기본안, 변경 가능)
- `get_active_ads('home_main')`로 1~5순위를 읽어 **통계 바 아래 "추천 행사" 영역**에 표시.
  - 1순위: 큰 카드 1개, 2~5순위: 작은 카드 4개
  - 모든 광고 카드에 **"광고" 라벨**을 붙인다.
  - 비어 있는 순위는 "이 자리에 광고하기" 카드로 대체하고 `#host`로 연결.
- 주최자 광고 신청 폼 → `ad_bookings`에 `status = 'pending'`으로 insert. 승인·금액·메모는 관리자만 변경.

### 3단계 — 주최자 / 관리자
- 주최자 로그인(Supabase Auth) → 주최자 프로필 → 행사 등록(`listing_status = 'pending'`)
- `/admin`: 행사 승인(`published`), `is_verified` 처리, 광고 예약 승인/거절 (관리자만 접근)

### 4단계 — 이후
- 모바일 전용 화면 (별도 디자인 시안이 오면 그때 진행), 행사 상세 페이지 고도화, 알림

**지금은 1단계만 구현한다.** 2단계 이후는 요청이 있을 때 시작한다.

## 5. 디자인 기준

기준은 `design/reference-pc.html`이다. 값은 아래 토큰을 CSS 변수로 옮겨 쓴다.

```css
:root{
  --ink:#17081f; --ink2:#26112f;      /* 네비·히어로·카드 배경 */
  --paper:#faf6f1; --line:#e6dcd2;    /* 본문 배경 / 구분선 */
  --text:#241a2b; --mut:#7a6d82;
  --pink:#ff4d8d; --gold:#ffc04d; --mint:#17b890;
}
```

- 폰트: Noto Sans KR (400/500/700/900), 제목은 900 + `letter-spacing:-.03em`
- 컨테이너: 최대 폭 1160px, 좌우 패딩 28px
- 네비: sticky, 높이 64px, 배경 `rgba(23,8,31,.96)` + blur
- Hero: 2열 `1fr 1.15fr`, 배경 `radial-gradient(90% 120% at 80% 30%, #3a1752, #17081f 70%)`, 제목 50px
- 상태 색: 진행 중 `--pink`, 예정 `--gold`.
- 행사 목록은 아래 행사 카드 공통 규격을 따른다.
- 대륙 카드: 6열, 다크 카드, 숫자는 `--gold` 34px
- CTA 배너: `linear-gradient(120deg,#ff4d8d,#7a3dff)`, 라운드 24px
- 반응형: 900px 이하에서 Hero 1열, 대륙 카드 2열.

### 접근성
- 탭 버튼에 `aria-pressed`, 포커스 링 `2px solid var(--pink)`

## 6. 코딩 규칙

- TypeScript `strict`. `any` 금지. DB 타입은 `supabase gen types typescript`로 생성해 `src/types/db.ts`에 둔다.
- 서버 컴포넌트 우선. 대륙 탭·검색 인터랙션만 클라이언트 컴포넌트로 분리한다.
- 데이터 조회는 `src/lib/events.ts`를 거친다. 컴포넌트에서 Supabase를 직접 호출하지 않는다.
- 클라이언트에는 anon key만 쓴다. service role key는 `scripts/`와 서버 전용 코드에서만 사용한다.
- 쓰기 권한은 **RLS가 최종 방어선**이다. 코드에서 우회하지 않는다.
- 시안의 하드코딩 배열(`E`, `FL`)을 프로덕션 코드로 가져오지 않는다. 국기는 `country_code`에 해당하는 SVG로 표시한다.
- 날짜는 `YYYY-MM-DD` 문자열로 다루고, "오늘" 기준은 `Asia/Seoul`.
- 주석과 커밋 메시지는 한국어 가능. 식별자는 영어.
- 커밋은 기능 단위로 작게. 브랜치 `feat/<이름>` → PR → main.
- 새 라이브러리는 꼭 필요할 때만 추가하고, 추가 이유를 PR 설명에 적는다.

## 7. 작업 순서 (한 단계씩, 끝날 때마다 멈추고 보고)

한 번에 전부 만들지 말고 아래 순서대로 **한 단계 끝나면 결과를 보고하고 다음 지시를 기다린다.**

1. **프로젝트 초기화** — Next.js + TS + Tailwind 생성, 폰트·토큰 설정, `.env.example`, 빈 홈 화면
2. **DB 적용** — `0001_init.sql`을 Supabase에 적용, `events`/`ad_slots` 확인, 타입 생성
3. **시드** — `scripts/seed-events.ts` 작성: `data/events.json`을 읽어 `slug` 기준 upsert (`source = 'seed'`), 실행 후 총 131건·대륙별 건수 출력
4. **데이터 레이어** — `lib/events.ts` (목록·대륙 필터·검색·통계)
5. **홈 화면 1단계** — 5장 디자인 기준대로 시안과 나란히 비교하며 구현
6. **Vercel 배포** — GitHub 연동, 환경 변수 등록, preview/production 확인
7. (요청 시) 2단계 광고 슬롯 → 3단계 주최자/관리자

## 8. 하지 말 것

- `design/reference-pc.html`, `0001_init.sql`, `data/events.json` 원본을 직접 수정하지 않는다 (수정이 필요하면 이유와 함께 먼저 보고).
- 행사 데이터, 링크, 날짜를 추측해서 만들지 않는다.
- 시안에 없는 섹션·색·기능을 임의로 추가하지 않는다.
- service role key를 클라이언트·로그·커밋에 노출하지 않는다.
- 광고 기간 겹침, 승인 상태 같은 규칙을 프론트 코드만으로 처리하지 않는다 (DB 제약이 기준).
- 요청받지 않은 대규모 리팩터링을 하지 않는다.

## 9. 완료 기준 (1단계)

- [ ] `npm run build` / `npm run lint` / `npx tsc --noEmit` 통과
- [ ] Supabase `events` 131건, 6개 대륙, 43개 국가가 보인다
- [ ] 홈 통계 바 숫자가 DB와 일치하고 "지금 진행 중"은 날짜로 계산된다
- [ ] 대륙 탭과 검색이 시안과 같은 방식으로 동작하고, 상세 화면의 "지도에서 보기"가 장소를 연다
- [ ] 종료된 행사는 기본 목록에서 숨겨진다
- [ ] 900px 이하에서 레이아웃이 깨지지 않는다
- [ ] 브라우저 번들에 service role key가 없다
- [ ] Vercel preview URL에서 확인 가능

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 모바일 화면 기준

767px 이하에서만 globals.css의 공통 변수를 사용한다. 768px 이상은 기존 레이아웃을 유지한다.

1. 헤더·본문·푸터 좌우 여백은 16px. 광고 안내와 MailPage 흰 상자는 바깥 16px, 안쪽 20px.
2. 헤더는 한 줄(60px 이하): 로고, KO/EN, 메뉴. 메뉴 버튼 오른쪽 끝을 화면 끝에서 16px에 맞춘다.
3. 행사 카드는 아래 공통 규격을 따른다.
4. 상세 대표 이미지는 본문 폭 100%. 도시 사진은 3:4, 공식 포스터는 원본 비율로 전체를 보여준다.
5. 대륙 카드는 폭 156px, 비율 6:5, 간격 12px. 댄서 사진은 지름 88px 원형.
6. 사진·카드·상자 모서리는 16px. 알약 버튼과 원형은 유지한다.
7. 홈·상세 섹션 사이와 두 번째 월부터 월 제목 위는 40px(그리드 간격 포함). 첫 월은 추가 여백 없이, 제목과 내용 사이는 12px. 상세 대표 이미지(캡션 포함)와 행사 정보 사이, 프로그램 구분선 위아래는 각각 20px. 첫 화면 히어로는 유지한다.
8. 글자 크기(px)/굵기는 페이지 제목 30/900, 섹션·월 제목 22/800, 상세 날짜·가격 20/800, 소개·도시·국가 18/400. 본문·검색 16px, 보조 14px, 상세 date-status는 12px, 로고 21px.
9. 상세 티켓·공식 링크·캘린더 버튼은 높이 52px, 16px/800, 간격 12px. 나머지 버튼은 최소 높이 44px, 14px/700.
10. 홈은 월 버튼으로 한 달씩, 6개 먼저 보여주고 더 보기. 상세의 프로그램·패스 안내·예매 전 확인은 접어 두고 누르면 펼친다. 관련 행사는 가로로 민다. PC는 접지 않는다.
11. 상세는 하단에 가격과 티켓 버튼을 고정한다. 본문 버튼이 보이면 숨긴다. 홈은 같은 달 안에서 내용이 있는 행사를 먼저, 링크 없는 행사를 뒤에 둔다.
12. 공식 링크 순서: 공식 사이트 → 공식 인스타그램 → 둘 다 없으면 '공식 링크 COMING SOON'. COMING SOON만 단독으로 쓰지 않는다.

## 행사 카드 공통 규격

홈·월별·도시별 목록·관련 행사는 모두 EventItem과 globals.css의 --card-* 변수를 쓴다.

| 화면 | 열 / 간격 | 이미지 / 글자 칸 | 날짜 / 배지 / 이름 | 도시 / 장르 / 출처 | 안쪽 여백 / 버튼 우측·하단 / 글자와 버튼 사이 |
|---|---|---|---|---|---|
| ≤767px | 2열 / 12px (관련 행사는 156px 가로 스크롤) | 4:5 / 200px | 18 / 11 / 16px × 3줄 | 14 / 12px × 2줄 / 11px | 10 / 8 / 6px |
| 768~1099px | 3열 / 20px | 4:5 / 217px | 24 / 12 / 18px × 3줄 | 15 / 14px × 1줄 / 12px | 16 / 12 / 2px |
| ≥1100px | 4열 / 20px | 4:5 / 198px | 24 / 12 / 21px × 2줄 | 15 / 14px × 1줄 / 12px | 16 / 12 / 2px |

1099px 이하에서는 도시 줄이 글자 칸 전체 폭을 쓴다. 도시 줄 하단과 버튼 상단 사이에는 767px 이하에서 7px, 768~1099px에서 2px을 확보한다.

목록은 본문 폭에 맞춘다. 이름 위아래 간격은 각각 6px, 버튼은 44px, 배지는 본문 글꼴 600으로 표시한다. 포스터 배경은 blur 24px, scale 1.4, brightness .8을 적용한다.

동의가 등록된 행사의 포스터는 eventPosters에만 추가한다. 권장 크기는 1080×1350px(4:5). 모든 비율에서 원본 전체와 흐린 배경을 함께 표시한다. 행사별 예외 CSS는 금지한다.

## 행사 이미지 기준

- 사진 사용에 동의한 행사는 공식 포스터를 상세 페이지 대표 이미지로 쓴다. 자르지 않고 원래 비율로 전체를 보여준다. 크레딧과 계정 링크를 표시한다.
- 동의 전인 행사는 도시 랜드마크 사진을 쓴다.
- 댄서 사진은 320x320 원형. 이름에 적힌 사람 모두의 머리(머리카락부터 턱까지)가 원 안에 들어와야 한다. 커플은 두 사람 모두.
- 넣기 전에 얼굴 자동 검사를 하고, 얼굴 수가 맞지 않는 사진은 눈으로 확인하기 전까지 넣지 않는다.
- 맞는 사진이 없으면 GO LATIN 로고를 쓴다.

## 주최자 동의 기준

동의 전 행사는 이름, 날짜, 도시, 춤 종류, 공식 링크만 글자로 표시한다. 로고와 고유 글씨체를 쓰지 않고, 공식 파트너처럼 보이게 하지 않으며, 동의 없이 행사 이름을 우리 유료 광고에 쓰지 않는다. 주최자가 수정이나 삭제를 요청하면 바로 반영한다.

주최자 동의 없이 포스터, 사진, 소개, 가격, 아티스트, 프로그램, 장소 상세를 공개하지 않는다. 동의한 행사만 src/lib/consent.ts에 추가한다. 동의 전에는 새 자료를 수집하지 않는다. 다른 행사 목록 사이트의 글, 사진, 자료를 복사하거나 자동으로 수집하지 않는다.
