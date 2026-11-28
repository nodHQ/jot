# Release readiness

Reviewed on 27 November 2026 against `0b1f523` plus the local validation and documentation changes described below. This is a release checklist, not a guarantee that every browser, failure mode or load level is covered.

## Current decision

As of 28 November 2026, the hosted instance is [usejot.vercel.app](https://usejot.vercel.app). The frontend runs on Vercel; the Go API and continuous worker run on Railway in Singapore beside the existing Neon database/storage. The API's HTTPS origin requires a private proxy credential. The old Railway frontend is stopped and disconnected from GitHub. `jot.vercel.app` was unavailable.

Deployed source `320d3dd` passed [verification and container CI](https://github.com/toovinod/jot/actions/runs/46116705896), plus live acceptance through Vercel recorded in [Verification](VERIFICATION.md#vercel-cutover-28-november-2026). The tested core workflows support an initial pilot; operational gates below remain before a broad public launch. See [Vercel deployment](VERCEL.md) for configuration.

## Feature verification

| Feature area            | Result and coverage                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build and static checks | Production builds for web/API/worker, TypeScript, Go vet, source policy, formatting and Compose configuration passed.                                                                                                                                                                                                                                                                                      |
| Frontend                | All 296 tests passed, including mounted editor, draft recovery, Markdown/rich paste, AI UI states, navigation, account and reader components.                                                                                                                                                                                                                                                              |
| Backend and persistence | Go tests and race tests passed with `JOT_TEST_DATABASE_URL` set to a disposable local PostgreSQL 14.19 database. Integration tests were not skipped.                                                                                                                                                                                                                                                       |
| Runtime feature smoke   | All 18 checks passed through the optimized Next frontend, Go API and independent worker. Covers signup/login, ownership, origins, uploads, concurrent-save conflicts, publishing/draft isolation, editions/restore, discovery/tags, likes/bookmarks, comments/replies/moderation, views, draft links, long documents, subscription state, scheduled publishing, RSS, sitemap, export and account deletion. |
| Real email              | The actual Jot worker sent verification, password reset, subscription confirmation and a full newsletter to the owner's approved test address through Resend. Resend reported all four delivered. Links/tokens, reset session revocation, old-password rejection, one-click unsubscribe and account deletion passed.                                                                                       |
| Real object storage     | A generated PNG was uploaded to the configured Neon bucket, anonymously read with byte-for-byte comparison, and removed by account deletion. The local provider pass used a disposable database; the deployment pass used and removed temporary hosted accounts, including a 5.7 MB upload.                                                                                                                |
| AI                      | Controlled provider and database tests passed, including chat/edit parsing, privacy, budgets, job ownership and separate worker lanes. Live OpenAI remains untested because the key is absent.                                                                                                                                                                                                             |
| Custom domains          | DNS validation, verification state, routing, allowed-host checks and restricted reader origins passed in controlled tests and HTTP smoke. Real public DNS/TLS remains pending.                                                                                                                                                                                                                             |
| Dependencies            | The JavaScript registry audit earlier in this review found no reported vulnerabilities across 328 packages. A fresh official Go vulnerability scan reported none.                                                                                                                                                                                                                                          |
| Browser                 | Dia login, dashboard, new-page creation, title/subtitle editing, text entry, autosave, appearance, preview, publication and public reading passed. At 375 by 812 CSS pixels, editor controls, settings and pages drawers, library, landing calls to action, discovery and public reading were checked. Physical mobile devices and a full accessibility audit remain outside this pass.                    |

The original local bulk smoke used local disk and disabled provider keys. Real Resend and Neon storage were exercised separately against the disposable database, and again through the deployed Vercel frontend using temporary hosted accounts that were deleted afterward. Email confirmation tokens were taken from the actual queued requests to exercise the generated links; this did not automate the recipient's Gmail UI. Python's bundled certificate store could not validate the storage endpoint, so public retrieval was rerun with system curl and normal TLS verification. Docker runtime was not rerun locally because the daemon is stopped; the latest observed CI container run is linked below.

## Work before public launch

| Area                    | Remaining work                                                                                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Website and hosting     | Vercel frontend and Railway backend hosting, free hostname, HTTPS, private origin protection and live core-flow acceptance are complete. Monitor both hosting accounts and Railway credit/billing. |
| Database and uploads    | Use the intended Neon connections or another supported database/storage setup. Configure backups and retention, perform a restore rehearsal and verify least-privilege access.                     |
| Monitoring and rollout  | Alert on health failures, queue age, failed jobs and provider errors. Rehearse worker restart, graceful shutdown and schema-compatible rollback.                                                   |
| Email operations        | Complete bounce/complaint reconciliation and suppression before broad newsletter sending. These provider webhooks are not implemented in the application.                                          |
| Abuse and support       | Establish an instance support/security contact, reporting and site-wide moderation. Author-level comment blocking does not provide instance administration.                                        |
| Traffic protection      | Configure ingress limits. API limits are per process; replicas require shared or perimeter enforcement.                                                                                            |
| Browser acceptance      | Repeat the core flow on physical iOS/Android devices and the chosen production hostname. Finish real clipboard/file-chooser and assistive-technology acceptance checks.                            |
| Optional AI             | Keep disabled unless a live model request, failure handling and spending controls have been checked with the intended API account.                                                                 |
| Optional author domains | Keep disabled unless real DNS ownership, TLS issuance and reader flows have been verified on the public ingress. Mocked DNS/database verification does not prove certificate issuance.             |

## UI and product follow-up

- Dashboard totals currently load at most 2,000 posts per author. Large accounts can see partial totals. This is a known limit to address before supporting that volume.
- Dia emitted an `aria-hidden`/focus warning when resizing an open desktop settings panel into its mobile sheet. The sheet and pages drawer remained usable; focus transfer across that breakpoint needs an accessibility follow-up.
- Detailed reader analytics, following authors, video and password-protected posts are deferred product features. They are not required for the implemented publishing workflow.
- UI regression tests cover mounted editor actions, recovery, navigation, account screens and reader interactions. They do not replace real-device accessibility and clipboard checks.

## Documentation and repository

The README, architecture, API and operations guides are repository Markdown and can serve as the GitHub documentation; a separate GitHub Pages site is not required. This pass adds this checklist, refreshes verification evidence, and clarifies website origins versus verified sending domains. Instance-specific secrets remain outside Git.

The base revision `0b1f523` passed both verification and container jobs: [CI run](https://github.com/toovinod/jot/actions/runs/44924365977). For deployment, require a passing CI run for the exact candidate commit; an older run does not cover later changes.

## Validation maintenance

- The RSS rewrite test now uses the configured API origin rather than assuming port 8080. This allows verification against isolated servers and custom deployment ports without changing runtime behavior.
- Formatting excludes local design-note directories that are outside the shipped source, so ignored design scratch files do not fail the release formatting gate.
