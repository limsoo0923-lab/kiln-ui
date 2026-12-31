# Kiln UI 2.4.4 Dual-Host Integration Guide

[AI Entry Point](../AGENTS.md) · [Component Registry](ai/registry.md) · [Component Spec](SPEC.md) · [Static Audit Rules](ai/audit.md) · [Private Style Registry](ai/feedback.md)

Run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <plugin-prefix>] [--assets-dir <rel-dir>]` to copy runtime assets and generate mounting scaffolding in one step, or follow the manual steps below. Keep [`dist/manifest.json`](../dist/manifest.json) alongside `css/`, `js/`, and `icons/` (including non-`.min` files and `icons/LUCIDE-LICENSE.txt`) so the runtime can locate icons and integrity checks pass.

## 1. Modern Web Admin Setup

Load only the core CSS and JS (**do not** load `kiln-ui-wp.*`, `wp-sim.js`, or `docs.css`):

```html
<link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui.min.css">
<script defer src="/assets/kiln-ui/js/kiln-ui.min.js"></script>
```

<a id="admin-pages"></a>

### Three Common Host Patterns

| Scenario | Root Container & Structure | Navigation & Auth Owner | Reference |
| --- | --- | --- | --- |
| **Greenfield standalone admin** | `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]` | Built-in [App Shell](SPEC.md#app-shell) collapsible sidebar, breadcrumb topbar, and `.kiln-entry` login/403/404/503 pages | [`examples/web.php`](examples/web.php) · [`examples/entry.php`](examples/entry.php) |
| **Embedded in an existing web admin** | Wrap the content region in `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` (set `--kiln-host-top: 56px` on `.my-app.kiln-admin` if a fixed header overlaps) | Keep the host topbar, sidebar, routing, and auth; avoid duplicating the main title | [`templates/list-page.html`](templates/list-page.html) |
| **WordPress plugin admin** | Full page: `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>`; embedded screens below | Reuse WordPress native menus, capabilities, and nonces | [`examples/kiln-example.php`](examples/kiln-example.php) |

## 2. Runtime Configuration, i18n & Multi-Root Pages

Call `KilnUI.configure()` after loading `kiln-ui.min.js` (implemented in `src/js/00-core.js` and `src/js/99-bootstrap.js`):

```js
KilnUI.configure({
  locale: 'en',                  // 'en' | 'zh' (en*/zh* supported; overrides <html lang>)
  i18n: { cancelLabel: 'Close' }, // Partial dictionary override merged onto the selected locale preset
  spriteUrl: '/assets/kiln-ui/icons/kiln-ui.svg', // Same-origin path ONLY (see §3)
  toastPosition: 'bottom-right', // 'top' (default) | 'bottom-right'
  brand: { logo: '/logo.svg', name: 'Acme', card: false }, // Optional loading-screen brand (null/false clears)
  root: document.querySelector('#orders-admin'), // Optional: scopes config to a single .kiln-admin root
});
```

| Behavior | Runtime Rule |
| --- | --- |
| **Automatic `<html lang>` detection** | Reads `<html lang>` at load time: `en` / `en-*` / `en_*` → English; `zh` / `zh-*` / `zh_*` → Simplified Chinese; missing or other values fall back to **English (`en`)**. |
| **Per-root configuration** | Passing `root` stores settings in a `WeakMap` scoped to that `.kiln-admin` container instead of mutating the global default config. Call `KilnUI.getI18n(root)` to read the merged dictionary. |
| **Multi-root async feedback** | When a page mounts more than one `.kiln-admin` root, pass `{ root }` to async calls (`KilnUI.toast.show`, `KilnUI.confirm`, `KilnUI.prompt`, `KilnUI.loading.show`, `KilnUI.aiStage.mount`). Without `root` or an active focused element inside one root, Kiln UI logs a console warning and drops theme/root resolution. |
| **Known i18n/root status** | `KilnUI.copy()` forwards `options.root` to its feedback toast (and `[data-kiln-copy]` forwards `root: copyBtn`). Client table sorting (`data-kiln-sort-client`) reads the enclosing root locale (`'zh-CN'` for Chinese, `'en'` otherwise). Dropzone drag-reject error toasts use `getI18n(zone)` (`dropzoneInvalidType` and `dropzoneAllowedHint`). |

## 3. SVG Sprite Same-Origin / CDN Boundary

> **Same-origin only:** Browsers enforce a strict same-origin restriction on `<svg><use href="...">` (even with CORS headers). Serving `icons/kiln-ui.svg` or `icons/kiln-brands.svg` from a cross-origin CDN renders **blank icons** even if `KilnUI.configure({ spriteUrl })` points to that URL.

- Always serve `icons/kiln-ui.svg` (and optional `icons/kiln-brands.svg`) from the **same origin** as the admin HTML, or reverse-proxy it under a same-origin path (for example `spriteUrl: '/cdn-proxy/kiln-ui/icons/kiln-ui.svg'`).
- Prefer the same-origin sprite `<svg class="kiln-icon"><use href="/assets/kiln-ui/icons/kiln-ui.svg#..."></use></svg>` over hand-inlining scattered `<path>` icons. In React/Next.js, place the sprite in `public/assets/kiln-ui/icons/kiln-ui.svg` and call `KilnUI.configure({ spriteUrl: '/assets/kiln-ui/icons/kiln-ui.svg' })` once at app startup.
- When `spriteUrl` is unset, Kiln UI infers `../icons/kiln-ui.svg` relative to the `kiln-ui(.min).js` script URL (or reuses an existing `<use href="...kiln-ui.svg#...">` on the page).

## 4. WordPress Plugin Admin Setup

Supports WordPress 6.3+ and PHP 7.4+. Run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host wp --prefix <plugin-prefix>` to copy `assets/kiln-ui/` and generate a namespaced `includes/KilnAssets.php`. On subsequent runs, an existing `includes/KilnAssets.php` is skipped and checked for `VERSION` drift (pass `--force` to overwrite, or merge against [`wp-helper.php`](wp-helper.php)).

