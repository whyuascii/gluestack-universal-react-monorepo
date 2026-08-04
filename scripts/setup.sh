#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Project Bootstrap Script
#
# Clone-to-running in one command. Installs dependencies, prepares your .env,
# starts the local Postgres database (via Docker), runs migrations, and
# validates your environment.
#
# Usage:
#   ./scripts/setup.sh [options]
#
# Options:
#   --skip-db     Don't start Docker or run migrations (use a hosted DB)
#   --skip-env    Don't create .env from .env.example
#   -h, --help    Show this help message
#
# Safe to re-run: every step is idempotent and guarded.
# =============================================================================

# Always run from the repo root (this script lives in <root>/scripts).
cd "$(dirname "$0")/.."
ROOT_DIR="$(pwd)"

# -----------------------------------------------------------------------------
# Colors for output
# -----------------------------------------------------------------------------
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info()    { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[OK]${NC} $1"; }
log_warn()    { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error()   { echo -e "${RED}[ERROR]${NC} $1"; }

print_help() {
  # Print the banner comment block at the top of this file.
  sed -n '4,20p' "$0" | sed 's/^# \{0,1\}//'
}

# -----------------------------------------------------------------------------
# Parse arguments
# -----------------------------------------------------------------------------
SKIP_DB=false
SKIP_ENV=false

while [[ $# -gt 0 ]]; do
  case $1 in
    --skip-db)  SKIP_DB=true; shift ;;
    --skip-env) SKIP_ENV=true; shift ;;
    -h|--help)  print_help; exit 0 ;;
    *)
      log_error "Unknown option: $1"
      print_help
      exit 1
      ;;
  esac
done

# -----------------------------------------------------------------------------
# Banner
# -----------------------------------------------------------------------------
echo ""
echo "========================================================"
echo "  Universal React Monorepo - Project Setup"
echo "========================================================"
echo ""

# -----------------------------------------------------------------------------
# 1. Prerequisites
# -----------------------------------------------------------------------------
log_info "Checking prerequisites..."

MISSING_PREREQ=false

# Node.js (>= 18)
if command -v node &>/dev/null; then
  NODE_VERSION="$(node --version)"
  NODE_MAJOR="$(echo "$NODE_VERSION" | sed 's/^v//' | cut -d. -f1)"
  if [[ "$NODE_MAJOR" -lt 18 ]]; then
    log_error "Node.js $NODE_VERSION found, but >= 18 is required."
    echo "  Install a newer version: https://nodejs.org/"
    MISSING_PREREQ=true
  else
    log_success "node $NODE_VERSION"
  fi
else
  log_error "Node.js is not installed (>= 18 required)."
  echo "  Install it: https://nodejs.org/"
  MISSING_PREREQ=true
fi

# pnpm (>= 9)
if command -v pnpm &>/dev/null; then
  PNPM_VERSION="$(pnpm --version)"
  PNPM_MAJOR="$(echo "$PNPM_VERSION" | cut -d. -f1)"
  if [[ "$PNPM_MAJOR" -lt 9 ]]; then
    log_error "pnpm $PNPM_VERSION found, but >= 9 is required."
    echo "  Upgrade it: npm install -g pnpm"
    MISSING_PREREQ=true
  else
    log_success "pnpm $PNPM_VERSION"
  fi
else
  log_error "pnpm is not installed (>= 9 required)."
  echo "  Install it: npm install -g pnpm"
  MISSING_PREREQ=true
fi

# Docker (optional but recommended for the local database)
DOCKER_AVAILABLE=false
if command -v docker &>/dev/null; then
  # `docker version` also confirms the daemon is reachable.
  if docker version &>/dev/null; then
    DOCKER_AVAILABLE=true
    log_success "docker $(docker version --format '{{.Server.Version}}' 2>/dev/null || echo 'installed')"
  else
    log_warn "Docker is installed but the daemon isn't running."
    echo "  Start Docker Desktop, or use a hosted database and re-run with --skip-db."
  fi
else
  log_warn "Docker not found (optional)."
  echo "  Install it for a one-command local Postgres: https://www.docker.com/products/docker-desktop/"
  echo "  Or point DATABASE_URL at a hosted database and re-run with --skip-db."
fi

if [[ "$MISSING_PREREQ" == "true" ]]; then
  echo ""
  log_error "Missing required prerequisites. Install them and re-run this script."
  exit 1
fi

# -----------------------------------------------------------------------------
# 2. Install dependencies
# -----------------------------------------------------------------------------
echo ""
log_info "Installing dependencies with pnpm..."
pnpm install
log_success "Dependencies installed."

