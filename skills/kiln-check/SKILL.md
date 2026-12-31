---
name: kiln-check
description: Run a global read-only Kiln UI compliance and 4-Gate full-page component-fit inspection across code, live browser DOM/stylesheets, and representative screenshots to catch omitted pages, makeshift component pairings, AI self-made styles, Tailwind/Bootstrap drift, rogue controls, CSS overrides, broken SVG sprites, and visual patchwork. Trigger when the user asks to check, inspect, or audit a Kiln UI project, or when the target project contains assets/kiln-ui/manifest.json or KilnAssets.php.
---

# Kiln Check — Global Anti-Drift & 4-Gate Component-Fit Skill

This optional skill is a **thin, version-free pointer** for auditing Kiln UI projects end to end. Always invoke the latest versioned CLI tarball instead of guessing rules from memory.

## Core Guardrails

1. **Read-only inspector by default**: Never edit application files during a check. Deliver the prioritized findings table and official Kiln UI replacements first, then wait for user confirmation before modifying code.
2. **Resolve the latest versioned CLI tarball (defeats `~/.npm/_npx` fixed-URL cache freeze)**:
   ```sh
   KILN_VER=$(node -e 'fetch("https://kilnui.r-66.cn/dist/manifest.json").then(r=>r.json()).then(m=>console.log(m.version))')
   KILN_CLI="https://kilnui.r-66.cn/releases/kiln-admin-ui-${KILN_VER}.tgz"
   ```
   (Fallback when `manifest.json` is unreachable: `npx -y https://kilnui.r-66.cn/cli.tgz <cmd>`, GitHub mirror `npx -y github:limsoo0923-lab/kiln-ui <cmd>`, a configured `kiln-ui` MCP server, or a verified offline kit.)
3. **Never weaken the gate to pass**: Never drop `--strict`, never hide real admin views or custom stylesheets behind `--exclude`, and never register generic UI overrides in `.kiln/private-styles.json`. Pass `--allow-version-mismatch` to `audit` during read-only inspections so projects on an older Kiln UI release still receive a 100% full-file scan instead of skipping source files.
4. **Never touch unrelated projects**: Do not run Kiln UI checks against non-Kiln projects unless the user explicitly asks.

## Scope Routing

- **Targeted single-page / single-module check**: Focus directly on the named files/URLs — run static `audit --allow-version-mismatch --strict` and `verify --strict`, live `inspect` (when available), and check component fit against `spec --registry` without scanning unrelated routes.
- **Project-wide / full-admin audit (default)**: Execute the full **4-Gate Page & Component Fit Protocol** inside Layer 1 so zero pages are missed and zero makeshift patterns slip past syntax-only checks.

## 3-Layer Inspection Funnel

### Layer 1 — Full-Repo Static, Style & 4-Gate Page/Component Fit Inventory

1. **Gate 1 — Exhaustive Page & Surface Inventory (Zero Sampling)**:
   - Enumerate **every** admin page, route, sub-tab / disclosure panel, and Modal / Drawer sub-view, plus WordPress menus, submenus, Meta Boxes, settings pages, and custom list-table columns — alongside all `.css`, `.scss`, `.less`, `.module.css`, and view files (`html`, `php`, `jsx`, `tsx`, `vue`, `svelte`). Never sample "2–4 representative views".
   - Check `.kiln/audit.json` (if present) to verify no admin page or custom CSS file is silently excluded.
2. **Gate 2 — Completeness Cross-Check**:
   - Cross-verify Gate 1 against authoritative entry sources: Web route configs, sidebar navigation, `pages/` / `views/` directories, and hash/tab panels; or WordPress `add_menu_page`, `add_submenu_page`, `add_options_page`, `add_meta_box`, custom column hooks, and AJAX partial templates.
   - Record `Verified N pages / M sub-surfaces against <entry-sources> (0 omitted)`; fill any missed page or sub-surface before moving on.
