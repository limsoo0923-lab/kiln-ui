# Kiln UI 2.0 Dual-Host Integration Guide

[AI Entry Point](../AGENTS.md) · [Component Registry](ai/registry.md) · [Component Spec](SPEC.md) · [Static Audit Rules](ai/audit.md)

Run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host <web|wp> [--prefix <plugin-prefix>]` to copy runtime assets and generate mounting scaffolding in one step, or follow the manual steps below. Keep [`dist/manifest.json`](../dist/manifest.json) alongside `css/`, `js/`, and `icons/` in the installed directory so the runtime can locate icons and the static auditor can verify SHA-256 hashes.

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
| **Embedded in an existing web admin** | Wrap the content region in `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` (set `--kiln-host-top: 56px` if a fixed header overlaps) | Keep the host topbar, sidebar, routing, and auth; avoid duplicating the main title | [`templates/list-page.html`](templates/list-page.html) |
| **WordPress plugin admin** | Full page: `<div class="wrap kiln-admin my-plugin"><div class="kiln-shell">…</div></div>`; embedded screens below | Reuse WordPress native menus, capabilities, and nonces | [`examples/kiln-example.php`](examples/kiln-example.php) |

## 2. WordPress Plugin Admin Setup

Supports WordPress 6.3+ and PHP 7.4+. Run `node <KILN_DIR>/scripts/init-project.mjs <PROJECT_DIR> --host wp --prefix <plugin-prefix>` to copy `assets/kiln-ui/` and generate a namespaced `includes/KilnAssets.php`. On subsequent runs, an existing `includes/KilnAssets.php` is skipped and checked for `VERSION` drift. **When upgrading, update the `VERSION` constant in `includes/KilnAssets.php` or pass `--force` to overwrite; otherwise `enqueue()` silently skips loading due to version mismatch.** You can also copy [`wp-helper.php`](wp-helper.php) and change its `namespace` manually.

### `open_page()` Helper Parameters

`Kiln_UI_Helper::open_page()` accepts an optional plugin root class `$root_class` (for overriding primary color variables) and header action HTML `$actions_html` (rendered in `.kiln-page-actions`), while staying backward-compatible with the 3-argument signature:

```php
Kiln_UI_Helper::open_page(
    'Store Settings',
    'Manage payment and shipping rules',
    'kiln-shell--narrow', // Optional width modifier: '' | 'kiln-shell--narrow' | 'kiln-shell--dashboard' | 'kiln-shell--wide'
    'my-shop-plugin',     // Optional root class (appended to <div class="wrap kiln-admin my-shop-plugin">)
    '<button type="button" class="kiln-btn kiln-btn--primary">New rule</button>' // Optional header actions
);
```

### Enqueue Order & Isolation Rules

1. **Enqueue only on target screens**: Store the `$hook_suffix` returned by `add_menu_page` / `add_options_page` in `admin_menu`, and load assets inside `admin_enqueue_scripts` **only when `$hook_suffix` matches**. Never load globally across all of wp-admin.
2. **Fixed dependency order**:
   - Styles: `kiln-ui.min.css` → `kiln-ui-wp.min.css` → optional plugin brand variable CSS
   - Scripts: `kiln-ui-wp.min.js` → `kiln-ui.min.js` → plugin scripts (ensures WP admin bar offsets and the `wp.media` bridge are ready first)
3. **Media library**: Call `wp_enqueue_media()` on any screen that uses `[data-kiln-media-picker]`.
4. **CDN or rewritten paths**: If a bundler changes the relative path between `js/` and `icons/`, call `KilnUI.configure({ spriteUrl: 'https://.../kiln-ui.svg' })` after loading the core script.

<a id="wp-embedded"></a>

### Embedding in WordPress Edit Screens (Meta Boxes / Columns / Taxonomy Fields)

Inside `add_meta_box`, custom list columns, or taxonomy field callbacks, add `.kiln-admin--embedded` to inherit the host background and tighter spacing. In `admin_enqueue_scripts`, match both `$hook` (such as `post.php`, `post-new.php`, `edit.php`) and `get_current_screen()->post_type`:

```html
<div class="kiln-admin kiln-admin--embedded my-plugin">
  <label class="kiln-choice">
    <input class="kiln-switch" type="checkbox" role="switch" name="my_plugin_enabled" value="1">
    <span>Enable sync for this post</span>
  </label>
</div>
```

> **Important**: WordPress edit screens already wrap content in `<form id="post">`. **Never** nest a second `<form>` inside a meta box. If controls inside a modal moved to `.kiln-portal` must submit with the host form, attach `form="post"` to those controls.

## 3. Async DOM Updates & Overlay Lifecycle

Initial page load runs setup automatically. When replacing DOM nodes via AJAX, REST, or a frontend framework, follow the three-step pattern (**destroy old → replace nodes → init parent**):

```js
function replacePanel(host, nextNode) {
  if (host.firstElementChild) KilnUI.destroy(host.firstElementChild);
  host.replaceChildren(nextNode);
  KilnUI.init(host);
}
```

- **Overlay reuse and focus return**: `.kiln-modal` and `.kiln-drawer` automatically move into `body > .kiln-portal` on init. Declare them **outside** partial-refresh containers and reuse the same element. Pass the triggering element to `KilnUI.modal.open(id, triggerBtn)` or `KilnUI.drawer.open(id, triggerBtn)` so focus returns on close.
- **Prevent accidental close and reset dirty state**: Set `aria-busy="true"` on the modal root while submitting to block accidental closing. After the server confirms success, call `KilnUI.forms.markClean(form)` before calling `KilnUI.modal.close()`.
- **Error recovery**: On failure, keep the user's input, set `aria-invalid="true"` with `.kiln-error`, and focus the first invalid control. Never show a success toast before the write succeeds.

## 4. Quick Troubleshooting

| Symptom | What to Check |
| --- | --- |
| Styles missing or double checkmarks on checkboxes | Confirm an outer `.kiln-admin` wrapper exists and that WordPress screens load `kiln-ui-wp.min.css`. |
| Blank SVG icons | Check that the icon name is in the [152-icon whitelist](SPEC.md), `icons/kiln-ui.svg` is served from the same origin, or configure `KilnUI.configure({ spriteUrl })`. |
| Repeater add-row button does nothing | Verify `[data-kiln-repeater]` contains `<template data-kiln-repeater-template>`. |
| Selects or tags break after partial re-render | Call `KilnUI.destroy(oldEl)` before replacing DOM and `KilnUI.init(host)` after mounting. |

## 5. Pre-Delivery Static Audit

After integrating or updating a project, run the strict static auditor and verify it returns `static-pass` (0 errors, 0 warnings):

```sh
node <KILN_DIR>/scripts/audit-plugin.mjs <admin-dir-or-file> --host <web|wp> --assets <PROJECT_DIR>/assets/kiln-ui --strict
```

To exclude frontend pages, email templates, or unmigrated legacy directories, pass `--exclude <dir-or-pattern>` or configure `.kiln/audit.json` at the project root (see [Static Audit Rules](ai/audit.md)).
