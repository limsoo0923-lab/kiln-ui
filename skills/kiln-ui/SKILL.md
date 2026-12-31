---
name: kiln-ui
description: Integrate, build, migrate, inspect, safely upgrade, or audit modern Web Admin and WordPress plugin admin pages with Kiln UI. Trigger ONLY when the user explicitly mentions Kiln UI or the target project already contains assets/kiln-ui/manifest.json or KilnAssets.php.
---

# Kiln UI Agent Skill (Thin Pointer)

This optional skill is intentionally a **thin, version-free pointer** so it never goes stale across Kiln UI releases. Always pull the latest live CLI/MCP contracts instead of relying on memory.

## Core Guardrails

1. **Always pull live rules & tools**: Prefer `npx -y https://kilnui.r-66.cn/cli.tgz <check|init|update|spec|template|audit|verify|inspect|mcp>` (no git or npm account needed; GitHub mirror: `npx -y github:limsoo0923-lab/kiln-ui`, or a configured `kiln-ui` MCP server) so every run uses the latest spec, decision matrix, templates, icon whitelist, auditor, and verifier without reinstalling this skill. When offline, fall back to a verified local checkout or offline kit.
2. **Never silently upgrade existing projects**: When doing routine page edits in an existing Kiln UI project, keep the installed version intact. Only run an upgrade when the user explicitly asks to check for updates or upgrade — run `update --dry-run --json` (or `/kiln-update`) first, report the version/`buildId` diff, WP helper drift, and stale private styles, and wait for user confirmation before overwriting assets.
3. **Never touch unrelated projects or install globals unasked**: Do not introduce Kiln UI into projects that did not ask for it, and do not copy this skill into a user's global agent directory during normal project onboarding.

## Preferred Tooling (CLI or MCP)

| Step | CLI Command | MCP Tool |
| --- | --- | --- |
| 1. Read-only diagnose | `npx -y https://kilnui.r-66.cn/cli.tgz check <project-dir> --host <web\|wp> --json` | `kiln_check` |
| 2. Initialize new install | `npx -y https://kilnui.r-66.cn/cli.tgz init <project-dir> --host <web\|wp> [--prefix <slug>] [--assets-dir <rel>] [--starter]` | (CLI only — writes files) |
| 3. Safe in-place upgrade | `npx -y https://kilnui.r-66.cn/cli.tgz update <project-dir> --host <web\|wp> [--dry-run] [--sync-helper] [--sync-private-styles] [--json]` | (CLI only — `/kiln-update`) |
| 4. Pull decision matrix | `npx -y https://kilnui.r-66.cn/cli.tgz spec --registry` | `kiln_spec` (`{ registry: true }`) |
| 5. List spec topics | `npx -y https://kilnui.r-66.cn/cli.tgz spec --list` | `kiln_list_topics` |
| 6. Slice-read component | `npx -y https://kilnui.r-66.cn/cli.tgz spec <keyword>` (EN or ZH, e.g. `drawer`, `抽屉`, `aiStream`) | `kiln_spec` |
| 7. Fetch clean template | `npx -y https://kilnui.r-66.cn/cli.tgz template <query\|--list> [--host <web\|wp>] [--skeleton-only] [--json]` | `kiln_template` |
| 8. Strict static audit | `npx -y https://kilnui.r-66.cn/cli.tgz audit <admin-dir> --host <web\|wp> --assets <project-dir>/assets/kiln-ui --strict [--lang en\|zh]` | `kiln_audit` |
| 9. Runtime contract verify | `npx -y https://kilnui.r-66.cn/cli.tgz verify <admin-dir-or-file...> --host <web\|wp> --strict [--lang en\|zh] [--json]` | `kiln_verify` |

## 4-Gate Page & Component Fit Protocol (Mandatory for Migrations & Multi-Page Plans)

Whenever migrating an existing non-Kiln admin or planning a multi-page app/redesign (routine single-page tweaks and `/kiln-update` package swaps skip full-repo inventory), complete all **4 gates** read-only and wait for user confirmation before editing business views:

1. **Gate 1 — Exhaustive Page & Surface Inventory**: List **every** admin page, route, sub-tab / disclosure panel, and Modal / Drawer sub-view, plus WordPress menus, submenus, Meta Boxes, settings pages, and custom list-table columns — preserving existing routes, capabilities, nonces, form `name` attributes, and save contracts. Never sample "2–4 representative views".
2. **Gate 2 — Completeness Cross-Check**: Cross-verify Gate 1 against Web route tables, sidebar navigation, `pages/` / `views/`, and hash/tab panels — or WP `add_menu_page`, `add_submenu_page`, `add_options_page`, `add_meta_box`, custom column hooks, and AJAX partial templates. State `Verified N pages / M sub-surfaces against <entry-sources> (0 omitted)` at the top of the plan and fill any gap before Gate 3.
3. **Gate 3 — Page-by-Page Skeleton & Component Mapping**: Query live `template --list`, `spec --registry`, and `spec <keyword>` to assign each page's target width, 12-page official starter skeleton, and native components — replacing makeshift patterns that pass static syntax checks (flat card `<input>` walls -> read-only `.kiln-card-list` + `Drawer`/`Modal`; row-delete `Modal` -> `Popconfirm`; searchable/long bare `<select>` -> `Combobox` or short fixed -> `Listbox`; hand-rolled dates -> `.kiln-date-range`/`.kiln-date-picker`; stacked hierarchy checkboxes -> `.kiln-tree`; fake `.kiln-card` stats/notices/empties -> `.kiln-stat-grid`/`.kiln-notice`/standalone `.kiln-empty`; image-URL inputs -> `.kiln-media-picker`/`[data-kiln-gallery]`; plain 403/404/503 text -> `.kiln-result`).
4. **Gate 4 — Independent Verification & Anti-Overdesign Check**: For `>= 3` pages, spawn a fresh, cold-start read-only subagent to blind-review Gates 2 & 3 against `spec --registry` (31 topics, 43 confused variants, 10 nesting rules): check for omitted sub-surfaces, verify editing surfaces (`Modal` vs `Popconfirm` vs `Drawer` vs `.kiln-workbench`) and selectors (`switch` vs `radio` vs `choice-cards` vs `segmented`; `Listbox` vs `Combobox` vs `Tag Input` vs `Repeater`), enforce self-bordered and drawer nesting rules, keep max 1 `.kiln-btn--primary` per action area, and **never force unneeded showcase components onto pages that do not need them**. (If subagents are unavailable in the host environment, run an explicit second pass against `spec --registry` and note `Subagent unavailable — single-agent registry verification pass`.)

