---
name: kiln-ui
description: Integrate, build, migrate, inspect/audit (体检/审计/查违规/逐页配组件), or safely upgrade (检查更新/升级版本) modern Web Admin and WordPress plugin admin UIs with Kiln UI. Trigger ONLY when the user mentions Kiln UI (or invokes /kiln-ui) or when the target project already contains assets/kiln-ui/manifest.json or KilnAssets.php.
---

# Kiln UI — Unified Agent Skill (Router & Core Workflow)

This skill is a **thin, version-free entry router** covering all Kiln UI workflows (building, migrating, read-only auditing/component-fitting, and controlled upgrades). Always resolve the versioned CLI archive from `manifest.json` instead of relying on memory or stale `npx` caches.

> **Path rule for `references/*.md`**: The specialized playbooks in `references/` live **inside this skill's own directory** (next to this `SKILL.md`), NOT in the target project's working directory. Always read `<THIS_SKILL_DIR>/references/<file>.md` (online fallback: `https://kilnui.r-66.cn/skills/kiln-ui/references/<file>.md`).

## 1. Mandatory Intent Router (Pick One Track First — Never Mix Modes)

| User Intent (EN / 中文信号) | Write Policy | Mandatory Action |
| --- | --- | --- |
| **Track A — Check / Audit / Component Fit** (`check`, `inspect`, `audit`, `体检`, `审计`, `查违规`, `配组件`, `看哪里凑合`) | **100% Read-only** (0 file edits) | **Read [`references/check.md`](references/check.md) first** (`<THIS_SKILL_DIR>/references/check.md`) and run the 3-Layer + 4-Gate Inspection Funnel. Deliver the report and wait for approval. |
| **Track B — Check Updates / Upgrade Package** (`update`, `upgrade`, `检查更新`, `升级 Kiln UI`, `换新版`) | **Dry-run first** -> confirm -> asset-only swap | **Read [`references/update.md`](references/update.md) first** (`<THIS_SKILL_DIR>/references/update.md`) and run the 4-Phase Controlled Upgrade. Never rewrite business views unasked. |
| **Track C — Migrate Legacy Admin / Multi-Page Plan** (`migrate`, `redesign admin`, `接入/迁移老后台`, `多页新建/改版`) | **4-Gate plan first** -> confirm -> batch build | Complete §2 + §3 (**4-Gate Page & Component Fit Protocol**) read-only, wait for user confirmation, then build & verify per §4. |
| **Track D — Routine Feature / Single-Page Edit** (`add/edit page, table, drawer, form` in an existing Kiln app) | **Pin installed version** -> targeted edit | **Never silently upgrade** installed assets. Pin `$KILN_CLI` to `installed.version` (§2), slice-read `spec`, implement, and pass strict `audit` + `verify` (§4). |

Never introduce Kiln UI into unrelated projects that did not ask for it, and never install this skill into a user's global agent directory during normal project onboarding.

## 2. Live CLI / MCP Bootstrap (Defeats `~/.npm/_npx` Fixed-URL Freeze)

1. **Detect host**: WordPress plugin (`Plugin Name:`, `wp-content`, `add_menu_page`, or `admin_enqueue_scripts`) -> `--host wp`; everything else -> `--host web`.
2. **Resolve the cache-safe versioned tarball** (npm permanently caches fixed URLs like `cli.tgz` by URL hash; resolving `manifest.json` via Node 18+ `fetch` guarantees instant cache hits on the same release and instant updates on new releases):
   ```sh
   KILN_VER=$(node -e 'fetch("https://kilnui.r-66.cn/dist/manifest.json").then(r=>r.json()).then(m=>console.log(m.version))')
   KILN_CLI="https://kilnui.r-66.cn/releases/kiln-admin-ui-${KILN_VER}.tgz"
   ```
   - **Track D version pinning (routine edits without upgrading)**: Run `npx -y "$KILN_CLI" check <project-dir> --host <web|wp> --json` first; if `installed.version` differs from `$KILN_VER` and the user did not ask to upgrade, switch `KILN_CLI="https://kilnui.r-66.cn/releases/kiln-admin-ui-${INSTALLED_VER}.tgz"` for `spec`, `template`, `audit --strict`, and `verify --strict` so contracts match the project's installed assets 1:1.
   - **Fallbacks** when `manifest.json` is unreachable: `npx -y https://kilnui.r-66.cn/cli.tgz <cmd>`, GitHub mirror `npx -y github:limsoo0923-lab/kiln-ui <cmd>`, a configured `kiln-ui` MCP server, or a verified offline kit.

