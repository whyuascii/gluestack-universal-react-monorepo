# Deploying

This template is **Docker-first and provider-agnostic**. You build two
container images and run them wherever you like. AWS/Pulumi is included as one
optional reference — not the only path.

## 1. What you deploy

| Unit         | What it is                      | How it ships                                  |
| ------------ | ------------------------------- | --------------------------------------------- |
| **API**      | Fastify + oRPC server (`:3030`) | Docker image from `apps/api/Dockerfile`       |
| **Web**      | Next.js SSR app (`:3000`)       | Docker image from `apps/web/Dockerfile`       |
| **Database** | PostgreSQL                      | **External managed service** (you provision)  |
| **Mobile**   | Expo / React Native app         | EAS Build → App Store / Play Store (separate) |

- The two images are built from the **monorepo root** as the build context
  (the Dockerfiles use `turbo prune` to slim each app).
- The API image runs migrations then starts the server
  (`apps/api/scripts/start.sh`).
- **Postgres is never containerized in production.** Use a managed provider
  (Supabase, Neon, RDS, Cloud SQL, ...) and point `DATABASE_URL` at it with
  `?sslmode=require`.
- **Mobile is a separate track** — it does not deploy with the containers. See
  the Mobile section at the end.

---

## Path A — Portable Docker (recommended)

Works on any host or registry. Build once, run anywhere.

### Build and push images

Log in to your registry first, then run the helper script:

```bash
# GHCR example
echo "$GHCR_TOKEN" | docker login ghcr.io -u <you> --password-stdin

REGISTRY=ghcr.io/you ./scripts/deploy.sh both      # builds + pushes api and web
REGISTRY=ghcr.io/you IMAGE_TAG=v1.2.3 ./scripts/deploy.sh api
```

`scripts/deploy.sh` builds `apps/<app>/Dockerfile`, tags each image with an
immutable tag (short git sha by default) plus `latest`, pushes both, and prints
copy-paste rollout commands. Run `./scripts/deploy.sh --help` for options. It is
registry-neutral — the same command works for Docker Hub, ECR, GCR, etc. (just
change `REGISTRY`).

### Run the images

**On a single VPS** with `docker-compose.prod.yml` (no dev bind-mounts, no
bundled Postgres):

```bash
# Build locally and run:
docker compose -f docker-compose.prod.yml up -d --build

# Or pull pre-built images from your registry:
REGISTRY=ghcr.io/you IMAGE_TAG=v1.2.3 docker compose -f docker-compose.prod.yml pull
REGISTRY=ghcr.io/you IMAGE_TAG=v1.2.3 docker compose -f docker-compose.prod.yml up -d
```

**On a managed container host**, point the platform at your pushed images
(`<registry>/api` and `<registry>/web`). Any host that runs a container works:

| Host                 | Good fit for          | Notes                                           |
| -------------------- | --------------------- | ----------------------------------------------- |
| **Fly.io**           | API + web             | Global, cheap; `fly deploy` per app             |
| **Render**           | API + web             | Simple; auto-deploy from image or repo          |
| **Railway**          | API + web             | Fast setup; per-service env vars                |
| **A VPS + Compose**  | Everything on one box | Use `docker-compose.prod.yml` above             |
| **AWS ECS**          | API (and web)         | `aws ecs update-service --force-new-deployment` |
| **Google Cloud Run** | API + web             | Serverless containers, scale-to-zero            |
| **AWS App Runner**   | API                   | Used by the Pulumi reference (Path C)           |

Whatever you choose, set the environment variables below and give the API
network access to your managed Postgres.

---

## Path B — CI/CD (GitHub Actions)

A build-and-push workflow at **`.github/workflows/deploy.yml`** builds both
images and pushes them to the GitHub Container Registry (GHCR) on push to
`main`. The intended flow:

1. CI (lint / typecheck / test) runs and must pass.
2. `deploy.yml` builds `apps/api` and `apps/web` images and pushes them to
   `ghcr.io/<owner>/<repo>-{api,web}` tagged with the commit sha and `latest`.
3. Your host redeploys from the new image — either automatically (a managed
   platform watching the tag) or via a follow-up step (e.g. an ECS
   `force-new-deployment`, or a Fly/Render/Railway deploy hook).

Store registry credentials and any deploy tokens as GitHub **repository
secrets** — never in the workflow file. To adapt it to a different registry,
change the login step and the image reference; the build steps are the same as
`scripts/deploy.sh`.

---

## Path C — AWS via Pulumi (optional reference)

`deployment/pulumi/` is an **optional** Infrastructure-as-Code example that
provisions an AWS stack: ECR (API image registry), App Runner (API), Amplify
(Next.js web), Secrets Manager, WAF, and CloudWatch — with an **external
Supabase** database (no VPC, no RDS). See
[`deployment/pulumi/README.md`](../deployment/pulumi/README.md) for the full
walkthrough and [`deployment/pulumi/CONFIG.md`](../deployment/pulumi/CONFIG.md)
for every config value. Skip this entirely if you deploy via Path A or B.

---

## Environment & secrets

- Copy `.env.example` to `.env` and fill in real values. **Never commit `.env`.**
- In production, inject variables through your platform's **secret store**
  (Fly secrets, Render/Railway env vars, ECS task secrets, AWS Secrets Manager,
  GitHub Actions secrets) — not a checked-in file.
- Validate locally with `pnpm env:check`.

Minimum required for the API:

```bash
DATABASE_URL=postgresql://user:pass@host:5432/db?sslmode=require
BETTER_AUTH_SECRET=<openssl rand -base64 32>
BETTER_AUTH_URL=https://api.yourdomain.com
TRUSTED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

Minimum for the web app:

```bash
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com
BETTER_AUTH_SECRET=<same secret as the API>
BETTER_AUTH_URL=https://yourdomain.com
```

See `.env.example` for the full list (email, analytics, ads, OAuth, RevenueCat).

### Database migrations

Run migrations against your managed Postgres **before serving new code**:

```bash
DATABASE_URL=<production-url> pnpm db:migrate
```

The API container also runs migrations on startup
(`apps/api/scripts/start.sh`). For a controlled rollout, run the migration step
explicitly in CI/CD and treat the container's startup migration as a safety net.
Always back up the database before migrating.

---

## Mobile (EAS) — separate track

Mobile does not ship with the containers. Build and submit with Expo EAS:

```bash
npm install -g eas-cli
eas login
cd apps/mobile

eas build --platform all --profile production   # build store binaries
eas submit --platform ios                        # submit to App Store
eas submit --platform android                    # submit to Play Store
eas update --branch production --message "JS-only fix"   # OTA update
```

Configure per-profile env (e.g. `EXPO_PUBLIC_API_URL`) in `apps/mobile/eas.json`
so builds point at your production API.

---

## Pre-deploy checklist

- [ ] `pnpm env:check` passes; all production env vars set in your secret store
- [ ] `pnpm build`, `pnpm typecheck`, `pnpm test` pass
- [ ] Database migrations applied against the managed Postgres
- [ ] `.env` is **not** committed; `BETTER_AUTH_SECRET` is unique (32+ chars)
- [ ] `DATABASE_URL` uses `?sslmode=require`; `TRUSTED_ORIGINS` lists only your domains
- [ ] API health check passes: `curl https://api.yourdomain.com/health`
