import assert from "node:assert/strict";
import { test } from "node:test";
import { createKaiClient, KAI_TEST_API_BASE, KAI_TEST_FAPI_BASE, KAI_TEST_CONFIGURATION } from "@aerobeat/vendor-cognito/kai-client";

// Entirely synthetic. No environment/real key is read by this file or the client.
const key = "synthetic-server-key-not-a-credential";
const token = "opaque-synthetic-claim";
const sessionId = "11111111-1111-4111-8111-111111111111";
const challengeId = "22222222-2222-4222-8222-222222222222";
const otherId = "33333333-3333-4333-8333-333333333333";
const parentalType = "CHALLENGE_PARENTAL_CONSENT";
const active = {
  sessionId, status: "ACTIVE", jurisdiction: "US-CA", managedBy: "GUARDIAN", hasApproverEmail: true,
  dateOfBirth: "2016-03-01", ageStatus: "DIGITAL_MINOR", ageCategory: "child",
  permissions: [{ name: "multiplayer", enabled: false, managedBy: "GUARDIAN" }],
  ageVerification: { verifiedAge: 10, verifiedAt: "2026-12-05T00:00:00Z" },
};
function setup(replies) {
  const calls = [];
  const client = createKaiClient({ apiKey: key, fetch: async (url, options) => {
    calls.push({ url: new URL(url), ...options });
    assert.ok(replies.length, "Unexpected retry or additional operation");
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    if (reply.response) return reply.response;
    return new Response(reply.empty ? null : (reply.raw ?? JSON.stringify(reply.body)), { status: reply.http ?? 200 });
  } });
  return { client, calls };
}
const protocol = { code: "KAI_PROTOCOL_ERROR" };

test("constructor needs explicit transport/key and public configuration contains no secret", () => {
  for (const options of [{ apiKey: key }, { fetch: async () => {} }, { apiKey: "", fetch: async () => {} }]) {
    assert.throws(() => createKaiClient(options), TypeError);
  }
  assert.deepEqual(KAI_TEST_CONFIGURATION, {
    apiBaseUrl: "https://kai-api.test.k-id.com/api/v1", sdkBaseUrl: "https://kai-api.test.k-id.com/fapi/v1",
  });
  assert.equal(KAI_TEST_API_BASE, KAI_TEST_CONFIGURATION.apiBaseUrl);
  assert.equal(KAI_TEST_FAPI_BASE, KAI_TEST_CONFIGURATION.sdkBaseUrl);
  const { client } = setup([]);
  assert.equal(Object.isFrozen(client.publicConfiguration), true);
  assert.equal(JSON.stringify(client).includes(key), false);
  assert.equal(client.apiKey, undefined);
});

test("claim session exchanges opaque token once with exact body and server bearer", async () => {
  const response = { type: "session", status: "PASS", sessionId };
  const { client, calls } = setup([{ body: response }]);
  assert.deepEqual(await client.claim(token), response);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.href, `${KAI_TEST_API_BASE}/client/claim`);
  assert.equal(calls[0].method, "POST");
  assert.deepEqual(JSON.parse(calls[0].body), { claimToken: token });
  assert.deepEqual(calls[0].headers, { Authorization: `Bearer ${key}`, "Content-Type": "application/json" });
});

test("claim challenge preserves authoritative pending/refused status and IDs without product decisions", async () => {
  for (const status of ["PENDING", "IN_PROGRESS", "FAIL"]) {
    const body = { type: "challenge", status, challengeId };
    const { client, calls } = setup([{ body }]);
    assert.deepEqual(await client.claim(token), body);
    assert.equal(calls.length, 1);
  }
  const body = { type: "challenge", status: "PASS", sessionId, challengeId };
  assert.deepEqual(await setup([{ body }]).client.claim(token), body);
});

