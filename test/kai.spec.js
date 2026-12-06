import assert from "node:assert/strict";
import { test } from "node:test";
import { createKaiConsentAdapter } from "../src/kai.js";

const challengeId = "11111111-1111-4111-8111-111111111111";
const sessionId = "22222222-2222-4222-8222-222222222222";
const kuid = "33333333-3333-4333-8333-333333333333";
const otherId = "44444444-4444-4444-8444-444444444444";
const type = "CHALLENGE_PARENTAL_CONSENT";
// This is a SYNTHETIC product-configured name, not a reserved vendor permission.
const permission = "synthetic-private-account-data";
const binding = { status: "pending", challengeId, jurisdiction: "US-CA" };
const challenge = { challengeId, type };
const pass = { status: "PASS", sessionId, approverEmail: "parent@example.invalid" };
const session = {
  status: "ACTIVE", sessionId, kuid, jurisdiction: "US-CA", hasApproverEmail: true,
  permissions: [{ name: permission, enabled: true, managedBy: "GUARDIAN" }],
};
function setup(replies) {
  const calls = [];
  const adapter = createKaiConsentAdapter({
    apiKey: "synthetic-test-key", requiredPermissions: [permission],
    fetch: async (url, options) => {
      calls.push({ url: new URL(url), ...options });
      assert.ok(replies.length, "Unexpected HTTP call");
      const reply = replies.shift();
      if (reply instanceof Error) throw reply;
      const status = typeof reply.status === "number" ? reply.status : 200;
      return new Response(status === 304 || reply.empty ? null : JSON.stringify(reply.body ?? reply), { status });
    },
  });
  return { ...adapter, calls };
}
const verify = (replies, record = binding) => setup(replies).verifyCurrentGrant(record);
const protocol = { code: "KAI_PROTOCOL_ERROR" };

test("requires explicit transport, test key and configured permission names", () => {
  const config = { apiKey: "synthetic", fetch: async () => {}, requiredPermissions: [permission] };
  for (const override of [{ fetch: undefined }, { apiKey: "" }, { requiredPermissions: [] },
    { requiredPermissions: [permission, permission] }, { requiredPermissions: [""] }]) {
    assert.throws(() => createKaiConsentAdapter({ ...config, ...override }), TypeError);
  }
});

test("create sends only documented age/jurisdiction to the test host", async () => {
  const adapter = setup([{ status: "CHALLENGE", challenge: { ...challenge, url: "https://example.invalid/consent", oneTimePassword: "TEST01" } }]);
  assert.deepEqual(await adapter.createConsentRequest({ jurisdiction: "US-CA", age: 10, parentApproved: true }), {
    status: "pending", binding: { challengeId, jurisdiction: "US-CA" }, verificationUrl: "https://example.invalid/consent",
  });
  const call = adapter.calls[0];
  assert.equal(call.url.href, "https://game-api.test.k-id.com/api/v1/age-gate/check");
  assert.equal(call.method, "POST");
  assert.deepEqual(JSON.parse(call.body), { jurisdiction: "US-CA", age: 10 });
  assert.equal(call.headers.Authorization, "Bearer synthetic-test-key");
  assert.equal(call.redirect, "error");
  assert.equal(call.cache, "no-store");
});

test("invalid age/jurisdiction never calls HTTP", async () => {
  const adapter = setup([]);
  for (const input of [{ jurisdiction: "US", age: "10" }, { jurisdiction: "US", age: -1 },
    { jurisdiction: "US", age: 151 }, { jurisdiction: "", age: 10 }]) {
    await assert.rejects(adapter.createConsentRequest(input), TypeError);
  }
  assert.equal(adapter.calls.length, 0);
});

test("age gate PASS, prohibited and age assurance are not parental consent", async () => {
  for (const response of [{ status: "PASS", session }, { status: "PROHIBITED" },
    { status: "CHALLENGE", challenge: { ...challenge, type: "CHALLENGE_AGE_GATE_AGE_ASSURANCE" } }]) {
    assert.equal((await setup([response]).createConsentRequest({ jurisdiction: "US-CA", age: 10 })).status, "refused");
  }
  await assert.rejects(setup([{ status: "unknown" }]).createConsentRequest({ jurisdiction: "US", age: 10 }), protocol);
});

