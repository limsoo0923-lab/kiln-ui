# Choose Kiln UI by Task

[AI Entrypoint](../../AGENTS.md) · [Component Spec & API](../SPEC.md) · [Dual-Host Integration](../INTEGRATION.md)

Applies to **2.4.4**. Use the decision matrix below to pick the right pattern first, fetch stripped starters via `kiln-ui template <query> --skeleton-only`, and slice-read only the exact [SPEC](../SPEC.md) line ranges for the 31 topics (never ingest `index.html` whole when writing code). Run `kiln-ui audit --strict` and `kiln-ui verify --strict` before delivery. In the [public index](public.json), `classes` are public classes, `wpOnly` are WordPress-only adapter classes, and `internal` are runtime-generated nodes you must never hand-author (check `public.json` only when static audit flags an unknown name). Icons must come from the symbols in the [bundled SVG](../../dist/icons/kiln-ui.svg).

## Choose Page Skeleton & Host First

| Intent | Default Combination (12 Store Admin Templates) | Signals to Switch |
|---|---|---|
| Scan overall status & exceptions | Stat cards, task lists, empty queues, and ledger rows in [Dashboard](../templates/dashboard.html) and [Finance](../templates/finance.html) | Move heavy filtering or bulk actions to a list page; never add fake shortcut buttons to empty queues |
| Find & process a batch of records | Status tabs, filters, adaptive table, and bulk bar in [Orders](../templates/list-page.html), [Products](../templates/products.html), and [Refunds](../templates/refunds.html) | Move single-record inspection to a drawer; avoid duplicating the same primary action across overview, list, and drawer |
| Track workflow, before/after diff & drawers | Stepper, diff, timeline, drawer, and print modal in [Order Detail](../templates/detail-drawer.html) | Use inline editing for a single low-risk field; use a modal for short decisions and a workbench for multi-group editing with preview |
| Edit config while viewing live preview | `.kiln-workbench` + `data-kiln-workbench` ([SPEC L192–226](../SPEC.md)) in [Product Workbench](../templates/workbench.html) | Keep single-note edits in a drawer; preserve the same draft when toggling preview on mobile and keep a single Save action in the editor bar |
| Edit multi-group system settings | Vertical pill tabs, repeater rows, and sticky save bar in [Settings](../templates/settings-page.html) or [Categories & Inventory](../templates/categories.html) | Use `.kiln-shell--narrow` for simple forms; never stack a sticky save bar beneath an editor bar that already has Save |
| Compare plan quotas or role permissions | Sticky first-column `data-kiln-table="compare"` matrix in [Customers & VIP Compare](../templates/compare.html) | Switch to `adaptive` management tables for row-by-row CRUD |
| Build a standalone Web Admin shell | [App Shell (SPEC L140–190)](../SPEC.md) (`.kiln-app`) with collapsible sidebar, breadcrumb bar, and mobile drawer menu | Reuse existing Web Admin shells by wrapping only the content area in `.kiln-admin`; reuse native menus in WordPress |
| Standalone sign-in & 403 / 404 / 503 | [Staff & Entry States](../templates/entry-states.html) and `.kiln-entry` (`.kiln-entry--split` floating window) in [Entry (SPEC L228–270)](../SPEC.md) | Standalone Web Admin only; never copy demo `entry-console-art.jpg` (leave `.kiln-entry__art` empty and prompt the user to supply/generate a 16:9 brand image); use inline Notice for partial failures |

Reuse existing shells on the Web and native menus in WordPress. Never nest a second `<form>` inside a metabox. The adapter owns top bar offset and canvas background, components own internal behavior, and your app owns permissions, data, routing, and async results. Check accessible names, Tab order, visible focus, reduced motion, and touch reach on every interaction.

## Component Decision Matrix (What Fits Where)

### Host & Page Shell

| Trigger Condition | Use This | Do NOT Use / Switch When |
|---|---|---|
| Greenfield Web Admin with no host nav | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | Never use inside WordPress or existing admin frames; switch to embedded `.kiln-shell` if host owns sidebar/topbar |
| Existing Web Admin frame owns nav/auth | `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` | Do not nest `.kiln-app`; set `--kiln-host-top` only if a fixed host header overlaps sticky bars |
| WordPress plugin full admin screen | `div.wrap.kiln-admin > .kiln-shell` | Never add `.kiln-app`, `.kiln-standalone`, or `--kiln-host-top` on WP; use native WP menus/capabilities/nonces |
| WP edge-to-edge custom admin canvas | `div.wrap.kiln-admin.kiln-admin--fullbleed` (`wpOnly`) | Never use on Web Admin (`host-mismatch`); switch to plain `.wrap.kiln-admin` for standard padded pages |
| WP post metabox, term field, or list column | `.kiln-admin.kiln-admin--embedded` (`--metabox` for compact sidebar) | Never nest a second `<form>` inside WP's native `<form>`; never use `wpOnly` classes on `--host web` |
| Standalone login or 403 / 404 / 503 screen | `.kiln-entry` (`.kiln-entry--split` for floating sign-in; `.kiln-result` for errors) | Standalone Web Admin only; keep host login in WP/existing apps and use `.kiln-notice` for partial request errors |

