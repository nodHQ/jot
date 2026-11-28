# Vercel frontend with Railway API and worker

Deploy `apps/web` to Vercel and keep the Go API and continuous worker on Railway. Neon and Resend remain unchanged. Vercel's free application hostname is subject to availability; `usejot.vercel.app` is assigned to this project.

## Frontend

Link the GitHub repository, select Next.js and set the root directory to `apps/web`. Use `bun run build` and install from the workspace root with `cd ../.. && HUSKY=0 bun install --frozen-lockfile`. The repository pins its Bun version in `package.json`.

Set these private production environment variables:

| Variable           | Value                                                               |
| ------------------ | ------------------------------------------------------------------- |
| `APP_ORIGIN`       | The exact public HTTPS frontend origin                              |
| `API_INTERNAL_URL` | The API's public Railway HTTPS origin, without a trailing slash     |
| `API_PROXY_SECRET` | A random credential of at least 32 characters, identical on the API |

Do not add database, object storage or email provider credentials to Vercel. Rebuild when changing the API origin: Next.js rewrites capture it at build time. `apps/web/vercel.json` selects Singapore and adds the credential as a **request** header at the routing layer for API, media and RSS rewrites. It overwrites incoming credentials and never exposes the secret as a response header or URL. Server-side public reads attach the same credential explicitly.

Keep these routes as external rewrites. Passing uploads or document saves through a function or routing middleware introduces a body-size limit below Jot's supported request sizes. Verify a real upload larger than 4.5 MB after deployment.

## Backend

Use the API and worker setup in [Railway deployment](RAILWAY.md). Configure the API's `API_PROXY_SECRET` **before** publishing its HTTPS endpoint. The API rejects unauthenticated public requests except read-only `/api/health` probes. A previously configured private trusted peer can continue working during migration; clear `TRUSTED_PROXY_CIDRS` when the old frontend is retired if no private proxy remains.

The authenticated Vercel proxy supplies `X-Vercel-Forwarded-For`, which Vercel overwrites at its edge. The API accepts one valid IP only with the shared credential. Railway's `X-Real-IP` identifies the Vercel hop on this path and must not be used as the reader's address. Verify view deduplication and forged forwarding headers through the deployed frontend.

API and worker need the same new `APP_ORIGIN` for origin checks and generated email links. Cookies remain host-only; users sign in again on the new hostname. Do not point preview deployments at production with write access unless their origin is intentionally supported.

## Cutover checks

Before switching the origin, verify the new frontend serves public pages and proxies health successfully. Then switch API and worker to the new origin, verify login, saves, publish/read, storage, RSS, email links and worker jobs, and retire the old frontend only after acceptance. Direct public API requests and forged proxy credentials must fail. Record the deployed revision and results in [Verification](VERIFICATION.md).

References: [Vercel external rewrites and origin protection](https://vercel.com/docs/routing/rewrites), [request header transforms](https://vercel.com/docs/project-configuration/vercel-json), [request headers](https://vercel.com/docs/headers/request-headers).
