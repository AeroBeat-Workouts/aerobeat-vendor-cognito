# Kai consent boundary — source/test only

This standalone adapter uses Kai's public k-ID CDK server API. It does not change
Cognito, authenticate a parent, create an AeroBeat account, or deploy anything.
The approved parent plan is
`../.under13-retention-service/.plans/2026-12-05-kai-consent-foundation.md`.
Work item: `aerobeat-web-assembly-chr89`, under parent-owned `fchaw`.

## Contract

Import `createKaiConsentAdapter` directly from `src/kai.js`; the package's existing
Cognito entry point is unchanged. Construct with:

```js
const kai = createKaiConsentAdapter({
  apiKey: serverTestKey,
  fetch: injectedFetch,
  requiredPermissions: configuredPrivateAccountPermissionNames,
});
```

Only `https://game-api.test.k-id.com/api/v1` is supported. There is no default
network transport and no live-host override. The key must be a product's **test**
key; the adapter cannot determine a key's environment from its text. Permission
names must come from that product's actual Compliance Studio configuration, not
from browser input. There is no documented reserved `private-account` permission;
the tests' `synthetic-private-account-data` name is only a synthetic fixture.

- `createConsentRequest({jurisdiction, age})` sends `POST /age-gate/check` with
  exactly one age signal. A `CHALLENGE_PARENTAL_CONSENT` returns
  `{state: 'pending', jurisdiction, challengeId, url?, oneTimePassword?}`.
  `PROHIBITED`, direct `PASS`, and age-assurance challenges return `refused`;
  direct access/age assurance is not proof of parental consent.
- `verifyCurrentGrant(binding)` accepts **only a stored server record** with
  `{state, jurisdiction, challengeId, sessionId?, kuid?}`. It reads
  `GET /challenge/get?challengeId=...` to confirm the parental challenge type,
  then `GET /challenge/get-status?challengeId=...`. A `PASS` supplies the
  session ID for an unconditional, uncached `GET /session/get?sessionId=...`.
  No browser return fields, callback signatures, or webhook payloads are trusted.
- Only a matching current `ACTIVE` session with `hasApproverEmail: true`, an
  opaque child `kuid`, and every configured required permission enabled returns
  `valid`. The result includes `challengeId`, `sessionId`, `jurisdiction`, `kuid`,
  local `scopes: ['private-account']` and
  `parentEvidence: {type: 'CHALLENGE_PARENTAL_CONSENT', status: 'PASS',
  hasApproverEmail: true, approverEmail?}`. Even enabled social permissions never
  expand the returned scope. Store the returned session ID and kuid; subsequent
  valid rechecks require them and reject mismatches.
- Provider `PENDING`/`IN_PROGRESS` -> `pending`; `FAIL`/missing challenge ->
  `refused`; ended/missing session (HTTP 400 `NOT_FOUND`) or missing parent link ->
  `revoked`; missing required permission -> `refused`. These are normalized local
  states, not invented vendor status enums. Missing sessions intentionally reveal
  no distinction between deletion, revocation and an unknown session ID.
- Stored `refused`/`revoked`/`expired` stops verification without HTTP (`expired`
  normalizes to `refused`). Unknown responses, binding mismatches, HTTP failures
  and transport errors throw; the caller must deny bootstrap, never reuse a prior
  successful result. No retries, timers or webhook framework are implemented.

## Caller duties and real gaps

Persist challenge-to-enrollment binding on the server before presenting its URL.
Keep the parent plan's seven-day pending expiry and refusal/revocation tombstones.
Check expiry before verification, and atomically recheck the latest enrollment
state/generation before applying an asynchronous result so a concurrent refusal
or old request cannot revive enrollment. The adapter owns no enrollment store.
Poll only on demand and no more often than the documented five-second interval;
handle HTTP 429 without granting access. Test challenge URLs expire in seven
minutes; a k-ID session itself does not automatically expire.

A parental-consent PASS plus a fresh session is provider consent/link evidence.
`kuid` identifies the **child**, not the managing adult. `approverEmail` alone is
not a verified AeroBeat adult identity, and `hasApproverEmail` alone can also mean
non-consent Verified Parent Linking (VPL). VPL is not VPC; this adapter rejects
parent-invite and age-assurance challenge types. Bind one normal authenticated
adult through the existing parent relationship flow, not an email account merge
or a second auth system. No documented opaque adult identity is exposed by these
read endpoints. The account-to-approving-parent ownership ceremony remains an
integration gap; this adapter does not claim to solve it.

No required endpoint here is unpublished. Still unavailable: an authorized Kai
test product, its test key, configured notices/private-account permissions and an
actual provider-test lifecycle. Product configuration must cover the intended
data processing; an arbitrary enabled feature is not legal scope by itself.
Next: integrate this boundary into the existing pending-enrollment store/API
using offline fetch, then separately obtain authorization/account configuration
before any real test-host request. No account signup, credentials use, provider
call, payment, AWS call or deployment was performed.

## Checks and official sources

Run `node --test test/kai.spec.js` (focused synthetic HTTP tests) and `npm test`
(existing Cognito suite). The existing custom npm runner loads `.test.js` only;
the built-in Node runner is deliberately separate, with no runner changes.
Evidence is source-only; screenshots N/A. These checks do not prove a configured
Kai product, a real provider lifecycle, or an installed/deployed application.

- [Kai product](https://k-id.com/products/kai)
- [API overview and test host](https://docs.k-id.com/api/overview)
- [Test-mode behavior](https://docs.k-id.com/concepts/testing)
- [Check age gate](https://docs.k-id.com/api/endpoints/check-age-gate)
- [Get challenge](https://docs.k-id.com/api/endpoints/get-challenge)
- [Get challenge status](https://docs.k-id.com/api/endpoints/get-challenge-status)
- [Get session](https://docs.k-id.com/api/endpoints/get-session)
- [Session lifecycle](https://docs.k-id.com/concepts/access-features-consent/sessions)
- [Current linked-parent evidence](https://docs.k-id.com/get-started/quickstart-guides/parent-linking)
- [VPL is not consent](https://docs.k-id.com/concepts/access-features-consent/vpl)
- [Product permission configuration](https://docs.k-id.com/compliance-studio/product-api-configuration)

Endpoint references were checked against the public pages on December 5, 2026.
The endpoint reference names the status query `challengeId`; use it rather than
older quickstart examples that use `id`. No callback-signature protocol is assumed.