### Enqueue Guards, `SCRIPT_DEBUG` & `KilnAssets::ready()`

`Kiln_UI_Helper::enqueue()` defers verification and enqueuing to `admin_print_styles` priority `1`. It **silently skips loading** (leaving `KilnAssets::ready() === false`) if **any** of these 4 guards fail:

1. **`VERSION` / `buildId` mismatch**: `Kiln_UI_Helper::VERSION` does not match `manifest.json` `version`, or `buildId` is not a 64-char hex string.
2. **Missing or tampered asset SHA-256**: Any required file fails `is_readable()` or SHA-256 verification against `manifest.json`: `icons/kiln-ui.svg`, optional `icons/kiln-brands.svg` (when present), and the active CSS/JS pairs (`kiln-ui` and `kiln-ui-wp`). When **`SCRIPT_DEBUG` is `true`**, WordPress verifies and loads the **non-`.min`** files — never delete unminified bundles from `assets/kiln-ui/`.
3. **Conflicting handle**: Another plugin already queued a `kiln-ui(-wp)?(.min)?.(css|js)` asset under any handle other than `kiln-ui-core` / `kiln-ui-wp`.
4. **Conflicting registered version**: `kiln-ui-core` or `kiln-ui-wp` is already registered in `wp_styles()` or `wp_scripts()` with a different `ver` (must equal `$buildId . $suffix`, preventing mixed `SCRIPT_DEBUG` / version collisions).

Check `KilnAssets::ready()` **inside your page render callback** (after `admin_print_styles` priority `1` has fired), never immediately after calling `enqueue()` inside `admin_enqueue_scripts`.

### Enqueue Order & Adapter Behavior

1. **Target screens only**: Store the `$hook_suffix` returned by `add_menu_page` / `add_options_page` and call `KilnAssets::enqueue()` only when `$hook_suffix` matches.
2. **Fixed dependency order**:
   - Styles: `kiln-ui(.min).css` → `kiln-ui-wp(.min).css` → optional plugin brand variable CSS
   - Scripts: **`kiln-ui-wp(.min).js` → `kiln-ui(.min).js`** → plugin scripts. If `kiln-ui.min.js` executes first (`window.KilnUI.__kilnLoaded` already set), `src/hosts/wp.js` exits silently — disabling `#wpadminbar` tracking, `.media-modal` overlay ownership, notice relocation, and `wp.media` bridging.
