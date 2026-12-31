# Kiln UI — Single Entry Point for AI Coding Agents (v2.4.5)

Kiln UI is a **lightweight, zero-dependency admin UI component library for modern Web Admin apps and WordPress** (`https://github.com/limsoo0923-lab/kiln-ui`).

- **Human previews**: `index.html` / [`zh/index.html`](zh/index.html) (landing), `docs.html` / [`zh/docs.html`](zh/docs.html) (gallery — click **HTML** to copy markup), and [`docs/templates/dashboard.html`](docs/templates/dashboard.html) (12-page store admin demo). **Never** copy doc-shell files (`docs/wp-sim.js`, `docs/docs.*`, `docs/home.*`) or demo data (`docs/templates/suite-store.js`) into projects.
- **Minimal AI reading path (no full-repo scan)**:
  1. **Read `AGENTS.md`**: Auto-onboarding, CLI/Skill/MCP tools, host paths, 10 hard rules, and 12-page template map.
  2. **Pick & slice-read**: Run `kiln-ui spec --registry` (or [`docs/ai/registry.md`](docs/ai/registry.md): 31 topics, 43 variants, non-goals), `kiln-ui template <query> --skeleton-only` for page starters, and `kiln-ui spec <keyword>` (or [`docs/SPEC.md`](docs/SPEC.md) top index) for 30–60 line contracts. Check [`docs/ai/public.json`](docs/ai/public.json) only on unknown-name audit flags. Host/SPA/CSP/TS: [`docs/INTEGRATION.md`](docs/INTEGRATION.md).
- **Tooling**: Zero-dep CLI [`bin/kiln-ui.mjs`](bin/kiln-ui.mjs) (`check`/`init`/`update`/`spec`/`template`/`audit`/`verify`/`inspect`/`mcp`), [`types/kiln-ui.d.ts`](types/kiln-ui.d.ts), [`llms.txt`](llms.txt), optional Unified Skill [`skills/kiln-ui/SKILL.md`](skills/kiln-ui/SKILL.md) (with on-demand [`references/check.md`](skills/kiln-ui/references/check.md) & [`references/update.md`](skills/kiln-ui/references/update.md); never install globally during onboarding).

## 0. Agent One-Click Auto-Onboarding

When asked to integrate or upgrade Kiln UI in `<PROJECT_DIR>`, **never scrape web pages or guess markup**. **Requires**: Node.js **18+** (zero-dep ESM). Follow 4 steps:

1. **Locate `<KILN_DIR>` (first match with `dist/manifest.json` + `scripts/init-project.mjs`; offline kits add `kit.json`)**:
   - **(a)** Workspace/sibling copy or offline kit — use as-is (never edit offline-kit files; verified via `kit.json`).
   - **(b)** Clean `/tmp/kiln-ui` — run `git -C /tmp/kiln-ui pull --ff-only`.
   - **(c)** Fresh clone — `git clone --depth 1 https://github.com/limsoo0923-lab/kiln-ui.git /tmp/kiln-ui`.
   - **Fallback**: Never reset dirty `/tmp/kiln-ui`; on network failure, use a verified local copy (state version) or ask for the offline kit.
2. **Detect root, host & scope (read-only)**:
   - Pinpoint the app/plugin root in monorepos. `.vue`/`.svelte` SFCs scan natively (plain CSS `<style>`); exclude non-admin dirs and unsupported files (`public/`, `emails/`, `vendor/`, `.astro`, `.twig`, `.scss`) via `--exclude` or `.kiln/audit.json`.
   - Host: `--host wp` if `<PROJECT_DIR>` has `Plugin Name:`, `wp-content`, `add_menu_page`, or `admin_enqueue_scripts`; else `--host web`.
   - Run:
     ```sh
     node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <rel>] --check --json
     ```
     Reports `fresh`/`legacy-1x`/`outdated`/`up-to-date`, `detectedAssetDirs`/`duplicateAssets`, WP `KilnAssets.php` drift, and stale `.kiln/private-styles.json` `buildId`s. Pass `--assets-dir <rel>` on later calls if a non-default asset dir is found.