### Editing & Confirmation Surfaces

| Trigger Condition | Use This | Do NOT Use / Switch When |
|---|---|---|
| Rapid low-risk inline cell edits (price/stock) | `.kiln-quiet-group` inside `.kiln-table` | Do not use for multi-field edits, validation-heavy forms, or destructive changes — switch to Drawer or Modal |
| Inline confirm for row delete / disable | `Popconfirm` (`data-kiln-popconfirm` / `KilnUI.popconfirm`) | Never use for heavy destructive wipes or multi-paragraph impact summaries — switch to `KilnUI.confirm({ danger: true })` |
| Single-value user input (rename, slug, reason) | `KilnUI.prompt({ validate })` | Do not use native `prompt()`; switch to a custom `Modal` when collecting 2+ fields |
| Blocking decision, short form, or destructive confirm | `Modal` (`.kiln-modal--sm` / default / `--lg` / `--preview` / `--full`) or `KilnUI.confirm({ danger })` | Never use native `alert()`/`confirm()`; mark custom inner scroll containers with `data-kiln-scrollable`; switch to `Drawer` when users must keep the background list in context |
| Inspect/edit one record while browsing its list | `Drawer` (`--sm` `380px` / default `480px` / `--md` `540px` / `--lg` `640px`) | Never nest `.kiln-card` inside `.kiln-drawer__body`; move complex multi-group forms + preview to `.kiln-workbench` |
| Multi-group editing alongside live preview | `.kiln-workbench[data-kiln-workbench]` + `.kiln-editor-bar` | Overkill for single-note edits (use `Drawer`); never add a second sticky `.kiln-save-bar` below `.kiln-editor-bar` |

### Selection & Input Controls

| Trigger Condition | Use This | Do NOT Use / Switch When |
|---|---|---|
| Independent boolean on/off setting | `.kiln-switch` (`role="switch"`) | Never use for mutually exclusive modes or multi-select agreement lists — switch to `.kiln-radio` or `.kiln-checkbox` |
| 2–5 mutually exclusive short choices | `.kiln-radio` | Switch to `.kiln-choice-cards` when each option needs a title + description; switch to `Listbox` when space is tight |
| Mutually exclusive options with explanatory copy | `.kiln-choice-cards` | Do not cram long copy into `.kiln-segmented` or `Listbox`; keep one primary decision per group |
| 2–4 exclusive view/period/mode toggles | `.kiln-segmented[data-kiln-segmented]` | Switch to `Listbox` or `.kiln-dropdown` when labels wrap or exceed 4 options |
| Fixed short single-select (no search needed) | `.kiln-select` + `data-kiln-listbox` (`--sm` in filter bars) | Switch to `Combobox` for long lists or search; never hand-author `.kiln-listbox*` |
| Long single- or multi-select from known vocabulary | `<select data-kiln-combobox>` (optional `multiple`) | Switch to `Tag Input` for user-invented freeform strings; app owns remote async search |
| Freeform user-created keywords or allowlists | `.kiln-tag-input[data-kiln-tag-input]` (+ hidden `[data-kiln-tag-value]`) | Do not use for fixed IDs/enums — use `Combobox` instead |
| Dynamic rows of structured fields (shipping/maps) | `.kiln-repeater[data-kiln-repeater]` (+ `<template data-kiln-repeater-template>`) | Skip for single fixed groups; always keep `<template>` inside so new rows initialize cleanly |
| Integer/decimal count (inventory, sort order) | `.kiln-number[data-kiln-number]` (`--sm`) | Switch to `.kiln-slider` for relative/continuous thresholds (`%`, opacity, quality) |
| Continuous threshold, quality, or ratio | `.kiln-slider[data-kiln-slider]` | Switch to `.kiln-number` when exact entry matters more than dragging a range |
| 2FA, SMS, or short license verification code | `.kiln-otp[data-kiln-otp]` (+ hidden `[data-kiln-otp-value]`) | Do not hand-code 6 separate inputs; supports `numeric` / `alphanumeric`, paste cleanup, and SMS autofill |
| Start/end date window with presets | `.kiln-date-range[data-kiln-date-range]` (`--sm` in filter bars) | Never hand-roll ad-hoc dual calendar scripts; `.kiln-date-range__*` is runtime-generated |
| Single date or date + time field (optional presets) | `.kiln-date-picker[data-kiln-date-picker]` (`--sm`, `data-kiln-time`, `data-kiln-minute-step`, `data-kiln-presets`) | Use `.kiln-date-range` for start/end windows; `.kiln-date-picker__*` is runtime-generated |
| Field needing AI polish, rewrite, or translate | `.kiln-ai-field[data-kiln-ai-field]` | Do not bolt floating sparkles onto raw inputs; built-in shimmer loading + Undo |
| API key / password or read-only webhook URL | `.kiln-secret` (mask toggle) / `.kiln-copyable` (`KilnUI.copy`) | Never leak secrets in toasts, logs, or screenshots; show explicit copy-failure feedback |

