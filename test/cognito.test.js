// @ts-check
import assert from "node:assert/strict";
import { suite, test } from "../scripts/run-tests.js";
import { generateKeyPairSync, createSign } from "node:crypto";
import { createCognitoIdentityProvider } from "../src/index.js";

const ISS = "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_test";
const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const other = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function sign(claims, key = privateKey) {
  const head = b64({ alg: "RS256", kid: "k1" });
  const body = b64({ iss: ISS, aud: "client", token_use: "id", sub: "s1", exp: Math.floor(Date.now() / 1000) + 600, email: "a@b.c", email_verified: true, ...claims });
  return `${head}.${body}.${createSign("RSA-SHA256").update(`${head}.${body}`).sign(key).toString("base64url")}`;
}
const enabledUser = (sub) => ({ Enabled: true, UserAttributes: [{ Name: "sub", Value: sub }] });
const options = {
  region: "us-east-1", userPoolId: "us-east-1_test", clientId: "client",
  getUser: async (sub) => enabledUser(sub),
  fetch: /** @type {any} */ (async () => new Response(JSON.stringify({ keys: [jwk] }))),
};
const verify = createCognitoIdentityProvider(options);

suite("cognito identity provider");

test("a valid token becomes a namespaced identity", async () => {
  assert.deepEqual(await verify(sign({})), { identity: "cognito:s1", email: "a@b.c", emailVerified: true });
});

test("a tier claim in the token is ignored: AeroBeat owns tiers", async () => {
  const r = await verify(sign({ "custom:tier": "admin" }));
  assert.equal(/** @type {any} */ (r).tier, undefined);
});

test("tampered, foreign, expired, wrong-audience and access tokens are rejected without user lookup", async () => {
  let calls = 0;
  const reject = createCognitoIdentityProvider({ ...options, getUser: async (sub) => {
    calls += 1;
    return enabledUser(sub);
  } });
  const [h, , s] = sign({}).split(".");
  assert.equal(await reject(`${h}.${b64({ iss: ISS, aud: "client", token_use: "id", sub: "x", exp: 9e9 })}.${s}`), null);
  assert.equal(await reject(sign({}, other)), null);
  assert.equal(await reject(sign({ exp: Math.floor(Date.now() / 1000) - 5 })), null);
  assert.equal(await reject(sign({ aud: "else" })), null);
  assert.equal(await reject(sign({ iss: "https://evil" })), null);
  assert.equal(await reject(sign({ token_use: "access" })), null);
  assert.equal(await reject("x.y.z"), null);
  assert.equal(await reject(undefined), null);
  assert.equal(await reject("not-a-jwt"), null);
  assert.equal(await reject(sign({ sub: "" })), null);
  assert.equal(await reject(sign({ sub: undefined })), null);
  assert.equal(await reject(sign({ exp: "9999999999" })), null);
  const [, body, signature] = sign({}).split(".");
  assert.equal(await reject(`${b64({ alg: "HS256", kid: "k1" })}.${body}.${signature}`), null);
  assert.equal(await reject(`${b64({ alg: "RS256", kid: "unknown" })}.${body}.${signature}`), null);
  assert.equal(calls, 0);
});

test("construction requires a getUser function", async () => {
  const { getUser, ...unwired } = options;
  assert.throws(() => createCognitoIdentityProvider(/** @type {any} */ (unwired)), TypeError);
  for (const value of [null, true, "lookup", {}]) {
    assert.throws(() => createCognitoIdentityProvider(/** @type {any} */ ({ ...options, getUser: value })), TypeError);
  }
});

test("lookup receives the verified subject and accepts raw enabled Cognito user", async () => {
  const subjects = [];
  const live = createCognitoIdentityProvider({ ...options, getUser: async (sub) => {
    subjects.push(sub);
    return { Enabled: true, UserAttributes: [{ Name: "email", Value: "other@example.com" }, { Name: "sub", Value: sub }] };
  } });
  assert.deepEqual(await live(sign({ sub: "verified-sub" })), { identity: "cognito:verified-sub", email: "a@b.c", emailVerified: true });
  assert.deepEqual(subjects, ["verified-sub"]);
});

test("signed Google username is used for lookup while identity and matching stay bound to sub", async () => {
  const usernames = [];
  let responseSub = "s1";
  const live = createCognitoIdentityProvider({ ...options, getUser: async (usernameOrSub) => {
    usernames.push(usernameOrSub);
    return enabledUser(responseSub);
  } });
  const token = sign({ "cognito:username": "Google_fixture", identities: [{ providerName: "Google" }] });
  assert.deepEqual(await live(token), { identity: "cognito:s1", email: "a@b.c", emailVerified: true });
  responseSub = "Google_fixture";
  assert.equal(await live(token), null);
  assert.deepEqual(usernames, ["Google_fixture", "Google_fixture"]);
});

test("empty or non-string Cognito usernames fall back to the signed subject", async () => {
  const lookups = [];
  const live = createCognitoIdentityProvider({ ...options, getUser: async (usernameOrSub) => {
    lookups.push(usernameOrSub);
    return enabledUser("s1");
  } });
  for (const username of ["", null, 123, false]) {
    assert.equal((await live(sign({ "cognito:username": username })))?.identity, "cognito:s1");
  }
  assert.deepEqual(lookups, ["s1", "s1", "s1", "s1"]);
});

test("disabled, missing and mismatched user records cannot authenticate", async () => {
  const records = [
    null, undefined, {},
    { ...enabledUser("s1"), Enabled: false },
    { ...enabledUser("s1"), Enabled: "true" },
    { UserAttributes: [{ Name: "sub", Value: "s1" }] },
    { Enabled: true },
    { Enabled: true, UserAttributes: [] },
    { Enabled: true, UserAttributes: [{ Name: "email", Value: "s1" }] },
    { Enabled: true, UserAttributes: [{ Name: "sub" }] },
    enabledUser("different-sub"),
  ];
  for (const record of records) {
    const live = createCognitoIdentityProvider({ ...options, getUser: async () => /** @type {any} */ (record) });
    assert.equal(await live(sign({})), null, JSON.stringify(record));
  }
});

test("UserNotFoundException returns null", async () => {
  const live = createCognitoIdentityProvider({ ...options, getUser: async () => {
    throw Object.assign(new Error("deleted"), { name: "UserNotFoundException" });
  } });
  assert.equal(await live(sign({})), null);
});

test("other provider failures propagate without an identity", async () => {
  for (const name of ["AccessDeniedException", "TooManyRequestsException", "InternalErrorException", "Error"]) {
    const error = Object.assign(new Error("lookup failed"), { name });
    const live = createCognitoIdentityProvider({ ...options, getUser: async () => { throw error; } });
    await assert.rejects(() => live(sign({})), (actual) => actual === error);
  }
});

test("same valid JWT is looked up every time while JWKS remains cached", async () => {
  let lookups = 0;
  let keyFetches = 0;
  const live = createCognitoIdentityProvider({ ...options,
    fetch: /** @type {any} */ (async () => {
      keyFetches += 1;
      return new Response(JSON.stringify({ keys: [jwk] }));
    }),
    getUser: async (sub) => {
      lookups += 1;
      if (lookups <= 2) return enabledUser(sub);
      throw Object.assign(new Error("deleted"), { name: "UserNotFoundException" });
    },
  });
  const token = sign({});
  assert.equal((await live(token))?.identity, "cognito:s1");
  assert.equal((await live(token))?.identity, "cognito:s1");
  assert.equal(await live(token), null);
  assert.equal(lookups, 3);
  assert.equal(keyFetches, 1);
});
