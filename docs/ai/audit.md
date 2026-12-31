# Static Audit for Web and WordPress Installs

[AI Entry Point](../../AGENTS.md) · [Component Registry](registry.md) · [Private Style Registry](feedback.md) · [Public Contract](public.json) · [Audit Script](../../scripts/audit-plugin.mjs) · [Policy Engine](../../scripts/audit-policy.mjs) (eval: `docs/ai/eval-report.md`)

Applies to `2.4.5`. Run against your **actual application source directories or files** (pointing `--assets` at this repo's own `dist/` is rejected as `uncovered` unless auditing `docs/` inside Kiln UI). Multiple target paths are supported in a single run:

```sh
# Strict audit for a Modern Web Admin project (unified CLI alias: kiln-ui audit ...)
node <KILN_DIR>/scripts/audit-plugin.mjs <PROJECT_DIR> --host web --assets <PROJECT_DIR>/assets/kiln-ui --expect index.html --strict --lang en

# Strict audit for a WordPress plugin (multiple dirs + --exclude for frontend/email/legacy folders)
node <KILN_DIR>/scripts/audit-plugin.mjs <PROJECT_DIR>/admin <PROJECT_DIR>/includes/admin-views --host wp --assets <PROJECT_DIR>/assets/kiln-ui --exclude public/ --exclude emails/ --strict
```

### Self-Healing Output Fields (Agent Auto-Fix)

Every finding keeps its core fields (`severity`, `rule`, `file`, `line`, `message`, plus optional `selector`/`sha256`) and attaches actionable recovery guidance to cut multi-turn trial-and-error:

- `hint`: one-line fix instruction localized according to `--lang` / `KILN_LANG` (defaults to `en`; pass `--lang zh` or `KILN_LANG=zh` for Chinese; includes explicit `wpOnly` host guidance when a WordPress-only class is used under `--host web`).
- `spec`: exact `docs/SPEC.md#L<start>-L<end>` or doc link for that rule.
- `suggestions` (optional array): fuzzy-matched valid candidates for `unknown-kiln-class`, `unknown-kiln-attribute`, `unknown-kiln-icon`, `unknown-kiln-method`, and exact allowed enum values for `invalid-kiln-value`.

In human-readable CLI output, findings with `suggestions` or `hint` print a compact suggestion line (`↳ 建议: ...` / `↳ Fix: ...`) right beneath the violation.

## CLI Reference

| Flag | Required | Behavior |
| --- | --- | --- |
| `<dir-or-file> [...]` | Yes | One or more target directories or files. Overlapping paths are deduplicated. |
| `--host web\|wp` | Yes | Selects host rules (`wpOnly` classes, `.kiln-app`/`.kiln-standalone` guard, `--kiln-host-top` rule, and whether `kiln-ui-wp.*` assets are required). Missing/invalid triggers `uncovered` (exit `2`). |
| `--assets <dir>` | No | Explicit path to installed `assets/kiln-ui` containing `manifest.json`. Overrides auto-discovery. |
| `--exclude <pattern>` | No | Repeatable. Excludes directory names, relative paths, or globs (`*`, `**`, `?`). Evaluated before symlink/extension checks. |
| `--config <file>` | No | Explicit audit config JSON path. Overrides auto-discovered `.kiln/audit.json`. |
| `--expect <rel-file>` | No | Repeatable. Fails with `uncovered` (exit `2`) if the relative file path was not scanned. |
| `--allow-version-mismatch` | No | Scans source files even when the target project's installed `manifest.json` is from an older Kiln UI release (still verifies installed asset hashes against the project's own manifest and honors `.kiln/private-styles.json` entries matching `installed.buildId`). Designed for read-only cross-version inspections (`skills/kiln-ui/references/check.md`). |
| `--strict` | No | Promotes `review` warnings to exit code `1` and sets `passed: false` in the JSON/MCP report. |
| `--fix` | No | Applies safe deterministic edits in place (see **Deterministic Auto-Fix** below) and re-runs `auditPlugin()` on the updated files. |
| `--dry-run` | No | Requires `--fix` (exits `2` alone). Previews deterministic fix patches without modifying any files (`applied: 0`). |
| `--lang en\|zh` | No | Report language (defaults to `en`, overridable via `KILN_LANG=en\|zh` or explicit `--lang`; `--lang` takes precedence). Invalid/missing CLI value exits `2` (`uncovered`). |
| `--json` | No | Prints the full JSON report (`status`, `strict`, `lang`, `passed`, `identity`, `scanned`, `skipped`, `errors`, `warnings`, `exceptions`, `gaps`, `manual`, `findings`; adds `fixes` when `--fix` is set). |
| `-h`, `--help` | No | Prints CLI usage. Unknown flags exit `2` (`uncovered`). |

