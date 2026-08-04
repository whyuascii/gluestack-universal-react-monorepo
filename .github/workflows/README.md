# GitHub Actions Workflows

This directory contains CI/CD workflows for the monorepo.

## 📋 Available Workflows

| Workflow          | File                    | Purpose                                      |
| ----------------- | ----------------------- | -------------------------------------------- |
| CI                | `ci.yml`                | Lint, typecheck, build                       |
| PR Check          | `pr-check.yml`          | Fast PR validation + smart CI                |
| Security          | `security.yml`          | Secret scan (gitleaks) + SAST (semgrep)      |
| Dependency Review | `dependency-review.yml` | Flags vulnerable dependency changes          |
| Deploy            | `deploy.yml`            | Build & push API/Web images to ghcr.io       |
| Release           | `release.yml`           | release-please version PRs / GitHub releases |
| Stale             | `stale.yml`             | Marks and closes inactive issues/PRs         |

### 1. CI Workflow (`ci.yml`)

**Triggers:**

- Push to `main` or `release/**` branches
- Pull requests to `main` or `release/**`
- Manual dispatch

**Jobs:**

- **setup** - Installs dependencies and sets up caching
- **lint** - Runs ESLint across all packages
- **typecheck** - Runs TypeScript type checking
- **build** - Builds all apps and packages
- **test** - Runs unit tests for all packages (matrix strategy)
- **test-integration** - Runs integration tests with PostgreSQL

**Features:**

- ✅ Runs jobs in parallel after setup
- ✅ Caches pnpm store, node_modules, and Turbo
- ✅ Matrix testing for different packages
- ✅ PostgreSQL service for integration tests
- ✅ Uploads build artifacts

**Duration:** ~5-8 minutes

### 2. PR Check Workflow (`pr-check.yml`)

**Triggers:**

- Pull request opened, synchronized, or reopened

**Jobs:**

- **validate** - Validates PR title follows conventional commits
- **changes** - Detects which files changed for smart CI
- **quick-check** - Fast lint and typecheck
- **size-check** - Analyzes bundle size impact
- **pr-comment** - Posts results as PR comment

**Features:**

- ✅ Smart CI - only runs checks for changed files
- ✅ Bundle size analysis
- ✅ PR title validation
- ✅ Automatic PR comments with results
- ✅ Cancels previous runs for same PR

**Duration:** ~3-5 minutes

### 3. Security Workflow (`security.yml`)

**Triggers:**

- Push to `main`
- Pull requests to `main`
- Weekly schedule (Mondays 06:00 UTC)
- Manual dispatch

**Jobs:**

- **gitleaks** - Secret scanning across git history
- **semgrep** - Static analysis (SAST) with `p/default` + `p/typescript` + `p/nodejs`

**Features:**

- ✅ gitleaks is free for public repos (no license/secret required)
- ✅ semgrep fails only on `ERROR` severity (reviewer-friendly; advisories stay informational)
- ✅ Uploads semgrep SARIF as an artifact
- ✅ Least-privilege `permissions:` (only `GITHUB_TOKEN`)
- ✅ Concurrency cancellation

**Duration:** ~2-4 minutes

### 4. Dependency Review Workflow (`dependency-review.yml`)

**Triggers:**

- Pull requests to `main`

**Jobs:**

- **dependency-review** - Reviews dependency changes
- **audit** - Runs security audit

**Features:**

- ✅ Scans for vulnerable dependencies
- ✅ Checks for outdated packages
- ✅ Posts summary in PR
- ✅ Fails on moderate+ severity issues

**Duration:** ~2-3 minutes

### 5. Stale Issues & PRs Workflow (`stale.yml`)

**Triggers:**

- Scheduled daily at midnight UTC
- Manual dispatch

**Jobs:**

- **stale** - Marks and closes inactive issues/PRs

**Features:**

- ✅ Marks issues stale after 60 days of inactivity
- ✅ Closes stale issues after 7 more days
- ✅ Marks PRs stale after 30 days of inactivity
- ✅ Closes stale PRs after 14 more days
- ✅ Exempt labels: `pinned`, `security`, `bug`, `help wanted`, `work-in-progress`, `dependencies`
- ✅ Removes stale label when updated

**Duration:** ~1-2 minutes

### 6. Release Workflow (`release.yml`)

**Triggers:**

- Push of version tags (`v*.*.*`)
- Manual dispatch with version input

**Jobs:**

- **release** - Creates GitHub releases with auto-generated changelog

**Features:**

- ✅ Auto-generates changelog from commits since last tag
- ✅ Categorizes changes (Features, Bug Fixes, Other)
- ✅ Creates GitHub Release with release notes
- ✅ Marks prereleases for `-alpha`, `-beta`, `-rc` versions
- ✅ Supports manual release creation

**Usage:**

```bash
# Create a release by pushing a tag
git tag v1.0.0
git push origin v1.0.0

# Or use manual dispatch in GitHub Actions UI
```

**Duration:** ~1-2 minutes

### 7. Deploy Workflow (`deploy.yml`)

**Triggers:**

- Push of a release tag (`v*.*.*`)
- Manual dispatch with a `target` input (`both` | `api` | `web`)

