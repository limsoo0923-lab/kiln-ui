---
name: kiln-update
description: Run a controlled, confirmation-gated in-place upgrade of an existing Kiln UI installation (assets, WordPress KilnAssets.php namespace-safe sync, Web cache-busting refs, .kiln/private-styles.json review, and strict post-upgrade audit/verify/inspect regression). Trigger ONLY when the user explicitly invokes /kiln-update or asks to check for updates or upgrade Kiln UI in an existing project — never auto-trigger during routine feature edits.
---

# Kiln Update — Controlled In-Place Upgrade & Post-Upgrade Regression Skill

This optional skill is a **thin, version-free pointer** for safely upgrading existing Kiln UI projects without breaking custom paths, PHP namespaces, private style policies, or visual compliance. Always resolve the latest versioned CLI tarball instead of relying on stale `npx` caches.

## Core Guardrails

1. **Preview first, write only after confirmation**: Always run `update --dry-run --json` read-only first, present the exact diff/risk plan to the user, and wait for explicit confirmation before modifying any file.
2. **Resolve the latest versioned CLI tarball (defeats `~/.npm/_npx` fixed-URL cache freeze)**:
   - Never run an upgrade against a stale cached `cli.tgz`. Always fetch the live version first:
     ```sh
     KILN_VER=$(node -e 'fetch("https://kilnui.r-66.cn/dist/manifest.json").then(r=>r.json()).then(m=>console.log(m.version))')
     KILN_CLI="https://kilnui.r-66.cn/releases/kiln-admin-ui-${KILN_VER}.tgz"
     ```
   - Fallback when `manifest.json` is unreachable: `npx -y https://kilnui.r-66.cn/cli.tgz <cmd>` or GitHub mirror `npx -y github:limsoo0923-lab/kiln-ui <cmd>` (or a verified offline kit).
3. **Zero collateral damage**:
   - Never run `update` on a non-Kiln (`fresh`) project — stop and ask whether the user wants a new onboarding (`kiln-ui init`) instead.
   - Never hand-edit or prune files inside `assets/kiln-ui/` (including non-`.min` files for WP `SCRIPT_DEBUG`, `icons/LUCIDE-LICENSE.txt`, and `manifest.json`).
   - Never overwrite a customized `includes/KilnAssets.php` (when `hasCustomChanges` is reported) without user approval; print the canonical PHP helper via `npx -y "$KILN_CLI" spec --wp-helper` and perform a minimal merge while preserving the existing PHP `namespace`.
   - Never auto-renew `temporary` entries in `.kiln/private-styles.json` — review whether the new release already covers each gap and delete superseded rules.
4. **Fast asset swap without unasked business rewrites**: Keep `/kiln-update` focused on upgrading Kiln UI assets, metadata, and strict regression checks (`audit --strict`, `verify --strict`, and `inspect --strict` when live). Do not force a full-repo page/component redesign plan during routine package updates unless the user asks for it.

## 4-Phase Upgrade Workflow

### Phase 1 — Read-Only Upgrade Audit (`--dry-run`)

1. **Detect host**: WordPress plugin (`Plugin Name:`, `wp-content`, `add_menu_page`, or `admin_enqueue_scripts`) -> `--host wp`; otherwise `--host web`.
2. **Run dry-run diagnostics**:
   ```sh
   npx -y "$KILN_CLI" update <project-dir> --host <web|wp> [--assets-dir <rel>] --dry-run --json
   ```
   - `update` automatically locates custom `assets-dir` paths to avoid duplicate copies, detects duplicate asset folders, inspects `includes/KilnAssets.php` (`namespace`, `VERSION`, missing/custom methods), classifies `.kiln/private-styles.json` (`domain` vs `temporary`), and scans Web asset `?v=` cache-busting refs.
3. **Report Upgrade Plan & Stop for Confirmation**:
   - If `status === "up-to-date"` with zero warnings, report that the project is already current and stop without touching files.
   - Otherwise present a concise **Upgrade Plan Table**:
     - Version / `buildId` transition (`from` -> `to`) & target `assetsDir`
     - Asset file counts (`added` / `updated` / `unchanged`) and `types/kiln-ui.d.ts` action
     - Duplicate asset folders to clean up (if any)
     - WordPress `includes/KilnAssets.php` drift (existing `namespace`, missing methods, whether `hasCustomChanges` requires a manual merge against `spec --wp-helper`)
     - Web `cacheBustRefs` needing `?v=<shortBuildId>` refresh (if any)
     - `.kiln/private-styles.json` summary (`domain` entries to sync vs `temporary` entries to review/remove)
   - **Wait for user confirmation** before entering Phase 2.

