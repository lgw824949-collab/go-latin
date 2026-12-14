import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import type { Database } from "../src/types/db";

type EventInsert = Database["public"]["Tables"]["events"]["Insert"];
type SeedEvent = Omit<EventInsert, "slug" | "source"> & { id: string };
type Summary = Pick<EventInsert, "slug" | "country_code" | "continent" | "source">;

async function seed() {
  const env = parseEnv(readFileSync(new URL("../.env.local", import.meta.url), "utf8"));
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const origin = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  if (!key || origin.protocol !== "https:" || !origin.hostname.endsWith(".supabase.co")) {
    throw new Error("Check Supabase configuration");
  }
  const headers = new Headers({ apikey: key });
  if (!key.startsWith("sb_secret_")) headers.set("Authorization", "Bearer " + key);
  const endpoint = new URL("/rest/v1/events", origin);
  const input: { events: SeedEvent[] } = JSON.parse(
    readFileSync(new URL("../data/events.json", import.meta.url), "utf8")
  );
  const rows: EventInsert[] = input.events.map((record) => {
    const { id, city_en, country_en, social_url, source_checked_at, is_verified, ...event } = record;
    if (is_verified !== false) throw new Error("Expected unverified seed events");
    return {
      ...event,
      slug: id,
      source: "seed",
      city_en,
      country_en,
      social_url,
      source_checked_at,
    };
  });
  const slugs = new Set(rows.map(row => row.slug));
  if (!rows.length || slugs.size !== rows.length || rows.some(row => !row.slug?.trim())) {
    throw new Error("Missing or duplicate seed slug");
  }

  async function list(): Promise<Summary[]> {
    const url = new URL("/rest/v1/events", origin);
    url.searchParams.set("select", "slug,country_code,continent,source");
    const response = await fetch(url, {
      headers: { ...Object.fromEntries(headers), Prefer: "count=exact" },
      redirect: "error"
    });
    if (!response.ok) throw new Error("Read HTTP " + response.status);
    const records: Summary[] = await response.json();
    if (String(records.length) !== response.headers.get("content-range")?.split("/")[1]) {
      throw new Error("Incomplete event list");
    }
    return records;
  }

  const existing = await list();
  if (existing.some(row => slugs.has(row.slug) && row.source !== "seed")) {
    throw new Error("Slug conflicts with non-seed event");
  }
  endpoint.searchParams.set("on_conflict", "slug");
  headers.set("Content-Type", "application/json");
  headers.set("Prefer", "resolution=merge-duplicates,return=minimal");
  const result = await fetch(endpoint, {
    method: "POST", headers, body: JSON.stringify(rows), redirect: "error"
  });
  if (!result.ok) throw new Error("Upsert HTTP " + result.status);
  const saved = await list();
  const continents: Record<string, number> = {};
  for (const row of saved) continents[row.continent] = (continents[row.continent] ?? 0) + 1;
  const matched = saved.filter(row => row.source === "seed" && slugs.has(row.slug));
  console.log({
    before: existing.length, total: saved.length, matched: matched.length, continents,
    uniqueSlugs: new Set(saved.map(row => row.slug)).size,
    countries: new Set(saved.map(row => row.country_code)).size
  });
  if (matched.length !== rows.length) throw new Error("Seed verification failed");
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error && /^(Read|Upsert) HTTP \d+$/.test(error.message)
    ? error.message : "Seed or verification failed");
  process.exitCode = 1;
});

