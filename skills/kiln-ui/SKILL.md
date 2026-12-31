---
name: kiln-ui
description: Integrate, build, migrate, inspect, safely upgrade, or audit modern Web Admin and WordPress plugin admin pages with Kiln UI. Trigger ONLY when the user explicitly mentions Kiln UI or the target project already contains assets/kiln-ui/manifest.json or KilnAssets.php.
---

# Kiln UI Agent Skill (Thin Pointer)

This optional skill is intentionally a **thin, version-free pointer** so it never goes stale across Kiln UI releases. Always resolve the versioned CLI archive instead of relying on memory or stale `npx` URL caches.

## Core Guardrails

1. **Resolve versioned tarball URLs (defeats `~/.npm/_npx` fixed-URL freeze & matches installed contracts)**:
   - npm caches fixed tarball URLs (`https://kilnui.r-66.cn/cli.tgz`) permanently by URL hash in `~/.npm/_npx`. Always resolve the exact versioned release tarball first (Node 18+ built-in `fetch`, zero extra deps):
     ```sh
     KILN_VER=$(node -e 'fetch("https://kilnui.r-66.cn/dist/manifest.json").then(r=>r.json()).then(m=>console.log(m.version))')
     KILN_CLI="https://kilnui.r-66.cn/releases/kiln-admin-ui-${KILN_VER}.tgz"
     ```
   - **Existing project routine edits (without upgrading)**: After `npx -y "$KILN_CLI" check <project-dir> --host <web|wp> --json` reports `installed.version` (e.g. an older `2.4.x`), pin `KILN_CLI="https://kilnui.r-66.cn/releases/kiln-admin-ui-${INSTALLED_VER}.tgz"` for `spec`, `template`, `audit --strict`, and `verify --strict` so generated markup and strict static audit match the project's installed assets 1:1.
   - Short-URL / mirror fallbacks when `manifest.json` cannot be fetched: `npx -y https://kilnui.r-66.cn/cli.tgz <cmd>` or `npx -y github:limsoo0923-lab/kiln-ui <cmd>` (or a configured `kiln-ui` MCP server, or verified offline kit).
2. **Never silently upgrade existing projects**: Keep the installed version intact during routine page edits. Only upgrade when the user explicitly asks to check for updates or upgrade — run `update --dry-run --json` (or `/kiln-update`) first, report the version/`buildId` diff, WP helper drift, and stale private styles, and wait for user confirmation before overwriting assets.
3. **Never touch unrelated projects or install globals unasked**: Do not introduce Kiln UI into projects that did not ask for it, and do not copy this skill into a user's global agent directory during normal project onboarding.

## Preferred Tooling (CLI or MCP)

| Step | CLI Command (`$KILN_CLI` = versioned `.tgz` above) | MCP Tool |
| --- | --- | --- |
| 1. Read-only diagnose | `npx -y "$KILN_CLI" check <project-dir> --host <web\|wp> --json` | `kiln_check` |
| 2. Initialize new install | `npx -y "$KILN_CLI" init <project-dir> --host <web\|wp> [--prefix <slug>] [--assets-dir <rel>] [--starter]` | (CLI only — writes files) |
| 3. Safe in-place upgrade | `npx -y "$KILN_CLI" update <project-dir> --host <web\|wp> [--dry-run] [--sync-helper] [--sync-private-styles] [--json]` | (CLI only — `/kiln-update`) |
| 4. Pull decision matrix | `npx -y "$KILN_CLI" spec --registry` (`--wp-helper` for WP PHP helper, `--feedback` for private-styles schema) | `kiln_spec` (`{ registry: true }`) |
| 5. List spec topics | `npx -y "$KILN_CLI" spec --list` | `kiln_list_topics` |
| 6. Slice-read component | `npx -y "$KILN_CLI" spec <keyword>` (EN or ZH, e.g. `drawer`, `抽屉`, `aiStream`) | `kiln_spec` |
| 7. Fetch clean template | `npx -y "$KILN_CLI" template <query\|--list> [--host <web\|wp>] [--skeleton-only] [--json]` | `kiln_template` |
| 8. Strict static audit | `npx -y "$KILN_CLI" audit <admin-dir> --host <web\|wp> --assets <project-dir>/assets/kiln-ui --strict [--lang en\|zh]` | `kiln_audit` |
| 9. Runtime contract verify | `npx -y "$KILN_CLI" verify <admin-dir-or-file...> --host <web\|wp> [--exclude <pat>] --strict [--lang en\|zh] [--json]` | `kiln_verify` |