test("pending and in-progress provider challenges do not query a session", async () => {
  for (const status of ["PENDING", "IN_PROGRESS"]) {
    const adapter = setup([challenge, { status }]);
    assert.deepEqual(await adapter.verifyCurrentGrant(binding), { status: "pending" });
    assert.equal(adapter.calls.length, 2);
  }
});

test("refused challenge and missing challenge deny", async () => {
  assert.equal((await verify([challenge, { status: "FAIL" }])).status, "refused");
  assert.equal((await verify([{ status: 400, body: { error: "NOT_FOUND" } }])).status, "refused");
  assert.equal((await verify([challenge, { status: 400, body: { error: "NOT_FOUND" } }])).status, "refused");
});

test("local refused/revoked/expired cannot be revived by stale browser success", async () => {
  for (const status of ["refused", "revoked", "expired"]) {
    const adapter = setup([]);
    const result = await adapter.verifyCurrentGrant({ ...binding, status, parentApproved: true, browserStatus: "PASS", sessionId });
    assert.equal(result.status, status === "expired" ? "refused" : status);
    assert.equal(adapter.calls.length, 0);
  }
});

test("fresh parental PASS with current link and required permission grants private scope only", async () => {
  const adapter = setup([challenge, pass, { ...session, permissions: [...session.permissions, { name: "social-sharing", enabled: true }] }]);
  const result = await adapter.verifyCurrentGrant({ challengeId, jurisdiction: "US-CA" });
  assert.deepEqual(result, {
    ...binding, status: "approved", sessionId, kuid, scopes: ["private-account"],
    parentEvidence: { type, status: "PASS", hasApproverEmail: true },
  });
  assert.deepEqual(adapter.calls.map((c) => c.url.pathname), [
    "/api/v1/challenge/get", "/api/v1/challenge/get-status", "/api/v1/session/get",
  ]);
  for (const call of adapter.calls) {
    assert.equal(call.method, "GET");
    assert.equal(call.url.origin, "https://game-api.test.k-id.com");
    assert.equal(call.url.searchParams.has("etag"), false);
    assert.equal(call.cache, "no-store");
  }
  assert.equal(adapter.calls[0].url.searchParams.get("challengeId"), challengeId);
  assert.equal(adapter.calls[1].url.searchParams.get("challengeId"), challengeId);
  assert.equal(adapter.calls[2].url.searchParams.get("sessionId"), sessionId);
});

test("every valid recheck does a fresh read and detects deleted/revoked session", async () => {
  const adapter = setup([challenge, pass, session, challenge, pass, { status: 400, body: { error: "NOT_FOUND" } }]);
  const first = await adapter.verifyCurrentGrant(binding);
  assert.equal((await adapter.verifyCurrentGrant(first)).status, "revoked");
  assert.equal(adapter.calls.filter((c) => c.url.pathname.endsWith("/session/get")).length, 2);
});

test("parent unlink or missing child identifier revokes despite historical PASS/email", async () => {
  for (const override of [{ hasApproverEmail: false }, { hasApproverEmail: undefined }, { kuid: undefined }]) {
    assert.equal((await verify([challenge, pass, { ...session, ...override }])).status, "revoked");
  }
});

test("disabled or absent configured permission refuses a private account", async () => {
  for (const permissions of [[], [{ name: permission, enabled: false }], [{ name: permission, enabled: "true" }]]) {
    assert.equal((await verify([challenge, pass, { ...session, permissions }])).status, "refused");
  }
});

test("wrong challenge type/id and session/jurisdiction/child mismatches fail closed", async () => {
  await assert.rejects(verify([{ ...challenge, challengeId: otherId }]), protocol);
  await assert.rejects(verify([{ ...challenge, type: "CHALLENGE_PARENT_INVITE" }]), protocol);
  await assert.rejects(verify([challenge, pass], { ...binding, sessionId: otherId }), protocol);
  for (const override of [{ sessionId: otherId }, { jurisdiction: "CA" }]) {
    await assert.rejects(verify([challenge, pass, { ...session, ...override }]), protocol);
  }
  await assert.rejects(verify([challenge, pass, session], { ...binding, kuid: otherId }), protocol);
});

