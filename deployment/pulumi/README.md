# AWS Deployment with Pulumi (optional reference)

> **This is one optional way to deploy the API and web apps — not the only one.**
> The template's primary path is portable Docker (see
> [`docs/DEPLOYING.md`](../../docs/DEPLOYING.md)). Use this stack only if you
> specifically want a managed AWS deployment described as Infrastructure-as-Code.

This Pulumi program (`index.ts`) provisions a serverless AWS stack that runs the
**Fastify API on App Runner** and the **Next.js web app on Amplify Hosting**,
backed by an **external managed Postgres (Supabase)** reached over a normal
connection string. There is **no VPC and no RDS instance** — App Runner uses
default egress networking to reach Supabase.

## Architecture

```
                        ┌──────────────┐
                        │   Route 53   │  (optional, only if `domain` set)
                        └──────┬───────┘
                               │
        ┌──────────────────────┴──────────────────────┐
        │                                              │
┌───────▼────────┐                            ┌────────▼─────────┐
│  Amplify Host  │                            │   App Runner     │
│  (Next.js SSR) │                            │   (Fastify API)  │
│  + CloudFront  │                            │   :3030 /health  │
└────────────────┘                            └────────┬─────────┘
        ▲                                              │ default egress
        │ WAF (CLOUDFRONT scope)                       │ (public internet)
        │ Common / BadInputs / SQLi / rate-limit       ▼
        │                                     ┌──────────────────┐
   (browser)                                  │ Supabase Postgres │  (external,
                                              │  via DATABASE_URL │   managed)
   ECR ── API image ──▶ App Runner            └──────────────────┘
   Secrets Manager ──▶ DB URL + auth secret
   CloudWatch ──▶ API log group + 4xx alarm
```

## Resources created

Everything below is exactly what `index.ts` declares — nothing more.

### Compute & hosting

- **App Runner service** — runs the API image from ECR on port `3030`, 1 vCPU /
  2 GB, HTTP health check at `/health`, publicly accessible, dual-stack
  (IPv4 + IPv6), `DEFAULT` egress. Auto-deploys when a new `:latest` image is
  pushed.
- **Amplify app + branch** — Next.js SSR (`WEB_COMPUTE`, `amplify:al2023`),
  builds `apps/web` from the monorepo, auto-build and PR previews enabled.
- **ECR repository** (`app-api`) — stores the API image; scan-on-push, AES256
  encryption, and a lifecycle policy that keeps the last 10 images.

### Database

- **External Supabase Postgres** — _not_ provisioned here. You supply its
  connection string via `pulumi config set supabaseUrl`. It is stored in Secrets
  Manager and injected into the API as `DATABASE_URL`. No RDS instance, no VPC,
  no VPC connector.

### Security & secrets

- **Secrets Manager** — two secrets: the database connection string (stored as
  JSON `{"url": "..."}`) and the Better Auth secret. The App Runner instance
  role is granted read access to exactly these two.
- **IAM roles** — an App Runner _instance_ role (reads the two secrets) and an
  App Runner _access_ role (pulls from ECR).
- **WAF Web ACL** (`CLOUDFRONT` scope) — AWS managed Common, Known Bad Inputs,
  and SQLi rule sets, plus an IP rate-limit rule (2000 requests / 5 min).
  > Note: `index.ts` creates the Web ACL but does not automatically associate it
  > with the Amplify CloudFront distribution — associate it manually if needed.

### Networking / DNS

- **Custom domain associations** — created **only** if you set `domain`:
  `api.<domain>` for App Runner and `<domain>` + `www.<domain>` for Amplify.
  Route 53 records are added manually (the program outputs what you need).

### Monitoring

- **CloudWatch log group** — `/aws/apprunner/app-api-<stack>`, 30-day retention.
- **CloudWatch alarm** — fires when the API returns more than 100 `4xx`
  responses in 5 minutes.

## Prerequisites

1. **AWS account** with permissions for App Runner, Amplify, ECR, IAM, Secrets
   Manager, WAF, and CloudWatch.
