export function isRepresentativeEvent(party) {
  return !/^(?:QA|TEST)(?:\b|[_-])/i.test(party.name?.trim() ?? "")
    && !/^(?:QA|TEST)(?:\b|[_-])/i.test(party.venueName?.trim() ?? "");
}
export function approvedPoster(party) {
  return party.coverUrl || "";
}