Programmatic API (`auditPlugin(targetPath, options)`) accepts `{ host, assets, exclude, config, expect, allowVersionMismatch, strict, lang }` (`lang` precedence: `options.lang` > `process.env.KILN_LANG` > `'en'`) and returns `{ ..., strict: boolean, lang: 'en'|'zh', passed: boolean }` where `passed = !gaps.length && !errors.length && (!strict || !warnings.length)`. `fixAuditFindings(targetPath, options)` adds `dryRun` and returns `{ fixes: { applied, fixableCount, skipped, edits }, ...afterReport }`. MCP `kiln_audit` forwards `allowVersionMismatch`, `strict`, `lang` (defaulting via `KILN_LANG` → `'en'`), and optional read-only `fixPreview: true` (always executed with `dryRun: true`, attaching `fixPreview: { fixableCount, edits, skipped }` without editing files).

## Deterministic Auto-Fix (`--fix` / `--dry-run` / `fixPreview`)

Run `kiln-ui audit <target> --host <web|wp> --fix --dry-run` to preview patches before writing. Edits are applied in reverse non-overlapping offset order; any ambiguous or unsafe case is placed in `fixes.skipped[]` with a `reason`.

| Rule | Automated Repair | Skipped (Goes to `fixes.skipped[]`) |
| --- | --- | --- |
| `missing-button-type` | Inserts `type="button"` on `<button>` lacking `type=`, `:type=`, or `v-bind:type=`. | Buttons already specifying a static or bound `type`. |
| `nested-card-padding` | Adds `kiln-card__body--flush` to the ancestor non-flush `.kiln-card__body` (0–2 wrapper layers, deduplicated across multiple flush children). | Dynamic class bindings on `.kiln-card__body`. |
| `unknown-kiln-class` / `unknown-kiln-attribute` / `unknown-kiln-icon` | Replaces with a high-confidence unique Levenshtein candidate (`distance === 1` with no tie, or `distance === 2` unique with second candidate `distance >= 4`). | Ties, low-confidence/distant names, dynamic interpolations, `internal`/`host-mismatch`/`wpOnly` classes. |
| `demo-dependency` | Removes `<script>` tags referencing `wp-sim.js`/`suite-store.js`/`docs.js` and `<link>` tags referencing `docs.css` in non-official files (removes whole line if solo, otherwise just the tag). | `<script>` elements with inline bodies or non-standard references. |

Return payload (`fixes` object under `--fix`, or `fixPreview` object in MCP `kiln_audit` with `fixPreview: true`):

- `applied`: number of edits written (`0` in `--dry-run` / `fixPreview`).
- `fixableCount`: total accepted deterministic patches.
- `edits`: array of `{ file, line, rule, before, after, applied }` (`applied: false` in dry-run).
- `skipped`: array of `{ file, line, rule, reason }` for items requiring manual judgment.

## Auto-Discovery & Scope Control (`.kiln/audit.json`)

- **Installed asset discovery (when `--assets` is omitted)**: Checks `<base>/assets/kiln-ui`, `<base>/dist`, and `<base>` for `manifest.json` (multiple matches fail as `uncovered` ambiguity). If none exist, walks upward through parent directories checking `<ancestor>/assets/kiln-ui/manifest.json`.
- **Audit config discovery (when `--config` is omitted)**: Checks `<base>/.kiln/audit.json` → `<assetRoot>/.kiln/audit.json` (when installed path ends in `/assets/kiln-ui`) → walks parent directories upward stopping before `$HOME`.
- **`.kiln/audit.json` schema**: Must be a JSON object; `include` and `exclude` are optional arrays of non-empty strings.
  ```json
  {
    "include": ["admin/", "includes/admin-views/"],
    "exclude": ["public/", "emails/", "vendor/", "*.scss"]
  }
  ```