3. **Never set `--kiln-host-top` on WordPress**: The WP adapter owns the `#wpadminbar` offset automatically via `--kiln-wp-top` on `document.body.style`. Setting `--kiln-host-top` in CSS fails strict static audit on `--host wp` (`shared-style-override`).
4. **WP-only classes (`wpOnly`)**: `.kiln-admin--fullbleed`, `.kiln-admin--metabox`, and `.kiln-metabox-result` live in `src/css/12-wp-compat.css` and are valid **only** on `--host wp` (audited as `unknown-kiln-class` on `--host web`).
5. **WP media library bridge**: Call `wp_enqueue_media()` on any screen using `[data-kiln-media-picker]`. The adapter bridges `kiln:media-pick` with `multiple: false`; if `wp.media` is missing, it shows an error toast (`i18n.wpMediaUnavailable`) instead of falling back to local preview.
6. **WP admin notice relocation**: Inside `.wrap.kiln-admin:not(.kiln-admin--embedded)`, the adapter automatically moves `.notice`, `div.updated`, and `div.error` (not `.kiln-notice`) injected inside `.kiln-page-header` / `.kiln-app-header` to the top of `.kiln-shell`.
7. **Slashing user meta**: WordPress unslashes values inside `update_user_meta()` / `add_user_meta()`; wrap serialized/JSON values in `wp_slash()` (see [`examples/kiln-example.php`](examples/kiln-example.php)).

### `open_page()` Helper & `wp_kses()` Allowlist

`Kiln_UI_Helper::open_page()` accepts optional `$root_class` (sanitized per token with `sanitize_html_class`) and `$actions_html` (rendered in `.kiln-page-actions`):

```php
Kiln_UI_Helper::open_page(
    'Store Settings',
    'Manage payment and shipping rules',
    'kiln-shell--narrow', // '' | 'kiln-shell--narrow' | 'kiln-shell--dashboard' | 'kiln-shell--wide'
    'my-shop-plugin',     // Appended to <div class="wrap kiln-admin my-shop-plugin">
    '<button type="button" class="kiln-btn kiln-btn--primary">New rule</button>'
);
```

`$actions_html` is filtered through `wp_kses()` using a strict allowlist: `a`, `button`, `span`, `div`, `svg`, `use`, `form`, `input`, and `label`, plus `data-*` and common `aria-*` attributes. `<script>` tags, inline `on*` handlers, and any unlisted tags or attributes are stripped automatically.

<a id="wp-embedded"></a>

### Embedding in WordPress Edit Screens (Meta Boxes / Columns / Taxonomy Fields)

Add `.kiln-admin--embedded` (and optionally `.kiln-admin--metabox`) inside `add_meta_box`, list columns, or taxonomy callbacks. In `admin_enqueue_scripts`, match both `$hook` (`post.php`, `post-new.php`, `edit.php`) and `get_current_screen()->post_type`:

```html
<div class="kiln-admin kiln-admin--embedded kiln-admin--metabox my-plugin">
  <label class="kiln-choice">
    <input class="kiln-switch" type="checkbox" role="switch" name="my_plugin_enabled" value="1">
    <span>Enable sync for this post</span>
  </label>
</div>
```

> **Important**: WordPress edit screens wrap content in `<form id="post">`. **Never** nest a second `<form>` inside a meta box. Controls inside a `.kiln-modal` or `.kiln-drawer` moved to `body > .kiln-portal` sit outside `<form id="post">`, so attach `form="post"` to those inputs/buttons for them to submit with the post.

## 5. SPA & Frontend Framework Integration (React / Vue / Svelte / HTMX / Alpine)

Kiln UI initializes automatically once on `DOMContentLoaded`. When frameworks or HTMX/AJAX mount, swap, or unmount subtrees, pair `KilnUI.init(el)` with `KilnUI.destroy(el)`:

```jsx
// React example (use onMounted + onBeforeUnmount in Vue, onMount + onDestroy in Svelte)
useEffect(() => {
  const el = containerRef.current;
  if (!el) return;
  KilnUI.init(el);
  return () => KilnUI.destroy(el);
}, []);

// Next.js App Router / React Router: re-init on route changes so newly mounted controls wire up
const pathname = usePathname();
useEffect(() => {
  const el = containerRef.current;
  if (!el) return;
  KilnUI.init(el);
  return () => KilnUI.destroy(el);
}, [pathname]);
```

For plain DOM / HTMX / AJAX partial swaps:

```js
function replacePanel(host, nextNode) {
  if (host.firstElementChild) KilnUI.destroy(host.firstElementChild);
  host.replaceChildren(nextNode);
  KilnUI.init(host);
}
```

