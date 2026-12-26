[English](README.md) · [简体中文](README.zh-CN.md)

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-mark-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo-mark.svg">
    <img src="docs/assets/logo-mark.svg" alt="Kiln UI" width="44" height="44">
  </picture>
</p>

# Kiln UI

**A lightweight admin dashboard UI component library built for AI agents, modern Web Admin apps, and WordPress admin dashboards** (current version `2.2.0`).

With zero framework dependencies, a single vanilla CSS + JavaScript + SVG core (about **35 KB CSS + 67 KB JS** gzipped; optional slim core **`kiln-admin-ui/core`** is **~54 KB JS** gzipped) powers both standalone web consoles and WordPress plugin screens. WordPress adds one small optional adapter layer (`kiln-ui-wp.min.*`) only on plugin pages that need it.

- **Browse components and copy markup**: Start the local preview and open `index.html` (English default landing page) or `zh/index.html` (Simplified Chinese landing page), browse `docs.html` (click **HTML** in the top-right corner of any component page to view and copy clean markup), or open the [12-page store HTML admin template](docs/templates/dashboard.html) (switch between the Modern Admin and WordPress shells from the top bar).
- **Hand it to AI agents**: Point your coding agent at [`AGENTS.md`](AGENTS.md) (see [`docs/ai/prompts.md`](docs/ai/prompts.md) for the one-click prompt and offline templates). Initialize assets with one command, then run `node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` before shipping to catch invented classes and missing structure.

## Quick Start

```sh
# 1. Preview the component gallery and 12-page store admin demo (default: http://127.0.0.1:4182/)
npm run preview

# 2. Initialize Kiln UI in a project (copies dist/ and generates host scaffolding)
node scripts/init-project.mjs ../my-web-admin --host web --starter
node scripts/init-project.mjs ../my-wp-plugin --host wp --prefix my_shop

# 3. Run strict static auditing before delivery (unified CLI: kiln-ui check / init / spec / audit / mcp)
node scripts/audit-plugin.mjs ../my-web-admin --host web --assets ../my-web-admin/assets/kiln-ui --strict
node scripts/audit-plugin.mjs ../my-wp-plugin --host wp --assets ../my-wp-plugin/assets/kiln-ui --strict

# 4. Or use the zero-dependency unified CLI directly (no git or npm account needed; SHA-256: https://kilnui.r-66.cn/cli.sha256)
npx -y https://kilnui.r-66.cn/cli.tgz spec drawer
npx -y https://kilnui.r-66.cn/cli.tgz mcp
# GitHub mirror: npx github:limsoo0923-lab/kiln-ui mcp

# 5. Rebuild dist/, run tests + zero-dependency Chromium smoke, or package the offline kit
npm run build && npm test && npm run test:browser
npm run kit
```

## Manual Setup for Both Hosts

See [`docs/INTEGRATION.md`](docs/INTEGRATION.md) for lifecycle details, embedded views, and troubleshooting.

### 1. Modern Web Admin

Copy `css/kiln-ui.min.css`, `js/kiln-ui.min.js`, `icons/`, and `manifest.json` from `dist/`, keeping the relative directory layout:

```html
<link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui.min.css">
<script defer src="/assets/kiln-ui/js/kiln-ui.min.js"></script>
```

