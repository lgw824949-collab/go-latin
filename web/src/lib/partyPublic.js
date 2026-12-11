import { createClient } from "@supabase/supabase-js";
import { DANCES } from "./filterCapitals.js";
import { httpUrl } from "./sources.js";
import { loadTonightCities } from "./tonightData.js";
import { partyOccurrenceForDate, partyOccurrences } from "./partyOccurrences.js";

const env = import.meta.env ?? {};
const url = env.VITE_SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY;
const DANCE_IDS = new Set(DANCES.map((dance) => dance.id));
export const PARTY_TYPES = Object.freeze({ party: "Party", class: "Class", class_party: "Class + Party" });
export const PARTY_STATUS = Object.freeze({ cancelled: "Cancelled", changed: "Changed" });

const PARTY_SELECT = `
  id, place_id, name, venue_name, starts_at, ends_at, official_url, poster_url,
  party_dances (dance),
  party_places (
    id, capital_id, city, country, timezone,
    capitals (city, country, timezone)
  )
`;

const EVENT_SELECT = PARTY_SELECT +
  ", event_kind, repeats_until, source_checked, venue_address, venue_maps_url, class_starts_at, party_starts_at" +
  ", price_currency, entry_price, class_price, salsa_class_price, bachata_class_price, package_price, entry_includes_class" +
  ", party_occurrence_exceptions(original_date,cancelled,starts_at,ends_at,venue_name,venue_address,venue_maps_url)";

const PLACE_SELECT = `
  id, capital_id, city, admin_area, country, timezone,
  capitals (city, country, timezone)
`;

let supabase;

export function partyHead(title = "Parties | Go Latin") {
  return { title, robots: "noindex", canonical: "" };
}

export function shapeParty(row) {
  if (!row?.id) return null;
  const place = one(row.party_places);
  const capital = place?.capital_id ? one(place.capitals) : null;
  return {
    id: row.id,
    placeId: row.place_id ?? place?.id ?? "",
    capitalId: place?.capital_id ?? "",
    name: text(row.name),
    venueName: text(row.venue_name),
    startsAt: row.starts_at ?? "",
    endsAt: row.ends_at ?? "",
    officialUrl: httpUrl(row.official_url) || "",
    posterUrl: httpUrl(row.poster_url) || "",
    city: text(capital?.city ?? place?.city),
    country: text(capital?.country ?? place?.country),
    timezone: text(capital?.timezone ?? place?.timezone),
    dances: DANCE_IDS.size
      ? DANCES.map((dance) => dance.id).filter((id) => danceIds(row.party_dances).includes(id))
      : [],
  };
}

export function isUpcoming(party, now = new Date()) {
  const end = Date.parse(party?.endsAt);
  return Number.isFinite(end) && end > now.getTime();
}

export function upcomingParties(parties, now = new Date()) {
  return (parties ?? []).filter((party) => isUpcoming(party, now));
}

export function filterParties(parties, { city = "", country = "", dance = "", type = "" } = {}) {
  const cityQuery = fold(city);
  const countryQuery = fold(country);
  return (parties ?? []).filter((party) => {
    if (cityQuery && !fold(party.city).includes(cityQuery)) return false;
    if (countryQuery && !fold(party.country).includes(countryQuery)) return false;
    if (dance && !(party.dances ?? []).includes(dance)) return false;
    const kind = party.kind === "social" || !party.kind ? "party" : party.kind;
    if (type && kind !== type && !(kind === "class_party" && (type === "party" || type === "class"))) return false;
    return true;
  });
}

export function partyTypeLabel(kind) {
  return PARTY_TYPES[kind === "social" || !kind ? "party" : kind] ?? "";
}

export function partyPriceLabel(amount, currency) {
  if (amount == null || amount === "") return "Unknown";
  const number = Number(amount);
  if (number === 0) return "Free";
  if (!Number.isFinite(number) || number < 0 || !/^[A-Z]{3}$/.test(currency ?? "")) return "Unknown";
  return currency + " " + new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(number);
}

export function partySchedule(party) {
  const zone = iana(party?.timezone) ? party.timezone : "UTC";
  const start = new Date(party?.startsAt);
  const end = new Date(party?.endsAt);
  if (!party?.startsAt || Number.isNaN(start.getTime())) return { date: "", time: "", zone };
  const dateFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timeFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const startDate = dateFormat.format(start);
  if (!party.endsAt || Number.isNaN(end.getTime())) return { date: startDate, time: timeFormat.format(start), zone };
  const endDate = dateFormat.format(end);
  return {
    date: startDate === endDate ? startDate : `${startDate} – ${endDate}`,
    time: `${timeFormat.format(start)}–${timeFormat.format(end)}`,
    zone,
  };
}

