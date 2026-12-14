export const contactCopy = {
  en: {
    organizer: "Organizer? Add or correct",
    add: "Add your festival",
    body: "Please share the correct event dates (including the year) and the official website or social links to add or update.",
  },
  ko: {
    organizer: "주최자이신가요? 수정·등록 요청",
    add: "행사 등록 문의",
    body: "등록하거나 정정할 행사 날짜(연도 포함)와 공식 사이트 또는 SNS 링크를 적어 주세요.",
  },
};

export function contactLink(email: string, event?: { name: string; id: string }, body?: string) {
  const subject = "[GO LATIN Festivals] " + (event ? event.name + " (" + event.id + ")" : "New festival");
  return "mailto:" + email + "?subject=" + encodeURIComponent(subject)
    + (body ? "&body=" + encodeURIComponent(body) : "");
}

export const mobileCopy = {
  en: { show: "Show map", hide: "Hide map", showing: "Showing", clear: "Clear continent" },
  ko: { show: "지도 보기", hide: "지도 닫기", showing: "선택", clear: "대륙 선택 해제" },
};
