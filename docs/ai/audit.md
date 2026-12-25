# Static Audit for Web and WordPress Installs

[AI Entry Point](../../AGENTS.md) · [Component Registry](registry.md) · [Private Style Registry](feedback.md) · [Public Contract](public.json) · [Audit Script](../../scripts/audit-plugin.mjs) · [Policy Engine](../../scripts/audit-policy.mjs)

Applies to `2.1.0`. Run against your **actual application source directories or files** (pointing `--assets` at this repo's own `dist/` is rejected as `uncovered` unless auditing `docs/` inside Kiln UI). Multiple target paths are supported in a single run:

```sh
# Strict audit for a Modern Web Admin project (unified CLI alias: kiln-ui audit ...)
node <KILN_DIR>/scripts/audit-plugin.mjs <PROJECT_DIR> --host web --assets <PROJECT_DIR>/assets/kiln-ui --expect index.html --strict

# Strict audit for a WordPress plugin (multiple dirs + --exclude for frontend/email/legacy folders)
node <KILN_DIR>/scripts/audit-plugin.mjs <PROJECT_DIR>/admin <PROJECT_DIR>/includes/admin-views --host wp --assets <PROJECT_DIR>/assets/kiln-ui --exclude public/ --exclude emails/ --strict
```

### Self-Healing Output Fields (Agent Auto-Fix)

Every finding keeps its core fields (`severity`, `rule`, `file`, `line`, `message`, plus optional `selector`/`sha256`) and attaches actionable recovery guidance to cut multi-turn trial-and-error:

- `hint`: one-line fix instruction specific to the triggered rule (including explicit `wpOnly` host guidance when a WordPress-only class is used under `--host web`).
- `spec`: exact `docs/SPEC.md#L<start>-L<end>` or doc link for that rule.
- `suggestions` (optional array): fuzzy-matched valid candidates for `unknown-kiln-class`, `unknown-kiln-attribute`, `unknown-kiln-icon`, `unknown-kiln-method`, and exact allowed enum values for `invalid-kiln-value`.

In human-readable CLI output, findings with `suggestions` or `hint` print a compact `↳ 建议: ...` line right beneath the violation.

## CLI Reference

| Flag | Required | Behavior |
| --- | --- | --- |
| `<dir-or-file> [...]` | Yes | One or more target directories or files. Overlapping paths are deduplicated. |
| `--host web\|wp` | Yes | Selects host rules (`wpOnly` classes, `.kiln-app`/`.kiln-standalone` guard, `--kiln-host-top` rule, and whether `kiln-ui-wp.*` assets are required). Missing/invalid triggers `uncovered` (exit `2`). |
| `--assets <dir>` | No | Explicit path to installed `assets/kiln-ui` containing `manifest.json`. Overrides auto-discovery. |
| `--exclude <pattern>` | No | Repeatable. Excludes directory names, relative paths, or globs (`*`, `**`, `?`). Evaluated before symlink/extension checks. |
| `--config <file>` | No | Explicit audit config JSON path. Overrides auto-discovered `.kiln/audit.json`. |
| `--expect <rel-file>` | No | Repeatable. Fails with `uncovered` (exit `2`) if the relative file path was not scanned. |
| `--strict` | No | Promotes `review` warnings to exit code `1`. |
| `--json` | No | Prints the full JSON report (`status`, `identity`, `scanned`, `skipped`, `errors`, `warnings`, `exceptions`, `gaps`, `manual`, `findings`). |
| `-h`, `--help` | No | Prints CLI usage. Unknown flags exit `2` (`uncovered`). |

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
- **Scanned extensions**: `.php`, `.html`, `.htm`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.jsx`, `.css`.
- **Strict boundaries**: Excluded paths will not trigger `uncovered` or legacy style violations. Code inside the included admin scope stays under full `--strict` enforcement.

## Status & Exit Codes

| Status | Exit Code | Condition |
| --- | --- | --- |
| `static-pass` | `0` | 0 gaps, 0 errors, 0 warnings (verified assets & clean code). |
| `review` | `1` with `--strict` (`0` without) | 0 gaps, 0 errors, ≥1 warning. Always run with `--strict` before delivery. |
| `error` | `1` | 0 gaps, ≥1 error. |
| `uncovered` | `2` | ≥1 coverage/verification gap (always fails regardless of `--strict`). |

## Complete Rule Reference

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
| `inline-layout-style` | HTML `style="..."` with `margin`/`padding`/`gap`/`row-gap`/`column-gap`/`font-size`/`font-weight`/`border-radius`/`box-shadow`/`color` or `display: flex\|inline-flex\|grid\|inline-grid`, **or any JSX `style={{ ... }}`**. |
| `nested-card-padding` | `.kiln-card__body` (without `--flush`) directly wrapping `.kiln-filter-bar`, `.kiln-table-wrap`, `.kiln-card-list`, or `.kiln-card__tabs`. |
| `nested-drawer-card` | `.kiln-drawer__body` directly wrapping `.kiln-card`. |
| `subpixel-font-size` | Half-pixel `font-size: X.5px` in `.css`. |
| `hardcoded-color` | `#hex`, `rgb(a)`, or `hsl(a)` color value in custom CSS (outside allowed root variable overrides). |
| `hardcoded-ui-size` | `margin`/`padding`/`gap`/`border-radius`/`font-size`/`box-shadow` with `px` units in custom CSS. |
| `possible-ui-duplicate` | Custom CSS selector containing generic UI words (`btn`, `button`, `modal`, `badge`, `drawer`, `input`, `card`, `table`, `toast`, `sidebar`, `select`, `dropdown`). Never exemptible. |
| `private-style` | Any other custom CSS rule (the **only** rule eligible for `.kiln/private-styles.json` registration; see [Private Style Registry](feedback.md)). |
| `custom-css-bloat` | `.css` file with **> 30** effective non-token lines (excluding blank lines, comments, `@`-lines, `{`/`}`-only lines, and `--kiln-*` variable declarations). |

### Allowed CSS Exceptions (Silently Passed)

1. `.my-app.kiln-admin` or `.kiln-admin.my-app` containing **only** `--kiln-primary`, `--kiln-primary-hover`, `--kiln-primary-active`, `--kiln-primary-soft`, `--kiln-primary-border` — plus `--kiln-host-top` **only when `--host web`**.
2. Exact rule `:where(.kiln-admin a) { text-decoration: none; }`.

### Coverage Gaps (`uncovered`, exit `2`)

- Missing/invalid `--host`, zero scanned files, missing `--expect` file, or unknown CLI flag.
- Missing, invalid, or ambiguous `assets/kiln-ui/manifest.json`, or `--assets` pointing to the tool's own `dist/`.
- Version/`buildId` mismatch, missing/tampered asset SHA-256 (verified against `icons/kiln-ui.svg`, `icons/LUCIDE-LICENSE.txt`, optional `icons/kiln-brands.svg`, and present normal / `.min` CSS & JS files; `kiln-ui-wp.*` required for `wp`), or tampered `kit.json` files inside an offline kit.
- Missing or invalid `--config` / `.kiln/audit.json` (bad JSON, non-object, or non-string-array `include`/`exclude`).
- Unexcluded **symlinks**.
- Unexcluded unsupported template/style extensions: `.vue`, `.svelte`, `.astro`, `.twig`, `.hbs`, `.liquid`, `.scss`, `.less`, `.sass`, `.phtml`, `.erb`.
- CSS constructs needing extra context: `@import`, `@layer`, `@media`, `@supports`, `@container`, `@keyframes`, nested blocks (`{...{`), or nested selectors (`&.`, `&:`, `&#`).

### Informational `manual[]` Triggers

The report always appends a baseline manual check reminder (runtime loading, auth/capabilities, save/reload persistence, focus return, narrow viewport). Additional `manual[]` notes appear for:

- Dynamic `class`/`className`/`style` interpolations, `.classList.`, or `.innerHTML =`;
- Dynamic expressions (`<`, `{`, `` ` ``) in enumerated `data-kiln-*` attributes;
- Complex/malformed `kiln-*` class tokens;
- Template expressions (`${...}`), `style.<prop>`, or `setAttribute(` inside scripts or inline `on*` handlers.
