export function isRepresentativeEvent(party) {
  return !/^(?:QA|TEST)(?:\b|[_-])/i.test(party.name?.trim() ?? "")
    && !/^(?:QA|TEST)(?:\b|[_-])/i.test(party.venueName?.trim() ?? "");
}
export function approvedPoster(party) {
  if (party.capitalId === "seoul" && /Gangnam Latin Festival/i.test(party.name)
    && /^https:\/\/(?:www\.)?g-l-f\.com\//.test(party.officialUrl)) return "/approved-agenda/seoul.jpg";
  if (party.capitalId === "hanoi" && /Wednesday Social Dance/i.test(party.name)
    && /^https:\/\/(?:www\.)?lahabanerahanoi\.com\//.test(party.officialUrl)) return "/approved-agenda/hanoi.jpg";
  return party.posterUrl || "";
}
