import { adminClient } from "./admin.js";
import { zonedLocalToIso } from "./partyAdmin.js";
import { posterFileError } from "./simpleParty.js";
import { httpUrl } from "./sources.js";

const POSTERS = "party-submission-posters";
const EXTENSION = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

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

export function partyRequestPayload(form, zone) {
  const source = httpUrl(form.source);
  if (!source) throw new Error("Enter an official public link.");
  const occurrence = form.action === "cancel_occurrence" || form.action === "change_occurrence";
  const payload = {};
  if (form.action !== "cancel_occurrence") Object.assign(payload, requestTimes(form, zone));
  if (!occurrence) {
    if (!form.name.trim() || !form.venue.trim() || !form.dances.length) {
      throw new Error("Enter a name, venue and at least one dance style.");
    }
    if (form.weekly && (!form.until || form.until < form.start.slice(0, 10))) {
      throw new Error("Set a repeat end date on or after the first event.");
    }
    Object.assign(payload, {
      name: form.name.trim(), venue_name: form.venue.trim(), event_kind: form.kind,
      repeats_until: form.weekly ? form.until : null, dances: form.dances,
    });
  } else if (form.action === "change_occurrence" && form.venue.trim()) {
    payload.venue_name = form.venue.trim();
  }
  if (form.note.trim()) payload.note = form.note.trim();
  return {
    request_id: form.id, revision: form.revision, city_id: form.city, official_url: source,
    action: form.action, event_id: form.action === "new_event" ? null : form.eventId,
    original_date: occurrence ? form.originalDate : null, payload,
  };
}

export async function uploadRequestPoster(owner, request, file) {
  if (!file) return;
  const invalid = posterFileError(file);
  if (invalid || file.size === 0) throw new Error(invalid || "Choose a non-empty image.");
  const objectPath = [owner, request, crypto.randomUUID() + "." + EXTENSION[file.type]].join("/");
  const result = await adminClient().storage.from(POSTERS).upload(objectPath, file, {
    upsert: false, contentType: file.type,
  });
  if (result.error) throw result.error;
}

export function requestError(error) {
  if (error?.code === "PT429") return "Too many tips right now. Try again shortly.";
  if (error?.code === "42501") return "This request is no longer editable or belongs to another account. Refresh your requests.";
  return error?.message || "Something went wrong. Try again.";
}