### Data Display & Lists

| Trigger Condition | Use This | Do NOT Use / Switch When |
|---|---|---|
| Headline KPIs (count, revenue, rate) | `.kiln-stat-grid` + `.kiln-stat` (self-bordered; `.kiln-stat-grid--grouped` inside a card; opt-in `data-kiln-countup` / `KilnUI.countUp`) | Never wrap standalone `.kiln-stat-grid` inside `.kiln-card` (use `<dl class="kiln-stat-grid kiln-stat-grid--grouped">` for in-card grouped KPIs); never show unknown values as `0`; switch to tables for row-by-row comparisons |
| Row-by-row CRUD / filter / bulk-action records | `data-kiln-table="adaptive"` (+ `data-priority="2\|3"`) | Never use `compare` for CRUD; never run `data-kiln-sort-client` on server-paginated tables |
| Quota, pricing tier, or role permission matrix | `data-kiln-table="compare"` (sticky first column) | Do not drop onto wide CRUD lists; pair with `.kiln-table-scroll-hint` immediately before `.kiln-table-wrap` |
| Queue, todo, or multi-field collection inside a card | `.kiln-card-list` (direct child of `.kiln-card`) + `Modal`/`Drawer` for editing | Never nest inside plain `.kiln-card__body`; avoid stacking full `<input>` forms per item when copy is long; switch to `table="adaptive"` once sorting/bulk selection is needed |
| Key-value record details or compact summary | `.kiln-kv` (`--stacked` in narrow) / `.kiln-summary-grid` | Do not nest `.kiln-card` inside a drawer to group details — use `.kiln-section` + `.kiln-summary-grid` |
| Before/after field or address comparison | `.kiln-diff` (`.kiln-diff__pane--removed` / `--added`) | Use `.kiln-kv` or compact table for unrelated pairs; keep labels clear on mobile |
| Ordered workflow vs chronological history | `.kiln-stepper` (ordered steps) / `.kiln-timeline` (past events) | Never use `stepper` for unordered logs; use `--vertical` inside drawers or annotated approvals |
| Hierarchical categories or role permission tree | `.kiln-tree[data-kiln-tree]` (`--compact` / `--bordered` / `--lined`, `data-kiln-tree-checkable` / `data-kiln-tree-selectable`) | Switch to `table="compare"` for flat role-vs-capability matrices; set `data-kiln-tree-cascade="false"` for independent parent/child checkboxes |
| Diagnostic/webhook stream or static code snippet | `.kiln-log` (leveled rows) / `.kiln-code-block` (self-bordered) | Never wrap `.kiln-code-block` inside `.kiln-card`; redact secrets before rendering |

### Feedback, Empty & Loading States

| Trigger Condition | Use This | Do NOT Use / Switch When |
|---|---|---|
| Field-level validation failure | `.kiln-error` + `aria-invalid="true"` on the input | Never rely solely on a toast for field errors; keep user input intact, and your app must reveal hidden tabs or disclosures containing validation errors |
| Persistent blocker, warning, or policy banner | `.kiln-notice` (direct child of `.kiln-shell`/`.kiln-stack`) | Never wrap inside `.kiln-card`; switch to `Toast` for transient non-blocking receipts |
| Transient receipt or background job update | `KilnUI.toast.show` / `update` (same `id`) | Never fire success before the server responds; keep an in-page recovery path for errors |
| Full completion or 403 / 404 / 503 screen | `.kiln-result` (`--success`/`--warning`/`--danger`/`--info`) | Do not use inside small list areas — switch to `.kiln-empty` |
| Zero records vs zero filter matches | `.kiln-empty` (with Reset only for filtered-empty) | Keep `.kiln-empty` as the sole content of its `.kiln-card__body` (`:only-child` spacing); never bolt `.kiln-stepper` or fake shortcut buttons onto zero-todo empty cards |
| Cold boot / workspace switch (4-way loading 1/4) | `.kiln-loading-screen` / `KilnUI.loading.show()` (`--contained` in WP) | Call `configure({ brand })` first; add `__brand--card` for light/white-box logos; never cover WP native nav |
| Known-shape first paint (4-way loading 2/4) | `.kiln-skeleton` (`-media` / `-stack`) | Do not replace already-loaded data with skeletons — switch to `.kiln-loading-overlay` on refresh |
| Refreshing existing visible data (4-way loading 3/4) | `.kiln-loading-region` + `.kiln-loading-overlay` (`inert` content) | Keep title, retry, and close buttons outside the busy region; never fake progress percentages |
| Known/unknown total or multi-item run (4-way 4/4) | `.kiln-progress` (`--indeterminate` if unknown) / `.kiln-batch` | Omit `aria-valuenow` when indeterminate; report real failure counts in `.kiln-batch__metric--danger` |

