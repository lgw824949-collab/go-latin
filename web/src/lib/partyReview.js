import { adminClient } from "./admin.js";
import { isoToZonedLocal, partyFold } from "./partyAdmin.js";
import { partyOccurrenceForDate } from "./partyOccurrences.js";
import { partyRequestRpc, requestTimes } from "./partyRequests.js";

const PRIVATE = "party-submission-posters";
const PUBLIC = "party-posters";

export function isUrgentReview(request) {
  return request.action !== "new_event";
}

export function pendingReviewOrder(requests) {
  return [...requests].sort((a, b) => {
    if (a.status !== "pending" || b.status !== "pending") {
      if (a.status === "pending") return -1;
      if (b.status === "pending") return 1;
      return b.updated_at.localeCompare(a.updated_at);
    }
    const priority = Number(isUrgentReview(b)) - Number(isUrgentReview(a));
    if (priority) return priority;
    if (isUrgentReview(a)) {
      const due = (a.original_date ?? a.effective_date ?? "9999").localeCompare(b.original_date ?? b.effective_date ?? "9999");
      if (due) return due;
    }
    return a.created_at.localeCompare(b.created_at);
  });
}

export function currentReviewEvent(request, events, place) {
  const event = events.find((item) => item.id === request.event_id);
  if (!event || !request.original_date || !place?.timezone) return event;
  return partyOccurrenceForDate({ ...event, timezone: place.timezone }, request.original_date);
}

export function duplicateEvents(request, events, place) {
  if (!place) return [];
  const name = partyFold(request.payload.name);
  const start = Date.parse(request.payload.starts_at);
  const nameMatches = (event) => name && partyFold(event.name) === name;
  return events.filter((event) => event.placeId === place.id && event.id !== request.event_id
    && (nameMatches(event) || (Number.isFinite(start) && Date.parse(event.startsAt) === start
      && event.officialUrl === request.official_url))).slice(0, 5);
}

export function reviewPublication(request, existing, place) {
  const proposed = request.payload;
  const local = (value) => value && place?.timezone ? isoToZonedLocal(value, place.timezone) : "";
  const isOccurrence = Boolean(request.original_date);
  return {
    name: proposed.name ?? existing?.name ?? "",
    venueName: isOccurrence ? proposed.venue_name ?? "" : proposed.venue_name ?? existing?.venueName ?? "",
    start: local(proposed.starts_at ?? existing?.startsAt),
    end: local(Object.hasOwn(proposed, "ends_at") ? proposed.ends_at : existing?.endsAt),
    kind: proposed.event_kind ?? existing?.kind ?? "party",
    until: Object.hasOwn(proposed, "repeats_until") ? proposed.repeats_until ?? "" : existing?.repeatsUntil ?? "",
    dances: proposed.dances ?? existing?.dances ?? [],
  };
}

export function reviewDecision(request, place, form) {
  let publication = null;
  if (form.decision === "approved") {
    if (!form.confirmed) throw new Error("공식 출처와 공개할 내용을 확인하세요.");
    if (!place) throw new Error("행사 관리에서 이 도시를 먼저 연결하세요.");
    if (request.action !== "cancel_occurrence") {
      const times = requestTimes(form, place.timezone);
      publication = request.original_date ? { ...times, venue_name: form.venueName.trim() || null } : {
        ...times, place_id: place.id, name: form.name.trim(), venue_name: form.venueName.trim(),
        official_url: request.official_url, source: new URL(request.official_url).hostname,
        source_checked: isoToZonedLocal(new Date().toISOString(), place.timezone).slice(0, 10),
        event_kind: form.kind, repeats_until: form.until || null,
      };
    }
  }
  return partyRequestRpc("review_party_request_with_feedback", {
    request_id: request.id, revision: request.revision, decision: form.decision,
    reason: form.reason.trim(), applicant_feedback: form.feedback.trim() || null,
    publication, dances: publication && !request.original_date ? form.dances : null,
  });
}

export async function listReviewPosters(request) {
  if (!request.owner_id) return [];
  const directory = request.owner_id + "/" + request.id;
  const { data, error } = await adminClient().storage.from(PRIVATE).list(directory);
  if (error) throw error;
  return (data ?? []).filter((item) => /^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(item.name))
    .map((item) => ({ name: item.name, path: directory + "/" + item.name }));
}

export async function downloadReviewPoster(path) {
  const { data, error } = await adminClient().storage.from(PRIVATE).download(path);
  if (error) throw error;
  return data;
}

export async function publishReviewPoster(request, path, confirmed) {
  const reservation = await partyRequestRpc("prepare_reviewed_party_poster", {
    request_id: request.id, staged_path: path, rights_confirmed: confirmed,
  });
  const bucket = adminClient().storage.from(PUBLIC);
  const { data } = bucket.getPublicUrl(reservation.object_key);
  if (reservation.attached) return data.publicUrl;
  if (!reservation.uploaded) {
    const blob = await downloadReviewPoster(path);
    const result = await bucket.upload(reservation.object_key, blob, { upsert: false, contentType: blob.type });
    if (result.error) throw result.error;
  }
  await partyRequestRpc("attach_reviewed_party_poster", {
    object_key: reservation.object_key, public_url: data.publicUrl,
  });
  return data.publicUrl;
}

