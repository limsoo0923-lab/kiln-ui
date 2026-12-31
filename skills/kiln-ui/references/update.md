# Kiln UI — Track B: Controlled In-Place Upgrade & Regression Playbook

Use this playbook ONLY when the user explicitly asks to **check for updates or upgrade Kiln UI** in an existing project (`检查更新` / `升级 Kiln UI` / `换新版`) — never auto-trigger during routine feature edits. Resolve `$KILN_CLI` to the **latest** versioned tarball per `SKILL.md` §2 first.

## Core Guardrails

1. **Preview first, write only after confirmation**: Always run `update --dry-run --json` read-only first, present the exact diff/risk plan, and wait for explicit user confirmation before modifying any file.
2. **Zero collateral damage**:
   - Never run `update` on a non-Kiln (`fresh`) project — stop and ask whether the user wants a new onboarding (`kiln-ui init`, Track C) instead.
   - Never hand-edit or prune files inside `assets/kiln-ui/` (including non-`.min` files for WP `SCRIPT_DEBUG`, `icons/LUCIDE-LICENSE.txt`, and `manifest.json`).
   - Never overwrite a customized `includes/KilnAssets.php` (when `hasCustomChanges` is reported) without user approval; print the canonical PHP helper via `npx -y "$KILN_CLI" spec --wp-helper` and perform a minimal merge while preserving the existing PHP `namespace`.
   - Never auto-renew `temporary` entries in `.kiln/private-styles.json` — review whether the new release already covers each gap and delete superseded rules.
3. **Fast asset swap without unasked business rewrites**: Keep upgrades focused on Kiln UI assets, metadata, and strict regression checks (`audit --strict`, `verify --strict`, and `inspect --strict` when live). Do not force a full-repo page/component redesign plan during routine package updates unless the user asks for it.

## 4-Phase Upgrade Workflow

### Phase 1 — Read-Only Upgrade Audit (`--dry-run`)

1. **Run dry-run diagnostics** (using `--host wp` for WordPress plugins, `--host web` otherwise):
   ```sh
   npx -y "$KILN_CLI" update <project-dir> --host <web|wp> [--assets-dir <rel>] --dry-run --json
   ```
   - Automatically locates custom `assets-dir` paths to avoid duplicate copies, detects duplicate asset folders, inspects `includes/KilnAssets.php` (`namespace`, `VERSION`, missing/custom methods), classifies `.kiln/private-styles.json` (`domain` vs `temporary`), and scans Web asset `?v=` cache-busting refs.
2. **Report Upgrade Plan & Stop for Confirmation**:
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
   - **Private styles review**: Check each `temporary` entry in `.kiln/private-styles.json` against `npx -y "$KILN_CLI" spec --registry` or `spec <keyword>` (use `spec --feedback` for the 13-field schema). Delete entries now covered by native Kiln UI components; only update `buildId` on gaps still genuinely uncovered.

### Phase 3 — Post-Upgrade Regression Gate

Run official compliance checks against the upgraded assets directory until exit `0` (both `audit` and `verify` honor `.kiln/audit.json` and `--exclude`):

```sh
npx -y "$KILN_CLI" audit <admin-dir> --host <web|wp> --assets <project-dir>/<assetsDir> --strict --lang <en|zh> --json
npx -y "$KILN_CLI" verify <admin-dir-or-file...> --host <web|wp> --strict --lang <en|zh> --json
```

- Fix any newly surfaced violations (`audit --fix --dry-run` first, then apply). Never drop `--strict` or hide admin views behind `--exclude`.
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
4. Close with a one-line optional pointer: if the user also wants to modernize older pages with newer native components (such as `DateRange`, `Combobox`, `Popconfirm`, `Tree`, or read-only `Card List` + `Drawer`), offer to run a Track A full-page component-fit inspection ([`check.md`](check.md)).
