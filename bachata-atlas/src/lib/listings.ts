import type { PublicEvent } from "./events";

export type ListingLink = { path: string; en: string; ko: string };
export type Listing = ListingLink & { events: PublicEvent[] };

function citySlug(name: string) {
  return name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
}

// Input is already ordered by start_date and id in getEvents.
export function getListings(events: PublicEvent[], now = new Date()): Listing[] {
  const cities = new Map<string, Map<string, PublicEvent[]>>();
  const months = new Map<string, PublicEvent[]>();
  // Match the calendar used for status in events_public.
  const current = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit",
  }).format(now);
  for (const event of events) {
    const slug = citySlug(event.city_en ?? "");
    const code = event.country_code.trim().toLowerCase();
    if (slug && code) {
      const countries = cities.get(slug) ?? new Map<string, PublicEvent[]>();
      if (!countries.has(code)) countries.set(code, []);
      countries.get(code)!.push(event);
      cities.set(slug, countries);
    }
    const ym = event.start_date.slice(0, 7);
    if (event.status !== "ended" && ym >= current) {
      if (!months.has(ym)) months.set(ym, []);
      months.get(ym)!.push(event);
    }
  }

  const result: Listing[] = [];
  for (const [slug, countries] of cities) {
    for (const [code, rows] of countries) {
      if (rows.length < 3) continue;
      const first = rows[0];
      const shared = countries.size > 1;
      result.push({
        path: "/cities/" + encodeURIComponent(shared ? slug + "-" + code : slug),
        en: first.city_en + (shared ? ", " + (first.country_en || first.country) : ""),
        ko: first.city + (shared ? ", " + first.country : ""),
        events: rows,
      });
    }
  }
  result.sort((a, b) => a.path.localeCompare(b.path));
  for (const [ym, rows] of months) {
    if (rows.length < 3) continue;
    const date = new Date(ym + "-01T00:00:00Z");
    const label = (lang: string) => date.toLocaleDateString(lang, {
      year: "numeric", month: "long", timeZone: "UTC",
    });
    result.push({ path: "/months/" + ym, en: label("en-US"), ko: label("ko-KR"), events: rows });
  }
  return result;
}
