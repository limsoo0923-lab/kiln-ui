# Kiln UI — Single Entry Point for AI Coding Agents (v2.1.0)

Kiln UI is a **lightweight, zero-dependency admin UI component library for modern Web Admin apps and WordPress** (repository: `https://github.com/limsoo0923-lab/kiln-ui`).

- **Human previews**: `index.html` (landing page), `docs.html` (component gallery: click **HTML** in the top-right corner of any component page to view and copy markup), and [`docs/templates/dashboard.html`](docs/templates/dashboard.html) (12-page store admin demo). **Never** copy doc-shell files (`docs/wp-sim.js`, `docs/docs.*`, `docs/home.*`) or demo data (`docs/templates/suite-store.js`) into a real project.
- **Minimal AI reading path (no full-repo scan)**:
  1. **Read this file (`AGENTS.md`)**: Confirms auto-onboarding, unified CLI/Skill/MCP tools, host paths, 10 hard rules, and the 12-page template map.
  2. **Pick components and slice-read the spec**: Check [`docs/ai/registry.md`](docs/ai/registry.md) to map intent across 43 easily confused variants and find exact line numbers. Use `kiln-ui spec <keyword>` (or the **line-number index** at the top of [`docs/SPEC.md`](docs/SPEC.md)) to read only the matching 30–60 lines (do not load the whole file). Consult [`docs/ai/public.json`](docs/ai/public.json) only when the static auditor reports an unknown class or attribute. For host, SPA, CSP, and troubleshooting details, see [`docs/INTEGRATION.md`](docs/INTEGRATION.md).
