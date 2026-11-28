# Local parity work: setup and verification

Status: partial implementation, not a completed parity release. All edits are uncommitted and local. No pushes or deployments were performed. On 28 November, the user separately authorized production migrations without a backup and restarting localhost with production credentials; see the follow-up below. Tests still use isolated data.

## Isolation

Testing uses a dedicated PostgreSQL cluster at `/private/tmp/jot-parity-pg`, bound to `127.0.0.1:55439`, database/user `postgres`/`jot_local`. The disposable test URL is `postgres://jot_local@127.0.0.1:55439/postgres?sslmode=disable`. Integration tests create/drop their own schemas. Local smoke fixtures use the same isolated cluster and dedicated accounts, never production data. Storage is `/private/tmp/jot-parity-uploads`. Email is disabled for HTTP smoke runs; existing mail transport tests use mocked adapters, not live delivery.

Never source the repository's production `.env`. Start Go commands using `env -i` with PATH/HOME/TMPDIR and the explicit local `DATABASE_URL`. Use `bun --no-env-file` for local scripts. The root build script explicitly loads `.env`, so verification additionally overrides database URLs and all provider credentials with isolated/empty values before invoking it.

Local processes used:

- API: `127.0.0.1:55440`, `APP_ORIGIN=http://127.0.0.1:55441`.
- Next.js: `127.0.0.1:55441`, `API_INTERNAL_URL=http://127.0.0.1:55440`.
- Existing worker with the same local database and all external credentials absent.

Run `go run ./cmd/migrate` from `apps/api` only with that explicit local database. Migrations 007–014 introduce draft history, reader preferences/search, lists, highlights, narration, analytics, repeated appreciation and edition anchors. They are additive; no published edition is rewritten.

## Narration setup

Browser narration requires no credentials. Its voices and support vary by browser/device, and it cannot produce downloadable audio.

For server audio, provision an Azure Speech **F0** resource manually and set these server-only variables in a separate local configuration:

- `AZURE_SPEECH_KEY`: resource key.
- `AZURE_SPEECH_REGION`: resource region, for example `eastus`.
- `AZURE_SPEECH_TIER=F0`: explicit acknowledgement of a free-tier resource.
- `AZURE_SPEECH_VOICE=en-US-JennyNeural`: optional voice override.

Both API and worker need that configuration. No key belongs in a `NEXT_PUBLIC_` variable. The application cannot inspect Azure billing configuration: the operator must verify the resource is actually F0. The application reserves at most 450,000 characters/month, including a conservative chunk allowance, and never changes a resource tier. Share this resource only if other consumers' usage is separately accounted for. Quota reservations are not refunded on failures to avoid accidental overspending. Interrupted synthesis falls back to device narration rather than automatically spending again. Generated audio lives in the local database, shared by article edition and voice.

No real Azure credentials were supplied or exercised. Real voice quality, resource authentication and device playback remain unverified.

## Final local results

- Final `bun run verify`: passed; 306 web tests, 5 tooling tests, Go integration tests, type checks, vet and production builds.
- Full Go race suite: passed. Follow-up race checks also passed after the final anchor/history and list-visibility changes.
- Expanded full-stack smoke: all 20 scenarios passed through localhost Next.js and Go with the worker publishing scheduled content.
- Formatting, source policy, container configuration, and diff whitespace checks: passed.
- Temporary web/API/worker services and the isolated PostgreSQL cluster were stopped after verification. Test data/logs remain under `/private/tmp`; no production resources were used.

## Verification evidence

- `bun run verify`: source policy, Next type generation/TypeScript, Go vet, tooling/web/Go tests and production builds. Logs: `/private/tmp/jot-parity-final-verify.log`.
- `go test -race ./...` with `JOT_TEST_DATABASE_URL`: passed, including HTTP API integration tests (302 seconds). Log: `/private/tmp/jot-parity-race.log`.
- Follow-up race tests for migration backfills, overlapping anchors, history/resume and highlight isolation: passed. Log: `/private/tmp/jot-parity-followup-race.log`.
- `bun run check:containers`: passed (configuration rendering only; no production containers started).
- `bun run format:check` and `git diff --check`: recorded with final checks.
- Local full-stack smoke: existing author/reader/anonymous scenarios plus new list, follow, history, checkpoint, analytics and fallback checks. Logs: `/private/tmp/jot-parity-smoke.log` and `/private/tmp/jot-parity-expanded-smoke.log`.

