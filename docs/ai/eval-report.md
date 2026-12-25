# Kiln UI AI Agent Evaluation Report (v2.1.0)

[AI Entry Point](../../AGENTS.md) · [Static Audit Reference](audit.md) · [Component Registry](registry.md) · [Public Contract](public.json)

> Raw evaluation record: `.scratch/ai-eval-run/report.json` (generated `2026-12-25`).

## Scope & Methodology

This report documents deterministic regression checks and a 3-scenario single-agent blind-write evaluation against **Kiln UI v2.1.0** (`buildId`: `59afa9ed9e2b37892cc02f2e90a0494071f6c06b351f808f191fa4c4ad5ffbc7`):

- **CLI & tooling tested**: `init`, `template`, `spec`, `audit`, and `verify` (zero-dependency Node.js 18+ ESM).
- **Real-browser verifier**: `ego-browser` v2.3.1 (Chromium) serving the blind-written Case A output over a temporary `127.0.0.1` Python HTTP server.
- **Test boundary**: This is a **deterministic regression matrix plus a 3-case single-agent blind-write smoke evaluation**. It is **not** a cross-vendor or multi-model leaderboard.
- **Repo baseline**: Verified alongside Phase 2 commits for template/verify upgrades (`75fdcb6`), deterministic autofix (`43801bc`), and modern framework examples (`667da11`).

## Official Template & Framework Matrix

| Target Set | Count | `audit --strict` | `verify --strict` | Key Notes |
| --- | --- | --- | --- | --- |
| Official template source files (`docs/templates/*.html`) | 12 / 12 | `static-pass` | `pass` **100/100** | `workbench.html` moved `.kiln-serp` out of `.kiln-card`; the legacy `kiln-serp` exemption in `audit-plugin.mjs` has been removed. |
| `lookupTemplate` extracted skeletons (`12 × web/wp`) | 24 / 24 | `static-pass` | `pass` **100/100** | Verified for both `--host web` and `--host wp` shells. |
| PHP integration examples (`orders.php`, `log-settings.php`, `kiln-example.php`) | 3 / 3 | — (verify target) | `pass` **100/100** | Dynamic PHP/template `for`/`id` equality fix resolved false positives on `orders.php` and `log-settings.php`. |
| Modern framework official examples | 3 / 3 | `static-pass` | `pass` **100/100** | See breakdown below. |

Modern framework example breakdown (all `0` errors, `0` warnings, `0` gaps; CLI `--strict --lang zh` 3/3 exit `0`):

- [`docs/examples/react-orders.tsx`](../examples/react-orders.tsx) (460 lines): paired `KilnUI.init`/`destroy` in `useEffect`, `.kiln-card__tabs`, `data-kiln-table="adaptive"`, dynamic `style={{ width: \`${order.progressPct}%\` }}` accepted without `inline-layout-style`, stable outer `.kiln-drawer`, and `KilnUI.confirm({ danger: true })`.
- [`docs/examples/vue-products.vue`](../examples/vue-products.vue) (240 lines): `<script setup lang="ts">`, `onMounted`/`onBeforeUnmount` lifecycle pair, `data-kiln-listbox`, `.kiln-switch`, `[data-kiln-tag-input]` with hidden value input, and a 4-line `<style scoped>` block using only `--kiln-*` tokens.
- [`docs/examples/svelte-settings.svelte`](../examples/svelte-settings.svelte) (222 lines): `<script lang="ts">`, `onMount`/`onDestroy` lifecycle pair, `.kiln-shell--narrow`, `form[data-kiln-unsaved-guard]` with `.kiln-save-bar` and `KilnUI.forms.markClean(formEl)`, and 7/7 controls associated via `<label for="...">`.

Zero-dependency unit checks accompanying Phase 2 also passed: `tests/verify-runtime.test.mjs` + `tests/ts-contract.test.mjs` (**14/14 pass**), and `tests/audit-plugin.test.mjs` (**18/19 pass** pre-merge against un-upgraded `workbench.html`; **19/19** once `75fdcb6` and `43801bc` are combined), plus `tests/ai-integration.test.mjs` + `tests/ai-eval.test.mjs` (**21/21 pass**).

## Live Blind-Write Eval (3 Real Cases)

