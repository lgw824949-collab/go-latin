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
]);
