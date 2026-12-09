import assert from "node:assert/strict";
import test from "node:test";
import { savePartyOccurrenceWith, savePartySeriesWith } from "./partyAdmin.js";

const series = {
  id: null, placeId: "place", timezone: "Asia/Seoul", kind: "social",
  name: "Friday Social", venueName: "Studio", startsDate: "2026-12-11", startsTime: "23:00",
  endsDate: "", endsTime: "", officialUrl: "https://example.test/social", source: "Organizer",
  sourceChecked: "2026-12-08", posterUrl: "", dances: ["salsa"], weekly: true, repeatsUntil: "2027-01-08",
};

function clientFor(role = "admin") {
  const calls = [];
  return {
    calls,
    auth: { async getSession() { return { data: { session: { user: { app_metadata: { role } } } } }; } },
    async rpc(name, args) { calls.push({ name, args }); return { data: "saved" }; },
    from(table) {
      return { async upsert(row, options) { calls.push({ table, row, options }); return {}; } };
    },
    storage: { from(bucket) {
      return {
        async upload(path, file) { calls.push({ bucket, path, file }); return {}; },
        getPublicUrl(path) { return { data: { publicUrl: "https://example.test/" + path } }; },
      };
    } },
  };
}

test("weekly event saves in one RPC with optional end and poster omitted", async () => {
  const client = clientFor();
  assert.equal(await savePartySeriesWith(client, series), "saved");
  const [{ name, args }] = client.calls;
  assert.equal(name, "save_party_event");
  assert.equal(args.payload.starts_at, "2026-12-11T14:00:00.000Z");
  assert.equal(args.payload.ends_at, null);
  assert.equal(args.payload.poster_url, null);
  assert.equal(args.payload.repeats_until, "2027-01-08");
  assert.equal(args.payload.event_kind, "social");
  assert.deepEqual(args.dances, ["salsa"]);
});

test("edit uploads a selected poster and clears the repeat limit for one-time events", async () => {
  const client = clientFor();
  const posterFile = { type: "image/png", size: 100 };
  await savePartySeriesWith(client, { ...series, id: "existing", weekly: false, posterFile });
  const [upload, rpc] = client.calls;
  assert.equal(upload.bucket, "party-posters");
  assert.equal(rpc.args.event_id, "existing");
  assert.equal(rpc.args.payload.repeats_until, null);
  assert.equal(rpc.args.payload.poster_url, "https://example.test/" + upload.path);
});

test("missing source link and incomplete end time fail before writes", async () => {
  const client = clientFor();
  await assert.rejects(savePartySeriesWith(client, { ...series, officialUrl: "" }), /공식 링크/);
  await assert.rejects(savePartySeriesWith(client, { ...series, endsTime: "03:00" }), /종료일과 시각/);
  assert.deepEqual(client.calls, []);
});

test("cancel and move are scoped by the same original date", async () => {
  const client = clientFor();
  const event = { id: "event", startsAt: "2026-12-11T14:00:00Z", repeatsUntil: series.repeatsUntil };
  const edit = {
    originalDate: "2026-12-18", cancelled: true, timezone: series.timezone,
    startsDate: "2026-12-19", startsTime: "21:00", endsDate: "", endsTime: "", venueName: "Annex",
  };
  await savePartyOccurrenceWith(client, event, edit);
  await savePartyOccurrenceWith(client, event, { ...edit, cancelled: false });
  const [cancel, move] = client.calls;
  assert.equal(cancel.row.starts_at, null);
  assert.equal(move.row.starts_at, "2026-12-19T12:00:00.000Z");
  assert.equal(move.row.venue_name, "Annex");
  assert.equal(cancel.row.original_date, move.row.original_date);
  assert.equal(move.options.onConflict, "party_id,original_date");
  await assert.rejects(savePartyOccurrenceWith(client, event, { ...edit, originalDate: "2026-12-19" }), /원래 일정/);
});

test("an ordinary session cannot write an event or a recurrence exception", async () => {
  const client = clientFor("user");
  await assert.rejects(savePartySeriesWith(client, series), /Admin sign-in/);
  await assert.rejects(savePartyOccurrenceWith(client, {}, {}), /Admin sign-in/);
  assert.deepEqual(client.calls, []);
});