### AI-Native Patterns

| Trigger Condition | Use This | Do NOT Use / Switch When |
|---|---|---|
| Subtle accent on an AI/featured card | `.kiln-border-beam` (`--dual` / `--subtle`) | Decorative only — never replace focus rings or error borders; cap at 1–2 per screen |
| Inline waiting, reasoning accordion, or rewrite glow | `.kiln-ai-shimmer` / `.kiln-ai-thought` / `.kiln-ai-flash` | Remove `.kiln-ai-flash` after `1.2s`; use `.kiln-ai-field` when paired directly with an input/textarea |
| SSE token-by-token prose reply | `KilnUI.aiStream(container, opts)` (`.kiln-ai-stream`) | Supports `### `, `- `, `**bold**`, and inline `` `code` ``; do not hand-build typing timers |
| Full-page or section AI generation reveal | `KilnUI.aiStage.mount(container, opts)` | Defaults to `theme: 'light'` frosted porcelain with auto fallback (no WebGL2 / reduced motion); never hand-author stage nodes |

### Save & Action Bars

| Trigger Condition | Use This | Do NOT Use / Switch When |
|---|---|---|
| Multi-section settings form (`[data-kiln-unsaved-guard]`) | `.kiln-save-bar[data-kiln-save-bar]` | Never add a second bottom primary Save button; auto-shows when dirty and hides on `markClean(form)` |
| Split-pane editor or record workbench | `.kiln-editor-bar` (`.kiln-dirty-dot` + Save) | Never pair with `.kiln-save-bar` on the same page; keep Save single and sticky at top |
| Modal or Drawer dialog submit/cancel | `.kiln-modal__foot` / `.kiln-drawer__foot` | Never bury the primary action inside the scrolling `__body` |
| Generic sticky filter/toolbar/summary strip | `.kiln-affix` (`--bottom`) | Clears `--kiln-host-top` automatically; override to `0px` inside local scroll containers |

### Media, Preview & Protection

| Trigger Condition | Use This | Do NOT Use / Switch When |
|---|---|---|
| Single image bar, logo, avatar, or 16:9 cover | `.kiln-media-picker` (default / `--square` / `--checker` / `--avatar` / `--cover`) | Use `--checker` for transparent logos, `--cover` for heroes; switch to `gallery` for multi-image drag sorting |
| Multi-image sortable collection with zoom | `.kiln-gallery-grid[data-kiln-gallery]` + `data-kiln-lightbox` | Use `.kiln-gallery-grid--hero` for 2×2 cover slot; mark delete buttons with `data-kiln-lightbox-ignore` |
| Multi-file document/CSV/JSON upload | `.kiln-dropzone` (`--compact` in drawers/rows) | App owns actual upload & validation; use `.kiln-media-picker` for single previewed image fields |
| SEO snippet & length guidance | `.kiln-serp` (`--card`) + `.kiln-meter` | SEO pages only; do not repurpose as generic social/product cards |
| Mobile storefront / email preview frame | `.kiln-phone` (`--slim`) | Preview chrome only; keep real mobile forms responsive via `.kiln-shell` / `.kiln-workbench` |
| Tamper-resistant confidential overlay | `data-kiln-watermark` / `KilnUI.watermark.mount` | Canvas tiles with SVG fallback + `MutationObserver` recovery; never hand-author runtime nodes |
| Printable order slips, invoices, or audit reports | Built-in `@media print` + `.kiln-no-print` / `.kiln-print-only` | Never build separate print CSS frameworks; wrap screen-only controls in `.kiln-no-print` and print-only headers/signatures in `.kiln-print-only` |

## Layout, Navigation & Actions