3. **Route by state (confirm before editing existing code)**:
   - **`fresh` + new app/page**: Confirm host shell & skeleton, run §1 init, then build per §3–§5.
   - **`fresh` + existing non-Kiln admin**: Run the read-only **4-Gate Fit Protocol** — ① inventory all pages, sub-tabs/disclosures, Modals/Drawers, and WP menus/metaboxes/columns (keep caps, nonces, form `name`s, async swaps, exclusions), ② cross-check routes/nav/`add_*_page`/`add_meta_box` (`Verified N pages / M sub-surfaces, 0 omitted`), ③ map each page via `template --list` + `spec --registry` + `spec <keyword>` to width, §5 skeleton, and native components (replace `<input>` walls, bare `<select>`/date/URL inputs, row-delete Modals, fake `.kiln-card` stats/notices/empties), ④ verify pairings against `spec --registry` (31 topics, 43 variants, 10 nesting rules, zero overdesign; for `>=3` pages, spawn a cold-start read-only subagent with `spec --registry` & `template --list` output to blind-review Gates 2 & 3, or run a 2nd pass noting `Subagent unavailable`) — then **wait for confirmation**.
   - **`fresh` + frontend/personal/marketing site only (no admin)**: Kiln UI is an **admin** library. Never scaffold an admin unasked or overwrite the homepage — ask whether to (a) create `admin/` or (b) redesign a named page.
   - **`legacy-1x` / `outdated`**: Run `kiln-ui update <PROJECT_DIR> --host <web|wp> --dry-run --json` to inspect `version`/`buildId`, asset dir, duplicates, `KilnAssets.php` drift, Web `?v=` refs, and `.kiln/private-styles.json`. **After confirmation, upgrade in place**:
     1. Run `kiln-ui update <PROJECT_DIR> --host <web|wp> [--sync-helper] [--sync-private-styles]` (preserves WP `namespace`, skips custom helpers unless `--force`, renews `domain` `buildId`s); drop duplicates & stale enqueues.
     2. **WP**: Merge custom `includes/KilnAssets.php` with [`docs/wp-helper.php`](docs/wp-helper.php) if skipped (mismatched `VERSION` disables `enqueue()`). **Web**: Refresh `?v=<8-char-buildId>` refs.
     3. In `.kiln/private-styles.json`, drop covered `temporary` rules (never auto-renewed).
     4. Run `audit-plugin.mjs --strict` and `verify-runtime.mjs --strict` (§6) until exit `0`; offer a read-only 4-Gate component modernization inspection if desired ([`skills/kiln-ui/references/update.md`](skills/kiln-ui/references/update.md)).
   - **`up-to-date`**: Skip asset install; go to §3.
   - **Integrity guard**: **Never hand-edit, reformat, or prune `assets/kiln-ui/`** (incl. non-`.min` files for WP `SCRIPT_DEBUG`, `icons/LUCIDE-LICENSE.txt`, `manifest.json`) — breaks SHA-256 checks and disables WP `enqueue()`.
4. **Audit & verify**: Run §6 strict `audit` (`static-pass`, exit `0`), `verify` (`pass`, exit `0`), and runtime smoke checks.

## 1. Fast Project Initialization & Diagnostics

Do not hand-copy assets or hand-edit PHP namespaces. Pass `--assets-dir <rel>` for non-default paths (default `assets/kiln-ui`):

