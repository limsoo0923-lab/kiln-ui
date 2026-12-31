# Kiln UI — Single Entry Point for AI Coding Agents (v2.4.0)

Kiln UI is a **lightweight, zero-dependency admin UI component library for modern Web Admin apps and WordPress** (`https://github.com/limsoo0923-lab/kiln-ui`).

- **Human previews**: `index.html` / [`zh/index.html`](zh/index.html) (landing), `docs.html` / [`zh/docs.html`](zh/docs.html) (gallery — click **HTML** top-right to copy markup), and [`docs/templates/dashboard.html`](docs/templates/dashboard.html) (12-page store admin demo). **Never** copy doc-shell files (`docs/wp-sim.js`, `docs/docs.*`, `docs/home.*`) or demo data (`docs/templates/suite-store.js`) into real projects.
- **Minimal AI reading path (no full-repo scan)**:
  1. **Read `AGENTS.md`**: Auto-onboarding, CLI/Skill/MCP tools, host paths, 10 hard rules, and 12-page template map.
  2. **Pick & slice-read**: Check [`docs/ai/registry.md`](docs/ai/registry.md) (31 topics, 43 easily confused variants, non-goals). Run `kiln-ui template <query> --skeleton-only` for clean page starters and `kiln-ui spec <keyword>` (or [`docs/SPEC.md`](docs/SPEC.md) top index) for 30–60 line contracts. Read [`docs/ai/public.json`](docs/ai/public.json) only when audit flags an unknown name. Host/SPA/CSP/TS details: [`docs/INTEGRATION.md`](docs/INTEGRATION.md).
- **Tooling**: Zero-dependency CLI [`bin/kiln-ui.mjs`](bin/kiln-ui.mjs) (`check`/`init`/`update`/`spec`/`template`/`audit`/`verify`/`inspect`/`mcp`), [`types/kiln-ui.d.ts`](types/kiln-ui.d.ts), [`llms.txt`](llms.txt), optional thin Skills [`skills/kiln-ui/SKILL.md`](skills/kiln-ui/SKILL.md), [`skills/kiln-check/SKILL.md`](skills/kiln-check/SKILL.md), and [`skills/kiln-update/SKILL.md`](skills/kiln-update/SKILL.md) (never install globally during onboarding).

## 0. Agent One-Click Auto-Onboarding

When asked to integrate or upgrade Kiln UI in `<PROJECT_DIR>`, **do not scrape web pages or guess markup**. **Prerequisite**: Node.js **18+** (zero-dependency ESM). Follow 4 steps:

1. **Locate `<KILN_DIR>` (first verified match with `dist/manifest.json` + `scripts/init-project.mjs`; offline kits also have `kit.json`)**:
   - **(a)** Existing workspace/sibling copy or extracted offline kit — use as-is (never edit offline-kit files; audited against `kit.json`).
   - **(b)** Existing `/tmp/kiln-ui` — confirm clean git repo, run `git -C /tmp/kiln-ui pull --ff-only`.
   - **(c)** Fresh clone — `git clone --depth 1 https://github.com/limsoo0923-lab/kiln-ui.git /tmp/kiln-ui`.
   - **Fallback**: Never overwrite/reset dirty `/tmp/kiln-ui`. On git/network failure, fall back to a verified local copy (state version) or ask for the offline kit.
2. **Detect root, host & scope (read-only)**:
   - Pinpoint the actual app/plugin root in monorepos/mixed stacks. `.vue` and `.svelte` SFCs are scanned natively (plain CSS `<style>` supported); exclude non-admin dirs and unsupported extensions (`public/`, `emails/`, `vendor/`, `.astro`, `.twig`, `.scss`) via `--exclude` or `.kiln/audit.json`.
   - Host: `--host wp` if `<PROJECT_DIR>` has `Plugin Name:`, `wp-content`, `add_menu_page`, or `admin_enqueue_scripts`; otherwise `--host web`.
   - Run:
     ```sh
     node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <rel>] --check --json
     ```
     Reports `fresh`/`legacy-1x`/`outdated`/`up-to-date`, `detectedAssetDirs`/`duplicateAssets`, WP `KilnAssets.php` drift, and stale `.kiln/private-styles.json` `buildId`s. If a non-default path is found (e.g. `static/vendor/kiln`), pass `--assets-dir <rel>` on subsequent calls to avoid duplicates.
