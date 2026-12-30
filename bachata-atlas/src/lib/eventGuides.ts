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

export const eventGuides = new Map<string, EventGuide>([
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
]);