- **Default ignored directories**: `node_modules`, `.git`, `vendor`, `dist`, `build`, `.cache`, `.next`.
- **Skipped declaration files**: `.d.ts` files inside installed `assets/kiln-ui/` (e.g. `assets/kiln-ui/types/kiln-ui.d.ts` bundled by `init --host web` / `--ts`) are skipped as `library asset`; other `.d.ts` files are skipped as `type declaration`.
- **Scanned extensions**: `.php`, `.html`, `.htm`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.jsx`, `.css`, `.vue`, `.svelte`.
- **Dynamic class binding static validation**: Extracts static `kiln-*` tokens (skipping `--kiln-*` CSS vars, trailing `-`/`_`, `${` interpolations, and `+` concatenation boundaries; deduplicated per file/line/token) from JSX `className={...}` (`clsx`, `cn`, ternaries, array joins), Vue `:class` / `v-bind:class`, Svelte `class:kiln-*`, and JS/TS `classList.(add|remove|toggle|contains)(...)`. Flags unknown tokens with Levenshtein `suggestions` (`unknown-kiln-class`), `host-mismatch` on WP, and `wpOnly` guidance on Web; `internal` classes are flagged in template/JSX bindings and allowed in `classList.*`.
- **Vue / Svelte SFC scanning**:
  - Parses top-level `<template>` (tracking nested `<template v-if>` depth in Vue; treating everything outside `<script>`/`<style>` as template in Svelte), `<script>` (including `setup` and `lang="ts"`), and `<style>` (including `scoped` and `module`) while preserving exact original line numbers.
  - Plain CSS `<style>` blocks are audited by `auditStyles()` (including `.kiln-*` selector checks).
  - Non-CSS `<style lang="...">` blocks (e.g. `scss`, `sass`, `less`, `stylus`, `postcss`) trigger an `uncovered` gap (exit `2`).
  - Dynamic bindings (`:class`, `v-bind:class`, `:style`, `v-bind:style`, Svelte `class:`) are logged in `manual[]`.
- **Strict boundaries**: Excluded paths will not trigger `uncovered` or legacy style violations. Code inside the included admin scope stays under full `--strict` enforcement.

## Status & Exit Codes

| Status | Exit Code | Condition |
| --- | --- | --- |
| `static-pass` | `0` | 0 gaps, 0 errors, 0 warnings (`passed: true`). |
| `review` | `1` with `--strict` (`0` without) | 0 gaps, 0 errors, ≥1 warning (`passed: false` when `strict: true`). Always run with `--strict` before delivery. |
| `error` | `1` | 0 gaps, ≥1 error (`passed: false`). |
| `uncovered` | `2` | ≥1 coverage/verification gap (always fails regardless of `--strict`; `passed: false`). |

## Complete Rule Reference

All rules carry `hint`, `hintEn`, and `spec` links in `RULE_GUIDANCE`.

### Blocking Errors (`severity: "error"`)

| Rule | Trigger |
| --- | --- |
| `external-ui` | `href`/`src` loads Bootstrap, Tailwind, or FontAwesome. |
| `demo-dependency` | `href`/`src` loads `wp-sim.js`, `suite-store.js`, `docs.js`, or `docs.css` (allowed only inside the 12 official `docs/templates/*.html`). |
| `unknown-kiln-attribute` | `data-kiln-*` attribute not listed in [`public.json`](public.json). |
| `invalid-kiln-value` | Value outside `public.json` enum (`data-kiln-table`: `adaptive`/`compare`; `data-kiln-align`: `start`/`center`/`end`; `data-kiln-otp-mode`: `numeric`/`alphanumeric`). |
| `missing-repeater-template` | Fewer `data-kiln-repeater-template` slots than `[data-kiln-repeater]` containers in the file. |
| `missing-tag-input-value` | Fewer `data-kiln-tag-value` hidden inputs than `[data-kiln-tag-input]` containers in the file. |
| `missing-otp-value` | Fewer `data-kiln-otp-value` hidden inputs than `[data-kiln-otp]` containers in the file. |
| `unknown-kiln-icon` | SVG `#symbol` outside the 152 UI (`kiln-ui.svg`) or 8 brand (`kiln-brands.svg`) icon whitelist, including `?query` URLs and PHP `KilnAssets::icon()` / `KilnAssets::brand_icon()`. |
| `internal-kiln-class` | Hand-written runtime-only class from `public.json` `internal[]` (for example `.kiln-toast--success`). |
| `host-mismatch` | `.kiln-app` or `.kiln-standalone` used under `--host wp`. |
| `unknown-kiln-class` | Unknown `.kiln-*` class, **or** `wpOnly` class (`.kiln-admin--fullbleed`, `.kiln-admin--metabox`, `.kiln-metabox-result`) used under `--host web`. |
| `unknown-kiln-method` | `KilnUI.foo()` or `KilnUI?.foo()` call not in `public.json` `methods[]`. |
| `native-dialog` | `alert()`, `confirm()`, or `prompt()` (including `window.`/`globalThis.` prefixes; ignores `function` declarations and string literals). |
| `unsafe-kiln-link-override` | CSS selector targeting `.kiln-admin a` outside `:where(...)`. |
| `shared-style-override` | CSS rule targeting `.kiln-`, `[data-kiln-`, or bare `button`/`input`/`select`/`textarea`/`table`/`dialog`/`form`/`a` (except allowed root overrides below). **Setting `--kiln-host-top` on `--host wp` hits this rule.** |
| `invalid-exception` | Malformed, duplicate-ID, invalid-schema, wrong-host/buildId, or expired entry in `.kiln/private-styles.json`. |
| `stale-exception` | Valid `.kiln/private-styles.json` entry that no longer matches any `private-style` finding's file, line, selector, and SHA-256. |

### Warnings (`severity: "warn"`, blocking under `--strict`)

| Rule | Trigger |
| --- | --- |
| `missing-button-type` | `<button>` element without an explicit `type` attribute. |
| `inline-layout-style` | HTML `style="..."` or JSX `style={{ ... }}` containing hardcoded layout/appearance keys (`margin*`, `padding*`, `gap`, `rowGap`/`row-gap`, `columnGap`/`column-gap`, `fontSize`/`font-size`, `fontWeight`/`font-weight`, `borderRadius`/`border-radius`, `boxShadow`/`box-shadow`, `color`, or literal `display: 'flex'\|'inline-flex'\|'grid'\|'inline-grid'`). **Allows** dynamic sizing/variables such as `width`, `height`, `maxWidth`, `minWidth`, `--kiln-*`, `--*`, and dynamic `display` expressions (`...spread` logs to `manual[]`). |
| `nested-card-padding` | `.kiln-card__body` (without `--flush`) wrapping `.kiln-filter-bar`, `.kiln-table-wrap`, `.kiln-card-list`, or `.kiln-card__tabs` directly or through 1–2 intermediate wrapper elements (checked with a tag-stack parser). |
| `nested-drawer-card` | `.kiln-card` at any descendant depth inside `.kiln-drawer__body`. |
| `nested-self-bordered` | Self-bordered block (`.kiln-notice`, `.kiln-stat-grid`, `.kiln-code-block`, `.kiln-disclosure-group`, or `.kiln-serp`) nested anywhere inside `.kiln-card`. No exemptions (`workbench.html` places `.kiln-serp` outside `.kiln-card`). |
| `multiple-primary-buttons` | Two or more `.kiln-btn--primary` buttons inside the same action container (`.kiln-page-actions`, `.kiln-card__actions`, `.kiln-modal__foot`, `.kiln-drawer__foot`, `.kiln-editor-bar`, or `.kiln-save-bar`). |
| `empty-with-stepper` | `.kiln-empty` and `.kiln-stepper` combined inside the same `.kiln-card`. Keep empty cards focused on `.kiln-empty` (`:only-child` spacing) instead of appending a workflow stepper below the empty state. |
| `missing-admin-root` | Full HTML document containing `<body>` that uses Kiln components (`.kiln-shell`, `.kiln-card`, `.kiln-table`, `.kiln-page-header`, `.kiln-btn`, etc.) without a `.kiln-admin` root wrapper. |
| `bare-card-list-item` | `<li>` directly inside `ul.kiln-card-list` without `.kiln-card-list__row` (checked in markup and script HTML literals). |
| `bare-kv-item` | `<dt>`/`<dd>` directly inside `dl.kiln-kv` without a `<div class="kiln-kv__row">` wrapper (checked in markup and script HTML literals). |
| `subpixel-font-size` | Half-pixel `font-size: X.5px` in `.css`. |
| `hardcoded-color` | `#hex`, `rgb(a)`, or `hsl(a)` color value in custom CSS (outside allowed root variable overrides). |
| `hardcoded-ui-size` | `margin`/`padding`/`gap`/`border-radius`/`font-size`/`box-shadow` with `px` units in custom CSS. |
| `possible-ui-duplicate` | Custom CSS selector containing generic UI words (`btn`, `button`, `modal`, `badge`, `drawer`, `input`, `card`, `table`, `toast`, `sidebar`, `select`, `dropdown`). Never exemptible. |
| `private-style` | Any other custom CSS rule (the **only** rule eligible for `.kiln/private-styles.json` registration; see [Private Style Registry](feedback.md)). |
| `custom-css-bloat` | `.css` file with **> 30** effective non-token lines (excluding blank lines, comments, `@`-lines, `{`/`}`-only lines, and `--kiln-*` variable declarations). |
| `utility-css-drift` | Static class lists (HTML/PHP/Vue/Svelte and JSX `className={...}`) containing Tailwind / UnoCSS / Bootstrap utility classes (triggers on `>= 2` utility classes, or `>= 1` responsive/state prefix, arbitrary bracket value, or Bootstrap component class). |
| `bare-native-control` | Native `<button>`, `<table>`, `<select>`, `<textarea>`, or text `<input>` lacking any `.kiln-*` class (skips dynamic bindings, `hidden`, `checkbox`/`radio`/`file`/`range`/`color`, inputs inside `.kiln-checkbox`/`.kiln-choice`/`.kiln-radio`/`.kiln-switch`/`.kiln-choice-card`/`.kiln-dropzone`/`.kiln-otp`, and `<button>` inside `.kiln-segmented`). |
| `inline-svg-icon` | Inline hand-drawn `<svg>` containing vector shapes without `<use>` when `.kiln-icon` is set, `viewBox` is `<= 48×48`, or explicit `width`/`height` is `<= 40px` (with `viewBox <= 48×48`). Large charts/illustrations are ignored. |

### Allowed CSS Exceptions (Silently Passed)

1. `.my-app.kiln-admin` or `.kiln-admin.my-app` containing **only** `--kiln-primary`, `--kiln-primary-hover`, `--kiln-primary-active`, `--kiln-primary-soft`, `--kiln-primary-border` — plus `--kiln-host-top` **only when `--host web`**.
2. Exact rule `:where(.kiln-admin a) { text-decoration: none; }`.

### Coverage Gaps (`uncovered`, exit `2`)

- Missing/invalid `--host`, zero scanned files, missing `--expect` file, invalid `--lang`, or unknown CLI flag.
- Missing, invalid, or ambiguous `assets/kiln-ui/manifest.json`, or `--assets` pointing to the tool's own `dist/`.
- Version/`buildId` mismatch, missing/tampered asset SHA-256 (verified against `icons/kiln-ui.svg`, `icons/LUCIDE-LICENSE.txt`, optional `icons/kiln-brands.svg`, and present normal / `.min` CSS & JS files; `kiln-ui-wp.*` required for `wp`), or tampered/missing `kit.json` files inside an offline kit (including `scripts/template-lookup.mjs`, `scripts/verify-runtime.mjs`, `types/kiln-ui.d.ts`, and `docs/ai/eval-report.md` — also included in `npm pack`).
- Missing or invalid `--config` / `.kiln/audit.json` (bad JSON, non-object, or non-string-array `include`/`exclude`).
- Unexcluded **symlinks**.
- Unexcluded unsupported template/style extensions: `.astro`, `.twig`, `.hbs`, `.liquid`, `.scss`, `.less`, `.sass`, `.phtml`, `.erb`.
- Non-CSS `<style lang="...">` blocks inside `.vue` / `.svelte` SFCs.
- CSS constructs needing extra context: `@import`, `@layer`, `@media`, `@supports`, `@container`, `@keyframes`, nested blocks (`{...{`), or nested selectors (`&.`, `&:`, `&#`).

### Informational `manual[]` Triggers

The report always appends a baseline manual check reminder (runtime loading, auth/capabilities, save/reload persistence, focus return, narrow viewport). Additional `manual[]` notes appear for:

- Dynamic `class`/`className`/`style` interpolations, Vue `:class`/`v-bind:class`/`:style`/`v-bind:style`, Svelte `class:`, JSX `style={{ ...spread }}`, `.classList.`, or `.innerHTML =`;
- Dynamic expressions (`<`, `{`, `` ` ``) in enumerated `data-kiln-*` attributes;
- Complex/malformed `kiln-*` class tokens;
- Template expressions (`${...}`), `style.<prop>`, or `setAttribute(` inside scripts or inline `on*` handlers.

## Runtime Contract Verifier (`kiln-ui verify`)

Run `scripts/verify-runtime.mjs` (or MCP `kiln_verify`) alongside static audit to verify runtime contracts across `.html`, `.htm`, `.php`, `.jsx`, `.tsx`, `.vue`, `.svelte`, and standalone `.js`/`.mjs`/`.cjs`/`.ts` script files (automatically honoring `.kiln/audit.json` `include`/`exclude` rules as well as `--exclude` / `--config`, and skipping all `.d.ts` declarations, `assets/kiln-ui/`, and `kiln-ui(-wp)?(.min)?.js` library bundles; exits `2` if `0` matching files are scanned):

```sh
node <KILN_DIR>/scripts/verify-runtime.mjs <admin-dir-or-file...> --host <web|wp> [--exclude <pattern>] [--config <file>] --strict [--lang en|zh] [--json]
```

Scoring starts at `100` (`-15` per `error`, `-5` per `warn`, floored at `0`). Language resolution matches `audit`: `--lang` / `options.lang` > `KILN_LANG=en|zh` > `'en'`. Status is `fail` (`error > 0`), `warn` (`warn > 0`), or `pass`; `passed = strict ? status === 'pass' : status !== 'fail'`.

| Category | Rules |
| --- | --- |
| `domAndTargets` | `missing-admin-root` (`warn`), `nested-form` (`error`), `missing-modal-target` (`error`), `missing-drawer-target` (`error`), `table-missing-mode` (`warn`), `overlay-primary-in-body` (`warn`), `invalid-toast-call` (`warn`) |
| `idsAndForms` | `duplicate-id` (`error`), `unsaved-form-no-submit` (`warn`), `mixed-save-bars` (`warn`) |
| `a11yAndKeyboard` | `icon-button-no-label` (`warn`), `form-control-no-label` (`warn`), `dialog-missing-a11y` (`warn`), `inline-native-handler` (`error`), `native-dialog-in-script` (`error`) |
| `assetsAndSprites` | `wp-js-load-order` (`error`), `wp-css-load-order` (`error`), `cross-origin-sprite` (`error`), `missing-kiln-js` (`warn`) |

Additional rule & accuracy notes:

- `table-missing-mode` (`warn`): flags `.kiln-table` when neither it nor an ancestor declares `data-kiln-table="adaptive|compare"`.
- `overlay-primary-in-body` (`warn`): flags `.kiln-btn--primary` inside `.kiln-modal__body` or `.kiln-drawer__body` (move primary actions to `__foot`).
- `inline-native-handler` (`error`): flags native `alert()`/`confirm()`/`prompt()` inside HTML/JSX/Svelte `on*` handlers (does not match `KilnUI.confirm()`).
- `missing-kiln-js` (`warn`): flags full HTML documents with `<body>` and interactive `data-kiln-*` attributes that omit `kiln-ui(.min).js` (excludes PHP fragments, SFC/JSX, and `KilnAssets::enqueue`).
- Standalone `.js`/`.mjs`/`.cjs`/`.ts` script checks (comments/strings stripped to prevent false positives; `assets/kiln-ui/` and library bundles skipped):
  - `native-dialog-in-script` (`error`, `a11yAndKeyboard`): bare or `window.`/`globalThis.` calls to `alert()`/`confirm()`/`prompt()` (excludes `KilnUI.confirm`, method calls like `foo.confirm(`, and `function` declarations).
  - `invalid-toast-call` (`warn`, `domAndTargets`): `KilnUI.toast.show()` with no arguments or an obviously non-object/non-string first argument (number, boolean, `null`, `undefined`, array); guides callers to `KilnUI.toast.show({ type, title })` or `KilnUI.toast.show('Title', { type })`.
  - `cross-origin-sprite` (`error`, `assetsAndSprites`): absolute cross-origin `spriteUrl` pointing to `kiln-ui.svg` / `kiln-brands.svg`.
  - Cross-file `missing-modal-target` / `missing-drawer-target` (`error`, `domAndTargets`): validates static string IDs in `KilnUI.modal.open('id')` / `KilnUI.drawer.open('id')` against IDs collected from scanned markup files when at least one markup file is in scope.
- False-positive fixes: dynamic PHP/template `for`/`id` expressions are treated as associated when equal after whitespace normalization; `<input ... hidden>` controls skip `form-control-no-label`; PHP helper calls inside `<?php ... ?>` blocks matching `(?:drawer|modal|dialog)('id', ...)` (excluding `open_`/`close_`/`toggle_`/`show_`/`hide_`, `.` method prefixes, and `new` calls) register static IDs so `docs/examples/web.php` passes at `100/100`.

## Live Browser Inspector (`kiln-ui inspect`)

Run `scripts/inspect-runtime.mjs` (CLI: `kiln-ui inspect`) against a live page using zero-dependency headless Chrome CDP to catch runtime style overrides, self-made components, utility CSS leaks, and broken SVG sprites:

```sh
# Inspect live URL(s) and capture desktop (1440×900) + mobile (390×844) screenshots
kiln-ui inspect http://127.0.0.1:3000/admin --host web --strict --screenshots .scratch/kiln-shots --lang en --json

# Print the read-only IIFE probe for authenticated browser tabs (WP Admin / SaaS)
kiln-ui inspect --print-probe --host wp --lang zh
```

Flags: `--host web|wp` (default `web`), `--strict`, `--lang en|zh`, `--json`, `--screenshots <dir>`, `--wait <ms>`, `--viewport <WxH>`, `--mobile-viewport <WxH>`, `--header <Key:Value>`, `--cookie <name=value>`, `--timeout <ms>`, `--chrome <path>`, `--print-probe`.

| Rule | Severity | What It Detects |
| --- | --- | --- |
| `missing-admin-root` | `error` | Page has no `.kiln-admin` root container. |
| `missing-kiln-css` | `error` | `--kiln-primary` is undefined and no Kiln UI stylesheet was detected. |
| `wp-shell-leak` | `error` | `.kiln-app` or `.kiln-standalone` rendered under `--host wp`. |
| `foreign-kiln-override` | `error` | Non-Kiln stylesheet overrides `.kiln-*` or `[data-kiln-*]` (cross-origin sheets are reported in `crossOriginSheets[]`). |
| `broken-svg-sprite` | `error` | Visible `<svg><use>` has `0×0` bounding rect (missing symbol/404) or points cross-origin. |
| `missing-kiln-js` | `warn` | Interactive `data-kiln-*` elements present while `window.KilnUI` is undefined. |
| `custom-css-runtime-bloat` | `warn` | Non-Kiln stylesheet rules exceed `25` (excludes WP core `/wp-admin/` & `/wp-includes/`) or Tailwind `--tw-*` rules detected. |
| `runtime-utility-classes` | `warn` | Visible elements carrying Tailwind / Bootstrap utility classes in `classList`. |
| `runtime-inline-layout-style` | `warn` | Visible elements setting forbidden inline layout/appearance CSS properties. |
| `rogue-native-control` | `warn` | Visible `<button>`, `<table>`, `<select>`, `<textarea>`, or text `<input>` missing a `.kiln-*` class. |
| `rogue-self-styled-element` | `warn` | Non-`kiln-*` container with `>= 2` computed visual shell traits (background, border, shadow, radius `>= 4px`, padding `>= 8px`). |
| `inline-svg-icon-runtime` | `warn` | Visible inline `<svg>` (`<= 40×40`) with vector shapes and no `<use>`. |
| `token-baseline-drift` | `warn` | `.kiln-admin` / `.kiln-card` computed background differs from resolved `--kiln-bg` / `--kiln-surface`. |
| `horizontal-overflow` | `warn` | Desktop or mobile viewport overflows horizontally (`scrollWidth > clientWidth + 2`). |
| `console-error` | `warn` | Uncaught runtime JS exception or same-origin / `kiln-ui` HTTP `>= 400` response. |

Scoring matches `verify` (`100 - errors*15 - warnings*5`, floored at `0`). Exit codes: `0` (passed), `1` (failed / warnings under `--strict`), `2` (invalid CLI args, unreachable URL, or missing Chrome/Chromium).
