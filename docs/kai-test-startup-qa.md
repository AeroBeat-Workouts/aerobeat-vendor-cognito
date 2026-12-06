# Genuine Kai TEST SDK startup check

Owner: `aerobeat-web-assembly-fchaw.3`. This is the official SDK TEST app and actual backend composition, not shipped child UI. Kai requests and human decisions are real; application authentication, current-user lookup and notice outbox are local fixtures. No server secret reaches the browser.

## Verified outcome — December 6, 11:26 ET

- +kai2: genuine refusal and authenticated API200/refused; owned records0, no session or vendor-erasure claim.
- +kai3: genuine approved/fresh200 after the narrow nullable-allowances repair2b856ab. Supplier checks15/15 and normal Cognito11/11 pass.
- +kai4: genuine approved/fresh200 with the same private session proof, then Derrick withdrew all access in the same open tab. The portal showed404, but the actual backend independently returned200/revoked.
- Both approved cases' normal scoped hard-delete requests returned400 `FEATURE_DISABLED`. Our API correctly stopped access and returned202/deleting. Direct inspection of the actual stores confirmed consent email, age, KUID and challenge data removed. Each keeps five minimal records: enrollment metadata, parent owner ID, two session bindings and stopped marker. These are retry records, not proof of complete physical erasure.
- Derrick accepted this **vendor-limited in TEST** outcome11:26 through C4. Kai documents hard delete as per-developer opt-in. Follow-up `aerobeat-web-assembly-4uwnw` belongs to C4; the [support question draft](kai-hard-delete-support-draft.md) is saved, not sent. No default soft revoke or NOT_FOUND was substituted for permanent-erasure proof.

## Web declaration — one real TEST run passed December 6

The source-owned `examples/kai-web-declaration.js` supplies `declare` to the actual `KidCoreProvider` mount in `examples/kai-test-web.js`. The existing private lifecycle entry consumes those same props. Official SDK `@k-id/core-react`1.0.0 returned **HTTP200 from exactly one `/fapi/v1/declare` POST**. The actual transmitted JSON exactly matched the source configuration. The only other POSTs were SDK client challenge and attestation. No parent email, age gate, server key, dashboard or production change was involved. The temporary app/browser closed normally. This is actual SDK TEST acceptance, not shipped0.1.4 child UI or a new consent-grant test.

C4 approved this exact feature inventory:

| SDK permission | Decision and reason |
| --- | --- |
| `multiplayer` | Include: existing asynchronous Friends requests/feed/reactions fit the SDK's online-interaction definition. Live rooms have not shipped. |
| `in-game-purchases` | Include: the existing Stripe subscription buys in-app entitlement/content. No charge was made. |
| `custom-username` | Include: athletes select a unique Friends-visible handle from suggestions. Free-form typing is not claimed. |
| `leaderboard-and-rankings` | Exclude: Friends' bests are explicitly unranked and recent-first, not competitive positions. |
| `custom-avatar` | Exclude: current onboarding has a fixed placeholder and no avatar step; the future policy is not a0.1.4 commitment. |
| `text-chat-private` | Exclude: fixed emoji reactions and structured notices are not free-form direct messages. |
| `voice-chat` | Exclude: future bundled multiplayer planning, not current0.1.4 delivery. |

Names and meanings come from the official SDK `PERMISSIONS.md`. Product inventory used the selected paired014 Friends/checkout domains, actual menu-integration Friends/onboarding and approved Friends/lobby plans; it did not infer a working feature from a mockup alone.

Exact metadata accepted by the real SDK:

- Privacy: `https://www.aerobeat-workouts.com/legal/privacy/` — fresh public GET200, actual Privacy Policy title.
- Terms: `https://www.aerobeat-workouts.com/legal/terms/` — fresh public GET200, actual Terms of Service content.
- Support: `aerobeat.workouts@gmail.com`.
- Icon: `https://www.aerobeat-workouts.com/icon-512.png` — fresh public GET200/image/png,512×512,423754bytes, below5MB. Website owner published the same existing favicon art as PNG, without new art or changing the original favicon. Keep the Kai icon aligned if the website app icon changes.