3. **Run the official static checks & pull the live selection matrix**:
   ```sh
   npx -y "$KILN_CLI" check <project-dir> --host <web|wp> --json
   npx -y "$KILN_CLI" audit <admin-dir> --host <web|wp> --assets <project-dir>/assets/kiln-ui --allow-version-mismatch --strict --lang <en|zh> --json
   npx -y "$KILN_CLI" verify <admin-dir-or-file...> --host <web|wp> --strict --lang <en|zh> --json
   npx -y "$KILN_CLI" template --list
   npx -y "$KILN_CLI" spec --registry
   ```
   (Or MCP `kiln_check`, `kiln_audit({ ..., allowVersionMismatch: true, strict: true })`, `kiln_verify`, `kiln_template({ list: true })`, and `kiln_spec({ registry: true })`. Both `audit` and `verify` honor `.kiln/audit.json` and `--exclude`.)
4. **Focus on self-made style escapes**:
   - `utility-css-drift` — Tailwind / UnoCSS / Bootstrap utility classes leaked into markup or JSX `className={...}`.
   - `bare-native-control` — `<button>`, `<table>`, `<select>`, `<textarea>`, or text `<input>` missing a `.kiln-*` class.
   - `inline-svg-icon` — hand-drawn inline `<svg><path ...>` icons instead of same-origin `kiln-ui.svg` / `kiln-brands.svg` sprite `<use>`.
   - `shared-style-override` / `possible-ui-duplicate` / `private-style` / `custom-css-bloat` / `inline-layout-style`.
   - `nested-card-padding` / `nested-drawer-card` / `nested-self-bordered` / `multiple-primary-buttons`.
5. **Gate 3 — Page-by-Page Skeleton & Component Mapping**:
   - Using `template --list` (12 official starters + component lists), `spec --registry` (decision matrix, 43 confused variants, non-goals), and `spec <keyword>`, assign each page's target shell width, closest official skeleton, and native component replacements while preserving existing routes, capabilities, nonces, and form `name` contracts.
   - **Catch "static-audit 100-score valid, yet makeshift or misfit" patterns**:
     - Flat inline `<input>` walls inside a card -> read-only `.kiln-card-list` + `Drawer` / `Modal`
     - Full-screen `Modal` for inline row delete -> `Popconfirm` (`data-kiln-popconfirm` / `KilnUI.popconfirm`)
     - Bare `<select>` on searchable / long lists -> `Combobox` (`data-kiln-combobox`), or short fixed selects -> `Listbox` (`data-kiln-listbox`)
     - Hand-rolled date inputs -> `.kiln-date-range` / `.kiln-date-picker`
     - Stacked hierarchical checkboxes -> `.kiln-tree[data-kiln-tree]`
     - `.kiln-card` faking KPI stats, callout banners, or empty states -> `.kiln-stat-grid` (or `.kiln-stat-grid--grouped` in-card), `.kiln-notice`, or standalone `.kiln-empty`
     - Plain image-URL text inputs -> `.kiln-media-picker` / `[data-kiln-gallery]`
     - Plain 403 / 404 / 503 copy -> `.kiln-result`
6. **Gate 4 — Independent Adversarial Verification & Anti-Overdesign Check**:
   - **For `>= 3` pages, spawn a fresh, cold-start read-only subagent** (passing the target paths, your Gate 1–3 draft table, and the live `spec --registry` + `template --list` output) to blind-review two things:
     1. **Zero omitted surfaces**: Re-check routes/menus/tabs/drawers/metaboxes for any missed sub-surface.
     2. **Exact component fit & zero overdesign**: Challenge every proposed component against `spec --registry` — editing surfaces (`KilnUI.confirm({ danger })` `Modal` vs row-delete `Popconfirm` vs list-context `Drawer` vs multi-group + preview `.kiln-workbench`), selectors (`.kiln-switch` vs `.kiln-radio` vs `.kiln-choice-cards` vs `.kiln-segmented`; `Listbox` vs `Combobox` vs `Tag Input` vs `Repeater`), 10 nesting rules, max 1 `.kiln-btn--primary` per action area, and **rejecting unneeded showcase components that the page's business flow does not require**.
   - **Single-agent host fallback**: If the current runtime does not support subagents, run an explicit second-pass line-by-line check against `spec --registry` and note `Subagent unavailable — single-agent registry verification pass` in the report summary.

