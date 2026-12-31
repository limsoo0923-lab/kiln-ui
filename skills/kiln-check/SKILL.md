---
name: kiln-check
description: Run a global read-only Kiln UI compliance inspection across code, live browser DOM/stylesheets, and representative screenshots to catch AI self-made styles, Tailwind/Bootstrap drift, rogue controls, CSS overrides, broken SVG sprites, and visual patchwork. Trigger when the user asks to check, inspect, or audit a Kiln UI project, or when the target project contains assets/kiln-ui/manifest.json or KilnAssets.php.
---

# Kiln Check — Global Anti-Drift & Visual Compliance Skill

This optional skill is a **thin, version-free pointer** for auditing Kiln UI projects end to end. Always invoke the live CLI instead of guessing rules from memory.

## Core Guardrails

1. **Read-only inspector by default**: Never edit application files during a check. Deliver the prioritized findings table and official Kiln UI replacements first, then wait for user confirmation before modifying code.
2. **Always pull live official tooling**: Prefer `npx -y https://kilnui.r-66.cn/cli.tgz <check|audit|verify|inspect|spec|template>` (no git or npm account needed; GitHub mirror: `npx -y github:limsoo0923-lab/kiln-ui`). Offline fallback: verified local checkout or offline kit per [`AGENTS.md` §0](../../AGENTS.md).
3. **Never weaken the gate to pass**: Never drop `--strict`, never hide real admin views or custom stylesheets behind `--exclude`, and never register generic UI overrides in `.kiln/private-styles.json`.
4. **Never touch unrelated projects**: Do not run Kiln UI checks against non-Kiln projects unless the user explicitly asks.

## 3-Layer Inspection Funnel

### Layer 1 — Full-Repo Static & Style Inventory

1. **Inventory every stylesheet & admin view**: Locate all `.css`, `.scss`, `.less`, `.module.css`, and template/view files (`html`, `php`, `jsx`, `tsx`, `vue`, `svelte`). Check `.kiln/audit.json` (if present) to verify no admin page or custom CSS file is silently excluded.
2. **Run the official static checks**:
   ```sh
   npx -y https://kilnui.r-66.cn/cli.tgz check <project-dir> --host <web|wp> --json
   npx -y https://kilnui.r-66.cn/cli.tgz audit <admin-dir> --host <web|wp> --assets <project-dir>/assets/kiln-ui --strict --lang <en|zh> --json
   npx -y https://kilnui.r-66.cn/cli.tgz verify <admin-dir-or-file...> --host <web|wp> --strict --lang <en|zh> --json
   ```
3. **Focus on self-made style escapes**:
   - `utility-css-drift` — Tailwind / UnoCSS / Bootstrap utility classes leaked into markup or JSX `className={...}`.
   - `bare-native-control` — `<button>`, `<table>`, `<select>`, `<textarea>`, or text `<input>` missing a `.kiln-*` class.
   - `inline-svg-icon` — hand-drawn inline `<svg><path ...>` icons instead of same-origin `kiln-ui.svg` / `kiln-brands.svg` sprite `<use>`.
   - `shared-style-override` / `possible-ui-duplicate` / `private-style` / `custom-css-bloat` / `inline-layout-style`.
   - `nested-card-padding` / `nested-drawer-card` / `nested-self-bordered` / `multiple-primary-buttons`.

### Layer 2 — Live Browser DOM & Stylesheet Forensics

Run the zero-dependency runtime probe whenever a local server or reachable URL exists:

- **Direct URL (no login required, or cookie/header available)**:
  ```sh
  npx -y https://kilnui.r-66.cn/cli.tgz inspect <url...> --host <web|wp> --strict --screenshots <tmp-dir> --lang <en|zh> --json
  ```
- **Authenticated browser tab (WordPress Admin, SaaS dashboard)**: Print the read-only IIFE probe and evaluate it inside the user's already logged-in browser tab (e.g. Ego Lite or Chrome DevTools):
  ```sh
  npx -y https://kilnui.r-66.cn/cli.tgz inspect --print-probe --host <web|wp> --lang <en|zh>
  ```
