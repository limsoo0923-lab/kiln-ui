# Choose Kiln UI by Task

[AI Entrypoint](../../AGENTS.md) · [Component Spec & API](../SPEC.md) · [Dual-Host Integration](../INTEGRATION.md)

Applies to **2.1.0**. The 31 topics below map business intent to the exact [SPEC](../SPEC.md) line ranges so you can slice-read only what you need (never ingest `index.html` whole when writing code). In the [public index](public.json), `classes` are public classes, `wpOnly` are WordPress-only adapter classes, and `internal` are runtime-generated nodes you must never hand-author (check `public.json` only when static audit flags an unknown name). Icons must come from the symbols in the [bundled SVG](../../dist/icons/kiln-ui.svg).

## Choose Page Skeleton & Host First

| Intent | Default Combination (12 Store Admin Templates) | Signals to Switch |
|---|---|---|
| Scan overall status & exceptions | Stat cards, task lists, empty queues, and ledger rows in [Dashboard](../templates/dashboard.html) and [Finance](../templates/finance.html) | Move heavy filtering or bulk actions to a list page; never add fake shortcut buttons to empty queues |
| Find & process a batch of records | Status tabs, filters, adaptive table, and bulk bar in [Orders](../templates/list-page.html), [Products](../templates/products.html), and [Refunds](../templates/refunds.html) | Move single-record inspection to a drawer; avoid duplicating the same primary action across overview, list, and drawer |
| Track workflow, before/after diff & drawers | Stepper, diff, timeline, drawer, and print modal in [Order Detail](../templates/detail-drawer.html) | Use inline editing for a single low-risk field; use a modal for short decisions and a workbench for multi-group editing with preview |
| Edit config while viewing live preview | `.kiln-workbench` + `data-kiln-workbench` ([SPEC L192–226](../SPEC.md)) in [Product Workbench](../templates/workbench.html) and [Marketing](../templates/marketing.html) | Keep single-note edits in a drawer; preserve the same draft when toggling preview on mobile and keep a single Save action in the editor bar |
| Edit multi-group system settings | Vertical pill tabs, repeater rows, and sticky save bar in [Settings](../templates/settings-page.html) or [Categories & Inventory](../templates/categories.html) | Use `.kiln-shell--narrow` for simple forms; never stack a sticky save bar beneath an editor bar that already has Save |
| Compare plan quotas or role permissions | Sticky first-column `data-kiln-table="compare"` matrix in [Customers & VIP Compare](../templates/compare.html) | Switch to `adaptive` management tables for row-by-row CRUD |
| Build a standalone Web Admin shell | [App Shell (SPEC L140–188)](../SPEC.md) (`.kiln-app`) with collapsible sidebar, breadcrumb bar, and mobile drawer menu | Reuse existing Web Admin shells by wrapping only the content area in `.kiln-admin`; reuse native menus in WordPress |
| Standalone sign-in & 403 / 404 / 503 | [Staff & Entry States](../templates/entry-states.html) and `.kiln-entry` in [Entry (SPEC L228–254)](../SPEC.md) | Standalone Web Admin only; use inline Notice for partial request failures and keep host login in WordPress |

Reuse existing shells on the Web and native menus in WordPress. Never nest a second `<form>` inside a metabox. The adapter owns top bar offset and canvas background, components own internal behavior, and your app owns permissions, data, routing, and async results. Check accessible names, Tab order, visible focus, reduced motion, and touch reach on every interaction.

## Layout, Navigation & Actions

