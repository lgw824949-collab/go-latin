export function barAnchor(venueId) {
  if (typeof venueId !== "string") return "";
  const id = venueId.trim();
  if (id === "" || id.includes("#") || /\s/.test(id)) return "";
  return `bar-${id}`;
}

export function tonightBarPath(capitalId, venueId) {
  if (typeof capitalId !== "string" || capitalId.trim() === "") return "/";
  const city = `/c/${capitalId.trim()}`;
  const anchor = barAnchor(venueId);
  return anchor ? `${city}#${anchor}` : city;
}

export function barAnchorFromHash(hash) {
  if (typeof hash !== "string" || !hash.startsWith("#bar-")) return "";
  return barAnchor(hash.slice("#bar-".length));
}

export function matchingBarAnchor(hash, venueIds) {
  const anchor = barAnchorFromHash(hash);
  if (!anchor) return "";
  return (venueIds ?? []).some((id) => barAnchor(id) === anchor) ? anchor : "";
}
