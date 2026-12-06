# Genuine Kai TEST SDK startup check

Owner: `aerobeat-web-assembly-fchaw.3`. This is a temporary vendor QA tool, not product UI or consent acceptance. It mounts the official published SDK, without a server secret or a declaration that could change product settings.

## Parent-flow preparation — December 6, 08:46 ET release

C4 released the park for authentic TEST Family Connect decisions using an AeroBeat-controlled parent inbox, including necessary TEST parent sign-in/profile. Inbox access is not established. Preparation must not start the SDK, create an enrollment/challenge, send email, read secrets or make provider calls. The private task runner has now been adapted; its former raw-only claim,404 setter and direct raw cleanup have been removed.

### Prepared local composition — not externally executed

Parent resolved the request interface by reusing `../.under13-erasure-vendor/test/child-consent-http.test.js`: the actual Cognito RS256 verifier with synthetic local JWKS/current-user lookup, a signed normal-parent fixture token through real HTTP GET/me, and the existing enrollment API/manager. Product imports use frozen `.under13-retention-service`3b52bcf and supplier `.under13-erasure-cognito`5e85 roots, not changing canonical main. Only Kai upstream will be real TEST. This is explicitly SOURCE/LOCAL app authentication, NOT actual Cognito sign-in or production acceptance. No external parent-auth interface is missing and no trusted parent DTO is manufactured from callback/mailbox.

Existing file-backed local stores are placed on private0700 `/dev/shm` during execution: real filesystem persistence between requests/processes, RAM-only contact state, not power-loss durability. Necessary opaque ownership fields go only in the new0600 receipt. The existing synthetic notice/outbox remains in RAM; no SES or second delivery channel. No child bootstrap or new AWS actor. Only the authenticated controlled-inbox interface remains external.

1. Start limited enrollment through the real service's `POST /v1/parental-consent/enrollments` after authorization. Use approved synthetic eligibility, controlled parent contact and the existing fixture notice version `synthetic-notice-v1`. Notice delivery stays only in the synthetic local outbox; even enrollment creation still waits for actual inbox access. It creates no child athlete. Keep the runner's contact/credentials in memory; the service retains only its existing limited pending contact state. No new Cognito/Author actor or child bootstrap.
2. Replace the task driver's direct `vendor.claim(token)` with the existing authenticated service request to `POST /v1/parental-consent/enrollments/{ownedEnrollment}/claim`, body `{claimToken}`. One exchange only; keep a single in-flight promise and await it before callback follow-up. The existing API verifies normal parent identity, pins its immutable ID and invokes the real manager/raw client. Never log/store/replay the token, forge the parent, or adopt the old raw-only challenge into a new enrollment.
3. Keep the SDK page and its browser context alive after the claim. Use the official `KidAgeGate` parent form, not a custom form or hand-built provider request. Installed SDK source identifies its email field as `#kid-adult-email` within the `askAnAdult` form. After the manager has accepted the claim, fill only the confirmed controlled address and submit that form once. Do not prefill the provider `email` prop or invoke submit before the mailbox is ready. `onChallenge` confirms sending/resume identity, not parent authority. Default pending/pass/fail slots render nothing, so observe `useKidAgeGate().status` and `useKidChallenge().expiresAt`, not disappearance of the form or a fabricated waiting UI.
4. Obtain the authentic Family Connect link from that delivered message using the supplied authenticated inbox interface. Keep the link/OTP in memory only; never synthesize it from the challenge ID, copy inbox content into receipts, or open an unrelated link. The SDK's challenge DTO has no URL and send-email returns an empty object. Preserve the separate parent portal context across any required TEST sign-in, decision and later revocation.
5. For an explicit refusal, make the real parent decision in Family Connect, then call the authenticated `/session` service route with no callback IDs/status as authority. For approval, serialize `onSession` after the claim promise and call the same route. Refusal need not produce `onSession`; one explicit service refresh after the observed decision is sufficient. Two decisions require separate genuinely enrolled flows, not a forced status or token replay.
6. Read the owned authenticated enrollment after approval. Once the manager has pinned a session, this uses fresh raw session-get, not challenge polling. Assert current parental consent, not age-only verification or SDK appearance. Null/missing challenge or session is refusal/revocation/non-approval, never dereference it or invent an ID. Record `expired`, `refused`, `revoked`, missing, and `deletionPending` distinctly; HTTP202 is not completed cleanup.
7. Revoke through the genuine TEST parent portal, then request the same fresh manager view to observe loss of access. Remember the manager-owned session ID before that read. Observe the actual raw client's POST `/session/delete` body (`sessionId`, `hardDelete:true`) and require literal empty HTTP200 for that exact owned ID. Then inspect only the exact enrollment/private-sibling records. If already absent AND that erasure is confirmed, cleanup is complete without a second POST/revoke that would404. If records remain, use the same parent's service revoke route and require200/deleted:true, absent owned records and the same owned erasure confirmation.202 or any nonconfirmed outcome stays pending; absence/404/NOT_FOUND alone proves no vendor erasure. Refused/no-session with absent records can finish explicitly without a vendor-erasure claim. This handles both stop-only fresh reads (currently pinned3b52) and already-erased results; neither source/runtime behavior is changed. Do not erase unrelated portal actors, challenges, logs or backups.
8. Keep one driver/browser process for both SDK and decision waiting. Close only owned contexts/server in finally after the outcome or bounded failure; do not close at PENDING or while a supplied inbox handoff is pending. Any terminal timeout records incomplete evidence, not approval. Use a NEW private0600 exclusive receipt for this run, minimize outcomes/owned IDs, and omit email, tokens, credentials, DOB, portal URL/OTP and raw DTOs. All original receipts remain untouched.

