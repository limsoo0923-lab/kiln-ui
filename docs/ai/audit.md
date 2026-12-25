# Static Audit for Web and WordPress Installs

[AI Entry Point](../../AGENTS.md) · [Component Registry](registry.md) · [Private Style Registry](feedback.md) · [Audit Script](../../scripts/audit-plugin.mjs)

Applies to `2.1.0`. Run against your **actual application source directories or files** (do not point `--assets` at this repo's own `dist/`). Multiple target paths are supported in a single run:

```sh
# Strict audit for a Modern Web Admin project
node <KILN_DIR>/scripts/audit-plugin.mjs <PROJECT_DIR> --host web --assets <PROJECT_DIR>/assets/kiln-ui --expect index.html --strict

# Strict audit for a WordPress plugin (multiple dirs + --exclude for frontend/email/legacy folders)
node <KILN_DIR>/scripts/audit-plugin.mjs <PROJECT_DIR>/admin <PROJECT_DIR>/includes/admin-views --host wp --assets <PROJECT_DIR>/assets/kiln-ui --exclude public/ --exclude emails/ --strict
```

## Scope Control: `--exclude` and `.kiln/audit.json`

For staged migrations or mixed frontend/admin repos, define the admin scan boundary via CLI flags or a config file:

- **Repeatable CLI exclusions**: Pass multiple `--exclude <pattern>` flags (directory names, relative paths, or globs such as `--exclude public/ --exclude emails/ --exclude "*.scss"`).
- **Project-level config**: Add `.kiln/audit.json` at the project root (or point to one with `--config <path>`) to declare `include` and `exclude` rules:
  ```json
  {
    "include": ["admin/", "includes/admin-views/"],
    "exclude": ["public/", "emails/", "vendor/", "*.scss"]
  }
  ```
- **Strict boundaries**: Excluded paths will not trigger `uncovered` (such as unsupported `.scss` / `.vue` extensions) or legacy frontend style violations. Code inside the included admin scope stays under full `--strict` enforcement.
- **Asset discovery from subdirectories**: When scanning only a subdirectory (such as `admin/`) without `--assets`, the script walks upward to locate `assets/kiln-ui/manifest.json`. Passing `--assets <PROJECT_DIR>/assets/kiln-ui` explicitly is recommended.

## Status Codes & Blocking Rules

- **`static-pass` (exit `0`)**: Version and `dist/manifest.json` SHA-256 checks passed, with **0 errors and 0 review warnings**.
- **`error` / `review` under `--strict` (exit `1`)**: Triggered by any of the following violations:
  - Unknown `.kiln-*` class names, `data-kiln-*` attributes, enum values, `KilnUI.*` methods, or hand-written `internal` runtime classes;
  - SVG `#symbol` references outside the whitelist of 152 UI icons and 8 brand icons;
  - Missing `type="button"` on non-submit buttons, missing `<template data-kiln-repeater-template>` inside `[data-kiln-repeater]`, or missing `[data-kiln-tag-value]` inside `[data-kiln-tag-input]`;
  - Box-in-box nesting (tables/filter bars inside plain `.kiln-card__body` instead of `--flush`, or `.kiln-card` directly inside `.kiln-drawer__body`);
  - Native `alert()` / `confirm()` / `prompt()`, external UI frameworks, copied doc/demo scripts (`wp-sim.js` / `suite-store.js` / `docs.*`), inline layout `style="..."`, or overrides of shared selectors.
- **`uncovered` (exit `2`)**: Missing `--host`, zero scanned files, missing `--expect` file, SHA-256 mismatch on installed assets, or unexcluded unsupported single-file component templates (such as `.vue`). Fix the coverage scope or exclusions before re-running.
- **Required manual checks**: After passing the static audit, verify narrow-viewport layout, `Esc` close with focus return, real capability/permission checks, save/reload persistence, and failure retry in a browser.
