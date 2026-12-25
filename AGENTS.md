# Kiln UI — Single Entry Point for AI Coding Agents (v2.1.0)

Kiln UI is a **lightweight, zero-dependency admin UI component library for modern Web Admin apps and WordPress** (repository: `https://github.com/limsoo0923-lab/kiln-ui`).

- **Human previews**: `index.html` (landing page), `docs.html` (component gallery: click **HTML** in the top-right corner of any component page to view and copy markup), and [`docs/templates/dashboard.html`](docs/templates/dashboard.html) (12-page store admin demo). **Never** copy doc-shell files (`docs/wp-sim.js`, `docs/docs.*`, `docs/home.*`) or demo data (`docs/templates/suite-store.js`) into a real project.
- **Minimal AI reading path (no full-repo scan; ignore `docs/_archive/`)**:
  1. **Read this file (`AGENTS.md`)**: Confirms auto-onboarding, host paths, init CLI commands, 10 hard rules, and the 12-page template map.
  2. **Pick components and slice-read the spec**: Check [`docs/ai/registry.md`](docs/ai/registry.md) to map intent across 43 easily confused variants and find exact line numbers. Open the **line-number index** at the top of [`docs/SPEC.md`](docs/SPEC.md) and read only the 30–60 lines for your target component (do not load the whole file). Consult [`docs/ai/public.json`](docs/ai/public.json) only when the static auditor reports an unknown class or attribute. For edge-case host details, see [`docs/INTEGRATION.md`](docs/INTEGRATION.md).

## 0. Agent One-Click Auto-Onboarding

When a user in a target project (`<PROJECT_DIR>`) sends the one-click prompt asking you to read this file and integrate or upgrade Kiln UI, **do not scrape the web page and guess markup**. Follow these 4 steps to prepare local files, diagnose the project read-only, confirm the plan, and deliver:

1. **Prepare and update local `<KILN_DIR>`**: Check whether the current workspace, a sibling folder, or `/tmp/kiln-ui` already holds a complete Kiln UI repo (containing `dist/manifest.json` and `scripts/init-project.mjs`):
   - If `/tmp/kiln-ui` exists and is a git repo, **run `git -C /tmp/kiln-ui pull --ff-only` first** to sync to the latest commit (if offline or pull fails, tell the user and fall back to the local copy).
   - Otherwise, run `git clone --depth 1 https://github.com/limsoo0923-lab/kiln-ui.git /tmp/kiln-ui`.
2. **Detect the host and current install state (read-only)**:
   - **Host detection**: Scan `<PROJECT_DIR>`. If it contains a WordPress plugin header (`Plugin Name:`), `wp-content`, `add_menu_page`, or `admin_enqueue_scripts`, use `--host wp`; otherwise use `--host web`.
   - **One-line read-only check**: Run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <existing-relative-path>] --check`. It detects install state (`fresh` / `legacy-1x` / `outdated` / `up-to-date`), duplicate copies, WP `KilnAssets.php` version drift, and stale `buildId` entries in `.kiln/private-styles.json`.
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
4. **Strict static audit and live verification**: Before finishing any mode, run §6 strict audit to reach `static-pass`, and verify narrow-viewport reflow, `Esc` close with focus return, save/reload persistence, and failure retry.

## 1. Fast Project Initialization & Diagnostics

Do not piece together manual `cp` commands or hand-edit PHP namespaces. Run the scaffold script (pass `--assets-dir <rel-dir>` for a custom path; default is `assets/kiln-ui`):

```sh
# 0) Read-only check: install state, stale version, WP helper drift, private-style buildId (no writes)
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <rel-dir>] --check

# 1) Modern Web Admin: copy lean core to <PROJECT_DIR>/assets/kiln-ui (add --starter for a new app)
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host web --starter