| Task & SPEC Range | Preferred Public Entry | When to Switch & What to Verify |
|---|---|---|
| [Colors, spacing, type](../SPEC.md) §2 (`L70–101`) | `--kiln-*` tokens, `.kiln-stack`, `.kiln-cluster` (`--end`), `.kiln-split` (`--sidebar-left`), `.kiln-divider`, `.kiln-kicker`, `.kiln-text-*` | Never write custom spacing when layout helpers fit; scope brand overrides to your root and verify portal theme sync |
| [Action icons](../SPEC.md) §3 (`L103–132`) | `.kiln-icon` & bundled SVG allowlist | If no matching icon exists, keep text visible; icon-only buttons require accessible labels |
| [Titles, breadcrumbs, width](../SPEC.md) §2, 4.1 (`L84–101` / `L272–320`) | `.kiln-shell`, `.kiln-page-header`, `.kiln-breadcrumb`, `.kiln-editor-bar` | A page header is not a full app shell; keep one page `h1` and verify sticky height stays compact |
| [Steps & wizards](../SPEC.md) §4.1 (`L322–339`) | `.kiln-stepper` (`--compact` / `--vertical`), `.kiln-stepper__btn`, `.kiln-stepper__desc` | Use only for ordered steps; add `--compact` for short flows and `--vertical` for drawers or annotated approvals; use `is-warning` / `is-error` for exceptions; app owns validation and back-step state |
| [Switch content regions](../SPEC.md) §4.1 (`L341–366`) | `.kiln-tabs` & `data-kiln-tabs` | Use `.kiln-card__tabs` to filter one table; keep arrow keys working, and your app must reveal hidden tabs or disclosures containing validation errors |
| [Advanced options & disclosures](../SPEC.md) §4.1 (`L368–379`) | `.kiln-disclosure`, `.kiln-disclosure-group` | Your app must reveal hidden tabs or disclosures containing validation errors; verify expanded state and keyboard toggle |
| [Submit, cancel, destructive](../SPEC.md) §4.2 (`L383–398`) | `.kiln-btn`, `.kiln-btn-group` | Use links for navigation; allow one primary button per action area, set explicit `type`, and guard against double clicks while busy |
| [Overflow & row menus](../SPEC.md) §4.2 (`L400–414`) | `.kiln-dropdown` & `data-kiln-dropdown` | Use Listbox for form value selection; `Escape` restores trigger focus and primary actions never rely on hover |
| [Sticky top / bottom](../SPEC.md) §4.7 (`L1367–1375`) | `.kiln-affix` (`--bottom`) | Automatically clears `--kiln-host-top` (standalone header and WP `#wpadminbar`); override to `0px` inside local scroll containers, and add `.kiln-card--overflow-visible` when placed inside `.kiln-card` |
| [Featured card beam](../SPEC.md) §4.7 (`L1377–1386`) | `.kiln-border-beam` (`--dual` / `--subtle`) | Decorative only — never replace focus rings or error borders; limit to 1–2 per screen; hidden under reduced motion |
| [AI thinking, streaming & page reveal](../SPEC.md) §4.7 (`L1388–1414`) | `.kiln-ai-shimmer`, `.kiln-ai-thought`, `.kiln-ai-flash`, `.kiln-ai-cursor` (`--dot`), `.kiln-ai-reveal`, `.kiln-ai-stream`, `KilnUI.aiStream`, `KilnUI.aiStage.mount` | Light accents use border beam or dot caret; reasoning accordions use `.kiln-ai-thought`, rewrite glows use `.kiln-ai-flash`, SSE prose uses `KilnUI.aiStream()`, and full-page generation uses `aiStage` (default `light` with fallback) |
| [Tamper-resistant watermark](../SPEC.md) §4.7 (`L1416–1423`) | `data-kiln-watermark`, `KilnUI.watermark.mount` | Tiles across financial or confidential panels via Canvas (SVG fallback) with `MutationObserver` recovery |
| [Print layout & visibility](../SPEC.md) §4.7 (`L1425–1430`) | `.kiln-no-print`, `.kiln-print-only` (`@media print`) | Auto-hides admin chrome/bars/portals, expands shells, repeats table headers, and preserves semantic badge/status ink |

## Inputs & Configuration