Implemented in existing private `.tmp/kai-lifecycle-qa.mjs`: callback sends the genuine single-use token through signed local HTTP to the real manager; official email form submits once after claim completion; one browser/context stays alive while the operator uses the supplied inbox/portal; operator signals only trigger real authoritative service observations, never set an outcome. Approval/refusal/revocation expectations are asserted against the actual manager response. All cleanup uses the same signed normal-parent service route, never direct raw delete. Interrupted/incomplete flows retain RAM-backed owned application state and private IDs; no automatic provider calls in finally. No inbox/browser-credential adapter was added. The startup-only Ops script remains unchanged.

Offline preparation commands are `node --check .tmp/kai-lifecycle-qa.mjs` and `node .tmp/kai-lifecycle-qa.mjs --bundle-check`. Both official browser SDK and frozen local composition bundle without network/server/browser/secret access. Execution requires BOTH `--run --confirmed-owned-mailbox`, an interactive terminal, and controlled address supplied locally as `KAI_QA_PARENT_EMAIL` after authenticated inbox handoff; never put its value in chat, argv or receipts. Operator confirmations bracket enrollment, single email submission and real portal decisions. The browser environment excludes that mailbox variable and KID_SECRET_KEY. Actual execution is still prohibited until inbox access is established.

## Current actual result — December 6, before release

C4 corrected the timing: the earlier 00:07 diagnostic preceded Derrick adding localhost ports 3000 and 5173. Those earlier403 results are not evidence that an effective localhost entry failed. After the actual configuration change, one authorized same-origin startup returned200 for SDK client/challenge, client/attest and age-gate/get-requirements. The requirements were available and no browser error occurred. All original receipts remained byte-identical.

The separately authorized lifecycle continuation then used the official SDK with a synthetic age signal, no DOB or email. The SDK produced a genuine onClaim token. The existing server raw client exchanged it once (HTTP200) and verified its authoritative challenge was PENDING (HTTP200).

The first documented TEST consent helper call, POST /api/v1/test/set-challenge-status on the fixed new host, returned404. Execution stopped immediately: no alternative path/host, refusal retry or approval/session action. One owned pending challenge is intentionally retained; its ID is only in the private lifecycle receipt. There is no session to hard-delete. No challenge/global/backup erasure is claimed.