# -----------------------------------------------------------------------------
# 3. Environment file
# -----------------------------------------------------------------------------
echo ""
if [[ "$SKIP_ENV" == "true" ]]; then
  log_info "Skipping .env setup (--skip-env)."
elif [[ -f "$ROOT_DIR/.env" ]]; then
  log_success ".env already exists (leaving it untouched)."
elif [[ -f "$ROOT_DIR/.env.example" ]]; then
  cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
  log_success "Created .env from .env.example."
  log_warn "Fill in the [REQUIRED] values in .env before running the apps."
  echo "  At minimum: DATABASE_URL and BETTER_AUTH_SECRET (openssl rand -base64 32)."
else
  log_warn "No .env.example found; skipping .env creation."
fi

# -----------------------------------------------------------------------------
# 4. Database (Docker) + 5. Migrations
# -----------------------------------------------------------------------------
DB_READY=false

if [[ "$SKIP_DB" == "true" ]]; then
  echo ""
  log_info "Skipping database startup (--skip-db)."
  log_info "Ensure DATABASE_URL points at a reachable Postgres, then run: pnpm db:migrate"
elif [[ "$DOCKER_AVAILABLE" == "true" ]]; then
  echo ""
  log_info "Starting local Postgres (docker compose service 'db')..."
  docker compose up -d db
  log_success "Database container started."

  # Wait for the Postgres healthcheck to report healthy (up to ~30s).
  log_info "Waiting for the database to become ready..."
  for i in $(seq 1 30); do
    # Prefer a direct pg_isready inside the container; fall back to the
    # compose healthcheck status if exec isn't available.
    if docker compose exec -T db pg_isready -U postgres &>/dev/null; then
      DB_READY=true
      break
    fi
    if docker compose ps db 2>/dev/null | grep -q "healthy"; then
      DB_READY=true
      break
    fi
    sleep 1
  done

  if [[ "$DB_READY" == "true" ]]; then
    log_success "Database is ready."
  else
    log_warn "Database did not report ready within 30s. Continuing anyway."
    echo "  Check status with: docker compose ps"
  fi
else
  echo ""
  log_warn "Docker unavailable; skipping database startup."
  echo "  Point DATABASE_URL at a hosted Postgres, then run: pnpm db:migrate"
fi

# Run migrations only when we have some chance of a reachable database.
if [[ "$SKIP_DB" != "true" && ( "$DB_READY" == "true" || "$DOCKER_AVAILABLE" != "true" ) ]]; then
  # If Docker is unavailable we still try, in case the user configured a hosted DB.
  if [[ "$DOCKER_AVAILABLE" == "true" && "$DB_READY" != "true" ]]; then
    log_warn "Skipping migrations because the database isn't ready."
  else
    echo ""
    log_info "Running database migrations (pnpm db:migrate)..."
    if pnpm db:migrate; then
      log_success "Migrations applied."
    else
      log_warn "Migrations failed. This is usually a DATABASE_URL / connectivity issue."
      echo "  - Confirm DATABASE_URL in .env is correct and the database is running."
      echo "  - For local Docker, the default is:"
      echo "      postgresql://postgres:postgres@localhost:5432/app"
      echo "  - Then re-run: pnpm db:migrate"
    fi
  fi
fi

# -----------------------------------------------------------------------------
# 6. Environment validation (advisory)
# -----------------------------------------------------------------------------
echo ""
log_info "Validating environment (pnpm env:check)..."
if pnpm env:check; then
  log_success "Environment looks good."
else
  log_warn "Environment validation reported issues (advisory)."
  echo "  Review the output above and update .env as needed."
fi

# -----------------------------------------------------------------------------
# Done - Next steps
# -----------------------------------------------------------------------------
echo ""
echo "========================================================"
echo "  Setup complete!"
echo "========================================================"
echo ""
echo "Next steps:"
echo ""
echo "  1. Review your environment values:"
echo "       \$EDITOR .env"
echo ""
echo "  2. Start the apps:"
echo "       pnpm dev          # all apps (web + api + mobile)"
echo "       pnpm dev:web      # web only   -> http://localhost:3000"
echo "       pnpm dev:api      # api only   -> http://localhost:3030"
echo "       pnpm dev:mobile   # mobile     -> Expo (http://localhost:8081)"
echo ""
echo "  3. Handy database commands:"
echo "       pnpm db:studio    # browse the database"
echo "       pnpm db:migrate   # apply migrations"
echo ""
echo "  Docs: docs/getting-started.md"
echo ""