test("invalid claim payloads cannot supply trusted IDs", async () => {
  for (const body of [null, [], {}, { type: "session", status: "PASS" },
    { type: "session", status: "PENDING", sessionId }, { type: "session", status: "PASS", sessionId: "browser-id" },
    { type: "challenge", status: "PENDING" }, { type: "challenge", status: "PASS", challengeId },
    { type: "challenge", status: "approved", challengeId }, { type: "unknown", status: "PASS", sessionId }]) {
    await assert.rejects(setup([{ body }]).client.claim(token), protocol);
  }
});

test("client callback objects/status are never treated as claim-token or session authority", async () => {
  const { client, calls } = setup([]);
  for (const value of [undefined, "", {}, { status: "PASS", sessionId }]) {
    await assert.rejects(client.claim(value), TypeError);
  }
  for (const value of [undefined, "", "browser-id", { sessionId, status: "ACTIVE" }]) {
    await assert.rejects(client.getSession(value), TypeError);
    await assert.rejects(client.getChallengeStatus(value), TypeError);
    await assert.rejects(client.deleteSession(value), TypeError);
  }
  assert.equal(calls.length, 0);
});

test("one challenge check returns raw PASS identity/type or pending/refusal, never polls", async () => {
  for (const status of ["PASS", "FAIL", "PENDING", "IN_PROGRESS"]) {
    const body = { status, type: parentalType, ...(status === "PASS" ? { sessionId, approverEmail: "adult@example.invalid" } : {}) };
    const { client, calls } = setup([{ body }]);
    assert.deepEqual(await client.getChallengeStatus(challengeId), body);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url.href, `${KAI_TEST_API_BASE}/challenge/get-status?challengeId=${challengeId}`);
    assert.equal(calls[0].method, "GET");
    assert.equal(calls[0].body, undefined);
  }
});

test("challenge unknown status, missing type, invalid/mismatched IDs fail closed", async () => {
  for (const body of [{ status: "approved", type: parentalType }, { status: "PENDING" },
    { status: "PASS", type: parentalType }, { status: "PASS", type: parentalType, sessionId: "bad" },
    { status: "PENDING", type: parentalType, challengeId: otherId },
    { status: "PENDING", type: parentalType, expiresAt: "not-a-date" }]) {
    await assert.rejects(setup([{ body }]).client.getChallengeStatus(challengeId), protocol);
  }
});

test("session get returns fresh current age/permissions without any feature or account decision", async () => {
  const { client, calls } = setup([{ body: active }, { body: { ...active, permissions: [] } }]);
  assert.deepEqual(await client.getSession(sessionId), active);
  assert.deepEqual((await client.getSession(sessionId)).permissions, []);
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.url.href, `${KAI_TEST_API_BASE}/session/get?sessionId=${sessionId}`);
    assert.equal(call.method, "GET");
    assert.equal(call.url.searchParams.has("etag"), false);
  }
  assert.equal(client.requiredPermissions, undefined);
  assert.equal(client.createAthlete, undefined);
});

test("session preserves nullable optional allowances from the real TEST response", async () => {
  for (const allowances of [null, []]) {
    const body = { ...active, permissions: [], allowances };
    const { client, calls } = setup([{ body }]);
    assert.deepEqual(await client.getSession(sessionId), body);
    assert.equal(calls.length, 1);
  }
  for (const allowances of [false, 1, "none", {}]) {
    await assert.rejects(setup([{ body: { ...active, allowances } }]).client.getSession(sessionId), protocol);
  }
});

test("session optional age omission stays raw; malformed types or foreign session fail", async () => {
  const minimal = { sessionId, status: "ACTIVE", jurisdiction: "US", permissions: [] };
  assert.deepEqual(await setup([{ body: minimal }]).client.getSession(sessionId), minimal);
  for (const override of [{ sessionId: otherId }, { status: "REVOKED" }, { permissions: undefined },
    { jurisdiction: "" }, { hasApproverEmail: "true" }, { ageVerification: { verifiedAge: "18" } },
    { permissions: [{ name: "multiplayer", enabled: "true", managedBy: "GUARDIAN" }] },
    { permissions: [{ name: "multiplayer", enabled: true, managedBy: "unknown" }] }]) {
    await assert.rejects(setup([{ body: { ...active, ...override } }]).client.getSession(sessionId), protocol);
  }
});