Private receipts: `.tmp/kai-sdk-after-origin-update.json` and `.tmp/kai-test-lifecycle.json`. The task-only lifecycle driver is `.tmp/kai-lifecycle-qa.mjs`; it is not product source or a second acceptance framework. No source suite needed rerunning for this provider result.

## Earlier observations — retained unchanged

The December 5 check used `@k-id/core-react@1.0.0`, the C4-supplied public TEST key, and `http://localhost:3000`. The SDK itself made these requests to the required new host:

- `POST /fapi/v1/client/challenge`: HTTP 403.
- `GET /fapi/v1/age-gate/get-requirements`: HTTP 403.

No claim, challenge or session callback fired. No age, date of birth or email was submitted. No server-derived IDs or provider session data were obtained. This is a genuine startup refusal, not pending/refused consent, approval, revocation, or deletion proof. The precise vendor reason was not retained; do not assert that origin configuration caused it.

The first receipt's generic `startup-only` label and exit zero were a reporting defect, not a pass. The source now classifies any HTTP failure as startup failure and observes `useKidAgeGate`, not `useKidSession`. These reporting changes were checked offline; no second provider attempt was made. The original receipt is preserved with a clarification appended to the configuration-gap receipt.

The earlier server-side HTTP 400 `INVALID_INPUT` check omitted a session ID. That original observation is unchanged. The public-key input gap was subsequently resolved by C4; it is no longer the next action.

## Smallest continuation

Wait only for authenticated controlled-inbox access/interface, then execute the prepared runner under the released scope. The existing signed-local HTTP fixture already resolves the application request/auth interface; deployed Kai routes are not required. The08:46 release selects authentic TEST Family Connect, not the404 setter. Do not try guessed endpoints or the obsolete host. Never replay the old challenge's consumed token or fake-adopt its raw-only binding into the manager. Real raw-only PENDING is already proved; refused/approved/session/revoked/hard-delete and the actual manager bridge remain unexercised.

The release authorizes only the owned inbox and necessary TEST parent portal profile, not real external people, production Kai, business configuration, new AWS actors or paid verification. No email or enrollment is sent/created during preparation. Do not assume hard-delete enablement: empty HTTP200 has addressed-session/embedded-consent scope only; NOT_FOUND is not physical-erasure proof.

## Reuse after authorization

The tool reuses existing project Playwright/Chromium and esbuild from sibling checkouts. It adds no product dependencies. Install only these isolated temporary SDK dependencies:

```sh
npm install --prefix .tmp/kai-sdk-harness --no-audit --no-fund --ignore-scripts \
  @k-id/core-react@1.0.0 react@19.2.0 react-dom@19.2.0
node --check ops/kai-sdk-startup-qa.mjs
node ops/kai-sdk-startup-qa.mjs --run --out .tmp/new-authorized-startup.json
```

The tool uses a fresh browser context, fixes the browser API to the new TEST fAPI host, disables fetch redirects, and closes its browser/server. It never loads `KID_SECRET_KEY`. It does not fill forms or redeem claims. Its receipt is private mode 0600 under `.tmp`; no keys, response bodies, tokens, DOBs or emails are recorded. The public TEST key is intentionally public client configuration, not a server credential.

Private receipts are `.tmp/kai-sdk-startup.json` and `.tmp/kai-test-config-gap-20261205.json`. Keep them untracked. Do not rerun merely to obtain a green label or fabricate a consent lifecycle.

## Official contract

- [Official React SDK README](https://github.com/kidentify/k-id-core-sdk-react/blob/main/README.md)
- [Single-use server claim](https://docs.k-id.com/api/endpoints/claim-client-token)
- [Challenge status](https://docs.k-id.com/api/endpoints/get-challenge-status)
- [Current session](https://docs.k-id.com/api/endpoints/get-session)
- [Addressed-session deletion](https://docs.k-id.com/api/endpoints/delete-session)

Avoidable complexity: a second token generator or front-end proxy to work around missing/denied vendor configuration. The simpler path is the official SDK, an existing allowed origin/public key, and the existing server raw client. This waits for a real input rather than creating a fake acceptance path.
