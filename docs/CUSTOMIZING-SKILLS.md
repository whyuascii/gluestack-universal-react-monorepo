# Customizing the Claude Code Toolkit

This starter ships a `.claude/` toolkit that teaches Claude Code how to build features in _this_ stack (Fastify + oRPC, Next.js, Expo, Drizzle ORM, i18n, PostHog). It is meant to be reshaped for **your** product. Read this once to understand the pieces, then edit them freely.

For the quick reference (skill index, frontmatter table, shared rules), see [`.claude/skills/README.md`](../.claude/skills/README.md). This document is the longer companion.

## The four building blocks

Everything lives under `.claude/`:

| Piece        | Location                                    | What it is                                                                 | Loaded when                                               |
| ------------ | ------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Skills**   | `.claude/skills/*/SKILL.md`                 | A how-to for a task in a domain (backend, screens, tests, review…).        | Its `description` trigger matches, or you ask explicitly. |
| **Rules**    | `.claude/rules/*.md`                        | Always-on constraints scoped to file paths by an `Applies to:` glob.       | Claude touches a file matching the glob.                  |
| **Commands** | `.claude/commands/*.md`                     | Slash commands (`/new-endpoint`) — step-by-step recipes with `$ARGUMENTS`. | You type the slash command.                               |
| **Hooks**    | `.claude/settings.json` + `.claude/hooks/*` | Shell commands the harness runs around tool calls (e.g. auto-format).      | The configured tool event fires (e.g. after `Edit`).      |

Plus `CLAUDE.md` at the repo root: always-loaded project context (architecture, tiers, conventions) that Claude reads on every session.

### How Claude Code loads them

- **`CLAUDE.md`** is injected into context at the start of every session. It's the map; skills are the detailed instructions it defers to.
- **Skills** are progressive disclosure. Claude sees only each skill's `name` + `description` until one is needed; then the full `SKILL.md` body loads. A good `description` (starting with `Use when …` and naming concrete triggers) is what makes auto-activation reliable.
- **Rules** attach by path. Each rule file starts with `Applies to: <glob>`; when Claude reads or edits a matching path, that rule's constraints apply. This is how "screens only live in `packages/ui`" stays enforced without repeating it everywhere.
- **Commands** are explicit. `/db-migration users` runs `commands/db-migration.md` with `users` as `$ARGUMENTS`.
- **Hooks** are executed by the harness (not by Claude) on tool events defined in `settings.json`.

## Anatomy of a skill

A skill is a directory with one `SKILL.md`:

```
.claude/skills/backend-developer/SKILL.md
```

The Markdown body is the instructions. The YAML frontmatter controls activation and execution:

```yaml
---
name: backend-developer # invocable name — MUST equal the directory name
description: Use when implementing API endpoints - creates oRPC contracts, routes, actions
allowed-tools: Read, Glob, Grep, Edit, Write, Bash # optional
context: fork # optional
disable-model-invocation: true # optional
model: haiku # optional
---
```

| Key                        | Effect                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `name`                     | The name Claude/you invoke. Keep it identical to the directory and to every doc reference.                                     |
| `description`              | The auto-activation trigger. Lead with `Use when …` and list concrete conditions and keywords.                                 |
| `allowed-tools`            | Whitelist of tools. Omit `Edit`/`Write`/`Bash` to make a **read-only** skill — the pattern used by the reviewers.              |
| `context: fork`            | Runs the skill in an **isolated subagent**, so a big review/audit doesn't fill the main conversation's context.                |
| `disable-model-invocation` | `true` means it never auto-triggers — only runs on explicit request. `orchestrator` uses this so it isn't invoked by accident. |
| `model`                    | Pin a model (e.g. `haiku`) for cheap, narrow skills.                                                                           |

Examples in this repo:

- `code-reviewer` and `security-reviewer` use `context: fork` + read-only `allowed-tools` (`Read, Glob, Grep, Bash`) — they inspect and report, never edit.
- `orchestrator` uses `disable-model-invocation: true` — you summon it with "build me a feature," it dispatches the rest.
- Implementer skills (`backend-developer`, `web-developer`, `screen-builder`…) allow `Edit, Write, Bash` because they produce code.

### Shared rules

The **Shared Rules** section of `.claude/skills/README.md` is the single source of truth for type-safety, i18n, error-state, and responsive requirements. Skill bodies reference it with one line instead of restating it:

```markdown
> **Shared rules apply:** See README for type safety, i18n, screens, error states, and responsive design.
```

Do the same in any skill you add — it keeps the rules in one place.

## Worked example — add a skill end to end

Say you want an `email-templates` skill for building transactional emails.

1. **Create the directory and file:**

   ```
   .claude/skills/email-templates/SKILL.md
   ```

2. **Write the frontmatter + body:**

   ```yaml
   ---
   name: email-templates
   description: Use when creating or editing transactional emails - builds React Email templates, previews, and i18n subject lines
   allowed-tools: Read, Glob, Grep, Edit, Write, Bash
   ---
   # Email Templates

   How to build a transactional email in this repo…

   > **Shared rules apply:** See README for type safety and i18n.
   ```