# 2) WordPress plugin: copy core + WP adapter and generate namespaced includes/KilnAssets.php
#    (skips existing file and checks version drift; pass --force to overwrite)
node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host wp --prefix my_shop
```

Three essentials for existing WordPress plugins: ① `require_once __DIR__ . '/includes/KilnAssets.php'` in the plugin bootstrap; ② in `admin_enqueue_scripts`, call `KilnAssets::enqueue(...)` only when matching the target `hook_suffix`; ③ call `wp_enqueue_media()` on pages using `[data-kiln-media-picker]`. Preserve existing routes, capabilities, nonces, field `name` attributes, and backend save contracts (see [`docs/ai/prompts.md`](docs/ai/prompts.md) for the online one-click prompt and offline templates).

## 2. Dual-Host Mounting Matrix

| Host Scenario | Assets to Load (keep `css/`, `js/`, `icons/` layout) | Page Root Container | Navigation & Auth Owner |
| --- | --- | --- | --- |
| **Modern Web Admin (greenfield)** | `kiln-ui.min.css` + `kiln-ui.min.js` | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | Built-in [App Shell](docs/SPEC.md#app-shell) sidebar/topbar and `.kiln-entry` login/error screens |
| **Modern Web Admin (embedded)** | Same (set `--kiln-host-top` if a fixed host header overlaps) | Wrap content area in `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` | Reuse host topbar, sidebar, routing, and auth |
| **WordPress plugin full page** | Core + `kiln-ui-wp.min.css` (after) & `kiln-ui-wp.min.js` (before), target `hook_suffix` only | `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>` | Reuse WP menus, capabilities, and nonces ([`docs/wp-helper.php`](docs/wp-helper.php)); never wrap in `.kiln-app` |
| **WordPress meta box / column / term** | Same (match both hook and `post_type`) | `<div class="kiln-admin kiln-admin--embedded my-plugin">…</div>` | Embeds inside WP's native `<form>`; never nest a second `<form>` |

> **React / Vue / Svelte**: Wrap the component root in `.kiln-admin`, pair local DOM changes with `KilnUI.destroy` / `KilnUI.init`, and configure `include`/`exclude` in `.kiln/audit.json`.

## 3. Mandatory 4-Step Component Selection & Quick Picks

Complete these **4 steps** in order before writing UI code. **Never guess class names, attributes, or icon names from memory:**
1. **Pick shell and width**: Set the root container per §2 and pick width by density (`--narrow` 780 / `--dashboard` 920 / default 1040 / `--wide` 1280).
2. **Pick page skeleton**: Match the closest layout in the 12-page template map (§5) instead of inventing nesting.
3. **Read [`docs/ai/registry.md`](docs/ai/registry.md) in full** (~100 lines): Look up intent across 31 topics and 43 easily confused variants, alongside the table below.
4. **Slice-read [`docs/SPEC.md`](docs/SPEC.md)**: Use the line-number index at the top to read only the 30–60 lines for each target component and verify exact HTML/JS contracts and icon names.

### High-Frequency Component Quick Picks

| Scenario | Preferred Choice | Avoid / Switch Signal |
| --- | --- | --- |
| Short confirm / inline row confirm / list-context edit / multi-group edit + preview | `Modal` / `Popconfirm` / `Drawer` / `.kiln-workbench` | Destructive confirms use Modal; row delete/disable uses Popconfirm; list-context inspect uses Drawer; complex form + preview uses Workbench |
| Stepper count / continuous value / OTP code / searchable select / free tags | `.kiln-number` / `.kiln-slider` / `.kiln-otp` / `Combobox` / `Tag Input` | Inventory or sort order uses number stepper; thresholds/quality use slider; 2FA/SMS/license codes use `.kiln-otp`; long lists use Combobox; user-created terms use Tag Input |
| Small fixed single-select / few mutually exclusive modes | `Listbox` / `Segmented` | Short non-searchable lists use Listbox; 2–4 exclusive view toggles use Segmented |
| Result page (403/404/503/done) / lightweight empty state | `.kiln-result` / `.kiln-empty` | Post-submit or error screens use Result; empty list placeholders use Empty |
| Row-by-row management / quota or role matrix / todo status list | `table="adaptive"` / `table="compare"` / `.kiln-card-list` | Do not use `compare` for row CRUD; place `.kiln-card-list` directly inside `.kiln-card`, never inside `__body` |
| Persistent blocker / transient receipt / field validation error | `.kiln-notice` / `KilnUI.toast` / `.kiln-error` | Keep serious blockers in Notice; attach field errors to fields; never fire a success toast before a request succeeds |
| Multi-section settings save / split-pane editor save | `.kiln-save-bar` / `.kiln-editor-bar` | Never add a second primary save button at the bottom of the page |
| Independent boolean toggle / mutually exclusive option / option card with copy | `.kiln-switch` / `.kiln-radio` / `.kiln-choice-cards` | Do not use Switch for mutually exclusive choices |
| Full-page cold start or workspace switch / known-shape first paint / partial refresh | `.kiln-loading-screen` (`KilnUI.loading`) / `.kiln-skeleton` / `.kiln-loading-overlay` | Call `configure({ brand })` before cold start; add `--contained` in WP/embedded shells; add `__brand--card` for light logos; keep existing content visible during partial refresh |
| Short text-only hint / lightweight popover with actions | `data-kiln-tooltip` / `.kiln-popover` | Put required info directly on the page, not inside a tooltip |
| Single image bar, logo, avatar, cover / sortable multi-image gallery | `.kiln-media-picker` (4 states) / `[data-kiln-gallery]` | Use `--checker` for transparent logos, `--cover` for banners, and `gallery` for multi-image drag sorting |
| Date range / AI-assisted field / quiet inline table edits | `.kiln-date-range` / `.kiln-ai-field` / `.kiln-quiet-group` | Use the built-in components instead of hand-coding native combos |
| AI border glow / thinking & streaming output / full-page build reveal | `.kiln-border-beam` / `.kiln-ai-shimmer` + `.kiln-ai-thought` + `.kiln-ai-flash` + `KilnUI.aiStream()` / `KilnUI.aiStage.mount` | Light accent: border beam or breathing cursor (`.kiln-ai-cursor--dot`); collapsible thinking: `.kiln-ai-thought`; local rewrite glow: `.kiln-ai-flash`; SSE reply: `aiStream` (supports inline `` `code` ``); full-page reveal: `aiStage` (defaults to light porcelain with built-in fallback) |

**Scope boundary & fallback**: When a requirement is not covered directly, compose existing components first. **Only pause and ask the user when you truly need a third-party functional library (for example Chart.js/ECharts or a rich-text editor) or domain-specific CSS.** Once approved, keep the outer wrapper as `.kiln-card`, read 100% of colors/spacing from `--kiln-*` tokens, and register every private rule in `.kiln/private-styles.json` per [`docs/ai/feedback.md`](docs/ai/feedback.md). Never add external CSS frameworks or invent `.kiln-*` classes.

## 4. Ten Engineering & Visual Rules (Enforced by Static Audit)

1. **Stay inside `.kiln-admin`**: All markup lives inside `.kiln-admin` (overlays automatically move to `.kiln-portal`). If a CDN changes relative script paths, call `KilnUI.configure({ spriteUrl })` before init.
2. **Zero external UI frameworks or custom utility CSS**: No Tailwind, Bootstrap, AntD, or FontAwesome. Use `.kiln-stack` (16px; `--sm` 8px / `--lg` 24px), `.kiln-cluster` (`--between` / `--end`), `.kiln-grid` (`--3` / `--4`), and `.kiln-split`. Add `.kiln-num` to numbers/currency, `.kiln-mono` to IDs/code, and `.kiln-truncate` to long single-line text.
3. **No inline layout `style="..."`**: Only dynamic progress `width` or swatch color variables are allowed. Any rare domain-specific graphic rule must be registered in `.kiln/private-styles.json` per [`docs/ai/feedback.md`](docs/ai/feedback.md) and use `--kiln-*` tokens exclusively.
4. **No hallucinated classes, attributes, or icons**: Never write runtime `internal` classes from `public.json` (such as `.kiln-toast--success`). SVG icons must come from the whitelist of **152 UI icons + 8 brand icons** in [`docs/SPEC.md` §3](docs/SPEC.md).
5. **Required structure and button types**: Every non-submit `<button>` must explicitly set `type="button"`. `[data-kiln-repeater]` **must** contain `<template data-kiln-repeater-template>`. `[data-kiln-tag-input]` must contain `input[type="hidden"][data-kiln-tag-value]`. `[data-kiln-otp]` must contain `input[type="hidden"][data-kiln-otp-value]`.
6. **No native dialogs or fake success**: Never call `alert()`, `confirm()`, or `prompt()`. Use `await KilnUI.confirm({ title, body, confirmLabel, danger }, trigger)`, `KilnUI.prompt(...)`, and `KilnUI.toast.show(...)`. On failure, keep user input and offer retry.
7. **Dynamic DOM lifecycle**: Before replacing DOM via AJAX or partial re-renders, call `KilnUI.destroy(oldNode)`; after mounting, call `KilnUI.init(host)`. After a successful save, call `KilnUI.forms.markClean(form)`. Declare modals and drawers outside partial-refresh regions so they can be reused and restore focus on close.
8. **Brand color and light baseline**: Keep the clean light baseline (`#f4f7f7` canvas + `#ffffff` cards). Override `--kiln-primary*` only under your compound root class (`.my-app.kiln-admin`), and call `KilnUI.syncTheme()` after dynamic changes. Never write high-specificity rules like `.kiln-admin a { color: ... }`.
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

## 6. Mandatory Static Audit Before Delivery

```sh
node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir-or-file> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --expect <key-entry-file> --strict
```

Multiple directories or files are supported. For mixed frontend/backend repos or staged migrations, exclude non-admin folders, email templates, or legacy directories with `--exclude <dir-or-pattern>` or `.kiln/audit.json` (`{ "include": [...], "exclude": [...] }`) at the project root.

Deliver only when the audit reports **`static-pass` (0 errors, 0 review warnings)** and you have verified narrow-viewport reflow, `Esc` close with focus return, save/reload persistence, and failure retry in a browser (see [`docs/ai/audit.md`](docs/ai/audit.md); when maintaining Kiln UI itself, run `npm run build && npm run check && npm test`).