- **Standalone admin app**: `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` (includes collapsible sidebar and mobile drawer; see [`docs/SPEC.md`](docs/SPEC.md#app-shell)).
- **ESM / bundler import**: `import KilnUI, { toast, modal } from 'kiln-admin-ui'` (full, ~67 KB JS gz, SSR-safe) or `import KilnUI, { toast, modal } from 'kiln-admin-ui/core'` (slim core ~54 KB JS gz without `aiStage`/`aiStream`/`watermark`/`countUp`).
- **Inside an existing admin framework**: Keep the host navigation and wrap only the content area in `<div class="kiln-admin"><div class="kiln-shell">…</div></div>`.

### 2. WordPress Admin Dashboard (Plugins)

Use the generated `KilnAssets.php` from `init-project.mjs --host wp` (or adapt the namespace in [`docs/wp-helper.php`](docs/wp-helper.php)), and enqueue assets only on your target `$hook_suffix` in this order:

1. Styles: `kiln-ui.min.css` → `kiln-ui-wp.min.css`
2. Scripts: `kiln-ui-wp.min.js` → `kiln-ui.min.js` → your plugin script
3. Container: Full pages use `<div class="wrap kiln-admin"><div class="kiln-shell">…</div></div>`; meta boxes and taxonomy fields use `<div class="kiln-admin kiln-admin--embedded">…</div>`.

### 3. Custom Brand Color

```css
.my-console.kiln-admin {
  --kiln-primary: #3b5bdb;
  --kiln-primary-hover: #2f4cc4;
  --kiln-primary-active: #2640ab;
  --kiln-primary-soft: rgba(59, 91, 219, 0.08);
  --kiln-primary-border: rgba(59, 91, 219, 0.24);
}
```

## Core JavaScript API

For full DOM contracts, the whitelist of 152 UI icons + 8 brand icons, and event signatures, see [`docs/SPEC.md`](docs/SPEC.md).

| API | Purpose |
| --- | --- |
| `KilnUI.init(root = document)` / `destroy(root)` | Idempotently initializes interactive controls in a container / cleans up portals and observers before replacing DOM nodes |
| `KilnUI.configure({ spriteUrl, toastPosition, i18n })` | Overrides SVG sprite path, toast position (`'top'` / `'bottom-right'`), or UI copy |
| `KilnUI.syncTheme(sourceEl)` | Syncs updated primary color variables to `.kiln-portal` overlays after runtime theme changes |
| `KilnUI.toast.show(options)` / `update` / `dismiss` / `clear` | Global toasts and in-place updates for async loading states |
| `KilnUI.modal.open(id, trigger)` / `requestClose()` / `close()` | Opens a centered modal, requests close with unsaved-change guard, or force-closes |
| `KilnUI.drawer.open(id, trigger)` / `requestClose()` / `close()` | Controls slide-over detail and filter drawers (380 / 540 / 640px) |
| `KilnUI.confirm(options, trigger)` / `prompt(options, trigger)` | Promise-based confirm dialog (supports confirmation code for destructive actions) and single-field prompt |
| `KilnUI.copy(text, options)` | Clipboard copy with automatic toast feedback |
| `KilnUI.forms.markClean(form)` / `isDirty(form)` | Manages dirty-state tracking for `form[data-kiln-unsaved-guard]` |

## Multi-Model AI Benchmark (v2.2.0)

Single-run 3-task benchmark (`web-orders`, `react-coupons`, `wp-sync`) in isolated sandboxes with `AGENTS.md` + the `kiln-ui` CLI, locked first-draft reports, independent re-runs, and real Chromium checks on `web-orders`. Treat this as a small smoke benchmark, not a statistical leaderboard. Full protocol, findings, and caveats: [`docs/ai/eval-report.md`](docs/ai/eval-report.md).

| Vendor / Model | First-Pass Both | Avg. Heal Rounds | Final Dual Gate | Real Chromium (`web-orders`) |
| --- | --- | --- | --- | --- |
| Anthropic `Claude Sonnet 5.5 (High)` | `1/3` (`33.3%`) | `0.67` | `3/3` (`static-pass`, `100/100`) | Pass (`0` JS err, `0` biz 404, no overflow) |
| Google `Gemini Helium (High)` | `3/3` (`100%`) | `0.33` | `3/3` (`static-pass`, `100/100`) | Pass (`0` JS err, `0` biz 404, no overflow) |
| OpenAI `gpt-6.2-sol` (`codex-cli 0.177.4`, `ultra`) | `2/3` (`66.7%`) | `0.33` | `3/3` (`static-pass`, `100/100`) | Pass (`0` JS err, `0` biz 404, no overflow) |

Combined: **`6/9` (`66.7%`)** first-pass both, **`0.44`** avg. heal rounds (`--fix` unused), **`9/9`** final independent re-run pass, **`0`** hallucinated `kiln-*` CSS classes (`codex` used `126,313` total tokens). Key findings documented openly in the report include a `native-dialog` false positive on a TS interface method signature, an audit blind spot for JS object-literal class names (`kiln-status--primary`), and WP class hallucinations when skipping `spec` lookup (`.kiln-switch__track`, `.kiln-help`).

## Directory Layout

```text
kiln-ui/
├── AGENTS.md                 # Single entry point for AI coding agents (onboarding, dual-host rules, 10 rules, 12-page map)
├── llms.txt                  # AI crawler/agent discovery index following the llmstxt.org convention
├── README.zh-CN.md           # Simplified Chinese README
├── bin/kiln-ui.mjs           # Unified CLI entrypoint (check / init / spec / audit / mcp)
├── skills/kiln-ui/SKILL.md   # Standard Agent Skill (Claude Code, Cursor, Codex, Antigravity)
├── index.html                # English default landing page (live theme studio, dual-host view, AI setup, GitHub)
├── zh/index.html             # Simplified Chinese landing page
├── docs.html                 # Component gallery (click "HTML" in the top-right to view and copy markup)
├── dist/                     # Distributable runtime assets (core CSS/JS, WP adapter, SVG icons, manifest.json)
├── docs/
│   ├── ai/                   # Selection guide (registry.md), machine whitelist (public.json), prompts.md, audit rules
│   ├── assets/               # Brand SVG logo and adaptive favicon (excluded from dist/)
│   ├── templates/            # 12-page linked store HTML admin template (Modern Admin / WP shell switch)
│   ├── SPEC.md               # Component HTML/JS reference (with top line-number slice index)
│   ├── INTEGRATION.md        # Modern Web Admin & WordPress mounting and dynamic lifecycle guide
│   ├── wp-helper.php         # WordPress asset integrity check and page-scoped enqueue helper
└── scripts/
    ├── init-project.mjs      # Copies dist/ and generates starter/helper scaffolding in one command
    ├── audit-plugin.mjs      # Self-healing static auditor for consuming projects
    ├── spec-lookup.mjs       # On-demand EN/ZH SPEC.md slice lookup for AI agents
    ├── mcp-server.mjs        # Zero-dependency local stdio MCP server
    ├── build.mjs             # Zero-dependency bundler and minifier
    └── pack-ai.mjs           # Builds the self-contained offline integration kit
```