### Layer 2 — Live Browser DOM & Stylesheet Forensics

Run the zero-dependency runtime probe whenever a local server or reachable URL exists:

- **Direct URL (no login required, or cookie/header available)**:
  ```sh
  npx -y "$KILN_CLI" inspect <url...> --host <web|wp> --strict --screenshots <tmp-dir> --lang <en|zh> --json
  ```
- **Authenticated browser tab (WordPress Admin, SaaS dashboard)**: Print the read-only IIFE probe and evaluate it inside the user's already logged-in browser tab (e.g. Ego Lite or Chrome DevTools):
  ```sh
  npx -y "$KILN_CLI" inspect --print-probe --host <web|wp> --lang <en|zh>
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

Deliver a concise **Self-Made Style & 4-Gate Component-Fit Report**:

1. **Completeness Cross-Check & Coverage Summary**:
   - Open full-repo reports with `Verified N pages / M sub-surfaces against <entry-sources> (0 omitted)` (plus Gate 4 verification mode: independent subagent blind review or single-agent fallback).
   - Report scanned scope, excluded/skipped paths, `check`/`audit`/`verify` status (if `check` or `identity.versionMismatch` reports `outdated` / `legacy-1x`, flag the version gap and note `/kiln-update` so newer components become available before refactoring), and whether Layer 2 (DOM probe) and Layer 3 (screenshots) executed.
2. **Gate-4-Verified Page-by-Page Component Fit Table (`0 omitted`)**:
   - One row for **every** inventoried page and sub-surface: **Page / Sub-Surface (`file` or hook)** | **Current Structure & Fit Status** (explicitly flagging pages that pass static syntax yet use makeshift/misfit controls) | **Target Width & 12-Page Skeleton** | **Gate-4 Verified Kiln Replacement (`spec <keyword>`)**.
3. **Prioritized Findings**:
   - **P0 (Blocking / Broken Core)**: Missing Kiln CSS/JS, foreign/host overrides (`shared-style-override`, `foreign-kiln-override`), `wp-shell-leak`, `broken-svg-sprite`, `native-dialog`.
   - **P1 (Self-Made Styles / Drift / Wrong Component Pairing)**: `utility-css-drift`, `runtime-utility-classes`, `rogue-self-styled-element`, `bare-native-control`, `rogue-native-control`, `inline-svg-icon`, `possible-ui-duplicate`, `custom-css-bloat`, `inline-layout-style`, or inverted editing/selection controls (`Modal` vs `Popconfirm` vs `Drawer`, `switch` vs `radio`, etc.).
   - **P2 (Makeshift Pattern / Visual Polish)**: Static-100-score makeshift UI (flat `<input>` walls, bare `<select>`, hand-rolled dates, fake `.kiln-card` stats/notices/empties, image-URL inputs), box-in-box nesting, `token-baseline-drift`, `horizontal-overflow`.
4. **Actionable Columns**: For every finding include **Exact location (`file:line` or DOM selector)**, **Official Kiln UI replacement** (verified via `spec --registry` and `spec <keyword>` while preserving existing form `name`s/nonces), and **Resolution path** (`audit --fix`, refactor markup/CSS, or register verified domain CSS in `.kiln/private-styles.json` via `spec --feedback`).

## Reference Links

- [AGENTS.md](https://kilnui.r-66.cn/AGENTS.md) — Hard rules, dual-host matrix, CLI overview
- [Component Registry](https://kilnui.r-66.cn/docs/ai/registry.md) — Component selection matrix and counterexamples (or `spec --registry`)
- [Static Audit Reference](https://kilnui.r-66.cn/docs/ai/audit.md) — Static audit, `verify`, and `inspect` rule reference
- [Private Style Registry](https://kilnui.r-66.cn/docs/ai/feedback.md) — `.kiln/private-styles.json` 13-field contract (or `spec --feedback`)
- [Controlled Upgrade Skill](https://kilnui.r-66.cn/skills/kiln-update/SKILL.md) — Controlled in-place upgrade workflow (`/kiln-update`) when `check` flags an outdated install