3. **Route by state (confirm before editing existing code)**:
   - **`fresh` + new app/page**: Confirm host shell & skeleton, run §1 init, then build per §3–§5.
   - **`fresh` + existing non-Kiln admin**: Read-only inventory pages, routes/menus, caps/nonces, form `name`s, async swaps, and exclusions. Present an **old page → Kiln skeleton** plan and **wait for confirmation**.
   - **`fresh` + frontend/personal/marketing site only (no existing admin)**: Kiln UI is an **admin** UI library. Never scaffold a new admin unasked and never silently overwrite the public homepage — stop and ask whether the user wants (a) a separate admin area (e.g. `admin/`) or (b) to explicitly redesign a named page with Kiln UI.
   - **`legacy-1x` / `outdated`**: Run `kiln-ui update <PROJECT_DIR> --host <web|wp> --dry-run --json` first to report old → new `version`/`buildId`, resolved asset dir, duplicates, `includes/KilnAssets.php` drift (incl. custom methods), Web `?v=` refs, and `.kiln/private-styles.json` status. **After confirmation, upgrade in place**:
     1. Run `kiln-ui update <PROJECT_DIR> --host <web|wp> [--sync-helper] [--sync-private-styles]` (auto-targets the existing asset dir; preserves WP `namespace` and skips customized helpers unless `--force`; only updates `domain` private-style `buildId`s); remove duplicate copies & stale enqueues.
     2. **WP**: Merge customized `includes/KilnAssets.php` against [`docs/wp-helper.php`](docs/wp-helper.php) if skipped (mismatched `VERSION` silently disables `enqueue()`). **Web**: Refresh reported `?v=<8-char-buildId>` refs.
     3. In `.kiln/private-styles.json`, review and remove covered `temporary` rules (never auto-renewed).
     4. Run `audit-plugin.mjs --strict` and `verify-runtime.mjs --strict` (§6) until `static-pass` / `pass` (exit `0`).
     5. Optionally list short modernization ideas (date range, uploader, inline edit) without expanding scope.
   - **`up-to-date`**: Skip reinstalling assets; go straight to §3.
   - **Integrity guard**: **Never hand-edit, reformat, or prune files inside `assets/kiln-ui/`** (including non-`.min` files for WP `SCRIPT_DEBUG`, `icons/LUCIDE-LICENSE.txt`, `manifest.json`) — breaks SHA-256 checks and silently disables WP `enqueue()`.
4. **Audit & verify**: Run §6 strict static audit (`static-pass`, exit `0`) and runtime verification (`pass`, exit `0`), plus runtime smoke checks.

## 1. Fast Project Initialization & Diagnostics

Do not hand-copy assets or hand-edit PHP namespaces. Pass `--assets-dir <rel>` for non-default paths (default `assets/kiln-ui`):