### Phase 2 — Controlled In-Place Execution

1. **Execute atomic asset + safe metadata sync**:
   ```sh
   npx -y "$KILN_CLI" update <project-dir> --host <web|wp> [--assets-dir <rel>] [--sync-helper] [--sync-private-styles] --json
   ```
   - Add `--sync-helper` on WP when `wpHelper.needsUpdate` is true and `hasCustomChanges` is false (preserves the existing `namespace` and class name automatically). If `hasCustomChanges` is true, run `npx -y "$KILN_CLI" spec --wp-helper` and merge missing methods & `VERSION` manually instead of `--force`.
   - Add `--sync-private-styles` only to refresh retained `domain` entries to the new `buildId` (`temporary` entries are intentionally left untouched by CLI).
   - If the project consumes ESM via `package.json`, update its tarball dependency to `https://kilnui.r-66.cn/releases/kiln-admin-ui-${KILN_VER}.tgz`.
2. **Finish targeted follow-up edits**:
   - Remove confirmed duplicate legacy asset directories (never delete without user confirmation).
   - **Web cache busting**: For hardcoded static references listed in `cacheBustRefs`, update query strings to `?v=<8-char-buildId>` (skip bundler-managed imports or dynamic template variables).
   - **Private styles review**: Check each `temporary` entry in `.kiln/private-styles.json` against `npx -y "$KILN_CLI" spec --registry` or `spec <keyword>` (use `spec --feedback` if 13-field schema reference is needed). Delete entries now covered by native Kiln UI components; only update `buildId` on gaps still genuinely uncovered.

### Phase 3 — Post-Upgrade Regression Gate

Run the official compliance checks against the upgraded assets directory until exit `0` (both `audit` and `verify` automatically honor `.kiln/audit.json` and `--exclude`):

```sh
npx -y "$KILN_CLI" audit <admin-dir> --host <web|wp> --assets <project-dir>/<assetsDir> --strict --lang <en|zh> --json
npx -y "$KILN_CLI" verify <admin-dir-or-file...> --host <web|wp> --strict --lang <en|zh> --json
```

- Fix any newly surfaced violations (use `audit --fix --dry-run` first for deterministic fixes, then apply). Never drop `--strict` or hide admin views behind `--exclude`.
- **Live runtime check (when a local server or logged-in tab exists)**:
  ```sh
  npx -y "$KILN_CLI" inspect <url...> --host <web|wp> --strict --lang <en|zh> --json
  ```
  (Or `inspect --print-probe --host <web|wp>` inside an authenticated browser tab.) On WordPress, also verify `KilnAssets::ready()` returns true and `#wpadminbar` spacing is intact.
- If no live environment is available, explicitly state in the receipt: `Live browser inspect was not executed.`

### Phase 4 — Upgrade Receipt & Optional Modernization Pointer

Deliver a concise **Upgrade Receipt**:

1. `from` -> `to` version/`buildId`, `assetsDir`, and updated file counts.
2. WP `KilnAssets.php` sync status, Web `?v=` updates, and `.kiln/private-styles.json` outcomes.
3. Strict `audit`, `verify`, and `inspect` regression results.
4. Close with a one-line optional pointer: if the user also wants to modernize older pages with newer native components (such as `DateRange`, `Combobox`, `Popconfirm`, `Tree`, or read-only `Card List` + `Drawer`), they can run `/kiln-check` for a full 4-Gate component-fit audit.

## Reference Links

- [AGENTS.md](https://kilnui.r-66.cn/AGENTS.md) — Upgrade guardrails, dual-host matrix, CLI overview
- [Component Registry](https://kilnui.r-66.cn/docs/ai/registry.md) — Component selection matrix (or `spec --registry`; WP PHP helper via `spec --wp-helper`)
- [Private Style Registry](https://kilnui.r-66.cn/docs/ai/feedback.md) — `.kiln/private-styles.json` 13-field contract (or `spec --feedback`)
- [Global Check Skill](https://kilnui.r-66.cn/skills/kiln-check/SKILL.md) — Full 3-layer compliance & 4-Gate component-fit inspection (`/kiln-check`)
