import { adminClient } from "./admin.js";
import { isoToZonedLocal, partyFold, zonedLocalToIso } from "./partyAdmin.js";
import { partyOccurrenceForDate } from "./partyOccurrences.js";
import { partyRequestRpc, requestTimes } from "./partyRequests.js";
import { httpUrl } from "./sources.js";

const PRIVATE = "party-submission-posters";
const PUBLIC = "party-posters";
export const REVIEW_PRICES = {
  entry_price: "입장료", class_price: "수업료", salsa_class_price: "살사 수업료",
  bachata_class_price: "바차타 수업료", package_price: "패키지 요금",
};
export const REVIEW_KINDS = { party: "Party", social: "Social", class: "Class", class_party: "Class + Party" };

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
  const occurrence = partyOccurrenceForDate({ ...event, timezone: place.timezone }, request.original_date);
  if (!occurrence) return null;
  const exception = event.exceptions?.find((item) => item.original_date === request.original_date);
  const sameVenue = occurrence.venueName === event.venueName;
  return { ...occurrence, details: {
    venue_address: exception?.venue_address ?? (sameVenue ? event.details?.venue_address : null),
    venue_maps_url: exception?.venue_maps_url ?? (sameVenue ? event.details?.venue_maps_url : null),
  } };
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
  const details = existing?.details ?? {};
  const venueChanged = proposed.venue_name != null && proposed.venue_name !== existing?.venueName;
  const value = (key) => Object.hasOwn(proposed, key) ? proposed[key] : details[key];
  const included = value("entry_includes_class");
  return {
    name: proposed.name ?? existing?.name ?? "",
    venueName: isOccurrence ? proposed.venue_name ?? "" : proposed.venue_name ?? existing?.venueName ?? "",
    start: local(proposed.starts_at ?? existing?.startsAt),
    end: local(Object.hasOwn(proposed, "ends_at") ? proposed.ends_at : existing?.endsAt),
    kind: proposed.event_kind ?? existing?.kind ?? "party",
    until: Object.hasOwn(proposed, "repeats_until") ? proposed.repeats_until ?? "" : existing?.repeatsUntil ?? "",
    dances: proposed.dances ?? existing?.dances ?? [],
    address: proposed.venue_address ?? (venueChanged || (isOccurrence && !proposed.venue_name) ? "" : details.venue_address ?? ""),
    map: proposed.venue_maps_url ?? (venueChanged || (isOccurrence && !proposed.venue_name) ? "" : details.venue_maps_url ?? ""),
    prices: Object.fromEntries(Object.keys(REVIEW_PRICES).map((key) => [key, value(key) ?? ""])),
    currency: value("price_currency") ?? "",
    included: included == null ? "" : included ? "yes" : "no",
    classStart: local(value("class_starts_at")),
    partyStart: local(value("party_starts_at")),
  };
}

export function reviewDecision(request, place, form) {
  const args = reviewDecisionArguments(request, place, form);
  return partyRequestRpc("review_party_request_with_feedback", args);
}