| Task & SPEC Range | Preferred Public Entry | When to Switch & What to Verify |
|---|---|---|
| [Search, notes, errors & AI assist](../SPEC.md) §4.3 (`L418–457` / `L520–565`) | `.kiln-search`, `.kiln-input`, `.kiln-textarea` (`--mono`), `.kiln-ai-field` | Use textarea for long notes; attach `data-kiln-ai-field` for AI polish/translate (loading state + undo); link errors to fields and retain input on failure |
| [Secret toggle & copy](../SPEC.md) §4.3 (`L459–477`) | `.kiln-secret`, `.kiln-copyable`, `KilnUI.copy` | Show copy failure feedback; never leak secrets into screenshots, logs, or toasts |
| [Fixed single select](../SPEC.md) §4.3 (`L479–489`) | `.kiln-select` (`--sm`) & `data-kiln-listbox` | Switch to Combobox when lists are long or need search; verify keyboard, disabled items, and submitted value |
| [Searchable single / multi select](../SPEC.md) §4.6 (`L1346–1355`) | `data-kiln-combobox` | Use Tag Input for freeform keywords; check clear, empty match, and native sync; app owns remote search |
| [Toggles, radios, checkboxes](../SPEC.md) §4.3 (`L491–518`) | `.kiln-switch`, `.kiln-radio`, `.kiln-checkbox`, `.kiln-choice-cards` | Switches are independent booleans; radios are mutually exclusive policies; verify unchecked values, labels, and readonly state |
| [Small exclusive view switch](../SPEC.md) §4.3 (`L567–574`) | `.kiln-segmented` & `data-kiln-segmented` | Switch to a dropdown if labels grow long; keep selected state clear and reachable on narrow screens |
| [Dropzone, date range/datetime, stepper number, slider](../SPEC.md) §4.3 (`L576–632`) | `.kiln-dropzone`, `.kiln-date-range` (`--sm`), `.kiln-date-picker` (`--sm`, `data-kiln-time`), `.kiln-number` (`--sm`), `.kiln-slider` | App owns uploads and validation; use `.kiln-date-picker` for single date/time and `.kiln-date-range` for spans; use `.kiln-number` for counts and `.kiln-slider` for continuous ratios |
| [Verification code (OTP)](../SPEC.md) §4.3 (`L634–652`) | `.kiln-otp` (`--sm`), `.kiln-otp__cell`, `.kiln-otp__sep`, `data-kiln-otp` | Requires `input[type="hidden"][data-kiln-otp-value]`; supports `numeric` / `alphanumeric`, auto-advance, SMS autofill, and paste cleanup; toggle `is-loading` / `is-valid` / `is-invalid` |
| [Keywords & exclusions](../SPEC.md) §4.6 (`L1242–1250`) | `.kiln-tag-input` & `data-kiln-tag-input` | Prefer Combobox for fixed vocabularies; verify duplicates, keyboard delete, inline undo, and submitted value |
| [Repeatable rules & mappings](../SPEC.md) §4.6 (`L1252–1277`) | `.kiln-repeater` & `data-kiln-repeater` | Skip repeaters for single fixed groups; check min/max rows, focus after removal, and serialized indices |
| [Media, color, gallery & phone preview](../SPEC.md) §4.6 (`L1279–1317` / `L1339–1344`) | `.kiln-media-picker` (`--square`/`--checker`/`--avatar`/`--cover`), `.kiln-color`, `.kiln-gallery-grid[data-kiln-gallery]`, `.kiln-phone` | Default row for metaboxes, `--checker` for transparent logos, `--cover` for 16:9 heroes, `data-kiln-gallery` for drag sort; WP uses `wp.media` and Web listens for `kiln:media-pick` |
| [Unsaved guard & SERP preview](../SPEC.md) §4.6 (`L1224–1240` / `L1319–1337`) | `data-kiln-unsaved-guard`, `.kiln-save-bar`, `.kiln-serp`, `.kiln-meter` | Unsaved guard works standalone; SERP preview is SEO-only; refresh baseline after save and preserve drafts on cancel |

## Data & Status

| Task & SPEC Range | Preferred Public Entry | When to Switch & What to Verify |
|---|---|---|
| [Grouping, summary, card tabs & list](../SPEC.md) §4.4 (`L656–695`) | `.kiln-card`, `.kiln-kv`, `.kiln-summary-grid`, `.kiln-card__tabs`, `.kiln-card-list`, `.kiln-meta-list` | Use `.kiln-kv` for simple pairs, `.kiln-card__tabs` for single-table status filters, `.kiln-card-list` for task lists (never wrap inside `.kiln-card__body`), and `.kiln-meta-list` for footer metadata |
| [KPIs & headline numbers](../SPEC.md) §4.4 (`L697–715`) | `.kiln-stat-grid` (`--grouped`), `.kiln-stat`, `data-kiln-countup`, `KilnUI.countUp` | Standalone `.kiln-stat-grid` never goes inside `.kiln-card` (use `.kiln-stat-grid--grouped` inside cards); use tables for row-by-row comparison; never display unknown values as zero |
| [Tables, selection, paging & quiet edits](../SPEC.md) §4.4 (`L717–779` / `L938–941`) | `.kiln-table`, `data-kiln-table-select`, `.kiln-bulk-bar`, `.kiln-pagination`, `.kiln-quiet-group` | Never run client sort on server-paginated tables; use `.kiln-quiet-group` for quiet inline price/stock edits; track selection by row ID and test rapid toggling and narrow widths |
| [Badges, indicators, avatars & images](../SPEC.md) §4.4 (`L781–824`) | `.kiln-badge` (`--sm`), `.kiln-indicator`, `.kiln-status`, `.kiln-tag`, `.kiln-avatar` (`-group`), `.kiln-image` | Use `.kiln-indicator` for corner dots/counts and `.kiln-badge` for semantic text; broken images fall back via `data-kiln-fallback` or `.is-error` |
| [Boot screen, fetch, refresh & batch](../SPEC.md) §4.4, 4.6 (`L826–936` / `L1357–1363`) | `.kiln-loading-screen` (`--backdrop`/`--contained`/`__brand--card`), `KilnUI.loading`, `.kiln-skeleton` (`-media`/`-stack`), `.kiln-loading-overlay`, `.kiln-progress`, `.kiln-batch` | Use `.kiln-loading-screen` or `KilnUI.loading` for cold boot/switches (`configure({ brand })` first), `--contained` for embedded/WP, `__brand--card` for light logos, skeletons for initial layout fetches, and overlays for refreshes; never fake percentages or hide retryable partial failures |
| [Hierarchical trees & permissions](../SPEC.md) §4.4 (`L943–971`) | `.kiln-tree[data-kiln-tree]`, `data-kiln-tree-checkable`, `data-kiln-tree-selectable` | WAI-ARIA arrow navigation, tri-state cascade + `form.reset()` sync, and mobile indent cap; use `data-kiln-tree-cascade="false"` for independent nodes |
| [History, empty states & code blocks](../SPEC.md) §4.4 (`L973–1008`) | `.kiln-timeline`, `.kiln-empty`, `.kiln-code-block` | Offer Reset for zero filter matches and only real actions for empty data; `.kiln-code-block` is self-framed — never wrap it in a card |
| [Diffs & audit logs](../SPEC.md) §4.6 (`L1357–1363`) | `.kiln-diff`, `.kiln-log` | Use key-value or tables for simple pairs; keep before/after labels clear, wrap long lines, and redact secrets |

