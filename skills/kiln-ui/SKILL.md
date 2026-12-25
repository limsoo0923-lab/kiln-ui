---
name: kiln-ui
description: Integrate, build, migrate, inspect, safely upgrade, or audit modern Web Admin and WordPress plugin admin pages with Kiln UI. Trigger ONLY when the user explicitly mentions Kiln UI or the target project already contains assets/kiln-ui/manifest.json or KilnAssets.php.
---

# Kiln UI Agent Skill (Thin Pointer)

This optional skill is intentionally a **thin, version-free pointer** so it never goes stale across Kiln UI releases. Always read the latest [`AGENTS.md`](../../AGENTS.md) or run the live CLI/MCP tools instead of relying on memory.

## Core Guardrails

1. **Always pull live rules & tools**: Prefer `npx -y github:limsoo0923-lab/kiln-ui <check|init|spec|audit|mcp>` (or a configured `kiln-ui` MCP server) so every run uses the latest spec, icon whitelist, and auditor without reinstalling this skill. When offline, fall back to a verified local checkout or offline kit per [`AGENTS.md` §0](../../AGENTS.md).
2. **Never silently upgrade existing projects**: When doing routine page edits in an existing Kiln UI project, keep the installed version intact. Only run an upgrade when the user explicitly asks to check for updates or upgrade — run `check --json` first, report the version/`buildId` diff and WP helper drift, and wait for user confirmation before overwriting assets.
3. **Never touch unrelated projects or install globals unasked**: Do not introduce Kiln UI into projects that did not ask for it, and do not copy this skill into a user's global agent directory during normal project onboarding.

## Preferred Tooling (CLI or MCP)

| Step | CLI Command | MCP Tool |
| --- | --- | --- |
| 1. Read-only diagnose | `npx -y github:limsoo0923-lab/kiln-ui check <project-dir> --host <web\|wp> --json` | `kiln_check` |
| 2. Initialize / upgrade | `npx -y github:limsoo0923-lab/kiln-ui init <project-dir> --host <web\|wp> [--prefix <slug>] [--assets-dir <rel>] [--starter]` | (CLI only — writes files) |
| 3. List spec topics | `npx -y github:limsoo0923-lab/kiln-ui spec --list` | `kiln_list_topics` |
| 4. Slice-read component | `npx -y github:limsoo0923-lab/kiln-ui spec <keyword>` (EN or ZH, e.g. `drawer`, `抽屉`, `aiStream`) | `kiln_spec` |
| 5. Strict static audit | `npx -y github:limsoo0923-lab/kiln-ui audit <admin-dir> --host <web\|wp> --assets <project-dir>/assets/kiln-ui --strict` | `kiln_audit` |

## Standard Workflow

1. **Detect host and diagnose read-only**:
   - WordPress plugin (`Plugin Name:`, `wp-content`, `add_menu_page`, or `admin_enqueue_scripts`) -> `--host wp`.
   - Everything else -> `--host web`.
   - Run `check --json` first. For non-Kiln migrations or version upgrades, present the plan and wait for confirmation before editing code.
2. **Initialize or upgrade assets safely**:
   - Pass `--assets-dir <orig-path>` if `check` detects a custom install path to avoid duplicate folders.
   - Never edit or prune any file inside `assets/kiln-ui/` (including non-`.min` files, `icons/LUCIDE-LICENSE.txt`, and `manifest.json`).
3. **Select and slice-read before writing markup**:
   - Check [`docs/ai/registry.md`](../../docs/ai/registry.md) for the decision matrix across 31 topics, 43 confused variants, and explicit non-goals.
   - Query only the needed component markup and API with `spec <keyword>` (or slice-read [`docs/SPEC.md`](../../docs/SPEC.md) via its top line-number index).
4. **Follow host and engineering invariants**:
   - Wrap all markup in `.kiln-admin` (never inside Shadow DOM; keep SVG sprites same-origin).
   - WordPress load order: `kiln-ui-wp.min.js` **before** `kiln-ui.min.js`; `kiln-ui-wp.min.css` **after** `kiln-ui.min.css`. Never override `--kiln-host-top` on WP.
   - Explicit `type="button"` on non-submit buttons; no native `alert()` / `confirm()` / `prompt()`; no box-in-box nesting (`.kiln-card` inside `.kiln-drawer__body`, or `.kiln-table-wrap` directly inside plain `.kiln-card__body`).
   - Pair partial DOM swaps with `KilnUI.destroy(oldNode)` before and `KilnUI.init(host)` after.
   - Pause and ask before adding any third-party functional library (charts, rich-text editors) or domain-specific CSS; register approved private rules in `.kiln/private-styles.json` per [`docs/ai/feedback.md`](../../docs/ai/feedback.md).
5. **Run strict audit and self-heal until `static-pass` (exit `0`)**:
   - Exclude non-admin/frontend/email folders and unsupported extensions (`.vue`, `.svelte`, `.scss`) via `--exclude` or `.kiln/audit.json`.
   - Use each finding's `suggestions`, `hint`, and `spec` line anchor to fix issues in one pass (see [`docs/ai/audit.md`](../../docs/ai/audit.md)).
   - Finish with narrow-viewport reflow, `Esc` focus return, save/reload persistence, failure retry, and (on WP) `KilnAssets::ready()` checks.

## Reference Links

- [`AGENTS.md`](../../AGENTS.md) — Auto-onboarding, 10 hard rules, 12-page template map
- [`docs/INTEGRATION.md`](../../docs/INTEGRATION.md) — Host mounting, SPA lifecycle, CSP, troubleshooting
- [`docs/ai/registry.md`](../../docs/ai/registry.md) — Component selection and counterexamples
- [`docs/SPEC.md`](../../docs/SPEC.md) — Full component contracts with line-number index
- [`docs/ai/audit.md`](../../docs/ai/audit.md) — Static audit rules and self-healing output fields
- [`docs/ai/feedback.md`](../../docs/ai/feedback.md) — Private style registry and gap logging
