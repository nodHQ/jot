# Railway deployment alternative

Run web, API and the continuous worker in one Railway project/environment. Keep the existing Neon database/object storage and Resend account. Only web needs public networking; a free `*.up.railway.app` address is sufficient, subject to name availability. No Vercel deployment is required.

The initial all-Railway deployment used `usejot.up.railway.app` on 28 November 2026. The frontend subsequently moved to [usejot.vercel.app](https://usejot.vercel.app); the old Railway frontend is stopped. Follow [Vercel deployment](VERCEL.md) for the current hosted topology. Historical all-Railway acceptance evidence remains in [Verification](VERIFICATION.md#railway-deployment-28-november-2026).

## Service settings

Connect every service to this repository's `main` branch, with the repository root as build context. Select the Dockerfile builder and clear automatically detected Bun build/start commands for the Go workspaces.

| Setting                   | `web`                              | `api`                  | `worker`               |
| ------------------------- | ---------------------------------- | ---------------------- | ---------------------- |
| `RAILWAY_DOCKERFILE_PATH` | `docker/web.Dockerfile`            | `docker/go.Dockerfile` | `docker/go.Dockerfile` |
| Start command             | Image default                      | `jot-api`              | `jot-worker`           |
| Pre-deploy command        | None                               | `jot-migrate`          | None                   |
| Healthcheck               | `/api/health`                      | `/api/health`          | None; no HTTP listener |
| `PORT`                    | `3000`                             | `8080`                 | Not needed             |
| `API_ADDR`                | Not needed                         | `[::]:8080`            | Not needed             |
| Public networking         | Generated domain, target port 3000 | None                   | None                   |
| Serverless/sleeping       | Off                                | Off                    | Off                    |

Set `APP_ENV=production` and the same exact HTTPS `APP_ORIGIN` on all three services. After generating the frontend domain, use its literal HTTPS origin on API/worker to avoid a circular deployment dependency on web. Web can use `https://${{RAILWAY_PUBLIC_DOMAIN}}`. The selected initial hostname is `usejot.up.railway.app`; `jot.up.railway.app` was unavailable on 28 November 2026.

Set web's `API_INTERNAL_URL=http://api.railway.internal:8080` at build time and runtime, using the API's actual private DNS name. Its Dockerfile declares this argument; Next rewrites capture it at build time. Rebuild web when changing it. If using a service reference instead, create/rename services before adding references and confirm the resolved value: a stale namespace can silently produce `http://:8080`. Private networking is available at runtime, so builds must not require a live API.

Watch web, shared packages, root manifests/lockfile, its Dockerfile and `.dockerignore` for web rebuilds. Both Go services must watch `apps/api/**` and the Go Dockerfile: the worker implementation lives in `apps/api/cmd/worker`, not `apps/worker`.

## Credentials

Use Railway variables, never repository files or Docker build arguments. API needs `DATABASE_URL`, `DATABASE_URL_UNPOOLED` for migrations, object storage variables and `VIEW_HASH_SECRET`. Worker needs `DATABASE_URL`, `RESEND_API_KEY`, `EMAIL_FROM` and any enabled OpenAI credentials. Share provider settings with the API where used. Web needs no database/storage/provider credentials.

Existing Neon storage uses `S3_BUCKET` with `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. Container-local uploads are ephemeral without a persistent volume. Keep AI disabled while its key is absent, and `CUSTOM_DOMAIN_TARGET` empty until author-domain DNS/TLS is verified separately.

## Client addresses

Railway documents `X-Real-IP` as its client-address header. With public HTTP ingress only on web and a private API, set API's `TRUSTED_PROXY_HEADER=X-Real-IP` and restricted `TRUSTED_PROXY_CIDRS` covering web's actual private address. Railway's IPv6 private network currently uses `fd12::/16`; verify the deployed network before enabling trust. Every service in that isolated environment is trusted. Do not add untrusted workloads, publish the API or create a public TCP proxy.

Next forwards the edge header. API accepts one valid IP only from an allowed peer; missing, malformed, duplicate or comma-separated values fall back to the socket peer. Other deployments retain the default `X-Forwarded-For` chain behavior. Test forged forwarding headers through the public URL before launch; a header alone does not authenticate ingress.

## Acceptance

Apply migrations before starting a new worker revision. Verify API/web health, private DNS, startup logs, Secure session cookies, signup/login, save/publish/read, uploads, scheduling and actual email jobs on the public URL. Check invalid origins and forwarding-header spoofing. The [release gates](RELEASE_READINESS.md) still apply.

Monitor resource usage and remaining credit. A free hostname does not make containers free indefinitely; continued hosting requires sufficient credit or a paid plan. Preparing this setup does not require a plan upgrade.

References: [Dockerfiles](https://docs.railway.com/builds/dockerfiles), [private networking](https://docs.railway.com/networking/private-networking/how-it-works), [ingress specifications](https://docs.railway.com/networking/public-networking/specs-and-limits), [variables](https://docs.railway.com/variables/reference).