```sh
# 0) Read-only check
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <rel>] --check --json
# 1) Web Admin (auto-copies assets/kiln-ui/types/kiln-ui.d.ts; --no-types skips; add --starter for a new app)
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host web --starter
# 2) WordPress plugin (generates namespaced includes/KilnAssets.php; --ts adds .d.ts; --force overwrites)
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host wp --prefix my_shop
# 3) Unified CLI (use versioned releases/kiln-admin-ui-<ver>.tgz to avoid _npx URL cache; short URL https://kilnui.r-66.cn/cli.tgz; mirror: npx github:limsoo0923-lab/kiln-ui <cmd>)
node <KILN_DIR>/bin/kiln-ui.mjs check <PROJECT_DIR> --host <web|wp> --json
node <KILN_DIR>/bin/kiln-ui.mjs update <PROJECT_DIR> --host <web|wp> [--dry-run] [--sync-helper] [--sync-private-styles] [--json]
node <KILN_DIR>/bin/kiln-ui.mjs spec <keyword> [--compact] [--max-chars <n>]  # or --registry [--full] | --wp-helper | --feedback | --list
node <KILN_DIR>/bin/kiln-ui.mjs template <query|--list> [--host web|wp] [--skeleton-only] [--section <name>] [--max-chars <n>] [--json]
node <KILN_DIR>/bin/kiln-ui.mjs audit <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui [--allow-version-mismatch] --strict [--fix] [--dry-run] [--lang en|zh]
node <KILN_DIR>/bin/kiln-ui.mjs verify <admin-dir-or-file...> --host <web|wp> [--exclude <pat>] [--config <file>] --strict [--lang en|zh] [--json]
node <KILN_DIR>/bin/kiln-ui.mjs inspect <url...> --host <web|wp> --strict [--screenshots <dir>] [--print-probe]
node <KILN_DIR>/bin/kiln-ui.mjs mcp  # stdio MCP (6 tools: spec/list_topics/template/check/audit[fixPreview]/verify)
```

WP essentials: ① `require_once __DIR__ . '/includes/KilnAssets.php'`; ② `KilnAssets::enqueue(...)` in `admin_enqueue_scripts` on matching `hook_suffix` only (check `KilnAssets::ready()` at render); ③ `wp_enqueue_media()` for `[data-kiln-media-picker]`. `open_page()` sanitizes `$actions_html` via `wp_kses()`. Preserve routes, caps, nonces, `name`s, and save contracts ([`docs/ai/prompts.md`](docs/ai/prompts.md)).

## 2. Dual-Host Mounting Matrix & Runtime Boundaries

