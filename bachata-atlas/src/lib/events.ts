import { isHidden } from "./hiddenEvents";
import { searchEvents } from "./eventUtils";
import { diagnostics as messages } from "./i18n";
import type { Database } from "../types/db";
import type { Continent } from "./continents";

type PublicRow = Database["public"]["Views"]["events_public"]["Row"];
type EventRow = Database["public"]["Tables"]["events"]["Row"];
export type PublicEvent = Pick<EventRow, keyof EventRow & keyof PublicRow> & {
  status: "live" | "upcoming" | "ended";
};

type Options = {
  lang?: "en" | "ko";
  includeEnded?: boolean;
  continent?: Continent;
  search?: string;
};

export async function getEvents(options: Options = {}): Promise<PublicEvent[]> {
  const diagnostics = messages[options.lang ?? "en"];
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!origin || !key) throw new Error(diagnostics.config);

  const url = new URL("/rest/v1/events_public", origin);
  url.searchParams.set("order", "start_date.asc,id.asc");
  if (!options.includeEnded) url.searchParams.set("status", "in.(live,upcoming)");
  if (options.continent) url.searchParams.set("continent", "eq." + options.continent);

  const headers = new Headers({ apikey: key, Prefer: "count=exact" });
  if (key.startsWith("eyJ")) headers.set("Authorization", "Bearer " + key);
  const events: PublicEvent[] = [];
  for (;;) {
    url.searchParams.set("offset", String(events.length));
    const response = await fetch(url, { headers, cache: "no-store" });
    if (!response.ok) throw new Error(diagnostics.http(response.status));
    const page: PublicEvent[] = await response.json();
    events.push(...page);
    const total = Number(response.headers.get("content-range")?.split("/")[1]);
    if (!Number.isInteger(total)) throw new Error(diagnostics.count);
    if (events.length >= total) break;
    if (!page.length) throw new Error(diagnostics.partial);
  }
  const visible = events.filter(event => !isHidden(event.slug));
  return options.search ? searchEvents(visible, options.search) : visible;
}

// 전체 등록 통계에는 getEvents({ includeEnded: true })의 결과를 사용합니다.
export function getEventStats(events: readonly PublicEvent[]) {
  return {
    events: events.length,
    countries: new Set(events.map(event => event.country_code)).size,
    continents: new Set(events.map(event => event.continent)).size,
    live: events.filter(event => event.status === "live").length,
  };
}