**Jobs:**

- **plan** - Resolves which image(s) to build from the trigger/input
- **deploy-api** - Builds `apps/api/Dockerfile` and pushes to ghcr.io
- **deploy-web** - Builds `apps/web/Dockerfile` and pushes to ghcr.io

**Features:**

- ✅ Provider-agnostic: publishes OCI images to GitHub Container Registry (ghcr.io)
- ✅ No cloud credentials — uses the built-in `GITHUB_TOKEN`
- ✅ Tags images with git SHA, `latest`, and semver on tag pushes
- ✅ Least-privilege `permissions:` (`contents: read`, `packages: write`)
- ✅ Includes commented-out AWS ECR publishing via **OIDC** (short-lived role, never static keys)
- ✅ The same image runs on any container host (ECS/App Runner, Cloud Run, Fly.io, Render, Kubernetes)

> **Migration note:** This replaces the former `deploy-api.yml` (AWS App Runner via ECR
> using static `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`) and `deploy-web.yml`
> (AWS Amplify auto-build), which were cloud-locked. To publish to AWS instead of
> ghcr.io, enable the OIDC blocks inside `deploy.yml`.

**Duration:** ~3-6 minutes

## 🚀 Optimization Features

### Caching Strategy

### Environment

- **Node.js**: v20 (LTS)
- **pnpm**: Auto-detected from package.json (v10.15.0)

All workflows use multi-level caching:

1. **pnpm Store Cache**
   - Key: OS + pnpm-lock.yaml hash
   - Speeds up dependency installation

2. **node_modules Cache**
   - Key: OS + pnpm-lock.yaml hash
   - Shared across all jobs after setup

3. **Turbo Cache**
   - Key: OS + commit SHA
   - Enables Turborepo's incremental builds
   - Restores from previous runs

4. **Build Artifacts Cache**
   - Caches .next, .expo, dist folders
   - Reused across runs

### Parallel Execution

Jobs run in parallel where possible:

```
setup (runs first)
  ↓
lint ─────┐
typecheck ─┤
build ─────┤─→ All complete
test ──────┤
integration┘
```

### Matrix Testing

Tests run in parallel for multiple packages:

```yaml
matrix:
  package: [api, components, database, auth, utils]
```

## 🔧 Configuration

### Environment Variables

Set these in GitHub repository settings (Settings → Secrets):

- `CODECOV_TOKEN` - For code coverage uploads (optional)
- `GITHUB_TOKEN` - Automatically provided by GitHub

### Required Permissions

The workflows need these permissions:

- `contents: read` - Read repository contents
- `pull-requests: write` - Comment on PRs
- `actions: read` - Access workflow information

### Branch Protection

Recommended branch protection rules for `main`:

- ✅ Require status checks to pass:
  - `Lint`
  - `Type Check`
  - `Build`
  - `Test`
  - `Integration Tests`
- ✅ Require branches to be up to date
- ✅ Require linear history
- ✅ Require conversation resolution

## 📊 Workflow Status Badges

Add these to your README.md:

```markdown
[![CI](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/ci.yml)
[![Test Coverage](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/test-coverage.yml/badge.svg)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/test-coverage.yml)
```

## 🐛 Debugging Workflows

### View Workflow Runs

1. Go to repository → Actions tab
2. Click on a workflow run
3. Expand job steps to see logs

### Enable Debug Logging

Add these secrets to enable verbose logging:

- `ACTIONS_STEP_DEBUG: true`
- `ACTIONS_RUNNER_DEBUG: true`

### Common Issues

**Issue: Cache misses**

- Check if pnpm-lock.yaml changed
- Verify cache key matches across jobs

**Issue: Tests failing in CI but passing locally**

- Check environment variables
- Verify PostgreSQL connection
- Ensure GH_ACTIONS=true is set

**Issue: Slow workflow runs**

- Check cache hit rates
- Consider splitting large jobs
- Use matrix strategy for parallel execution

## 📈 Performance Tips

1. **Use Turbo Remote Caching**

   ```bash
   # Set up Vercel Remote Cache
   pnpm turbo login
   pnpm turbo link
   ```

2. **Optimize Dependencies**
   - Keep pnpm-lock.yaml committed
   - Use `--frozen-lockfile` in CI
   - Audit and remove unused dependencies

3. **Smart CI**
   - Use path filters to skip unnecessary jobs
   - Run quick checks before expensive ones
   - Cancel outdated runs

4. **Artifact Management**
   - Set appropriate retention days
   - Only upload necessary artifacts
   - Use compressed formats

## 🔄 Workflow Updates

To modify workflows:

1. Edit YAML files in `.github/workflows/`
2. Test changes in a feature branch
3. Create PR to review changes
4. Monitor first run carefully
5. Update this README if behavior changes

## 📚 Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [pnpm in CI/CD](https://pnpm.io/continuous-integration)
- [Turborepo CI/CD](https://turbo.build/repo/docs/ci)
- [Actions Marketplace](https://github.com/marketplace?type=actions)

---

**Note:** Replace `YOUR_USERNAME/YOUR_REPO` with your actual GitHub repository details.
