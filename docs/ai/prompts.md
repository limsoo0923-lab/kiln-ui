# AI Integration Prompts (One-Click & Offline Templates)

The single entry point for coding agents is [`AGENTS.md`](../../AGENTS.md) at the repository root.

## 0. Agent One-Click Onboarding (Recommended Default)

Send either prompt below directly inside your project, with no path placeholders needed. The agent syncs the latest repo, diagnoses the host and install state read-only (**new setup, legacy migration, in-place upgrade, or incremental work**), confirms the plan, initializes assets, and runs the strict static audit:

English:

```text
Read AGENTS.md from https://github.com/limsoo0923-lab/kiln-ui and follow its steps to integrate and configure Kiln UI in this project.
```

简体中文:

```text
请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，按照步骤为当前项目接入并配置 Kiln UI。
```

## 1. Offline: Full-Project / Full-Plugin Admin Migration

> Migrate all admin pages in `<PROJECT_DIR>` to Kiln UI 2.1.0 (host: [Modern Web Admin / WordPress plugin admin], Kiln UI directory: `<KILN_DIR>`).
> Follow these 4 phases in order. Do not skip phase 1 and edit code right away:
> 1. **Read-only inventory and plan**: Read `<KILN_DIR>/AGENTS.md` and `<KILN_DIR>/docs/ai/registry.md`. Scan `<PROJECT_DIR>` read-only for every admin page, route/menu entry, capability and nonce check, form field, async partial-render target, legacy CSS/JS dependency, and frontend/email/third-party directory to exclude. Output an **old page → Kiln skeleton mapping table** and batch plan, and wait for my confirmation before editing.
> 2. **Initialize runtime assets**: If Kiln UI is not installed yet, run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <plugin-prefix>]` to copy dist files and generate host scaffolding.
> 3. **Migrate page by page in confirmed batches**: Match the closest layout in `<KILN_DIR>/docs/templates/`, and use the line-number index at the top of `<KILN_DIR>/docs/SPEC.md` to slice-read only the component HTML/JS APIs you need (do not read the whole file; consult `docs/ai/public.json` only if the auditor flags an unknown class). Use only public `.kiln-*` classes and the 152 UI icon whitelist. Preserve existing routes, capabilities, nonces, field `name` attributes, and backend save contracts. Pair partial DOM replacement with `KilnUI.destroy` before and `KilnUI.init` after. Remove replaced legacy styles once verified.
> 4. **Strict static audit and live checks**: Run `node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` until it reports `static-pass` (0 errors, 0 warnings). Exclude frontend, email, or unmigrated legacy directories with `--exclude <dir-or-pattern>` or `.kiln/audit.json` (`include`/`exclude`). Finish by verifying narrow-viewport reflow, `Esc` close with focus return, save/reload persistence, and failure retry.

## 2. Offline: Build New Admin Pages from Scratch

> Build [page name and core actions] in `<PROJECT_DIR>` from scratch with Kiln UI 2.1.0 (host: [Modern Web Admin / WordPress plugin admin], Kiln UI directory: `<KILN_DIR>`).
> 1. Read `<KILN_DIR>/AGENTS.md`. If assets are not installed yet, run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <plugin-prefix>]` to initialize files and scaffolding.
> 2. Select public components via `<KILN_DIR>/docs/ai/registry.md`, match the closest skeleton in `<KILN_DIR>/docs/templates/`, and slice-read HTML/JS APIs from `<KILN_DIR>/docs/SPEC.md` using its top line-number index (check `docs/ai/public.json` only if the auditor flags an unknown class).
> 3. Use only public `.kiln-*` classes and the 152 UI icon whitelist. Do not add external UI frameworks, hand-write generic control CSS, call native `alert/confirm`, or omit `<button type="button">`.
> 4. Before delivery, run `node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` until `static-pass` (0 errors, 0 warnings), and verify narrow-viewport reflow, `Esc` close with focus return, save/reload persistence, and failure retry.

## 3. Offline: Single-Page Migration or Partial Component Integration

> Update [target file and location] in `<PROJECT_DIR>` to migrate a single page or add Kiln UI 2.1.0 components (for example: adaptive data table / slide-over detail drawer / split workbench / sticky save bar) (host: [Modern Web Admin / WordPress plugin admin], Kiln UI directory: `<KILN_DIR>`).
> 1. Read `<KILN_DIR>/AGENTS.md` and check `<PROJECT_DIR>/assets/kiln-ui/manifest.json`. If not installed, run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <plugin-prefix>]` first.
> 2. Pick components in `<KILN_DIR>/docs/ai/registry.md` and slice-read their HTML/JS APIs from `<KILN_DIR>/docs/SPEC.md`. Preserve routes, capabilities, nonces, and field `name` attributes. For embedded fragments, use `.kiln-admin--embedded` (do not wrap in a full-page shell). Call `KilnUI.destroy` before async DOM replacement and `KilnUI.init` after.
> 3. Before delivery, run `node <KILN_DIR>/scripts/audit-plugin.mjs <target-dir-or-file> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict` until `static-pass` (0 errors, 0 warnings), and confirm focus return, form sync, and narrow-viewport usability.

## 4. Offline: In-Place Upgrade of an Outdated Kiln UI Install

> Upgrade the existing Kiln UI installation in `<PROJECT_DIR>` in place to 2.1.0 (host: [Modern Web Admin / WordPress plugin admin], Kiln UI directory: `<KILN_DIR>`, current assets dir: [default `assets/kiln-ui` or custom path]).
> 1. Read `<KILN_DIR>/AGENTS.md` §0 and run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--assets-dir <orig-path>] --check` read-only to report old → new version/`buildId`, duplicate copies, WP `includes/KilnAssets.php` drift, and stale `buildId` entries in `.kiln/private-styles.json`. Wait for my confirmation before editing.
> 2. After confirmation, re-run `init-project.mjs` with the existing assets path to atomically overwrite assets and remove duplicate old copies. For WordPress, apply a minimal merge to `includes/KilnAssets.php` from `<KILN_DIR>/docs/wp-helper.php` (keeping `VERSION` aligned with `manifest.json`). Review `.kiln/private-styles.json`: remove `temporary` entries now covered by built-in components and update `buildId` for retained entries.
> 3. Run `node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir> --host <web|wp> --assets <PROJECT_DIR>/<assets-dir> --strict` and fix all violations until `static-pass` (0 errors, 0 warnings). At the end, list optional suggestions for replacing legacy hand-coded controls with built-in components without expanding scope unasked.