Source syntax checks and the existing SDK/local-composition offline bundle checks also passed. Those offline checks are not substituted for the real HTTP200 declaration result above. The sections below retain the earlier preparation/recovery history; their old no-business-configuration restriction predates this separate C4-approved TEST-only declaration run.

## Prepared parent flow — December 6, 09:14 ET correction

Derrick is the controlled TEST parent. C4 relays the actual parent decisions; agents receive NO inbox access. C4-confirmed owned Gmail plus-addresses use +kai1, +kai2, etc. Run exactly ONE decision per invocation and one challenge at a time: refusal/+kai1 first, approval/+kai2 only later. The approved process remains alive for the same parent's real portal revocation and cleanup. No agent inbox/portal adapter or credential copy is needed. Parent owns execution and C4 relay; preparation must not start a server/browser/SDK, load secrets or send anything. No execution until Parent releases it.

### Existing source/local composition

The private `.tmp/kai-lifecycle-qa.mjs` reuses the approved `../.under13-erasure-vendor/test/child-consent-http.test.js` composition: actual Cognito RS256 verifier, synthetic local JWKS/current-user lookup, signed normal-parent fixture token through real HTTP GET/me, and existing enrollment API/manager. Frozen service remains `.under13-retention-service`3b52bcf; supplier `.under13-erasure-cognito` is now2b856ab for the observed nullable-allowances repair (original fixtures used5e85f3a), not changing canonical main. New receipts report2b856ab; original5e85f3a manager receipts remain valid resume inputs. Only Kai upstream is real TEST. This is SOURCE/LOCAL app authentication, NOT actual Cognito sign-in or production acceptance. No trusted parent DTO is made from callback/mailbox. Each NEW case gets fresh local stores and one consistent parent-fixture email. Resume instead reuses the exact retained store, enrollment and existing parent identity.

Existing file-backed stores use private0700 `/dev/shm`: normal filesystem behavior across requests/processes, RAM-only contact state, not power-loss durability. The existing synthetic notice/outbox stays in RAM with `synthetic-notice-v1`; no SES/new channel, child bootstrap or new AWS actor. Raw-only claim,404 setter and direct raw cleanup are removed.

1. After `START`, create only the local pending enrollment. Exchange genuine SDK onClaim once through the signed normal-parent HTTP claim route; await completion. After `SEND`, fill official `KidAgeGate` field `#kid-adult-email` and submit its form ONCE. Do not prefill provider email. Default pending/pass/fail slots are blank; observe hook status/deadline, not disappearance of a form.
2. ONLY after SDK email status is PENDING, print `KAI_PARENT_EMAIL_PENDING case=refused alias=+kai1 action=DENY` (or approved/+kai2/APPROVE). Parent relays `Check +kai1: DENY` or `Check +kai2: APPROVE` to C4. Derrick handles his actual received link/TEST parent decision. No agent URL, OTP, message contents or guessed navigation is required. Wait for C4's actual decision confirmation, then enter `C4_CONFIRMED_DENY` or `C4_CONFIRMED_APPROVE`. That word only releases ONE authenticated `/session` refresh; the real manager/raw response alone establishes the outcome. Callback IDs/status are never authority; tokens are never replayed or logged.
3. In the approved invocation, verify a fresh authoritative approved session and print `KAI_PARENT_REVOCATION_WAIT case=approved alias=+kai2`. Keep the SAME process/browser open. Wait for C4/Derrick's actual revocation confirmation, then enter `C4_CONFIRMED_REVOKE` before the fresh manager read. No portal-navigation instructions are invented.
4. Remember the manager-owned SID before fresh reads. Observe actual raw POST `/session/delete` body `{sessionId,hardDelete:true}` and literal empty200 for that exact owned SID. If exact enrollment/private-sibling records are already absent AND erasure confirmed, complete without redundant POST/revoke404. If records remain, use the same signed parent's revoke route; require200/deleted:true, absent records and owned erasure confirmation.202/nonconfirmed remains pending; absence/404/NOT_FOUND alone is not erasure proof. Refused/noSID+absent records can finish without a vendor-erasure claim. Handles pinned3b52 stop-only fresh reads and already-erased results without product changes.