| Task & SPEC Range | Preferred Public Entry | When to Switch & What to Verify |
|---|---|---|
| [Colors, spacing, type](../SPEC.md) §2 (`L70–101`) | `--kiln-*` tokens, `.kiln-stack`, `.kiln-cluster` (`--end`), `.kiln-split` (`--sidebar-left`), `.kiln-divider`, `.kiln-kicker`, `.kiln-text-*` | Never write custom spacing when layout helpers fit; scope brand overrides to your root and verify portal theme sync |
| [Action icons](../SPEC.md) §3 (`L103–132`) | `.kiln-icon` & bundled SVG allowlist | If no matching icon exists, keep text visible; icon-only buttons require accessible labels |
| [Titles, breadcrumbs, width](../SPEC.md) §2, 4.1 (`L84–101` / `L256–304`) | `.kiln-shell`, `.kiln-page-header`, `.kiln-breadcrumb`, `.kiln-editor-bar` | A page header is not a full app shell; keep one page `h1` and verify sticky height stays compact |
| [Steps & wizards](../SPEC.md) §4.1 (`L306–323`) | `.kiln-stepper` (`--compact` / `--vertical`), `.kiln-stepper__btn`, `.kiln-stepper__desc` | Use only for ordered steps; add `--compact` for short flows and `--vertical` for drawers or annotated approvals; use `is-warning` / `is-error` for exceptions; app owns validation and back-step state |
| [Switch content regions](../SPEC.md) §4.1 (`L325–350`) | `.kiln-tabs` & `data-kiln-tabs` | Use `.kiln-card__tabs` to filter one table; keep arrow keys working and reveal panels containing validation errors |
| [Advanced options & disclosures](../SPEC.md) §4.1 (`L352–363`) | `.kiln-disclosure`, `.kiln-disclosure-group` | Never hide required validation errors inside collapsed sections; verify expanded state and keyboard toggle |
| [Submit, cancel, destructive](../SPEC.md) §4.2 (`L367–382`) | `.kiln-btn`, `.kiln-btn-group` | Use links for navigation; allow one primary button per action area, set explicit `type`, and guard against double clicks while busy |
| [Overflow & row menus](../SPEC.md) §4.2 (`L384–398`) | `.kiln-dropdown` & `data-kiln-dropdown` | Use Listbox for form value selection; `Escape` restores trigger focus and primary actions never rely on hover |
| [Sticky top / bottom](../SPEC.md) §4.7 (`L1299–1306`) | `.kiln-affix` (`--bottom`) | Automatically clears `--kiln-host-top` (standalone header and WP `#wpadminbar`); override to `0px` inside local scroll containers |
| [Featured card beam](../SPEC.md) §4.7 (`L1308–1317`) | `.kiln-border-beam` (`--dual` / `--subtle`) | Decorative only — never replace focus rings or error borders; limit to 1–2 per screen; hidden under reduced motion |
| [AI thinking, streaming & page reveal](../SPEC.md) §4.7 (`L1319–1345`) | `.kiln-ai-shimmer`, `.kiln-ai-thought`, `.kiln-ai-flash`, `.kiln-ai-cursor` (`--dot`), `.kiln-ai-reveal`, `.kiln-ai-stream`, `KilnUI.aiStream`, `KilnUI.aiStage.mount` | Light accents use border beam or dot caret; reasoning accordions use `.kiln-ai-thought`, rewrite glows use `.kiln-ai-flash`, SSE prose uses `KilnUI.aiStream()`, and full-page generation uses `aiStage` (default `light` with fallback) |
| [Tamper-resistant watermark](../SPEC.md) §4.7 (`L1347–1356`) | `data-kiln-watermark`, `KilnUI.watermark.mount` | Tiles across financial or confidential panels via Canvas (SVG fallback) with `MutationObserver` recovery |

## Inputs & Configuration