export function danceLabel(ids) {
  const names = DANCES.filter((dance) => (ids ?? []).includes(dance.id)).map((dance) => dance.name);
  return names.join(" · ");
}

export function applyPartyHead(title) {
  const head = partyHead(title);
  document.title = head.title;
  const robots = document.querySelector('meta[name="robots"]') ?? document.head.appendChild(document.createElement("meta"));
  robots.setAttribute("name", "robots");
  robots.setAttribute("content", head.robots);
  document.querySelector('meta[name="description"]')?.remove();
  document.querySelectorAll('link[rel="canonical"]').forEach((node) => node.remove());
  document.querySelectorAll('script[type="application/ld+json"]').forEach((node) => node.remove());
}

export async function loadPublicParties(now = new Date()) {
  return loadPublicPartiesWith(client(), now);
}

export async function loadPublicPartiesWith(supabase, now = new Date()) {
  const { data, error } = await supabase.from("parties").select(PARTY_SELECT);
  if (error || !Array.isArray(data)) return [];
  return upcomingParties(data.map(shapeParty).filter(Boolean), now);
}

export async function loadEventCities() {
  const [capitals, independent] = await Promise.all([
    loadTonightCities(),
    client().from("party_places").select("id, city, country, timezone").is("capital_id", null),
  ]);
  if (independent.error) throw independent.error;
  return [...capitals, ...(independent.data ?? [])].sort((a, b) => a.city.localeCompare(b.city));
}

export async function loadCityPartyOccurrences(cityId, options) {
  return loadCityPartyOccurrencesWith(client(), cityId, options);
}

export async function loadCityPartyOccurrencesWith(supabase, cityId, options) {
  return expandPartySchedule(await loadCityPartySeriesWith(supabase, cityId), options);
}

export async function loadCityPartySeries(cityId) {
  const supabase = client();
  const series = await loadCityPartySeriesWith(supabase, cityId);
  const covers = await loadPartyCovers(supabase, series.map(({ id }) => id)).catch(() => new Map());
  return series.map((party) => ({ ...party, coverUrl: covers.get(party.id) || "" }));
}

async function loadCityPartySeriesWith(supabase, cityId) {
  if (!cityId) return [];
  const query = supabase.from("party_places").select("id");
  const place = await (/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(cityId)
    ? query.eq("id", cityId).is("capital_id", null)
    : query.eq("capital_id", cityId)).maybeSingle();
  if (place.error) throw place.error;
  if (!place.data) return [];
  const result = await supabase.from("parties").select(EVENT_SELECT).eq("place_id", place.data.id);
  if (result.error) throw result.error;
  return (result.data ?? []).map(shapeEvent).filter(Boolean);
}