Final safe JSON includes milestone `KAI_PARENT_CASE_RESULT`, selected case, outcome, count and new receipt path. Milestones show only the +kaiN tag, never full mailbox/token/link/OTP. Each run writes an exclusive0600 receipt with minimized outcomes and owned opaque IDs only; no email, DOB, credentials or raw DTO. Incomplete flows retain owned RAM application state/private IDs for same-parent cleanup. No automatic provider calls in finally. Original receipts remain untouched. Empty200 proves addressed session/embedded consent only, not challenge/parent/global/log/backup erasure.

### Offline checks and later interactive command shape

Preparation checks: `node --check .tmp/kai-lifecycle-qa.mjs` and `node .tmp/kai-lifecycle-qa.mjs --bundle-check`. The latter bundles official SDK and frozen local composition offline without server/browser/secret/provider access. Closed execution requires ALL of `--run --confirmed-owned-mailbox --case refused|approved`, an interactive TTY and locally supplied Gmail +kaiN address. The confirmation flag means **C4-confirmed ownership plus Derrick's human-parent workflow**, not agent inbox login. Browser child environment excludes the mailbox variable and KID_SECRET_KEY.

After Parent releases the relevant case, in the existing TTY from this repo:

```sh
# Read C4-confirmed actual +kai1 address privately; no value in argv/history/output.
read -rs -p 'C4-confirmed owned +kai1 address: ' KAI_QA_PARENT_EMAIL; printf '\n'
export KAI_QA_PARENT_EMAIL
node .tmp/kai-lifecycle-qa.mjs --run --confirmed-owned-mailbox --case refused
unset KAI_QA_PARENT_EMAIL
# LATER, only after separate release: read the +kai2 address the same way,
# then use --case approved; that invocation stays open through actual revocation.
```

Operator sequence is `START`, `SEND`, wait for email milestone/C4/Derrick, then `C4_CONFIRMED_DENY` or `C4_CONFIRMED_APPROVE`. Approved run subsequently waits for `C4_CONFIRMED_REVOKE`. These are scheduling confirmations, never provider decisions. Do not send a second challenge while a first is active. No production Kai, external parent, paid verification, business configuration, deployment or new AWS actor is authorized.

### Retained-state recovery — no human response deadline

Parent reports the first real manager/+kai1 run ended at09:49:48 with operator AbortError, NOT provider refusal. Claim200, SDK send-email200 and stream200 were observed; no session or refusal is established. The old browser/server closed and the exact RAM-backed fixture remains. Do not resend, create another challenge, delete that store or start +kai2.

After Parent releases recovery, supply the SAME privately entered plus-address and normal flags, adding `--resume-receipt '<current-manager-runreceipt>'`. Only current manager receipts with matching source/local boundary, pins, bound case, completed claim/email, retained store, existing parent-a identity/athlete and stored enrollment/parent/claim binding are accepted. Historical raw-only receipts are rejected; receipt IDs are not adopted into manager state. Validation precedes secret loading/listening. Original receipt stays immutable; continuation writes a NEW exclusive0600 receipt. Resume never removes the retained root, even after service-owned cleanup.

Resume recreates only the SAME real API/auth/manager/raw-client composition, using new RAM-only local JWT/JWKS keys. No SDK bundle/page/browser, enrollment, claim or email is started. It makes ONE authenticated `/session` observation and prints `KAI_RESUME_OBSERVATION` with actual HTTP/status, safe alias and safely allowlisted API error code/message. It never forces the requested outcome. Pending waits indefinitely for `C4_CONFIRMED_DENY` or `C4_CONFIRMED_APPROVE`, matching the bound case, then observes once more. Real refused uses same-parent cleanup. An approved case with actual200approved now continues fresh verification and waits for actual C4-confirmed revocation before cleanup. Other outcomes remain truthful/retained. Still pending after confirmation prints `KAI_RESUME_PENDING_AFTER_CONFIRMATION` and holds without more polls; Parent alone may enter `KEEP_STATE_EXIT` to stop/retain it. No loops or automatic new case.

