# Genuine Kai TEST SDK startup check

Owner: `aerobeat-web-assembly-fchaw.3`. This is a temporary vendor QA tool, not product UI or consent acceptance. It mounts the official published SDK, without a server secret or a declaration that could change product settings.

## Current result — December 6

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

Parent/C4 must establish the officially supported TEST helper or enablement for the new host, because the documented helper returned404. Do not try guessed endpoints or the obsolete host. Resume only an actually owned challenge when supported and authorized; never replay its consumed token. The genuine pending claim exchange is already proved, but refused/approved/session/revoked/hard-delete states remain unexercised. Do not change vendor settings, emulate signatures, proxy front-end API calls, invent tokens/IDs, or put the server secret in the browser.

Use only documented synthetic TEST helpers for any consent action. Do not send real email, register a person, or assume hard-delete enablement. Empty HTTP 200 for an enabled addressed-session hard delete has limited scope; `NOT_FOUND` is not physical-erasure proof.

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
