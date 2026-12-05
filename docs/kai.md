# Kai consent boundary — source/test only

This standalone adapter uses Kai's public k-ID CDK server API. It does not change
Cognito, authenticate a parent, create an AeroBeat account, or deploy anything.
Approved plan: `../.under13-retention-service/.plans/2026-12-05-kai-consent-foundation.md`.
Work item: `aerobeat-web-assembly-chr89`, under parent-owned `fchaw`.

## Contract

Import `createKaiConsentAdapter` directly from `src/kai.js`; the package's Cognito
entry point is unchanged. Construct with `{apiKey, fetch, requiredPermissions}`.
Only the test host `https://game-api.test.k-id.com/api/v1` is supported. No default
HTTP transport or live-host override exists. Use a product's server **test** key;
the adapter cannot determine a key's environment from its text.

`requiredPermissions` is a nonempty list of actual private-account consent
permission names from that product's Compliance Studio configuration. There is no
reserved k-ID `private-account` name. The tests' `synthetic-private-account-data`
is a fixture, not a vendor field. Product notices and permission configuration
must cover the intended processing; an arbitrary enabled feature is not legal
scope by itself.

### Create

`createConsentRequest({jurisdiction, age})` sends `POST /age-gate/check` with one
age signal. A `CHALLENGE_PARENTAL_CONSENT` normalizes to:

```js
{
  status: 'pending',
  binding: {challengeId, jurisdiction}, // persist only this provider binding
  verificationUrl, // optional hosted presentation URL; keep separate from binding
}
```

`PROHIBITED`, direct `PASS`, and nonparental challenges return
`{status: 'refused', reason}`. Direct access or age assurance is not VPC. No raw
provider response, email, or one-time password is returned or needs persisting.

### Verify

`verifyCurrentGrant(binding, {expectedApproverEmail}?)` accepts only a **trusted
server record**: `{challengeId, jurisdiction, sessionId?, kuid?, status?}`. A minimal
binding is accepted before approval; `status` defaults to pending. Pin sessionId/kuid
after approval. An explicit `status: 'approved'` requires both pinned IDs.

For family bootstrap, Parent must pass the current email of its already
authenticated, email-verified adult identity as ephemeral `expectedApproverEmail`.
The documented `/challenge/get-status` response's actual `approverEmail` must
match **exactly** before approval. Missing/different email returns
`{status: 'refused', reason: 'parent-identity-mismatch'}`. No alias, whitespace or
case normalization is guessed. After all current-session checks succeed the
result adds only `parentIdentityMatched: true`. Neither email is returned,
persisted or sent in provider requests. Without an expectation the adapter can
verify provider consent but never returns identity-matched proof; Parent must
require that proof for a managing-parent link.

The adapter reads `GET /challenge/get?challengeId=...` to confirm parental type,
then `GET /challenge/get-status?challengeId=...`. Provider `PASS` supplies the
session ID for uncached `GET /session/get?sessionId=...`. A matching `ACTIVE`
session with `hasApproverEmail: true`, child `kuid`, and every configured required
permission enabled normalizes to:

```js
{
  status: 'approved', challengeId, jurisdiction, sessionId, kuid,
  scopes: ['private-account'], // local scope only; never social permission
  parentEvidence: {
    type: 'CHALLENGE_PARENTAL_CONSENT', status: 'PASS', hasApproverEmail: true,
  },
}
```

All returned statuses (`pending`, `refused`, `approved`, `revoked`) are local
normalizations, not wire enums. Provider `PENDING`/`IN_PROGRESS` -> `pending`;
`FAIL`/missing challenge -> `refused`; session HTTP 400 `NOT_FOUND` or missing
parent link -> `revoked`; missing required permission -> `refused`. Session
NOT_FOUND intentionally does not distinguish deletion, revocation and unknown ID.
Stored refused/revoked suppress HTTP; expired input -> refused. Binding mismatches,
unknown responses, HTTP and transport errors throw: deny bootstrap, never reuse an
old successful result. No browser event, callback payload or signature is trusted.

## Caller duties and gaps

Parent binds the normal authenticated `parentAthleteId` **before** starting the
challenge. Do not attach accounts by email. Persist the returned provider binding
against that enrollment before presenting the hosted URL. Enforce seven-day pending
expiry and atomically recheck latest enrollment status/generation when applying an
async result. Refusal/revocation tombstones must prevent stale PASS revival. The
adapter owns no enrollment store. Poll on demand, at least five seconds apart;
handle HTTP 429 without granting access. Test hosted URLs expire in seven minutes;
k-ID sessions do not automatically expire.

`kuid` identifies the **child**, not an authenticated AeroBeat adult. Only bind the
child after a fresh grant. Parent's prebound adult identity remains its own server
record. The official access/consent overview calls `approverEmail` “The email of
the approving trusted adult for the current user”; it is not just an invitation
recipient. Matching that provider identity to an already verified AeroBeat adult
email closes the forwarded-challenge/different-approver case without lookup or
account merging. It is email-account correspondence, not an opaque legal identity
or proof of a biological relationship. These endpoints expose no opaque adult ID.
`hasApproverEmail` alone can also mean non-consent Verified Parent Linking (VPL).
VPL is not VPC; parent-invite and age-assurance challenge types are rejected.

No needed endpoint is unpublished. Still unavailable: authorized Kai test product,
test key, configured notices/permissions, and actual provider-test lifecycle.
Next executable step: integrate with existing enrollment API/store using injected
offline HTTP. No callback endpoint is needed. Obtain separate authorization and
account configuration before any real test-host call. No signup, real key use,
provider/cloud call, payment or deployment was performed.

## Checks and official sources

Run `node --test test/kai.spec.js` and `npm test` (unchanged Cognito suite). The
existing npm runner loads `.test.js` only; the built-in Node runner is deliberately
separate, with no runner changes. Source-only evidence; screenshots N/A. No actual
configured provider lifecycle or installed/deployed application is proven.

- [Kai product](https://k-id.com/products/kai)
- [API overview/test host](https://docs.k-id.com/api/overview)
- [Test-mode behavior](https://docs.k-id.com/concepts/testing)
- [Check age gate](https://docs.k-id.com/api/endpoints/check-age-gate)
- [Get challenge](https://docs.k-id.com/api/endpoints/get-challenge)
- [Get challenge status](https://docs.k-id.com/api/endpoints/get-challenge-status)
- [Approving trusted adult email semantics](https://docs.k-id.com/concepts/access-features-consent/overview)
- [Get session](https://docs.k-id.com/api/endpoints/get-session)
- [Session lifecycle](https://docs.k-id.com/concepts/access-features-consent/sessions)
- [Current parent-link signal](https://docs.k-id.com/get-started/quickstart-guides/parent-linking)
- [VPL is not consent](https://docs.k-id.com/concepts/access-features-consent/vpl)
- [Permission configuration](https://docs.k-id.com/compliance-studio/product-api-configuration)

Public pages checked December 5, 2026. Use endpoint reference's `challengeId`
query, not older quickstart examples' `id`. No callback-signature protocol assumed.
