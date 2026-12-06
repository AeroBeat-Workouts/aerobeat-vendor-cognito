# Raw Kai TEST client

This supplier client exchanges SDK claim tokens and retrieves authoritative server
responses. It makes no athlete, parent, age-eligibility, account or permission
decisions. The service's framework-neutral manager owns those rules and storage.
Cognito verification and the package's main entry point remain unchanged.

Owning plan: `../.under13-retention-service/.plans/2026-12-05-kai-consent-foundation.md`.
Child Bead: `aerobeat-web-assembly-fchaw.1`. Starting Git checkpoint: `3283a911`.

## Public API

```js
import {
  createKaiClient, KAI_TEST_CONFIGURATION,
  KAI_TEST_API_BASE, KAI_TEST_FAPI_BASE,
} from '@aerobeat/vendor-cognito/kai-client';

// Caller supplies the server-only key. This module never reads environment vars.
const vendor = createKaiClient({ apiKey: serverKey, fetch: injectedFetch });
```

Derrick/C4 supplied these authoritative bases for this configuration:

- Server API: `https://kai-api.test.k-id.com/api/v1`
- Browser SDK fAPI: `https://kai-api.test.k-id.com/fapi/v1`

`KAI_TEST_CONFIGURATION` and `vendor.publicConfiguration` are the same frozen,
secret-free `{apiBaseUrl, sdkBaseUrl}` object. Do not send the server key to a
browser. The client has no host override, old-host fallback, environment lookup,
default fetch, SDK implementation, cache, polling loop or retry. Each valid
operation issues exactly one request, with Bearer authorization, `redirect:error`
and `cache:no-store`. Invalid local input issues none.

### Operations

| Method | One request | Validated raw result |
| --- | --- | --- |
| `claim(claimToken)` | POST `/client/claim`, JSON `{claimToken}` | `{type:'session'|'challenge',status,sessionId?,challengeId?}` |
| `getChallengeStatus(challengeId)` | GET `/challenge/get-status?challengeId=...` | `{status,type,sessionId?,approverEmail?,expiresAt?,failureReason?}` |
| `getSession(sessionId)` | GET `/session/get?sessionId=...`, no etag | Current `ACTIVE` session with matching ID, jurisdiction and typed permissions/age fields |
| `deleteSession(sessionId)` | POST `/session/delete`, JSON `{sessionId,hardDelete:true}` | `{deleted:true}` only for documented empty HTTP 200 |

Challenge wire statuses are `PASS`, `FAIL`, `PENDING`, `IN_PROGRESS`. Claim type
`session` must be PASS with a valid provider session ID. Claim type `challenge`
must include a provider challenge ID; any PASS must also include a session ID.
Tokens are opaque: no prefix/format is invented. The SDK/C4 contract makes them
single-use with a ten-minute lifetime; only server redemption establishes IDs.
The client neither creates tokens nor retries redemption after any failure.

`getChallengeStatus` validates the current OpenAPI's required `status` and `type`;
a PASS must carry its session ID. Older visible examples omit type even though
the current embedded schema requires it; missing type is a protocol error, not
invented parental-consent proof. Challenge types are returned, not authorized.
Approver email is optional provider data; the manager compares it ephemerally to
its authenticated verified parent identity and must not infer a match if missing.

Session core fields and useful optional field types are checked, not replaced with
product defaults. Current age metadata (`dateOfBirth`, `ageStatus`, `ageCategory`,
`ageVerification`) and permissions are preserved; missing age metadata remains
missing for the manager to handle. Additional provider fields are preserved, so
callers must minimize what they persist or expose. No session is accepted from a
browser object. No client response manufactures `approved`, a private-account
permission, an athlete or any account scope.

HTTP 400 `NOT_FOUND` returns `null` for challenge/session reads and deletion.
Documented revoked/ended sessions look missing; `REVOKED` is not a documented
session response enum and is rejected, not invented. Deletion null is **not**
erasure confirmation: a retained soft-revoked record can also appear missing.
Hard deletion requires explicit vendor enablement and erases only the addressed
product session and its embedded consent, not KUID/adult/challenge/backup data.
The previous erasure investigation's remaining provider-data limits still apply.

Other HTTP failures throw `KAI_HTTP_ERROR` with status and an optional recognized
`providerCode` (including claim-invalid/already-claimed and hard-delete-disabled).
Unknown/malformed payloads throw `KAI_PROTOCOL_ERROR`; transport failure throws
`KAI_TRANSPORT_ERROR`. Error messages contain no vendor response text, claim token,
server key or transport cause. The manager must fail closed and own retry policy.

## SDK callbacks and integration boundary

The current official React SDK README documents:

- `KidCoreProvider`: browser-safe **publishable** key plus the new fAPI base URL.
- `KidSessionProvider.onClaim(claimToken)`: fires for a passed or pending age check;
  submit that token to your authenticated backend for `vendor.claim`.
- `onChallenge(challengeId)` and `onSession(sessionId)`: resume/UI notifications,
  not server authority. On session notification the manager checks its already
  owned challenge once and pins only the server-derived PASS session ID.

The four actual configured feature names are `multiplayer`,
`leaderboard-and-rankings`, `in-game-purchases`, `custom-username`. They belong to
the product manager, not a required-permissions list in this raw client. No server
ageGate helper is needed for the SDK claim flow; none was invented.

The old `src/kai.js` transport is temporarily untouched solely while Parent
migrates callers. Its old host and invented private-account feature mapping are
not a completed compatibility path. Parent must remove that obsolete transport
before final delivery. Prefer one raw supplier client plus one service manager,
not parallel normalized adapters or another SDK/token/proof framework.

## Evidence and official references

Run `node --test test/kai-client.spec.js` and `npm test`. The focused tests exercise
the package export with synthetic injected transport. No actual key, provider
request, signup, account, cloud action or deployment is used. Evidence is
source-only; screenshots N/A. The parent owns actual manager/API/build and separately
authorized real new-host TEST checks.

- [Claim endpoint and current embedded OpenAPI schema](https://docs.k-id.com/api/endpoints/claim-client-token)
- [Challenge status](https://docs.k-id.com/api/endpoints/get-challenge-status)
- [Session retrieval](https://docs.k-id.com/api/endpoints/get-session)
- [Session hard-delete contract](https://docs.k-id.com/api/endpoints/delete-session)
- [Physical erasure scope and enablement](https://docs.k-id.com/changelog/session-hard-delete-flag)
- [Official React SDK callbacks and new fAPI base](https://github.com/kidentify/k-id-core-sdk-react)
- [Official SDK README source](https://github.com/kidentify/k-id-core-sdk-react/blob/main/README.md)

Checked December 5, 2026. Indexed server API docs still name the old game-api host;
the approved new server base above is authoritative for this configuration. Public
schemas establish the paths/fields, not evidence that the configured new-host
product returned them. A real mismatch must be reported, never repaired by falling
back to the obsolete host or fabricating fields.
