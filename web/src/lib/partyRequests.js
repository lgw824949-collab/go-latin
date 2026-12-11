import { adminClient } from "./admin.js";
import { zonedLocalToIso } from "./partyAdmin.js";
import { POSTER_MAX_BYTES, posterFileError } from "./simpleParty.js";
import { httpUrl } from "./sources.js";

const POSTERS = "party-submission-posters";
const EXTENSION = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_REQUEST_POSTERS = 5;
const PRICE_FIELDS = {
  entryPrice: "entry_price", classPrice: "class_price", salsaClassPrice: "salsa_class_price",
  bachataClassPrice: "bachata_class_price", packagePrice: "package_price",
};

export async function partyRequestRpc(name, input = {}) {
  const { data, error } = await adminClient().rpc(name, input);
  if (error) throw error;
  return data;
}

export function requestTimes(form, zone) {
  const startsAt = zonedLocalToIso(form.start, zone);
  const endsAt = form.end ? zonedLocalToIso(form.end, zone) : null;
  if (endsAt && endsAt <= startsAt) throw new Error("End time must be after the start.");
  return { starts_at: startsAt, ends_at: endsAt };
}

export function partyRequestPayload(form, zone, posters = [], representative = "") {
  const source = httpUrl(form.source);
  if (!source) throw new Error("Enter an official public link.");
  const occurrence = form.action === "cancel_occurrence" || form.action === "change_occurrence";
  const payload = {};
  if (form.action !== "cancel_occurrence") Object.assign(payload, requestTimes(form, zone));
  if (!occurrence) {
    if (!form.venue.trim()) throw new Error("Enter a venue name.");
    if (form.weekly && (!form.until || form.until < form.start.slice(0, 10))) {
      throw new Error("Set a repeat end date on or after the first event.");
    }
    Object.assign(payload, {
      name: form.name.trim(), venue_name: form.venue.trim(), event_kind: form.kind,
      repeats_until: form.weekly ? form.until : null, dances: form.dances,
    });
    const amounts = Object.entries(PRICE_FIELDS).filter(([key]) => form[key] != null && form[key] !== "");
    const currency = form.currency?.trim().toUpperCase();
    if ((amounts.length || currency) && !/^[A-Z]{3}$/.test(currency ?? "")) throw new Error("Enter a three-letter currency code.");
    if (currency) payload.price_currency = currency;
    for (const [key, column] of amounts) {
      const amount = Number(form[key]);
      if (!Number.isFinite(amount) || amount < 0 || amount > 9999999999.99) throw new Error("Enter a valid price.");
      payload[column] = amount;
    }
    if (form.includesClass) payload.entry_includes_class = form.includesClass === "yes";
    if (form.kind === "class_party") {
      if (form.classStart) payload.class_starts_at = zonedLocalToIso(form.classStart, zone);
      if (form.partyStart) payload.party_starts_at = zonedLocalToIso(form.partyStart, zone);
    }
  } else if (form.action === "change_occurrence" && form.venue.trim()) {
    payload.venue_name = form.venue.trim();
  }
  if (form.action !== "cancel_occurrence") {
    if (form.venueAddress?.trim()) payload.venue_address = form.venueAddress.trim();
    if (form.venueMap?.trim()) {
      const map = httpUrl(form.venueMap);
      if (!map) throw new Error("Enter a public map link.");
      payload.venue_maps_url = map;
    }
    payload.poster_order = posters.map(({ name }) => name);
    payload.representative_poster = representative || null;
  }
  if (form.note.trim()) payload.note = form.note.trim();
  return {
    request_id: form.id, revision: form.revision, city_id: form.city, official_url: source,
    action: form.action, event_id: form.action === "new_event" ? null : form.eventId,
    original_date: occurrence ? form.originalDate : null, payload,
  };
}

export function makeRequestPoster(file) {
  if (file.size > POSTER_MAX_BYTES) {
    const size = (file.size / 1024 ** 2).toFixed(2);
    throw new Error(`"${file.name}" is ${size} MiB. Choose a file of 4 MiB or smaller. You can also submit without this poster.`);
  }
  const invalid = posterFileError(file);
  if (invalid || file.size === 0) throw new Error(invalid || "Choose a non-empty image.");
  return { name: crypto.randomUUID() + "." + EXTENSION[file.type], file };
}

export async function listRequestPosters(owner, request) {
  const { data, error } = await adminClient().storage.from(POSTERS).list(owner + "/" + request);
  if (error) throw error;
  return (data ?? []).filter(({ name }) => /^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(name));
}

export async function downloadRequestPoster(owner, request, name) {
  const { data, error } = await adminClient().storage.from(POSTERS).download([owner, request, name].join("/"));
  if (error) throw error;
  return data;
}

export async function removeRequestPoster(owner, request, name) {
  const { data, error } = await adminClient().storage.from(POSTERS).remove([[owner, request, name].join("/")]);
  if (error) throw error;
  if (!data?.length && (await listRequestPosters(owner, request)).some((item) => item.name === name)) {
    throw new Error("The saved poster could not be removed.");
  }
}

export async function uploadRequestPoster(owner, request, { name, file }) {
  const objectPath = [owner, request, name].join("/");
  const result = await adminClient().storage.from(POSTERS).upload(objectPath, file, {
    upsert: false, contentType: file.type,
  });
  if (result.error) {
    const existing = await listRequestPosters(owner, request).catch(() => []);
    if (!existing.some((item) => item.name === name)) throw result.error;
  }
}

export function requestError(error) {
  if (error?.code === "PT429") return "Too many tips right now. Try again shortly.";
  if (error?.code === "42501") return "This request is no longer editable or belongs to another account. Refresh your requests.";
  return error?.message || "Something went wrong. Try again.";
}