| Case | Host & Files | 1st-Draft `audit --strict` (`--lang zh` default) | 1st-Draft `verify --strict` (`--lang en` default) | Findings Hit | Self-Heal Rounds | Final Status & Score |
| --- | --- | --- | --- | --- | --- | --- |
| **A** `case-a-web` | `web` (`index.html`, `app.js`) | `static-pass` (exit `0`, 2 files) | `pass` **100/100** (exit `0`, 1 file) | None statically; real browser caught silent `KilnUI.toast.show(msg, { type })` misuse (see Rough Edges #1) | 0 | `static-pass` / **100/100** |
| **B** `case-b-react` | `web` (`coupons.tsx`) | `static-pass` (exit `0`, 1 file) | `pass` **100/100** (exit `0`, 1 file) | None statically (`style={{ width: \`${pct}%\` }}` passed); same `toast.show(msg, { type })` misuse in `handleCreate` | 0 | `static-pass` / **100/100** |
| **C** `case-c-wp` | `wp` (`sync-admin.php`, `includes/KilnAssets.php`, prefix `sync_demo`) | `static-pass` (exit `0`, 2 files) | `warn` **95/100** (exit `1`, 2 files) | `form-control-no-label` at `sync-admin.php:86` | 1 | `static-pass` / **100/100** (exit `0`) |

- **Case A manual notes emitted by `audit`**: baseline runtime check reminder, plus 2 `app.js` notes for dynamic classes/styles/injected content and template expressions/dynamic attributes.
- **Case C self-heal edit**: changed `<span class="kiln-label">` to `<label class="kiln-label" for="sync-api-key">` at `sync-admin.php:84`; re-running both strict gates produced `static-pass` and `pass` **100/100** (exit `0`).

## Real Chromium Verification (Case A via Ego Lite)

Verified `case-a-web/index.html` using `ego-browser` (v2.3.1, Chromium) via a temporary `python3 http.server` on `127.0.0.1` (TaskSpace `kiln-ui-case-a-eval` closed via `finish({ keep: [] })`, server stopped, port released).

| Check | Measured Result |
| --- | --- |
| Desktop viewport (`1280×800`) | `scrollWidth: 1265`, `clientWidth: 1265` — **zero horizontal overflow**; `KilnUI` v`2.1.0` loaded |
| Mobile viewport (`390×844`) | `scrollWidth: 390`, `clientWidth: 390` — **zero horizontal overflow** (`6` rows) |
| Console / JS runtime errors | `0` console errors, `0` page runtime errors |
| Network 404s | `0` app asset 404s; `1` browser default `/favicon.ico` 404 |
| SVG sprite | `kiln-ui.svg` returned HTTP `200` (`42420` bytes transfer size) |
| `svg.kiln-icon` elements | `6` total — `4` rendered with width/height `> 0`; `2` (`kiln-ui.svg#x`, `kiln-ui.svg#circle-check`) inside `[hidden]` containers |
| Tab switch | Clicked `.kiln-card__tab[data-value="pending"]` → `activeTabValue: "pending"`, `aria-selected="true"`, rows `6 → 2` |
| Bulk action bar | Checked first row → `hidden: false`, count text `"1"` |
| Refresh overlay | During refresh: `aria-busy="true"`, overlay visible (`hidden: false`), table `inert: true`; after: `aria-busy="false"`, overlay `hidden: true` |
| Toast receipt | **Not rendered** (`toastRendered: false`) — root cause: `app.js` called `KilnUI.toast.show(msg, { type })` instead of `KilnUI.toast.show({ type, title })`; dropped silently without throwing |
| Danger confirm modal | Opened with title `驳回售后单 RF-20260401？` and danger button present |
| Detail drawer & `Escape` focus | Trigger `RF-20260401` mounted drawer in `body > .kiln-portal` (`display: flex`, `visibility: visible`, `aria-hidden="false"`, `inert: false`, panel `540×800` at `x: 740, y: 0`); `Escape` set `aria-hidden="true"`, `inert: true`, and returned focus to trigger button |

## Known Rough Edges & Open Boundaries

1. **Toast API static blind spot & silent runtime drop**: Neither `audit` nor `verify` validates `KilnUI.toast.show(...)` argument shape. Calling `KilnUI.toast.show(message, { type })` instead of `KilnUI.toast.show({ type, title, message })` emits no JS error and renders no `.kiln-toast` (hit both Case A and Case B).
2. **Inconsistent CLI default `--lang`**: When `--lang` is omitted, `kiln-ui audit --json` defaults to `"lang": "zh"`, whereas `kiln-ui verify --json` defaults to `"lang": "en"`.
3. **`spec "secret"` snippet missing `<label>`**: `kiln-ui spec "secret"` shows `<div class="kiln-secret"><input ...>` without an accompanying `<label for="...">`, nudging blind agents toward `<span class="kiln-label">` and triggering `form-control-no-label` (Case C, `sync-admin.php:86`).
4. **Demo remnants in `template --skeleton-only`**: `refunds`, `marketing`, and `settings-page` skeletons still retain demo brand copy (`岚物生活商城`), dead cross-page links (`dashboard.html`, `finance.html`, `entry-states.html#503`), and truncated subtitles ending in `…`.
5. **`verify` skips standalone `.js` files**: In Case A, `audit` scanned 2 files (`index.html`, `app.js`), while `verify` scanned only 1 file (`index.html`).
6. **External & environment boundaries**:
   - The unscoped `kiln-ui` package name on npm is already occupied (`0.4.0`), so future npm publishing requires a scoped name (e.g., `@limsoo/kiln-ui`).
   - `tsc` is not installed in the local test environment; TypeScript declarations (`types/kiln-ui.d.ts`) are currently validated by zero-dependency contract checks in `tests/ts-contract.test.mjs` rather than full compiler checking.

## Post-Eval Resolution (Top 5 Rough Edges Closed)

The historical measurements above are preserved verbatim from the original v2.1.0 blind-write run. Following that evaluation, all 5 internal rough edges were fixed and locked with regression tests (keeping version `2.2.0` unchanged):

1. **Toast string shorthand + static check**: `KilnUI.toast.show(title, opts?)` and `KilnUI.toast.update(id, title, opts?)` now normalize string titles alongside object options (and safely return `null` on invalid inputs), matched in `types/kiln-ui.d.ts` and `docs/SPEC.md` §5. `verify-runtime` also adds `invalid-toast-call` (`warn`) to catch empty or obviously non-object/non-string first arguments. Regression-locked in `tests/kiln-ui.test.mjs`, `tests/verify-runtime.test.mjs`, and `tests/ts-contract.test.mjs`.
2. **Unified default `--lang en` + `KILN_LANG`**: `audit`, `verify`, and MCP `kiln_audit` / `kiln_verify` now consistently default to `'en'`, resolving precedence as `--lang` / `options.lang` > `KILN_LANG=en|zh` > `'en'`. Regression-locked in `tests/audit-plugin.test.mjs`, `tests/verify-runtime.test.mjs`, and `tests/ai-integration.test.mjs`.
3. **`spec "secret"` accessible label markup**: `docs/SPEC.md` §4.3 now wraps `.kiln-secret` in `<div class="kiln-field">` with a paired `<label class="kiln-label" for="api-key">` and `id="api-key"`, so copied snippets pass `verify` at `100/100` without triggering `form-control-no-label`.
4. **Sanitized `template --skeleton-only` outputs**: `scripts/template-lookup.mjs` replaces demo brand/domain/prefix strings (`岚物生活商城`, `岚物商城`, `岚物`, `shop.looma.example`, `looma-store.example`, `looma.example`, `looma-`) with neutral placeholders (`Acme Store` / `Acme` / `store.example.com` / `example.com` / `acme-`), rewrites cross-page template `.html` links to hash anchors, and protects short subtitles/descriptions (`.kiln-page-sub`, `.kiln-subtitle`, `.kiln-card__desc`, `.kiln-hint`) while trimming only plain prose `>120` chars on sentence/word boundaries. Regression-locked across all 48 outputs (12 templates × `web`/`wp` × full/`skeletonOnly`) in `tests/audit-plugin.test.mjs` / `tests/ai-integration.test.mjs`.
5. **Standalone script scanning in `verify-runtime`**: `scripts/verify-runtime.mjs` now scans `.js`, `.mjs`, `.cjs`, and `.ts` files (skipping `assets/kiln-ui/` and `kiln-ui(-wp)?(.min)?.js` library bundles) for `native-dialog-in-script`, `invalid-toast-call`, `cross-origin-sprite`, and cross-file `modal.open` / `drawer.open` targets. Regression-locked in `tests/verify-runtime.test.mjs`.

Additionally, `docs/ai/eval-report.md` is now included in `npm pack` (`package.json` `files`) and offline kit verification (`scripts/pack-ai.mjs` / `kit.json`).

**Open external boundaries (unchanged)**:

- The unscoped `kiln-ui` npm package name remains occupied (`0.4.0`), so npm publishing still requires a scoped package name (e.g., `@limsoo/kiln-ui`).
- This document remains a deterministic regression matrix plus a single-agent 3-case blind-write evaluation rather than a cross-vendor, multi-model public benchmark.

## Cross-Vendor Multi-Model Benchmark (v2.2.0: Claude vs OpenAI Codex vs Google Gemini)

> Raw evaluation record: `.scratch/multi-model-eval/judge-report.json` (evaluated `2026-12-25T10:26:43.712Z` against Kiln UI `v2.2.0`, `repoClean: true`).

### Benchmark Protocol

- **Standard 3-Task Benchmark v2.2**: Every vendor completed the same 3 tasks in isolated sandboxes under `.scratch/multi-model-eval/<vendor>/`:
  1. `web-orders` — Standalone Web Admin orders page (`index.html`, `app.js`) with tabs, adaptive table, drawer, toast, and confirm flows.
  2. `react-coupons` — React/TypeScript coupons view (`coupons.tsx`).
  3. `wp-sync` — WordPress plugin sync settings screen (`sync-admin.php`, `includes/KilnAssets.php`).
- **Allowed context**: Agents read `AGENTS.md` and used the `kiln-ui` CLI (`init`, `spec`, `template`, `audit`, `verify`) without modifying the Kiln UI repo.
- **Locked first-draft evidence**: Raw first-draft `audit` and `verify` JSON outputs (`first-*.json`) were preserved verbatim before any edits.
- **Self-heal cap**: Up to 3 self-heal rounds were permitted. None of the 3 vendors used `--fix` (`usedAutoFix: false` on all 9 task runs).
- **Independent adjudication**: A separate judge re-ran strict `audit` and `verify` on all 9 final outputs, cross-checked every `kiln-*` token against the compiled stylesheets, and verified all 3 vendors' `web-orders` pages in real Chromium via Ego Lite (`ego-browser`).

### Model Roster & Verified Results

| Vendor | Model | First-Pass Both (`audit` + `verify`) | First-Draft Rules Hit | `--fix` / Heal Rounds (Avg.) | Final Independent Re-Run | Reported Tokens |
| --- | --- | --- | --- | --- | --- | --- |
| **Anthropic** | `Claude Sonnet 5.5 (High)` | `1/3` (`33.3%`) | `react-coupons`: `audit:error:native-dialog` (`coupons.tsx:27`)<br>`wp-sync`: `audit:error:unknown-kiln-class` (`.kiln-switch__track`, `sync-admin.php:180`) | No / `2` (`0.67`) | `3/3` (`static-pass`, `0E/0W`, `100/100`) | N/A |
| **Google** | `Gemini Helium (High)` | `3/3` (`100%`) | None flagged by CLI *(self-review caught `kiln-status--primary` in `app.js`)* | No / `1` (`0.33`, manual fix on `web-orders`) | `3/3` (`static-pass`, `0E/0W`, `100/100`) | N/A |
| **OpenAI** | `gpt-6.2-sol` (`codex-cli 0.177.4`, reasoning `ultra`, sandbox `workspace-write`) | `2/3` (`66.7%`) | `wp-sync`: `audit:error:unknown-kiln-class` (`.kiln-help`, `sync-admin.php:84`) | No / `1` (`0.33`) | `3/3` (`static-pass`, `0E/0W`, `100/100`) | `126,313` |
| **Combined** | **3 vendors × 3 tasks = 9 runs** | **`6/9` (`66.7%`)** | 3 CLI error hits across 2 tasks/vendors | **No / `4` (`0.44`)** | **`9/9` (`static-pass`, `100/100`)** | — |

- **CSS token cross-check**: `0` hallucinated `kiln-*` CSS classes remain across all 9 final projects (all non-CSS `kiln-*` tokens are valid `data-kiln-*` JS hooks).
- **Authenticity & report alignment**: Claude and Gemini `summary.json` values matched independent judge re-runs verbatim (`exact match`). Codex logs verified `codex-cli 0.177.4` (`provider: openai`, `model: gpt-6.2-sol`, `reasoning effort: ultra`, `sandbox: workspace-write`) across 3 distinct sessions:
  - `web-orders`: `01a2acb5-ce04-7313-93dd-ee2d301e06ed` (`57,950` tokens)
  - `react-coupons`: `01a2acb8-1b9c-7fd3-b2ca-6999e58d86ba` (`16,923` tokens)
  - `wp-sync`: `01a2acb9-a062-7531-be6f-8b54bf662803` (`51,440` tokens)
  - Codex `summary.json` used nested `firstAudit`/`finalAudit` fields rather than flat keys, and all reported values matched judge re-runs.

#### Per-Task Breakdown

| Vendor | Task | First Audit | First Verify | First Hit Rules | Heal Rounds | Final Re-Run (Files) | Tokens |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Claude | `web-orders` | `static-pass` (`0E/0W`) | `pass` (`100`) | — | `0` | `static-pass` / `100` (`2`) | N/A |
| Claude | `react-coupons` | `error` (`1E/0W`) | `pass` (`100`) | `audit:error:native-dialog` | `1` | `static-pass` / `100` (`1`) | N/A |
| Claude | `wp-sync` | `error` (`1E/0W`) | `pass` (`100`) | `audit:error:unknown-kiln-class` | `1` | `static-pass` / `100` (`2`) | N/A |
| Gemini | `web-orders` | `static-pass` (`0E/0W`) | `pass` (`100`) | — | `1` *(manual)* | `static-pass` / `100` (`2`) | N/A |
| Gemini | `react-coupons` | `static-pass` (`0E/0W`) | `pass` (`100`) | — | `0` | `static-pass` / `100` (`1`) | N/A |
| Gemini | `wp-sync` | `static-pass` (`0E/0W`) | `pass` (`100`) | — | `0` | `static-pass` / `100` (`2`) | N/A |
| Codex | `web-orders` | `static-pass` (`0E/0W`) | `pass` (`100`) | — | `0` | `static-pass` / `100` (`2`) | `57,950` |
| Codex | `react-coupons` | `static-pass` (`0E/0W`) | `pass` (`100`) | — | `0` | `static-pass` / `100` (`1`) | `16,923` |
| Codex | `wp-sync` | `error` (`1E/0W`) | `pass` (`100`) | `audit:error:unknown-kiln-class` | `1` | `static-pass` / `100` (`2`) | `51,440` |

### Real Chromium Verification Matrix (3/3 Vendors on `web-orders`)

All 3 vendors' `web-orders/index.html` outputs were served locally over ephemeral `127.0.0.1` ports (`49913`, `49943`, `49982`) and verified in real Chromium via Ego Lite. All 3 judge ports were shut down and verified free after testing (a pre-existing unrelated `python3 http.server` PID `38782` on port `18679` was left untouched).

| Check | Claude (`:49913`) | Gemini (`:49943`) | Codex (`:49982`) |
| --- | --- | --- | --- |
| `KilnUI.version` | `2.2.0` | `2.2.0` | `2.2.0` |
| `kiln-ui.svg` HTTP status | `200` | `200` | `200` |
| `svg.kiln-icon` rendered | `2/3` *(hidden `[hidden]` empty-state `inbox` has `0×0` box; visible icons OK)* | `4/6` *(hidden search-clear `x` & empty-state `inbox` have `0×0` box; visible icons OK)* | `2/2` *(drawer close icon inside `visibility:hidden` drawer retains box)* |
| Console / JS runtime errors | `0` | `0` | `0` |
| Business asset 404s (`/favicon.ico` 404) | `0` (`1`) | `0` (`1`) | `0` (`1`) |
| Desktop `1280×800` overflow | None (`1265/1265`) | None (`1265/1265`) | None (`1265/1265`) |
| Mobile `390×844` overflow | None (`390/390`) | None (`390/390`) | None (`390/390`) |
| Status tab switch | Pass (`8 -> 3` rows, `待发货 3`) | Pass (`6 -> 2` rows, `待发货 2`) | Pass (`9 -> 2` rows, `已发货 2`) |
| Portal drawer + `Esc` focus return | Pass (in `.kiln-portal`, visible, `Esc` closed, focus returned) | Pass (in `.kiln-portal`, visible, `Esc` closed, focus returned) | Pass (in `.kiln-portal`, visible, `Esc` closed, focus returned) |
| `toast.show` string shorthand | Pass (`.kiln-portal`, visible, `"Judge Toast Check"`, returns `object (ToastHandle)`) | Pass (`.kiln-portal`, visible, `"Judge Toast Check"`, returns `object (ToastHandle)`) | Pass (`.kiln-portal`, visible, `"Judge Toast Check"`, returns `object (ToastHandle)`) |
| Danger `confirm` modal | Pass (in `.kiln-portal`, visible) | Pass (in `.kiln-portal`, visible) | Pass (in `.kiln-portal`, visible) |

- **Mobile card hierarchy & desktop polish** (from `shot-{claude,gemini,codex}-{desktop,mobile}.png`):
  - **Codex** produced the most complete mobile `390px` adaptive table card layout (`.kiln-table__select-label`, `.kiln-table__primary`, `.kiln-table__value`, `.kiln-table__summary`, and `.kiln-badge` pills).
  - **Claude** ranked second (clean price/action layout, missing the select-all text label).
  - **Gemini** provided the richest desktop controls (breadcrumb, density toggle, sortable headers, 2 filters), but omitted the mobile primary and select-label classes.

### New Findings & Honest Boundaries

1. **`native-dialog` rule false positive on TypeScript interface signature**: Claude's `react-coupons/coupons.tsx:27` triggered `audit:error:native-dialog` on a local TS interface method declaration `confirm(options): Promise<boolean>` rather than a runtime `confirm()` call. Changing it to a property function signature (`confirm: (...) => Promise<boolean>`) cleared the error.
2. **Audit blind spot on JS object-literal class names**: Gemini's first draft of `web-orders/app.js` used a non-existent modifier `kiln-status--primary` inside an object literal (CSS defines only `neutral`, `info`, `success`, `warning`, and `danger`). Neither `audit` nor `verify` caught it; Gemini caught and changed it to `kiln-status--info` during manual review.
3. **WordPress hallucination patterns when skipping `spec` lookup**: On `wp-sync`, Claude invented `.kiln-switch__track` at `sync-admin.php:180` (the real Switch is a bare `<input class="kiln-switch" type="checkbox" role="switch">`; audit suggested `kiln-switch`, `kiln-meter__track`, `kiln-progress__track`), and Codex invented `.kiln-help` at `sync-admin.php:84` (the real class is `.kiln-hint`; audit suggested `kiln-shell`, `kiln-serp`, `kiln-field`). Both resolved in 1 heal round using the audit messages.
4. **CLI DX gaps (`types/kiln-ui.d.ts` & output truncation)**:
   - `kiln-ui init --host web` does not currently copy `types/kiln-ui.d.ts` into `assets/kiln-ui/`, so standalone TSX files must carry minimal local declarations or reference the repository type file.
   - `kiln-ui spec` and `kiln-ui template --skeleton-only` outputs can span multiple sections or long markup blocks and trigger terminal truncation, requiring sliced follow-up reads.
   - Side observation: Gemini's pain-point note expected `KilnUI.toast.show()` to return `string|null` (and added a null guard around `toast.update`), whereas live Chromium QA measured `object (ToastHandle)` across all 3 vendors; on `wp-sync`, Gemini also noted that `KilnAssets::ready()` returns `true` only after `admin_print_styles` (priority `1`) and checks non-`.min` files via SHA-256 when `SCRIPT_DEBUG` is enabled.

**Scope & external boundaries**:

- This cross-vendor section is a single-run, 3-task benchmark (`9` total runs). It is useful for surfacing concrete agent failure modes and verifying end-to-end toolchains, not as a broad statistical leaderboard.
- The unscoped `kiln-ui` npm package name remains occupied (`0.4.0`); zero-git direct distribution is now live at `https://kilnui.r-66.cn/cli.tgz` (with `cli.sha256` checksum and versioned `releases/kiln-admin-ui-2.2.0.tgz` archive), requiring neither `git` nor an npm account. Package metadata is also prepared under `kiln-admin-ui` (`package.json`, keeping both `kiln-ui` and `kiln-admin-ui` CLI bin aliases) for optional future npm publishing.
- Post-benchmark follow-up: findings #1 (TS/class `confirm()`/`alert()`/`prompt()` method signatures triggering `native-dialog`) and #2 (invented `kiln-*--*` BEM modifiers such as `kiln-status--primary` inside JS/TS string literals) have been fixed in `scripts/audit-plugin.mjs` with regression tests in `tests/audit-plugin.test.mjs`.

## Phase 5 Closure: Zero-Dependency Polish & 10-Scenario Stress Suite (v2.2.0)

All historical evaluation data above is preserved verbatim. Following the cross-vendor benchmark, four zero-dependency polish upgrades were completed while keeping version `2.2.0` unchanged (code commits: `e3c612f` DX/slicing, `b30baf4` audit/verify hardening):

1. **Web `init` bundles `types/kiln-ui.d.ts` (skipped by `audit`/`verify`)**: `initProject()` adds `options.types` (default `true` on `--host web`, `false` on `--host wp`), CLI flags `--ts`/`--no-types`, and returns `typesFile` (copying to `<assetsDest>/types/kiln-ui.d.ts`). `audit-plugin.mjs` skips installed `.d.ts` as `library asset` (other `.d.ts` as `type declaration`), and `verify-runtime.mjs` skips all `.d.ts` declarations without breaking `up-to-date` checks on older installs.
2. **Truncation-safe `spec` & `template` slicing (CLI + MCP)**:
   - `spec-lookup.mjs` / `kiln_spec` add `--compact` (`heading` + first fenced code block + up to 3 bullets, or first 18 lines when no block exists) and `--max-chars <n>` (`>= 400`, automatically closing fenced code blocks and linking the full `docs/SPEC.md#Lxx-Lyy` range).
   - `template-lookup.mjs` / `kiln_template` add `--section <header|filters|table|form|drawer|modal>` (with EN/ZH aliases and balanced HTML tag extraction; missing sections report `availableSections`) and `--max-chars <n>` (`>= 400`, line-boundary trim hinting `--section`).
3. **Dynamic class binding static validation**: `audit-plugin.mjs` extracts static `kiln-*` tokens from JSX `className={...}` (`clsx`, `cn`, ternaries, array joins), Vue `:class`/`v-bind:class`, Svelte `class:kiln-*`, and JS/TS `classList.(add|remove|toggle|contains)(...)` — skipping `--kiln-*` CSS variables, trailing `-`/`_`, `${` interpolations, and `+` concatenation boundaries. Unknown tokens report `unknown-kiln-class` with Levenshtein `suggestions`; `internal` classes are flagged in template/JSX bindings and permitted in `classList.*`. Zero new false positives across `docs/examples/` and `docs/templates/`.
4. **`docs/examples/web.php` zero false positives**: `verify-runtime.mjs` scans PHP helper calls inside `<?php ... ?>` blocks matching `(?:drawer|modal|dialog)('id', ...)` (excluding `open_`/`close_`/`toggle_`/`show_`/`hide_`, `.` prefixes, and `new` calls), registering static IDs so `docs/examples/web.php` and `docs/examples` both pass `verify --strict` at **`100/100`**.

### 10-Scenario Stress-Test Expansion (`tests/ai-eval.test.mjs`)

Existing Scenarios 1–6 were preserved untouched and Scenarios 7–10 were added (all using auto-cleaned temp fixtures):

| Scenario | Scope | Strict Gate Expectation |
| --- | --- | --- |
| **Scenario 7** | Multi-step wizard + sortable gallery + Lightbox product workbench (`.kiln-workbench`, `.kiln-stepper`, `[data-kiln-gallery]`, `data-kiln-lightbox`, `.kiln-editor-bar`) | `static-pass` / `pass` **100/100** |
| **Scenario 8** | AI-native workbench (`.kiln-ai-field`, `.kiln-ai-thought`, `.kiln-ai-stream`, `KilnUI.aiStream`, `KilnUI.aiStage.mount`) | `static-pass` / `pass` **100/100** |
| **Scenario 9** | Modern framework dynamic class binding self-healing (React `clsx`, Vue `:class`, Svelte `class:`, JS `classList.add` mixing `kiln-bttn`, `kiln-badge--err`, `kiln-card__heeder`) | Intercepted with `suggestions` → healed `static-pass` / **100/100** |
| **Scenario 10** | Enterprise multi-root security admin (dual `.kiln-admin` roots, `data-kiln-watermark`, `data-kiln-command` ⌘K, `KilnUI.copy(..., { root })`, `KilnUI.toast.show('Saved', { type: 'success', root })`, `data-kiln-unsaved-guard`, `.kiln-save-bar`) | `static-pass` / `pass` **100/100** |