## Feedback & Overlays

| Task & SPEC Range | Preferred Public Entry | When to Switch & What to Verify |
|---|---|---|
| [Persistent alerts & result states](../SPEC.md) §4.5 (`L1012–1040`) | `.kiln-notice`, `.kiln-result` (`--success`/`--warning`/`--danger`/`--info`/`--sm`) | Keep field errors next to inputs and severe persistent issues in Notice; use `.kiln-result` for completion or 403/404/503 screens |
| [Toasts & live updates](../SPEC.md) §4.5 (`L1042–1072`) | `KilnUI.toast.show`, `update`, `dismiss`, `clear` | Keep an in-page recovery path for errors, update the same toast `id` for long tasks, and prevent stale callbacks from reopening dismissed toasts |
| [Confirm, popconfirm, prompt, modal & lightbox](../SPEC.md) §4.5 (`L1074–1135` / `L1160–1167`) | `KilnUI.confirm`, `KilnUI.popconfirm`, `prompt`, `modal`, `lightbox` | Use centered confirm for destructive heavy actions, Popconfirm for inline row deletes, and Drawer for list-context inspection; `Escape` closes one layer at a time and restores focus |
| [Detail & context editing](../SPEC.md) §4.5 (`L1137–1158`) | `data-kiln-drawer-open`, `KilnUI.drawer.requestClose` | Move multi-group editing to a dedicated workbench; check record ID, unsaved guard, and list scroll position after close |
| [Inline help & rich popovers](../SPEC.md) §4.5 (`L1169–1194`) | `data-kiln-tooltip` (`data-kiln-tooltip-placement`), `.kiln-popover` | Short text hints use Tooltip (optional `top`/`bottom`/`left`/`right` placement with edge flip); interactive content uses Popover; never hide required instructions inside tooltips |
| [Global jump & command palette](../SPEC.md) §4.5 (`L1196–1220`) | `.kiln-command`, `data-kiln-command`, `KilnUI.command` | Supports `⌘K` / `Ctrl+K`, arrow selection, and `Escape` close with focus return |

## 43 Commonly Confused Variants

The first 39 items are public modifier classes paired with their base class; the last 4 are runtime-only outputs flagged here so you recognize them. Check the [full index](public.json) on demand for all other names. Verify behavior against real app flows as well as static build names.