| Host Scenario | Assets (keep `css/`, `js/`, `icons/`) | Root Container | Nav & Auth Owner |
| --- | --- | --- | --- |
| **Web Admin (greenfield)** | `kiln-ui.min.css` + `kiln-ui.min.js` | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | Built-in [App Shell](docs/SPEC.md#app-shell) & `.kiln-entry` |
| **Web Admin (embedded)** | Same (set `--kiln-host-top` if fixed header overlaps) | `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` | Host topbar/sidebar/routing/auth |
| **WP plugin full page** | Core + `kiln-ui-wp.min.css` (after) & `kiln-ui-wp.min.js` (before), target `hook_suffix` only | `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>` | WP menus/caps/nonces ([`docs/wp-helper.php`](docs/wp-helper.php)); no `.kiln-app` |
| **WP meta box / column / term** | Same (match hook + `post_type`) | `<div class="kiln-admin kiln-admin--embedded my-plugin">…</div>` | Inside WP `<form>`; never nest a 2nd `<form>` |

- **Locale**: `<html lang>` auto-detects `en*`/`zh*` (fallback `en`); override via `KilnUI.configure({ locale, i18n, root })` before `init()`. Client sort and dropzone errors follow root locale.
- **Multi-root**: Pass `{ root }` to async calls (`toast`, `confirm`, `prompt`, `copy`, `loading`, `aiStage`) when multiple `.kiln-admin` roots exist.
- **SVG sprites (same-origin)**: `<svg><use href>` blocks cross-origin CDNs — serve `kiln-ui.svg`/`kiln-brands.svg` same-origin.
- **No Shadow DOM**: Overlays teleport to `.kiln-portal` on `document.body`.
- **WP JS/CSS order**: `kiln-ui-wp.min.js` **must** load before `kiln-ui.min.js` (`kiln-ui-wp.min.css` after `kiln-ui.min.css`), or `#wpadminbar` offset, media modal ownership, notices, and `wp.media` break.
- **React / Vue / Svelte, ESM & TS**: Wrap in `.kiln-admin`, pair DOM swaps with `KilnUI.destroy`/`init` (re-run on Next.js/React Router `pathname` changes; prefer same-origin `<svg><use href>` sprites over inline `<path>`), and keep overlays outside hot subtrees. `.vue`/`.svelte` plain-CSS SFCs and static JSX/Vue/Svelte/`classList.*` tokens are audited natively. ESM (`dist/esm/`, SSR-safe, outside `manifest.json`; install via `npm i https://kilnui.r-66.cn/releases/kiln-admin-ui-2.4.5.tgz` — never the unrelated `kiln-ui` npm package): `kiln-admin-ui` (full) or `kiln-admin-ui/core` + `core.css` (slim; omits `aiStage`/`aiStream`/`watermark`/`countUp`/phone preview). Web `init` copies `assets/kiln-ui/types/kiln-ui.d.ts` (`--ts`/`--no-types`). Examples: `docs/examples/react-orders.tsx`, `docs/examples/vue-products.vue`, `docs/examples/svelte-settings.svelte`; types: [`types/kiln-ui.d.ts`](types/kiln-ui.d.ts).

## 3. Mandatory 4-Step Component Selection & Cheat Sheet

Run these **4 steps** before writing UI — **never guess classes, attributes, or icons**:
1. **Shell & width**: Pick root per §2 (`--narrow` 780 / `--dashboard` 920 / default 1040 / `--wide` 1280).
2. **Page skeleton**: Run `kiln-ui template <query> --host <web|wp> --skeleton-only` (§5 map); never invent nesting.
3. **Check `kiln-ui spec --registry`** (or [`docs/ai/registry.md`](docs/ai/registry.md)): Review 31 topics, 43 confused variants, and non-goals.
4. **Slice-read [`docs/SPEC.md`](docs/SPEC.md)**: Read only the 30–60 matching lines for exact contracts.

| Decision Group | Pick Between | Switch / Avoid Signal |
| --- | --- | --- |
| **Editing surface** | `Modal` · `Popconfirm` · `Drawer` · `.kiln-workbench` | Destructive confirm → `Modal` (`KilnUI.confirm({ danger })`); row delete → `Popconfirm`; list-context edit → `Drawer`; multi-group + preview → `.kiln-workbench` |
| **Boolean / choice** | `.kiln-switch` · `.kiln-radio` · `.kiln-choice-cards` · `.kiln-segmented` | On/off toggle → `switch`; policy → `radio`; option + description → `choice-cards`; 2–4 view modes → `segmented` |
| **Select & rows** | `Listbox` · `Combobox` · `Tag Input` · `Repeater` · `.kiln-tree` | Short fixed select → `Listbox`; searchable list → `Combobox`; freeform terms → `Tag Input`; dynamic rows → `Repeater` (`<template>`, `data-max-rows`); hierarchy/permissions → `.kiln-tree[data-kiln-tree]` |
| **Table / list / KPI** | `table="adaptive"` · `table="compare"` · `.kiln-card-list` · `.kiln-stat` | CRUD → `adaptive`; sticky matrix → `compare`; multi-field/long-copy collections → read-only `.kiln-card-list` (direct child of `.kiln-card`) + `Modal`/`Drawer` edit (avoid flat inline `<input>` walls); in-card grouped KPIs → `.kiln-stat-grid--grouped`; KPI count-up → `data-kiln-countup` / `KilnUI.countUp` |
| **Loading & AI reveal** | `.kiln-loading-screen` · `.kiln-skeleton` · `.kiln-loading-overlay` · `aiStage` / `aiStream` | Cold boot → `loading-screen` (`--contained` in WP); first fetch → `skeleton`; refresh → `loading-overlay`; SSE reply → `KilnUI.aiStream()`; full-page reveal → `KilnUI.aiStage.mount` |
| **Numeric / code / media** | `.kiln-number` · `.kiln-slider` · `.kiln-otp` · `.kiln-media-picker` · `[data-kiln-gallery]` | Count → `number`; threshold → `slider`; 2FA/code → `otp`; single image → `media-picker` (`--checker`/`--cover`); sortable multi-image + lightbox → `gallery` |
| **Feedback & save bars** | `.kiln-notice` · `toast` · `.kiln-error` · `.kiln-result` · `.kiln-empty` · `.kiln-save-bar` / `.kiln-editor-bar` | Blocker → `notice`; receipt → `toast`; field error → `.kiln-error`; 403/404/503 → `result`; empty → standalone `.kiln-empty` (hits `:only-child` card padding; never append `.kiln-stepper` or repeat top KPI zeros); multi-section save → `save-bar`; split editor → `editor-bar` |
| **Command, sticky & polish** | `.kiln-command` · `.kiln-affix` · `watermark` · `tooltip` · `.kiln-popover` · `.kiln-date-picker` / `.kiln-date-range` · `.kiln-ai-field` · `.kiln-quiet-group` · `.kiln-border-beam` · `.kiln-no-print` / `.kiln-print-only` | `⌘K` → `KilnUI.command`; sticky bar → `.kiln-affix`; single/datetime → `date-picker` (span → `date-range`); print chrome/slips → built-in `@media print`; AI glow → `.kiln-ai-shimmer`/`-thought`/`-flash` |

**Scope fallback**: **Ask the user before adding third-party libraries (charts, editors) or domain CSS.** Once approved, wrap in `.kiln-card`, use `--kiln-*` tokens only, and register rules in `.kiln/private-styles.json` ([`docs/ai/feedback.md`](docs/ai/feedback.md)).

## 4. Ten Engineering & Visual Rules (Enforced by Static Audit & Verify)

1. **Stay inside `.kiln-admin`**: Overlays teleport to `.kiln-portal`. Full HTML docs with `<body>` missing `.kiln-admin` fail `missing-admin-root`. Set `KilnUI.configure({ spriteUrl })` (same-origin) if asset paths move.
2. **Zero external UI frameworks / utility CSS**: No Tailwind, Bootstrap, AntD, FontAwesome. Use `.kiln-stack` (`--sm`/`--lg`), `.kiln-cluster` (`--between`/`--end`), `.kiln-grid` (`--3`/`--4`), `.kiln-split`, plus `.kiln-num`, `.kiln-mono`, `.kiln-truncate`.
3. **No inline layout `style` or CSS bloat**: HTML `style="..."` and JSX `style={{ ... }}` allow dynamic `width`/`height`/`minWidth`/`maxWidth`/`--*`, blocking `margin*`/`padding*`/`gap`/`font*`/`borderRadius`/`boxShadow`/`color`/flex-grid `display`. Custom CSS `>30` non-token lines triggers `custom-css-bloat`; `@media`, `@keyframes`, `@import`, `@layer`, `@supports`, `@container`, `&` nesting, and non-CSS SFC `<style lang>` trigger `uncovered`. Register approved rules in `.kiln/private-styles.json` ([`docs/ai/feedback.md`](docs/ai/feedback.md)).
4. **No hallucinated names**: Never author `internal` classes (e.g. `.kiln-toast--success`). Use only the **152 UI + 8 brand** SVG icons in [`docs/SPEC.md` §3](docs/SPEC.md).
5. **Required structure & button types**: Set `type="button"` on non-submit buttons; add accessible labels on icon buttons, inputs, and dialogs. `[data-kiln-repeater]` needs `<template data-kiln-repeater-template>`; `[data-kiln-tag-input]` needs `input[type="hidden"][data-kiln-tag-value]`; `[data-kiln-otp]` needs `input[type="hidden"][data-kiln-otp-value]`.
6. **No native dialogs or fake success**: Never call `alert()`/`confirm()`/`prompt()` — use `KilnUI.confirm`, `KilnUI.prompt`, `KilnUI.toast.show`. `toast.show` (and `update`) accepts `{ type, title, message }` or `('Title', { type })`; empty/invalid first args return `null` (`invalid-toast-call` in `verify`). Retain input & offer retry on failure.
7. **Dynamic DOM lifecycle**: Call `KilnUI.destroy(oldNode)` before AJAX/partial swaps, `KilnUI.init(host)` after, and `KilnUI.forms.markClean(form)` after save. Keep modals/drawers outside refresh regions.
8. **Brand tokens & host offsets**: Keep light baseline (`#f4f7f7` canvas + `#ffffff` cards). Override `--kiln-primary*` under `.my-app.kiln-admin` and call `KilnUI.syncTheme()`. **Never override `--kiln-host-top` on WP** (fails `--host wp` audit). Avoid high-specificity `.kiln-admin a { color: ... }`.
9. **No AI clutter or box-in-box nesting**:
   - `.kiln-notice`, `.kiln-disclosure-group`, `.kiln-code-block`, `.kiln-serp`, and standalone `.kiln-stat-grid` are self-bordered — place in `.kiln-shell`/`.kiln-stack`, never inside `.kiln-card` (`nested-self-bordered`; use `<dl class="kiln-stat-grid kiln-stat-grid--grouped">` for in-card grouped KPIs).
   - Put `.kiln-card__tabs`, `.kiln-filter-bar`, `.kiln-table-wrap`, `.kiln-card-list` directly inside `.kiln-card` (or `__body--flush`), never inside plain `__body` (`nested-card-padding`). Never nest `.kiln-card` in `.kiln-drawer__body` (`nested-drawer-card`; use `.kiln-section` + `.kiln-summary-grid`).
   - Max **1** `.kiln-btn--primary` per action area (`multiple-primary-buttons`). No bottom save button or mixed `.kiln-save-bar` + `.kiln-editor-bar`. Put dialog primary actions in `__foot`. Keep empty cards to standalone `.kiln-empty` (never mix with `.kiln-stepper`, `empty-with-stepper`, or fake zero-todo buttons).
10. **Width, table mode & 4 states**: `--narrow` (780), `--dashboard` (920), default (1040), `--wide` (1280). `data-kiln-table="adaptive"` for CRUD, `compare` for matrices. Handle empty, filtered-empty (with reset), loading/double-click lock, and error retry.

## 5. 12-Page Store Admin Template Map

Fetch starters via `kiln-ui template <name-or-alias> [--host web|wp] [--skeleton-only] [--section header|filters|table|form|drawer|modal] [--max-chars <n>]` (or MCP `kiln_template`; unknown sections list `availableSections`). All 12 templates, 24 `web`/`wp` skeletons, and `docs/examples/web.php` score **100/100** under strict `audit` + `verify` (`docs/ai/eval-report.md`):

| Page Scenario | Core Skeleton | Template (structure only) |
| --- | --- | --- |
| **Overview dashboard** | `.kiln-shell--dashboard` + `.kiln-segmented` + `.kiln-stat-grid` + `.kiln-split` (`.kiln-card-list` + `.kiln-empty`) | [`docs/templates/dashboard.html`](docs/templates/dashboard.html) |
| **Product catalog** | `table="adaptive"` + `data-kiln-table-select` + `Listbox` filters + status tabs + bulk bar + thumbnails + price drawer + row `Popconfirm` | [`docs/templates/products.html`](docs/templates/products.html) |
| **Split workbench** | `.kiln-workbench[data-kiln-workbench]` + `data-kiln-unsaved-guard` + `.kiln-editor-bar` + `[data-kiln-gallery]` + SKU Repeater + `[data-kiln-serp]` + preview | [`docs/templates/workbench.html`](docs/templates/workbench.html) |
| **Categories & inventory** | `.kiln-tabs` + category table + low-stock table + movement log + category Modal | [`docs/templates/categories.html`](docs/templates/categories.html) |
| **Orders & manual order** | 6-state tabs + `date-range` + paged table + fulfillment Modal + `Combobox` manual-order Modal + quick-view Drawer | [`docs/templates/list-page.html`](docs/templates/list-page.html) |
| **Order detail & slip** | `.kiln-breadcrumb` + `.kiln-stepper` + `.kiln-split` (table + `.kiln-diff` + `.kiln-timeline` + `.kiln-kv--stacked`) + print Modal | [`docs/templates/detail-drawer.html`](docs/templates/detail-drawer.html) |
| **Refunds & disputes** | Stat cards + type-filtered table + inspection Drawer (restock checkbox) | [`docs/templates/refunds.html`](docs/templates/refunds.html) |
| **Customers & VIP matrix** | Stat cards + table + `table="compare"` pinned VIP matrix + wide history Drawer | [`docs/templates/compare.html`](docs/templates/compare.html) |
| **Coupons & notices** | `.kiln-progress` table + coupon Modal + announcement form with `.kiln-notice` preview | [`docs/templates/marketing.html`](docs/templates/marketing.html) |
| **Finance & payouts** | Balance stats + channel progress bars + ledger table + payout Modal | [`docs/templates/finance.html`](docs/templates/finance.html) |
| **Payment & shipping** | `.kiln-tabs--vertical.kiln-tabs--pills` + `media-picker` + `.kiln-secret` + shipping Repeater + `.kiln-save-bar` + typed reset | [`docs/templates/settings-page.html`](docs/templates/settings-page.html) |
| **Staff roles & entry** | `data-kiln-tabs-hash` + staff/role table + permission `.kiln-tree` + `.kiln-entry--split` sign-in (`.kiln-otp`, `.kiln-error`) + `.kiln-result` 503/403 | [`docs/templates/entry-states.html`](docs/templates/entry-states.html) |

## 6. Mandatory Static Audit, Verify & Pre-Delivery Gate

```sh
node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir-or-file> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --expect <key-entry-file> --strict [--fix] [--dry-run] [--lang en|zh]
node <KILN_DIR>/scripts/verify-runtime.mjs <admin-dir-or-file...> --host <web|wp> --strict [--lang en|zh] [--json]
```

Multiple paths allowed. Default locale is English (`--lang en`); pass `--lang zh` or `KILN_LANG=zh` for Chinese. `.d.ts` files are skipped. `audit` checks static `kiln-*` tokens in HTML/PHP/SFCs, JSX `className`, Vue `:class`, Svelte `class:`, and JS/TS `classList.*`; `verify` also scans standalone `.js`/`.mjs`/`.cjs`/`.ts`. `--fix` applies deterministic fixes (`--dry-run` previews; MCP `kiln_audit` supports `fixPreview: true`). Exclude non-admin/legacy paths via `--exclude` or `.kiln/audit.json` ([`docs/ai/audit.md`](docs/ai/audit.md); benchmark: `docs/ai/eval-report.md`).

| Exit Code | `audit` Status | `verify` Status | Required Action |
| --- | --- | --- | --- |
| **`0`** | `static-pass` | `pass` (score `100`) | Verified assets; **0 errors, 0 review warnings** |
| **`1`** | `error` / `review` | `fail` / `warn` (strict) | Blocking violation or `--strict` warning — fix before delivery |
| **`2`** | `uncovered` | CLI/path error | Missing `--host`, 0 files, missing `--expect`, SHA-256 mismatch, non-CSS SFC `<style lang>`, unexcluded `.astro`/`.twig`/`.scss`, or `@media`/nested CSS — fix scope/assets & re-run |

**Runtime smoke checks before delivery**: Run `kiln-ui inspect <url> --host <web|wp> --strict` (or `--print-probe` in logged-in tabs) for DOM/CSS/sprite checks, take a screenshot to verify 3 items (no clipped `...` copy, no duplicated zero KPIs, no empty+stepper mashups or flat input walls), and test narrow-viewport reflow, `Esc` focus return, save/reload persistence, failure retry (input retained, no fake success), and WP `KilnAssets::ready()`. When maintaining Kiln UI itself, install dev-only `esbuild` (`npm install`), then run `npm run build && npm run check && npm test && npm run test:browser && npm run test:mobile`.