```sh
# 0) Read-only check
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <rel>] --check --json
# 1) Web Admin (auto-copies assets/kiln-ui/types/kiln-ui.d.ts; --no-types skips; add --starter for a new app)
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host web --starter
# 2) WordPress plugin (generates namespaced includes/KilnAssets.php; --ts adds .d.ts; --force overwrites)
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host wp --prefix my_shop
# 3) Unified CLI (preferred no-git URL: npx -y https://kilnui.r-66.cn/cli.tgz <cmd>; mirror: npx github:limsoo0923-lab/kiln-ui <cmd>)
node <KILN_DIR>/bin/kiln-ui.mjs check <PROJECT_DIR> --host <web|wp> --json
node <KILN_DIR>/bin/kiln-ui.mjs update <PROJECT_DIR> --host <web|wp> [--dry-run] [--sync-helper] [--sync-private-styles] [--json]
node <KILN_DIR>/bin/kiln-ui.mjs spec <keyword> [--compact] [--max-chars <n>]             # EN/ZH SPEC slice (closes fences)
node <KILN_DIR>/bin/kiln-ui.mjs template <query|--list> [--host web|wp] [--skeleton-only] [--section <name>] [--max-chars <n>] [--json]
node <KILN_DIR>/bin/kiln-ui.mjs audit <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict [--fix] [--dry-run] [--lang en|zh]
node <KILN_DIR>/bin/kiln-ui.mjs verify <admin-dir-or-file...> --host <web|wp> --strict [--lang en|zh] [--json]
node <KILN_DIR>/bin/kiln-ui.mjs inspect <url...> --host <web|wp> --strict [--screenshots <dir>] [--print-probe]
node <KILN_DIR>/bin/kiln-ui.mjs mcp                                    # stdio MCP (6 tools: spec/list_topics/template/check/audit[fixPreview]/verify)
```

WP essentials: ① `require_once __DIR__ . '/includes/KilnAssets.php'`; ② call `KilnAssets::enqueue(...)` in `admin_enqueue_scripts` only for matching `hook_suffix` (check `KilnAssets::ready()` before render); ③ call `wp_enqueue_media()` for `[data-kiln-media-picker]`. `open_page()` sanitizes `$actions_html` via `wp_kses()`. Preserve routes, capabilities, nonces, `name` attributes, and save contracts ([`docs/ai/prompts.md`](docs/ai/prompts.md)).

## 2. Dual-Host Mounting Matrix & Runtime Boundaries