## 4-Gate Page & Component Fit Protocol (Mandatory for Migrations & Multi-Page Plans)

Whenever migrating an existing non-Kiln admin or planning a multi-page app/redesign (routine single-page tweaks and `/kiln-update` package swaps skip full-repo inventory), complete all **4 gates** read-only and wait for user confirmation before editing business views:

1. **Gate 1 — Exhaustive Page & Surface Inventory**: List **every** admin page, route, sub-tab / disclosure panel, and Modal / Drawer sub-view, plus WordPress menus, submenus, Meta Boxes, settings pages, and custom list-table columns — preserving existing routes, capabilities, nonces, form `name` attributes, and save contracts. Never sample "2–4 representative views".
2. **Gate 2 — Completeness Cross-Check**: Cross-verify Gate 1 against Web route tables, sidebar navigation, `pages/` / `views/`, and hash/tab panels — or WP `add_menu_page`, `add_submenu_page`, `add_options_page`, `add_meta_box`, custom column hooks, and AJAX partial templates. State `Verified N pages / M sub-surfaces against <entry-sources> (0 omitted)` at the top of the plan and fill any gap before Gate 3.
3. **Gate 3 — Page-by-Page Skeleton & Component Mapping**: Query live `template --list`, `spec --registry`, and `spec <keyword>` to assign each page's target width, 12-page official starter skeleton, and native components — replacing makeshift patterns that pass static syntax checks (flat card `<input>` walls -> read-only `.kiln-card-list` + `Drawer`/`Modal`; row-delete `Modal` -> `Popconfirm`; searchable/long bare `<select>` -> `Combobox` or short fixed -> `Listbox`; hand-rolled dates -> `.kiln-date-range`/`.kiln-date-picker`; stacked hierarchy checkboxes -> `.kiln-tree`; fake `.kiln-card` stats/notices/empties -> `.kiln-stat-grid`/`.kiln-notice`/standalone `.kiln-empty`; image-URL inputs -> `.kiln-media-picker`/`[data-kiln-gallery]`; plain 403/404/503 text -> `.kiln-result`).
4. **Gate 4 — Independent Verification & Anti-Overdesign Check**: For `>= 3` pages, spawn a fresh, cold-start read-only subagent — **passing the target paths, your Gate 1–3 draft table, and the live `spec --registry` + `template --list` output** — to blind-review Gates 2 & 3: check for omitted sub-surfaces, verify editing surfaces (`Modal` vs `Popconfirm` vs `Drawer` vs `.kiln-workbench`) and selectors (`switch` vs `radio` vs `choice-cards` vs `segmented`; `Listbox` vs `Combobox` vs `Tag Input` vs `Repeater`), enforce self-bordered and drawer nesting rules, keep max 1 `.kiln-btn--primary` per action area, and **never force unneeded showcase components onto pages that do not need them**. (If subagents are unavailable in the host environment, run an explicit second pass against `spec --registry` and note `Subagent unavailable — single-agent registry verification pass`.)

## Standard Workflow

1. **Detect host and diagnose read-only**:
   - WordPress plugin (`Plugin Name:`, `wp-content`, `add_menu_page`, or `admin_enqueue_scripts`) -> `--host wp`; everything else -> `--host web`.
   - Run `check --json` first. For non-Kiln migrations or multi-page plans, run the **4-Gate Page & Component Fit Protocol** above, present the Gate-4-verified plan, and wait for confirmation before editing code. (For pure package upgrades, follow `/kiln-update` instead.)