Approved422 diagnosis: Parent's sanitized owned-session probe observed HTTP200 with `allowances:null`. The old raw-client guard accepted only undefined/array, threw KAI_PROTOCOL_ERROR and produced application provider_payload422; this was NOT parent denial. The exact narrow repair and regression already exist in2b856ab: optional allowances may be null, while unrelated parent/session/age/jurisdiction/permission validation remains intact. Existing regression checks null/array acceptance with empty permissions and rejects boolean/number/string/object allowances. Validation:15 raw-client Node specs plus11 normal npm tests PASS (26 total, formerly25 before this regression); syntax/offline bundles/closed guards PASS. Source checks alone do not establish real manager success. Parent next resumes the SAME approved fixture for actual approved/fresh/revoke verification; no new email/claim/enrollment.

On approved resume, `KAI_SESSION_SHAPE` clones only the existing manager GET response, emitting field types/known enums/booleans and binding-match booleans, never actual email/DOB/IDs/tokens/keys/raw DTO. API errors are safely allowlisted. Any additional rejection requires its real error/shape before another product change. Original receipt/root remain untouched; continuation is new exclusive0600.

Debugging record: Problem=approved/session422; symptom=200 transport then422 application; root=nullable optional allowances rejected; evidence=Parent's actual sanitized probe plus old guard; prior limitation=discarded API error/refusal-only continuation; corrective action=2b856ab null-only acceptance plus existing approved resume; verification=15+11 source tests and offline helper checks, actual Parent resume pending; related=raw parser/private helper/manager; uncertainty=remaining real-boundary checks, not parent approval or callback authority.

All operator questions, including future new runs/revocation, now have NO artificial5/20minute timeout. Normal network/SDK timeouts remain. This source change cannot alter an already-running older process; Parent owns collection/recovery and actual C4 relay. Preparation performs no external calls.

## Earlier actual result — December 6, before parent-flow release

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

Await Parent's release to RESUME the exact retained manager/+kai1 case above, not create it again. Parent owns the one observation and C4/Derrick relay. No agent inbox-access or deployed-Kai-route dependency exists. No +kai2 until this owned case is resolved and Parent explicitly releases the next case. Do not use the404 setter, guessed endpoints, obsolete host, consumed token or raw-only challenge adoption. Genuine manager claim/email are Parent-observed; actual refusal/approval/revocation/scoped deletion remain unproved.

## Reuse after authorization

The startup-only tool reuses existing project Playwright/Chromium and esbuild from sibling checkouts. It adds no product dependencies. Install only these isolated temporary SDK dependencies:

```sh
npm install --prefix .tmp/kai-sdk-harness --no-audit --no-fund --ignore-scripts \
  @k-id/core-react@1.0.0 react@19.2.0 react-dom@19.2.0
node --check ops/kai-sdk-startup-qa.mjs
node ops/kai-sdk-startup-qa.mjs --run --out .tmp/new-authorized-startup.json
```

The startup-only tool uses a fresh browser context, fixes the browser API to the new TEST fAPI host, disables fetch redirects, and closes its browser/server. It never loads `KID_SECRET_KEY`. It does not fill forms or redeem claims. Its receipt is private mode 0600 under `.tmp`; no keys, response bodies, tokens, DOBs or emails are recorded. The public TEST key is intentionally public client configuration, not a server credential.

Private receipts are `.tmp/kai-sdk-startup.json` and `.tmp/kai-test-config-gap-20261205.json`. Keep them untracked. Do not rerun merely to obtain a green label or fabricate a consent lifecycle.

## Official contract

- [Official React SDK README](https://github.com/kidentify/k-id-core-sdk-react/blob/main/README.md)
- [Single-use server claim](https://docs.k-id.com/api/endpoints/claim-client-token)
- [Challenge status](https://docs.k-id.com/api/endpoints/get-challenge-status)
- [Current session](https://docs.k-id.com/api/endpoints/get-session)
- [Addressed-session deletion](https://docs.k-id.com/api/endpoints/delete-session)

Avoidable complexity: a second token generator or front-end proxy to work around missing/denied vendor configuration. The simpler path is the official SDK, an existing allowed origin/public key, and the existing server raw client. This waits for a real input rather than creating a fake acceptance path.