3. **Register it in the skill index** — add a row to the **Available Skills** table and the **Skill Selection Guide** in `.claude/skills/README.md`.

4. **Register it in `CLAUDE.md`** — add a row to the Skills table there so the always-loaded context knows it exists.

5. **(Optional) wire it into the orchestrator** — if full feature builds should produce emails, add a phase to `orchestrator/SKILL.md`'s Pipeline that dispatches `email-templates`.

That's it — next session, Claude auto-loads it when your request matches the `description`.

## Worked example — trim to a smaller stack

Suppose you're shipping **web only**, no mobile, no experiments. Slim the toolkit:

1. **Delete skills you won't use:**

   ```
   rm -rf .claude/skills/mobile-developer .claude/skills/feature-flags
   ```

2. **De-reference them:** remove their rows from the **Available Skills** table and **Skill Selection Guide** in `.claude/skills/README.md`, and from the Skills table in `CLAUDE.md`.

3. **Prune the orchestrator pipeline:** in `orchestrator/SKILL.md`, drop `mobile-developer` from the parallel frontend phase so it only dispatches `web-developer`.

4. **Delete the matching rule and command** if they no longer apply: e.g. `rm .claude/rules/mobile.md`; trim any mobile step from `.claude/commands/new-screen.md`.

5. **Retarget the remaining rules' globs** to your paths (see below).

Keep skill names consistent across the three reference points (skill frontmatter `name`, skills README, `CLAUDE.md`) after any add/remove/rename.

## Rules and their `Applies to:` globs

Each file in `.claude/rules/` opens with a scope line, for example:

```markdown
# UI Development Rules

Applies to: `packages/ui/**`, `packages/components/**`

- ALL screens live in `packages/ui/src/screens/` …
```

When Claude works on a file matching the glob, the rule's bullets apply automatically. To adapt for your product:

- **Change the glob** to your package layout (e.g. `apps/frontend/**` instead of `packages/ui/**`).
- **Rewrite the bullets** to your conventions (your component library, your state rules).
- **Add a new rule file** for any area you want always-enforced — one file per concern, each with its own `Applies to:` line.

## Commands (slash commands)

`.claude/commands/*.md` are named recipes. The filename is the command (`new-endpoint.md` → `/new-endpoint`), the body is the steps, and `$ARGUMENTS` is whatever you type after it. They're ideal for routine multi-step chores — creating an endpoint, generating a migration, running the quality gate. Edit the steps to match your stack, delete ones you won't use, and add your own by dropping in a new `.md` file.

## The format hook

`.claude/hooks/format-file.sh` auto-formats files after Claude edits them. It's wired in `.claude/settings.json`:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "$CLAUDE_PROJECT_DIR/.claude/hooks/format-file.sh",
            "timeout": 15
          }
        ]
      }
    ]
  }
}
```

How it works:

- After every `Write` or `Edit`, the harness runs the script and pipes the tool call as JSON on stdin.
- The script reads `tool_input.file_path` from that JSON (via `jq`), checks the extension, and runs `npx prettier --write` on supported types (`.ts .tsx .js .jsx .json .css .md`).
- It exits `0` no matter what (`|| true`), so a formatting failure never blocks Claude.

To adapt it: swap Prettier for your formatter (Biome, `eslint --fix`, `ruff`, `gofmt`), or widen/narrow the extension `case`. Keep it non-fatal (`exit 0`) so edits are never blocked.

## Adding your own hooks

Hooks are configured in `.claude/settings.json` under `hooks`, keyed by event (`PostToolUse`, `PreToolUse`, `Stop`, and others). Each entry has a `matcher` (which tools it fires for) and a list of `command` hooks. To add one:

1. Write a script in `.claude/hooks/` (make it executable: `chmod +x`).
2. Add an entry under the relevant event with a `matcher` and your `command` (use `$CLAUDE_PROJECT_DIR` for repo-relative paths).
3. Give it a `timeout` and make failures non-fatal so it can't wedge a session.

Guidelines:

- **Keep hooks cross-platform and optional.** Contributors run macOS, Linux, and Windows/WSL. Prefer tools already in the repo's toolchain, degrade gracefully when a binary is missing, and never hard-fail.
- **Read tool input from stdin JSON**, as `format-file.sh` does, rather than assuming argument positions.
- Common uses: auto-format, lint-on-save, type-check gates, appending a reminder on `Stop`.

## Settings recap

`.claude/settings.json` is the harness config that's checked into the repo (shared with the team). Personal, un-committed overrides go in `.claude/settings.local.json`. Today this repo only configures the format hook; add permissions, env vars, or more hooks here as your workflow needs them.

## Where to go next

- Skill index, frontmatter cheat-sheet, and shared rules: [`.claude/skills/README.md`](../.claude/skills/README.md)
- Always-loaded project context and the skills table: [`CLAUDE.md`](../CLAUDE.md)
- Building features with the toolkit: [`docs/WORKING-WITH-CLAUDE.md`](./WORKING-WITH-CLAUDE.md)
