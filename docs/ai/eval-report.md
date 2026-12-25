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
