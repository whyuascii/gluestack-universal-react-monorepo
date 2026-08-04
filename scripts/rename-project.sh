#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# Rename Project Script
#
# "Make it yours" helper. Sets your project's display name in a couple of safe
# places, and prints the exact commands to sweep the npm scope (@app -> @yours)
# yourself, so nothing sweeping happens without your review.
#
# Usage:
#   ./scripts/rename-project.sh "My Cool App" [@myscope] [options]
#
# Arguments:
#   "My Cool App"   New display name (used for package name + APP_NAME)
#   @myscope        Optional new npm scope to replace @app (e.g. @acme)
#
# Options:
#   --yes         Skip the confirmation prompt
#   --scope-sweep Also run the @app -> @newscope replacement (SWEEPING; see below)
#   -h, --help    Show this help message
#
# What it changes automatically (safe, narrow edits):
#   - Root package.json  "name"        -> slugified display name
#   - .env.example       APP_NAME / NEXT_PUBLIC_APP_NAME -> display name
#
# What it will NOT change unless you pass --scope-sweep:
#   - The @app/* npm scope across every package.json, tsconfig, and import.
#     This is a broad find/sed and is easy to get wrong, so by default the
#     script only PRINTS the exact commands for you to run and review.
#
# Recommended: commit first, then review `git diff` after running.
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
  sed -n '4,38p' "$0" | sed 's/^# \{0,1\}//'
}

# -----------------------------------------------------------------------------
# Parse arguments
# -----------------------------------------------------------------------------
DISPLAY_NAME=""
NEW_SCOPE=""
ASSUME_YES=false
SCOPE_SWEEP=false

while [[ $# -gt 0 ]]; do
  case $1 in
    --yes)         ASSUME_YES=true; shift ;;
    --scope-sweep) SCOPE_SWEEP=true; shift ;;
    -h|--help)     print_help; exit 0 ;;
    @*)
      NEW_SCOPE="$1"; shift ;;
    -*)
      log_error "Unknown option: $1"
      print_help
      exit 1
      ;;
    *)
      if [[ -z "$DISPLAY_NAME" ]]; then
        DISPLAY_NAME="$1"
      else
        log_error "Unexpected extra argument: $1"
        print_help
        exit 1
      fi
      shift
      ;;
  esac
done

if [[ -z "$DISPLAY_NAME" ]]; then
  log_error "A display name is required."
  echo ""
  print_help
  exit 1
fi

# -----------------------------------------------------------------------------
# Derive a package slug from the display name.
# "My Cool App" -> "my-cool-app"
# -----------------------------------------------------------------------------
SLUG="$(echo "$DISPLAY_NAME" \
  | tr '[:upper:]' '[:lower:]' \
  | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//')"

if [[ -z "$SLUG" ]]; then
  log_error "Could not derive a package slug from: \"$DISPLAY_NAME\""
  exit 1
fi

# Validate the scope format if provided.
if [[ -n "$NEW_SCOPE" && ! "$NEW_SCOPE" =~ ^@[a-z0-9][a-z0-9._-]*$ ]]; then
  log_error "Invalid npm scope: \"$NEW_SCOPE\" (expected @lowercase, e.g. @acme)"
  exit 1
fi

# -----------------------------------------------------------------------------
# Summary of planned changes + confirmation
# -----------------------------------------------------------------------------
echo ""
echo "========================================================"
echo "  Rename Project"
echo "========================================================"
echo ""
echo "  Display name : $DISPLAY_NAME"
echo "  Package slug : $SLUG"
if [[ -n "$NEW_SCOPE" ]]; then
  echo "  New scope    : $NEW_SCOPE (replacing @app)"
else
  echo "  New scope    : (none - keeping @app)"
fi
echo ""
echo "This will automatically edit (narrow, reviewable changes):"
echo "  - package.json    \"name\"  -> \"$SLUG\""
echo "  - .env.example    APP_NAME / NEXT_PUBLIC_APP_NAME -> \"$DISPLAY_NAME\""
echo ""
if [[ -n "$NEW_SCOPE" ]]; then
  if [[ "$SCOPE_SWEEP" == "true" ]]; then
    log_warn "SCOPE SWEEP ENABLED: @app will be replaced with $NEW_SCOPE across"
    echo "         package.json, tsconfig, and source imports. This is sweeping."
  else
    log_info "The @app -> $NEW_SCOPE sweep will only be PRINTED for you to run"
    echo "        and review (pass --scope-sweep to run it automatically)."
  fi
  echo ""
fi
log_warn "Commit or stash your work first so you can review with 'git diff'."
echo ""

if [[ "$ASSUME_YES" != "true" ]]; then
  printf "Proceed? [y/N] "
  read -r REPLY
  if [[ ! "$REPLY" =~ ^[Yy]$ ]]; then
    log_info "Aborted. Nothing was changed."
    exit 0
  fi
fi