| Host Scenario | Assets (keep `css/`, `js/`, `icons/`) | Root Container | Nav & Auth Owner |
| --- | --- | --- | --- |
| **Web Admin (greenfield)** | `kiln-ui.min.css` + `kiln-ui.min.js` | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | Built-in [App Shell](docs/SPEC.md#app-shell) & `.kiln-entry` |
| **Web Admin (embedded)** | Same (set `--kiln-host-top` if fixed header overlaps) | `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` | Host topbar/sidebar/routing/auth |
| **WP plugin full page** | Core + `kiln-ui-wp.min.css` (after) & `kiln-ui-wp.min.js` (before), target `hook_suffix` only | `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>` | WP menus/caps/nonces ([`docs/wp-helper.php`](docs/wp-helper.php)); no `.kiln-app` |
| **WP meta box / column / term** | Same (match hook + `post_type`) | `<div class="kiln-admin kiln-admin--embedded my-plugin">…</div>` | Inside WP `<form>`; never nest a 2nd `<form>` |

- **Locale**: `<html lang>` auto-detects `en*`/`zh*` (fallback `en`); override via `KilnUI.configure({ locale, i18n, root })` before `init()`. Client sorting and dropzone reject messages follow the root locale.
- **Multi-root**: Pass `{ root }` to async calls (`toast`, `confirm`, `prompt`, `copy`, `loading`, `aiStage`) when multiple `.kiln-admin` roots exist.
- **SVG sprites (same-origin only)**: `<svg><use href>` blocks cross-origin CDNs — serve `kiln-ui.svg`/`kiln-brands.svg` same-origin.
- **No Shadow DOM**: Overlays teleport to `.kiln-portal` on `document.body`.
- **WP JS/CSS order**: `kiln-ui-wp.min.js` **must** load before `kiln-ui.min.js` (`kiln-ui-wp.min.css` after `kiln-ui.min.css`), or `#wpadminbar` offset, media overlay ownership, notice relocation, and `wp.media` silently fail.
- **React / Vue / Svelte, ESM & TypeScript**: Wrap in `.kiln-admin`, pair DOM swaps with `KilnUI.destroy`/`init` (in Next.js/React Router, re-run on `pathname` changes; prefer same-origin `<svg><use href>` sprite icons over inline `<path>`), keep overlays outside hot subtrees. ESM imports (`dist/esm/`, SSR-safe, kept outside `manifest.json`): `kiln-admin-ui` (full) or `kiln-admin-ui/core` + `core.css` (slim, omits `aiStage`/`aiStream`/`watermark`/`countUp`/phone preview). `.vue`/`.svelte` SFCs are audited natively (plain CSS `<style>`); JSX allows dynamic `style={{ width, height, --* }}`; static typos in JSX `className={...}`, Vue `:class`, Svelte `class:`, and `classList.*` are caught by `audit`. Web `init` bundles `assets/kiln-ui/types/kiln-ui.d.ts` (toggle with `--ts`/`--no-types`; skipped by `audit`/`verify`). Copy from `docs/examples/react-orders.tsx`, `docs/examples/vue-products.vue`, `docs/examples/svelte-settings.svelte`; import types from [`types/kiln-ui.d.ts`](types/kiln-ui.d.ts).

## 3. Mandatory 4-Step Component Selection & Cheat Sheet

Run these **4 steps** before writing UI code — **never guess classes, attributes, or icons**:
1. **Shell & width**: Set root per §2 (`--narrow` 780 / `--dashboard` 920 / default 1040 / `--wide` 1280).
2. **Page skeleton**: Fetch a stripped starter via `kiln-ui template <query> --host <web|wp> --skeleton-only` (12-page map in §5) instead of inventing nesting.
3. **Read [`docs/ai/registry.md`](docs/ai/registry.md)**: Verify all 31 topics, 43 confused variants, and non-goals.
4. **Slice-read [`docs/SPEC.md`](docs/SPEC.md)**: Read only the matching 30–60 lines for exact markup/JS contracts.

| Decision Group | Pick Between | Switch / Avoid Signal |
| --- | --- | --- |
| **Editing surface** | `Modal` · `Popconfirm` · `Drawer` · `.kiln-workbench` | Destructive confirm → `Modal` (`KilnUI.confirm({ danger })`); row delete → `Popconfirm`; list-context edit → `Drawer`; multi-group + preview → `.kiln-workbench` |
| **Boolean / choice** | `.kiln-switch` · `.kiln-radio` · `.kiln-choice-cards` · `.kiln-segmented` | On/off toggle → `switch`; policy → `radio`; option + description → `choice-cards`; 2–4 view modes → `segmented` |
| **Select & rows** | `Listbox` · `Combobox` · `Tag Input` · `Repeater` · `.kiln-tree` | Short fixed select → `Listbox`; searchable list → `Combobox`; freeform terms → `Tag Input`; dynamic rows → `Repeater` (`<template>`); hierarchy/permissions → `.kiln-tree[data-kiln-tree]` |
| **Table / list / KPI** | `table="adaptive"` · `table="compare"` · `.kiln-card-list` · `.kiln-stat` | CRUD → `adaptive`; sticky matrix → `compare`; multi-field/long-copy collections → read-only `.kiln-card-list` (direct child of `.kiln-card`) + `Modal`/`Drawer` edit (avoid flat inline `<input>` walls); KPI count-up → `data-kiln-countup` / `KilnUI.countUp` |
| **Loading & AI reveal** | `.kiln-loading-screen` · `.kiln-skeleton` · `.kiln-loading-overlay` · `aiStage` / `aiStream` | Cold boot → `loading-screen` (`--contained` in WP); first fetch → `skeleton`; refresh → `loading-overlay`; SSE reply → `KilnUI.aiStream()`; full-page reveal → `KilnUI.aiStage.mount` |
| **Numeric / code / media** | `.kiln-number` · `.kiln-slider` · `.kiln-otp` · `.kiln-media-picker` · `[data-kiln-gallery]` | Count → `number`; threshold → `slider`; 2FA/code → `otp`; single image → `media-picker` (`--checker`/`--cover`); sortable multi-image → `gallery` |
| **Feedback & save bars** | `.kiln-notice` · `toast` · `.kiln-error` · `.kiln-result` · `.kiln-empty` · `.kiln-save-bar` / `.kiln-editor-bar` | Blocker → `notice`; receipt → `toast`; field error → `.kiln-error`; 403/404/503 → `result`; empty → standalone `.kiln-empty` (hits `:only-child` card padding; never append `.kiln-stepper` or repeat top KPI zeros); multi-section save → `save-bar`; split editor → `editor-bar` |
| **Command, sticky & polish** | `.kiln-command` · `.kiln-affix` · `watermark` · `tooltip` · `.kiln-popover` · `.kiln-date-picker` / `.kiln-date-range` · `.kiln-ai-field` · `.kiln-quiet-group` · `.kiln-border-beam` · `.kiln-no-print` / `.kiln-print-only` | `⌘K` → `KilnUI.command`; sticky bar → `.kiln-affix`; single/datetime → `date-picker` (span → `date-range`); print chrome/slips → built-in `@media print`; AI glow → `.kiln-ai-shimmer`/`-thought`/`-flash` |

**Scope fallback**: **Ask the user before adding third-party functional libraries (charts, rich-text editors) or domain CSS.** Once approved, wrap in `.kiln-card`, use `--kiln-*` tokens only, and register rules in `.kiln/private-styles.json` ([`docs/ai/feedback.md`](docs/ai/feedback.md)).

## 4. Ten Engineering & Visual Rules (Enforced by Static Audit & Verify)

1. **Stay inside `.kiln-admin`**: Overlays move to `.kiln-portal`. Full HTML docs with `<body>` missing `.kiln-admin` trigger `missing-admin-root`. Set `KilnUI.configure({ spriteUrl })` (same-origin only) if script paths change.
2. **Zero external UI frameworks / utility CSS**: No Tailwind, Bootstrap, AntD, FontAwesome. Use `.kiln-stack` (`--sm`/`--lg`), `.kiln-cluster` (`--between`/`--end`), `.kiln-grid` (`--3`/`--4`), `.kiln-split`. Add `.kiln-num` (numbers), `.kiln-mono` (IDs/code), `.kiln-truncate` (ellipsis).
3. **No inline layout `style` or CSS bloat**: HTML `style="..."` and JSX `style={{ ... }}` allow dynamic `width`/`height`/`minWidth`/`maxWidth`/CSS vars (`--*`), but block `margin*`/`padding*`/`gap`/`font*`/`borderRadius`/`boxShadow`/`color`/flex-grid `display`. Custom CSS `>30` non-token lines triggers `custom-css-bloat`; `@media`, `@keyframes`, `@import`, `@layer`, `@supports`, `@container`, `&` nesting, and non-CSS SFC `<style lang="...">` trigger `uncovered`. Register approved domain rules in `.kiln/private-styles.json` ([`docs/ai/feedback.md`](docs/ai/feedback.md)).
4. **No hallucinated names**: Never write runtime `internal` classes (e.g. `.kiln-toast--success`). Use only the **152 UI + 8 brand** SVG icons in [`docs/SPEC.md` §3](docs/SPEC.md).
5. **Required structure & button types**: Explicit `type="button"` on non-submit buttons; accessible labels on icon-only buttons, form inputs, and dialogs. `[data-kiln-repeater]` needs `<template data-kiln-repeater-template>`; `[data-kiln-tag-input]` needs `input[type="hidden"][data-kiln-tag-value]`; `[data-kiln-otp]` needs `input[type="hidden"][data-kiln-otp-value]`.
6. **No native dialogs or fake success**: No `alert()`/`confirm()`/`prompt()` — use `KilnUI.confirm`, `KilnUI.prompt`, `KilnUI.toast.show`. `KilnUI.toast.show` accepts either an object `KilnUI.toast.show({ type, title, message })` or the string shorthand `KilnUI.toast.show('Title', { type })` (`update` supports both forms too); invalid/empty first arguments return `null` and trigger `invalid-toast-call` in `verify`. Retain input & offer retry on failure.
7. **Dynamic DOM lifecycle**: Call `KilnUI.destroy(oldNode)` before AJAX/partial swaps and `KilnUI.init(host)` after; call `KilnUI.forms.markClean(form)` after save. Keep modals/drawers outside refresh regions.
8. **Brand tokens & host offsets**: Keep light baseline (`#f4f7f7` canvas + `#ffffff` cards). Override `--kiln-primary*` only under `.my-app.kiln-admin` and call `KilnUI.syncTheme()`. **Never override `--kiln-host-top` on WP** (fails `--host wp` audit). Avoid high-specificity rules like `.kiln-admin a { color: ... }`.
9. **No AI clutter or box-in-box nesting**:
   - `.kiln-notice`, `.kiln-disclosure-group`, `.kiln-code-block`, `.kiln-serp`, `.kiln-stat-grid` are self-bordered — place directly in `.kiln-shell`/`.kiln-stack`, never inside `.kiln-card` (`nested-self-bordered`).
   - Inside `.kiln-card`, put `.kiln-card__tabs`, `.kiln-filter-bar`, `.kiln-table-wrap`, `.kiln-card-list` as direct children (or inside `__body--flush`), never plain `__body` even through 1–2 wrappers (`nested-card-padding`). Never put `.kiln-card` inside `.kiln-drawer__body` (`nested-drawer-card`; use `.kiln-section` + `.kiln-summary-grid`).
   - Max **1** `.kiln-btn--primary` per action area (`multiple-primary-buttons`). No bottom save button or mixed `.kiln-save-bar` + `.kiln-editor-bar`. Put modal/drawer primary actions in `__foot`. Keep empty cards focused on `.kiln-empty` (no `.kiln-empty` + `.kiln-stepper` in the same `.kiln-card`, `empty-with-stepper`) and no fake buttons on zero-todo states.
10. **Width, table mode & 4 states**: `--narrow` (780), `--dashboard` (920), default (1040), `--wide` (1280). Use `data-kiln-table="adaptive"` for CRUD, `compare` for matrices. Always handle empty, filtered-empty (with reset), loading/double-click lock, and error retry.

## 5. 12-Page Store Admin Template Map

Fetch stripped starters via `kiln-ui template <name-or-alias> [--host web|wp] [--skeleton-only] [--section header|filters|table|form|drawer|modal] [--max-chars <n>]` (or MCP `kiln_template`; missing section errors list `availableSections`). All 12 templates and 24/24 `web`/`wp` skeletons pass strict `audit` + `verify` at **100/100** (`docs/examples/web.php` also passes at `100/100` via PHP helper drawer/modal ID recognition; see `docs/ai/eval-report.md`):

| Page Scenario | Core Skeleton | Template (structure only) |
| --- | --- | --- |
| **Overview dashboard** | `.kiln-shell--dashboard` + `.kiln-segmented` + `.kiln-stat-grid` + `.kiln-split` (`.kiln-card-list` + `.kiln-empty`) | [`docs/templates/dashboard.html`](docs/templates/dashboard.html) |
| **Product catalog** | `table="adaptive"` + `data-kiln-table-select` + status tabs + bulk bar + thumbnails + price drawer | [`docs/templates/products.html`](docs/templates/products.html) |
| **Split workbench** | `.kiln-workbench[data-kiln-workbench]` + `data-kiln-unsaved-guard` + `.kiln-editor-bar` + gallery + SKU Repeater + preview | [`docs/templates/workbench.html`](docs/templates/workbench.html) |
| **Categories & inventory** | `.kiln-tabs` + category table + low-stock table + movement log + category Modal | [`docs/templates/categories.html`](docs/templates/categories.html) |
| **Orders & manual order** | 5-state tabs + paged table + fulfillment Modal + multi-SKU Modal + quick-view Drawer | [`docs/templates/list-page.html`](docs/templates/list-page.html) |
| **Order detail & slip** | `.kiln-breadcrumb` + `.kiln-stepper` + `.kiln-split` (table + `.kiln-diff` + `.kiln-timeline` + `.kiln-kv--stacked`) + print Modal | [`docs/templates/detail-drawer.html`](docs/templates/detail-drawer.html) |
| **Refunds & disputes** | Stat cards + type-filtered table + inspection Drawer (restock checkbox) | [`docs/templates/refunds.html`](docs/templates/refunds.html) |
| **Customers & VIP matrix** | Stat cards + table + `table="compare"` pinned VIP matrix + wide history Drawer | [`docs/templates/compare.html`](docs/templates/compare.html) |
| **Coupons & notices** | `.kiln-progress` table + coupon Modal + announcement form with `.kiln-notice` preview | [`docs/templates/marketing.html`](docs/templates/marketing.html) |
| **Finance & payouts** | Balance stats + channel progress bars + ledger table + payout Modal | [`docs/templates/finance.html`](docs/templates/finance.html) |
| **Payment & shipping** | `.kiln-tabs--vertical.kiln-tabs--pills` + `.kiln-secret` + shipping Repeater + `.kiln-save-bar` + typed reset | [`docs/templates/settings-page.html`](docs/templates/settings-page.html) |
| **Staff roles & entry** | `data-kiln-tabs-hash` + role/toggle table + `.kiln-entry--split` sign-in (`.kiln-error`) + maintenance toggle | [`docs/templates/entry-states.html`](docs/templates/entry-states.html) |

## 6. Mandatory Static Audit, Verify & Pre-Delivery Gate

```sh
node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir-or-file> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --expect <key-entry-file> --strict [--fix] [--dry-run] [--lang en|zh]
node <KILN_DIR>/scripts/verify-runtime.mjs <admin-dir-or-file...> --host <web|wp> --strict [--lang en|zh] [--json]
```

Multiple paths allowed. Both `audit` and `verify` default to English (`--lang en`); switch to Chinese with `--lang zh` or `KILN_LANG=zh` (`--lang` overrides `KILN_LANG`). Both skip `.d.ts` declarations (incl. `assets/kiln-ui/types/kiln-ui.d.ts`). `audit` also validates static `kiln-*` tokens inside JSX `className={...}`, Vue `:class`/`v-bind:class`, Svelte `class:`, and JS/TS `classList.*`. `verify` natively scans standalone `.js`/`.mjs`/`.cjs`/`.ts` scripts alongside markup/SFCs (skipping `assets/kiln-ui/`). `--fix` applies safe deterministic edits (`--dry-run` previews without writing); MCP `kiln_audit` supports read-only `fixPreview: true`. Exclude non-admin dirs/legacy code via `--exclude <pattern>` or `.kiln/audit.json` (details: [`docs/ai/audit.md`](docs/ai/audit.md); benchmark: `docs/ai/eval-report.md`).

| Exit Code | `audit` Status | `verify` Status | Required Action |
| --- | --- | --- | --- |
| **`0`** | `static-pass` | `pass` (score `100`) | Verified assets; **0 errors, 0 review warnings** |
| **`1`** | `error` / `review` | `fail` / `warn` (strict) | Blocking violation or `--strict` warning — fix before delivery |
| **`2`** | `uncovered` | CLI/path error | Missing `--host`, 0 files, missing `--expect`, SHA-256 mismatch, non-CSS SFC `<style lang>`, unexcluded `.astro`/`.twig`/`.scss`, or `@media`/nested CSS — fix scope/assets & re-run |

**Runtime smoke checks before delivery**: Run `kiln-ui inspect <url> --host <web|wp> --strict` (or `--print-probe` in logged-in tabs) for DOM/CSS/sprite checks, capture a quick rendered screenshot to eyeball 3 things (no clipped `...` copy, no duplicated zero KPIs, no awkward empty/stepper mashups or flat input walls), plus narrow-viewport reflow, `Esc` focus return, save/reload persistence, failure retry (input retained, no fake success), and WP `KilnAssets::ready()`. When maintaining Kiln UI itself, install dev-only `esbuild` (`npm install`; runtime/CLI stay zero-dep), then run `npm run build && npm run check && npm test && npm run test:browser && npm run test:mobile`.