test("invalid bindings and a browser-only return do not call HTTP", async () => {
  for (const record of [{ status: "PASS", sessionId, parentApproved: true },
    { ...binding, challengeId: "" }, { ...binding, status: "approved" }, { ...binding, status: "unknown" }]) {
    const adapter = setup([]);
    await assert.rejects(adapter.verifyCurrentGrant(record), TypeError);
    assert.equal(adapter.calls.length, 0);
  }
});

test("unknown/malformed responses never create a grant", async () => {
  for (const outcome of [{ status: "unknown" }, { status: "PASS" }]) {
    await assert.rejects(verify([challenge, outcome]), protocol);
  }
  for (const override of [{ status: "REVOKED" }, { permissions: undefined }]) {
    await assert.rejects(verify([challenge, pass, { ...session, ...override }]), protocol);
  }
  await assert.rejects(verify([{ status: 304 }]), protocol);
});

test("verified expected adult matches actual provider approver without returning either email", async () => {
  const adapter = setup([challenge, pass, session]);
  const result = await adapter.verifyCurrentGrant(binding, { expectedApproverEmail: "parent@example.invalid" });
  assert.equal(result.status, "approved");
  assert.equal(result.parentIdentityMatched, true);
  assert.equal(JSON.stringify(result).includes("parent@example.invalid"), false);
  assert.equal(JSON.stringify(adapter.calls).includes("parent@example.invalid"), false);
  assert.deepEqual(result.parentEvidence, { type, status: "PASS", hasApproverEmail: true });
});

test("missing or different provider approver cannot authorize the prebound managing adult", async () => {
  for (const approverEmail of [undefined, null, "", "different@example.invalid", "Parent@example.invalid"]) {
    const adapter = setup([challenge, { ...pass, approverEmail }]);
    const result = await adapter.verifyCurrentGrant(binding, { expectedApproverEmail: "parent@example.invalid" });
    assert.deepEqual(result, { status: "refused", reason: "parent-identity-mismatch" });
    assert.equal(adapter.calls.length, 2);
    assert.equal(result.parentIdentityMatched, undefined);
  }
});

test("matching email alone is not enough without a current linked session", async () => {
  for (const reply of [{ ...session, hasApproverEmail: false },
    { status: 400, body: { error: "NOT_FOUND" } }, { ...session, permissions: [] }]) {
    const adapter = setup([challenge, pass, reply]);
    const result = await adapter.verifyCurrentGrant(binding, { expectedApproverEmail: "parent@example.invalid" });
    assert.notEqual(result.status, "approved");
    assert.equal(result.parentIdentityMatched, undefined);
  }
});

test("pending challenges and absent expectation never manufacture identity-matched proof", async () => {
  const adapter = setup([challenge, { status: "PENDING" }]);
  assert.deepEqual(await adapter.verifyCurrentGrant(binding, { expectedApproverEmail: "parent@example.invalid" }), { status: "pending" });
  const grant = await setup([challenge, pass, session]).verifyCurrentGrant(binding);
  assert.equal(grant.status, "approved");
  assert.equal(grant.parentIdentityMatched, undefined);
});

test("empty or nonstring expected identity fails before transport", async () => {
  for (const expectedApproverEmail of [null, "", "   ", true, {}]) {
    const adapter = setup([]);
    await assert.rejects(adapter.verifyCurrentGrant(binding, { expectedApproverEmail }), TypeError);
    assert.equal(adapter.calls.length, 0);
  }
});

test("erasure posts documented hardDelete to only the stored product session", async () => {
  const adapter = setup([{ status: 200, empty: true }]);
  assert.deepEqual(await adapter.deleteConsentData({ ...binding, status: "revoked", sessionId, kuid }), {
    deleted: true, scope: "session-and-embedded-consent",
  });
  assert.equal(adapter.calls.length, 1);
  const call = adapter.calls[0];
  assert.equal(call.url.href, "https://game-api.test.k-id.com/api/v1/session/delete");
  assert.equal(call.method, "POST");
  assert.deepEqual(JSON.parse(call.body), { sessionId, hardDelete: true });
  assert.equal(call.headers.Authorization, "Bearer synthetic-test-key");
  assert.equal(call.redirect, "error");
  assert.equal(call.cache, "no-store");
});