test("documented not-found representation handles revoked/missing without inventing REVOKED wire status", async () => {
  for (const operation of ["getSession", "getChallengeStatus", "deleteSession"]) {
    const { client, calls } = setup([{ http: 400, body: { error: "NOT_FOUND", errorMessage: "Session not found" } }]);
    assert.equal(await client[operation](operation === "getChallengeStatus" ? challengeId : sessionId), null);
    assert.equal(calls.length, 1);
  }
});

test("delete sends documented hardDelete and confirms only empty HTTP200, never revocation/not-found", async () => {
  const { client, calls } = setup([{ empty: true }]);
  assert.deepEqual(await client.deleteSession(sessionId), { deleted: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.href, `${KAI_TEST_API_BASE}/session/delete`);
  assert.deepEqual(JSON.parse(calls[0].body), { sessionId, hardDelete: true });
  for (const reply of [{ body: { deleted: true } }, { body: {} }, { http: 202, body: {} }, { http: 204, empty: true }]) {
    await assert.rejects(setup([reply]).client.deleteSession(sessionId));
  }
});

test("every operation fixes new host with redirect/cache guards and no alternate-host fallback", async () => {
  const { client, calls } = setup([
    { body: { type: "session", status: "PASS", sessionId } },
    { body: { status: "PENDING", type: parentalType } }, { body: active }, { empty: true },
  ]);
  await client.claim(token);
  await client.getChallengeStatus(challengeId);
  await client.getSession(sessionId);
  await client.deleteSession(sessionId);
  assert.equal(calls.length, 4);
  for (const call of calls) {
    assert.equal(call.url.origin, "https://kai-api.test.k-id.com");
    assert.equal(call.url.pathname.startsWith("/api/v1/"), true);
    assert.equal(call.redirect, "error");
    assert.equal(call.cache, "no-store");
    assert.equal(call.headers.Authorization, `Bearer ${key}`);
  }
});

test("provider errors never retry or disclose messages, tokens or keys", async () => {
  for (const [http, code] of [[400, "CLAIM_TOKEN_INVALID"], [400, "CLAIM_TOKEN_CLAIMED"],
    [400, "FEATURE_DISABLED"], [401, "UNAUTHORIZED"], [429, "RATE_LIMITED"], [500, "INTERNAL_ERROR"]]) {
    const { client, calls } = setup([{ http, body: { error: code, errorMessage: `${key} ${token}` } }]);
    await assert.rejects(client.claim(token), (error) => {
      assert.equal(error.code, "KAI_HTTP_ERROR");
      assert.equal(error.status, http);
      assert.equal(`${error.stack}${JSON.stringify(error)}`.includes(key), false);
      assert.equal(`${error.stack}${JSON.stringify(error)}`.includes(token), false);
      return true;
    });
    assert.equal(calls.length, 1);
  }
});

test("network/invalid JSON/body errors are bounded and do not leak transport material", async () => {
  for (const reply of [new Error(`${key} ${token}`), { raw: "not-json" },
    { response: { status: 200, json: async () => { throw new Error(key); } } }]) {
    const { client, calls } = setup([reply]);
    await assert.rejects(client.claim(token), (error) => {
      assert.equal(["KAI_TRANSPORT_ERROR", "KAI_PROTOCOL_ERROR"].includes(error.code), true);
      assert.equal(error.stack.includes(key), false);
      assert.equal(error.stack.includes(token), false);
      return true;
    });
    assert.equal(calls.length, 1);
  }
  await assert.rejects(setup([{ response: { status: 200, text: async () => { throw new Error(key); } } }]).client.deleteSession(sessionId), protocol);
});