- **Agent discovery & tooling**: Unified zero-dependency CLI [`bin/kiln-ui.mjs`](bin/kiln-ui.mjs) (`check` / `init` / `spec` / `audit` / `mcp`), site index [`llms.txt`](llms.txt), and an **optional** thin-pointer Agent Skill [`skills/kiln-ui/SKILL.md`](skills/kiln-ui/SKILL.md) (for frequent multi-project users — do not install it globally into a user's machine during normal project onboarding).

## 0. Agent One-Click Auto-Onboarding

When a user in a target project (`<PROJECT_DIR>`) sends the one-click prompt asking you to read this file and integrate or upgrade Kiln UI, **do not scrape the web page and guess markup**. **Prerequisite**: Node.js **18+** (`scripts/init-project.mjs` and `scripts/audit-plugin.mjs` use zero-dependency built-in ESM modules). Follow these 4 steps:

1. **Prepare local `<KILN_DIR>` (deterministic search & safe fallback)**:
   Check in this exact order — stop at the first verified copy containing `dist/manifest.json` and `scripts/init-project.mjs` (plus `kit.json` when using an extracted offline kit):
   - **(a) Workspace or sibling directory / extracted offline kit**: Use it directly without cloning; note offline kits are hash-verified against `kit.json` by the auditor, so never modify files inside `<KILN_DIR>`.
   - **(b) Existing `/tmp/kiln-ui`**: Confirm it is a git repo with a clean working tree, then run `git -C /tmp/kiln-ui pull --ff-only`.
   - **(c) Fresh clone**: Run `git clone --depth 1 https://github.com/limsoo0923-lab/kiln-ui.git /tmp/kiln-ui`.
   - **Dirty / non-git / offline fallback**: If `/tmp/kiln-ui` has uncommitted edits, is not a git repo, or pull/clone fails, **do NOT overwrite, reset, or discard user work**. Fall back to a verified local copy if available and tell the user which version you are using; otherwise stop and ask the user for the extracted offline kit.
2. **Locate `<PROJECT_DIR>` root, detect host & scope (read-only)**:
   - **Real project root (monorepos & mixed stacks)**: In a monorepo or mixed frontend+admin repository, pinpoint the actual app/plugin root (`<PROJECT_DIR>`) before scanning. Inventory non-admin directories and unsupported template extensions early (`public/`, `emails/`, `vendor/`, `.vue`, `.svelte`, `.scss`, etc.) so they can be excluded via `--exclude` or `.kiln/audit.json` instead of causing `uncovered`.
   - **Host detection**: If `<PROJECT_DIR>` contains a WordPress plugin header (`Plugin Name:`), `wp-content`, `add_menu_page`, or `admin_enqueue_scripts`, use `--host wp`; otherwise use `--host web`.
   - **One-line read-only check**:
     ```sh
     node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <existing-relative-path>] --check --json
     ```
     Use `--json` for reliable machine parsing. It reports install state (`fresh` / `legacy-1x` / `outdated` / `up-to-date`), `detectedAssetDirs` / `duplicateAssets`, WP `KilnAssets.php` drift, and stale `buildId` entries in `.kiln/private-styles.json`. If `--check` finds a non-default install path (for example `static/vendor/kiln`), **pass `--assets-dir <existing-relative-path>`** on subsequent calls so you do not create a duplicate folder that triggers `uncovered`.
3. **Route by the 4 states (confirm before touching existing code)**:
   - **New integration (`fresh` + new project/page)**: Briefly confirm the host shell and starter template skeleton, run §1 init, then build and deliver per §3–§5.
   - **Migrating an existing non-Kiln admin (`fresh` + legacy admin)**: Read-only inventory all admin pages, routes/menu entries, capabilities and nonces, form field `name` attributes, async partial-render spots, and frontend/email directories to exclude. Present a concise **old page → Kiln skeleton mapping table** and batch plan. **Wait for user confirmation before editing code.**
   - **Upgrading an outdated Kiln UI install (`legacy-1x` / `outdated`)**: Report old → new `version`/`buildId`, asset directory, duplicate copies, whether `includes/KilnAssets.php` needs syncing, and whether `.kiln/private-styles.json` needs review. **After confirmation, upgrade in place in 5 steps**:
     1. Re-run `init-project.mjs` with the existing `--assets-dir <orig-path>` to atomically overwrite `css/`, `js/`, `icons/`, and `manifest.json`; remove duplicate old copies and obsolete manual enqueues.
     2. **WordPress host**: Check the `VERSION` constant and new methods in `includes/KilnAssets.php` (a mismatched `VERSION` silently disables `enqueue()`), and apply a minimal merge against [`docs/wp-helper.php`](docs/wp-helper.php) (keep customizations, or pass `--force` if none exist). **Web host**: Cache-bust static asset URLs (for example `?v=<first-8-chars-of-buildId>`).
     3. If `.kiln/private-styles.json` exists, delete `temporary` entries now covered by built-in components, and update the `buildId` of retained `domain` entries to match the new build.
     4. Run `audit-plugin.mjs --strict` (§6) across the codebase and fix violations until it reports **`static-pass` (0 errors, 0 warnings)**.
     5. Optionally list short modernization suggestions (for example hand-rolled date ranges, uploaders, or inline editors that can move to built-in components) without expanding scope unasked.
   - **Already current (`up-to-date`)**: Skip reinstalling assets and go straight to §3 selection and incremental work.
   - **Asset integrity guard (all states)**: **Never hand-edit, reformat, or prune any file inside `assets/kiln-ui/`** — including non-`.min` files (loaded when WordPress `SCRIPT_DEBUG` is enabled), `icons/LUCIDE-LICENSE.txt`, and `manifest.json`. Any modification or missing file breaks SHA-256 verification and silently disables WordPress `enqueue()`.
4. **Strict static audit and live verification**: Before finishing any mode, run §6 strict audit to reach `static-pass` (exit `0`) and complete the runtime smoke checks listed in §6.

## 1. Fast Project Initialization & Diagnostics

Do not piece together manual `cp` commands or hand-edit PHP namespaces. Run the scaffold script (pass `--assets-dir <rel-dir>` for a custom relative path inside `<PROJECT_DIR>`; default is `assets/kiln-ui`):

```sh
# 0) Read-only check: install state, stale version, duplicate dirs, WP helper drift, private-style buildId
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <rel-dir>] --check --json

# 1) Modern Web Admin: copy lean core to <PROJECT_DIR>/assets/kiln-ui (add --starter for a new app)
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host web --starter

# 2) WordPress plugin: copy core + WP adapter and generate namespaced includes/KilnAssets.php
#    (skips existing file and checks version drift; pass --force to overwrite)
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host wp --prefix my_shop

# 3) Unified CLI shortcuts (or via npx github:limsoo0923-lab/kiln-ui <cmd>, zero dependencies)
node <KILN_DIR>/bin/kiln-ui.mjs check <PROJECT_DIR> --host <web|wp> --json
node <KILN_DIR>/bin/kiln-ui.mjs spec <keyword>            # EN/ZH on-demand SPEC.md slice (e.g. drawer, 抽屉)
node <KILN_DIR>/bin/kiln-ui.mjs audit <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict
node <KILN_DIR>/bin/kiln-ui.mjs mcp                       # Local stdio MCP server (kiln_spec / kiln_check / kiln_audit)
```

Three essentials for existing WordPress plugins: ① `require_once __DIR__ . '/includes/KilnAssets.php'` in the plugin bootstrap; ② in `admin_enqueue_scripts`, call `KilnAssets::enqueue(...)` only when matching the target `hook_suffix` (and check `KilnAssets::ready()` before rendering); ③ call `wp_enqueue_media()` on pages using `[data-kiln-media-picker]`. Note `open_page()` sanitizes `$actions_html` via `wp_kses()`. Preserve existing routes, capabilities, nonces, field `name` attributes, and backend save contracts (see [`docs/ai/prompts.md`](docs/ai/prompts.md) for the online one-click prompt and offline templates).

## 2. Dual-Host Mounting Matrix & Runtime Boundaries

| Host Scenario | Assets to Load (keep `css/`, `js/`, `icons/` layout) | Page Root Container | Navigation & Auth Owner |
| --- | --- | --- | --- |
| **Modern Web Admin (greenfield)** | `kiln-ui.min.css` + `kiln-ui.min.js` | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | Built-in [App Shell](docs/SPEC.md#app-shell) sidebar/topbar and `.kiln-entry` login/error screens |
| **Modern Web Admin (embedded)** | Same (set `--kiln-host-top` if a fixed host header overlaps) | Wrap content area in `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` | Reuse host topbar, sidebar, routing, and auth |
| **WordPress plugin full page** | Core + `kiln-ui-wp.min.css` (after) & `kiln-ui-wp.min.js` (before), target `hook_suffix` only | `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>` | Reuse WP menus, capabilities, and nonces ([`docs/wp-helper.php`](docs/wp-helper.php)); never wrap in `.kiln-app` |
| **WordPress meta box / column / term** | Same (match both hook and `post_type`) | `<div class="kiln-admin kiln-admin--embedded my-plugin">…</div>` | Embeds inside WP's native `<form>`; never nest a second `<form>` |

### Runtime Prerequisites & Boundaries

- **Locale & i18n**: `<html lang>` auto-detects `en*` and `zh*` presets (fallback `en`). Override per app or per root via `KilnUI.configure({ locale, i18n, root })` before calling `init()`.
- **Multi-root pages**: If a page mounts more than one `.kiln-admin` root, pass `{ root }` explicitly to async feedback calls (`toast`, `confirm`, `loading`) so theme tokens and portals bind to the right root.
- **SVG sprites (same-origin only)**: Browser `<svg><use href>` enforces same-origin loading. Serving `icons/kiln-ui.svg` or `kiln-brands.svg` from a cross-origin CDN renders blank icons even when `spriteUrl` is set — serve sprites from the same origin or a same-origin proxy path.
- **No Shadow DOM**: Overlays, menus, and toasts teleport to `.kiln-portal` on `document.body`; never mount Kiln UI inside a Shadow Root.
- **WP adapter load order**: `kiln-ui-wp.min.js` **must** load before `kiln-ui.min.js` (and `kiln-ui-wp.min.css` after `kiln-ui.min.css`). Reversing the JS order silently skips the WP adapter, disabling `#wpadminbar` offset, WP Media Library overlay ownership, notice relocation, and `wp.media` bridging.
- **React / Vue / Svelte**: Wrap the component root in `.kiln-admin`, pair local DOM swaps with `KilnUI.destroy` / `KilnUI.init`, keep modals/drawers outside frequently re-rendered subtrees, avoid JSX `style={{ ... }}`, and configure `include`/`exclude` in `.kiln/audit.json` (see [`docs/INTEGRATION.md`](docs/INTEGRATION.md)).

## 3. Mandatory 4-Step Component Selection & Decision Cheat Sheet

Complete these **4 steps** in order before writing UI code. **Never guess class names, attributes, or icon names from memory:**
1. **Pick shell and width**: Set the root container per §2 and pick width by density (`--narrow` 780 / `--dashboard` 920 / default 1040 / `--wide` 1280).
2. **Pick page skeleton**: Match the closest layout in the 12-page template map (§5) instead of inventing nesting.
3. **Read [`docs/ai/registry.md`](docs/ai/registry.md) in full**: Check the decision matrix across 31 topics and 43 easily confused variants, alongside the cheat sheet below.
4. **Slice-read [`docs/SPEC.md`](docs/SPEC.md)**: Use the line-number index at the top to read only the 30–60 lines for each target component and verify exact HTML/JS contracts and icon names.

### Which Container / Surface / Control? (Quick Cheat Sheet)

| Decision Group | Pick Between | Switch / Avoid Signal |
| --- | --- | --- |
| **Action / editing surface** | `Modal` · `Popconfirm` · `Drawer` · `.kiln-workbench` | Short/destructive confirm → `Modal` (`KilnUI.confirm({ danger })`); inline row delete/disable → `Popconfirm`; list-context inspect/edit → `Drawer`; multi-group form + live preview → `.kiln-workbench` |
| **Boolean / mutually exclusive** | `.kiln-switch` · `.kiln-radio` · `.kiln-choice-cards` · `.kiln-segmented` | Independent on/off toggle → `switch`; mutually exclusive policy → `radio`; option with description → `choice-cards`; 2–4 exclusive view modes → `segmented` |
| **Selection & dynamic rows** | `Listbox` · `Combobox` · `Tag Input` · `Repeater` | Short fixed single-select → `Listbox`; long/searchable list → `Combobox`; freeform user-created terms → `Tag Input`; repeatable field rows → `Repeater` (needs `<template>`) |
| **Data table vs list** | `table="adaptive"` · `table="compare"` · `.kiln-card-list` | Row-by-row CRUD → `adaptive`; quota/role matrix with sticky col 1 → `compare`; compact todo/status rows → `.kiln-card-list` (direct child of `.kiln-card`, never inside `__body`) |
| **Loading & AI reveal** | `.kiln-loading-screen` · `.kiln-skeleton` · `.kiln-loading-overlay` · `aiStage` / `aiStream` | Cold start/workspace switch → `loading-screen` (`--contained` in WP/embedded, `configure({ brand })` first); known-shape initial fetch → `skeleton`; partial refresh keeping data visible → `loading-overlay`; SSE reply → `KilnUI.aiStream()`; full-page build reveal → `KilnUI.aiStage.mount` |
| **Numeric / code / upload** | `.kiln-number` · `.kiln-slider` · `.kiln-otp` · `.kiln-media-picker` · `[data-kiln-gallery]` | Count/order → `number`; continuous threshold → `slider`; 2FA/license code → `otp`; single image/logo/cover → `media-picker` (`--checker` / `--cover`); sortable multi-image → `gallery` |
| **Feedback & save bars** | `.kiln-notice` · `KilnUI.toast` · `.kiln-error` · `.kiln-result` · `.kiln-empty` · `.kiln-save-bar` / `.kiln-editor-bar` | Persistent blocker → `notice`; transient receipt → `toast`; field error → `.kiln-error`; 403/404/503/done page → `result`; empty list → `empty`; multi-section save → `save-bar`; split editor save → `editor-bar` |
| **Hints, dates & AI polish** | `data-kiln-tooltip` · `.kiln-popover` · `.kiln-date-range` · `.kiln-ai-field` · `.kiln-quiet-group` · `.kiln-border-beam` | Text-only hint → `tooltip` (never hide required info); action popover → `popover`; use built-in date range, AI field, and inline table edit instead of hand-coded combos; AI thinking uses `.kiln-ai-shimmer` / `.kiln-ai-thought` / `.kiln-ai-flash` |

**Scope boundary & fallback**: Compose existing components first. **Pause and ask the user before adding any third-party functional library (for example Chart.js/ECharts or a rich-text editor) or domain-specific CSS.** Once approved, keep the outer wrapper as `.kiln-card`, read 100% of colors/spacing from `--kiln-*` tokens, and register every private rule in `.kiln/private-styles.json` per [`docs/ai/feedback.md`](docs/ai/feedback.md). Never add external CSS frameworks or invent `.kiln-*` classes.

## 4. Ten Engineering & Visual Rules (Enforced by Static Audit)

1. **Stay inside `.kiln-admin`**: All markup lives inside `.kiln-admin` (overlays automatically move to `.kiln-portal`). If a relative script path changes (same-origin only), call `KilnUI.configure({ spriteUrl })` before init.
2. **Zero external UI frameworks or custom utility CSS**: No Tailwind, Bootstrap, AntD, or FontAwesome. Use `.kiln-stack` (16px; `--sm` 8px / `--lg` 24px), `.kiln-cluster` (`--between` / `--end`), `.kiln-grid` (`--3` / `--4`), and `.kiln-split`. Add `.kiln-num` to numbers/currency, `.kiln-mono` to IDs/code, and `.kiln-truncate` to long single-line text.
3. **No inline layout `style="..."` or bloated custom CSS**: Only dynamic progress `width` or swatch color variables are allowed inline. Custom CSS exceeding **30 non-token lines** triggers `custom-css-bloat`; `@media`, `@keyframes`, `@import`, `@layer`, `@supports`, `@container`, and nested CSS (`&`) trigger `uncovered`. Any rare domain-specific graphic rule must be registered in `.kiln/private-styles.json` per [`docs/ai/feedback.md`](docs/ai/feedback.md) using `--kiln-*` tokens exclusively.
4. **No hallucinated classes, attributes, or icons**: Never write runtime `internal` classes from `public.json` (such as `.kiln-toast--success`). SVG icons must come from the whitelist of **152 UI icons + 8 brand icons** in [`docs/SPEC.md` §3](docs/SPEC.md).
5. **Required structure and button types**: Every non-submit `<button>` must explicitly set `type="button"`. `[data-kiln-repeater]` **must** contain `<template data-kiln-repeater-template>`. `[data-kiln-tag-input]` must contain `input[type="hidden"][data-kiln-tag-value]`. `[data-kiln-otp]` must contain `input[type="hidden"][data-kiln-otp-value]`.
6. **No native dialogs or fake success**: Never call `alert()`, `confirm()`, or `prompt()`. Use `await KilnUI.confirm({ title, body, confirmLabel, danger }, trigger)`, `KilnUI.prompt(...)`, and `KilnUI.toast.show(...)`. On failure, keep user input and offer retry.
7. **Dynamic DOM lifecycle**: Before replacing DOM via AJAX or partial re-renders, call `KilnUI.destroy(oldNode)`; after mounting, call `KilnUI.init(host)`. After a successful save, call `KilnUI.forms.markClean(form)`. Declare modals and drawers outside partial-refresh regions so they can be reused and restore focus on close.
8. **Brand color, light baseline & host offsets**: Keep the clean light baseline (`#f4f7f7` canvas + `#ffffff` cards). Override `--kiln-primary*` only under your compound root class (`.my-app.kiln-admin`), and call `KilnUI.syncTheme()` after dynamic changes. **WordPress hosts must NEVER override `--kiln-host-top`** (the adapter owns `#wpadminbar` offset; overriding it fails static audit on `--host wp`). Never write high-specificity rules like `.kiln-admin a { color: ... }`.
9. **No AI clutter or box-in-box nesting**:
   - `.kiln-notice`, `.kiln-disclosure-group`, `.kiln-code-block`, `.kiln-serp`, and `.kiln-stat-grid` already have borders; place them directly in `.kiln-shell` / `.kiln-stack`, never inside `.kiln-card`.
   - Inside `.kiln-card`, place `.kiln-card__tabs`, `.kiln-filter-bar`, `.kiln-table-wrap`, and `.kiln-card-list` as direct children (or inside `.kiln-card__body--flush`), never inside plain `.kiln-card__body`. Never put `.kiln-card` inside `.kiln-drawer__body` (use `.kiln-section` + `.kiln-summary-grid`).
   - At most **1** `.kiln-btn--primary` per action area. Do not add a bottom save button when `.kiln-save-bar` or `.kiln-editor-bar` is present. Put modal/drawer primary actions in `__foot`. Do not add fake buttons to empty zero-todo states.
10. **Right width, table mode, and four states**: Narrow settings use `.kiln-shell--narrow` (780px), dashboards use `.kiln-shell--dashboard` (920px), standard pages use `.kiln-shell` (1040px), and wide multi-column tables use `.kiln-shell--wide` (1280px). Row management tables use `data-kiln-table="adaptive"`; horizontal comparisons use `data-kiln-table="compare"`. Always cover empty state, filtered-empty state (with reset), skeleton/loading double-click protection, and error retry.

## 5. 12-Page Store Admin Template Map (Match Skeletons First)

| Page Scenario | Core Component Skeleton | Template (structure only, do not copy demo data) |
| --- | --- | --- |
| **Overview dashboard** | `.kiln-shell--dashboard` + `.kiln-segmented` + `.kiln-stat-grid` + `.kiln-split` (todo `.kiln-card-list` + `.kiln-empty`) | [`docs/templates/dashboard.html`](docs/templates/dashboard.html) |
| **Product catalog** | `data-kiln-table="adaptive"` + `data-kiln-table-select` + status tabs + bulk bar + square thumbnails + price drawer | [`docs/templates/products.html`](docs/templates/products.html) |
| **Split publishing workbench** | `.kiln-workbench[data-kiln-workbench]` + `data-kiln-unsaved-guard` + `.kiln-editor-bar` + gallery lightbox + SKU Repeater + live mobile preview | [`docs/templates/workbench.html`](docs/templates/workbench.html) |
| **Categories & inventory** | `.kiln-tabs` two panels + category table + low-stock restock table + stock movement log + category Modal | [`docs/templates/categories.html`](docs/templates/categories.html) |
| **Orders & manual order** | 5-state order tabs + filterable paged table + fulfillment Modal + multi-SKU/coupon order Modal + quick-view Drawer | [`docs/templates/list-page.html`](docs/templates/list-page.html) |
| **Order detail & packing slip** | `.kiln-breadcrumb` + `.kiln-stepper` + `.kiln-split` (summary table + `.kiln-diff` address change + `.kiln-timeline` + `.kiln-kv--stacked`) + print Modal | [`docs/templates/detail-drawer.html`](docs/templates/detail-drawer.html) |
| **Refunds & disputes** | Refund stat cards + type-filtered table + warehouse inspection Drawer (with restock checkbox) | [`docs/templates/refunds.html`](docs/templates/refunds.html) |
| **Customers & VIP matrix** | Member stat cards + customer table + `data-kiln-table="compare"` pinned-column VIP matrix + wide order-history Drawer | [`docs/templates/compare.html`](docs/templates/compare.html) |
| **Coupons & announcements** | `.kiln-progress` redemption table + create/edit coupon Modal + announcement form with live `.kiln-notice` preview | [`docs/templates/marketing.html`](docs/templates/marketing.html) |
| **Finance & payouts** | Balance stat cards + payment channel progress bars + ledger search table + preset-amount payout Modal | [`docs/templates/finance.html`](docs/templates/finance.html) |
| **Store payment & shipping** | `.kiln-tabs--vertical.kiln-tabs--pills` + `.kiln-secret` + regional shipping Repeater + `.kiln-save-bar` + typed-confirm reset | [`docs/templates/settings-page.html`](docs/templates/settings-page.html) |
| **Staff roles & login states** | `data-kiln-tabs-hash` + role select & active toggle table + password login form (field-level `.kiln-error`) + maintenance toggle | [`docs/templates/entry-states.html`](docs/templates/entry-states.html) |

## 6. Mandatory Static Audit & Pre-Delivery Gate

```sh
node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir-or-file> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --expect <key-entry-file> --strict
```

Multiple directories or files are supported. For mixed frontend/backend repos or staged migrations, exclude non-admin folders, email templates, or legacy directories with `--exclude <dir-or-pattern>` or `.kiln/audit.json` (`{ "include": [...], "exclude": [...] }`) at the project root (see [`docs/ai/audit.md`](docs/ai/audit.md)).

| Exit Code | Status | Meaning & Required Action |
| --- | --- | --- |
| **`0`** | `static-pass` | Version/SHA-256 checks passed; **0 errors and 0 review warnings** |
| **`1`** | `error` / `review` | Blocking violation or (under `--strict`) review warning — fix before delivery |
| **`2`** | `uncovered` | Missing `--host`, zero scanned files, missing `--expect`, SHA-256 mismatch, unexcluded `.vue`/`.svelte`/`.scss`, or `@media`/nested CSS — fix scope or assets and re-run |

**Required runtime smoke checks before declaring done**: verify narrow-viewport reflow, `Esc` close with focus return, save/reload persistence, failure retry (input retained, no fake success), and on WordPress verify `KilnAssets::ready()` returns `true` with assets actually enqueued (when maintaining Kiln UI itself, run `npm run build && npm run check && npm test`).
