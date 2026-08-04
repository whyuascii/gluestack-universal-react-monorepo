# Getting Started

Get your development environment running in under 10 minutes.

## Prerequisites

Before you begin, ensure you have:

- **Node.js** 18+ ([download](https://nodejs.org/))
- **pnpm** 9+ (`npm install -g pnpm`)
- **Docker** ([Docker Desktop](https://www.docker.com/products/docker-desktop/)) — for the local Postgres database

> No Docker? You can point the app at a hosted Postgres instead (Neon, Supabase, etc.).
> See [Troubleshooting](#pnpm-setup-fails-because-docker-isnt-installed).

## Quick Start (the fast path)

One command takes you from a fresh clone to a migrated database:

```bash
# Clone the repository
git clone <your-repo-url> my-app
cd my-app

# Bootstrap everything
pnpm setup
```

`pnpm setup` runs [`scripts/setup.sh`](../scripts/setup.sh), which:

1. Checks prerequisites (Node 18+, pnpm 9+, Docker)
2. Installs dependencies (`pnpm install`)
3. Creates `.env` from `.env.example` (leaves an existing `.env` untouched)
4. Starts the local Postgres container (`docker compose up -d db`)
5. Runs database migrations (`pnpm db:migrate`)
6. Validates your environment (`pnpm env:check`)

Every step is idempotent, so the script is safe to re-run. Useful flags:

```bash
pnpm setup --skip-db     # Don't start Docker or migrate (use a hosted DB)
pnpm setup --skip-env    # Don't create .env from .env.example
pnpm setup --help        # Show all options
```

When it finishes, open `.env` to fill in any required secrets (see
[Configure your environment](#configure-your-environment)), then start the apps:

```bash
pnpm dev
```

Jump to [What's Running?](#whats-running) to confirm everything is up.

---

## Manual Setup (what `pnpm setup` does under the hood)

Prefer to run the steps yourself, or the script didn't fit your setup? Do it by hand.

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure your environment

```bash
# Copy the example environment file
cp .env.example .env
```

Edit `.env` and set the required values. At minimum you need:

```bash
# Database — matches docker-compose.yml (service `db`, database `app`)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app

# Auth (generate with: openssl rand -base64 32)
BETTER_AUTH_SECRET=your-secret-key-min-32-characters-long

# Email (get from resend.com)
RESEND_API_KEY=re_your_api_key
```

Validate your configuration at any time:

```bash
pnpm env:check
```

### 3. Start the database

The repo ships a `docker-compose.yml` with a `db` service (Postgres 16, database
name `app`, on port `5432`, user/password `postgres`/`postgres`). Start just the
database:

```bash
docker compose up -d db
```

This matches the default `DATABASE_URL` above
(`postgresql://postgres:postgres@localhost:5432/app`). No extra configuration needed.

> **Using a hosted Postgres instead?** Skip this step and set `DATABASE_URL` in
> `.env` to your provider's connection string (Neon, Supabase, etc.).

### 4. Run migrations

```bash
# Apply database migrations
pnpm db:migrate

# (Optional) Browse the database in your browser
pnpm db:studio
```

### 5. Start development

```bash
# Start all apps (web + mobile + api)
pnpm dev

# Or start specific apps
pnpm dev:web      # Web only    (http://localhost:3000)
pnpm dev:api      # API only    (http://localhost:3030)
pnpm dev:mobile   # Mobile only (Expo, http://localhost:8081)
pnpm dev:admin    # Admin only  (http://localhost:3001)
```

## What's Running?

| App                | URL                   | Description                 |
| ------------------ | --------------------- | --------------------------- |
| **Web**            | http://localhost:3000 | Next.js 15 web application  |
| **API**            | http://localhost:3030 | Fastify API server          |
| **Mobile**         | http://localhost:8081 | React Native via Expo       |
| **Admin**          | http://localhost:3001 | Internal admin portal       |
| **Drizzle Studio** | http://localhost:4983 | Database GUI (when running) |

## Verify Everything Works

### Test the API

```bash
curl http://localhost:3030/health
# Should return: {"status":"ok"}
```

### Test the Web App

1. Open http://localhost:3000
2. Click "Sign Up"
3. Create an account with email/password
4. Check your email (or Resend dashboard) for verification

### Test Mobile

1. Install "Expo Go" on your phone
2. Scan the QR code from the terminal (or open http://localhost:8081)
3. The app should load with the same login screen

## Project Structure Overview

```
my-app/
├── apps/
│   ├── web/          # Next.js web app
│   ├── mobile/       # Expo mobile app
│   ├── api/          # Fastify API server
│   └── admin/        # Internal admin portal
│
├── packages/
│   ├── ui/           # Shared screens & hooks (YOUR CODE)
│   ├── components/   # Shared UI components
│   ├── i18n/         # Translations (YOUR CODE)
│   ├── tailwind-config/ # Theme & styling (YOUR CODE)
│   │
│   ├── auth/         # Better Auth (configured)
│   ├── database/     # Drizzle ORM (extend schemas)
│   ├── analytics/    # PostHog (configured)
│   ├── subscriptions/ # Polar + RevenueCat (configured)
│   ├── notifications/ # Self-hosted inbox (DB+SSE) + better-notify + Expo Push (configured)
│   ├── mailer/       # Resend emails (configured)
│   │
│   ├── config/       # RBAC, constants
│   └── core-contract/ # oRPC contracts (API types)
│
├── docs/             # Documentation
└── .env.example      # Environment variables
```

For the full layout and how the layers fit together, see
[ARCHITECTURE.md](./ARCHITECTURE.md).

**Key insight:** Most of your code will live in:

- `packages/ui/` — Screens, hooks, business logic
- `packages/i18n/` — Translations
- `packages/tailwind-config/` — Theme customization
- `apps/*/src/app/` — Routing and pages

## Common Commands

```bash
# Development
pnpm dev              # Start all apps
pnpm dev:web          # Start web only
pnpm dev:api          # Start API only
pnpm dev:mobile       # Start mobile only
pnpm dev:admin        # Start admin only

# Database
pnpm db:migrate       # Run migrations
pnpm db:studio        # Open database GUI
pnpm db:generate      # Generate migration from schema changes

# Quality
pnpm lint             # Run linter
pnpm typecheck        # Run TypeScript checks
pnpm test             # Run tests
pnpm format           # Format code

# Environment
pnpm env:check        # Validate environment variables
```

## Troubleshooting

### `pnpm setup` fails because Docker isn't installed

`pnpm setup` uses Docker for the local database. If Docker isn't installed or the
daemon isn't running, use a hosted Postgres instead:

1. Create a database with a provider like [Neon](https://neon.tech) or
   [Supabase](https://supabase.com).
2. Set `DATABASE_URL` in `.env` to that connection string.
3. Re-run setup without the database step, then migrate:

```bash
pnpm setup --skip-db
pnpm db:migrate
```

### "Connection refused" to database

Make sure the database container is running and healthy:

```bash
docker compose ps        # Check the `db` service status
docker compose up -d db  # (Re)start it if needed
```

Confirm `DATABASE_URL` in `.env` matches `docker-compose.yml`:
`postgresql://postgres:postgres@localhost:5432/app`.

### "Invalid origin" error on login

Add your development URLs to `.env`:

```bash
TRUSTED_ORIGINS=http://localhost:3000,http://localhost:8081,http://localhost:19006
```

### Mobile app not connecting to API

On mobile, `localhost` refers to the phone itself. Use your computer's LAN IP:

```bash
# Find your IP
ipconfig getifaddr en0  # macOS
hostname -I             # Linux

# Update .env
EXPO_PUBLIC_API_URL=http://192.168.1.100:3030
```

### Email not sending

1. Check your Resend API key is valid
2. In development, emails may go to the Resend dashboard instead of actual delivery
3. Verify your sender domain is configured in Resend

## Next Steps

- **[Architecture](./ARCHITECTURE.md)** — How the monorepo fits together
- **[Building Features](./BUILDING-FEATURES.md)** — Where to add your code
- **[Customizing Brand](./CUSTOMIZING-BRAND.md)** — Themes, logos, copy
- **[UI Components](./guides/UI-COMPONENTS.md)** — Error states, animations, permissions
- **[Deploying](./DEPLOYING.md)** — Production deployment guide

## Need Help?

- Check the [guides/](./guides/) folder for detailed integration docs (API, Auth, Database, Notifications, etc.)
- Review [CLAUDE.md](../CLAUDE.md) for AI-assisted development tips
- Open an issue if you find a bug