| Task & SPEC Range | Preferred Public Entry | When to Switch & What to Verify |
|---|---|---|
| [Search, notes, errors & AI assist](../SPEC.md) §4.3 (`L402–441` / `L501–546`) | `.kiln-search`, `.kiln-input`, `.kiln-textarea` (`--mono`), `.kiln-ai-field` | Use textarea for long notes; attach `data-kiln-ai-field` for AI polish/translate (loading state + undo); link errors to fields and retain input on failure |
| [Secret toggle & copy](../SPEC.md) §4.3 (`L443–458`) | `.kiln-secret`, `.kiln-copyable`, `KilnUI.copy` | Show copy failure feedback; never leak secrets into screenshots, logs, or toasts |
| [Fixed single select](../SPEC.md) §4.3 (`L460–470`) | `.kiln-select` (`--sm`) & `data-kiln-listbox` | Switch to Combobox when lists are long or need search; verify keyboard, disabled items, and submitted value |
| [Searchable single / multi select](../SPEC.md) §4.6 (`L1278–1287`) | `data-kiln-combobox` | Use Tag Input for freeform keywords; check clear, empty match, and native sync; app owns remote search |
| [Toggles, radios, checkboxes](../SPEC.md) §4.3 (`L472–499`) | `.kiln-switch`, `.kiln-radio`, `.kiln-checkbox`, `.kiln-choice-cards` | Switches are independent booleans; radios are mutually exclusive policies; verify unchecked values, labels, and readonly state |
| [Small exclusive view switch](../SPEC.md) §4.3 (`L548–555`) | `.kiln-segmented` & `data-kiln-segmented` | Switch to a dropdown if labels grow long; keep selected state clear and reachable on narrow screens |
| [Dropzone, date range, stepper number, slider](../SPEC.md) §4.3 (`L557–597`) | `.kiln-dropzone`, `.kiln-date-range` (`--sm`), `.kiln-number` (`--sm`), `.kiln-slider` | App owns uploads and validation; use `.kiln-number` for inventory/order (floating-point safe) and `.kiln-slider` for continuous thresholds/quality |
| [Verification code (OTP)](../SPEC.md) §4.3 (`L599–617`) | `.kiln-otp` (`--sm`), `.kiln-otp__cell`, `.kiln-otp__sep`, `data-kiln-otp` | Requires `input[type="hidden"][data-kiln-otp-value]`; supports `numeric` / `alphanumeric`, auto-advance, SMS autofill, and paste cleanup; toggle `is-loading` / `is-valid` / `is-invalid` |
| [Keywords & exclusions](../SPEC.md) §4.6 (`L1174–1182`) | `.kiln-tag-input` & `data-kiln-tag-input` | Prefer Combobox for fixed vocabularies; verify duplicates, keyboard delete, inline undo, and submitted value |
| [Repeatable rules & mappings](../SPEC.md) §4.6 (`L1184–1209`) | `.kiln-repeater` & `data-kiln-repeater` | Skip repeaters for single fixed groups; check min/max rows, focus after removal, and serialized indices |
| [Media, color, gallery & phone preview](../SPEC.md) §4.6 (`L1211–1249` / `L1271–1276`) | `.kiln-media-picker` (`--square`/`--checker`/`--avatar`/`--cover`), `.kiln-color`, `.kiln-gallery-grid[data-kiln-gallery]`, `.kiln-phone` | Default row for metaboxes, `--checker` for transparent logos, `--cover` for 16:9 heroes, `data-kiln-gallery` for drag sort; WP uses `wp.media` and Web listens for `kiln:media-pick` |
| [Unsaved guard & SERP preview](../SPEC.md) §4.6 (`L1156–1172` / `L1251–1269`) | `data-kiln-unsaved-guard`, `.kiln-save-bar`, `.kiln-serp`, `.kiln-meter` | Unsaved guard works standalone; SERP preview is SEO-only; refresh baseline after save and preserve drafts on cancel |

## Data & Status

