<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-mark-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo-mark.svg">
  <img src="docs/assets/logo-mark.svg" alt="Kiln UI" width="56" height="56">
</picture>

# Kiln UI

**Lightweight, zero-dependency admin UI for AI coding agents, modern Web Admin apps, and WordPress.**

<sub>`v2.4.5` &nbsp;·&nbsp; 49 KB CSS + 68 KB JS (gzip) &nbsp;·&nbsp; 44 + 58 KB Core &nbsp;·&nbsp; Zero Runtime Dependencies &nbsp;·&nbsp; [MIT License](LICENSE)</sub>

<br>

[Live Site](https://kilnui.r-66.cn/) &nbsp;·&nbsp; [Component Gallery](https://kilnui.r-66.cn/docs.html) &nbsp;·&nbsp; [12-Page Store Demo](https://kilnui.r-66.cn/docs/templates/dashboard.html) &nbsp;·&nbsp; [`AGENTS.md`](AGENTS.md) &nbsp;·&nbsp; [简体中文](README.zh-CN.md)

</div>

---

One vanilla CSS, JavaScript, and SVG core drives both standalone web consoles and WordPress plugin screens. WordPress adds one optional adapter (`kiln-ui-wp.min.*`) only on pages that need it.

## At a Glance

| Pillar | What You Get |
| --- | --- |
| **Compact Core** | ~49 KB CSS + ~68 KB JS gzipped (`esbuild` dev minification); paired slim `kiln-admin-ui/core` + `core.css` is ~44 KB CSS + ~58 KB JS (~102 KB total gz, SSR-safe, zero runtime deps). |
| **Dual-Host Native** | Built for standalone Web Admin, embedded frameworks (React / Vue / Svelte), and scoped WordPress admin screens. |
| **AI-Native Protocol** | Single entry [`AGENTS.md`](AGENTS.md), on-demand `spec` & `template` CLI lookups, Agent Skill, and a local zero-dependency MCP server. |
| **Dual Pre-Delivery Gates** | `audit --strict` catches hallucinated classes and missing structure; `verify --strict` validates runtime contracts and load order. |

## Scope & Non-Goals

- **Positioning**: Restraint-first, light-baseline admin UI using system fonts and zero runtime dependencies for Web Admin and WordPress plugin screens — built assets can be vendored directly into your repository with no upstream dependency chain to break.
- **Explicit non-goals**: No built-in dark-mode token system, no bundled Web fonts, and no highly stylized consumer or marketing layouts.
- **Framework integration**: Intentionally ships no React / Vue / Svelte wrapper components; mount the single vanilla core via native DOM + `KilnUI.init()` / `destroy()` (see `docs/examples/`).
- **Charts & rich text**: Ships lightweight CSS progress/bar primitives only; mount dedicated libraries (e.g., ECharts, Chart.js, or rich-text editors) inside `.kiln-card` per [`docs/ai/feedback.md`](docs/ai/feedback.md).

---

## Quick Start

### A. Hand Off to an AI Agent

Point your coding agent at [`AGENTS.md`](AGENTS.md) — ready-to-paste prompts and offline templates live in [`docs/ai/prompts.md`](docs/ai/prompts.md). Agents can run the unified CLI directly with no git clone or npm account:

```sh
# Verified tarball (SHA-256: https://kilnui.r-66.cn/cli.sha256)
npx -y https://kilnui.r-66.cn/cli.tgz spec drawer
npx -y https://kilnui.r-66.cn/cli.tgz mcp

# GitHub mirror
npx github:limsoo0923-lab/kiln-ui mcp
```

> [!TIP]
> Before shipping, run both `audit --strict` and `verify --strict`. Together they catch invented `.kiln-*` classes, broken overlay/form structure, and WordPress asset load-order mistakes.

### B. Initialize in an Existing Project

```sh
# Copy dist/ assets and generate host scaffolding
node scripts/init-project.mjs ../my-web-admin --host web --starter
node scripts/init-project.mjs ../my-wp-plugin --host wp --prefix my_shop

# Verify before delivery (unified CLI: kiln-ui check / init / spec / template / audit / verify / mcp)
node scripts/audit-plugin.mjs ../my-web-admin --host web --assets ../my-web-admin/assets/kiln-ui --strict
node scripts/audit-plugin.mjs ../my-wp-plugin --host wp --assets ../my-wp-plugin/assets/kiln-ui --strict
```

---

## Dual-Host Setup

See [`docs/INTEGRATION.md`](docs/INTEGRATION.md) for dynamic DOM lifecycle, embedded views, CSP, and troubleshooting.

| Host | Assets | Root Container | Load Order |
| --- | --- | --- | --- |
| **Web Admin** | `kiln-ui.min.css`, `kiln-ui.min.js`, `icons/`, `manifest.json` | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | Standard (or embedded `.kiln-admin > .kiln-shell`) |
| **WordPress** | Core + `kiln-ui-wp.min.*` via [`docs/wp-helper.php`](docs/wp-helper.php) | `<div class="wrap kiln-admin"><div class="kiln-shell">…</div></div>` | CSS: core → wp &nbsp;·&nbsp; JS: wp → core → plugin |

```html
<!-- Modern Web Admin (keep relative icons/ and manifest.json paths) -->
<link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui.min.css">
<script defer src="/assets/kiln-ui/js/kiln-ui.min.js"></script>
```

- **ESM / bundlers**: Install via versioned tarball `npm i https://kilnui.r-66.cn/releases/kiln-admin-ui-2.4.5.tgz` (do not install the unrelated `kiln-ui` npm package), then `import KilnUI, { toast, modal } from 'kiln-admin-ui'` (full, ~68 KB JS gz) or `'kiln-admin-ui/core'` + `'kiln-admin-ui/core.css'` (~58 KB JS + ~44 KB CSS gz, omits `aiStage`, `aiStream`, `watermark`, `countUp`, `affix`, `border-beam`, and phone preview frame).
- **WordPress meta boxes & terms**: Use `<div class="kiln-admin kiln-admin--embedded">…</div>` inside the existing WP `<form>`, and call `wp_enqueue_media()` for `[data-kiln-media-picker]`.

### Brand Color Override

```css
.my-console.kiln-admin {
  --kiln-primary: #3b5bdb;
  --kiln-primary-hover: #2f4cc4;
  --kiln-primary-active: #2640ab;
  --kiln-primary-soft: rgba(59, 91, 219, 0.08);
  --kiln-primary-border: rgba(59, 91, 219, 0.24);
}
```

---

## Core JavaScript API

Full DOM contracts, 160 SVG icons (152 UI + 8 brand), and event signatures are documented in [`docs/SPEC.md`](docs/SPEC.md).

| API | Purpose |
| --- | --- |
| `KilnUI.init(root = document)` / `destroy(root)` | Idempotently binds controls in a container, or cleans up portals and observers before DOM swaps |
| `KilnUI.configure({ spriteUrl, toastPosition, i18n })` | Overrides SVG sprite path, toast placement (`'top'` / `'bottom-right'`), or locale copy |
| `KilnUI.syncTheme(sourceEl)` | Syncs updated `--kiln-primary*` tokens to `.kiln-portal` overlays after theme changes |
| `KilnUI.toast.show(options)` / `update` / `dismiss` / `clear` | Global notifications with in-place updates for async tasks |
| `KilnUI.modal.open(id, trigger)` / `requestClose()` / `close()` | Centered modal control with unsaved-change guard support |
| `KilnUI.drawer.open(id, trigger)` / `requestClose()` / `close()` | Slide-over detail and filter drawers (380 / 540 / 640 px) |
| `KilnUI.confirm(options, trigger)` / `prompt(options, trigger)` | Promise-based confirmation (optional verification code) and single-field prompt |
| `KilnUI.copy(text, options)` | Clipboard copy with automatic toast feedback |
| `KilnUI.forms.markClean(form)` / `isDirty(form)` | Manages dirty-state tracking for `form[data-kiln-unsaved-guard]` |

---

## Multi-Model AI Benchmark (v2.2.0)

Single-run smoke benchmark across 3 tasks (`web-orders`, `react-coupons`, `wp-sync`) in isolated sandboxes with `AGENTS.md` + the `kiln-ui` CLI, locked first-draft reports, independent re-runs, and real Chromium checks on `web-orders`. Treat this as a toolchain smoke check, not a statistical leaderboard. Full protocol: [`docs/ai/eval-report.md`](docs/ai/eval-report.md).

| Vendor / Model | First-Pass Both | Avg. Heal Rounds | Final Dual Gate | Real Chromium (`web-orders`) |
| --- | :---: | :---: | :---: | --- |
| Anthropic `Claude Sonnet 5.5 (High)` | `1/3` (`33.3%`) | `0.67` | `3/3` (`100/100`) | Pass (`0` JS err, `0` biz 404, no overflow) |
| Google `Gemini Helium (High)` | `3/3` (`100%`) | `0.33` | `3/3` (`100/100`) | Pass (`0` JS err, `0` biz 404, no overflow) |
| OpenAI `gpt-6.2-sol` (`codex-cli 0.177.4`, `ultra`) | `2/3` (`66.7%`) | `0.33` | `3/3` (`100/100`) | Pass (`0` JS err, `0` biz 404, no overflow) |

**Combined:** `6/9` (`66.7%`) first-pass both · `0.44` avg. heal rounds (`--fix` unused) · `9/9` final independent pass · `0` hallucinated `kiln-*` classes (`codex` used `126,313` total tokens).

- **Fixed post-benchmark** (with regression tests in [`docs/ai/eval-report.md`](docs/ai/eval-report.md)): the `native-dialog` false positive on TypeScript interface method signatures, and static scanning of explicit `kiln-*--*` BEM modifier literals (e.g., `kiln-status--primary`) inside JS/TS string literals.
- **Remaining static-audit boundaries**: arbitrary runtime string concatenation (e.g., template-interpolated class names) cannot be proven statically, so pair `audit --strict` with `verify --strict`.
- **Workflow discipline matters**: skipping `spec` lookup on WordPress still led to occasional class hallucinations (`.kiln-switch__track`, `.kiln-help`).

---

<details>
<summary><strong>Local Development, Testing & Offline Kit</strong></summary>

<br>

```sh
# Preview component gallery and 12-page store demo (http://127.0.0.1:4182/)
npm run preview

# Rebuild dist/, compile bilingual docs, run unit tests + zero-dependency Chromium smoke
npm run build && npm test && npm run test:browser

# Package the self-contained offline AI integration kit
npm run kit
```

Browse `index.html` (English landing page), `zh/index.html` (Simplified Chinese landing page), `docs.html` (click **HTML** top-right on any component to copy clean markup), or the [12-page store admin template](docs/templates/dashboard.html) (switch between Modern Admin and WordPress shells from the top bar).

</details>

<details>
<summary><strong>Repository Layout</strong></summary>

<br>

```text
kiln-ui/
├── AGENTS.md                 # Single entry point for AI coding agents (onboarding, dual-host rules, 10 rules, 12-page map)
├── llms.txt                  # AI crawler/agent discovery index (llmstxt.org convention)
├── README.zh-CN.md           # Simplified Chinese README
├── bin/kiln-ui.mjs           # Unified CLI (check / init / update / spec / template / audit / verify / inspect / mcp)
├── skills/kiln-ui/           # Unified Agent Skill router + on-demand references/{check,update}.md
├── index.html                # English landing page (theme studio, dual-host view, AI setup)
├── zh/index.html             # Simplified Chinese landing page
├── docs.html                 # Component gallery (copy clean markup via top-right "HTML")
├── dist/                     # Distributable assets (core CSS/JS, WP adapter, SVG icons, manifest.json)
├── docs/
│   ├── ai/                   # registry.md, public.json, prompts.md, audit.md, feedback.md, eval-report.md
│   ├── assets/               # Brand SVG logos and adaptive favicon (excluded from dist/)
│   ├── templates/            # 12-page linked store admin template (Modern Admin / WP shell switch)
│   ├── SPEC.md               # Component HTML/JS reference with top line-number slice index
│   ├── INTEGRATION.md        # Web Admin & WordPress mounting and dynamic lifecycle guide
│   └── wp-helper.php         # WordPress asset integrity check and page-scoped enqueue helper
└── scripts/
    ├── init-project.mjs      # Copies dist/ and generates starter/helper scaffolding
    ├── audit-plugin.mjs      # Self-healing static auditor for consuming projects
    ├── spec-lookup.mjs       # On-demand EN/ZH SPEC.md slice lookup for AI agents
    ├── mcp-server.mjs        # Zero-dependency local stdio MCP server
    ├── build.mjs             # Zero-dependency bundler and minifier
    └── pack-ai.mjs           # Self-contained offline integration kit builder
```

</details>

---

## License

Released under the [MIT License](LICENSE). Third-party icon and font notices are documented in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
