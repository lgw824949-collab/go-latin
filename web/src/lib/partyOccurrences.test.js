import assert from "node:assert/strict";
import test from "node:test";
import { partyOccurrenceForDate, partyOccurrences } from "./partyOccurrences.js";

const weekly = {
  id: "weekly",
  timezone: "Asia/Seoul",
  venueName: "Studio",
  startsAt: "2026-12-04T14:00:00Z",
  endsAt: "2026-12-04T17:00:00Z",
  repeatsUntil: "2026-12-25",
};

test("overnight events remain visible until their known end", () => {
  const now = new Date("2026-12-04T16:00:00Z");
  assert.equal(partyOccurrences(weekly, { now, days: 1 }).length, 1);
  assert.equal(partyOccurrences({ ...weekly, endsAt: null }, { now, days: 1 }).length, 0);
  assert.equal(partyOccurrences(weekly, { now: new Date(weekly.endsAt), days: 1 }).length, 0);
});

test("weekly window, cancellation and moved-in exception use the original date as identity", () => {
  const party = {
    ...weekly,
    exceptions: [
      { original_date: "2026-12-11", cancelled: true },
      { original_date: "2026-12-18", starts_at: "2026-12-12T13:00:00Z", venue_name: "Annex" },
    ],
  };
  const result = partyOccurrences(party, { now: new Date("2026-12-08T00:00:00Z") });
  assert.deepEqual(result.map(({ occurrenceKey, venueName }) => [occurrenceKey, venueName]), [
    ["weekly/2026-12-18", "Annex"],
  ]);
  assert.deepEqual(partyOccurrences(party, { now: new Date("2026-12-16T00:00:00Z") }), []);
});

test("local dates are calculated independently for the three launch cities", () => {
  const now = new Date("2026-12-04T16:00:00Z");
  for (const [timezone, expected] of [
    ["Asia/Seoul", 0], ["Asia/Bangkok", 1], ["Asia/Ho_Chi_Minh", 1],
  ]) {
    assert.equal(partyOccurrences({ ...weekly, timezone, endsAt: null, repeatsUntil: null },
      { now, days: 1 }).length, expected);
  }
});

test("weekly local time is preserved when the UTC offset changes", () => {
  const party = {
    ...weekly,
    timezone: "America/New_York",
    startsAt: "2026-03-06T23:00:00Z",
    endsAt: null,
    repeatsUntil: "2026-03-20",
  };
  const [result] = partyOccurrences(party, { now: new Date("2026-03-11T00:00:00Z") });
  assert.equal(result.startsAt, "2026-03-13T22:00:00.000Z");
});

test("a shared occurrence URL resolves a moved date by its original date and hides canceled dates", () => {
  const event = {
    ...weekly,
    exceptions: [
      { original_date: "2026-12-11", cancelled: true },
      { original_date: "2026-12-18", starts_at: "2026-12-19T13:00:00Z", ends_at: null, venue_name: "Annex" },
    ],
  };
  assert.equal(partyOccurrenceForDate(event, "2026-12-11"), null);
  assert.equal(partyOccurrenceForDate(event, "2026-12-19"), null);
  assert.equal(partyOccurrenceForDate(event, "2026-02-30"), null);
  const moved = partyOccurrenceForDate(event, "2026-12-18");
  assert.equal(moved.startsAt, "2026-12-19T13:00:00Z");
  assert.equal(moved.endsAt, null);
  assert.equal(moved.venueName, "Annex");
});
test("public agenda can show a cancelled occurrence and clear an old pin after a move", () => {
  const party = { ...weekly, venueAddress: "Old address", venueMap: "https://example.test/old",
    classStartsAt: "2026-12-04T14:00:00Z", exceptions: [
      { original_date: "2026-12-11", cancelled: true },
      { original_date: "2026-12-18", starts_at: "2026-12-13T11:00:00Z", venue_name: "Annex", venue_address: "New address" },
    ] };
  const rows = partyOccurrences(party, { now: new Date("2026-12-08T00:00:00Z"), includeCancelled: true });
  assert.deepEqual(rows.map((row) => [row.originalDate, row.eventStatus]), [["2026-12-11", "cancelled"], ["2026-12-18", "changed"]]);
  assert.equal(rows[1].venueAddress, "New address");
  assert.equal(rows[1].venueMap, "");
  assert.equal(rows[1].classStartsAt, null);
  assert.equal(partyOccurrenceForDate(party, "2026-12-25").classStartsAt, "2026-12-25T14:00:00.000Z");
});
