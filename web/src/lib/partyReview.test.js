import test from "node:test";
import assert from "node:assert/strict";
import { currentReviewEvent, reviewDecisionArguments, reviewPublication } from "./partyReview.js";

const place = { id: "seoul", timezone: "Asia/Seoul" };
const event = {
  id: "event", name: "Social", venueName: "Main hall", kind: "class_party",
  startsAt: "2026-12-18T10:00:00Z", endsAt: null, repeatsUntil: "2026-12-25",
  details: { venue_address: "Original address", venue_maps_url: "https://example.test/main", entry_price: 5000 },
  dances: ["salsa"],
  exceptions: [{ original_date: "2026-12-25", starts_at: "2026-12-25T11:00:00Z", venue_name: "Other hall" }],
};
const decision = { decision: "approved", confirmed: true, reason: "Official source", feedback: "" };

test("review preserves zero prices and separates unknown amounts and class times", () => {
  const request = { id: "request", revision: 1, action: "update_event", official_url: "https://example.test/event",
    payload: { entry_price: 0, price_currency: "KRW", entry_includes_class: false, class_starts_at: event.startsAt } };
  const form = { ...reviewPublication(request, event, place), ...decision };
  const { publication } = reviewDecisionArguments(request, place, form);
  assert.equal(publication.entry_price, 0);
  assert.equal(publication.class_price, null);
  assert.equal(publication.entry_includes_class, false);
  assert.equal(publication.class_starts_at, "2026-12-18T10:00:00.000Z");
});

test("a changed occurrence has its own venue details and no inherited pin", () => {
  const request = { id: "request", revision: 1, action: "change_occurrence", event_id: event.id,
    original_date: "2026-12-25", official_url: "https://example.test/event",
    payload: { venue_name: "New hall", venue_address: "New address" } };
  const current = currentReviewEvent(request, [event], place);
  assert.equal(current.details.venue_maps_url, null);
  const form = { ...reviewPublication(request, current, place), ...decision };
  const { publication } = reviewDecisionArguments(request, place, form);
  assert.equal(publication.venue_name, "New hall");
  assert.equal(publication.venue_address, "New address");
  assert.equal(publication.venue_maps_url, null);
  assert.equal(Object.hasOwn(publication, "entry_price"), false);
});