2. **Pulumi CLI** — [install guide](https://www.pulumi.com/docs/get-started/install/).
3. **A Supabase project** (or any managed Postgres) and its connection string.
4. **AWS CLI**, **Docker**, **Node.js 20+**, and **pnpm** installed locally.

## Configuration

Set config values before deploying. See [`CONFIG.md`](./CONFIG.md) for every
option; the essentials:

```bash
cd deployment/pulumi

# Required
pulumi config set aws:region us-east-1
pulumi config set supabaseUrl "postgresql://...@...supabase.com:6543/postgres?sslmode=require"
pulumi config set --secret betterAuthSecret "$(openssl rand -base64 32)"

# Required on the FIRST deploy (App Runner URL isn't known yet). After the
# first `pulumi up`, set this to the real App Runner URL and re-run.
pulumi config set apiUrl "https://<placeholder-until-first-deploy>"

# Optional — Amplify source repo (for web auto-deploy)
pulumi config set githubOwner <YOUR_GITHUB_USERNAME>
pulumi config set githubRepo <your-repo-name>
pulumi config set githubBranch main
pulumi config set --secret githubToken <token-for-private-repos>

# Optional — custom domain (enables all domain associations above)
pulumi config set domain yourdomain.com

# Optional — OAuth and analytics
pulumi config set --secret googleClientId <...>
pulumi config set --secret googleClientSecret <...>
pulumi config set --secret githubClientId <...>
pulumi config set --secret githubClientSecret <...>
pulumi config set --secret posthogKey <...>
pulumi config set posthogHost https://us.i.posthog.com
```

> `index.ts` also declares a `dbPassword` secret for backward compatibility;
> it is not used by the Supabase-based database wiring, but Pulumi will prompt
> for it. Set any value (e.g. `pulumi config set --secret dbPassword unused`).

## Deploy

```bash
cd deployment/pulumi

# 1. Preview and apply the infrastructure
pulumi preview
pulumi up

# 2. Build and push the API image to ECR
API_REPO=$(pulumi stack output apiRepositoryUrl)
AWS_REGION=$(pulumi config get aws:region)
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "$API_REPO"
cd ../..
docker build -f apps/api/Dockerfile -t "$API_REPO:latest" .
docker push "$API_REPO:latest"    # App Runner auto-deploys the new image

# 3. Run database migrations against Supabase
export DATABASE_URL="<your-supabase-connection-string>"
pnpm db:migrate

# 4. Web deploys via Amplify when you push to the configured branch
git push origin main
```

Get your URLs any time:

```bash
pulumi stack output apiServiceUrl
pulumi stack output amplifyBranchUrl
```

## Updating

- **API** — rebuild and `docker push` the image to ECR; App Runner
  auto-deploys.
- **Web** — push to the configured Amplify branch.
- **Infra** — edit `index.ts` and run `pulumi up`.

## Rough cost estimate

Very approximate, low-traffic, single environment. **Actual costs vary widely**
with traffic, build minutes, and region — treat this as a ballpark, not a quote,
and use the [AWS Pricing Calculator](https://calculator.aws/) for real numbers.

| Service                    | Rough monthly                 |
| -------------------------- | ----------------------------- |
| App Runner (API)           | ~$15–30                       |
| Amplify Hosting (web)      | ~$5–15                        |
| WAF                        | ~$5–10                        |
| CloudWatch + ECR + Secrets | ~$3–8                         |
| Data transfer              | ~$5–10                        |
| **AWS subtotal**           | **~$35–75**                   |
| Supabase (external)        | billed separately by Supabase |

## Cleanup

```bash
cd deployment/pulumi
pulumi destroy --preview
pulumi destroy
pulumi stack rm <stack-name>   # after destroy completes
```

Supabase is external — delete or pause it in the Supabase dashboard separately.

## Notes & limitations

- The database lives in **Supabase**, outside AWS. This stack has no RDS, no
  VPC, no VPC connector, and no database-side alarms — manage backups, scaling,
  and monitoring in Supabase.
- The WAF Web ACL is created but not auto-associated with CloudFront (see above).
- On the very first deploy, `apiUrl` must be a placeholder; update it to the
  real App Runner URL and re-run `pulumi up` so `BETTER_AUTH_URL` is correct.

## References

- [Pulumi AWS docs](https://www.pulumi.com/docs/clouds/aws/)
- [AWS App Runner docs](https://docs.aws.amazon.com/apprunner/)
- [AWS Amplify Hosting docs](https://docs.aws.amazon.com/amplify/)
- [Supabase docs](https://supabase.com/docs)
- [AWS WAF docs](https://docs.aws.amazon.com/waf/)