Transport mocks cover Azure malformed responses/authentication errors. Local narration API tests cover missing credentials, authentication, idempotency, exhausted quota and changed editions. Safe-fetch tests reject loopback/private/special destinations; comprehensive redirect and timeout transport tests remain. Offline worker tests reject interception of private routes and APIs. Physical installation, airplane mode, storage exhaustion and visual theme/accessibility acceptance remain unverified.

Initial verification had no browser coverage. The subsequent desktop session controlled installed Dia using native accessibility tools; see the follow-up below. Full visual acceptance remains incomplete.

## Known gaps

The dated checklist is authoritative. Stage 3 publications/editorial/newsletters, social/email-code identity adapters, moderation, notification inbox/preferences and review grants are not implemented. Some delivered categories have remaining pagination, UI, error-state or device acceptance work. In particular, do not claim comprehensive Medium parity or launch readiness based solely on passing existing tests.

## Production migration and Dia follow-up - 28 November 2026

User explicitly authorized production migrations, waived a backup, and approved restarting the localhost API against production. No backup was created. Production migrated from version 006 through 015. The initial attempt rolled back because PostgreSQL 18 index maintenance restricted the search path used by nested search functions. Migration 008 now captures the creation search path, and 015 applies that fix for databases already migrated. A restricted-search-path regression test covers the failure mode.

Before and after: 2 users, 22 posts, 8 published revisions; the published-content checksum was unchanged. Backfills created 2 private default lists and 22 draft baselines. No historical published editions were rewritten. The localhost reading-list failure also involved an old API binary returning 404 for the new routes. Restarting the current API fixed that routing mismatch. Dia then showed the default private Reading list and the analytics empty state on localhost:3000.

All browser mutations below used disposable accounts at 127.0.0.1:55441 with isolated PostgreSQL on port 55439 and API on 55440, with provider credentials absent. The production-connected localhost services were only used to inspect the repaired pages.

Observed in Dia:

- Reader sign-in and dashboard navigation.
- Creating a list, changing its visibility, and saving an article into it with success feedback. Description persistence was not separately confirmed.
- Article appreciation displayed 1/50; device narration controls and the missing-server-credentials fallback were visible. Audio quality was not evaluated.
- Explicit article download, offline library entry, and full cached article rendering after stopping the isolated web server; reconnecting returned to the online page.
- Draft autosave, named checkpoint, preview, side-by-side text comparison and confirmed restore. Browser restore used unchanged checkpoint content; differing-content isolation has API test coverage.
- URL import rejected a loopback URL with “Private network URLs are not allowed” and preserved the existing draft.

Browser-discovered fixes: YouTube frames now send an origin referrer instead of suppressing it; error 153 disappeared, but the fixture video then reported unavailable, so successful provider playback is not accepted. A DOM regression verifies click-to-load, constrained embed URL, referrer policy and sandbox. Offline exports now preserve root/body font classes, include allowed Fontshare assets and restrict fallback link color to navigation; the revised offline styling still needs a fresh offline visual check.

Follow-up automated checks: 307 web tests passed (1,675 assertions); TypeScript and database migration race tests passed (including the restricted-search-path regression). Earlier complete verify, full Go race and 20-scenario HTTP smoke results above predate these browser fixes. Physical-device installation, real Azure synthesis, exhaustive themes/fonts, mobile/tablet layouts, storage exhaustion, offline logout/update, all embed providers, and full keyboard/screen-reader acceptance remain unverified. This is not a zero-risk release assurance or a complete parity implementation.

Local service distinction: localhost:3000/API 8081 use the explicitly approved production configuration. Ports 55441/55440 use disposable local data. JOT_TEST_DIST_DIR=.next-parity isolates the browser-test Next build output from the normal dev server.

## UI follow-up - 28 November 2026

Fixed the inline author-name/link collision; added mobile gutters to narration, responsive list/topic forms, spaced list cards, aligned analytics controls and padded table cells. Main listen/create actions use primary buttons; refresh/retry use secondary; utilities use tertiary. Embed cards have a compact provider heading and original link rather than a raw URL. Existing fonts, colors and button components are retained.

Device narration now selects an available known female voice, exposes a voice selector, and chunks at sentence/word boundaries. Dia showed Karen selected on this Mac. Device speech quality is not equivalent to neural server speech; Azure Jenny still requires configured F0 credentials. Voice selection and chunking regression tests pass.

Dia loaded the revised article and voice selector. YouTube error 153 did not recur; the fixture still reports “This video is unavailable”, so successful video playback remains unverified. The iframe uses YouTube's recommended strict-origin-when-cross-origin policy; an original-video link is always available. Full mobile visual acceptance remains pending. Follow-up: 309 web tests passed; TypeScript passed.