export function reviewDecisionArguments(request, place, form) {
  let publication = null;
  if (form.decision === "approved") {
    if (!form.confirmed) throw new Error("공식 출처와 공개할 내용을 확인하세요.");
    if (!place) throw new Error("행사 관리에서 이 도시를 먼저 연결하세요.");
    if (request.action !== "cancel_occurrence") {
      const times = requestTimes(form, place.timezone);
      const map = httpUrl(form.map);
      if (form.map?.trim() && !map) throw new Error("공개 지도 링크를 확인하세요.");
      const location = { venue_name: form.venueName.trim() || null,
        venue_address: form.address?.trim() || null, venue_maps_url: map || null };
      publication = request.original_date ? { ...times, ...location } : {
        ...times, ...location, place_id: place.id, name: form.name.trim(),
        official_url: request.official_url, source: new URL(request.official_url).hostname,
        source_checked: isoToZonedLocal(new Date().toISOString(), place.timezone).slice(0, 10),
        event_kind: form.kind, repeats_until: form.until || null,
      };
      if (!request.original_date) {
        const currency = form.currency?.trim().toUpperCase() || null;
        const prices = Object.fromEntries(Object.entries(form.prices ?? {}).map(([key, price]) =>
          [key, price === "" || price == null ? null : Number(price)]));
        if (Object.values(prices).some((price) => price != null && (!Number.isFinite(price) || price < 0 || price > 9999999999.99))) {
          throw new Error("유효한 요금을 입력하세요.");
        }
        if ((currency || Object.values(prices).some((price) => price != null)) && !/^[A-Z]{3}$/.test(currency ?? "")) {
          throw new Error("세 글자 통화 코드를 입력하세요.");
        }
        Object.assign(publication, prices, {
          price_currency: currency,
          entry_includes_class: form.included ? form.included === "yes" : null,
          class_starts_at: form.kind === "class_party" && form.classStart ? zonedLocalToIso(form.classStart, place.timezone) : null,
          party_starts_at: form.kind === "class_party" && form.partyStart ? zonedLocalToIso(form.partyStart, place.timezone) : null,
        });
      }
    }
  }
  return {
    request_id: request.id, revision: request.revision, decision: form.decision,
    reason: form.reason.trim(), applicant_feedback: form.feedback.trim() || null,
    publication, dances: publication && !request.original_date ? form.dances : null,
  };
}

export async function listReviewPosters(request) {
  if (!request.owner_id) return { files: [], records: [], missing: 0 };
  const directory = request.owner_id + "/" + request.id;
  const [{ data, error }, records] = await Promise.all([
    adminClient().storage.from(PRIVATE).list(directory, { sortBy: { column: "name", order: "asc" } }),
    partyRequestRpc("list_party_poster_reviews", { target_request: request.id }),
  ]);
  if (error) throw error;
  const filenames = new Set((data ?? []).filter((item) => /^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(item.name)).map((item) => item.name));
  const order = Array.isArray(request.payload.poster_order) ? request.payload.poster_order : [...filenames];
  const files = order.flatMap((name, index) => filenames.has(name) ? [{
    name, path: directory + "/" + name, order: index + 1,
    cover: name === request.payload.representative_poster,
  }] : []);
  return { files, records, missing: order.length - files.length };
}

export async function downloadReviewPoster(path) {
  const { data, error } = await adminClient().storage.from(PRIVATE).download(path);
  if (error) throw error;
  return data;
}

export async function publishReviewPoster(request, file, review) {
  const reservation = await partyRequestRpc("prepare_party_gallery_poster", {
    target_request: request.id, target_path: file.path, file_order: file.order, cover: file.cover,
    category: review.category || null, evidence: review.evidence.trim(), rights_text: review.scope.trim(),
  });
  const bucket = adminClient().storage.from(PUBLIC);
  const { data } = bucket.getPublicUrl(reservation.object_key);
  if (reservation.attached) return data.publicUrl;
  if (!reservation.uploaded) {
    const blob = await downloadReviewPoster(file.path);
    const result = await bucket.upload(reservation.object_key, blob, {
      upsert: false, contentType: blob.type, cacheControl: "0",
    });
    if (result.error) throw result.error;
  }
  await partyRequestRpc("attach_reviewed_party_poster", {
    object_key: reservation.object_key, public_url: data.publicUrl,
  });
  return data.publicUrl;
}

export function reviewPosterUrl(key) {
  return adminClient().storage.from(PUBLIC).getPublicUrl(key).data.publicUrl;
}

export async function withdrawReviewPoster(record, reason) {
  await partyRequestRpc("revoke_party_gallery_poster", {
    target_key: record.object_key, reason: record.revocation_reason ?? reason.trim(),
  });
  const result = await adminClient().storage.from(PUBLIC).remove([record.object_key]);
  if (result.error && !["404", "ObjectNotFound", "NoSuchKey"].includes(result.error.statusCode || result.error.error)) {
    throw result.error;
  }
  await partyRequestRpc("confirm_party_poster_removal", { target_key: record.object_key });
}

