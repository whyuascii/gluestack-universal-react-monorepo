#!/usr/bin/env bash
#
# deploy.sh — provider-agnostic build + push for the API and web images.
#
# Builds the production Docker images from apps/<app>/Dockerfile, tags them
# with an immutable tag (git sha by default) plus `latest`, and pushes both
# to whatever registry you point it at (GHCR, Docker Hub, ECR, GCR, ...).
#
# It does NOT deploy for you — after pushing it prints copy-paste examples for
# a few common targets. Pick the one that matches your host.
#
# Usage:
#   REGISTRY=ghcr.io/you ./scripts/deploy.sh both
#   REGISTRY=ghcr.io/you IMAGE_TAG=v1.2.3 ./scripts/deploy.sh api
#   ./scripts/deploy.sh --registry ghcr.io/you --tag v1.2.3 web
#
set -euo pipefail

# --- colors --------------------------------------------------------------
if [[ -t 1 ]]; then
  RED=$'\033[0;31m'; GRN=$'\033[0;32m'; YLW=$'\033[0;33m'; BLU=$'\033[0;34m'; BLD=$'\033[1m'; RST=$'\033[0m'
else
  RED=""; GRN=""; YLW=""; BLU=""; BLD=""; RST=""
fi
info()  { printf '%s==>%s %s\n' "$BLU" "$RST" "$*"; }
ok()    { printf '%s✓%s %s\n' "$GRN" "$RST" "$*"; }
warn()  { printf '%s!%s %s\n' "$YLW" "$RST" "$*" >&2; }
die()   { printf '%s✗ %s%s\n' "$RED" "$*" "$RST" >&2; exit 1; }

# --- config (env or args) ------------------------------------------------
REGISTRY="${REGISTRY:-}"
IMAGE_TAG="${IMAGE_TAG:-}"
PLATFORM="${PLATFORM:-linux/amd64}"   # most cloud hosts run amd64
APPS=()

usage() {
  cat <<EOF
${BLD}deploy.sh${RST} — build and push the API and/or web Docker images.

${BLD}Usage:${RST}
  REGISTRY=<registry> ./scripts/deploy.sh [options] [api|web|both]

${BLD}Arguments:${RST}
  api | web | both        Which image(s) to build/push (default: both).

${BLD}Options:${RST}
  -r, --registry <ref>    Registry/namespace to push to (required).
                          e.g. ghcr.io/you  |  <ACCOUNT>.dkr.ecr.<REGION>.amazonaws.com
  -t, --tag <tag>         Image tag (default: short git sha, else 'latest').
  -p, --platform <plat>   Build platform (default: ${PLATFORM}).
  -h, --help              Show this help.

${BLD}Environment:${RST}
  REGISTRY, IMAGE_TAG, PLATFORM   Same as the flags above.

${BLD}Examples:${RST}
  REGISTRY=ghcr.io/you ./scripts/deploy.sh both
  ./scripts/deploy.sh --registry ghcr.io/you --tag v1.2.3 api

${BLD}Note:${RST} log in to your registry first (e.g. \`docker login ghcr.io\`, or
  \`aws ecr get-login-password | docker login --username AWS --password-stdin <registry>\`).
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -r|--registry) REGISTRY="${2:?}"; shift 2 ;;
    -t|--tag)      IMAGE_TAG="${2:?}"; shift 2 ;;
    -p|--platform) PLATFORM="${2:?}"; shift 2 ;;
    -h|--help)     usage; exit 0 ;;
    api|web|both)  APPS+=("$1"); shift ;;
    *) die "Unknown argument: $1 (try --help)" ;;
  esac
done

# --- resolve config ------------------------------------------------------
[[ -n "$REGISTRY" ]] || die "REGISTRY is required (e.g. ghcr.io/you). See --help."

# Default the target list.
if [[ ${#APPS[@]} -eq 0 ]]; then APPS=("both"); fi
# Expand "both".
SELECTED=()
for a in "${APPS[@]}"; do
  case "$a" in
    both) SELECTED=(api web) ;;
    api|web) SELECTED+=("$a") ;;
  esac
done

# Default tag: short git sha when available, else 'latest'.
if [[ -z "$IMAGE_TAG" ]]; then
  if IMAGE_TAG="$(git rev-parse --short HEAD 2>/dev/null)"; then :; else IMAGE_TAG="latest"; fi
fi

# Run from the repo root so the Docker build context is the whole monorepo.
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

command -v docker >/dev/null 2>&1 || die "docker is not installed or not on PATH."

info "Registry:  ${BLD}${REGISTRY}${RST}"
info "Tag:       ${BLD}${IMAGE_TAG}${RST} (+ latest)"
info "Platform:  ${BLD}${PLATFORM}${RST}"
info "Targets:   ${BLD}${SELECTED[*]}${RST}"
echo

# --- build + push --------------------------------------------------------
for app in "${SELECTED[@]}"; do
  dockerfile="apps/${app}/Dockerfile"
  [[ -f "$dockerfile" ]] || die "Missing $dockerfile"

  image="${REGISTRY}/${app}"
  info "Building ${BLD}${image}:${IMAGE_TAG}${RST} from ${dockerfile} ..."
  docker build \
    --platform "$PLATFORM" \
    -f "$dockerfile" \
    -t "${image}:${IMAGE_TAG}" \
    -t "${image}:latest" \
    .
  ok "Built ${image}:${IMAGE_TAG}"

  info "Pushing ${image}:${IMAGE_TAG} ..."
  docker push "${image}:${IMAGE_TAG}"
  docker push "${image}:latest"
  ok "Pushed ${image} (${IMAGE_TAG} + latest)"
  echo
done

ok "All selected images pushed to ${REGISTRY}."
echo

# --- "now deploy" hints (printed, NOT executed) --------------------------
cat <<EOF
${BLD}Next: roll out the new images on your host.${RST} Pick ONE:

${YLW}(a) VPS / single host with Docker Compose${RST}
    # on the server, with your production .env present:
    REGISTRY=${REGISTRY} IMAGE_TAG=${IMAGE_TAG} \\
      docker compose -f docker-compose.prod.yml pull
    REGISTRY=${REGISTRY} IMAGE_TAG=${IMAGE_TAG} \\
      docker compose -f docker-compose.prod.yml up -d

${YLW}(b) AWS ECS (force a new deployment onto the pushed image)${RST}
    aws ecs update-service \\
      --cluster <YOUR_CLUSTER> \\
      --service <YOUR_SERVICE> \\
      --force-new-deployment

${YLW}(c) Any managed platform (Fly.io / Render / Railway / Cloud Run / App Runner)${RST}
    # Trigger your platform's redeploy pointed at:
    #   ${REGISTRY}/api:${IMAGE_TAG}
    #   ${REGISTRY}/web:${IMAGE_TAG}
    # e.g. via its dashboard "Deploy" button, its CLI, or its API.

${BLD}Reminder:${RST} run database migrations against your managed Postgres before
serving new code — \`DATABASE_URL=<prod-url> pnpm db:migrate\`. (The API image
also runs migrations on container start; run them explicitly in CI if you
prefer a controlled rollout.)
EOF
