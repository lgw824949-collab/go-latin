import "server-only";
import { hasPublishedFacts } from "./eventDetails";
import { hasConsent } from "./consent";

type Text = { ko: string; en: string };

type EventGuide = {
  intro?: Text;
  passes?: { name: Text; price: Text; includes: Text; duration?: Text }[];
  priceNote?: Text;
  program?: { period: Text; description: Text }[];
  programNote?: Text;
  scheduleUrl?: string;
  artists?: (Text & {
    photo?: string;
    instagram?: { label?: string; handle: string }[];
  })[];
  photoCredit?: { name: string; url: string };
  artistNote?: Text;
  lineupUrl?: string;
  refund?: Text;
  refundUrl?: string;
  checkedAt?: string;
};

const allEventGuides = new Map<string, EventGuide>([
  ["gangnam-latin-festival-2027-5", {
    intro: {
      ko: "국내외 아티스트와 함께하는 3일간의 바차타 워크숍과 소셜 파티.",
      en: "Three days of bachata workshops and social parties with Korean and international artists.",
    },
    passes: [
      {
        name: { ko: "얼리버드 풀 패스", en: "Early bird full pass" },
        price: { ko: "$110", en: "$110" },
        includes: { ko: "워크숍, 공연, 파티 전체", en: "Full access to workshops, shows and parties" },
      },
    ],
    priceNote: { ko: "얼리버드는 수량 한정", en: "Limited early bird tickets." },
    artists: [
      { ko: "Pablo y Raquel", en: "Pablo y Raquel", instagram: [{ handle: "pabloyraquelbachata" }] },
      { ko: "Roger & Rosimar", en: "Roger & Rosimar", instagram: [{ handle: "rogeryrosimar" }] },
      { ko: "Fran & Lacey", en: "Fran & Lacey", instagram: [{ handle: "franylacey" }] },
      { ko: "Emilio & Serap", en: "Emilio & Serap", instagram: [{ handle: "emilio_serap_bachata" }] },
      { ko: "Sora y Dalkong", en: "Sora y Dalkong", instagram: [{ handle: "soraydalkongbachata" }] },
      { ko: "Klui & Dalla", en: "Klui & Dalla", instagram: [{ handle: "kluidallaofficial" }] },
      { ko: "Narion", en: "Narion", instagram: [{ handle: "narionbachata" }] },
      { ko: "Clooney y Jeony", en: "Clooney y Jeony", instagram: [{ handle: "clooney_jeony_bachata" }] },
    ],
    lineupUrl: "https://www.instagram.com/gangnamlatinfestival/p/DhCxxhAqqvR/",
    checkedAt: "2026-12-30",
  }],
  ["bloom-ensueno-bachata", {
    intro: {
      ko: "서울에서 열리는 3일간의 바차타 소셜 페스티벌.",
      en: "A three-day bachata social festival in Seoul.",
    },
    passes: [
      {
        name: { ko: "얼리버드 패스", en: "Early bird pass" },
        price: { ko: "₩150,000", en: "$130" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
    ],
    checkedAt: "2026-12-30",
  }],
  ["seoul-international-dance-festival-2027", {
    intro: {
      ko: "낮에는 워크숍, 저녁에는 갈라쇼, 밤에는 새벽 6시까지 소셜.",
      en: "Workshops by day, gala shows in the evening, social dancing until 6 a.m.",
    },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "₩90,000부터", en: "From $60" },
        includes: { ko: "공연과 소셜 파티, 워크숍 없음", en: "Shows and social parties, no workshops" },
        duration: { ko: "1~3일", en: "1–3 days" },
      },
      {
        name: { ko: "워크숍 포함 패스", en: "Pass with workshops" },
        price: { ko: "₩180,000부터", en: "From $119" },
        includes: { ko: "워크숍, 공연, 소셜 파티", en: "Workshops, shows and social parties" },
        duration: { ko: "1~3일", en: "1–3 days" },
      },
    ],
    priceNote: {
      ko: "1월 29일까지 이 가격, 1월 30일부터 인상",
      en: "These prices until January 29, higher from January 30",
    },
    program: [
      {
        period: { ko: "낮", en: "Day" },
        description: { ko: "워크숍, 요요플로우 부트캠프(별도 티켓)", en: "Workshops, Yoyo Flow Bootcamp (separate ticket)" },
      },
      {
        period: { ko: "저녁", en: "Evening" },
        description: {
          ko: "갈라쇼, 라이브 밴드 Taiwan Latin Smash, THE SAUCE 배틀",
          en: "Gala shows, live band Taiwan Latin Smash, THE SAUCE battle",
        },
      },
      {
        period: { ko: "밤", en: "Night" },
        description: { ko: "새벽 6시까지 소셜", en: "Social dancing until 6 a.m." },
      },
    ],
    programNote: { ko: "시간표는 아직 가안입니다", en: "The timetable is still provisional." },
    scheduleUrl: "https://sidf.kr/schedule",
    artists: [
      { ko: "요요플로우", en: "Yoyo Flow", photo: "/artists/sidf-2027/yoyo-flow.webp", instagram: [{ handle: "yoyoflowofficial" }] },
      { ko: "후안마토스", en: "Juan Matos", photo: "/artists/sidf-2027/juan-matos.webp", instagram: [{ handle: "juanpachangamatos" }] },
      {
        ko: "테리세실", en: "Terry Cecile", photo: "/artists/sidf-2027/terry-cecile.webp",
        instagram: [
          { label: "Terry", handle: "terry_alianza_prod" },
          { label: "Cécile", handle: "cecile_ovide" },
        ],
      },
      { ko: "윌머&마리아", en: "Wilmer & Maria", photo: "/artists/sidf-2027/wilmer-maria.webp", instagram: [{ handle: "wilmerymariaofficial" }] },
      { ko: "안젤로리토", en: "Angelo Rito", photo: "/artists/sidf-2027/angelo-rito.webp", instagram: [{ handle: "angelorito_" }] },
      { ko: "알리시아", en: "Alicia", photo: "/artists/sidf-2027/alicia.webp", instagram: [{ handle: "aliciavelascocolmenero" }] },
      { ko: "치키쿠바", en: "Chiky Cuba", photo: "/artists/sidf-2027/chiki-cuba.webp", instagram: [{ handle: "chiky.cuba" }] },
      { ko: "니콜로", en: "Nicolo", photo: "/artists/sidf-2027/nicolo.webp", instagram: [{ handle: "nicolo.de.angelis" }] },
    ],
    photoCredit: { name: "SIDF @sidf_official", url: "https://www.instagram.com/sidf_official/" },
    artistNote: { ko: "라인업은 계속 추가 중", en: "More artists are being added" },
    lineupUrl: "https://sidf.kr/artists",
    refund: { ko: "2027년 4월 9일까지 취소하면 90% 환불", en: "90% refund if you cancel by April 9, 2027." },
    refundUrl: "https://sidf.kr/refund",
    checkedAt: "2026-12-30",
  }],
  ["2027-reno-latin-dance-fest", {
    intro: { ko: "4일 밤 공연과 소셜, 금·토는 새벽 6시까지.", en: "Four nights of shows and social dancing, until 6 a.m. on Friday and Saturday." },
    passes: [
      {
        name: { ko: "이브닝 패스", en: "Evening pass" },
        price: { ko: "$210", en: "$210" },
        includes: { ko: "4일 밤 공연과 소셜, 오후 소셜, 목요일 워크숍", en: "Shows and social dancing on all four nights, afternoon socials, Thursday workshops" },
      },
      {
        name: { ko: "풀 패스", en: "Full Festival Pass" },
        price: { ko: "$370", en: "$370" },
        includes: { ko: "페스티벌 전체 일정", en: "Full festival access" },
      },
      {
        name: { ko: "VIP 풀 패스", en: "VIP Full Festival Pass" },
        price: { ko: "$500", en: "$500" },
        includes: { ko: "풀 패스 혜택, VIP 워크숍, 공연 지정석", en: "Full pass benefits, VIP workshops, reserved show seats" },
      },
    ],
    priceNote: { ko: "세금과 수수료 별도. VIP는 1월 6일까지 판매", en: "Plus tax and fees. VIP passes are sold until January 6." },
    program: [
      { period: { ko: "낮", en: "Day" }, description: { ko: "오후 소셜 12:00~18:30", en: "Afternoon social, 12:00–6:30 p.m." } },
      { period: { ko: "저녁", en: "Evening" }, description: { ko: "댄스 쇼케이스 19:30~22:30", en: "Dance showcase, 7:30–10:30 p.m." } },
      { period: { ko: "밤", en: "Night" }, description: { ko: "22:30부터 소셜, 목·일 새벽 4시, 금·토 새벽 6시까지", en: "Social dancing from 10:30 p.m., until 4 a.m. Thu and Sun, 6 a.m. Fri and Sat" } },
    ],
    scheduleUrl: "https://renolatindancefest.com/schedule-overview",
    refund: { ko: "환불 불가. 1월 6일까지 이름 변경 무료", en: "No refunds. Free name change until January 6." },
    refundUrl: "https://renolatindancefest.com/terms-conditions",
    checkedAt: "2026-12-30",
  }],
  ["la-luz-dance-festival-istanbul-2027", {
    intro: { ko: "이스탄불에서 4일 3박, 워크숍과 소셜, 공연, 파티.", en: "Four days and three nights of workshops, socials, shows and parties in Istanbul." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full Pass" },
        price: { ko: "€119", en: "€119" },
        includes: { ko: "워크숍, 소셜, 파티, 공연(호텔 별도)", en: "Workshops, socials, parties and shows (hotel not included)" },
      },
    ],
    priceNote: { ko: "단계별로 오르며 1월 15일부터 €149", en: "Price rises in stages, €149 from January 15." },
    programNote: { ko: "세부 시간표는 아직 공개되지 않았습니다", en: "The detailed timetable has not been published yet." },
    program: [
      { period: { ko: "금", en: "Fri" }, description: { ko: "도착과 오프닝", en: "Arrival and opening" } },
      { period: { ko: "토", en: "Sat" }, description: { ko: "종일 페스티벌", en: "Full festival day" } },
      { period: { ko: "일", en: "Sun" }, description: { ko: "종일 페스티벌", en: "Full festival day" } },
      { period: { ko: "월", en: "Mon" }, description: { ko: "출발", en: "Departure" } },
    ],
    scheduleUrl: "https://laluzdancefestival.com/schedule/",
    artists: [
      { ko: "Marco Espejo", en: "Marco Espejo" },
      { ko: "Christian & Gabriella", en: "Christian & Gabriella" },
      { ko: "Leandro & Jomante", en: "Leandro & Jomante" },
      { ko: "Victor & Monika", en: "Victor & Monika" },
      { ko: "Kenan & Işıl", en: "Kenan & Işıl" },
      { ko: "Michal & Nicki", en: "Michal & Nicki" },
      { ko: "Sakis & Mia", en: "Sakis & Mia" },
      { ko: "Mine & Serkan", en: "Mine & Serkan" },
    ],
    lineupUrl: "https://laluzdancefestival.com/line-up/",
    checkedAt: "2026-12-30",
  }],
  ["viva-la-bachata-texas-2027", {
    intro: { ko: "댈러스에서 4일 밤, 새벽 7시까지 바차타 소셜.", en: "Four nights of bachata socials in Dallas, until 7 a.m." },
    priceNote: { ko: "가격은 공식 티켓 페이지에서 확인하세요", en: "See the official ticket page for current prices." },
    program: [
      { period: { ko: "목", en: "Thu" }, description: { ko: "웰컴 프리파티, 새벽 4시까지", en: "Welcome pre-party until 4 a.m." } },
      { period: { ko: "금", en: "Fri" }, description: { ko: "워크숍, 메인 소셜 새벽 7시까지", en: "Workshops, main social until 7 a.m." } },
      { period: { ko: "토", en: "Sat" }, description: { ko: "워크숍, 북미 바차타 소셜 월드컵 예선, 소셜 새벽 7시까지", en: "Workshops, North American Bachata Social World Cup qualifier, social until 7 a.m." } },
      { period: { ko: "일", en: "Sun" }, description: { ko: "워크숍, 결선과 시상, 굿바이 소셜", en: "Workshops, finals and awards, goodbye social" } },
    ],
    scheduleUrl: "https://vivalabachata.com/schedule/",
    artists: [
      { ko: "Klau y Ros", en: "Klau y Ros" },
      { ko: "Carlos & Susan", en: "Carlos & Susan" },
      { ko: "Alonso & Noelia", en: "Alonso & Noelia" },
      { ko: "Emilien y Tehina", en: "Emilien y Tehina" },
      { ko: "Dario & Sara", en: "Dario & Sara" },
      { ko: "DJ Emerzive", en: "DJ Emerzive" },
      { ko: "DJ Rayo", en: "DJ Rayo" },
      { ko: "DJ Alfredo", en: "DJ Alfredo" },
    ],
    lineupUrl: "https://vivalabachata.com/artists/",
    checkedAt: "2026-12-30",
  }],
  ["latinfest-port-macquarie-2027", {
    intro: { ko: "호주 바닷가 도시에서 3일, 워크숍 40개 이상과 라이브 라틴 밴드.", en: "Three days by the sea in Australia, with 40+ workshops and a live Latin band." },
    passes: [
      {
        name: { ko: "얼리버드 풀 위켄드 패스", en: "Early bird full weekend pass" },
        price: { ko: "A$320", en: "A$320" },
        includes: { ko: "3일 전체 일정(마스터클래스, 개인 레슨 별도)", en: "The full three-day event (masterclasses and private lessons cost extra)" },
      },
    ],
    priceNote: { ko: "얼리버드는 수량 한정", en: "Limited early bird tickets." },
    program: [
      { period: { ko: "금", en: "Fri" }, description: { ko: "워크숍, 공연, 파티", en: "Workshops, performances, party" } },
      { period: { ko: "토", en: "Sat" }, description: { ko: "워크숍, 공연, 라이브 밴드와 파티", en: "Workshops, performances, live band and party" } },
      { period: { ko: "일", en: "Sun" }, description: { ko: "워크숍, 클로징 파티", en: "Workshops, closing party" } },
    ],
    checkedAt: "2026-12-30",
  }],
  ["latina-istriana-bachata-luxury-2027", {
    intro: { ko: "류블랴나의 겨울 바차타 주말, 새벽 4시까지 파티.", en: "A winter bachata weekend in Ljubljana, with parties until 4 a.m." },
    passes: [
      {
        name: { ko: "3일 패스", en: "3-day pass" },
        price: { ko: "€95", en: "€95" },
        includes: { ko: "워크숍과 파티 전체", en: "All workshops and parties" },
      },
      {
        name: { ko: "Sia & Rezi 마스터클래스", en: "Sia & Rezi masterclass" },
        price: { ko: "€35", en: "€35" },
        includes: { ko: "중급~상급, 패스와 별도", en: "Intermediate to advanced, separate from the pass" },
      },
    ],
    program: [
      { period: { ko: "금", en: "Fri" }, description: { ko: "워크숍 21:00, 파티 22:00~04:00", en: "Workshop 9 p.m., party 10 p.m.–4 a.m." } },
      { period: { ko: "토", en: "Sat" }, description: { ko: "마스터클래스 14:00, 워크숍 16:00, 파티 22:00~04:00", en: "Masterclass 2 p.m., workshops 4 p.m., party 10 p.m.–4 a.m." } },
      { period: { ko: "일", en: "Sun" }, description: { ko: "워크숍 15:00, 파티 22:00~03:00", en: "Workshops 3 p.m., party 10 p.m.–3 a.m." } },
    ],
    scheduleUrl: "https://www.salsalatinaistriana.com/luxury",
    artists: [
      { ko: "Julian Mr M & Varja", en: "Julian Mr M & Varja" },
      { ko: "Sia & Rezi", en: "Sia & Rezi" },
      { ko: "DJ Mega", en: "DJ Mega" },
      { ko: "DJ Clau", en: "DJ Clau" },
      { ko: "DJ Sam G", en: "DJ Sam G" },
      { ko: "DJ Elani", en: "DJ Elani" },
    ],
    checkedAt: "2026-12-30",
  }],
  ["thailand-latin-extravaganza-2027", {
    intro: { ko: "방콕에서 7일 밤 이어지는 살사·바차타·키좀바 축제. 크루즈 파티와 새벽 5시까지 소셜.", en: "Seven nights of salsa, bachata and kizomba in Bangkok, with a cruise party and socials until 5 a.m." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "฿6,800", en: "฿6,800" },
        includes: { ko: "1월 15~17일 파티", en: "Parties January 15–17" },
        duration: { ko: "3일 밤", en: "3 nights" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "฿7,820", en: "฿7,820" },
        includes: { ko: "워크숍, 공연, 파티, 풀 파티", en: "Workshops, shows, parties and pool party" },
        duration: { ko: "3일", en: "3 days" },
      },
      {
        name: { ko: "VIP 패스", en: "VIP pass" },
        price: { ko: "฿12,240", en: "฿12,240" },
        includes: { ko: "풀 패스에 크루즈와 전야·마무리 파티 포함", en: "Full pass plus the cruise, opening and closing parties" },
        duration: { ko: "7일", en: "7 days" },
      },
      {
        name: { ko: "주말 패스", en: "Weekend pass" },
        price: { ko: "฿6,120", en: "฿6,120" },
        includes: { ko: "토·일", en: "Saturday and Sunday" },
        duration: { ko: "2일", en: "2 days" },
      },
      {
        name: { ko: "1일 패스", en: "1-day pass" },
        price: { ko: "฿3,060", en: "฿3,060" },
        includes: { ko: "하루 이용", en: "One day" },
        duration: { ko: "1일", en: "1 day" },
      },
    ],
    program: [
      {
        period: { ko: "13일 (수)", en: "Wed 13" },
        description: { ko: "전야 워크숍과 소셜 파티", en: "Pre-party workshops and social" },
      },
      {
        period: { ko: "14일 (목)", en: "Thu 14" },
        description: { ko: "ICONSIAM에서 출발하는 크루즈 파티(별도 티켓, VIP 포함)", en: "Cruise party from ICONSIAM (separate ticket, included with VIP)" },
      },
      {
        period: { ko: "15~17일 (금~일)", en: "Fri–Sun 15–17" },
        description: { ko: "오전 11시부터 워크숍, 저녁 공연, 새벽 5시까지 소셜. 일요일 풀 파티", en: "Workshops from 11 a.m., evening shows, socials until 5 a.m. Pool party on Sunday" },
      },
      {
        period: { ko: "18~19일 (월~화)", en: "Mon–Tue 18–19" },
        description: { ko: "워크숍과 마무리 파티", en: "Workshops and closing parties" },
      },
    ],
    scheduleUrl: "https://thailandlatinextravaganza.com/agenda",
    artists: [
      { ko: "Adolfo Indacochea", en: "Adolfo Indacochea", photo: "/artists/tle-2027/adolfo-indacochea.webp", instagram: [{ handle: "adolfoindacochea" }] },
      { ko: "Tania Cannarsa", en: "Tania Cannarsa", photo: "/artists/tle-2027/tania-cannarsa.webp", instagram: [{ handle: "taniacannarsa" }] },
      { ko: "Maria & Vincen", en: "Maria & Vincen", photo: "/artists/tle-2027/maria-vincen.webp" },
      { ko: "Bersy Cortez", en: "Bersy Cortez", photo: "/artists/tle-2027/bersy-cortez.webp", instagram: [{ handle: "bersycortez" }] },
      { ko: "Antoni & Belen", en: "Antoni & Belen", photo: "/artists/tle-2027/antoni-belen.webp", instagram: [{ handle: "antoniybelenoficial" }] },
      { ko: "York & Lisa", en: "York & Lisa", photo: "/artists/tle-2027/york-lisa.webp", instagram: [{ handle: "lisayyorkbachata" }] },
      { ko: "Audi & Laura", en: "Audi & Laura", photo: "/artists/tle-2027/audi-laura.webp", instagram: [{ handle: "audilaura.official" }] },
      { ko: "Jojo & Jenny", en: "Jojo & Jenny", photo: "/artists/tle-2027/jojo-jenny.webp", instagram: [{ label: "Jojo", handle: "jonathan_mahoto" }, { label: "Jenny", handle: "princessjennyjen" }] },
    ],
    lineupUrl: "https://thailandlatinextravaganza.com/artists",
    photoCredit: {
      name: "Thailand Latin Extravaganza @thailand.latin.extravaganza",
      url: "https://www.instagram.com/thailand.latin.extravaganza/",
    },
    checkedAt: "2026-12-30",
  }],
  ["boracay-dance-escape-2027", {
    intro: { ko: "화이트 비치 바로 앞에서 5일간 춤추는 섬 축제. 키좀바, 어반키즈, 바차타, 살사.", en: "A five-day island festival right on White Beach. Kizomba, urban kiz, bachata and salsa." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "$70", en: "$70" },
        includes: { ko: "소셜과 밤 파티", en: "Socials and night parties" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "$110부터", en: "From $110" },
        includes: { ko: "금~월 워크숍과 파티, 보트 파티 제외", en: "Workshops and parties Friday–Monday, boat party not included" },
      },
      {
        name: { ko: "숙박+풀 패스 (2인실)", en: "Shared room + full pass" },
        price: { ko: "$649", en: "$649" },
        includes: { ko: "숙박, 풀 패스, 보트 파티", en: "Room, full pass and boat party" },
      },
      {
        name: { ko: "숙박+풀 패스 (1인실)", en: "Single room + full pass" },
        price: { ko: "$799", en: "$799" },
        includes: { ko: "숙박, 풀 패스, 보트 파티", en: "Room, full pass and boat party" },
      },
    ],
    priceNote: { ko: "풀 패스는 티켓 페이지에 $110, 공식 사이트에 $150로 나와 있어요. 결제 전에 확인하세요.", en: "The full pass is listed at $110 on the ticket page and $150 on the official site. Check before you pay." },
    program: [
      {
        period: { ko: "4일 (목)", en: "Thu 4" },
        description: { ko: "화이트 비치 웰컴 파티", en: "Welcome party by White Beach" },
      },
      {
        period: { ko: "5일 (금)", en: "Fri 5" },
        description: { ko: "워크숍, 선셋 비치 소셜", en: "Workshops, sunset beach social" },
      },
      {
        period: { ko: "6일 (토)", en: "Sat 6" },
        description: { ko: "그랜드 페스티벌 나이트", en: "Grand Festival Night" },
      },
      {
        period: { ko: "7일 (일)", en: "Sun 7" },
        description: { ko: "바닷가 워크숍", en: "Oceanfront workshops" },
      },
      {
        period: { ko: "8일 (월)", en: "Mon 8" },
        description: { ko: "마무리 비치 파티", en: "Farewell beach party" },
      },
    ],
    programNote: { ko: "선셋 보트 파티도 열려요. 날짜는 공식 안내마다 달라 주최자에게 확인하세요.", en: "There is also a sunset boat party. Official pages give different days, so check with the organizer." },
    scheduleUrl: "https://boracaydanceescape.com/",
    artists: [
      { ko: "Sensei", en: "Sensei", photo: "/artists/boracay-2027/sensei.webp" },
      { ko: "Nien", en: "Nien", photo: "/artists/boracay-2027/nien.webp" },
      { ko: "Allan", en: "Allan", photo: "/artists/boracay-2027/allan.webp", instagram: [{ handle: "allandeve" }] },
      { ko: "Theo", en: "Theo", photo: "/artists/boracay-2027/theo.webp" },
      { ko: "Rubén & Jana", en: "Rubén & Jana", photo: "/artists/boracay-2027/ruben-jana.webp" },
      { ko: "Anika Elena", en: "Anika Elena", photo: "/artists/boracay-2027/anika-elena.webp", instagram: [{ handle: "anika.elena" }] },
      { ko: "Tamba", en: "Tamba", photo: "/artists/boracay-2027/tamba.webp", instagram: [{ handle: "tambasalsache" }] },
      { ko: "Norien", en: "Norien", photo: "/artists/boracay-2027/norien.webp", instagram: [{ handle: "norien_palma" }] },
    ],
    lineupUrl: "https://boracaydanceescape.com/",
    photoCredit: {
      name: "Boracay Dance Escape @boracaydanceescape",
      url: "https://www.instagram.com/boracaydanceescape/",
    },
    refund: { ko: "패스는 환불되지 않아요.", en: "Passes are non-refundable." },
    refundUrl: "https://boracaydanceescape.com/",
    checkedAt: "2026-12-30",
  }],
  ["latin-notion-dance-festival-thailand-2027", {
    intro: { ko: "파타야에서 6일간 즐기는 바차타와 키좀바. 송끄란 파티와 풀 파티까지.", en: "Six days of bachata and kizomba in Pattaya, with Songkran and pool parties." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "฿4,600", en: "฿4,600" },
        includes: { ko: "모든 파티, 송끄란·풀 파티, 티셔츠 1장", en: "All parties, Songkran and pool parties, one T-shirt" },
        duration: { ko: "6일 밤", en: "6 nights" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "฿5,200", en: "฿5,200" },
        includes: { ko: "워크숍, 모든 파티, 티셔츠 1장", en: "Workshops, all parties, one T-shirt" },
        duration: { ko: "6일 밤", en: "6 nights" },
      },
      {
        name: { ko: "VIP 패스", en: "VIP pass" },
        price: { ko: "฿8,200", en: "฿8,200" },
        includes: { ko: "풀 패스에 마스터클래스 전체와 티셔츠 2장", en: "Full pass plus all masterclasses and two T-shirts" },
        duration: { ko: "6일 밤", en: "6 nights" },
      },
    ],
    priceNote: { ko: "세금과 수수료 별도", en: "Taxes and fees not included" },
    program: [
      {
        period: { ko: "14일 (수)", en: "Wed 14" },
        description: { ko: "커피 하우스 파티", en: "Coffee House Party" },
      },
      {
        period: { ko: "15일 (목)", en: "Thu 15" },
        description: { ko: "송끄란 파티, 오프닝 파티", en: "Songkran party, opening party" },
      },
      {
        period: { ko: "16일 (금)", en: "Fri 16" },
        description: { ko: "워크숍, 마스터클래스, 노션컵 아마추어, 파티", en: "Workshops, masterclasses, Notion Cup Amateur, party" },
      },
      {
        period: { ko: "17일 (토)", en: "Sat 17" },
        description: { ko: "워크숍, 마스터클래스, 키좀바 배틀, 바차타 월드 챔피언십 예선, 파티", en: "Workshops, masterclasses, kizomba battle, Bachata World Championship qualifier, party" },
      },
      {
        period: { ko: "18일 (일)", en: "Sun 18" },
        description: { ko: "워크숍, 풀 파티, 백 투 스쿨 파티", en: "Workshops, pool party, Back to School Party" },
      },
      {
        period: { ko: "19일 (월)", en: "Mon 19" },
        description: { ko: "하와이 클로징 파티", en: "Hawaii closing party" },
      },
    ],
    scheduleUrl: "https://thb.latinnotion.com/festival-schedule",
    artists: [
      { ko: "Jah J'a", en: "Jah J'a", photo: "/artists/latin-notion-2027/jah-ja.webp", instagram: [{ handle: "jahjacountjahbalance" }] },
      { ko: "Carlos & Paz", en: "Carlos & Paz", photo: "/artists/latin-notion-2027/carlos-paz.webp", instagram: [{ handle: "carlosypaz" }] },
      { ko: "David Cohen", en: "David Cohen", photo: "/artists/latin-notion-2027/david-cohen.webp", instagram: [{ handle: "davidruach1" }] },
      { ko: "Melvin & Gatica", en: "Melvin & Gatica", photo: "/artists/latin-notion-2027/melvin-gatica.webp", instagram: [{ handle: "melvin_gatica_bachata" }] },
      { ko: "Adham", en: "Adham", photo: "/artists/latin-notion-2027/adham.webp" },
      { ko: "Adrian & Carol", en: "Adrian & Carol", photo: "/artists/latin-notion-2027/adrian-carol.webp" },
      { ko: "Adrian & Sheri", en: "Adrian & Sheri", photo: "/artists/latin-notion-2027/adrian-sheri.webp", instagram: [{ handle: "adrianysheri" }] },
      { ko: "Alton Lee", en: "Alton Lee", photo: "/artists/latin-notion-2027/alton-lee.webp" },
    ],
    lineupUrl: "https://thb.latinnotion.com/artists/",
    photoCredit: {
      name: "Latin Notion Thailand @latinnotion.thailand",
      url: "https://www.instagram.com/latinnotion.thailand/",
    },
    refund: { ko: "티켓은 환불과 양도가 안 돼요. 행사가 취소되면 환불해요.", en: "Tickets are non-refundable and non-transferable. They are refunded if the festival is cancelled." },
    refundUrl: "https://thb.latinnotion.com/terms-conditions/",
    checkedAt: "2026-12-30",
  }],
  ["big-salsa-and-bachata-festival-san-diego-2027", {
    intro: { ko: "낮에는 워크숍, 저녁에는 공연, 새벽까지 파티.", en: "Workshops by day, shows in the evening, parties into the early morning." },
    refund: { ko: "환불되지 않아요.", en: "No refunds." },
    refundUrl: "https://www.bigsalsafestival.com/san-diego",
    checkedAt: "2026-12-30",
  }],
  ["new-york-sbkz-congress-2027", {
    intro: { ko: "살사, 바차타, 키좀바, 주크를 한 호텔에서. 소셜은 새벽 6시까지.", en: "Salsa, bachata, kizomba and zouk in one hotel, with social dancing until 6 a.m." },
    artists: [
      { ko: "Kate Rodriguez", en: "Kate Rodriguez" },
      { ko: "Angel & Stephany", en: "Angel & Stephany" },
      { ko: "Ana & Guggie", en: "Ana & Guggie" },
      { ko: "Pedrinho & Beatriz", en: "Pedrinho & Beatriz" },
      { ko: "Albir & Natalia", en: "Albir & Natalia" },
      { ko: "Antoni & Belen", en: "Antoni & Belen", instagram: [{ handle: "antoniybelenoficial" }] },
      { ko: "Karel Flores", en: "Karel Flores" },
      { ko: "Gaby & Estefy", en: "Gaby & Estefy", instagram: [{ handle: "gabyyestefyoficial" }] },
    ],
    lineupUrl: "https://nysbkzcongress.com/artists/",
    refund: { ko: "환불되지 않아요.", en: "No refunds." },
    refundUrl: "https://nysbkzcongress.com/faq/",
    checkedAt: "2026-12-30",
  }],
  ["bachazouk-world-congress-madrid-2027", {
    intro: { ko: "바차주크를 배우고 추는 3일.", en: "Three days of bachazouk workshops and socials." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€95", en: "€95" },
        includes: { ko: "바차타 메인 워크숍, 바차주크·주크 일부 워크숍, 모든 소셜", en: "Main bachata workshops, selected bachazouk and zouk workshops, all socials" },
      },
      {
        name: { ko: "바차주크 패스", en: "Bachazouk pass" },
        price: { ko: "€115", en: "€115" },
        includes: { ko: "풀 패스에 바차주크·브라질리언 주크 워크숍 전체 추가", en: "Full pass plus every bachazouk and Brazilian zouk workshop" },
      },
    ],
    priceNote: { ko: "수수료 별도", en: "Fees not included." },
    checkedAt: "2026-12-30",
  }],
  ["wend-bachata-lille-festival-2027", {
    intro: { ko: "릴 근교에서 즐기는 3일간의 바차타 워크숍과 소셜.", en: "Three days of bachata workshops and socials near Lille." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "€30", en: "€30" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€75", en: "€75" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
      {
        name: { ko: "토요일 패스", en: "Saturday pass" },
        price: { ko: "€50", en: "€50" },
        includes: { ko: "토요일 하루", en: "Saturday only" },
      },
      {
        name: { ko: "일요일 패스", en: "Sunday pass" },
        price: { ko: "€40", en: "€40" },
        includes: { ko: "일요일 하루", en: "Sunday only" },
      },
    ],
    program: [
      {
        period: { ko: "22일 (금)", en: "Fri 22" },
        description: { ko: "저녁 워크숍과 DJ 파티", en: "Evening workshops and DJ party" },
      },
      {
        period: { ko: "23일 (토)", en: "Sat 23" },
        description: { ko: "워크숍, 파란색 드레스 코드 파티 밤 10:15~새벽 4시", en: "Workshops, then a blue-themed party from 10:15 p.m. to 4 a.m." },
      },
      {
        period: { ko: "24일 (일)", en: "Sun 24" },
        description: { ko: "밤 9시까지 워크숍과 소셜", en: "Workshops and socials until 9 p.m." },
      },
    ],
    artists: [
      { ko: "Tonio Kan", en: "Tonio Kan" },
      { ko: "Ezo & Hugo", en: "Ezo & Hugo" },
      { ko: "Manue Elarios", en: "Manue Elarios" },
      { ko: "Olivia & Juan", en: "Olivia & Juan" },
      { ko: "Mattéo & Marie", en: "Mattéo & Marie" },
      { ko: "Ibra & Julie", en: "Ibra & Julie" },
      { ko: "Paco & Vera", en: "Paco & Vera" },
      { ko: "Mélissa Taddei", en: "Mélissa Taddei" },
    ],
    lineupUrl: "https://www.dancart.fr/wend-bachata/",
    checkedAt: "2026-12-30",
  }],
  ["bachata-sensual-world-congress-2027", {
    intro: { ko: "70시간이 넘는 소셜과 센슈얼 바차타 워크숍.", en: "More than 70 hours of social dancing plus sensual bachata workshops." },
    passes: [
      {
        name: { ko: "센슈얼 패스", en: "Sensual pass" },
        price: { ko: "€160", en: "€160" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
    ],
    program: [
      {
        period: { ko: "13일 (수)", en: "Wed 13" },
        description: { ko: "공식 전야 파티", en: "Official pre-party" },
      },
      {
        period: { ko: "매일", en: "Daily" },
        description: { ko: "낮 소셜 14시간, 애프터파티는 오전 9시까지", en: "14 hours of day socials, after-party until 9 a.m." },
      },
    ],
    artists: [
      { ko: "Korke & Judith", en: "Korke & Judith" },
      { ko: "Marco & Sara", en: "Marco & Sara" },
      { ko: "Luis & Andrea", en: "Luis & Andrea" },
      { ko: "Pablo & Raquel", en: "Pablo & Raquel", instagram: [{ handle: "pabloyraquelbachata" }] },
      { ko: "Alonso & Noelia", en: "Alonso & Noelia" },
      { ko: "Gloria & Ataca", en: "Gloria & Ataca" },
      { ko: "Carlos & Susan", en: "Carlos & Susan" },
      { ko: "Berra & Nazaret", en: "Berra & Nazaret" },
    ],
    lineupUrl: "https://www.goandance.com/en/event/9157/bachata-sensual-world-congress-2027-bswc",
    checkedAt: "2026-12-30",
  }],
  ["cambre-dance-festival-2027", {
    intro: { ko: "인원을 제한해 아티스트와 가깝게 즐기는 살사·바차타 축제.", en: "A limited-capacity salsa and bachata festival, close to the artists." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€140", en: "€140" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
    ],
    artists: [
      { ko: "Daniel Sánchez", en: "Daniel Sánchez" },
      { ko: "Abdel & Lety", en: "Abdel & Lety" },
      { ko: "Eduard & María", en: "Eduard & María" },
      { ko: "Miriam Toca", en: "Miriam Toca" },
      { ko: "Erik & Monika", en: "Erik & Monika" },
      { ko: "Borja González", en: "Borja González" },
      { ko: "David & Laura", en: "David & Laura" },
      { ko: "Noemí López", en: "Noemí López" },
    ],
    lineupUrl: "https://www.goandance.com/es/evento/9549/cambre-dance-festival-2027",
    refund: { ko: "행사가 취소될 때만 환불돼요. 이름 변경은 1월 10일까지 €10.", en: "Refunded only if the event is cancelled. Name change €10 until 10 January." },
    refundUrl: "https://www.goandance.com/es/evento/9549/cambre-dance-festival-2027",
    checkedAt: "2026-12-30",
  }],
  ["sensual-movement-11th-anniversary", {
    intro: { ko: "올랜도 호텔에서 여는 11주년 행사. 풀 파티와 오전 9시까지 이어지는 소셜.", en: "The 11th anniversary edition in an Orlando hotel, with pool parties and socials until 9 a.m." },
    artists: [
      { ko: "Melvin & Gatica", en: "Melvin & Gatica", instagram: [{ handle: "melvin_gatica_bachata" }] },
      { ko: "Cornel & Rithika", en: "Cornel & Rithika" },
      { ko: "Marco & Sara", en: "Marco & Sara" },
      { ko: "Ros & Klau", en: "Ros & Klau" },
      { ko: "Dmitriy & Katia", en: "Dmitriy & Katia" },
      { ko: "Mauricio & Serena", en: "Mauricio & Serena" },
      { ko: "Rezi & Sia", en: "Rezi & Sia" },
    ],
    lineupUrl: "https://sensualmovementusa.com/sensual-movement-11th-anniversary",
    refund: { ko: "환불되지 않아요.", en: "No refunds." },
    refundUrl: "https://sensualmovementusa.com/sensual-movement-11th-anniversary",
    checkedAt: "2026-12-30",
  }],
  ["hawaii-salsa-and-bachata-congress-2027", {
    intro: { ko: "와이키키에서 5일 밤 동안 즐기는 살사와 바차타.", en: "Five nights of salsa and bachata in Waikiki." },
    passes: [
      {
        name: { ko: "5일 저녁 패스", en: "5-night evening pass" },
        price: { ko: "$175", en: "$175" },
        includes: { ko: "저녁 공연과 소셜, 워크숍 없음", en: "Evening shows and socials, no workshops" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "$285", en: "$285" },
        includes: { ko: "전야 파티, 워크숍, 공연, 소셜", en: "Pre-parties, workshops, shows and socials" },
      },
    ],
    priceNote: { ko: "12월 가격이에요. 1월 4일부터 올라요. 수수료 별도.", en: "December prices; they go up on 4 January. Fees not included." },
    program: [
      {
        period: { ko: "17일 (수)", en: "Wed 17" },
        description: { ko: "공식 전야 파티 (21세 이상)", en: "Official pre-party (21+)" },
      },
      {
        period: { ko: "18일 (목)", en: "Thu 18" },
        description: { ko: "낮 비치 파티, 밤 환영 파티 (21세 이상)", en: "Beach party by day, welcome party at night (21+)" },
      },
      {
        period: { ko: "19~21일 (금~일)", en: "Fri–Sun 19–21" },
        description: { ko: "Sheraton Waikiki에서 본행사", en: "Main event at the Sheraton Waikiki" },
      },
    ],
    refund: { ko: "환불되지 않아요.", en: "No refunds." },
    refundUrl: "https://www.hawaiisalsabachatacongress.com/",
    checkedAt: "2026-12-30",
  }],
  ["bachata-czech-republic-festival", {
    intro: { ko: "한 호텔에서 워크숍, 공연, 사흘 밤 파티를.", en: "Workshops, shows and three nights of parties in one hotel." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "€75", en: "€75" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€115", en: "€115" },
        includes: { ko: "워크숍과 파티 전체", en: "All workshops and parties" },
      },
    ],
    priceNote: { ko: "풀 패스는 1월 3일까지 €115, 1월 31일까지 €120, 2월 25일까지 €130, 현장 €140.", en: "Full pass €115 until 3 January, €120 until 31 January, €130 until 25 February, €140 at the door." },
    program: [
      {
        period: { ko: "26일 (금)", en: "Fri 26" },
        description: { ko: "오후 5:45부터 워크숍, 환영 파티 새벽 6시까지", en: "Workshops from 5:45 p.m., welcome party until 6 a.m." },
      },
      {
        period: { ko: "27일 (토)", en: "Sat 27" },
        description: { ko: "워크숍 8회, 갈라 공연과 파티 새벽 6시까지", en: "Eight workshop rounds, gala shows and party until 6 a.m." },
      },
      {
        period: { ko: "28일 (일)", en: "Sun 28" },
        description: { ko: "낮 12:45부터 워크숍, 마무리 파티 새벽 4시까지", en: "Workshops from 12:45 p.m., farewell party until 4 a.m." },
      },
    ],
    scheduleUrl: "https://bachataczechrepublic.com/program",
    artists: [
      { ko: "Jorge & Mónica", en: "Jorge & Mónica" },
      { ko: "Felipe & Tiago", en: "Felipe & Tiago" },
      { ko: "Ofir & Ofri", en: "Ofir & Ofri" },
      { ko: "Eduard & María", en: "Eduard & María" },
      { ko: "Kornel & Katherine", en: "Kornel & Katherine" },
      { ko: "Emigen & Emanuela", en: "Emigen & Emanuela" },
      { ko: "Sia & Rezi", en: "Sia & Rezi" },
      { ko: "Diego & Ola", en: "Diego & Ola" },
    ],
    lineupUrl: "https://bachataczechrepublic.com/artists",
    refund: { ko: "환불되지 않아요. 2월 25일까지 €10에 양도할 수 있어요.", en: "No refunds. Transfer for €10 until 25 February." },
    refundUrl: "https://bachataczechrepublic.com/faq",
    checkedAt: "2026-12-30",
  }],
  ["sensual-bachata-festival-bucharest-2027", {
    intro: { ko: "워크숍과 사흘 밤 파티, 총상금 €2,000 잭앤질 대회.", en: "Workshops, three party nights and a Jack & Jill with €2,000 in prizes." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "€80", en: "€80" },
        includes: { ko: "사흘 밤 파티", en: "All three party nights" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€100", en: "€100" },
        includes: { ko: "워크숍과 파티 전체", en: "All workshops and parties" },
      },
      {
        name: { ko: "콤보 패스", en: "Combo pass" },
        price: { ko: "€140", en: "€140" },
        includes: { ko: "풀 패스에 마스터클래스 6시간 추가", en: "Full pass plus 6 hours of masterclasses" },
      },
    ],
    priceNote: { ko: "풀 패스와 콤보 패스는 1월 3일까지 할인 가격. 이후 €115, €150.", en: "Full and combo prices are discounted until 3 January, then €115 and €150." },
    artists: [
      { ko: "Agustin & Alba", en: "Agustin & Alba" },
      { ko: "Aitor & Sara", en: "Aitor & Sara" },
      { ko: "Aitor & Angelica", en: "Aitor & Angelica" },
      { ko: "Alonso & Noelia", en: "Alonso & Noelia" },
      { ko: "Ataca & Gloria", en: "Ataca & Gloria" },
      { ko: "Cosmina Chivu", en: "Cosmina Chivu" },
      { ko: "Irene & Tomas", en: "Irene & Tomas" },
      { ko: "Korke & Judith", en: "Korke & Judith" },
    ],
    lineupUrl: "https://bachatasensual.ro/",
    checkedAt: "2026-12-30",
  }],
  ["lento-dance-festival-vienna-bachata-festival", {
    intro: { ko: "빈에서 열리는 3일간의 바차타 워크숍과 낮·밤 파티.", en: "Three days of bachata workshops with day and night parties in Vienna." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "€90", en: "€90" },
        includes: { ko: "밤 파티 전체", en: "All night parties" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€149", en: "€149" },
        includes: { ko: "워크숍과 낮·밤 파티, 마스터클래스 제외", en: "Workshops and day and night parties, no masterclasses" },
      },
      {
        name: { ko: "골든 패스", en: "Golden pass" },
        price: { ko: "€179", en: "€179" },
        includes: { ko: "풀 패스에 마스터클래스 2개 추가", en: "Full pass plus two masterclasses" },
      },
      {
        name: { ko: "커플 패스", en: "Couple pass" },
        price: { ko: "€284", en: "€284" },
        includes: { ko: "두 사람, 워크숍과 파티", en: "Two people, workshops and parties" },
      },
    ],
    artists: [
      { ko: "Marco & Sara", en: "Marco & Sara" },
      { ko: "Miguel & Sunsire", en: "Miguel & Sunsire", instagram: [{ handle: "miguelysunsire" }] },
    ],
    lineupUrl: "https://www.lentodance.at/festival",
    checkedAt: "2026-12-30",
  }],
  ["all-stars-budapest-bachata-festival-2027", {
    intro: { ko: "스파 호텔에서 즐기는 바차타 100% 축제. 워크숍 30개와 오후 소셜.", en: "A 100% bachata festival in a spa hotel, with 30 workshops and afternoon socials." },
    artists: [
      { ko: "Ronald & Alba", en: "Ronald & Alba" },
      { ko: "Carlos & Paz", en: "Carlos & Paz", instagram: [{ handle: "carlosypaz" }] },
      { ko: "York & Lisa", en: "York & Lisa", instagram: [{ handle: "lisayyorkbachata" }] },
      { ko: "Mijat & Milica", en: "Mijat & Milica" },
      { ko: "Vrajim", en: "Vrajim" },
      { ko: "Barny & Lily", en: "Barny & Lily" },
      { ko: "Brumi & Rita", en: "Brumi & Rita" },
      { ko: "Akos & Ancsi", en: "Akos & Ancsi" },
    ],
    lineupUrl: "https://www.allstarsfestival.com/budapest-bachata-festival-2027/",
    checkedAt: "2026-12-30",
  }],
  ["bam-bachata-masquerade-festival-2027", {
    intro: { ko: "한 호텔에서 두 개의 바차타 플로어로 즐기는 주말.", en: "A bachata weekend on two floors, all in one hotel." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "€38", en: "€38" },
        includes: { ko: "모든 파티", en: "All parties" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€105", en: "€105" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
      {
        name: { ko: "커플 풀 패스", en: "Couple full pass" },
        price: { ko: "€200", en: "€200" },
        includes: { ko: "두 사람", en: "Two people" },
      },
    ],
    program: [
      {
        period: { ko: "6일 (토)", en: "Sat 6" },
        description: { ko: "잭앤질 대회 (참가비 €20)", en: "Jack & Jill competition (€20 entry)" },
      },
    ],
    checkedAt: "2026-12-30",
  }],
  ["malmo-bachata-festival", {
    intro: { ko: "새벽 6시까지 이어지는 파티 4번과 센슈얼 바차타 워크숍 20시간.", en: "Four parties until 6 a.m. and 20 hours of sensual bachata workshops." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "€95", en: "€95" },
        includes: { ko: "모든 파티", en: "All parties" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€115", en: "€115" },
        includes: { ko: "워크숍과 파티 전체", en: "All workshops and parties" },
      },
    ],
    priceNote: { ko: "풀 패스는 새해 할인 가격. 정가 €150.", en: "New Year offer on the full pass; regular price €150." },
    artists: [
      { ko: "Pablo & Raquel", en: "Pablo & Raquel", instagram: [{ handle: "pabloyraquelbachata" }] },
      { ko: "Cristian & Gabriela", en: "Cristian & Gabriela" },
      { ko: "Carlos & Paz", en: "Carlos & Paz", instagram: [{ handle: "carlosypaz" }] },
      { ko: "Masa & Polina", en: "Masa & Polina" },
      { ko: "David & Aylin", en: "David & Aylin" },
      { ko: "Alvaro & Sara", en: "Alvaro & Sara" },
      { ko: "Gregory & Karolina", en: "Gregory & Karolina" },
      { ko: "Valentin & Angy", en: "Valentin & Angy" },
    ],
    lineupUrl: "https://www.goandance.com/en/event/9558/malmoe-bachata-festival-sweden-february-2027",
    refund: { ko: "환불되지 않아요. 이름 변경 €10.", en: "No refunds. Name change €10." },
    refundUrl: "https://www.goandance.com/en/event/9558/malmoe-bachata-festival-sweden-february-2027",
    checkedAt: "2026-12-30",
  }],
  ["toulouse-bachata-edition", {
    intro: { ko: "세 개의 홀에서 35시간이 넘는 워크숍과 사흘 밤 파티.", en: "More than 35 hours of workshops in three rooms and three party nights." },
    artists: [
      { ko: "Gaby & Estefy", en: "Gaby & Estefy", instagram: [{ handle: "gabyyestefyoficial" }] },
      { ko: "Marc & Marilyn", en: "Marc & Marilyn", instagram: [{ handle: "marcymarilyn" }] },
      { ko: "Juan & Sara", en: "Juan & Sara", instagram: [{ handle: "juanysara_bachata" }] },
      { ko: "Mika & Eliana", en: "Mika & Eliana", instagram: [{ label: "Mika", handle: "mika_dlm" }, { label: "Eliana", handle: "eli.maceiras" }] },
      { ko: "Adrian & Virginia", en: "Adrian & Virginia", instagram: [{ handle: "adrianyvirginiaoficial" }] },
      { ko: "Bastien & Morgane", en: "Bastien & Morgane", instagram: [{ handle: "bastien_morgane_bachata" }] },
      { ko: "Elwin & Gaby", en: "Elwin & Gaby", instagram: [{ handle: "elwinygabyoficial" }] },
      { ko: "Daniel & Juliana", en: "Daniel & Juliana", instagram: [{ label: "Daniel", handle: "daniel.k.bachata" }, { label: "Juliana", handle: "juliana.bachata" }] },
    ],
    lineupUrl: "https://www.goandance.com/es/evento/9262/toulouse-bachata-edition",
    checkedAt: "2026-12-30",
  }],
  ["bacharaiso-2027", {
    intro: { ko: "풀리아 바닷가 호텔에서 25시간이 넘는 워크숍과 소셜.", en: "More than 25 hours of workshops and social nights in a seaside hotel in Puglia." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€99", en: "€99" },
        includes: { ko: "워크숍과 소셜 나이트 2회, 숙박 제외", en: "Workshops and both social nights, no accommodation" },
      },
    ],
    priceNote: { ko: "숙박 포함 패키지는 매진이에요.", en: "Packages with accommodation are sold out." },
    artists: [
      { ko: "Masa & Polina", en: "Masa & Polina" },
      { ko: "Tonio Kan", en: "Tonio Kan" },
      { ko: "Raquel", en: "Raquel" },
      { ko: "Melonito", en: "Melonito" },
      { ko: "Claudio", en: "Claudio" },
      { ko: "Chicho & Liza", en: "Chicho & Liza" },
      { ko: "Mikael Bozon", en: "Mikael Bozon" },
      { ko: "Roberto & Giulia", en: "Roberto & Giulia" },
    ],
    lineupUrl: "https://www.bacharaiso.it/",
    checkedAt: "2026-12-30",
  }],
  ["big3-festival-2027", {
    intro: { ko: "살사, 바차타, 키좀바, 주크를 한 곳에서. 낮과 밤 소셜 30시간 이상.", en: "Salsa, bachata, kizomba and zouk under one roof, with 30+ hours of socials." },
    passes: [
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "€99", en: "€99" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€169", en: "€169" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
    ],
    priceNote: { ko: "매달 올라요.", en: "Prices go up every month." },
    artists: [
      { ko: "Panagiotis & Myrto", en: "Panagiotis & Myrto" },
      { ko: "Victor Ortega", en: "Victor Ortega" },
      { ko: "Eloy", en: "Eloy" },
      { ko: "Alicia Velasco", en: "Alicia Velasco", instagram: [{ handle: "aliciavelascocolmenero" }] },
      { ko: "Talal & Edyta", en: "Talal & Edyta" },
      { ko: "Albir & Natalia", en: "Albir & Natalia" },
      { ko: "Audi & Laura", en: "Audi & Laura", instagram: [{ handle: "audilaura.official" }] },
      { ko: "Kadu & Carolina", en: "Kadu & Carolina" },
    ],
    lineupUrl: "https://www.goandance.com/en/event/9217/big3-festival-2027",
    checkedAt: "2026-12-30",
  }],
  ["bachatation-2027", {
    intro: { ko: "다섯 개 스튜디오에서 40시간이 넘는 워크숍과 소셜.", en: "More than 40 hours of workshops and socials across five studios." },
    passes: [
      {
        name: { ko: "VIP 파티 패스", en: "VIP party pass" },
        price: { ko: "€79", en: "€79" },
        includes: { ko: "저녁·밤 파티, 공연, 파티 전 워크숍", en: "Evening and night parties, shows and pre-party workshops" },
      },
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€119", en: "€119" },
        includes: { ko: "워크숍, 공연, 파티 전체", en: "All workshops, shows and parties" },
      },
    ],
    priceNote: { ko: "얼리버드 가격", en: "Early bird prices." },
    program: [
      {
        period: { ko: "25일 (목)", en: "Thu 25" },
        description: { ko: "저녁 8시 환영 워크숍, 9시 오프닝 파티", en: "Welcome workshop at 8 p.m., opening party at 9 p.m." },
      },
      {
        period: { ko: "26일 (금)", en: "Fri 26" },
        description: { ko: "오후 5시부터 워크숍, 밤 10시 공연과 파티", en: "Workshops from 5 p.m., shows and party at 10 p.m." },
      },
      {
        period: { ko: "27일 (토)", en: "Sat 27" },
        description: { ko: "오전 10시부터 워크숍, 밤 10시 갈라 파티", en: "Workshops from 10 a.m., gala party at 10 p.m." },
      },
      {
        period: { ko: "28일 (일)", en: "Sun 28" },
        description: { ko: "마무리 워크숍, 저녁 6시 작별 소셜", en: "Closing workshops, farewell social at 6 p.m." },
      },
    ],
    scheduleUrl: "https://www.bachatation.de/program.php",
    artists: [
      { ko: "Antoni & Belen", en: "Antoni & Belen", instagram: [{ handle: "antoniybelenoficial" }] },
      { ko: "Edu & Vir", en: "Edu & Vir" },
      { ko: "Ana & Edu", en: "Ana & Edu" },
      { ko: "Mario & Lidia", en: "Mario & Lidia", instagram: [{ handle: "marioylidiaoficial" }] },
      { ko: "Juanjo & Maria", en: "Juanjo & Maria" },
      { ko: "Vincenzo & Dalila", en: "Vincenzo & Dalila" },
      { ko: "Eduardo & Natalia", en: "Eduardo & Natalia" },
      { ko: "Rafael & Eli", en: "Rafael & Eli" },
    ],
    lineupUrl: "https://www.bachatation.de/artists.php",
    checkedAt: "2026-12-30",
  }],
  ["sorrento-bachata-experience-2027", {
    intro: { ko: "세 개의 홀에서 배우고 두 번의 밤 파티를 즐기는 주말.", en: "Workshops in three rooms and two party nights." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€119", en: "€119" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
      {
        name: { ko: "토·일 패스", en: "Saturday–Sunday pass" },
        price: { ko: "€94", en: "€94" },
        includes: { ko: "토요일과 일요일", en: "Saturday and Sunday" },
      },
      {
        name: { ko: "토요일 패스", en: "Saturday pass" },
        price: { ko: "€80", en: "€80" },
        includes: { ko: "토요일 하루", en: "Saturday only" },
      },
    ],
    program: [
      {
        period: { ko: "26일 (금)", en: "Fri 26" },
        description: { ko: "공연 경연", en: "Show contest" },
      },
      {
        period: { ko: "27일 (토)", en: "Sat 27" },
        description: { ko: "바차타 소셜 이탈리안 컵", en: "Bachata Social Italian Cup" },
      },
    ],
    artists: [
      { ko: "Simona Buonanno", en: "Simona Buonanno" },
      { ko: "Riccardo & Silvia", en: "Riccardo & Silvia" },
      { ko: "Agustin & Alba", en: "Agustin & Alba" },
      { ko: "Nacho & Silvia", en: "Nacho & Silvia", instagram: [{ handle: "nachoysilviaoficial" }] },
      { ko: "Alonso & Noelia", en: "Alonso & Noelia" },
      { ko: "Isaam & Charlott", en: "Isaam & Charlott" },
    ],
    lineupUrl: "https://www.goandance.com/en/event/9329/sorrento-bachata-experience-2027",
    checkedAt: "2026-12-30",
  }],
  ["viva-la-bachata-sensual-weekender-2027", {
    intro: { ko: "바차타 센슈얼 창시자 Korke & Judith와 함께하는 주말.", en: "A weekend with Korke & Judith, creators of bachata sensual." },
    passes: [
      {
        name: { ko: "풀 패스 (입문 트랙)", en: "Full pass, Apprentice track" },
        price: { ko: "$175", en: "$175" },
        includes: { ko: "트랙 워크숍, 금·토 파티", en: "Track workshops, Friday and Saturday parties" },
      },
      {
        name: { ko: "풀 패스 (중급 이상 트랙)", en: "Full pass, Intermediate+ track" },
        price: { ko: "$225", en: "$225" },
        includes: { ko: "트랙 워크숍, 금·토 파티", en: "Track workshops, Friday and Saturday parties" },
      },
    ],
    priceNote: { ko: "현장은 $199, $250이고 자리가 있을 때만 판매해요.", en: "$199 and $250 at the door, subject to availability." },
    artists: [
      { ko: "Korke & Judith", en: "Korke & Judith" },
      { ko: "Luis & Andrea", en: "Luis & Andrea" },
      { ko: "Kiana & McKenzie", en: "Kiana & McKenzie" },
      { ko: "DJ Emerzive", en: "DJ Emerzive" },
      { ko: "DJ Zaccari", en: "DJ Zaccari" },
      { ko: "DJ Damian", en: "DJ Damian" },
      { ko: "DJ Valeria", en: "DJ Valeria" },
    ],
    refund: { ko: "환불되지 않아요.", en: "No refunds." },
    refundUrl: "https://www.eventbrite.com/e/viva-la-bachata-sensual-weekender-tickets-1999975573779",
    checkedAt: "2026-12-30",
  }],
  ["istanbul-world-dance-congress-2027", {
    intro: { ko: "살사와 바차타 라이브 콘서트까지 즐기는 이스탄불 축제.", en: "An Istanbul festival with live salsa and bachata concerts." },
    passes: [
      {
        name: { ko: "소셜 패스", en: "Social pass" },
        price: { ko: "€160", en: "€160" },
        includes: { ko: "낮 소셜, 공연, 파티, 콘서트, 일부 워크숍", en: "Day socials, shows, parties, concerts and some workshops" },
      },
      {
        name: { ko: "익스클루시브 패스", en: "Exclusive pass" },
        price: { ko: "€200", en: "€200" },
        includes: { ko: "소셜 패스에 워크숍 전체 추가", en: "Everything in the social pass plus all workshops" },
      },
      {
        name: { ko: "1일 패스", en: "Day pass" },
        price: { ko: "€100", en: "€100" },
        includes: { ko: "하루 워크숍, 공연, 파티", en: "One day of workshops, shows and parties" },
      },
    ],
    priceNote: { ko: "마스터클래스와 부트캠프는 별도", en: "Masterclasses and bootcamps cost extra." },
    program: [
      {
        period: { ko: "19일 (금)", en: "Fri 19" },
        description: { ko: "La Maxima 살사 라이브", en: "La Maxima live salsa concert" },
      },
      {
        period: { ko: "20일 (토)", en: "Sat 20" },
        description: { ko: "Charles Luis, Shama, Dimelo Cupido 바차타 라이브", en: "Charles Luis, Shama and Dimelo Cupido live bachata concert" },
      },
    ],
    artists: [
      { ko: "Marco & Sara", en: "Marco & Sara" },
      { ko: "Melvin & Gatica", en: "Melvin & Gatica", instagram: [{ handle: "melvin_gatica_bachata" }] },
      { ko: "Cornel & Rithika", en: "Cornel & Rithika" },
      { ko: "Luis & Andrea", en: "Luis & Andrea" },
      { ko: "Gero & Migle", en: "Gero & Migle" },
      { ko: "Antoni & Belen", en: "Antoni & Belen", instagram: [{ handle: "antoniybelenoficial" }] },
      { ko: "Yoyo Flow", en: "Yoyo Flow", instagram: [{ handle: "yoyoflowofficial" }] },
      { ko: "Terry & Cecile", en: "Terry & Cecile", instagram: [{ label: "Terry", handle: "terry_alianza_prod" }, { label: "Cecile", handle: "cecile_ovide" }] },
    ],
    lineupUrl: "https://istanbulworlddancecongress.com/tickets/",
    checkedAt: "2026-12-30",
  }],
  ["l-a-bachazouk-festival", {
    intro: { ko: "로스앤젤레스에서 바차주크에 집중하는 주말. 18세 이상.", en: "A weekend devoted to bachazouk in Los Angeles. 18+ only." },
    program: [
      {
        period: { ko: "18일 (목)", en: "Thu 18" },
        description: { ko: "전야 워크숍과 소셜 새벽 1:30까지 ($15 별도)", en: "Pre-party workshops and social until 1:30 a.m. ($15 extra)" },
      },
      {
        period: { ko: "19일 (금)", en: "Fri 19" },
        description: { ko: "워크숍과 소셜 새벽 4시까지", en: "Workshops and social until 4 a.m." },
      },
      {
        period: { ko: "20일 (토)", en: "Sat 20" },
        description: { ko: "집중 워크숍, 잭앤질, 소셜 새벽 4시까지", en: "Intensive workshops, Jack & Jill, social until 4 a.m." },
      },
      {
        period: { ko: "21일 (일)", en: "Sun 21" },
        description: { ko: "워크숍", en: "Workshops" },
      },
    ],
    artists: [
      { ko: "Miguel & Sunsire", en: "Miguel & Sunsire", instagram: [{ handle: "miguelysunsire" }] },
      { ko: "Melonito & Ana", en: "Melonito & Ana", instagram: [{ label: "Melonito", handle: "melonito7" }, { label: "Ana", handle: "anagomesdance" }] },
      { ko: "Nacho & Silvia", en: "Nacho & Silvia", instagram: [{ handle: "nachoysilviaoficial" }] },
      { ko: "Chloe & Florence", en: "Chloe & Florence", instagram: [{ label: "Chloe", handle: "chloeloh_paradizo" }, { label: "Florence", handle: "florence.bachatazouk" }] },
      { ko: "Mario & Lidia", en: "Mario & Lidia", instagram: [{ handle: "marioylidiaoficial" }] },
      { ko: "Iman & Nadina", en: "Iman & Nadina", instagram: [{ label: "Iman", handle: "imxnanwxr" }, { label: "Nadina", handle: "nadina.toso" }] },
      { ko: "Juanma & Tania", en: "Juanma & Tania", instagram: [{ handle: "juanmaytania_official" }] },
      { ko: "Robinson & Larissa", en: "Robinson & Larissa", instagram: [{ handle: "robinsonandlarissa" }] },
    ],
    lineupUrl: "https://www.tickettailor.com/events/labachazoukweekender/2113757",
    refund: { ko: "환불되지 않아요.", en: "No refunds." },
    refundUrl: "https://www.tickettailor.com/events/labachazoukweekender/2113757",
    checkedAt: "2026-12-30",
  }],
  ["auckland-salsa-bachata-series-2027", {
    intro: { ko: "살사와 바차타 워크숍 14개, 사흘 밤 파티.", en: "Fourteen salsa and bachata workshops and three party nights." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "NZ$230", en: "NZ$230" },
        includes: { ko: "워크숍 14개와 파티 3번", en: "14 workshops and three parties" },
      },
      {
        name: { ko: "토요일 패스", en: "Saturday pass" },
        price: { ko: "NZ$120", en: "NZ$120" },
        includes: { ko: "워크숍 7개와 토요일 파티", en: "7 workshops and the Saturday party" },
      },
      {
        name: { ko: "일요일 패스", en: "Sunday pass" },
        price: { ko: "NZ$120", en: "NZ$120" },
        includes: { ko: "워크숍 7개와 일요일 파티", en: "7 workshops and the Sunday party" },
      },
    ],
    program: [
      {
        period: { ko: "19일 (금)", en: "Fri 19" },
        description: { ko: "파티", en: "Party" },
      },
      {
        period: { ko: "20일 (토)", en: "Sat 20" },
        description: { ko: "워크숍, 쇼케이스, 파티", en: "Workshops, showcase and party" },
      },
      {
        period: { ko: "21일 (일)", en: "Sun 21" },
        description: { ko: "워크숍, 잭앤질, 파티", en: "Workshops, Jack & Jill and party" },
      },
    ],
    artists: [
      { ko: "Ieva & Alonso", en: "Ieva & Alonso" },
      { ko: "Liz & Ryan", en: "Liz & Ryan" },
    ],
    lineupUrl: "https://www.kddance.co.nz/auckland-salsa-bachata-series/tickets",
    checkedAt: "2026-12-30",
  }],
  ["canadasbk-festival-2027", {
    intro: { ko: "토론토 도심 호텔에서 살사, 바차타, 키좀바를.", en: "Salsa, bachata and kizomba in a downtown Toronto hotel." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "$412.26", en: "$412.26" },
        includes: { ko: "워크숍, 파티, 대회 관람", en: "Workshops, parties and competitions as a spectator" },
      },
    ],
    priceNote: { ko: "수수료 포함.", en: "Fees included." },
    program: [
      {
        period: { ko: "25일 (목)", en: "Thu 25" },
        description: { ko: "전야 파티", en: "Pre-party" },
      },
      {
        period: { ko: "26일 (금)", en: "Fri 26" },
        description: { ko: "워크숍, 대회, 콘서트, 소셜 새벽 6시까지", en: "Workshops, competitions, concert, social until 6 a.m." },
      },
      {
        period: { ko: "27일 (토)", en: "Sat 27" },
        description: { ko: "워크숍, 공연, 콘서트, 소셜 새벽 6시까지", en: "Workshops, showcase, concert, social until 6 a.m." },
      },
      {
        period: { ko: "28일 (일)", en: "Sun 28" },
        description: { ko: "워크숍, 잭앤질 결승, 소셜 새벽 5시까지", en: "Workshops, Jack & Jill finals, social until 5 a.m." },
      },
    ],
    scheduleUrl: "https://canadasbkfestival.com/",
    checkedAt: "2026-12-30",
  }],
  ["vietnam-international-latin-festival-2027", {
    intro: { ko: "살사, 바차타, 키좀바 홀에서 새벽 6시까지. 풀 파티도 열려요.", en: "Salsa, bachata and kizomba rooms until 6 a.m., plus a pool party." },
    artists: [
      { ko: "Terry & Cecile", en: "Terry & Cecile", instagram: [{ label: "Terry", handle: "terry_alianza_prod" }, { label: "Cecile", handle: "cecile_ovide" }] },
      { ko: "Bersy Cortez", en: "Bersy Cortez", instagram: [{ handle: "bersycortez" }] },
      { ko: "Pipe & Kathe", en: "Pipe & Kathe" },
      { ko: "Brandon & Michelle", en: "Brandon & Michelle" },
      { ko: "Samuel Funflow", en: "Samuel Funflow" },
      { ko: "Jacopo & Linda", en: "Jacopo & Linda" },
      { ko: "Angelo & Romina", en: "Angelo & Romina" },
      { ko: "Adrian & Leo", en: "Adrian & Leo" },
    ],
    lineupUrl: "https://vietnamlatinfestival.com/",
    refund: { ko: "환불되지 않아요. 양도 수수료 $10.", en: "No refunds. Transfer fee $10." },
    refundUrl: "https://vietnamlatinfestival.com/passes/",
    checkedAt: "2026-12-30",
  }],
  ["guangzhou-dance-congress-2027", {
    intro: { ko: "광저우 호텔에서 열리는 살사와 바차타 축제.", en: "A salsa and bachata congress in a Guangzhou hotel." },
    artists: [
      { ko: "Tropical Gem", en: "Tropical Gem" },
      { ko: "Jacopo & Linda", en: "Jacopo & Linda" },
      { ko: "Bersy Cortez", en: "Bersy Cortez", instagram: [{ handle: "bersycortez" }] },
      { ko: "Alien", en: "Alien" },
      { ko: "Esteban", en: "Esteban" },
      { ko: "Michael", en: "Michael" },
      { ko: "Suraj", en: "Suraj" },
      { ko: "Pablo & Raquel", en: "Pablo & Raquel", instagram: [{ handle: "pabloyraquelbachata" }] },
    ],
    lineupUrl: "https://yoopay.cn/event/GDC202603",
    checkedAt: "2026-12-30",
  }],
  ["bachata-day-2027", {
    intro: { ko: "네 개의 홀에서 40시간이 넘는 워크숍과 사흘 밤 파티.", en: "More than 40 hours of workshops and three party nights in four rooms." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€130", en: "€130" },
        includes: { ko: "워크숍, 공연, 파티 전체", en: "All workshops, shows and party nights" },
      },
      {
        name: { ko: "VIP 풀 패스", en: "VIP full pass" },
        price: { ko: "€160", en: "€160" },
        includes: { ko: "풀 패스에 무대 앞 전용 구역과 지정석", en: "Full pass plus reserved front area and show seats" },
      },
    ],
    priceNote: { ko: "다음 판매 차수부터 올라요.", en: "Prices go up with the next release." },
    artists: [
      { ko: "Ataca & La Alemana", en: "Ataca & La Alemana" },
      { ko: "Marco & Sara", en: "Marco & Sara" },
      { ko: "Luis & Andrea", en: "Luis & Andrea" },
      { ko: "Ronald & Alba", en: "Ronald & Alba" },
      { ko: "Alonso & Noelia", en: "Alonso & Noelia" },
      { ko: "Agustin & Alba", en: "Agustin & Alba" },
      { ko: "Ramon & Andrea", en: "Ramon & Andrea" },
      { ko: "Lisa & York", en: "Lisa & York", instagram: [{ handle: "lisayyorkbachata" }] },
    ],
    lineupUrl: "https://www.bachataday.eu/en/artists",
    refund: { ko: "1월 31일까지 전액, 2월 1~15일 50% 환불. 이후 환불 불가.", en: "Full refund until 31 January, 50% from 1 to 15 February, none after that." },
    refundUrl: "https://www.bachataday.eu/en/tickets",
    checkedAt: "2026-12-30",
  }],
  ["latin-vibes-festival", {
    intro: { ko: "바차타와 힙합, 아프로, 레게톤까지. 30시간이 넘는 워크숍.", en: "Bachata plus hip hop, afro and reggaeton, with 30+ hours of workshops." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€170", en: "€170" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
    ],
    artists: [
      { ko: "Giovana & Rafael", en: "Giovana & Rafael" },
      { ko: "Carolina Rosa", en: "Carolina Rosa" },
      { ko: "Daniel & Chloe", en: "Daniel & Chloe" },
      { ko: "Jeremy", en: "Jeremy" },
      { ko: "Claudio", en: "Claudio" },
      { ko: "Chicho & Liza", en: "Chicho & Liza" },
      { ko: "John & Emma", en: "John & Emma" },
      { ko: "Maykel & Zaka", en: "Maykel & Zaka" },
    ],
    lineupUrl: "https://www.goandance.com/en/event/9402/latin-vibes-festival-2027",
    checkedAt: "2026-12-30",
  }],
  ["bachata-on-fire-festival-am-bodensee", {
    intro: { ko: "콘스탄츠에서 3일간 워크숍, 소셜, 파티, 공연.", en: "Three days of workshops, socials, parties and shows in Konstanz." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€119.99", en: "€119.99" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
      {
        name: { ko: "커플 패스", en: "Couple pass" },
        price: { ko: "€169.99", en: "€169.99" },
        includes: { ko: "두 사람", en: "Two people" },
      },
    ],
    artists: [
      { ko: "Sindi & Denis", en: "Sindi & Denis" },
      { ko: "Ramona & Ruben", en: "Ramona & Ruben" },
      { ko: "Fenix & Joe", en: "Fenix & Joe" },
    ],
    checkedAt: "2026-12-30",
  }],
  ["big-international-milan-2027", {
    intro: { ko: "부활절 주말, 밀라노 호텔에서 즐기는 라틴 댄스 축제.", en: "A Latin dance festival in a Milan hotel over Easter weekend." },
    passes: [
      {
        name: { ko: "2박 패키지 (2인)", en: "2-night package for two" },
        price: { ko: "€650", en: "€650" },
        includes: { ko: "토·일 숙박, 풀 패스 2장, 조식과 석식", en: "Saturday and Sunday stay, two full passes, breakfast and dinner" },
      },
    ],
    priceNote: { ko: "패키지는 1월 15일까지", en: "Package available until 15 January." },
    program: [
      {
        period: { ko: "26일 (금)", en: "Fri 26" },
        description: { ko: "밤 10시 워크숍, 11시 환영 파티", en: "Workshops at 10 p.m., welcome party at 11 p.m." },
      },
      {
        period: { ko: "27~28일 (토~일)", en: "Sat–Sun 27–28" },
        description: { ko: "낮 12시부터 워크숍, 밤 9:30 공연, 11시 소셜", en: "Workshops from noon, shows at 9:30 p.m., social at 11 p.m." },
      },
      {
        period: { ko: "29일 (월)", en: "Mon 29" },
        description: { ko: "워크숍, 오후 소셜 (풀 패스 별도)", en: "Workshops, afternoon social (not in the full pass)" },
      },
    ],
    scheduleUrl: "https://www.bigsalsafestival.com/international",
    refund: { ko: "환불되지 않아요.", en: "No refunds." },
    refundUrl: "https://www.bigsalsafestival.com/international",
    checkedAt: "2026-12-30",
  }],
  ["aphrodite-bachata-experience-2027", {
    intro: { ko: "지중해 휴양지 키프로스에서 숙소, 워크숍, 파티를 한 리조트에서.", en: "Stay, workshops and parties in one resort on the Mediterranean island of Cyprus." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€150", en: "€150" },
        includes: { ko: "포함 내용은 구매 페이지에서 확인", en: "See the ticket page for what is included" },
      },
    ],
    priceNote: { ko: "12월 말 가격. 이후 오를 수 있어요.", en: "Price in late December; it may go up." },
    artists: [
      { ko: "Gero & Migle", en: "Gero & Migle" },
      { ko: "Masa & Polina", en: "Masa & Polina" },
      { ko: "Klau & Ros", en: "Klau & Ros" },
      {
        ko: "Alonso & Noelia",
        en: "Alonso & Noelia",
        instagram: [
          {
            handle: "alonsoynoelia",
          },
        ],
      },
      { ko: "Xi & Alina", en: "Xi & Alina" },
      { ko: "Chico & Lisa", en: "Chico & Lisa" },
      { ko: "Giovana & Rafael", en: "Giovana & Rafael" },
      { ko: "Klaudia Kundera", en: "Klaudia Kundera" },
      { ko: "Manue Elarios", en: "Manue Elarios" },
      { ko: "Amanda & Rishabh", en: "Amanda & Rishabh" },
    ],
    lineupUrl: "https://www.goandance.com/en/event/9642/aphrodite-bachata-experience-2027",
    refund: { ko: "환불되지 않아요. 4월 1일까지 go&dance에서 재판매할 수 있어요 (수수료 €5).", en: "No refunds. You can resell your pass on go&dance until 1 April (€5 fee)." },
    refundUrl: "https://www.goandance.com/en/event/9642/aphrodite-bachata-experience-2027",
    checkedAt: "2026-12-30",
  }],
  ["china-bachata-experience-2027", {
    intro: { ko: "선전에서 나흘 밤 파티와 Cornel & Rithika의 워크숍을.", en: "Four party nights in Shenzhen and workshops with Cornel & Rithika." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "€190", en: "€190" },
        includes: { ko: "워크숍 전체, 공연, 파티 4번", en: "All workshops, shows and four night parties" },
      },
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "€125", en: "€125" },
        includes: { ko: "파티 4번, 워크숍 없음", en: "Four night parties, no workshops" },
      },
      {
        name: { ko: "VIP 패스", en: "VIP pass" },
        price: { ko: "€230", en: "€230" },
        includes: { ko: "풀 패스에 금요일 오후 보트 파티", en: "Full pass plus the Friday afternoon boat party" },
      },
    ],
    priceNote: { ko: "1월 31일까지 가격. 2인 할인 패스는 1월 5일까지예요.", en: "Prices until 31 January. Discounted passes for two end on 5 January." },
    artists: [
      {
        ko: "Cornel & Rithika",
        en: "Cornel & Rithika",
        instagram: [
          {
            handle: "cornelrithika_official",
          },
        ],
      },
    ],
    lineupUrl: "https://chinabachataexperience.com/",
    checkedAt: "2026-12-30",
  }],
  ["linking-japan-bachata-festival-2027", {
    intro: { ko: "도쿄에서 사흘 밤 파티와 국내외 아티스트 워크숍을.", en: "Three party nights in Tokyo with Japanese and international artists." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "¥18,000부터", en: "From ¥18,000" },
        includes: { ko: "워크숍과 파티 3번", en: "Workshops and three party nights" },
      },
    ],
    artists: [
      { ko: "Mariangeles & Rafa", en: "Mariangeles & Rafa" },
      {
        ko: "Carlos Segura & Paz",
        en: "Carlos Segura & Paz",
        instagram: [
          {
            handle: "carlosypaz",
          },
        ],
      },
      {
        ko: "Fran & Lacey",
        en: "Fran & Lacey",
        instagram: [
          {
            handle: "franylacey",
          },
        ],
      },
      { ko: "Oscar & Anna", en: "Oscar & Anna" },
      { ko: "Yoni & Juan", en: "Yoni & Juan" },
      { ko: "Son & Umi", en: "Son & Umi" },
      { ko: "Kanae", en: "Kanae" },
      { ko: "Cam", en: "Cam" },
      { ko: "Shinichi & Mai", en: "Shinichi & Mai" },
    ],
    lineupUrl: "https://suru.dance/events/linking-japan-bachata-festival-2027-04-02",
    checkedAt: "2026-12-30",
  }],
  ["cebu-sbkz-international-festival-2027", {
    intro: { ko: "살사·바차타, 키좀바·주크 두 파티 룸과 세부 해변 파티.", en: "A salsa and bachata room, a kizomba and zouk room, and a beach party in Cebu." },
    checkedAt: "2026-12-30",
  }],
  ["sydney-international-bachata-festival-2027", {
    intro: { ko: "2008년에 시작한 바차타 축제의 20주년. 세 개의 파티 룸과 라이브 콘서트.", en: "The 20th anniversary of a festival running since 2008, with three party rooms and a live concert." },
    checkedAt: "2026-12-30",
  }],
  ["boracay-sbkz-world-fiesta-2027", {
    intro: { ko: "보라카이 해변 리조트에서 살사, 바차타, 키좀바, 주크를.", en: "Salsa, bachata, kizomba and zouk at a beach resort in Boracay." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "$190", en: "$190" },
        includes: { ko: "5월 7~9일 워크숍 전체, 공연, 파티", en: "All workshops, shows and parties, 7–9 May" },
      },
      {
        name: { ko: "파티 패스", en: "Party pass" },
        price: { ko: "$160", en: "$160" },
        includes: { ko: "5월 7~9일 공연과 파티, 워크숍 없음", en: "Shows and parties, 7–9 May, no workshops" },
      },
    ],
    priceNote: { ko: "1월 31일까지 가격. 2월부터 $210 / $180이에요.", en: "Prices until 31 January; $210 / $180 from February." },
    program: [
      {
        period: { ko: "5일 (수)", en: "Wed 5" },
        description: { ko: "환영 행사와 싱코 데 마요 파티", en: "Welcome and Cinco de Mayo party" },
      },
      {
        period: { ko: "6일 (목)", en: "Thu 6" },
        description: { ko: "아티스트·DJ 나이트", en: "Artists and DJs night" },
      },
      {
        period: { ko: "7~8일 (금~토)", en: "Fri 7–Sat 8" },
        description: { ko: "워크숍, 풀 파티, 공연, 소셜", en: "Workshops, pool party, shows and social dancing" },
      },
      {
        period: { ko: "9일 (일)", en: "Sun 9" },
        description: { ko: "워크숍, 보트 파티, 잭앤질, 공연", en: "Workshops, boat party, Jack & Jill and shows" },
      },
      {
        period: { ko: "10일 (월)", en: "Mon 10" },
        description: { ko: "작별 파티와 시상식", en: "Farewell party and awards" },
      },
    ],
    artists: [
      { ko: "Albir & Natalia", en: "Albir & Natalia" },
      { ko: "Lawrence & Jewels", en: "Lawrence & Jewels" },
      { ko: "Lera", en: "Lera" },
      { ko: "Taras", en: "Taras" },
      { ko: "Misaki", en: "Misaki" },
      { ko: "Nelson", en: "Nelson" },
    ],
    lineupUrl: "https://boracaysbkzworldfiesta.com/fiesta.html",
    checkedAt: "2026-12-30",
  }],
  ["paradise-saigon-latin-festival-2027", {
    intro: { ko: "호치민 1군에서 살사와 바차타를. 잭앤질과 솔로 배틀도 열려요.", en: "Salsa and bachata in District 1, Ho Chi Minh City, with Jack & Jill and solo battles." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "$220", en: "$220" },
        includes: { ko: "워크숍 전체와 메인 파티 3번", en: "All workshops and three main nights" },
      },
      {
        name: { ko: "풀 파티 패스 A", en: "Full party pass A" },
        price: { ko: "$175", en: "$175" },
        includes: { ko: "메인 파티 3번", en: "Three main nights" },
      },
      {
        name: { ko: "풀 파티 패스 B", en: "Full party pass B" },
        price: { ko: "$185", en: "$185" },
        includes: { ko: "메인 파티 3번과 목요일 프리파티", en: "Three main nights and the Thursday pre-party" },
      },
      {
        name: { ko: "슈퍼 패스", en: "Super pass" },
        price: { ko: "$245", en: "$245" },
        includes: { ko: "풀 패스에 프리파티와 애프터파티", en: "Full pass plus pre-party and after-party" },
      },
      {
        name: { ko: "VIP 패스", en: "VIP pass" },
        price: { ko: "$340", en: "$340" },
        includes: { ko: "슈퍼 패스에 마스터 클래스와 기념품", en: "Super pass plus master classes and gifts" },
      },
    ],
    priceNote: { ko: "1월 가격. 매달 1일에 올라요.", en: "January prices. They rise on the 1st of the month." },
    artists: [
      {
        ko: "Jacopo & Linda",
        en: "Jacopo & Linda",
        instagram: [
          {
            handle: "jacopoylinda",
          },
        ],
      },
      { ko: "Luismi & Mariangela", en: "Luismi & Mariangela" },
      { ko: "Eloy J Rojas", en: "Eloy J Rojas" },
      { ko: "Chicky Cuba", en: "Chicky Cuba" },
      { ko: "Misaki", en: "Misaki" },
      { ko: "Suim", en: "Suim" },
      { ko: "Jaelin", en: "Jaelin" },
    ],
    lineupUrl: "https://pslfvietnam.com/",
    checkedAt: "2026-12-30",
  }],
  ["manila-sbkz-overdose-festival-2027", {
    intro: { ko: "낮에는 워크숍, 저녁에는 공연, 밤에는 네 장르 소셜.", en: "Workshops by day, shows in the evening and socials in four styles at night." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "$200", en: "$200" },
        includes: { ko: "워크숍, 소셜, 파티, 공연 전체", en: "All workshops, socials, parties and shows" },
      },
    ],
    priceNote: { ko: "얼리버드 가격, 수량 한정.", en: "Limited early bird price." },
    refund: { ko: "환불되지 않아요. 다른 사람에게 양도할 수 있어요.", en: "No refunds. You can transfer your pass to someone else." },
    refundUrl: "https://manila.sbkzoverdose.com/tickets",
    checkedAt: "2026-12-30",
  }],
  ["salsaotearoa-festival-2027", {
    intro: { ko: "뉴질랜드의 살사 축제. 1950년대 타운홀에서 사흘 밤 파티.", en: "New Zealand’s salsa festival, with three party nights in a 1950s town hall." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "NZ$299부터", en: "From NZ$299" },
        includes: { ko: "워크숍 8시간, 소셜과 파티 전체. 중급 이상", en: "8 hours of workshops, all socials and parties. Intermediate and up" },
      },
      {
        name: { ko: "파운데이션 패스", en: "Foundations pass" },
        price: { ko: "NZ$219부터", en: "From NZ$219" },
        includes: { ko: "입문 워크숍 6시간, 연습 2시간, 파티 전체", en: "6 hours of beginner workshops, 2 hours of practice, all parties" },
      },
      {
        name: { ko: "쇼케이스·파티 패스", en: "Showcase and party pass" },
        price: { ko: "NZ$69", en: "NZ$69" },
        includes: { ko: "하루 저녁 공연과 파티", en: "Shows and party for one night" },
      },
    ],
    priceNote: { ko: "먼저 살수록 저렴해요.", en: "The earlier you buy, the lower the price." },
    program: [
      {
        period: { ko: "4일 (금)", en: "Fri 4" },
        description: { ko: "뉴질랜드 라틴 쇼케이스 저녁 8시, 파티 새벽 1시까지", en: "NZ Latin Showcase at 8 p.m., party until 1 a.m." },
      },
    ],
    programNote: { ko: "5~6일 상세 시간표는 행사 가까이에 나와요.", en: "The full timetable will follow closer to the festival." },
    scheduleUrl: "https://salsaotearoa.nz/schedule",
    artists: [
      {
        ko: "Mateo & Paula",
        en: "Mateo & Paula",
        instagram: [
          {
            label: "Mateo",
            handle: "mateopopayancortes",
          },
          {
            label: "Paula",
            handle: "paulapopayancortes",
          },
        ],
      },
      {
        ko: "Jacopo & Linda",
        en: "Jacopo & Linda",
        instagram: [
          {
            handle: "jacopoylinda",
          },
        ],
      },
      {
        ko: "Yasim",
        en: "Yasim",
        instagram: [
          {
            handle: "yasim_ycv",
          },
        ],
      },
      {
        ko: "Natasha",
        en: "Natasha",
        instagram: [
          {
            handle: "natashafrostt",
          },
        ],
      },
      {
        ko: "Artia",
        en: "Artia",
        instagram: [
          {
            handle: "artiazandian",
          },
        ],
      },
      {
        ko: "Georgi",
        en: "Georgi",
        instagram: [
          {
            handle: "georgi.woods",
          },
        ],
      },
      {
        ko: "Ben Hammond",
        en: "Ben Hammond",
        instagram: [
          {
            handle: "benhdotcom",
          },
        ],
      },
    ],
    lineupUrl: "https://salsaotearoa.nz/",
    refund: { ko: "환불되지 않아요. NZ$25를 내면 6월 1일까지 양도할 수 있어요.", en: "No refunds. You can transfer your pass until 1 June for NZ$25." },
    refundUrl: "https://salsaotearoa.nz/",
    checkedAt: "2026-12-30",
  }],
  ["summer-bachata-festival-2027", {
    intro: { ko: "아드리아해 도시 로빈에서 해변 파티와 워크숍을 즐기는 나흘.", en: "Four days of beach parties and workshops in Rovinj on the Adriatic coast." },
    program: [
      {
        period: { ko: "4일 (금)", en: "Fri 4" },
        description: { ko: "워크숍 13:00~17:30, 해변 파티 15:00~19:00, 파티 새벽 5:30까지", en: "Workshops 13:00–17:30, beach party 15:00–19:00, party until 5:30 a.m." },
      },
      {
        period: { ko: "5일 (토)", en: "Sat 5" },
        description: { ko: "워크숍 10:00~18:00, 해변 파티, 공연 23:00, 갈라 파티 새벽 6시까지", en: "Workshops 10:00–18:00, beach party, shows at 23:00, gala party until 6 a.m." },
      },
      {
        period: { ko: "6일 (일)", en: "Sun 6" },
        description: { ko: "워크숍 12:00~15:30, 풀 파티 14:00~20:00, 파티 새벽 5:30까지", en: "Workshops 12:00–15:30, pool party 14:00–20:00, party until 5:30 a.m." },
      },
      {
        period: { ko: "7일 (월)", en: "Mon 7" },
        description: { ko: "워크숍 12:00~16:30, 해변 파티, 파티 새벽 5시까지", en: "Workshops 12:00–16:30, beach party, party until 5 a.m." },
      },
    ],
    programNote: { ko: "보트 파티와 섬 파티는 별도 티켓이에요. 패스 가격은 매달 1일에 올라요.", en: "Boat and island parties need an extra ticket. Pass prices rise on the 1st of each month." },
    scheduleUrl: "https://www.summerbachatafestival.com/program",
    checkedAt: "2026-12-30",
  }],
  ["miami-bachata-paradise-2027", {
    intro: { ko: "마이애미 도심 호텔에서 즐기는 센슈얼 바차타 축제.", en: "A sensual bachata festival in a downtown Miami hotel." },
    artists: [
      {
        ko: "Melvin & Gatica",
        en: "Melvin & Gatica",
        instagram: [
          {
            handle: "melvin_gatica_bachata",
          },
        ],
      },
      { ko: "Marco & Sara", en: "Marco & Sara" },
      { ko: "Gero & Migle", en: "Gero & Migle" },
      {
        ko: "Miguel & Sunsire",
        en: "Miguel & Sunsire",
        instagram: [
          {
            handle: "miguelysunsire",
          },
        ],
      },
      { ko: "Cristian & Gabriela", en: "Cristian & Gabriela" },
      { ko: "Maurizio & Serena", en: "Maurizio & Serena" },
    ],
    lineupUrl: "https://www.tickettailor.com/events/smdancesyndicateinc/2242926",
    refund: { ko: "환불되지 않아요.", en: "No refunds." },
    refundUrl: "https://www.tickettailor.com/events/smdancesyndicateinc/2242926",
    checkedAt: "2026-12-30",
  }],
  ["rumbia-festival-of-latin-dance-2027", {
    intro: { ko: "멜버른 국립 서커스 학교에서 배우고 추는 사흘. 수준별 7개 과정.", en: "Three days at Melbourne’s national circus school, with seven streams for every level." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "A$390", en: "A$390" },
        includes: { ko: "워크숍, 소셜, 공연 전체. 오픈·고급, 기초 다지기, 쿠반 과정", en: "Workshops, socials and shows. Open/Advanced, Fundamentals or Cuban stream" },
      },
      {
        name: { ko: "샤인 과정", en: "Shines stream" },
        price: { ko: "A$260", en: "A$260" },
        includes: { ko: "솔로 동작 워크숍 중심", en: "Focused on solo movement" },
      },
      {
        name: { ko: "첫 페스티벌", en: "My First Festival" },
        price: { ko: "A$260", en: "A$260" },
        includes: { ko: "저녁 입문 수업과 소셜", en: "Evening beginner classes and socials" },
      },
    ],
    priceNote: { ko: "나눠 내는 총액이에요. 오늘 A$30 또는 A$20를 내고 매달 6번 나눠 내요.", en: "Totals on the payment plan: A$30 or A$20 today, then six monthly payments." },
    program: [
      {
        period: { ko: "25~26일 (금~토)", en: "Fri 25–Sat 26" },
        description: { ko: "오전 10시부터 워크숍, 저녁 8:15 공연, 소셜 새벽 1시까지", en: "Workshops from 10 a.m., shows at 8:15 p.m., social until 1 a.m." },
      },
    ],
    scheduleUrl: "https://rumbia.com.au/event-schedule",
    artists: [
      { ko: "Ariamna Aguilera & Cristian Sanchez", en: "Ariamna Aguilera & Cristian Sanchez" },
      { ko: "Guggie & Ana", en: "Guggie & Ana" },
      { ko: "Dimitris & Yolena", en: "Dimitris & Yolena" },
      {
        ko: "Mateo & Paula",
        en: "Mateo & Paula",
        instagram: [
          {
            label: "Mateo",
            handle: "mateopopayancortes",
          },
          {
            label: "Paula",
            handle: "paulapopayancortes",
          },
        ],
      },
    ],
    lineupUrl: "https://rumbia.com.au/artists",
    refund: { ko: "환불되지 않아요. 양도는 가능해요.", en: "No refunds. Transfers are allowed." },
    refundUrl: "https://rumbia.com.au/tickets",
    checkedAt: "2026-12-30",
  }],
  ["bmj-sensual-festival-2027-tokyo", {
    intro: { ko: "도쿄 다케시바에서 Gero & Migle와 함께하는 사흘.", en: "Three days with Gero & Migle in Takeshiba, Tokyo." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "¥34,000", en: "¥34,000" },
        includes: { ko: "워크숍 전체와 금·토·일 파티. 마스터클래스 제외", en: "All workshops and the Friday to Sunday parties. Masterclass not included" },
      },
      {
        name: { ko: "막차 전 풀 패스", en: "Before-last-train full pass" },
        price: { ko: "¥30,000", en: "¥30,000" },
        includes: { ko: "일본 거주자만, 자정까지", en: "Residents of Japan only, until midnight" },
      },
      {
        name: { ko: "Gero & Migle 부트캠프", en: "Gero & Migle bootcamp" },
        price: { ko: "¥22,000", en: "¥22,000" },
        includes: { ko: "1인 가격, 커플만 참가. 연습 3시간과 토요일 공연", en: "Per person, couples only. 3 hours of practice and a Saturday performance" },
      },
    ],
    priceNote: { ko: "풀 패스는 2월 1일부터 ¥36,000. 수수료 별도.", en: "The full pass is ¥36,000 from 1 February. Fees are extra." },
    artists: [
      { ko: "Gero & Migle", en: "Gero & Migle" },
    ],
    checkedAt: "2026-12-30",
  }],
  ["the-denver-bachata-festival-2027", {
    intro: { ko: "덴버에서 워크숍, 풀 파티, 밤 파티를.", en: "Workshops, pool parties and night parties in Denver." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "$169", en: "$169" },
        includes: { ko: "워크숍, 풀 파티, 밤 파티 전체", en: "All workshops, pool parties and night parties" },
      },
    ],
    priceNote: { ko: "수수료 별도. 전야 파티와 마스터클래스는 추가 요금이에요.", en: "Fees are extra. The pre-party and master classes cost more." },
    checkedAt: "2026-12-30",
  }],
  ["los-angeles-bachata-and-salsa-festival-summer-edition-2027", {
    intro: { ko: "할리우드 호텔에서 주말 내내 바차타와 살사를.", en: "A full weekend of bachata and salsa in a Hollywood hotel." },
    passes: [
      {
        name: { ko: "풀 패스", en: "Full pass" },
        price: { ko: "$240", en: "$240" },
        includes: { ko: "워크숍, 공연, 소셜, 풀 파티, 잭앤질", en: "Workshops, shows, socials, pool party and Jack & Jill" },
      },
    ],
    priceNote: { ko: "수수료 포함. 매달 20일에 오르고 현장은 $350이에요.", en: "Fees included. It rises on the 20th of each month; $350 at the door." },
    checkedAt: "2026-12-30",
  }],
  ["cancun-salsa-bachata-fest-2027", {
    intro: { ko: "카리브해 올인클루시브 호텔에서 묵으며 즐기는 축제. 호텔 패키지로만 참가할 수 있어요.", en: "A festival in an all-inclusive Caribbean hotel, open only to guests on the festival package." },
    program: [
      {
        period: { ko: "3~4일 (금~토)", en: "Fri 3–Sat 4" },
        description: { ko: "입문부터 중고급까지 살사·바차타 워크숍", en: "Salsa and bachata workshops, beginner to upper intermediate" },
      },
      {
        period: { ko: "5일 (일)", en: "Sun 5" },
        description: { ko: "해변에서 Jimmy Rodríguez 폐막 콘서트", en: "Closing beach concert by Jimmy Rodríguez" },
      },
    ],
    programNote: { ko: "전체 시간표는 아직 나오지 않았어요.", en: "The full timetable is still to come." },
    artists: [
      { ko: "Jimmy Rodríguez", en: "Jimmy Rodríguez" },
      { ko: "Anita Santos Rubín", en: "Anita Santos Rubín" },
      { ko: "Adolfo Prado", en: "Adolfo Prado" },
      { ko: "Joseph Vázquez", en: "Joseph Vázquez" },
      { ko: "Francisco Vázquez", en: "Francisco Vázquez" },
      { ko: "Rogelio Moreno", en: "Rogelio Moreno" },
    ],
    lineupUrl: "https://cancunsalsabachatafest.com/artistas.html",
    checkedAt: "2026-12-30",
  }],
  ["vietnam-latin-xperience-2027", {
    intro: { ko: "다낭 해변에서 살사, 바차타, 키좀바를. 공식 파티 6번과 해변 애프터파티 3번.", en: "Salsa, bachata and kizomba by the beach in Da Nang, with six official parties and three beach after-parties." },
    checkedAt: "2026-12-30",
  }],
  ["canada-salsa-and-bachata-congress-2027", {
    intro: { ko: "토론토의 살사·바차타 축제 23회. 매일 밤 파티와 캐나다 챔피언십.", en: "Toronto’s 23rd salsa and bachata congress, with nightly parties and the Canadian championships." },
    refund: { ko: "환불되지 않아요.", en: "No refunds." },
    refundUrl: "https://www.canadasalsacongress.com/tickets",
    checkedAt: "2026-12-30",
  }],
]);

export const eventGuides = new Map<string, EventGuide>();
for (const [slug, guide] of allEventGuides) {
  if (!hasPublishedFacts(slug)) continue;
  if (hasConsent(slug)) {
    eventGuides.set(slug, guide);
    continue;
  }
  const { passes, priceNote, artists } = guide;
  if (passes?.length || artists?.length) {
    eventGuides.set(slug, {
      passes,
      priceNote: passes?.length ? priceNote : undefined,
      artists: artists?.map(({ ko, en, instagram }) => ({ ko, en, instagram })),
    });
  }
}
