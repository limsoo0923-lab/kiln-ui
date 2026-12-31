# AI Integration Prompts (One-Click & Offline Templates)

The single entry point for coding agents is [`AGENTS.md`](../../AGENTS.md) at the repository root.

## CLI / Skill / MCP Shortcuts (Zero Dependencies, Node 18+)

- **Unified CLI (no git or clone needed, Node 18+)**: Prefer the cache-safe versioned tarball `npx -y https://kilnui.r-66.cn/releases/kiln-admin-ui-2.4.5.tgz <check|init|update|spec|template|audit|verify|inspect|mcp>` (short alias `https://kilnui.r-66.cn/cli.tgz` · [SHA-256](https://kilnui.r-66.cn/cli.sha256) · GitHub mirror: `npx github:limsoo0923-lab/kiln-ui`)
  - `kiln-ui check <PROJECT_DIR> --host <web|wp> --json` — read-only install diagnostics
  - `kiln-ui init <PROJECT_DIR> --host <web|wp> [--prefix <slug>] [--starter]` — copy assets & scaffold
  - `kiln-ui update <PROJECT_DIR> --host <web|wp> [--dry-run] [--sync-helper] [--sync-private-styles] [--json]` — confirmation-gated in-place upgrade (preserves existing asset dir & WP namespace)
  - `kiln-ui spec <keyword>` / `kiln-ui spec --registry` / `kiln-ui spec --wp-helper|--feedback|--list` — on-demand `SPEC.md` slice, decision matrix, WP PHP helper, or private-styles schema lookup
  - `kiln-ui template <query|--list> [--host web|wp] [--skeleton-only]` — clean page starter extraction with static sample rows
  - `kiln-ui audit <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui [--allow-version-mismatch] --strict [--fix] [--dry-run]` — self-healing static audit
  - `kiln-ui verify <admin-dir-or-file...> --host <web|wp> [--exclude <pat>] --strict` — runtime contract verifier (honors `.kiln/audit.json`)
- **Optional Unified Agent Skill** *(for frequent multi-project users only — single version-free thin router `kiln-ui` with on-demand `references/check.md` & `references/update.md`)*: `npx skills add limsoo0923-lab/kiln-ui` (resolves live versioned tarballs via `https://kilnui.r-66.cn/dist/manifest.json` -> `releases/kiln-admin-ui-<ver>.tgz` with `https://kilnui.r-66.cn/cli.tgz` and `github:limsoo0923-lab/kiln-ui` fallbacks, avoiding `~/.npm/_npx` fixed-URL cache freeze and duplicate skill trigger collisions).
- **Local stdio MCP Server**:
  ```json
  {
    "mcpServers": {
      "kiln-ui": {
        "command": "npx",
        "args": ["-y", "https://kilnui.r-66.cn/releases/kiln-admin-ui-2.4.5.tgz", "mcp"]
      }
    }
  }
  ```

## 0. Agent One-Click Onboarding (Recommended Default)

Send either prompt below directly inside your project, with no path placeholders needed. The agent syncs the latest repo, diagnoses the host and install state read-only (**new setup, legacy migration, in-place upgrade, or incremental work**), confirms the plan, initializes assets, and runs the strict static audit:

English:

```text
Read AGENTS.md from https://github.com/limsoo0923-lab/kiln-ui and follow its steps to integrate and configure Kiln UI for this project's admin UI.
```

简体中文:

```text
请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，按照步骤为当前项目的后台接入并配置 Kiln UI。
```

### One-Click Check & Safe Upgrade (Existing Projects)

English:

```text
Check whether this project's Kiln UI installation is outdated using AGENTS.md from https://github.com/limsoo0923-lab/kiln-ui (run check --json read-only first, show me the version diff and any WP helper or private-styles drift, and upgrade in place + run strict audit only after I confirm).
```

简体中文:

```text
请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，先只读检查当前项目的 Kiln UI 是否有新版（运行 check --json，列出版本差异、WP 助手与私有样式漂移），等我确认后再原地升级并跑通严格审计。
```

## Pre-Flight & Edge-Case Checklist (All Modes)

Before editing any file, confirm these guardrails (full rules live in [`AGENTS.md`](../../AGENTS.md), [`docs/INTEGRATION.md`](../INTEGRATION.md), and [`docs/ai/audit.md`](audit.md)):

- **Environment & root**: Verify Node.js **18+**. In monorepos or mixed frontend+admin repos, identify the real `<PROJECT_DIR>` root and add `.kiln/audit.json` (`include`/`exclude`) for `public/`, `emails/`, `vendor/`, `.vue`, `.svelte`, and `.scss` so they do not trigger `uncovered`.
- **Safe asset path & integrity**: Run `init-project.mjs --check --json` first; pass `--assets-dir <orig-path>` when an existing install sits outside `assets/kiln-ui` to avoid duplicate folders. **Never edit or prune** files inside `assets/kiln-ui/` — including non-`.min` files (used by WordPress `SCRIPT_DEBUG`), `icons/LUCIDE-LICENSE.txt`, and `manifest.json` (any change breaks SHA-256 verification and silently disables WP `enqueue()`).
- **SPA / dynamic DOM lifecycle**: Call `KilnUI.destroy` before replacing partial DOM and `KilnUI.init` after mounting. Keep `.kiln-modal` / `.kiln-drawer` outside frequently re-rendered subtrees so focus return stays intact.
- **Locale, multi-root & SVG sprites**: `<html lang>` auto-detects `en*` / `zh*` (override via `KilnUI.configure({ locale, i18n, root })`). On pages with multiple `.kiln-admin` roots, pass `{ root }` on async feedback calls. Keep SVG sprites **same-origin** (cross-origin CDNs break `<use href>`) and never mount inside Shadow DOM.
- **Scope boundary**: Pause and ask the user before adding third-party functional libraries (charts, rich-text editors) or domain-specific CSS. If approved, wrap in `.kiln-card`, use `--kiln-*` tokens only, and register private rules in `.kiln/private-styles.json` per [`docs/ai/feedback.md`](feedback.md). Never override `--kiln-host-top` on WordPress.

## 1. Offline: Full-Project / Full-Plugin Admin Migration

> Migrate all admin pages in `<PROJECT_DIR>` to Kiln UI 2.4.5 (host: [Modern Web Admin / WordPress plugin admin], Kiln UI directory: `<KILN_DIR>`).
> Follow these 4 phases in order. Do not skip phase 1 and edit code right away:
> 1. **Read-only inventory and plan**: Read `<KILN_DIR>/AGENTS.md` and `<KILN_DIR>/docs/ai/registry.md`. Run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> --check --json` read-only. Pinpoint `<PROJECT_DIR>` root (especially in monorepos), list every admin page, route/menu entry, capability and nonce check, form field `name`, async partial-render target, legacy CSS/JS dependency, and frontend/email/vendor/framework directory to exclude in `.kiln/audit.json`. Output an **old page → Kiln skeleton mapping table** and batch plan, and wait for my confirmation before editing.
> 2. **Initialize runtime assets**: If Kiln UI is not installed yet, run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <plugin-prefix>] [--assets-dir <rel-dir>]` to copy dist files and generate host scaffolding. Keep all copied files intact (including non-`.min` files and `manifest.json`).
> 3. **Migrate page by page in confirmed batches**: Match the closest layout in `<KILN_DIR>/docs/templates/`, and use the line-number index at the top of `<KILN_DIR>/docs/SPEC.md` to slice-read only the component HTML/JS APIs you need (do not read the whole file; consult `docs/ai/public.json` only if the auditor flags an unknown class). Use only public `.kiln-*` classes and the 152 UI icon whitelist. Preserve existing routes, capabilities, nonces, field `name` attributes, and backend save contracts. Set `<html lang>` or `KilnUI.configure({ locale })` intentionally, pair partial DOM replacement with `KilnUI.destroy` before and `KilnUI.init` after, and pause to ask before adding any 3rd-party library or private CSS. Remove replaced legacy styles once verified.
> 4. **Strict static audit and live checks**: Run `node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` until it reports `static-pass` (exit `0`: 0 errors, 0 warnings). Exclude frontend, email, or unmigrated legacy directories with `--exclude <dir-or-pattern>` or `.kiln/audit.json` (`include`/`exclude`). Finish by verifying narrow-viewport reflow, `Esc` close with focus return, save/reload persistence, failure retry, and (on WP) `KilnAssets::ready()`.

## 2. Offline: Build New Admin Pages from Scratch

> Build [page name and core actions] in `<PROJECT_DIR>` from scratch with Kiln UI 2.4.5 (host: [Modern Web Admin / WordPress plugin admin], Kiln UI directory: `<KILN_DIR>`).
> 1. Read `<KILN_DIR>/AGENTS.md`. If assets are not installed yet, run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <plugin-prefix>]` to initialize files and scaffolding. Do not modify or prune any file inside `assets/kiln-ui/` (including non-`.min` files and `manifest.json`).
> 2. Select public components via `<KILN_DIR>/docs/ai/registry.md`, match the closest skeleton in `<KILN_DIR>/docs/templates/`, and slice-read HTML/JS APIs from `<KILN_DIR>/docs/SPEC.md` using its top line-number index (check `docs/ai/public.json` only if the auditor flags an unknown class).
> 3. Use only public `.kiln-*` classes and the 152 UI icon whitelist (same-origin SVG sprite). Do not add external UI frameworks, hand-write generic control CSS, call native `alert/confirm`, or omit `<button type="button">`. Stop and ask before adding any 3rd-party chart/rich-text library or private CSS. Pair dynamic DOM updates with `KilnUI.destroy` / `KilnUI.init`, and configure `<html lang>` or `KilnUI.configure({ locale })` if needed.
> 4. Before delivery, run `node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` until `static-pass` (exit `0`: 0 errors, 0 warnings), and verify narrow-viewport reflow, `Esc` close with focus return, save/reload persistence, and failure retry.

## 3. Offline: Single-Page Migration or Partial Component Integration

> Update [target file and location] in `<PROJECT_DIR>` to migrate a single page or add Kiln UI 2.4.5 components (for example: adaptive data table / slide-over detail drawer / split workbench / sticky save bar) (host: [Modern Web Admin / WordPress plugin admin], Kiln UI directory: `<KILN_DIR>`).
> 1. Read `<KILN_DIR>/AGENTS.md` and run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> --check --json`. If not installed, run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <plugin-prefix>] [--assets-dir <rel-dir>]` first. Do not prune non-`.min` files or `manifest.json`.
> 2. Pick components in `<KILN_DIR>/docs/ai/registry.md` and slice-read their HTML/JS APIs from `<KILN_DIR>/docs/SPEC.md`. Preserve routes, capabilities, nonces, and field `name` attributes. For embedded fragments, use `.kiln-admin--embedded` (do not wrap in a full-page shell). Call `KilnUI.destroy` before async DOM replacement and `KilnUI.init` after, keep modals/drawers outside re-rendered subtrees, pass `{ root }` if multiple `.kiln-admin` roots exist, and stop to ask before adding 3rd-party libraries or private CSS.
> 3. Before delivery, run `node <KILN_DIR>/scripts/audit-plugin.mjs <target-dir-or-file> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` (add `--exclude` or `.kiln/audit.json` if adjacent files are non-admin) until `static-pass` (exit `0`: 0 errors, 0 warnings), and confirm focus return, form sync, and narrow-viewport usability.

## 4. Offline: In-Place Upgrade of an Outdated Kiln UI Install

> Upgrade the existing Kiln UI installation in `<PROJECT_DIR>` in place to 2.4.5 (host: [Modern Web Admin / WordPress plugin admin], Kiln UI directory: `<KILN_DIR>`, current assets dir: [default `assets/kiln-ui` or custom path]).
> 1. Read `<KILN_DIR>/AGENTS.md` §0 and run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <orig-path>] --check --json` read-only to report old → new version/`buildId`, duplicate copies, WP `includes/KilnAssets.php` drift, and stale `buildId` entries in `.kiln/private-styles.json`. Wait for my confirmation before editing.
> 2. After confirmation, re-run `init-project.mjs` with the existing `--assets-dir <orig-path>` to atomically overwrite assets (keep all copied files intact, including non-`.min` assets and `manifest.json`) and remove duplicate old copies. For WordPress, apply a minimal merge to `includes/KilnAssets.php` from `<KILN_DIR>/docs/wp-helper.php` (keeping `VERSION` aligned with `manifest.json`, never overriding `--kiln-host-top`). Review `.kiln/private-styles.json`: remove `temporary` entries now covered by built-in components and update `buildId` for retained entries.
> 3. Run `node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/<assets-dir> --strict` (using `.kiln/audit.json` or `--exclude` for non-admin folders) and fix all violations until `static-pass` (exit `0`: 0 errors, 0 warnings). Verify narrow-viewport reflow, `Esc` focus return, save/reload persistence, failure retry, and (on WP) `KilnAssets::ready()`. At the end, list optional suggestions for replacing legacy hand-coded controls with built-in components without expanding scope unasked.