| Step | CLI Command (`$KILN_CLI` = versioned `.tgz`) | MCP Tool |
| --- | --- | --- |
| 1. Read-only diagnose | `npx -y "$KILN_CLI" check <project-dir> --host <web\|wp> --json` | `kiln_check` |
| 2. Initialize new install | `npx -y "$KILN_CLI" init <project-dir> --host <web\|wp> [--prefix <slug>] [--assets-dir <rel>] [--starter]` | (CLI only — writes files) |
| 3. Safe in-place upgrade | `npx -y "$KILN_CLI" update <project-dir> --host <web\|wp> [--dry-run] [--sync-helper] [--sync-private-styles] [--json]` | (CLI only — Track B) |
| 4. Pull decision matrix | `npx -y "$KILN_CLI" spec --registry` (`--wp-helper` for WP PHP helper, `--feedback` for private-styles schema) | `kiln_spec` (`{ registry: true }`) |
| 5. List spec topics | `npx -y "$KILN_CLI" spec --list` | `kiln_list_topics` |
| 6. Slice-read component | `npx -y "$KILN_CLI" spec <keyword>` (EN or ZH, e.g. `drawer`, `抽屉`, `aiStream`) | `kiln_spec` |
| 7. Fetch clean template | `npx -y "$KILN_CLI" template <query\|--list> [--host <web\|wp>] [--skeleton-only] [--json]` | `kiln_template` |
| 8. Strict static audit | `npx -y "$KILN_CLI" audit <admin-dir> --host <web\|wp> --assets <project-dir>/assets/kiln-ui [--allow-version-mismatch] --strict [--lang en\|zh]` | `kiln_audit` |
| 9. Runtime contract verify | `npx -y "$KILN_CLI" verify <admin-dir-or-file...> --host <web\|wp> [--exclude <pat>] --strict [--lang en\|zh] [--json]` | `kiln_verify` |
| 10. Live browser forensics | `npx -y "$KILN_CLI" inspect <url...\|--print-probe> --host <web\|wp> --strict [--screenshots <dir>] [--json]` | (CLI / logged-in tab IIFE) |

## 3. 4-Gate Page & Component Fit Protocol (Track C: Migrations & Multi-Page Plans)

Complete all **4 gates** read-only and wait for user confirmation before editing business views:

1. **Gate 1 — Exhaustive Page & Surface Inventory**: List **every** admin page, route, sub-tab / disclosure panel, and Modal / Drawer sub-view, plus WordPress menus, submenus, Meta Boxes, settings pages, and custom list-table columns — preserving existing routes, capabilities, nonces, form `name` attributes, and save contracts. Never sample "2–4 representative views".
2. **Gate 2 — Completeness Cross-Check**: Cross-verify Gate 1 against Web route tables, sidebar navigation, `pages/` / `views/`, and hash/tab panels — or WP `add_menu_page`, `add_submenu_page`, `add_options_page`, `add_meta_box`, custom column hooks, and AJAX partial templates. Open the plan with `Verified N pages / M sub-surfaces against <entry-sources> (0 omitted)` and fill any gap before Gate 3.
3. **Gate 3 — Page-by-Page Skeleton & Component Mapping**: Query `template --list`, `spec --registry`, and `spec <keyword>` to assign each page's target shell width, 12-page official starter skeleton, and native components — replacing makeshift patterns that pass static syntax checks (flat card `<input>` walls -> read-only `.kiln-card-list` + `Drawer`/`Modal`; row-delete `Modal` -> `Popconfirm`; searchable/long bare `<select>` -> `Combobox` or short fixed -> `Listbox`; hand-rolled dates -> `.kiln-date-range`/`.kiln-date-picker`; stacked hierarchy checkboxes -> `.kiln-tree`; fake `.kiln-card` stats/notices/empties -> `.kiln-stat-grid`/`.kiln-notice`/standalone `.kiln-empty`; image-URL inputs -> `.kiln-media-picker`/`[data-kiln-gallery]`; plain 403/404/503 text -> `.kiln-result`).
4. **Gate 4 — Independent Verification & Anti-Overdesign Check**: For `>= 3` pages, spawn a fresh, cold-start read-only subagent — **passing the target paths, your Gate 1–3 draft table, and the live `spec --registry` + `template --list` output** — to blind-review Gates 2 & 3: check for omitted sub-surfaces, verify editing surfaces (`Modal` vs `Popconfirm` vs `Drawer` vs `.kiln-workbench`) and selectors (`switch` vs `radio` vs `choice-cards` vs `segmented`; `Listbox` vs `Combobox` vs `Tag Input` vs `Repeater`), enforce self-bordered and drawer nesting rules, keep max 1 `.kiln-btn--primary` per action area, and **never force unneeded showcase components onto pages that do not need them**. (If subagents are unavailable in the host runtime, run an explicit second pass against `spec --registry` and note `Subagent unavailable — single-agent registry verification pass`.)