test("cleanup resolves late approval using stored challenge and does not require gameplay consent", async () => {
  const adapter = setup([pass, { status: 200, empty: true }]);
  assert.equal((await adapter.deleteConsentData({ ...binding, status: "expired" })).deleted, true);
  assert.equal(adapter.calls[0].url.pathname, "/api/v1/challenge/get-status");
  assert.equal(adapter.calls[0].url.searchParams.get("challengeId"), challengeId);
  assert.deepEqual(JSON.parse(adapter.calls[1].body), { sessionId, hardDelete: true });
});

test("repeated missing session is idempotent but never falsely attests physical erasure", async () => {
  const missing = { status: 400, body: { error: "NOT_FOUND" } };
  const adapter = setup([missing, missing]);
  const expected = { deleted: false, reason: "session-not-found-erasure-unconfirmed" };
  assert.deepEqual(await adapter.deleteConsentData({ sessionId }), expected);
  assert.deepEqual(await adapter.deleteConsentData({ sessionId }), expected);
  assert.equal(adapter.calls.length, 2);
  for (const call of adapter.calls) assert.equal(JSON.parse(call.body).hardDelete, true);
});

test("pending/refused/missing challenges and KUID-only data do not fabricate erasure", async () => {
  for (const status of ["PENDING", "IN_PROGRESS", "FAIL"]) {
    const adapter = setup([{ status }]);
    assert.deepEqual(await adapter.deleteConsentData(binding), { deleted: false, reason: "challenge-data-erasure-unsupported" });
    assert.equal(adapter.calls.length, 1);
  }
  assert.deepEqual(await setup([{ status: 400, body: { error: "NOT_FOUND" } }]).deleteConsentData(binding), {
    deleted: false, reason: "challenge-not-found-erasure-unconfirmed",
  });
  const adapter = setup([]);
  assert.deepEqual(await adapter.deleteConsentData({ kuid }), { deleted: false, reason: "session-id-unavailable" });
  assert.equal(adapter.calls.length, 0);
});

test("malformed erasure bindings and challenge replies never issue a delete", async () => {
  for (const record of [undefined, null, "session", { sessionId: "bad" },
    { challengeId: "bad" }, { sessionId, kuid: "bad" }]) {
    const adapter = setup([]);
    await assert.rejects(adapter.deleteConsentData(record), TypeError);
    assert.equal(adapter.calls.length, 0);
  }
  for (const outcome of [{ status: "PASS" }, { status: "unknown", sessionId }]) {
    const adapter = setup([outcome]);
    await assert.rejects(adapter.deleteConsentData(binding), protocol);
    assert.equal(adapter.calls.length, 1);
  }
});

test("disabled hard delete, dependencies, auth, rate and network errors are not successes", async () => {
  for (const [status, error] of [[400, "FEATURE_DISABLED"], [400, "ESSENTIAL_DEPENDENTS_EXIST"],
    [401, "UNAUTHORIZED"], [429, "RATE_LIMITED"], [500, "INTERNAL_ERROR"]]) {
    await assert.rejects(setup([{ status, body: { error } }]).deleteConsentData({ sessionId }), {
      code: "KAI_HTTP_ERROR", status,
    });
  }
  await assert.rejects(setup([new Error("synthetic network failure")]).deleteConsentData({ sessionId }), /synthetic network failure/);
});

test("only documented empty HTTP200 hard-delete result confirms session erasure", async () => {
  for (const reply of [{ status: 200, body: {} }, { status: 200, body: { deleted: true } },
    { status: 202, body: { deleted: true } }]) {
    await assert.rejects(setup([reply]).deleteConsentData({ sessionId }), protocol);
  }
  await assert.rejects(setup([{ status: 204, empty: true }]).deleteConsentData({ sessionId }));
});

test("transport, rate-limit and auth failures propagate; never cached success", async () => {
  await assert.rejects(verify([new Error("offline transport failed")]), /offline transport failed/);
  for (const status of [401, 429, 500]) {
    await assert.rejects(verify([{ status, body: { error: "synthetic" } }]), { code: "KAI_HTTP_ERROR", status });
  }
});