# -----------------------------------------------------------------------------
# Portable in-place sed helper (works on both BSD/macOS and GNU/Linux sed).
# -----------------------------------------------------------------------------
sed_inplace() {
  local expr="$1" file="$2"
  if sed --version >/dev/null 2>&1; then
    sed -i "$expr" "$file"        # GNU
  else
    sed -i '' "$expr" "$file"     # BSD/macOS
  fi
}

# -----------------------------------------------------------------------------
# 1. Root package.json "name"
# -----------------------------------------------------------------------------
echo ""
if [[ -f "$ROOT_DIR/package.json" ]]; then
  # Replace only the first top-level "name": "..." occurrence.
  sed_inplace "1,/\"name\":/ s/\"name\": *\"[^\"]*\"/\"name\": \"$SLUG\"/" "$ROOT_DIR/package.json"
  log_success "Updated root package.json name -> \"$SLUG\""
else
  log_warn "package.json not found; skipping."
fi

# -----------------------------------------------------------------------------
# 2. .env.example branding
# -----------------------------------------------------------------------------
if [[ -f "$ROOT_DIR/.env.example" ]]; then
  # Escape characters that are special to sed's replacement side.
  ESC_NAME="$(printf '%s' "$DISPLAY_NAME" | sed 's/[&/\\]/\\&/g')"
  sed_inplace "s/^APP_NAME=.*/APP_NAME=$ESC_NAME/" "$ROOT_DIR/.env.example"
  sed_inplace "s/^NEXT_PUBLIC_APP_NAME=.*/NEXT_PUBLIC_APP_NAME=$ESC_NAME/" "$ROOT_DIR/.env.example"
  log_success "Updated .env.example APP_NAME / NEXT_PUBLIC_APP_NAME -> \"$DISPLAY_NAME\""
  log_info "If you already have a .env, update APP_NAME there too (left untouched)."
else
  log_warn ".env.example not found; skipping branding update."
fi

# -----------------------------------------------------------------------------
# 3. npm scope (@app -> @newscope)
# -----------------------------------------------------------------------------
if [[ -n "$NEW_SCOPE" ]]; then
  echo ""
  if [[ "$SCOPE_SWEEP" == "true" ]]; then
    log_warn "Sweeping @app -> $NEW_SCOPE across the workspace..."
    # Restrict to text sources; skip node_modules, build output, and VCS.
    # Match @app/ (package path) and the bare @app scope in package.json "name".
    ESC_SCOPE="$(printf '%s' "$NEW_SCOPE" | sed 's/[&/\\]/\\&/g')"
    find "$ROOT_DIR" \
      \( -path '*/node_modules' -o -path '*/.git' -o -path '*/.next' \
         -o -path '*/dist' -o -path '*/build' -o -path '*/.turbo' \
         -o -path '*/.expo' \) -prune -o \
      -type f \( -name '*.json' -o -name '*.ts' -o -name '*.tsx' \
                 -o -name '*.js' -o -name '*.jsx' -o -name '*.mjs' \
                 -o -name '*.cjs' \) -print \
      | while IFS= read -r f; do
          if grep -q '@app' "$f" 2>/dev/null; then
            sed_inplace "s#@app#$ESC_SCOPE#g" "$f"
            echo "  updated: ${f#$ROOT_DIR/}"
          fi
        done
    log_success "Scope sweep complete. Review carefully with 'git diff'."
    log_info "Reinstall so pnpm relinks workspace packages: pnpm install"
  else
    log_info "Scope sweep NOT run. To replace @app with $NEW_SCOPE yourself, review"
    echo "        then run these commands from the repo root:"
    echo ""
    echo "  # Preview which files reference the scope:"
    echo "  grep -rl --exclude-dir=node_modules --exclude-dir=.git \\"
    echo "    --exclude-dir=dist --exclude-dir=.next --exclude-dir=.turbo \\"
    echo "    '@app' ."
    echo ""
    echo "  # Apply the replacement across matched files (GNU sed):"
    echo "  grep -rl --exclude-dir=node_modules --exclude-dir=.git \\"
    echo "    --exclude-dir=dist --exclude-dir=.next --exclude-dir=.turbo \\"
    echo "    '@app' . | xargs sed -i 's#@app#$NEW_SCOPE#g'"
    echo ""
    echo "  # On macOS (BSD sed) use: xargs sed -i '' 's#@app#$NEW_SCOPE#g'"
    echo ""
    echo "  Then reinstall: pnpm install"
    echo ""
    log_info "Or re-run this script with --scope-sweep to do it automatically."
  fi
fi

# -----------------------------------------------------------------------------
# Done
# -----------------------------------------------------------------------------
echo ""
echo "========================================================"
echo "  Rename complete"
echo "========================================================"
echo ""
echo "Next steps:"
echo "  1. Review changes:   git diff"
echo "  2. Undo if needed:   git checkout ."
echo "  3. Reinstall deps:   pnpm install"
echo "  4. Update remaining branding by hand: README title, author, logos, docs."
echo ""
