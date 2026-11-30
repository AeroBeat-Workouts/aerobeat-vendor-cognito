# aerobeat-vendor-cognito

Amazon Cognito sign-in for AeroBeat. Implements the `IdentityProvider` seam from
`aerobeat-bsgen-service` (`src/seams/accounts.js`): a bearer ID token in, a verified
identity (`cognito:<sub>`, email) out, or `null`.

AeroBeat owns athletes and tiers (`AthleteStore`); this repo only proves who signed in.
Swap it for another provider by implementing the same one function.

Verification is local: RS256 against the pool's public keys (cached), checking issuer,
audience, `token_use=id` and expiry. No AWS call per request.

Live pool: `us-east-1_5vfqfRKzQ` (`aerobeat-athletes`), app client `aerobeat-game`.

## License

The code is [MIT](LICENSE), Copyright (c) 2026 Gambit Games LLC.

AeroBeat, the AeroBeat logo and AeroBeat art are trademarks of Gambit Games LLC. The open-source license covers the code only and grants no right to use the AeroBeat name or branding; forks must use a different name.