- **Keep overlays outside frequently re-rendered subtrees**: `.kiln-modal` and `.kiln-drawer` move to `body > .kiln-portal` on init. Calling `KilnUI.destroy(scope)` closes a stacked modal **and everything above it** if its `themeSource` or origin anchor is inside `scope`, and removes the portal node if the anchor was removed.
- **TypeScript declarations (`types/kiln-ui.d.ts`)**: `package.json` exposes `"types": "./types/kiln-ui.d.ts"` and `"exports"` entries (`.`, `./css`, `./wp.css`, `./wp.js`, `./icons/*`, `./public.json`, `./package.json`). Use `KilnUI`, `KilnConfigureOptions`, `KilnCopyOptions`, `KilnCustomEventMap`, and global `window.KilnUI` types directly without hand-writing shims.
- **Dynamic JSX `style={{ ... }}` rules**: The static auditor inspects JSX object literal keys. Dynamic sizing and custom properties (`width`, `height`, `minWidth`, `maxWidth`, `--kiln-*`, `--*`, dynamic `display`) pass; hardcoded layout/appearance keys (`margin*`, `padding*`, `gap`, `fontSize`, `fontWeight`, `borderRadius`, `boxShadow`, `color`, or literal `display: 'flex'|'inline-flex'|'grid'|'inline-grid'`) warn as `inline-layout-style` (`...spread` logs to `manual[]`).
- **Vue / Svelte SFC scanning & `.kiln/audit.json`**: `.vue` and `.svelte` SFCs are scanned natively (plain CSS `<style>` including `scoped`/`module` is audited; non-CSS `<style lang="scss|less|...">` triggers `uncovered`). Exclude other non-standard extensions (`.astro`, `.twig`, `.hbs`, `.liquid`, `.scss`, `.less`, `.sass`, `.phtml`, `.erb`) via `--exclude` or `.kiln/audit.json` (see [Static Audit Rules](ai/audit.md)).
- **Dirty forms & dynamic widget updates**:
  - `KilnUI.forms.markClean(form)` is a silent no-op unless the `<form>` has `data-kiln-unsaved-guard`; AJAX saves never auto-clear dirty state.
  - Unnamed UI-only search/filter inputs inside `form[data-kiln-unsaved-guard]` are still tracked (`__kiln_unnamed_*`) and trigger leave prompts.
  - Confirming discard on a dirty modal/drawer form fires `kiln:modal-discard` and calls native `form.reset()`. Fields populated via JS `.value` (rather than HTML `defaultValue`) reset to stale defaults unless rehydrated.
  - Date range pickers (`[data-kiln-date-range]`) read `min`/`max` once at init (call `destroy()` + `init()` after changing them), swap reversed dates silently, clear both ends if either side is empty/invalid ISO `YYYY-MM-DD`, and sync external JS writes only when a `change` event is dispatched.

## 6. Overlay Focus, Scroll & Environment Boundaries

- **Modal/confirm/prompt concurrency**: Pass the trigger to `KilnUI.modal.open(id, trigger)` or `KilnUI.drawer.open(id, trigger)` so focus restores on close. Set `aria-busy="true"` during submission. `KilnUI.confirm()` and `KilnUI.prompt()` mutually block: calling `confirm()` while either is open resolves `false`, and `prompt()` resolves `null`. `confirm({ verification })` also resolves `false` silently if `verification.code` is empty.
- **Scrolling inside overlays**: Background `wheel`/`touchmove` events are blocked while a modal or drawer is open. Scrollable regions must sit inside `.kiln-modal__body`, `.kiln-drawer__body`, `.kiln-phone__screen`, or a container marked with `[data-kiln-scrollable]` inside the active overlay (`activeModal.contains(scrollable)`).
- **No Shadow DOM**: `getPortal()` always appends `.kiln-portal` to `document.body`, and theme sync, focus management, and delegated listeners query the light DOM. Do not mount Kiln UI inside a Shadow DOM root.
- **Content Security Policy (CSP)**:
  - **No `eval` / `new Function`**: Kiln UI JS executes safely under strict `script-src` without `'unsafe-eval'`.
  - **Inline `.style` writes**: Runtime sets element `.style` properties for floating panel coordinates, scrollbar compensation, and portal CSS variable theme syncing (`--kiln-primary*`, `--kiln-focus-*`, `--kiln-host-top`).
  - **Watermark data URI**: If using `KilnUI.watermark.mount()` / `[data-kiln-watermark]`, allow `img-src 'self' data:` (it renders a `data:image/svg+xml;charset=utf-8,...` background tile).
  - **`aiStage` WebGL2 fallback**: `KilnUI.aiStage.mount()` automatically falls back to its static CSS layer (`.kiln-ai-stage__fallback`) when WebGL2 is unavailable, `webglcontextlost` fires, `forceFallback: true` is passed, or `prefers-reduced-motion: reduce` is active.