## Standard Workflow

1. **Detect host and diagnose read-only**:
   - WordPress plugin (`Plugin Name:`, `wp-content`, `add_menu_page`, or `admin_enqueue_scripts`) -> `--host wp`.
   - Everything else -> `--host web`.
   - Run `check --json` first. For non-Kiln migrations or multi-page plans, run the **4-Gate Page & Component Fit Protocol** above, present the Gate-4-verified plan, and wait for confirmation before editing code. (For pure package upgrades, follow `/kiln-update` instead.)
2. **Initialize or upgrade assets safely**:
   - Pass `--assets-dir <orig-path>` if `check` detects a custom install path to avoid duplicate folders.
   - Never edit or prune any file inside `assets/kiln-ui/` (including non-`.min` files, `icons/LUCIDE-LICENSE.txt`, and `manifest.json`).
3. **Select starter and slice-read before writing markup**:
   - Run `spec --registry` (or `kiln_spec({ registry: true })`) for the decision matrix across 31 topics, 43 confused variants, and explicit non-goals.
   - Pull a stripped page starter with `template <query> --host <web|wp> --skeleton-only`, then query exact component contracts with `spec <keyword>`.
4. **Follow host and engineering invariants**:
   - Wrap all markup in `.kiln-admin` (never inside Shadow DOM; keep SVG sprites same-origin).
   - WordPress load order: `kiln-ui-wp.min.js` **before** `kiln-ui.min.js`; `kiln-ui-wp.min.css` **after** `kiln-ui.min.css`. Never override `--kiln-host-top` on WP.
   - Explicit `type="button"` on non-submit buttons; accessible labels on icon buttons/inputs/dialogs; no native `alert()` / `confirm()` / `prompt()`; no box-in-box nesting (`.kiln-card` inside `.kiln-drawer__body`, self-bordered blocks inside `.kiln-card`, or `.kiln-table-wrap` inside plain `.kiln-card__body`); max 1 `.kiln-btn--primary` per action area.
   - Pair partial DOM swaps with `KilnUI.destroy(oldNode)` before and `KilnUI.init(host)` after. TypeScript projects can consume `types/kiln-ui.d.ts` directly.
   - Pause and ask before adding any third-party functional library (charts, rich-text editors) or domain-specific CSS; register approved private rules in `.kiln/private-styles.json`.
5. **Run strict audit & verify until exit `0`**:
   - `.vue` and `.svelte` SFCs are audited natively (plain CSS `<style>`). Exclude non-admin/frontend/email folders and unsupported extensions (`.astro`, `.twig`, `.scss`) via `--exclude` or `.kiln/audit.json`.
   - Use each finding's `suggestions`, `hint`, `spec`, and `fix` fields to self-heal in one pass.
   - Finish with narrow-viewport reflow, `Esc` focus return, save/reload persistence, failure retry, and (on WP) `KilnAssets::ready()` checks.

## Reference Links

- [`AGENTS.md`](../../AGENTS.md) — Auto-onboarding, 10 hard rules, 12-page template map (in-repo / offline kit only)
- [`docs/INTEGRATION.md`](../../docs/INTEGRATION.md) — Host mounting, TypeScript types, SPA lifecycle, CSP, troubleshooting (in-repo / offline kit only)
- [`docs/ai/registry.md`](../../docs/ai/registry.md) — Component selection and counterexamples (in-repo / offline kit only; run CLI `spec --registry` when installed globally)
- [`docs/SPEC.md`](../../docs/SPEC.md) — Full component contracts with line-number index (in-repo / offline kit only)
- [`docs/ai/audit.md`](../../docs/ai/audit.md) — Static audit rules, Vue/Svelte & JSX checks, self-healing output fields
- [`docs/ai/feedback.md`](../../docs/ai/feedback.md) — Private style registry and gap logging
- [`skills/kiln-check/SKILL.md`](../kiln-check/SKILL.md) — Global read-only compliance & 4-Gate component-fit inspection (`/kiln-check`)
- [`skills/kiln-update/SKILL.md`](../kiln-update/SKILL.md) — Controlled in-place upgrade workflow (`/kiln-update`)
