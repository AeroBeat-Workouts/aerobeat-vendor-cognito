# aerobeat-vendor-cognito

Amazon Cognito sign-in for AeroBeat. Implements the `IdentityProvider` seam from
`aerobeat-bsgen-service` (`src/seams/accounts.js`): a bearer ID token in, a verified
identity (`cognito:<sub>`, email) out, or `null`.

AeroBeat owns athletes and tiers (`AthleteStore`); the Cognito adapter only proves
who signed in. Swap it for another provider by implementing the same one function.

JWT verification is local: RS256 against the pool's public keys (cached), checking
issuer, audience, `token_use=id` and expiry. Every valid token then requires a live
Cognito user lookup. User lookup results are never cached, so an unexpired token
cannot authenticate after its user is deleted or disabled.

## Constructor contract

`createCognitoIdentityProvider({ region, userPoolId, clientId, getUser, fetch?, now? })`
requires a `getUser` function; missing or non-function values throw `TypeError` at
construction. Inject an async `getUser(usernameOrSub)` that passes the supplied value
unchanged as Cognito AdminGetUser's `Username` and returns its **raw response**.
After JWT verification, the lookup uses the signed nonempty string
`cognito:username` claim when present (required for federated users such as Google),
otherwise the signed `sub` as a local-user fallback. The response must still match
the signed **subject**, not the lookup username, for example:

```js
{ Enabled: true, UserAttributes: [{ Name: "sub", Value: sub }] }
```

Only `Enabled === true` with a `sub` attribute exactly matching the verified subject
is accepted. Missing users, disabled users and missing or mismatched subjects return
`null`. A lookup error named `UserNotFoundException` also returns `null`; all other
lookup errors propagate, stopping authentication rather than allowing account
creation. Invalid tokens never call `getUser`. The caller owns SDK wiring and IAM
permission for AdminGetUser; this package adds no AWS SDK dependency.

Run the source-only unit suite with `npm test`. It uses local signing keys and fake
lookup responses; it does not call AWS or prove deployed API behavior.

Live pool: `us-east-1_5vfqfRKzQ` (`aerobeat-athletes`), app client `aerobeat-game`.

## Kai TEST transport

The separate `@aerobeat/vendor-cognito/kai-client` export provides the current
server-side Kai TEST transport. It uses only the supplied new TEST host, an
explicit server key and injected HTTP transport. The service's framework-neutral
Kai manager owns consent decisions, parent binding and feature mapping; this
vendor never decides account authority. See `docs/kai-client.md`.

Run `node --test test/kai-client.spec.js` for its offline transport checks. The old
server age-gate adapter is removed, not retained as a fallback. These tests do not
prove an actual configured Kai lifecycle or enable real child accounts.

## License

The code is [MIT](LICENSE), Copyright (c) 2026 Gambit Games LLC.

AeroBeat, the AeroBeat logo and AeroBeat art are trademarks of Gambit Games LLC. The open-source license covers the code only and grants no right to use the AeroBeat name or branding; forks must use a different name.