| Task & SPEC Range | Preferred Public Entry | When to Switch & What to Verify |
|---|---|---|
| [Grouping, summary, card tabs & list](../SPEC.md) §4.4 (`L621–660`) | `.kiln-card`, `.kiln-kv`, `.kiln-summary-grid`, `.kiln-card__tabs`, `.kiln-card-list`, `.kiln-meta-list` | Use `.kiln-kv` for simple pairs, `.kiln-card__tabs` for single-table status filters, `.kiln-card-list` for task lists (never wrap inside `.kiln-card__body`), and `.kiln-meta-list` for footer metadata |
| [KPIs & headline numbers](../SPEC.md) §4.4 (`L662–676`) | `.kiln-stat-grid`, `.kiln-stat` | Use tables for row-by-row comparison; make scope, units, and timeframe explicit; never display unknown values as zero |
| [Tables, selection, paging & quiet edits](../SPEC.md) §4.4 (`L680–742` / `L901–904`) | `.kiln-table`, `data-kiln-table-select`, `.kiln-bulk-bar`, `.kiln-pagination`, `.kiln-quiet-group` | Never run client sort on server-paginated tables; use `.kiln-quiet-group` for quiet inline price/stock edits; track selection by row ID and test rapid toggling and narrow widths |
| [Badges, indicators, avatars & images](../SPEC.md) §4.4 (`L744–785`) | `.kiln-badge` (`--sm`), `.kiln-indicator`, `.kiln-status`, `.kiln-tag`, `.kiln-avatar` (`-group`), `.kiln-image` | Use `.kiln-indicator` for corner dots/counts and `.kiln-badge` for semantic text; broken images fall back via `data-kiln-fallback` or `.is-error` |
| [Boot screen, fetch, refresh & batch](../SPEC.md) §4.4, 4.6 (`L787–899` / `L1289–1295`) | `.kiln-loading-screen` (`--backdrop`/`--contained`/`__brand--card`), `KilnUI.loading`, `.kiln-skeleton` (`-media`/`-stack`), `.kiln-loading-overlay`, `.kiln-progress`, `.kiln-batch` | Use `.kiln-loading-screen` or `KilnUI.loading` for cold boot/switches (`configure({ brand })` first), `--contained` for embedded/WP, `__brand--card` for light logos, skeletons for initial layout fetches, and overlays for refreshes; never fake percentages or hide retryable partial failures |
| [History, empty states & code blocks](../SPEC.md) §4.4 (`L906–941`) | `.kiln-timeline`, `.kiln-empty`, `.kiln-code-block` | Offer Reset for zero filter matches and only real actions for empty data; `.kiln-code-block` is self-framed — never wrap it in a card |
| [Diffs & audit logs](../SPEC.md) §4.6 (`L1289–1295`) | `.kiln-diff`, `.kiln-log` | Use key-value or tables for simple pairs; keep before/after labels clear, wrap long lines, and redact secrets |

## Feedback & Overlays

| Task & SPEC Range | Preferred Public Entry | When to Switch & What to Verify |
|---|---|---|
| [Persistent alerts & result states](../SPEC.md) §4.5 (`L945–973`) | `.kiln-notice`, `.kiln-result` (`--success`/`--warning`/`--danger`/`--info`/`--sm`) | Keep field errors next to inputs and severe persistent issues in Notice; use `.kiln-result` for completion or 403/404/503 screens |
| [Toasts & live updates](../SPEC.md) §4.5 (`L975–1005`) | `KilnUI.toast.show`, `update`, `dismiss`, `clear` | Keep an in-page recovery path for errors, update the same toast `id` for long tasks, and prevent stale callbacks from reopening dismissed toasts |
| [Confirm, popconfirm, prompt, modal & lightbox](../SPEC.md) §4.5 (`L1007–1068` / `L1093–1100`) | `KilnUI.confirm`, `KilnUI.popconfirm`, `prompt`, `modal`, `lightbox` | Use centered confirm for destructive heavy actions, Popconfirm for inline row deletes, and Drawer for list-context inspection; `Escape` closes one layer at a time and restores focus |
| [Detail & context editing](../SPEC.md) §4.5 (`L1070–1091`) | `data-kiln-drawer-open`, `KilnUI.drawer.requestClose` | Move multi-group editing to a dedicated workbench; check record ID, unsaved guard, and list scroll position after close |
| [Inline help & rich popovers](../SPEC.md) §4.5 (`L1102–1114`) | `data-kiln-tooltip`, `.kiln-popover` | Short text hints use Tooltip; interactive content uses Popover; never hide required instructions inside tooltips |
| [Global jump & command palette](../SPEC.md) §4.5 (`L1128–1152`) | `.kiln-command`, `data-kiln-command`, `KilnUI.command` | Supports `⌘K` / `Ctrl+K`, arrow selection, and `Escape` close with focus return |

## 43 Commonly Confused Variants

The first 39 items are public modifier classes paired with their base class; the last 4 are runtime-only outputs flagged here so you recognize them. Check the [full index](public.json) on demand for all other names. Verify behavior against real app flows as well as static build names.

