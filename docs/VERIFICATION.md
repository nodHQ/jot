# Verification

This page records checks against specific revisions and environments. For the steps to verify a new deployment, see [Operations](OPERATIONS.md#release-gates).

## Vercel cutover, 28 November 2026

Deployed source `320d3dd6c85e6113fc9fb3ce1caa34966d51f223` at [usejot.vercel.app](https://usejot.vercel.app). Vercel serves the frontend; Railway runs the Go API and worker in Singapore. Existing Neon database/storage and Resend remain in use. The old Railway frontend is stopped and its GitHub source disconnected. The free `jot.vercel.app` hostname was already assigned elsewhere.

- [CI run 46116705896](https://github.com/toovinod/jot/actions/runs/46116705896) passed both verification and container jobs, including 296 frontend tests, 5 tooling tests, Go/database/race tests, production builds and both source and container HTTP smoke checks. New tests cover authenticated origin access and visitor-address parsing.
- Twenty-three live checks passed through the Vercel hostname, followed by account/content cleanup. Coverage includes signup, secure session cookies, login/logout, invalid origins, anonymous access, draft persistence/conflicts/privacy, revocable draft links, publication and server-rendered reading, snapshot isolation, engagement, comments, edition restore, feeds, sitemap, validated ZIP export, password reset/session revocation and token replay rejection.
- A valid 5,763,023-byte PNG passed through Vercel to Neon object storage and returned identical bytes anonymously. A separate small cover upload also passed. A 5.5 MB JSON request (including whitespace padding) saved the full supported 500,000-byte text document, which was read back intact. These checks exercise external routing beyond the function body-size limit.
- The actual Railway worker completed verification, subscription confirmation, newsletter and password-reset jobs. Generated verification links used the new Vercel origin. Resend reported all four emails delivered to the owner's approved Gmail inbox/alias. Confirmation, reset and one-click unsubscribe tokens were exercised; Gmail UI was not automated.
- A scheduled post was published by the independent worker on its normal minute pass and became publicly readable. The disposable account and its posts/assets were deleted; a subsequent database check confirmed the account was absent.
- Direct public API requests without a proxy credential were rejected while read-only health remained available. Vercel overwrote forged proxy credentials and forwarding addresses. Forged client IPs did not add anonymous reader keys; the stored HMAC matched an independently observed client address. The API no longer trusts the former private frontend CIDR.
- Dia checked login rendering and required-field validation, then the actual published reader page and its hydrated subscription form. The reader had no horizontal overflow at 375 by 812, and mobile navigation opened and closed. The temporary viewport was reset. Authenticated editor UI coverage comes from the earlier local browser pass and mounted tests, rather than a repeated live editor UI pass.

AI and author custom domains remain disabled. Backup/restore, alerts, broad email suppression/abuse controls, physical-device accessibility and capacity checks remain the [public-launch gates](RELEASE_READINESS.md#work-before-public-launch). No test suite establishes that every possible bug or failure mode is absent.

## Railway deployment, 28 November 2026

Historical deployment before the Vercel cutover: source `6dab8f5d432ca790db63d83b74a083163138068f` at `usejot.up.railway.app`. Web, Go API and continuous worker report healthy in one Railway project, with Singapore selected beside Neon. Only web exposes a public HTTP domain. API migrations completed successfully. Resend uses the existing verified sender domain.

- [CI run 46113689614](https://github.com/toovinod/jot/actions/runs/46113689614) passed both `verify` and `containers`: formatting, source policy, TypeScript, Go vet, frontend/tooling/backend/database tests, Go race tests, production builds, source HTTP integration and container/Caddy smoke. Metadata tests now isolate their origin environment instead of assuming CI leaves it unset.
- Live checks used only newly created disposable accounts and their posts in the hosted database. Existing accounts/content were not modified. Signup, login/logout, Secure/HttpOnly/SameSite cookies, anonymous access rejection and invalid-origin rejection passed through the public HTTPS frontend.
- Draft saves, stale revision rejection, draft privacy, revocable sharing links, publishing and public HTML, published-versus-draft separation, likes, bookmarks, comment create/delete, edition history/restore, RSS, author RSS and sitemap passed.
- A generated PNG uploaded to the actual Neon bucket and returned identical bytes through anonymous HTTPS retrieval. ZIP export was downloaded, validated as a ZIP archive and inspected for the expected Markdown.
- Actual Railway worker jobs sent verification, subscription confirmation, newsletter and password-reset email to the owner's Gmail inbox (including test aliases). Resend reported all eight test messages delivered. Queued tokens were read only for the disposable accounts to exercise confirmation/reset links; Gmail UI was not automated. Reset rejected token replay and the old password/session; the new password logged in. One-click unsubscribe passed.
- A post scheduled through the public API was published by the independently running worker on its normal one-minute pass, and its public response matched the saved title. All disposable accounts and their content were removed after testing.
- Forged `X-Real-IP`/`X-Forwarded-For` values did not create additional anonymous view keys. The stored HMAC was independently compared with the actual edge client address from Railway HTTP logs and matched; neither the address nor the secret was disclosed. Restricted private-peer trust and `X-Real-IP` mode are configured on API.
- Browser acceptance checked the deployed signup/login screens and a real published reader page. The reader rendered at desktop size and a 375 by 812 mobile viewport without horizontal page overflow; mobile navigation was exercised and the viewport restored.

AI remains disabled because its provider key is absent. Author custom domains remain disabled pending separate DNS/TLS acceptance. This pass does not cover load testing, physical mobile devices, a complete accessibility audit, backup restoration, alert delivery or bounce/complaint suppression. See the remaining [release gates](RELEASE_READINESS.md#work-before-public-launch). A free Railway hostname does not provide indefinite free container hosting; monitor trial credit and billing.

## Release readiness pass, 27 November 2026

Checked `0b1f523` plus the local RSS-test and formatting-exclusion changes. The full feature coverage and remaining launch work are in [Release readiness](RELEASE_READINESS.md).

- `bun run verify` passed with an isolated local PostgreSQL 14.19 database: source policy, TypeScript, Go vet, 294 frontend tests, 5 tooling tests, Go unit/database tests, and production builds for the web app, API and worker.
- `go test -race ./...` passed with `JOT_TEST_DATABASE_URL` set to that disposable database. Database integration tests were exercised rather than skipped.
- The optimized frontend, API and independent worker passed all 18 HTTP smoke checks, including scheduled publication, private/public separation, uploads, reader interactions, moderation, subscriptions, custom-domain routing, feeds, export and account deletion.
- A separate provider-enabled pass used the same disposable database and the configured Resend sender. Signup verification, password recovery and session revocation, subscription confirmation, full-post newsletter delivery and one-click unsubscribe passed through the actual API and worker. Resend reported all four application emails delivered to the owner's approved test recipient. Tokens were read from the queued email requests to validate the generated links; the recipient's Gmail UI was not automated.
- A generated PNG uploaded to the configured Neon object storage bucket, returned identical bytes to an anonymous HTTPS request, and became unavailable after account deletion removed it. Only the test account/object were created and removed; the hosted application database was not used for test records. System curl with normal TLS validation was used for retrieval because the local Python installation lacked the required certificate chain.
- Dia checked login, the dashboard, new-page creation, title/subtitle and text editing, saved draft persistence, appearance settings, preview, publishing and the actual reader page. At 375 by 812 CSS pixels, the editor, settings sheet, pages drawer, library, landing calls to action, discovery and reader page were exercised or visually inspected. These are desktop browser emulation checks, not physical iOS/Android testing. A focus/`aria-hidden` warning during the open-settings desktop-to-mobile transition remains a UI accessibility follow-up.
- Formatting and Compose configuration passed. The earlier JavaScript audit in this review reported no vulnerabilities across 328 packages; a fresh official Go vulnerability scan also reported none.
- The RSS rewrite test initially assumed API port 8080 and failed with the isolated stack's configured port. It now checks the configured origin. Ignored local design notes were excluded from formatting so they no longer fail the release gate. Both corrected checks passed.

Live OpenAI requests, real author-domain DNS/TLS, production backup restoration, load/capacity testing and target-host deployment verification remain outside this pass. The local Docker daemon was stopped, so container runtime evidence comes from the [passing CI run for the base revision](https://github.com/toovinod/jot/actions/runs/44924365977), not a fresh local container run. For deployment, also require passing CI for the exact candidate commit.

## Source checkout, 21 November 2026

- At `6c61b94`, all 294 frontend tests passed with Bun 1.4.4. A fresh local clone passed `bun install --frozen-lockfile`, `bun run db:migrate`, and startup of the web app, API, and worker via `bun run dev` against a disposable PostgreSQL 14.19 instance.
- The Go suite passed with `JOT_TEST_DATABASE_URL` set to the disposable database, including database integration tests.
- The HTTP smoke passed all 18 checks against the running source stack, including image upload, draft isolation, public page rendering, scheduled publication by the worker, RSS, and account deletion. It used disposable database fixtures for email tokens and custom-domain verification.
- Both Compose configurations resolved successfully. This pass used native PostgreSQL for runtime tests. Container startup, live OpenAI and Resend requests, and public DNS and TLS were outside this pass.

## Initial implementation, 10 November 2026

- Official `bunx create-turbo@latest` scaffold with Bun workspaces; provenance in `SCAFFOLD.md`.
- Frozen Bun installation, Prettier/Go formatting, source policy, strict TypeScript including unused symbols, and Go vet.
- Workspace tests: 43 frontend tests with 224 assertions, 5 tooling tests with 24 assertions, plus Go unit tests.
- Go race tests against an isolated Postgres database. Coverage includes cross-account access denial, stale and concurrent saves, private draft/public snapshot separation, revisions, account recovery/session revocation, quotas, email confirmation/unsubscribe, cancellation, job leases/fencing/retries and mocked provider requests.
- Held-request shutdown tests verify that the API waits for active requests and closes connections after the shutdown deadline.
- Full Turborepo production build: Next.js on Bun, Go API and independent Go worker.
- Cross-service HTTP smoke against both the development frontend and optimized production frontend. The final review reran the optimized frontend smoke, including actual public HTML/profile pages, editor image document persistence, compact list/history contracts, session/origin handling, publishing, draft isolation, ETags, reactions/comments/bookmarks, revisions and unpublish visibility.
- Actual-process image tests: anonymous denial, SVG rejection, PNG upload, public retrieval, exact byte round-trip and immutable cache headers.
- Root seed script first creates missing fixtures, then skips those fixtures on repeat without overwriting existing writing or account details.
- Compiled worker starts independently and consumes a harmless diagnostic job into its expected failed state for an unsupported job kind.
- Dia browser checks: login, blank canvas, rich HTML paste with headings/bold/lists/code, autosave, page-section controls, theme selection, publishing and public reading. The selected blue accent and light background were verified from rendered computed styles.
- Review browser checks: rich image paste survived autosave/reload, compact history rendered, and unsaved writing survived an intentional API outage followed by Back/Forward navigation and explicit recovery. Direct browser file upload was blocked by the extension's file-access setting; real multipart upload passed through HTTP smoke.
- Additive migrations upgraded the existing preview database and passed a repeated migration run. Integration tests cover schema 1 upgrades, multiple summary backfill batches and transactional rollback on historical slug collisions.
- Final Bun audit: 222 packages, no reported vulnerabilities. Official Go scanning found no reachable vulnerabilities; the module-only OpenPGP advisory does not affect the bcrypt code imported by Jot.
- Compose configuration, shell syntax and official Caddy configuration validation. A live Caddy proxy probe confirmed that spoofed forwarded client-identity headers are replaced or removed.

The initial implementation review corrected concurrent-save acknowledgements, password-reset/session races, rate-limit key bounds and expiration, exhausted-job cleanup, cancelled-job fencing, production image decoder registration, encoded author routing, server-side API configuration and theme/accent cascade priority. The subsequent severity-based review fixed 37 additional grouped findings. See `CODE_REVIEW.md` for their impact, fixes, regression evidence and verification boundaries.

### Limits of the 10 November run

The 10 November review used controlled provider responses. Hosted Postgres and storage were subsequently verified as described below, and real Resend application emails were verified in the 27 November pass above. Live OpenAI requests remain unverified. Clipboard structure is preserved within the supported editor schema. App-specific styles and private images can require manual review or re-upload. Uploaded clipboard attachments can move after pasted text, with an explicit warning.

The Docker daemon was stopped during this run, so it covered container configuration only. The full stack was exercised on 14 November, as recorded below.

See the [code review record](CODE_REVIEW.md) for the findings from this run.

## Neon setup verification, 14 November 2026

- `neon deploy` confirmed the production branch matched `neon.ts` and pulled the pooled and direct Postgres URLs plus Object Storage credentials into the ignored root `.env`.
- The production build completed all three tasks. The optimized web app, compiled API and worker started with the isolated Neon verification branch.
- Migrations used the direct Neon URL. The cross-service HTTP smoke used the pooled URL and passed signup/login, draft updates, publishing, public rendering and unpublish. A multipart PNG upload reached the Neon `jot` bucket and an anonymous GET returned the original bytes. The bucket listing confirmed the object existed.
- The same migrations applied to the production branch. Production health and public post queries were verified without creating test records there.
- Workspace tests, TypeScript, Go vet, formatting, Compose configuration and frozen installation passed. Bun audit reported no vulnerabilities across 251 packages.

## Version refresh verification, 14 November 2026

- The production build, workspace tests, formatting, TypeScript and Go vet passed with GPT-6 Luna configured. The OpenAI client test verified that the Responses request selected Luna with storage disabled. A live request requires an OpenAI API key.
- The complete Docker stack built and started with PostgreSQL 18.7, Alpine 3.24.4 and Caddy 2.11.9. Go database integration tests passed on PostgreSQL 18.7. The HTTP smoke through Caddy passed signup, image upload and public read, publishing and unpublish. The Docker context test verified that nested environment files stay excluded.
- The JavaScript registry audit found no vulnerabilities across 250 packages. Go's vulnerability scanner reported no vulnerabilities.
