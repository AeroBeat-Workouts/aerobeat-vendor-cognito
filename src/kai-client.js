// Raw Kai TEST transport. Product decisions belong to the injected service manager.
export const KAI_TEST_API_BASE = "https://kai-api.test.k-id.com/api/v1";
export const KAI_TEST_FAPI_BASE = "https://kai-api.test.k-id.com/fapi/v1";
export const KAI_TEST_CONFIGURATION = Object.freeze({
  apiBaseUrl: KAI_TEST_API_BASE,
  sdkBaseUrl: KAI_TEST_FAPI_BASE,
});

const text = (value) => typeof value === "string" && value.trim().length > 0;
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const uuid = (value) => typeof value === "string" && /^[a-z0-9]{8}-(?:[a-z0-9]{4}-){3}[a-z0-9]{12}$/i.test(value);
const statuses = new Set(["PASS", "FAIL", "PENDING", "IN_PROGRESS"]);
function invalid() {
  const error = new Error("Invalid Kai response");
  error.code = "KAI_PROTOCOL_ERROR";
  return error;
}
function identifier(value) {
  if (!uuid(value)) throw new TypeError("Kai operation requires a provider UUID");
  return value;
}
function responseIds(data) {
  return ["sessionId", "challengeId"].every((key) => data[key] === undefined || uuid(data[key]));
}
function challenge(data) {
  return object(data) && statuses.has(data.status) && text(data.type) && responseIds(data) &&
    (data.status !== "PASS" || uuid(data.sessionId)) &&
    (data.approverEmail === undefined || text(data.approverEmail)) &&
    (data.failureReason === undefined || text(data.failureReason)) &&
    (data.expiresAt === undefined || (text(data.expiresAt) && Number.isFinite(Date.parse(data.expiresAt))));
}
function session(data, requestedId) {
  return object(data) && data.sessionId === requestedId && data.status === "ACTIVE" &&
    typeof data.jurisdiction === "string" && /^[a-z]{2}(?:-[a-z0-9]{1,3})?$/i.test(data.jurisdiction) &&
    Array.isArray(data.permissions) && data.permissions.every((p) => object(p) && text(p.name) &&
      typeof p.enabled === "boolean" && ["PLAYER", "GUARDIAN", "PROHIBITED"].includes(p.managedBy)) &&
    (data.kuid === undefined || text(data.kuid)) &&
    (data.hasApproverEmail === undefined || typeof data.hasApproverEmail === "boolean") &&
    (data.managedBy === undefined || ["PLAYER", "GUARDIAN"].includes(data.managedBy)) &&
    ["ageStatus", "ageCategory", "dateOfBirth", "etag"].every((key) => data[key] === undefined || text(data[key])) &&
    (data.allowances === undefined || data.allowances === null || Array.isArray(data.allowances)) &&
    (data.requiredDataProcessingConsentFor === undefined ||
      (Array.isArray(data.requiredDataProcessingConsentFor) && data.requiredDataProcessingConsentFor.every(text))) &&
    (data.ageVerification === undefined || data.ageVerification === null ||
      (object(data.ageVerification) && (data.ageVerification.verifiedAge === undefined ||
        (Number.isInteger(data.ageVerification.verifiedAge) && data.ageVerification.verifiedAge >= 0)) &&
        (data.ageVerification.verifiedAt === undefined ||
          (text(data.ageVerification.verifiedAt) && Number.isFinite(Date.parse(data.ageVerification.verifiedAt))))));
}

/** Explicit server-only API key and fetch; never reads process.env or a browser. */
export function createKaiClient({ apiKey, fetch }) {
  if (!text(apiKey) || typeof fetch !== "function") throw new TypeError("Kai requires a server API key and injected fetch");

  async function request(path, { body, query, empty = false, missing = false } = {}) {
    const url = new URL(`${KAI_TEST_API_BASE}${path}`);
    for (const [name, value] of Object.entries(query ?? {})) url.searchParams.set(name, value);
    let response;
    try {
      response = await fetch(url.href, {
        method: body ? "POST" : "GET",
        headers: { Authorization: `Bearer ${apiKey}`, ...(body ? { "Content-Type": "application/json" } : {}) },
        redirect: "error", cache: "no-store",
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    } catch {
      // Transport messages may contain request headers or a single-use token.
      const error = new Error("Kai transport failed");
      error.code = "KAI_TRANSPORT_ERROR";
      throw error;
    }
    if (response.status === 200 && empty) {
      let body;
      try { body = await response.text(); } catch { throw invalid(); }
      if (body.trim() !== "") throw invalid();
      return { deleted: true };
    }
    let data;
    try { data = await response.json(); } catch { throw invalid(); }
    if (!object(data)) throw invalid();
    if (response.status !== 200) {
      if (missing && response.status === 400 && data.error === "NOT_FOUND") return null;
      const error = new Error(`Kai request failed (HTTP ${response.status})`);
      error.code = "KAI_HTTP_ERROR";
      error.status = response.status;
      // Do not propagate arbitrary vendor messages or echoed request material.
      if (["NOT_FOUND", "CLAIM_TOKEN_INVALID", "CLAIM_TOKEN_CLAIMED", "UNAUTHORIZED",
        "FEATURE_DISABLED", "ESSENTIAL_DEPENDENTS_EXIST", "INVALID_INPUT"].includes(data.error)) {
        error.providerCode = data.error;
      }
      throw error;
    }
    return data;
  }

  return Object.freeze({
    publicConfiguration: KAI_TEST_CONFIGURATION,
    async claim(claimToken) {
      // Tokens are opaque and single-use; no token format invention or retries.
      if (!text(claimToken)) throw new TypeError("Kai claim requires an SDK claim token");
      const data = await request("/client/claim", { body: { claimToken } });
      if (!object(data) || !["session", "challenge"].includes(data.type) || !statuses.has(data.status) || !responseIds(data) ||
          (data.type === "session" && (data.status !== "PASS" || !uuid(data.sessionId))) ||
          (data.type === "challenge" && !uuid(data.challengeId)) ||
          (data.status === "PASS" && !uuid(data.sessionId))) throw invalid();
      return data;
    },
    async getChallengeStatus(challengeId) {
      const data = await request("/challenge/get-status", { query: { challengeId: identifier(challengeId) }, missing: true });
      if (data === null) return null;
      if (!challenge(data) || (data.challengeId !== undefined && data.challengeId !== challengeId)) throw invalid();
      return data;
    },
    async getSession(sessionId) {
      const data = await request("/session/get", { query: { sessionId: identifier(sessionId) }, missing: true });
      if (data === null) return null;
      if (!session(data, sessionId)) throw invalid();
      return data;
    },
    async deleteSession(sessionId) {
      // Actual session+embedded-consent erasure only, gated by vendor enablement.
      // null NOT_FOUND is not proof of physical erasure (soft revocation hides it).
      return request("/session/delete", { body: { sessionId: identifier(sessionId), hardDelete: true }, empty: true, missing: true });
    },
  });
}