- **Media picker URL safety**: `isSafeMediaUrl()` (`src/js/00-core.js`) accepts only `http:`, `https:`, `blob:`, `data:image/`, and relative paths (no scheme before `/`, `?`, or `#`). Unsafe schemes (such as `javascript:` or `data:text/html`) are rejected.

## 7. Troubleshooting Matrix

| Symptom | Root Cause & Fix |
| --- | --- |
| **WP styles/JS silently missing (`ready() === false`)** | Check all 4 enqueue guards in §4: (1) `VERSION` / `buildId` mismatch, (2) missing/modified SHA-256 asset (**including non-`.min` files under `SCRIPT_DEBUG`**), (3) duplicate `kiln-ui*` file queued under a custom handle, or (4) conflicting `ver` on `kiln-ui-core`/`kiln-ui-wp`. Also verify `ready()` is checked **after** `admin_print_styles` priority `1`. |
| **Blank SVG icons** | Verify the icon ID is in the [152 UI + 8 brand icon whitelist](SPEC.md), and confirm `icons/kiln-ui.svg` is served from the **same origin** (cross-origin CDN URLs break `<use href>` even when `spriteUrl` is set). |
| **Multi-root toast/modal wrong theme or console warning** | Pass `{ root }` to `toast.show()`, `confirm()`, `prompt()`, `loading.show()`, and `aiStage.mount()` when more than one `.kiln-admin` exists. |
| **Stale widgets, broken selects, or lost events after AJAX/SPA swap** | Call `KilnUI.destroy(oldEl)` before replacing DOM and `KilnUI.init(host)` after mounting; keep `.kiln-modal`/`.kiln-drawer` outside re-rendered subtrees. |
| **WP metabox modal controls don't save** | Controls moved to `body > .kiln-portal` sit outside `<form id="post">`. Add `form="post"` to those inputs/buttons; never nest a second `<form>` inside a meta box. |
| **Static audit fails on CSS (`uncovered`, `custom-css-bloat`, WP `--kiln-host-top`)** | `@media`, `@keyframes`, `@import`, `@layer`, `@supports`, `@container`, and nested CSS (`&`) trigger `uncovered` (exit `2`). >30 non-token lines in a `.css` file trigger `custom-css-bloat`. Setting `--kiln-host-top` on `--host wp` fails as `shared-style-override` (remove it — the WP adapter owns `#wpadminbar`). |
| **Double checkmarks on WP checkboxes or narrow selects** | Confirm an outer `.kiln-admin` wrapper exists, `kiln-ui-wp.min.css` loads after `kiln-ui.min.css`, and `kiln-ui-wp.min.js` loads before `kiln-ui.min.js`. |
| **Repeater add-row button does nothing** | Verify `[data-kiln-repeater]` contains `<template data-kiln-repeater-template>`. |

## 8. Pre-Delivery Static Audit & Runtime Verification

After integrating or updating a project, run both the strict static auditor (`static-pass`, exit `0`) and the runtime contract verifier (`pass`, exit `0`, score `100`):

```sh
node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir-or-file> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict --lang en
node <KILN_DIR>/scripts/verify-runtime.mjs <admin-dir-or-file...> --host <web|wp> --strict --lang en --json
```

`kiln-ui verify` (MCP `kiln_verify`) validates 13 runtime contracts across `.html`/`.htm`/`.php`/`.jsx`/`.tsx`/`.vue`/`.svelte`: `.kiln-admin` roots, nested `<form>`s, dead modal/drawer triggers, duplicate IDs, unsaved form submit bars, mixed save/editor bars, accessible labels on icon buttons/inputs/dialogs, WP JS/CSS load order, and same-origin SVG sprites. To exclude frontend pages, email templates, or unmigrated legacy directories from static audit, pass `--exclude <dir-or-pattern>` or configure `.kiln/audit.json` at the project root (see [Static Audit Rules](ai/audit.md)).
