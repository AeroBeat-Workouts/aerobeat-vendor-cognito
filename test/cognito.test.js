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
const verify = createCognitoIdentityProvider({ region: "us-east-1", userPoolId: "us-east-1_test", clientId: "client", fetch: /** @type {any} */ (async () => new Response(JSON.stringify({ keys: [jwk] }))) });

suite("cognito identity provider");

test("a valid token becomes a namespaced identity", async () => {
  assert.deepEqual(await verify(sign({})), { identity: "cognito:s1", email: "a@b.c", emailVerified: true });
});

test("a tier claim in the token is ignored: AeroBeat owns tiers", async () => {
  const r = await verify(sign({ "custom:tier": "admin" }));
  assert.equal(/** @type {any} */ (r).tier, undefined);
});

test("tampered, foreign, expired, wrong-audience and access tokens are rejected", async () => {
  const [h, , s] = sign({}).split(".");
  assert.equal(await verify(`${h}.${b64({ iss: ISS, aud: "client", token_use: "id", sub: "x", exp: 9e9 })}.${s}`), null);
  assert.equal(await verify(sign({}, other)), null);
  assert.equal(await verify(sign({ exp: Math.floor(Date.now() / 1000) - 5 })), null);
  assert.equal(await verify(sign({ aud: "else" })), null);
  assert.equal(await verify(sign({ iss: "https://evil" })), null);
  assert.equal(await verify(sign({ token_use: "access" })), null);
  assert.equal(await verify("x.y.z"), null);
  assert.equal(await verify(undefined), null);
});
