# Kai consent boundary — source/test only

This standalone adapter uses Kai's public k-ID CDK server API. It does not change
Cognito, authenticate a parent, create an AeroBeat account, or deploy anything.
Approved plan: `../.under13-retention-service/.plans/2026-12-05-kai-consent-foundation.md`.
Consent work item: `aerobeat-web-assembly-chr89`, under parent-owned `fchaw`.
Erasure work item: `aerobeat-web-assembly-4r10b.2`, under
`../.under13-retention-service/.plans/2026-12-05-parent-child-data-rights.md`.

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

## Data erasure: supported scope and unsupported remainder

`deleteConsentData(binding)` uses the same fixed TEST host and injected transport.
Pass a trusted stored `{sessionId?, challengeId?, kuid?}`; local refused/expired/
revoked status does not prevent a rights request. It does not require a current
child gameplay grant or a deleted child's bearer. Parent owns authorization.

- With a stored session ID, send exactly `POST /session/delete` with
  `{sessionId, hardDelete: true}`. Do not first query session validity: revoked
  sessions are hidden, which is not evidence of erasure.
- If only a challenge ID remains, read `/challenge/get-status` once. A documented
  PASS with a session ID resolves a late approval to the same hard-delete request.
  Pending/in-progress/failed challenges return
  `{deleted:false, reason:'challenge-data-erasure-unsupported'}`. Missing challenge
  returns `challenge-not-found-erasure-unconfirmed`. These cannot be erased by a
  documented standalone GAME API challenge-delete operation.
- Only the documented empty HTTP 200 from this hard-delete request returns
  `{deleted:true, scope:'session-and-embedded-consent'}`. The official July 15, 2026
  changelog says this physically removes the addressed product session and its
  embedded consent. **Explicit developer hard-delete enablement is required.**
- HTTP 400 NOT_FOUND returns
  `{deleted:false, reason:'session-not-found-erasure-unconfirmed'}`. Repeating the
  request is safe but does NOT turn missing into an erasure claim: default soft
  delete/revocation retains records and also makes sessions unqueryable. A lost
  success response followed by NOT_FOUND needs provider/manual resolution, not a
  guessed success. No soft-delete fallback is attempted.
- A KUID-only/no-session binding returns
  `{deleted:false, reason:'session-id-unavailable'}`. Validation failures throw;
  provider errors (including FEATURE_DISABLED), rate limits and transport failures
  propagate. Unexpected/nonempty success bodies do not attest erasure.

**This is not all-provider-data erasure.** Public docs guarantee only the addressed
product session plus embedded consent. Linked pending challenges are set to FAIL,
not documented as physically deleted. They do not guarantee deletion of standalone
challenge records, the persistent KUID child profile, trusted-adult account/email/
verification records, other products, delivery/audit logs, replicas or backups.
The method does not send a KUID/profile delete, unlink, cancel-invite, or cross-
product cascade. The default dependency mode addresses only this product session.
Never report local unlink, challenge failure or consent revocation as data erasure.

Parent must retain the minimum retry/ownership references until its cleanup state
records the actual scoped result or the remaining manual boundary. Do not mark
provider-wide cleanup complete based only on this method's `deleted:true`. An
already-recorded successful scoped deletion need not be repeated; an unconfirmed
missing response is not equivalent to that recorded result.

### Retention assurance and product-setup action

The general k-ID privacy policy says session information is retained as directed
by customers. It describes deleting an invited adult email after 14 days unless
the adult creates an account, and retaining adult permissions/preferences while
active, with adult information deleted after six years of inactivity. These are
published policy statements, **not** this API's erasure SLA or a guarantee that
all child challenge/KUID data disappears with session deletion. It explicitly
says customer-provided processor data is governed by customer contracts.

Kai's own privacy notice covers developer/customer account information as
controller and excludes end-user data processed for a Customer Application;
customer terms govern that processing. It offers no finite automatic child-
challenge/KUID/backups erasure assurance here. Do not confuse its broad account
retention language with the product's child-data retention agreement.

During authorized setup C4 must obtain: hard-delete enablement and a synthetic
provider lifecycle check; contractual retention/deletion scope and times for
pending/failed challenges, KUID profiles, adult records, logs and backups; and a
supported manual/provider process for erasing these records or explaining any
lawful retained subset. Compliance Studio's Owner/Admin Data Requests page tracks
Family Connect deletion requests, but resolving/deleting a **request record** is
not documented provider-data erasure. Contact the provider's privacy/support
channel through the authorized setup process; no provider contact was made here.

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
- [Actual session deletion contract](https://docs.k-id.com/api/endpoints/delete-session)
- [Hard-delete physical erasure and challenge limits](https://docs.k-id.com/changelog/session-hard-delete-flag)
- [Data Requests management is not erasure](https://docs.k-id.com/compliance-studio/data-requests)
- [General provider privacy/retention policy](https://k-id.com/privacy-policy)
- [Kai customer-account notice and end-user exclusion](https://k-id.com/kai/privacy-policy)

Public pages checked December 5, 2026. Use endpoint reference's `challengeId`
query, not older quickstart examples' `id`. No callback-signature protocol assumed.