export function expandPartySchedule(series, options) {
  const occurrences = series.flatMap((party) => partyOccurrences(party, options));
  return [...new Map(occurrences.map((party) => [party.occurrenceKey, party])).values()]
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

function shapeEvent(row) {
  const party = shapeParty(row);
  if (!party) return null;
  return {
    ...party,
    kind: row.event_kind,
    sourceChecked: text(row.source_checked),
    repeatsUntil: row.repeats_until,
    exceptions: row.party_occurrence_exceptions,
    venueAddress: text(row.venue_address),
    venueMap: httpUrl(row.venue_maps_url),
    classStartsAt: row.class_starts_at ?? null,
    partyStartsAt: row.party_starts_at ?? null,
    prices: { currency: row.price_currency, entry: row.entry_price, class: row.class_price,
      salsa: row.salsa_class_price, bachata: row.bachata_class_price, package: row.package_price,
      classIncluded: row.entry_includes_class },
  };
}

export async function loadPartyOccurrence(id, originalDate) {
  const supabase = client();
  const party = await loadPartyOccurrenceWith(supabase, id, originalDate, { includeCancelled: true });
  return party ? { ...party, gallery: await loadPartyGallery(supabase, id).catch(() => []) } : null;
}

export async function loadPartyOccurrenceWith(supabase, id, originalDate, options) {
  if (!id) return null;
  const { data, error } = await supabase.from("parties").select(EVENT_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  const party = shapeEvent(data);
  return party ? partyOccurrenceForDate(party, originalDate, options) : null;
}

async function loadPartyCovers(supabase, ids) {
  const batches = [];
  for (let i = 0; i < ids.length; i += 100) batches.push(ids.slice(i, i + 100));
  const results = await Promise.all(batches.map((target_events) =>
    supabase.rpc("list_party_covers", { target_events })));
  return new Map(results.flatMap(({ data, error }) => error ? [] : (data ?? []).map((row) =>
    [row.event_id, publicPosterUrl(supabase, row.object_key)])));
}

async function loadPartyGallery(supabase, target_event) {
  const { data, error } = await supabase.rpc("list_party_gallery", { target_event });
  if (error) return [];
  return (data ?? []).filter(({ object_key }) => Boolean(object_key)).map((row) => ({
    key: row.object_key, url: publicPosterUrl(supabase, row.object_key),
    cover: row.is_representative, kind: row.poster_kind,
  }));
}

function publicPosterUrl(supabase, key) {
  return supabase.storage.from("party-posters").getPublicUrl(key).data.publicUrl;
}

export function shapePlace(row) {
  if (!row?.id) return null;
  const capital = row.capital_id ? one(row.capitals) : null;
  return {
    id: row.id,
    capitalId: row.capital_id ?? "",
    city: text(capital?.city ?? row.city),
    adminArea: text(row.admin_area),
    country: text(capital?.country ?? row.country),
    timezone: text(capital?.timezone ?? row.timezone),
  };
}

export function placePath(placeId) {
  const id = text(placeId);
  return id ? `/p/${id}` : "";
}

export async function loadCapitalParties(capitalId, now = new Date()) {
  return loadCapitalPartiesWith(client(), capitalId, now);
}

export async function loadCapitalPartiesWith(supabase, capitalId, now = new Date()) {
  const id = text(capitalId);
  if (!id) return [];
  const place = await supabase.from("party_places").select("id, capital_id").eq("capital_id", id).maybeSingle();
  if (place.error || !place.data?.id || place.data.capital_id !== id) return [];
  const parties = await supabase.from("parties").select(PARTY_SELECT).eq("place_id", place.data.id);
  if (parties.error || !Array.isArray(parties.data)) return [];
  return byStart(upcomingParties(
    parties.data.map(shapeParty).filter((party) => party && party.placeId === place.data.id),
    now,
  ));
}

export async function loadPlaceParties(placeId, now = new Date()) {
  return loadPlacePartiesWith(client(), placeId, now);
}

export async function loadPlacePartiesWith(supabase, placeId, now = new Date()) {
  const id = text(placeId);
  if (!id) return { place: null, parties: [] };
  const place = await supabase.from("party_places").select(PLACE_SELECT).eq("id", id).maybeSingle();
  if (place.error || !place.data) return { place: null, parties: [] };
  const shaped = shapePlace(place.data);
  if (!shaped || shaped.id !== id) return { place: null, parties: [] };
  const parties = await supabase.from("parties").select(PARTY_SELECT).eq("place_id", id);
  if (parties.error || !Array.isArray(parties.data)) return { place: shaped, parties: [] };
  return {
    place: shaped,
    parties: byStart(upcomingParties(
      parties.data.map(shapeParty).filter((party) => party && party.placeId === id),
      now,
    )),
  };
}

export async function loadPublicParty(id) {
  return loadPublicPartyWith(client(), id);
}

export async function loadPublicPartyWith(supabase, id) {
  if (!id) return null;
  const { data, error } = await supabase.from("parties").select(PARTY_SELECT).eq("id", id).maybeSingle();
  if (error || !data) return null;
  return shapeParty(data);
}

function client() {
  if (!url || !anonKey) {
    throw new Error("Add the Project URL and anon key to web/.env.local, then restart the dev server.");
  }
  if (!supabase) supabase = createClient(url, anonKey);
  return supabase;
}

function byStart(parties) {
  return [...parties].sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)));
}

function one(value) {
  return Array.isArray(value) ? value[0] : value;
}

function danceIds(rows) {
  return (rows ?? []).map((row) => row?.dance).filter((id) => DANCE_IDS.has(id));
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function fold(value) {
  return text(value).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function iana(value) {
  if (!value) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format(0);
    return true;
  } catch {
    return false;
  }
}
