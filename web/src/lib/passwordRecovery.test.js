import test from "node:test";
import assert from "node:assert/strict";
import { openPasswordRecovery } from "./passwordRecovery.js";
const link = "https://example.test/admin/reset-password#type=recovery&access_token=test-only&refresh_token=test-only";
function mock(options = {}) {
  const calls = [];
  let listener;
  const user = { id: "test-admin", app_metadata: { role: options.role ?? "admin" } };
  const session = { user };
  return { calls,
    onAuthStateChange(callback) {
      listener = callback;
      return { data: { subscription: { unsubscribe() { listener = null; } } } };
    },
    initialize: async () => {
      listener?.("INITIAL_SESSION", session);
      if (options.expired) return { error: { message: "private provider detail" } };
      if (options.event !== "INITIAL_SESSION") listener?.(options.event ?? "PASSWORD_RECOVERY", session);
      return { error: null };
    },
    getSession: async () => ({ data: { session: options.noSession ? null : session }, error: null }),
    getUser: async () => ({ data: { user }, error: options.userError ? {} : null }),
    getClaims: async () => ({ data: { claims: { sub: options.otherUser ? "different-user" : user.id,
      amr: [{ method: options.method ?? "otp" }] } }, error: options.claimsError ? {} : null }),
    updateUser: async value => { calls.push(["update", value]); return { error: options.fail ? {} : null }; },
    signOut: async value => { calls.push(["out", value]); return { error: null }; },
  };
}
test("no recovery token, wrong type, errors and expired links cannot change passwords", async () => {
  for (const url of ["https://example.test/admin/reset-password", link.replace("type=recovery", "type=signup"), link + "&error=expired"]) {
    const auth = mock();
    await assert.rejects(openPasswordRecovery(auth, url));
    assert.equal(auth.calls.length, 0);
  }
  await assert.rejects(openPasswordRecovery(mock({ expired: true }), link));
});
test("ordinary account and forged recovery type on ordinary session rejected", async () => {
  for (const options of [{ role: "user" }, { method: "password" }]) {
    const auth = mock(options);
    await assert.rejects(openPasswordRecovery(auth, link));
    assert.deepEqual(auth.calls, [["out", { scope: "local" }]]);
  }
});
test("password confirmation and minimum length prevent update", async () => {
  const auth = mock(); const recovery = await openPasswordRecovery(auth, link);
  await assert.rejects(recovery.save("short", "short"));
  await assert.rejects(recovery.save("test-password-only", "different"));
  assert.equal(auth.calls.length, 0);
});
test("successful recovery only updates password and clears local recovery session", async () => {
  const auth = mock(); const recovery = await openPasswordRecovery(auth, link);
  await recovery.save("test-password-only", "test-password-only");
  assert.deepEqual(auth.calls, [["update", { password: "test-password-only" }], ["out", { scope: "local" }]]);
  await assert.rejects(recovery.save("test-password-only", "test-password-only"));
});
test("save failure is safe and never exposes provider error content", async () => {
  const auth = mock({ fail: true }); const recovery = await openPasswordRecovery(auth, link);
  await assert.rejects(recovery.save("test-password-only", "test-password-only"), /could not be saved/);
  assert.equal(auth.calls.length, 1);
});
test("leaving the page invalidates the in-memory recovery capability", async () => {
  const auth = mock(); const recovery = await openPasswordRecovery(auth, link);
  await recovery.dispose();
  await assert.rejects(recovery.save("test-password-only", "test-password-only"));
  assert.deepEqual(auth.calls, [["out", { scope: "local" }]]);
});
test("cleanup failure retries sign-out without repeating the password change", async () => {
  const auth = mock(); let attempts = 0;
  auth.signOut = async () => ({ error: ++attempts === 1 ? {} : null });
  const recovery = await openPasswordRecovery(auth, link);
  await assert.rejects(recovery.save("test-password-only", "test-password-only"), /sign-out failed/);
  await recovery.save("", "");
  assert.equal(auth.calls.filter(([name]) => name === "update").length, 1);
  assert.equal(attempts, 2);
});

test("normal SDK OTP recovery event succeeds after initialization, then URL is cleared", async () => {
  const auth = mock(); const order = [];
  const initialize = auth.initialize;
  auth.initialize = async () => { order.push("SDK initialize"); return initialize(); };
  const recovery = await openPasswordRecovery(auth, link, () => order.push("clear URL"));
  assert.deepEqual(order, ["SDK initialize", "clear URL"]);
  await recovery.save("test-password-only", "test-password-only");
  assert.equal(auth.calls[0][0], "update");
});

test("SIGNED_IN is rejected even with administrator, OTP claims and a recovery-shaped URL", async () => {
  const auth = mock({ event: "SIGNED_IN" });
  await assert.rejects(openPasswordRecovery(auth, link));
  assert.deepEqual(auth.calls, [["out", { scope: "local" }]]);
});

test("an initial stored session cannot enable recovery", async () => {
  const auth = mock({ event: "INITIAL_SESSION" });
  await assert.rejects(openPasswordRecovery(auth, link));
  assert.deepEqual(auth.calls, [["out", { scope: "local" }]]);
});

test("missing session, unverified user, invalid claims and identity mismatch are rejected", async () => {
  for (const options of [{ noSession: true }, { userError: true }, { claimsError: true }, { otherUser: true }]) {
    const auth = mock(options);
    await assert.rejects(openPasswordRecovery(auth, link));
    assert.deepEqual(auth.calls, [["out", { scope: "local" }]]);
  }
});

test("a refreshed or cleaned URL cannot reuse a prior recovery event", async () => {
  const auth = mock(); let initialized = false;
  auth.initialize = async () => { initialized = true; return { error: null }; };
  await assert.rejects(openPasswordRecovery(auth, "https://example.test/admin/reset-password"));
  assert.equal(initialized, false);
  assert.equal(auth.calls.length, 0);
});

test("server-side administrator role is checked again before updating the password", async () => {
  const auth = mock(); const recovery = await openPasswordRecovery(auth, link);
  auth.getUser = async () => ({ data: { user: { id: "test-admin", app_metadata: { role: "user" } } } });
  await assert.rejects(recovery.save("test-password-only", "test-password-only"));
  assert.deepEqual(auth.calls, [["out", { scope: "local" }]]);
});
