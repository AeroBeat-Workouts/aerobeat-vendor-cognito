// Kai's documented k-ID CDK server API. Intentionally test-host-only and unwired
// from Cognito. No default HTTP transport: the caller must explicitly inject it.
const BASE = "https://game-api.test.k-id.com/api/v1";
const PARENTAL = "CHALLENGE_PARENTAL_CONSENT";
const text = (value) => typeof value === "string" && value.trim().length > 0;
const id = (value) => typeof value === "string" && /^[a-z0-9]{8}-(?:[a-z0-9]{4}-){3}[a-z0-9]{12}$/i.test(value);

function protocol(message) {
  const error = new Error(message);
  error.code = "KAI_PROTOCOL_ERROR";
  return error;
}

/**
 * Offline-testable server boundary, NOT an identity provider or account store.
 * requiredPermissions must name actual permissions configured on the test product;
 * there is no built-in k-ID "private-account" permission name.
 */
export function createKaiConsentAdapter({ apiKey, fetch, requiredPermissions }) {
  if (!text(apiKey) || typeof fetch !== "function") {
    throw new TypeError("Kai requires a server test API key and an explicit fetch function");
  }
  if (!Array.isArray(requiredPermissions) || !requiredPermissions.length ||
      requiredPermissions.some((name) => !text(name)) ||
      new Set(requiredPermissions).size !== requiredPermissions.length) {
    throw new TypeError("Name the configured private-account consent permissions");
  }
  const permissions = [...requiredPermissions];

  async function request(path, { query, body, emptySuccess = false } = {}) {
    const url = new URL(`${BASE}${path}`);
    for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, value);
    const response = await fetch(url.href, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${apiKey}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      // Do not forward the API key to a redirected host or use a cached grant.
      redirect: "error",
      cache: "no-store",
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (response.status === 304) throw protocol("Unconditional Kai read returned no current evidence");
    if (emptySuccess && response.status === 200) {
      if ((await response.text()).trim() !== "") throw protocol("Expected empty Kai deletion response");
      return true;
    }
    const data = await response.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) throw protocol("Invalid Kai response");
    if (!response.ok) {
      // NOT_FOUND is deliberately indistinguishable from a revoked/deleted session.
      if (response.status === 400 && data.error === "NOT_FOUND") return null;
      const error = new Error(`Kai request failed (HTTP ${response.status})`);
      error.code = "KAI_HTTP_ERROR";
      error.status = response.status;
      throw error;
    }
    return data;
  }

  return {
    /**
     * Erase only the addressed product session and embedded consent. This does NOT
     * erase standalone challenges, the KUID child profile, or adult account data.
     * The caller authorizes rights requests using its stored relationship, not a
     * fresh gameplay grant. Retain unresolved cleanup references for retry/manual
     * erasure; a missing/revoked session is not evidence of physical erasure.
     */
    async deleteConsentData(binding) {
      if (!binding || typeof binding !== "object" ||
          (binding.sessionId !== undefined && !id(binding.sessionId)) ||
          (binding.challengeId !== undefined && !id(binding.challengeId)) ||
          (binding.kuid !== undefined && !id(binding.kuid))) {
        throw new TypeError("Kai erasure requires a trusted stored provider binding");
      }
      let sessionId = binding.sessionId;
      if (!sessionId && binding.challengeId) {
        const outcome = await request("/challenge/get-status", { query: { challengeId: binding.challengeId } });
        if (!outcome) return { deleted: false, reason: "challenge-not-found-erasure-unconfirmed" };
        if (["PENDING", "IN_PROGRESS", "FAIL"].includes(outcome.status)) {
          return { deleted: false, reason: "challenge-data-erasure-unsupported" };
        }
        if (outcome.status !== "PASS" || !id(outcome.sessionId)) throw protocol("Invalid challenge outcome for erasure");
        sessionId = outcome.sessionId;
      }
      if (!sessionId) return { deleted: false, reason: "session-id-unavailable" };
      const result = await request("/session/delete", {
        body: { sessionId, hardDelete: true }, emptySuccess: true,
      });
      if (result === null) return { deleted: false, reason: "session-not-found-erasure-unconfirmed" };
      if (result !== true) throw protocol("Unexpected Kai erasure result");
      return { deleted: true, scope: "session-and-embedded-consent" };
    },

    /** Caller supplies its eligibility-checked jurisdiction and derived age only. */
    async createConsentRequest({ jurisdiction, age }) {
      if (!/^[a-z]{2}(?:-[a-z0-9]{1,3})?$/i.test(jurisdiction ?? "") ||
          !Number.isInteger(age) || age < 0 || age > 150) {
        throw new TypeError("Kai requires a jurisdiction and integer age");
      }
      const result = await request("/age-gate/check", { body: { jurisdiction, age } });
      if (!result) throw protocol("Age gate was not found");
      if (result.status === "PROHIBITED") return { status: "refused", reason: "provider-prohibited" };
      if (result.status === "PASS") {
        // ACTIVE alone (including adult/age-assurance success) is not parental consent.
        return { status: "refused", reason: "parental-consent-not-established" };
      }
      if (result.status !== "CHALLENGE" || !id(result.challenge?.challengeId)) {
        throw protocol("Expected a documented consent challenge");
      }
      if (result.challenge.type !== PARENTAL) {
        return { status: "refused", reason: "not-parental-consent" };
      }
      return {
        status: "pending", binding: { jurisdiction, challengeId: result.challenge.challengeId },
        // Presentation only; do not persist the provider response or OTP/email.
        ...(text(result.challenge.url) ? { verificationUrl: result.challenge.url } : {}),
      };
    },

    /**
     * binding is a TRUSTED SERVER RECORD, never browser callback/query data.
     * Caller enforces pending expiry and atomically checks the latest record before
     * applying results. Local terminal states must never be revived by old PASSes.
     */
    async verifyCurrentGrant(binding, { expectedApproverEmail } = {}) {
      // Expected email must come from the ALREADY authenticated, email-verified
      // adult's current server identity, never a pending record or browser input.
      if (expectedApproverEmail !== undefined && !text(expectedApproverEmail)) {
        throw new TypeError("Expected approver identity must be a verified email");
      }
      if (["refused", "revoked"].includes(binding?.status)) {
        return { status: binding.status, reason: "local-terminal-status" };
      }
      if (binding?.status === "expired") return { status: "refused", reason: "enrollment-expired" };
      if (![undefined, "pending", "approved"].includes(binding?.status) || !id(binding?.challengeId) ||
          !text(binding.jurisdiction) ||
          (binding.sessionId !== undefined && !id(binding.sessionId)) ||
          (binding.kuid !== undefined && !id(binding.kuid))) {
        throw new TypeError("Kai verification requires the stored consent binding");
      }
      if (binding.status === "approved" && (!id(binding.sessionId) || !id(binding.kuid))) {
        throw new TypeError("A valid grant must retain its session and child binding");
      }
      const challenge = await request("/challenge/get", { query: { challengeId: binding.challengeId } });
      if (!challenge) return { status: "refused", reason: "challenge-not-found" };
      if (challenge.challengeId !== binding.challengeId || challenge.type !== PARENTAL) {
        throw protocol("Parental challenge binding mismatch");
      }
      const outcome = await request("/challenge/get-status", { query: { challengeId: binding.challengeId } });
      if (!outcome) return { status: "refused", reason: "challenge-not-found" };
      if (outcome.status === "FAIL") return { status: "refused", reason: "provider-challenge-failed" };
      if (["PENDING", "IN_PROGRESS"].includes(outcome.status)) return { status: "pending" };
      if (outcome.status !== "PASS" || !id(outcome.sessionId)) throw protocol("Invalid challenge outcome");
      if (binding.sessionId && binding.sessionId !== outcome.sessionId) throw protocol("Consent session binding mismatch");
      // k-ID documents this as the email of the approving trusted adult, not
      // merely the invitation recipient. Exact comparison avoids guessing alias
      // or case normalization rules. Do not return or log either email.
      if (expectedApproverEmail !== undefined && outcome.approverEmail !== expectedApproverEmail) {
        return { status: "refused", reason: "parent-identity-mismatch" };
      }

      const session = await request("/session/get", { query: { sessionId: outcome.sessionId } });
      if (!session) return { status: "revoked", reason: "session-not-found" };
      if (session.sessionId !== outcome.sessionId || session.jurisdiction !== binding.jurisdiction ||
          (binding.kuid && session.kuid !== binding.kuid)) throw protocol("Current session binding mismatch");
      if (session.status !== "ACTIVE") throw protocol("Unexpected session status");
      if (session.hasApproverEmail !== true || !id(session.kuid)) {
        return { status: "revoked", reason: "parent-link-missing" };
      }
      if (!Array.isArray(session.permissions)) throw protocol("Missing session permissions");
      if (!permissions.every((name) => session.permissions.some((p) => p.name === name && p.enabled === true))) {
        return { status: "refused", reason: "required-permission-missing" };
      }
      return {
        status: "approved", challengeId: binding.challengeId, sessionId: session.sessionId,
        jurisdiction: session.jurisdiction, kuid: session.kuid,
        // Local scope, not a vendor permission name. Never authorize social sharing.
        scopes: ["private-account"],
        ...(expectedApproverEmail !== undefined ? { parentIdentityMatched: true } : {}),
        parentEvidence: {
          type: PARENTAL, status: "PASS", hasApproverEmail: true,
        },
      };
    },
  };
}
