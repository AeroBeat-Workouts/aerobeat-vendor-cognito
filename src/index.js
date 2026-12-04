// @ts-check
// Amazon Cognito sign-in for AeroBeat: verifies Cognito ID tokens.
//
// Implements the service's IdentityProvider seam: a bearer token in, a verified
// identity out ("cognito:<sub>"), or null. Nothing about tiers or AeroBeat accounts
// lives here; AeroBeat maps the identity to its own athlete record.
//
// JWT verification is local (RS256 against the pool's cached public keys), checking
// issuer, audience (the game's app client), token_use=id and expiry. Every verified
// token then requires an uncached live Cognito user lookup through getUser.

import { createPublicKey, createVerify } from "node:crypto";

/**
 * @param {{region: string, userPoolId: string, clientId: string | string[], getUser: (usernameOrSub: string) => Promise<{Enabled?: boolean, UserAttributes?: Array<{Name?: string, Value?: string}>} | null | undefined>, fetch?: typeof globalThis.fetch, now?: () => number}} o
 * @returns {(token: string | undefined) => Promise<{identity: string, email?: string, emailVerified: boolean} | null>}
 */
export function createCognitoIdentityProvider({ region, userPoolId, clientId, getUser, fetch = globalThis.fetch, now = Date.now }) {
  if (typeof getUser !== "function") throw new TypeError("getUser must be a function");
  const issuer = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;
  /** @type {Map<string, import("node:crypto").KeyObject>} */
  let keys = new Map();
  let fetchedAt = 0;

  /** @param {string} kid */
  async function keyFor(kid) {
    if (!keys.has(kid) && now() - fetchedAt > 60_000) {
      const res = await fetch(`${issuer}/.well-known/jwks.json`);
      if (!res.ok) throw Object.assign(new Error(`cannot load sign-in keys (${res.status})`), { code: "internal" });
      const { keys: list } = /** @type {{keys: Array<Record<string, string>>}} */ (await res.json());
      keys = new Map(list.map((k) => [k.kid, createPublicKey({ key: /** @type {any} */ (k), format: "jwk" })]));
      fetchedAt = now();
    }
    return keys.get(kid) ?? null;
  }

  return async function verify(token) {
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    /** @type {any} */ let header; /** @type {any} */ let claims;
    try {
      header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
      claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    } catch {
      return null;
    }
    if (header.alg !== "RS256" || typeof header.kid !== "string") return null;
    const key = await keyFor(header.kid);
    if (!key) return null;
    const ok = createVerify("RSA-SHA256").update(`${parts[0]}.${parts[1]}`).verify(key, Buffer.from(parts[2], "base64url"));
    if (!ok) return null;
    const clients = Array.isArray(clientId) ? clientId : [clientId];
    if (claims.iss !== issuer || !clients.includes(claims.aud) || claims.token_use !== "id") return null;
    if (typeof claims.exp !== "number" || claims.exp * 1000 <= now()) return null;
    if (typeof claims.sub !== "string" || !claims.sub) return null;
    const usernameOrSub = typeof claims["cognito:username"] === "string" && claims["cognito:username"]
      ? claims["cognito:username"] : claims.sub;
    let user;
    try {
      user = await getUser(usernameOrSub);
    } catch (error) {
      if (/** @type {{name?: string} | null} */ (error)?.name === "UserNotFoundException") return null;
      throw error;
    }
    if (user?.Enabled !== true || !Array.isArray(user.UserAttributes) ||
        !user.UserAttributes.some((attribute) => attribute?.Name === "sub" && attribute.Value === claims.sub)) return null;
    return {
      identity: `cognito:${claims.sub}`,
      ...(typeof claims.email === "string" ? { email: claims.email } : {}),
      // Federated (Google) sign-ins arrive with verified emails from the provider.
      emailVerified: claims.email_verified === true || claims.email_verified === "true" || Array.isArray(claims.identities),
    };
  };
}