| Task & SPEC Range | Exact Names | Usage & Counterexamples |
|---|---|---|
| [Avatars & badges (L744–785)](../SPEC.md) | `kiln-avatar--lg`, `kiln-avatar--square`, `kiln-badge--sm`, `kiln-badge--danger`, `kiln-badge--info`, `kiln-badge--warning` | Large avatar is `44px`; square fits brands. Badges express discrete semantics — never convey meaning by color alone |
| [Batch metrics (L1289–1295)](../SPEC.md) | `kiln-batch__metric--danger`, `kiln-batch__metric--success`, `kiln-batch__metric--warning` | Apply to individual metric items; failure counts must match real results |
| [Fields & rhythm (L84–101 / L402–441)](../SPEC.md) | `kiln-form-row--2-1`, `kiln-form-row--3`, `kiln-form-row--inline-action`, `kiln-stack--lg`, `kiln-stack--sm`, `kiln-cluster--end`, `kiln-split--sidebar-left` | Pick one row layout (`2:1`, 3-col, or trailing action); use `24px` for major groups and `8px` for tight pairs; check wrapping in narrow containers |
| [Cards & key-value (L621–660)](../SPEC.md) | `kiln-card__actions--nowrap`, `kiln-kv--stacked`, `kiln-summary-grid--3col`, `kiln-summary-grid--plain`, `kiln-summary-grid__item--span` | Only stop wrapping on short actions; stack KV pairs in narrow sidebars and span long values; never wrap plain summaries inside an extra card |
| [Detail drawers (L1070–1091)](../SPEC.md) | `kiln-drawer--sm` (`380px`), `kiln-drawer--md` (`540px`), `kiln-drawer--lg` (`640px`), `kiln-drawer__banner--warning` | Use `--warning` for the in-drawer alert banner; move multi-group complex editing to a workbench |
| [Logs (L1289–1295)](../SPEC.md) | `kiln-log__row--error`, `kiln-log__row--success`, `kiln-log__row--warning` | Mark each entry's level without exposing credentials or raw sensitive payloads |
| [Notices (L945–973)](../SPEC.md) | `kiln-notice--danger`, `kiln-notice--info`, `kiln-notice--success` | Pair persistent errors with recovery actions; reserve Toast for brief non-blocking confirmations |
| [Progress & skeletons (L876–899)](../SPEC.md) | `kiln-progress--danger`, `kiln-progress--warning`, `kiln-skeleton--circle`, `kiln-skeleton--pill`, `kiln-skeleton--text`, `kiln-skeleton--title`, `kiln-spinner--lg` | Danger and warning reflect real states; match skeletons to final layout; keep existing content visible on refreshes |
| [Statuses (L744–785)](../SPEC.md) | `kiln-status--danger`, `kiln-status--info`, `kiln-status--neutral` | Always pair dots with readable labels; never render unknown states as success |
| [Tables (L680–742)](../SPEC.md) | `kiln-table--fixed` | Pair with `<colgroup>` for fixed widths; use adaptive table modes for responsiveness instead of clipping buttons |
| [Toasts (L975–1005)](../SPEC.md) | `kiln-toast--error`, `kiln-toast--loading`, `kiln-toast--success`, `kiln-toast--warning` | **Internal output — never hand-author**. Call `KilnUI.toast.show({ type, title })` and update pending jobs by returned ID |

## Capability Boundaries & Follow-Ups

- **Dynamic mounting** — Check [SPEC §5 (L1358–1574)](../SPEC.md) and the [bundled script](../../dist/js/kiln-ui.js) for `KilnUI.configure`, `getI18n`, `init`, `destroy`, `syncTheme`, `command`, `loading`, `aiStage`, `aiStream`, `watermark`, `forms.isDirty`, and `forms.markClean`. Verify listener and portal cleanup after partial DOM swaps; never depend on internal nodes or private events.
- **Tables** — Management tables fold low-priority columns first, then stack; reports scroll horizontally with a sticky first column; embedded short tables use compact density. Use `data-kiln-table="adaptive"` for [management tables (SPEC L680–742)](../SPEC.md), `data-kiln-table="compare"` for comparisons, and `data-density="compact"` for short tables. Never invent attributes, write duplicate mobile tables, add custom responsive table CSS, or hide primary actions. Track container width, sorting, selected IDs, drafts, and focus.
- **Version check** — Check `dist/manifest.json` (`version` and `buildId`) before integrating. Legacy 1.3.0 has no manifest; do not call 2.0+ APIs until upgraded.
- **Public scope** — Demo mock routing, WP simulator shell, timer-based fake success toasts, and runtime-generated internals are not public components. Use `.kiln-date-range` + `data-kiln-date-range` (or two native date inputs) for date ranges, and log new component gaps via the [feedback workflow](feedback.md).