## 4. Host, Engineering & Pre-Delivery Invariants (Tracks C & D)

1. **Asset integrity & ESM**: Pass `--assets-dir <orig-path>` if `check` finds a custom install path. Never hand-edit or prune files inside `assets/kiln-ui/` (including non-`.min` files, `icons/LUCIDE-LICENSE.txt`, and `manifest.json`). For ESM bundlers before public npm publication, install `npm i "https://kilnui.r-66.cn/releases/kiln-admin-ui-${KILN_VER}.tgz"` (never install the unrelated `kiln-ui` npm package).
2. **Select & slice-read before writing markup**: Run `spec --registry`, pull a clean starter via `template <query> --host <web|wp> --skeleton-only`, and query exact contracts via `spec <keyword>`.
3. **Hard DOM & host rules**:
   - Wrap all markup in `.kiln-admin` (never Shadow DOM; serve SVG sprites same-origin).
   - WordPress load order: `kiln-ui-wp.min.js` **before** `kiln-ui.min.js`; `kiln-ui-wp.min.css` **after** `kiln-ui.min.css`. Never override `--kiln-host-top` on WP, and never nest a second `<form>` inside WP metaboxes.
   - Explicit `type="button"` on non-submit buttons; accessible labels on icon buttons/inputs/dialogs; no native `alert()` / `confirm()` / `prompt()`; no box-in-box nesting (`.kiln-card` inside `.kiln-drawer__body`, self-bordered blocks inside `.kiln-card`, or `.kiln-table-wrap` inside plain `.kiln-card__body`); max 1 `.kiln-btn--primary` per action area.
   - Pair partial DOM swaps with `KilnUI.destroy(oldNode)` before and `KilnUI.init(host)` after.
   - Pause and ask before adding any third-party library (charts, rich-text editors) or domain CSS; run `spec --feedback` for the 13-field `.kiln/private-styles.json` schema.
4. **Strict exit-`0` gate**: Exclude non-admin/frontend/email folders and unsupported extensions (`.astro`, `.twig`, `.scss`) via `--exclude` or `.kiln/audit.json` (honored by both `audit` and `verify`). Run `audit --strict` (`static-pass`, exit `0`) and `verify --strict` (`pass`, exit `0`), self-healing via `suggestions`/`hint`/`fix`, then verify narrow-viewport reflow, `Esc` focus return, save/reload persistence, failure retry, and (on WP) `KilnAssets::ready()`.

## Reference Links

- [`references/check.md`](references/check.md) — Track A: Read-only 3-Layer & 4-Gate compliance + component-fit inspection playbook
- [`references/update.md`](references/update.md) — Track B: 4-Phase confirmation-gated in-place upgrade playbook
- [AGENTS.md](https://kilnui.r-66.cn/AGENTS.md) — Auto-onboarding, 10 hard rules, 12-page template map
- [Integration Guide](https://kilnui.r-66.cn/docs/INTEGRATION.md) — Host mounting, TypeScript types, SPA lifecycle, CSP, troubleshooting
- [Component Registry](https://kilnui.r-66.cn/docs/ai/registry.md) — Decision matrix & counterexamples (or `spec --registry`)
- [Component Specification](https://kilnui.r-66.cn/docs/SPEC.md) — Full component contracts (or `spec <keyword>`)
- [Static Audit Reference](https://kilnui.r-66.cn/docs/ai/audit.md) — `audit`, `verify`, and `inspect` rules
- [Private Style Registry](https://kilnui.r-66.cn/docs/ai/feedback.md) — `.kiln/private-styles.json` schema (or `spec --feedback`; WP PHP helper via `spec --wp-helper`)