- **What the probe catches that static scans miss**:
  - `foreign-kiln-override` (non-Kiln stylesheet overriding `.kiln-*` / `[data-kiln-*]`), `missing-kiln-css`, `missing-kiln-js`, `wp-shell-leak`, `custom-css-runtime-bloat` (including Tailwind `--tw-*` rules).
  - `runtime-utility-classes`, `runtime-inline-layout-style`, `rogue-native-control`, `rogue-self-styled-element` (containers without `kiln-*` carrying `>= 2` computed visual shell traits such as bg/border/shadow/radius/padding).
  - `broken-svg-sprite` (measures inner `<use>` rect to catch 0×0 missing symbols or cross-origin sprites), `inline-svg-icon-runtime`, `token-baseline-drift`, `horizontal-overflow` (desktop + mobile), and `console-error`.
- **When no live environment exists**: Degrade explicitly to Layer 1 and print clearly in the report: `Runtime DOM forensics and visual screenshots were not executed.` Never pretend live checks passed.

### Layer 3 — Targeted Visual Review (2–3 Screenshots Max)

Only after Layers 1 & 2 finish, inspect the desktop (`1440×900`) and mobile (`390×844`) screenshots (plus 1 open Drawer/Modal if relevant). Do **not** rely on screenshots to count pixels or verify class names — look strictly for issues code probes miss:

- `.kiln-card` misused to fake KPI stat cards (should be `.kiln-stat-grid`), fake callouts (`.kiln-notice`), or fake empty states (`.kiln-empty`).
- Visual patchwork, unbalanced whitespace, competing primary actions, box-in-box nesting, or off-baseline font/surface feel.

## Required Report Format

Deliver a concise **Self-Made Style Red/Black Report**:

1. **Coverage Summary**: Scanned scope, excluded/skipped paths, `check`/`audit`/`verify` status (if `check` reports `outdated` or `legacy-1x`, flag the version gap and note that `/kiln-update` or `kiln-ui update --dry-run` can handle the controlled upgrade), and whether Layer 2 (DOM probe) and Layer 3 (screenshots) executed.
2. **Prioritized Findings**:
   - **P0 (Blocking / Broken Core)**: Missing Kiln CSS/JS, foreign/host overrides (`shared-style-override`, `foreign-kiln-override`), `wp-shell-leak`, `broken-svg-sprite`, `native-dialog`.
   - **P1 (Self-Made Styles / Drift)**: `utility-css-drift`, `runtime-utility-classes`, `rogue-self-styled-element`, `bare-native-control`, `rogue-native-control`, `inline-svg-icon`, `possible-ui-duplicate`, `custom-css-bloat`, `inline-layout-style`.
   - **P2 (Visual Polish / Upgrade)**: Screenshot-spotted patchwork, box-in-box nesting, `token-baseline-drift`, `horizontal-overflow`, opportunities to swap in native components.
3. **Actionable Columns**: For every finding include **Exact location (`file:line` or DOM selector)**, **Official Kiln UI replacement** (verify via [`docs/ai/registry.md`](../../docs/ai/registry.md) or `kiln-ui spec <keyword>`), and **Resolution path** (`audit --fix`, refactor markup/CSS, or register verified domain CSS in `.kiln/private-styles.json` per [`docs/ai/feedback.md`](../../docs/ai/feedback.md)).

## Reference Links

- [`AGENTS.md`](../../AGENTS.md) — Hard rules, dual-host matrix, CLI overview
- [`docs/ai/registry.md`](../../docs/ai/registry.md) — Component selection matrix and counterexamples
- [`docs/ai/audit.md`](../../docs/ai/audit.md) — Static audit, `verify`, and `inspect` rule reference
- [`docs/ai/feedback.md`](../../docs/ai/feedback.md) — Private style registry rules (`.kiln/private-styles.json`)
- [`skills/kiln-update/SKILL.md`](../kiln-update/SKILL.md) — Controlled in-place upgrade workflow (`/kiln-update`) when `check` flags an outdated install