2. **Initialize or consume assets safely**:
   - Pass `--assets-dir <orig-path>` if `check` detects a custom install path to avoid duplicate folders. Never edit or prune any file inside `assets/kiln-ui/` (including non-`.min` files, `icons/LUCIDE-LICENSE.txt`, and `manifest.json`).
   - For ESM bundler installs before public npm publication, install the versioned tarball `npm i "https://kilnui.r-66.cn/releases/kiln-admin-ui-${KILN_VER}.tgz"` (never install the unrelated `kiln-ui` npm package).
3. **Select starter and slice-read before writing markup**:
   - Run `spec --registry` (or `kiln_spec({ registry: true })`) for the decision matrix across 31 topics, 43 confused variants, and explicit non-goals.
   - Pull a stripped page starter with `template <query> --host <web|wp> --skeleton-only`, then query exact component contracts with `spec <keyword>`.
4. **Follow host and engineering invariants**:
   - Wrap all markup in `.kiln-admin` (never inside Shadow DOM; keep SVG sprites same-origin).
   - WordPress load order: `kiln-ui-wp.min.js` **before** `kiln-ui.min.js`; `kiln-ui-wp.min.css` **after** `kiln-ui.min.css`. Never override `--kiln-host-top` on WP.
   - Explicit `type="button"` on non-submit buttons; accessible labels on icon buttons/inputs/dialogs; no native `alert()` / `confirm()` / `prompt()`; no box-in-box nesting (`.kiln-card` inside `.kiln-drawer__body`, self-bordered blocks inside `.kiln-card`, or `.kiln-table-wrap` inside plain `.kiln-card__body`); max 1 `.kiln-btn--primary` per action area.
   - Pair partial DOM swaps with `KilnUI.destroy(oldNode)` before and `KilnUI.init(host)` after.
   - Pause and ask before adding any third-party functional library (charts, rich-text editors) or domain-specific CSS; run `spec --feedback` for the 13-field `.kiln/private-styles.json` contract.
5. **Run strict audit & verify until exit `0`**:
   - `.vue` and `.svelte` SFCs are audited natively (plain CSS `<style>`). Exclude non-admin/frontend/email folders and unsupported extensions (`.astro`, `.twig`, `.scss`) via `--exclude` or `.kiln/audit.json` (honored by both `audit` and `verify`).
   - Use each finding's `suggestions`, `hint`, `spec`, and `fix` fields to self-heal in one pass. Finish with narrow-viewport reflow, `Esc` focus return, save/reload persistence, failure retry, and (on WP) `KilnAssets::ready()` checks.

## Reference Links

- [AGENTS.md](https://kilnui.r-66.cn/AGENTS.md) — Auto-onboarding, 10 hard rules, 12-page template map
- [Integration Guide](https://kilnui.r-66.cn/docs/INTEGRATION.md) — Host mounting, TypeScript types, SPA lifecycle, CSP, troubleshooting
- [Component Registry](https://kilnui.r-66.cn/docs/ai/registry.md) — Decision matrix & counterexamples (or `spec --registry`)
- [Component Specification](https://kilnui.r-66.cn/docs/SPEC.md) — Full component contracts (or `spec <keyword>`)
- [Static Audit Reference](https://kilnui.r-66.cn/docs/ai/audit.md) — `audit`, `verify`, and `inspect` rules
- [Private Style Registry](https://kilnui.r-66.cn/docs/ai/feedback.md) — `.kiln/private-styles.json` schema (or `spec --feedback`; WP PHP helper via `spec --wp-helper`)
- [Global Check Skill](https://kilnui.r-66.cn/skills/kiln-check/SKILL.md) — Read-only compliance & 4-Gate component-fit inspection (`/kiln-check`)
- [Controlled Upgrade Skill](https://kilnui.r-66.cn/skills/kiln-update/SKILL.md) — Confirmation-gated in-place upgrade workflow (`/kiln-update`)