| Task & SPEC Range | Exact Names | Usage & Counterexamples |
|---|---|---|
| [Avatars & badges (L781–824)](../SPEC.md) | `kiln-avatar--lg`, `kiln-avatar--square`, `kiln-badge--sm`, `kiln-badge--danger`, `kiln-badge--info`, `kiln-badge--warning` | Large avatar is `44px`; square fits brands. Badges express discrete semantics — never convey meaning by color alone |
| [Batch metrics (L1357–1363)](../SPEC.md) | `kiln-batch__metric--danger`, `kiln-batch__metric--success`, `kiln-batch__metric--warning` | Apply to individual metric items; failure counts must match real results |
| [Fields & rhythm (L84–101 / L418–457)](../SPEC.md) | `kiln-form-row--2-1`, `kiln-form-row--3`, `kiln-form-row--inline-action`, `kiln-stack--lg`, `kiln-stack--sm`, `kiln-cluster--end`, `kiln-split--sidebar-left` | Pick one row layout (`2:1`, 3-col, or trailing action); use `24px` for major groups and `8px` for tight pairs; check wrapping in narrow containers |
| [Cards & key-value (L656–695)](../SPEC.md) | `kiln-card__actions--nowrap`, `kiln-kv--stacked`, `kiln-summary-grid--3col`, `kiln-summary-grid--plain`, `kiln-summary-grid__item--span` | Only stop wrapping on short actions; stack KV pairs in narrow sidebars and span long values; never wrap plain summaries inside an extra card |
| [Detail drawers (L1137–1158)](../SPEC.md) | `kiln-drawer--sm` (`380px`), `kiln-drawer--md` (`540px`), `kiln-drawer--lg` (`640px`), `kiln-drawer__banner--warning` | Use `--warning` for the in-drawer alert banner; move multi-group complex editing to a workbench |
| [Logs (L1357–1363)](../SPEC.md) | `kiln-log__row--error`, `kiln-log__row--success`, `kiln-log__row--warning` | Mark each entry's level without exposing credentials or raw sensitive payloads |
| [Notices (L1012–1024)](../SPEC.md) | `kiln-notice--danger`, `kiln-notice--info`, `kiln-notice--success` | Pair persistent errors with recovery actions; reserve Toast for brief non-blocking confirmations |
| [Progress & skeletons (L913–936)](../SPEC.md) | `kiln-progress--danger`, `kiln-progress--warning`, `kiln-skeleton--circle`, `kiln-skeleton--pill`, `kiln-skeleton--text`, `kiln-skeleton--title`, `kiln-spinner--lg` | Danger and warning reflect real states; match skeletons to final layout; keep existing content visible on refreshes |
| [Statuses (L781–824)](../SPEC.md) | `kiln-status--danger`, `kiln-status--info`, `kiln-status--neutral` | Always pair dots with readable labels; never render unknown states as success |
| [Tables (L717–779)](../SPEC.md) | `kiln-table--fixed` | Pair with `<colgroup>` for fixed widths; use adaptive table modes for responsiveness instead of clipping buttons |
| [Toasts (L1042–1072)](../SPEC.md) | `kiln-toast--error`, `kiln-toast--loading`, `kiln-toast--success`, `kiln-toast--warning` | **Internal output — never hand-author**. Call `KilnUI.toast.show({ type, title })` and update pending jobs by returned ID |

## Capability Boundaries & Explicit Non-Goals

### Explicit Non-Goals (Do Not Force Kiln UI Here)

| Out-of-Scope Need | Why Excluded |
|---|---|
| Public marketing / storefront pages | Kiln UI targets light-baseline admin workspaces, not editorial hero layouts or consumer landing pages |
| Transactional / marketing email HTML | Email clients require table-based inline CSS and strip external stylesheets/JS |
| Data visualization charts | Use a dedicated library (e.g., ECharts, Chart.js) instead of hand-coding SVG/CSS charts |
| Rich-text, Markdown, or code editors | Use a specialized editor (e.g., TipTap, CodeMirror, Monaco) with a light surface matching `--kiln-*` |
| Drag-and-drop kanban, node graphs, or canvas editors | Only 1D list/gallery sorting (`data-kiln-gallery`, `.kiln-sortable-item`) is built in |
| Shadow DOM isolation | Overlays mount in `body > .kiln-portal`; Shadow DOM breaks portal scoping, focus return, and theme sync |

**Mandatory Escalation Path** — When a real requirement hits a non-goal or gap, follow this exact sequence:
1. **Pause and ask the user** before adding any third-party library or domain-specific CSS.
2. **Wrap in `.kiln-card`** (keep outer headers, actions, filters, and states on built-in Kiln UI components).
3. **Read 100% of colors, radii, borders, and spacing from `--kiln-*` tokens** (zero hardcoded hex colors, zero external UI frameworks).
4. **Register every private CSS rule in `.kiln/private-styles.json`** per the [feedback & private-styles workflow](feedback.md) (`kind: "domain"` or time-boxed `"temporary"`).

### Runtime, Table & Version Boundaries

- **Dynamic mounting** — Check [SPEC §5 (L1447–1673)](../SPEC.md) and the [bundled script](../../dist/js/kiln-ui.js) for `KilnUI.configure`, `getI18n`, `init`, `destroy`, `syncTheme`, `command`, `loading`, `aiStage`, `aiStream`, `watermark`, `countUp`, `forms.isDirty`, and `forms.markClean`. Verify listener and portal cleanup after partial DOM swaps; never depend on internal nodes or private events.
- **Tables** — Use `data-kiln-table="adaptive"` for [management tables (SPEC L717–779)](../SPEC.md), `data-kiln-table="compare"` for sticky first-column comparisons, and `data-density="compact"` for short embedded tables. Never invent attributes, duplicate mobile tables, write custom responsive table CSS, or hide primary actions. Track container width, sorting, selected IDs, drafts, and focus.
- **Version & public scope** — Check `assets/kiln-ui/manifest.json` (`version` and `buildId`, or run `kiln-ui check`) before integrating; legacy 1.3.0 lacks a manifest and must be upgraded before calling 2.0+ APIs. Demo mock routing, WP simulator shell, timer-based fake success toasts, and runtime-generated internals are never public components.
