# Kiln UI Component Specification & Developer Manual (v2.4.2)

[AI Entrypoint](../AGENTS.md) · [Component Selection & Counterexamples](ai/registry.md) · [Exact Class & Attribute Index](ai/public.json)

This manual is the single-source reference for component markup, events, and public APIs. For first-time setup, start with the [Dual-Host Integration Guide](INTEGRATION.md); for working host examples, compare the [standalone Web Admin example](examples/web.php) and the [runnable WordPress plugin](examples/kiln-example.php).

## AI Line-Range Quick Index (read only the range you need)

| Topic | Line Range (`StartLine–EndLine`) |
| --- | --- |
| §1 Integration & Global Scope Rules | `26–69` |
| §2 Design Tokens & Layout Utilities (.kiln-shell / stack / grid / split) | `70–102` |
| §3 Icon Allowlist (152 UI icons + 8 brand icons) | `103–135` |
| §4.1 Layout & Navigation (App Shell / Workbench / Entry / Header / Stepper / Tabs / Disclosure) | `136–380` |
| §4.2 Actions (Button / Dropdown) | `381–415` |
| §4.3 Form Inputs (Input / Secret & Copy / Listbox / Switch & Choice / Segmented / Dropzone / Date Range & DateTime / Number & Slider / OTP) | `416–653` |
| §4.4 Data Display (Card & KV / Stat / Adaptive & Compare Table / Badge & Indicator & Avatar & Image / Loading & Startup Screen / Tree / Timeline & Empty & Code Block) | `654–1009` |
| §4.5 Feedback & Overlays (Notice / Result / Toast / Modal & Confirm / Drawer / Lightbox / Popover & Tooltip / Popconfirm / Command) | `1010–1221` |
| §4.6 Composite Business Controls (Save Bar / Tag Input / Repeater / Media & Color / SERP / Combobox / Diff & Log) | `1222–1364` |
| §4.7 Utilities (Affix / BorderBeam / AI Build Effects / Watermark / Print / Global Config) | `1365–1446` |
| §5 Complete JavaScript API (TypeScript signatures & custom events) | `1447–1674` |
| §6 WordPress Host Conflict Prevention & Common Pitfalls | `1675–1689` |

---

## 1. Integration & Global Rules

### 1.1 Asset Registration & Dual-Host Mounting

Keep `manifest.json` alongside the `css/`, `js/`, and `icons/` relative directory layout from `dist/` (`scripts/init-project.mjs` copies them into your project in one command). See the [Dual-Host Integration Guide](INTEGRATION.md):

- **Modern Web Admin (default)**: Load only the core `kiln-ui.min.css`, `kiln-ui.min.js`, and `icons/`. For a standalone admin built from scratch, use `body.kiln-standalone > .kiln-admin > .kiln-app[data-kiln-app]`. When embedding into an existing admin shell, wrap the main content area in `<div class="kiln-admin"><div class="kiln-shell">…</div></div>` (override `--kiln-host-top` if the host has a fixed top bar).
- **WordPress Plugin Adaptation**: In addition to the core assets, load the WP adapter layer — `kiln-ui-wp.min.css` must load **after** the core CSS, and `kiln-ui-wp.min.js` must load **before** the core JS. Capture the actual `hook_suffix` returned when registering your menu and enqueue only on matching admin screens. See the [example plugin main file](examples/kiln-example.php) or the [PHP helper](wp-helper.php).

### 1.2 Root Container, Partial Embedding & Multi-Instance Coexistence

- **Modern Web Admin Root**: Every component must live inside `.kiln-admin`:
  ```html
  <div class="kiln-admin my-app">
    <div class="kiln-shell">...</div>
  </div>
  ```
- **WordPress Full-Page & Partial Embedding**:
  - Full-page plugin screen: `div.wrap.kiln-admin.my-plugin-root > div.kiln-shell` (reuses WP's native menu and admin bar; never nest `.kiln-app`).
  - Partial embedding: Post metaboxes, list table cells, and taxonomy fields use `.kiln-admin.kiln-admin--embedded` to keep theme tokens and control compatibility while inheriting the host background, spacing, and native `<form>` (see [native screen embedding](INTEGRATION.md#wp-embedded)).
  - **WordPress-Only Classes (`wpOnly`; only for WP admin screens that load `kiln-ui-wp.css`, never for Web Admin)**:
    - `.kiln-admin--fullbleed`: Added to `.wrap.kiln-admin.kiln-admin--fullbleed` to remove WP `#wpcontent` left padding and stretch the canvas edge to edge.
    - `.kiln-admin--metabox`: Added to `.kiln-admin.kiln-admin--embedded.kiln-admin--metabox` for compact vertical grids and `13px` body type inside post/CPT sidebar metaboxes.
    - `.kiln-metabox-result`: Bordered, subtly tinted scrollable output box (`max-height: 360px`) for diagnostics or response summaries inside a metabox.
- **Duplicate-Load Protection**: If multiple modules or plugins load `kiln-ui.js`, `window.KilnUI.__kilnLoaded` skips re-binding and checks `buildId` to warn about version mismatches.
- **AJAX Partial Refreshes**: Call `KilnUI.init(container)` after inserting new DOM (idempotent; automatically sweeps detached portal nodes). Call `KilnUI.destroy(container)` before replacing old DOM.
- **Native `hidden` Attribute**: `.kiln-admin [hidden]` and `.kiln-portal [hidden]` enforce `display: none !important`, so any component can be toggled directly via `el.hidden = true/false`.

### 1.3 Brand Accent Overrides (Auto-Synced to Portals)

```css
.my-app.kiln-admin {
  --kiln-primary: #2271b1;
  --kiln-primary-hover: #135e96;
  --kiln-primary-active: #0a4b78;
  --kiln-primary-soft: rgba(34, 113, 177, 0.09);
  --kiln-primary-border: rgba(34, 113, 177, 0.26);
}
```

Overlays (Modal, Drawer, Dropdown, Listbox, Popover, Toast) mount under `body > .kiln-portal`. Opening an overlay copies the primary accent and default focus tokens from the trigger's enclosing `.kiln-admin`. If you switch theme tokens via JS at runtime, call `KilnUI.syncTheme()` to update mounted portals immediately.

---

## 2. Design Tokens & Layout Utilities

### 2.1 Core Visual Tokens (defined in `src/css/00-tokens.css`)

| Category | Token | Default | Purpose |
| --- | --- | --- | --- |
| **Background** | `--kiln-bg-canvas` / `--kiln-bg-surface` / `--kiln-bg-subtle` / `--kiln-bg-muted` / `--kiln-bg-ink` | `#f4f7f7` / `#ffffff` / `#f8fafa` / `#edf2f4` / `#17212b` | Canvas / card / subtle surface / control fill / dark-ink bar & tooltip |
| **Text** | `--kiln-text` / `--kiln-text-secondary` / `--kiln-text-muted` / `--kiln-text-subtle` | `#17212b` / `#3c4a57` / `#5c6975` / `#6e7b87` | Primary / secondary / helper copy / muted label |
| **Semantic** | `--kiln-primary` / `--kiln-success` / `--kiln-warning` / `--kiln-danger` / `--kiln-info` | `#3b5bdb` / `#087b78` / `#a65f00` / `#b42318` / `#2f54eb` | Accent / success / warning / danger / info (each includes `-soft` & `-border`; error ring `--kiln-focus-ring-danger`) |
| **Ink & Preview** | `--kiln-ink-text*` / `--kiln-ink-info|success|warning|danger` / `--kiln-serp-text|muted|link` | High-contrast dark ink scale / SERP semantic colors | Dark-ink Toast, sticky save bar, and search preview tokens |
| **Font Sizes** | `--kiln-text-xs` / `sm` / `md` / `lg` / `xl` / `2xl` / `3xl` | `0.75rem` / `0.8125rem` / `0.875rem` / `0.9375rem` / `1.125rem` / `1.375rem` / `1.625rem` | Exact integer `12 / 13 / 14 / 15 / 18 / 22 / 26px` at `16px` root; scales with Dynamic Type (never `.5px`) |
| **Radii** | `--kiln-radius-xs` / `--kiln-radius-control` / `--kiln-radius-md` / `--kiln-radius-lg` | `4px` / `6px` / `8px` / `10px` | Badges & chips / controls / overlays & inner blocks / cards & modals |
| **Z-Index** | `--kiln-z-header` / `--kiln-z-backdrop` / `modal` / `popover` / `toast` / `tooltip` | `30` / `100000` ~ `100200` | Sticky headers / overlays safely above WP `#wpadminbar (99999)` |

### 2.2 Layout Containers & Utility Classes

| Class | Purpose |
| --- | --- |
| `.kiln-shell` / `.kiln-shell--narrow` / `.kiln-shell--dashboard` / `.kiln-shell--wide` | Centered max-width page containers (`1040px` / `780px` / `920px` / `1280px`) |
| `.kiln-stack` / `.kiln-stack--sm` / `.kiln-stack--lg` | Vertical even spacing (`16px` / `8px` / `24px`) |
| `.kiln-cluster` / `.kiln-cluster--between` / `.kiln-cluster--end` / `.kiln-cluster--nowrap` | Wrapping horizontal flex / space-between / right-aligned / no-wrap |
| `.kiln-grid` / `.kiln-grid--3` / `.kiln-grid--4` / `.kiln-grid--auto` | Responsive 2-col / 3-col / 4-col / auto-fill grid via `--kiln-grid-min` (default `240px`); stacks on mobile |
| `.kiln-form-row` / `.kiln-form-row--3` / `.kiln-form-row--2-1` / `.kiln-form-row--inline-action` | Multi-column form rows (2-col / 3-col / 2:1 / input + trailing action button); stacks on mobile |
| `.kiln-split` / `.kiln-split--sidebar-left` / `.kiln-sticky` | Main + aside layout (right aside by default, `--sidebar-left` flips left; `--kiln-split-aside` sets width) and sticky helper |
| `.kiln-divider` (`.kiln-divider--dashed` / `.kiln-divider--vertical` / `.kiln-divider--text` / `.kiln-divider--left`) / `.kiln-kicker` | Dividers (solid, dashed, inline vertical, centered/left labeled; collapses spacing inside `.kiln-stack`) / uppercase section kicker |
| `.kiln-editor-bar` (`.is-scrolled`) | Single-row sticky editor top bar (back button + breadcrumb + actions; adds `.is-scrolled` for full-bleed frosted bottom border) |
| `.kiln-dirty-dot` | Unsaved indicator in editor actions. Start with `hidden`, listen for `kiln:dirty-change`, toggle with `event.detail.dirty`, and call `KilnUI.forms.markClean(form)` after saving. |
| `.kiln-canvas-tabs` | Underline tabs placed outside a card. Reuse `data-kiln-tabs` roles, attributes, and panels, replacing the list class with `.kiln-canvas-tabs` and buttons with `.kiln-card__tab`. |
| `.kiln-num` / `.kiln-mono` / `.kiln-truncate` / `.kiln-clamp-2` / `.kiln-clamp-3` / `.kiln-sr-only` / `.kiln-quiet-link` | Tabular numbers / monospace / single-line ellipsis / 2- or 3-line clamp / screen-reader-only text / low-noise text link |
| `.kiln-text-muted` / `.kiln-text-subtle` / `.kiln-text-success` / `.kiln-text-warning` / `.kiln-text-danger` | Muted / subtle / success, warning, and danger text colors |

---

## 3. Icon System (152 Built-in Lucide Icons + 8 Platform Brand Icons)

Reference core UI icons with SVG `<use>` pointing to `kiln-ui.svg`. Sizes are default `16px`, `.kiln-icon--sm` (`14px`), and `.kiln-icon--lg` (`20px`):

```html
<svg class="kiln-icon" aria-hidden="true">
  <use href="./dist/icons/kiln-ui.svg#plus"></use>
</svg>
```

Optional monochrome platform brand marks live in `kiln-brands.svg` (8 symbols: `openai`, `claude`, `gemini`, `perplexity`, `deepseek`, `meta`, `google`, `bing`). Add `.kiln-icon--brand` (`currentColor` fill, no stroke):

```html
<svg class="kiln-icon kiln-icon--brand" aria-hidden="true">
  <use href="./dist/icons/kiln-brands.svg#openai"></use>
</svg>
```

**Complete Icon Allowlist (152 core UI icons — do not use names outside this list)**:
- **Navigation & Direction**: `arrow-left`, `arrow-right`, `arrow-up-right`, `chevron-down`, `chevron-up`, `chevron-left`, `chevron-right`, `external-link`, `menu`
- **Status & Security**: `check`, `circle-check`, `circle-alert`, `triangle-alert`, `info`, `shield-check`
- **Common Actions & Editing**: `plus`, `x`, `search`, `filter`, `sliders-horizontal`, `copy`, `eye`, `eye-off`, `pencil`, `trash-2`, `refresh-cw`, `download`, `upload`, `more-horizontal`, `more-vertical`
- **Admin Objects & Tools**: `settings`, `inbox`, `file-text`, `file-check`, `file-warning`, `folder`, `link`, `tag`, `book-open`, `bell`, `calendar`, `clock`, `key`, `database`, `globe`, `user`, `code`, `image`, `languages`
- **Layout & Interface Controls**: `home`, `layout-dashboard`, `layout-grid`, `minus`, `arrow-up`, `arrow-down`, `arrow-up-down`, `grip-vertical`, `rotate-ccw`, `save`, `users`, `lock`, `log-out`, `circle-help`
- **Commerce & Fulfillment**: `shopping-bag`, `shopping-cart`, `store`, `package`, `package-check`, `truck`, `warehouse`, `boxes`, `barcode`, `credit-card`, `wallet`, `receipt`, `percent`, `ticket`, `badge-dollar-sign`, `tags`, `star`, `heart`
- **AI & Automation**: `sparkles`, `bot`, `brain`, `wand-sparkles`, `cpu`, `workflow`, `message-square`, `send`, `zap`, `loader-circle`
- **Tools & Utilities**: `wrench`, `hammer`, `terminal`, `braces`, `file-code`, `file-json`, `file-spreadsheet`, `scissors`, `crop`, `clipboard-check`, `maximize-2`, `share-2`
- **SEO & GEO**: `trending-up`, `trending-down`, `bar-chart-3`, `line-chart`, `target`, `radar`, `scan-search`, `link-2`, `unlink`, `list-tree`, `network`, `quote`, `hash`, `compass`, `map-pin`, `flag`, `sun`, `moon`, `panel-left`, `mail`, `phone`, `archive`, `pin`, `bookmark`, `coins`, `banknote`, `gift`, `shopping-basket`, `qr-code`, `undo-2`, `repeat`, `message-circle`, `mic`, `paperclip`, `sliders-vertical`, `activity`, `layers`, `calculator`, `ruler`, `palette`, `type`, `eraser`, `printer`, `chart-pie`, `gauge`, `rss`, `award`, `route`, `search-check`

---

## 4. Component Reference (Copy-Paste Examples)

### 4.1 Layout & Navigation

<a id="app-shell"></a>

#### Standalone App Shell

Use only for Web Admins that lack their own primary navigation (full example: [standalone Web Admin](examples/web.php)). `.kiln-shell` controls content width and works independently; admins with an existing shell only need `.kiln-admin` around their content area.

```html
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-app" data-kiln-app="my.app.sidebar">
      <a class="kiln-app__skip" href="#kiln-main">Skip to main content</a>
      <div class="kiln-app__dock">
        <aside class="kiln-app__sidebar">
          <div class="kiln-app__brand">
            <span class="kiln-app__mark" aria-hidden="true">K</span>
            <span class="kiln-app__name">Admin Console</span>
            <button type="button" class="kiln-drawer__close kiln-app__close" data-kiln-drawer-close aria-label="Close menu"><svg class="kiln-icon"><use href=".../kiln-ui.svg#x"></use></svg></button>
          </div>
          <nav class="kiln-app__nav" id="app-nav" aria-label="Primary navigation">
            <details open>
              <summary class="kiln-app__item"><svg class="kiln-icon" aria-hidden="true"><use href=".../kiln-ui.svg#folder"></use></svg><span>Operations</span><svg class="kiln-icon kiln-icon--sm kiln-app__caret" aria-hidden="true"><use href=".../kiln-ui.svg#chevron-right"></use></svg></summary>
              <div class="kiln-app__children">
                <a class="kiln-app__item" href="/overview" aria-current="page"><svg class="kiln-icon" aria-hidden="true"><use href=".../kiln-ui.svg#database"></use></svg><span>Overview</span></a>
                <a class="kiln-app__item" href="/orders"><svg class="kiln-icon" aria-hidden="true"><use href=".../kiln-ui.svg#file-text"></use></svg><span>Orders</span></a>
              </div>
            </details>
          </nav>
          <button type="button" class="kiln-btn kiln-btn--ghost kiln-app__collapse" aria-controls="app-nav" aria-expanded="true">
            <svg class="kiln-icon" aria-hidden="true"><use href=".../kiln-ui.svg#chevron-left"></use></svg><span data-kiln-collapse>Collapse sidebar</span><span data-kiln-expand hidden>Expand</span>
          </button>
        </aside>
      </div>
      <div class="kiln-app__workspace">
        <header class="kiln-app__bar">
          <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon kiln-app__menu" aria-label="Open menu" aria-controls="app-menu" aria-haspopup="dialog" aria-expanded="false"><svg class="kiln-icon"><use href=".../kiln-ui.svg#menu"></use></svg></button>
          <ol class="kiln-breadcrumb"><li>Operations</li><li aria-current="page">Overview</li></ol>
          <button type="button" class="kiln-btn kiln-btn--ghost kiln-app__account">Alex Rivera</button>
        </header>
        <main><div class="kiln-shell"><h1 class="kiln-title" id="kiln-main" tabindex="-1">Overview</h1></div></main>
      </div>
      <div class="kiln-drawer kiln-drawer--left kiln-app-drawer" id="app-menu" data-kiln-drawer aria-hidden="true" inert>
        <div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-label="Navigation menu"><div class="kiln-drawer__body"></div></div>
      </div>
    </div>
  </div>
</body>
```

- `data-kiln-app="project-unique-key"` persists the desktop collapsed state (empty string disables `localStorage`). Width defaults to `232px` and collapses smoothly to a `64px` icon rail: `<details>` groups show only their top-level icon with a subtle corner indicator, highlight the parent when a child is active, and open a floating submenu flyout to the right on hover, click, or keyboard (`Enter`/`Space`/`ArrowRight`; clicks forward to the original item). Top-level leaf items and the collapse button automatically get right-side tooltips while collapsed (keeping screen-reader labels intact); items without icons fall back to truncated text.
- Mark only the active link with `aria-current="page"`. Call `KilnUI.init(app)` after route changes to expand its parent group, and `KilnUI.destroy(app)` before replacing the shell.
- Below container width `820px`, the sidebar moves into the left drawer (reuses `kiln:modal-open` / `kiln:modal-close`; `Escape` restores focus to `.kiln-app__menu`).

<a id="workbench"></a>

#### Split Edit & Preview (Workbench)

Built for two-pane publishing or configuration workbenches (full interaction: [workbench example](examples/orders.php) and [script](examples/orders.js)). Kiln manages pane visibility, focus, and button labels; your app owns data I/O and preview rendering.

```html
<div class="kiln-shell kiln-workbench" data-kiln-workbench>
  <form data-kiln-unsaved-guard class="kiln-stack">
    <header class="kiln-editor-bar">
      <div class="kiln-editor-bar__left">
        <a class="kiln-editor-bar__back" href="/items" aria-label="Back to list"><svg class="kiln-icon"><use href=".../kiln-ui.svg#arrow-left"></use></svg></a>
        <div class="kiln-editor-bar__crumb">
          <a class="kiln-editor-bar__parent" href="/items">Products</a>
          <span class="kiln-editor-bar__sep" aria-hidden="true">/</span>
          <h1 class="kiln-editor-bar__title" id="kiln-main" tabindex="-1">Edit Product</h1>
        </div>
      </div>
      <div class="kiln-editor-bar__actions">
        <span class="kiln-dirty-dot" hidden>Unsaved</span>
        <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-preview-toggle data-kiln-preview-label="Preview" data-kiln-edit-label="Back to edit" data-kiln-hide-label="Hide preview" aria-controls="item-preview">
          <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#eye"></use></svg><span data-kiln-preview-label>Preview</span>
        </button>
        <button type="submit" class="kiln-btn kiln-btn--primary">Save changes</button>
      </div>
    </header>
    <div class="kiln-workbench__panes">
      <section data-kiln-edit class="kiln-stack" tabindex="-1" aria-label="Edit form"><!-- Form cards --></section>
      <aside id="item-preview" data-kiln-preview class="kiln-workbench__preview" tabindex="-1" aria-label="Live preview" hidden><!-- Preview content --></aside>
    </div>
  </form>
</div>
```

- Wire the toggle button with `data-kiln-preview-toggle`, `aria-controls` pointing at the preview element ID, and the three state labels (`data-kiln-preview-label`, `data-kiln-edit-label`, `data-kiln-hide-label`). When the button contains an icon, put an empty `data-kiln-preview-label` attribute on the text `<span>`.
- Above viewport `1120px` and workbench width `780px`, both panes appear side by side and preview can be collapsed. On narrower screens they switch single-pane and `Escape` returns to editing. Add `.kiln-multiline` to preview body copy to preserve line breaks and wrap long strings.
- Call `KilnUI.forms.markClean(form)` after initial load and successful saves; use `KilnUI.destroy(container)` before dynamic replacement and `KilnUI.init(container)` after mounting.

#### Sign-In & System Pages (Entry)

For standalone Web Admins only (full example: [standalone entry](examples/entry.php)). Existing admins and WordPress should keep their host login and error screens and use inline `.kiln-notice` for local errors.

- **Single-Card Entry (`.kiln-entry`)**: Default centered `420px` stack for `403` / `404` / `503` screens or minimal sign-in cards.
- **Floating Split Entry (`.kiln-entry.kiln-entry--split`)**: Two-pane rounded window (`.kiln-entry__window`) over a cool mist canvas with a pure-white form panel (`.kiln-entry__main`, `.kiln-entry__body`, `.kiln-entry__foot`) and a subtle overview panel (`.kiln-entry__aside`, `.kiln-entry__art` supporting a custom `<img>`/`<picture>` cover or falling back to pure-CSS art — **never** copy demo `entry-console-art.jpg`; leave empty and prompt the user to provide/generate a 16:9 brand image, `.kiln-entry__features` / `.kiln-entry__feature` / `.kiln-entry__feature-icon`, and `.kiln-entry__foot`). Collapses to a single card below `860px` viewport / `760px` container width.

```html
<body class="kiln-standalone">
  <div class="kiln-admin">
    <main class="kiln-entry kiln-entry--split">
      <div class="kiln-entry__window">
        <section class="kiln-entry__main" aria-label="Sign in form">
          <div class="kiln-app__brand"><span class="kiln-app__mark" aria-hidden="true">K</span><span class="kiln-app__name">Admin Console</span></div>
          <div class="kiln-entry__body kiln-stack">
            <div>
              <h1 class="kiln-title">Sign in to Console</h1>
              <p class="kiln-subtitle">Enter your work email and password to continue.</p>
            </div>
            <form method="post" action="/login" class="kiln-stack">
              <label class="kiln-field"><span class="kiln-label">Work email</span><input class="kiln-input" type="email" name="email" required></label>
              <label class="kiln-field"><span class="kiln-label">Password</span><input class="kiln-input" type="password" name="password" required></label>
              <button type="submit" class="kiln-btn kiln-btn--primary kiln-btn--block kiln-btn--lg">Sign in</button>
            </form>
          </div>
          <footer class="kiln-entry__foot"><span>Authorized team members only.</span></footer>
        </section>
        <aside class="kiln-entry__aside" aria-label="Workspace overview">
          <div class="kiln-entry__art" aria-hidden="true"></div>
          <div class="kiln-entry__features">
            <p class="kiln-kicker">WORKSPACE</p>
            <div class="kiln-entry__feature">
              <span class="kiln-entry__feature-icon" aria-hidden="true"><svg class="kiln-icon"><use href="assets/kiln-ui/icons/kiln-ui.svg#layout-dashboard"></use></svg></span>
              <div><strong>Unified workspace</strong><p>All daily operations in one place.</p></div>
            </div>
          </div>
          <footer class="kiln-entry__foot"><span class="kiln-status kiln-status--success">All systems operational</span></footer>
        </aside>
      </div>
    </main>
  </div>
</body>
```

#### Page Header, Full-Bleed App Header, Breadcrumb & Section Nav

- **Full-Bleed White App Header (`.kiln-app-header`)**: Placed at the top of `.kiln-admin` before `.kiln-shell` (inner width defaults to `1040px`, with `.kiln-app-header--narrow` at `780px` and `.kiln-app-header--wide` at `1280px`; add `.kiln-app-header--bleed` to align edge-to-edge inside WP `.wrap`). Contains an eyebrow, title, description, trailing actions, and bottom-anchored `2px` primary underline nav:
```html
<header class="kiln-app-header">
  <div class="kiln-app-header__inner">
    <div class="kiln-app-header__row">
      <div class="kiln-app-header__copy">
        <span class="kiln-app-header__eyebrow">STORE CONSOLE</span>
        <h1 class="kiln-app-header__title">Overview</h1>
        <p class="kiln-app-header__desc">Track real-time sales progress and fulfillment status.</p>
      </div>
      <div class="kiln-app-header__actions">
        <a class="kiln-btn kiln-btn--ghost kiln-btn--sm" href="#">Help &amp; Diagnostics</a>
      </div>
    </div>
    <nav class="kiln-app-header__nav" aria-label="Primary navigation">
      <a class="kiln-app-header__link is-active" href="#" aria-current="page">Overview</a>
      <a class="kiln-app-header__link" href="#">Products</a>
      <a class="kiln-app-header__link" href="#">Orders</a>
    </nav>
  </div>
</header>
```

- **Standard Page Header, Breadcrumb & Section Nav**:
  - Breadcrumbs support icon paths, chevron separators (`.kiln-breadcrumb--chevron`), and entity headers (`.kiln-breadcrumb--entity` containing circular `.kiln-breadcrumb__back`, `.kiln-breadcrumb`, and `.kiln-breadcrumb__title`, optionally followed by a status badge).
```html
<div class="kiln-shell">
  <ol class="kiln-breadcrumb">
    <li><a href="#">My Plugin</a></li>
    <li aria-current="page">Webhook Settings</li>
  </ol>
  <header class="kiln-page-header">
    <div class="kiln-page-header__copy">
      <h1 class="kiln-title">Webhook Settings</h1>
      <p class="kiln-subtitle">Manage event subscriptions and signing secrets in one place.</p>
    </div>
    <div class="kiln-page-actions">
      <button type="button" class="kiln-btn kiln-btn--secondary">Export</button>
      <button type="button" class="kiln-btn kiln-btn--primary">New</button>
    </div>
  </header>
  <nav class="kiln-section-nav">
    <a class="kiln-section-nav__link is-active" href="#">All</a>
    <a class="kiln-section-nav__link" href="#">Delivery Log</a>
  </nav>
</div>
```

#### Stepper
```html
<ol class="kiln-stepper">
  <li class="kiln-stepper__step is-done">
    <span class="kiln-stepper__badge"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#check"></use></svg></span>
    <span class="kiln-stepper__label">Connect account</span>
  </li>
  <li class="kiln-stepper__step is-active">
    <span class="kiln-stepper__badge">2</span>
    <span class="kiln-stepper__label">Map fields</span>
  </li>
  <li class="kiln-stepper__step">
    <span class="kiln-stepper__badge">3</span>
    <span class="kiln-stepper__label">Finish sync</span>
  </li>
</ol>
```
- Modifiers and states: `.kiln-stepper--compact` fits content width; `.kiln-stepper--vertical` stacks vertically for drawers, sidebars, or annotated approval flows. Wrap `.kiln-stepper__label` and `.kiln-stepper__desc` inside `.kiln-stepper__body` for subtitles. Step states: `.is-done`, `.is-active`, `.is-warning`, `.is-error`, or default (not started). For clickable steps, add `.kiln-stepper--interactive` on `<ol>` and render `<button type="button" class="kiln-stepper__btn">` inside each step.

#### Tabs (Animated Indicator / Pills / Vertical + Keyboard Navigation)
```html
<!-- Add .kiln-tabs--pills for pill styling; add data-kiln-tabs-hash to sync URL hash -->
<div class="kiln-tabs" data-kiln-tabs>
  <div class="kiln-tabs__list" role="tablist">
    <button type="button" class="kiln-tabs__tab is-active" role="tab" aria-selected="true" data-kiln-tab="general">General</button>
    <button type="button" class="kiln-tabs__tab" role="tab" aria-selected="false" tabindex="-1" data-kiln-tab="webhook">Webhooks</button>
  </div>
  <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="general">General content</div>
  <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="webhook" hidden>Webhook content</div>
</div>

<!-- Left vertical tabs (recommended for grouped settings); combine with .kiln-tabs--pills for borderless highlight blocks -->
<div class="kiln-tabs kiln-tabs--vertical" data-kiln-tabs>
  <div class="kiln-tabs__list" role="tablist" aria-orientation="vertical">
    <button type="button" class="kiln-tabs__tab is-active" role="tab" aria-selected="true" data-kiln-tab="conn">Connection</button>
    <button type="button" class="kiln-tabs__tab" role="tab" aria-selected="false" tabindex="-1" data-kiln-tab="notify">Notifications</button>
  </div>
  <div class="kiln-tabs__panels">
    <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="conn">Connection settings</div>
    <div class="kiln-tabs__panel" role="tabpanel" data-kiln-panel="notify" hidden>Notification settings</div>
  </div>
</div>
```
- Event: `kiln:tab-change`, `event.detail = { tab }`.
- Vertical mode defaults to `208px` nav width (override via `--kiln-tabs-nav-width`), sticks on desktop with `ArrowUp` / `ArrowDown` navigation, and collapses to horizontal scrolling at `≤ 782px`.

#### Disclosure & Accordion
```html
<!-- Add data-kiln-disclosure-group for exclusive accordion behavior; omit to allow multiple open items -->
<div class="kiln-disclosure-group" data-kiln-disclosure-group>
  <details class="kiln-disclosure" open>
    <summary>Section title</summary>
    <div class="kiln-disclosure__body">Expanded content (smooth WAAPI height transition)</div>
  </details>
</div>
```

---

### 4.2 Actions

#### Button & Button Group
```html
<div class="kiln-btn-group">
  <button type="button" class="kiln-btn kiln-btn--primary">Primary</button>
  <button type="button" class="kiln-btn kiln-btn--secondary">Secondary</button>
  <button type="button" class="kiln-btn kiln-btn--ghost">Ghost</button>
  <button type="button" class="kiln-btn kiln-btn--danger-ghost">Danger ghost</button>
  <button type="button" class="kiln-btn kiln-btn--danger">Danger outline</button>
  <button type="button" class="kiln-btn kiln-btn--danger-solid">Danger solid</button>
  <button type="button" class="kiln-btn kiln-btn--link">Link</button>
</div>
```
- **Sizes**: `.kiln-btn--sm` (`30px`), default (`36px`), `.kiln-btn--lg` (`40px`), `.kiln-btn--icon` (square icon button), `.kiln-btn--block` (full width).
- **States**: `.is-loading` (built-in spinner), `disabled`.
- **Groups**: `.kiln-btn-group.kiln-btn-group--attached` for segmented joined buttons; `.kiln-btn-group--end` to align right.
- **WP Compatibility**: Native WordPress `.button` / `.button-primary` inside `.kiln-admin` automatically inherit aligned radii and shadows.

#### Dropdown Menu
```html
<div class="kiln-dropdown" data-kiln-dropdown>
  <!-- data-kiln-align: start | center | end (use end on table trailing actions) -->
  <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-dropdown-trigger data-kiln-align="start">More actions</button>
  <div class="kiln-dropdown__menu" role="menu" data-kiln-dropdown-menu hidden>
    <div class="kiln-dropdown__label">Group label</div>
    <button type="button" class="kiln-dropdown__item" role="menuitem">Edit</button>
    <hr class="kiln-dropdown__sep">
    <button type="button" class="kiln-dropdown__item kiln-dropdown__item--danger" role="menuitem">Delete</button>
  </div>
</div>
```

---

### 4.3 Forms

#### Input, Addons, Search, Textarea & Validation
```html
<div class="kiln-field-group">
  <!-- Basic input + required asterisk + hint -->
  <label class="kiln-field">
    <span class="kiln-label">Site ID <span class="kiln-label__required">*</span></span>
    <input class="kiln-input" type="text" name="site_id" required>
    <span class="kiln-hint">Lowercase letters and hyphens only.</span>
  </label>

  <!-- Error state: set aria-invalid="true" on input -->
  <label class="kiln-field">
    <span class="kiln-label">Timeout</span>
    <div class="kiln-input-group">
      <input class="kiln-input" type="number" aria-invalid="true" value="120">
      <span class="kiln-input-group__addon">sec</span>
    </div>
    <span class="kiln-error">Recommended maximum is 30 seconds</span>
  </label>

  <!-- Leading addon -->
  <div class="kiln-input-group">
    <span class="kiln-input-group__addon">https://</span>
    <input class="kiln-input" type="text" placeholder="api.example.com">
  </div>

  <!-- Search box with single clear button (suppresses duplicate WebKit ×) -->
  <div class="kiln-search">
    <svg class="kiln-icon kiln-icon--sm kiln-search__icon" aria-hidden="true"><use href=".../kiln-ui.svg#search"></use></svg>
    <input class="kiln-input kiln-input--sm" type="search" placeholder="Filter…">
    <button type="button" class="kiln-search__clear" aria-label="Clear" hidden>
      <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#x"></use></svg>
    </button>
  </div>

  <!-- Textarea (.kiln-textarea--mono for code/JSON) -->
  <textarea class="kiln-textarea kiln-textarea--mono" rows="3"></textarea>
</div>
```
- Compact height modifier: `.kiln-input--sm` (`30px`, ideal for filter bars). Add `.kiln-input--no-spin` to hide number spinners.

#### Secret Input & Copyable Read-Only Box
```html
<div class="kiln-field">
  <label class="kiln-label" for="api-key">API Key</label>
  <div class="kiln-secret">
    <input id="api-key" class="kiln-input kiln-input--mono" type="password" name="api_key" value="sk_live_xxx">
    <button type="button" class="kiln-secret__toggle" data-kiln-secret-toggle aria-label="Toggle visibility">
      <svg class="kiln-icon"><use href=".../kiln-ui.svg#eye"></use></svg>
    </button>
  </div>
</div>

<div class="kiln-copyable">
  <code class="kiln-copyable__value">https://api.example.com/v1/webhooks/orders</code>
  <button type="button" class="kiln-copyable__btn" data-kiln-copy="https://api.example.com/v1/webhooks/orders" data-copy-success="Endpoint copied" aria-label="Copy">
    <svg class="kiln-icon"><use href=".../kiln-ui.svg#copy"></use></svg>
  </button>
</div>
```

#### Listbox (Enhanced Native `<select>`)
```html
<!-- Use .kiln-select--sm in filter bars (auto-generates .kiln-listbox--sm); add aria-invalid="true" for error state; supports optgroup and disabled -->
<select class="kiln-select" name="region" data-kiln-listbox>
  <optgroup label="Popular">
    <option value="us-east" selected>US East (Virginia)</option>
    <option value="sg">APAC (Singapore)</option>
  </optgroup>
</select>
```
- Selection changes fire a bubbling native `change` event on `<select>`, so form submission works seamlessly. `.kiln-listbox*` (including `.kiln-listbox--sm`) is runtime-generated; never hand-author it.

#### Switch, Checkbox, Radio, Choice Card, Setting Row & Unsaved Guard
```html
<form data-kiln-unsaved-guard>
  <!-- Choice card group -->
  <div class="kiln-choice-cards">
    <label class="kiln-choice-card">
      <input class="kiln-radio" type="radio" name="mode" value="async" checked>
      <span class="kiln-choice__text"><strong>Async queue</strong><span class="kiln-choice__desc">Does not block storefront requests</span></span>
    </label>
  </div>

  <!-- Setting switch row -->
  <div class="kiln-setting-row">
    <div class="kiln-setting-row__copy">
      <span class="kiln-setting-row__title">Retry on failure</span>
      <span class="kiln-hint">Retries up to 3 times with exponential backoff.</span>
    </div>
    <input class="kiln-switch" type="checkbox" role="switch" name="retry" checked aria-label="Retry on failure">
  </div>

  <!-- Standard checkbox -->
  <label class="kiln-choice"><input class="kiln-checkbox" type="checkbox" name="opt"><span>Enable debug mode</span></label>

  <!-- .kiln-btn--save-guard stays muted while clean and highlights automatically when dirty -->
  <button type="submit" class="kiln-btn kiln-btn--primary kiln-btn--save-guard">Save changes</button>
</form>
```
- Call `KilnUI.forms.markClean(form)` (or dispatch `kiln:form-clean`) after a successful save to clear unload and modal close guards.

#### Inline Prefix, Trailing Action Input & AI Field
```html
<!-- Single-border inline prefix -->
<div class="kiln-input-group kiln-input-group--inline-prefix">
  <span class="kiln-input-group__addon">USD $</span>
  <input class="kiln-input kiln-num" type="number" value="1280">
</div>

<!-- Input with embedded trailing icon button (e.g. FAQ row delete) -->
<div class="kiln-input-inline-action">
  <input class="kiln-input" type="text" value="FAQ question title">
  <button type="button" class="kiln-input-inline-action__btn" aria-label="Delete">
    <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#trash-2"></use></svg>
  </button>
</div>

<!-- AI-assisted field (single-line input embeds trigger inline; textarea integrates bottom action bar) -->
<div class="kiln-ai-field" data-kiln-ai-field>
  <input class="kiln-input" type="text" placeholder="Enter title…">
  <div class="kiln-ai-field__actions">
    <button type="button" class="kiln-ai-field__undo" data-kiln-ai-undo hidden>Undo</button>
    <button type="button" class="kiln-ai-field__btn" data-kiln-ai-trigger aria-label="AI assist">
      <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#sparkles"></use></svg>
    </button>
  </div>
</div>

<div class="kiln-ai-field" data-kiln-ai-field>
  <textarea class="kiln-textarea" rows="4" placeholder="Write draft copy or rough notes…"></textarea>
  <div class="kiln-ai-field__bar">
    <div class="kiln-ai-field__chips">
      <button type="button" class="kiln-ai-field__chip" data-kiln-ai-action="translate">Translate</button>
      <button type="button" class="kiln-ai-field__chip" data-kiln-ai-action="polish">Polish copy</button>
    </div>
    <div class="kiln-ai-field__actions">
      <button type="button" class="kiln-ai-field__undo" data-kiln-ai-undo hidden>Undo</button>
      <button type="button" class="kiln-ai-field__btn" data-kiln-ai-trigger>
        <svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#sparkles"></use></svg>
        <span>AI Polish</span>
      </button>
    </div>
  </div>
</div>
```
- Listen for `kiln:ai-trigger` (`detail: { action, field, input, value, trigger }`), toggle loading via `KilnUI.aiField.setLoading(field, true/false, statusText?)` (diagonal shimmer + pulsing sparkles, optional live `[aria-live]` hint status text, no spinner), and commit output with `KilnUI.aiField.applyResult(field, text)` (triggers `.kiln-ai-flash` glow and reveals Undo).
- Compact inline input for tables and short fields: `.kiln-input.kiln-input--inline`.

#### Segmented Control (GPU Sliding Thumb)
```html
<div class="kiln-segmented" data-kiln-segmented role="group" aria-label="Frequency">
  <button type="button" class="kiln-segmented__item is-active" data-value="realtime" aria-pressed="true">Realtime</button>
  <button type="button" class="kiln-segmented__item" data-value="daily" aria-pressed="false">Daily</button>
</div>
```
- Event: `kiln:change`, `event.detail = { value }`. Add `.kiln-segmented--sm` (`30px`) to align with `.kiln-btn--sm`.

#### Dropzone
```html
<div class="kiln-dropzone" data-kiln-dropzone>
  <input type="file" accept=".json,.csv" multiple aria-label="Upload files">
  <div class="kiln-dropzone__icon"><svg class="kiln-icon"><use href=".../kiln-ui.svg#upload"></use></svg></div>
  <div class="kiln-dropzone__title">Click or drag files here to upload</div>
  <div class="kiln-dropzone__meta">JSON / CSV, up to 5 MB</div>
  <div class="kiln-dropzone__files" data-kiln-dropzone-files></div>
</div>
```
- Compact horizontal variant: `.kiln-dropzone--compact` (great for drawers and settings rows). Use `aria-invalid="true"` for errors and `aria-disabled="true"` (plus `disabled` on `<input type="file">`) when disabled. Drag-reject toasts read `i18n.dropzoneInvalidType` (`'Unsupported file type'` / `'不支持的文件类型'`) and `i18n.dropzoneAllowedHint` (`'Allowed: {accept}'` / `'仅限 {accept}'`) from the enclosing root locale.

#### Date Range Picker
```html
<!-- Add .kiln-date-range--sm (30px) in filter bars; progressively enhances hidden or type="date" inputs -->
<div class="kiln-date-range" data-kiln-date-range data-placeholder="Select date range…">
  <input type="hidden" name="start_date" value="2026-03-01" data-kiln-date-start>
  <input type="hidden" name="end_date" value="2026-03-07" data-kiln-date-end>
</div>
```
- Includes quick presets (`Today / Last 7 days / Last 30 days / This month`), bidirectional hover range highlight, auto-swapping reversed picks, day-count badge, and one-click clear. Fires native `input`/`change` and `kiln:date-range-change` (`detail: { start, end, days }`), and integrates with form `reset` and unsaved guards. `.kiln-date-range__*` is runtime-generated; never hand-author it.

#### Date & DateTime Picker
```html
<!-- Single date (.kiln-date-picker--sm for filter bars); progressively enhances hidden, text, date, or datetime-local inputs -->
<div class="kiln-date-picker" data-kiln-date-picker data-kiln-placeholder="Select publish date…" data-kiln-presets="today,tomorrow,next7">
  <input type="hidden" name="publish_date" value="2026-04-10" min="2026-04-01" max="2026-06-30">
</div>

<!-- DateTime mode: add data-kiln-time and optional data-kiln-minute-step (default 1, max 30); set data-kiln-clearable="false" to lock clearing -->
<div class="kiln-date-picker kiln-date-picker--sm" data-kiln-date-picker data-kiln-time="true" data-kiln-minute-step="5" data-kiln-clearable="false" data-kiln-align="end">
  <input type="hidden" name="scheduled_at" value="2026-04-10T14:30" min="2026-04-01T09:00" max="2026-06-30T18:00">
</div>
```
- Shares the portal calendar engine with `.kiln-date-range` (`role="dialog"`, `positionFloating` clamping, `Arrow*`/`PageUp`/`PageDown`/`Home`/`End`/`Enter`/`Space`/`Escape` keyboard navigation, modal Escape coordination, per-root `en`/`zh` i18n, and `KilnUI.destroy(scope)` cleanup).
- Pure date mode commits and closes immediately on day selection (`YYYY-MM-DD`, with footer `Today` / `Clear` shortcuts). DateTime mode (`data-kiln-time`) edits a draft date + hour/minute selectors and commits `YYYY-MM-DDTHH:mm` on `Confirm` or `Now` (`Escape` discards uncommitted edits).
- Opt-in presets via `data-kiln-presets` accept comma-separated `yesterday`, `today`, `tomorrow`, `next7`, `next30`, `now` (bare `data-kiln-presets` defaults to `yesterday,today,tomorrow`). Fires bubbling native `input`/`change` and `kiln:date-change` (`detail: { value, date, time }`), and integrates with `form.reset()` and `[data-kiln-unsaved-guard]`. `.kiln-date-picker__*` is runtime-generated; never hand-author it.

#### InputNumber & Slider
```html
<!-- InputNumber: default | .kiln-number--sm -->
<div class="kiln-number" data-kiln-number>
  <button type="button" class="kiln-number__btn" data-kiln-number-dec aria-label="Decrease">−</button>
  <input type="number" class="kiln-number__input" value="1" min="0" max="10" step="1">
  <button type="button" class="kiln-number__btn" data-kiln-number-inc aria-label="Increase">+</button>
</div>

<!-- Slider: supports data-kiln-slider-suffix unit label -->
<div class="kiln-slider" data-kiln-slider data-kiln-slider-suffix="%">
  <div class="kiln-slider__head">
    <label class="kiln-label" for="quality">Compression quality</label>
    <span class="kiln-slider__value" data-kiln-slider-value>80%</span>
  </div>
  <input id="quality" type="range" class="kiln-slider__input" min="0" max="100" value="80">
  <div class="kiln-slider__marks"><span>0%</span><span>100%</span></div>
</div>
```

#### OTP Verification Code Input
```html
<!-- Default 6-digit with separator; compact .kiln-otp--sm; alphanumeric via data-kiln-otp-mode="alphanumeric" -->
<div class="kiln-otp" data-kiln-otp data-kiln-otp-mode="numeric" role="group" aria-label="6-digit verification code">
  <input type="hidden" name="code" data-kiln-otp-value>
  <input type="text" class="kiln-otp__cell" inputmode="numeric" autocomplete="one-time-code" aria-label="Digit 1" placeholder="·">
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 2" placeholder="·">
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 3" placeholder="·">
  <span class="kiln-otp__sep" aria-hidden="true"></span>
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 4" placeholder="·">
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 5" placeholder="·">
  <input type="text" class="kiln-otp__cell" inputmode="numeric" maxlength="1" aria-label="Digit 6" placeholder="·">
</div>
```
- **Required Hidden Input**: Every `[data-kiln-otp]` container must include `input[type="hidden"][data-kiln-otp-value]`. Kiln syncs its value and dispatches `input`/`change` (works with `data-kiln-unsaved-guard`).
- **Interaction & Keyboard**: Single characters auto-advance; the first cell omits `maxlength="1"` alongside `autocomplete="one-time-code"` so mobile SMS autofill is never truncated. Pasted or multi-character input strips disallowed characters (spaces/hyphens), distributes across cells, and uppercases in `alphanumeric` mode. `Backspace` clears or steps back; `ArrowLeft`/`ArrowRight`/`Home`/`End` navigate cells; form `reset` clears/restores values and removes validation classes.
- **States & Events**: Toggle `is-loading` / `is-valid` / `is-invalid` (optionally add `is-shaking`, disabled under `prefers-reduced-motion`). Dispatches `kiln:otp-change` (`detail: { value, complete }`) and `kiln:otp-complete` when filled.

---

### 4.4 Data Display

#### Key-Value, Summary Grid & Fixed Table Columns

Under `dl.kiln-kv`, wrap each `dt`/`dd` pair in `div.kiln-kv__row`; add `.kiln-kv--stacked` in narrow sidebars. Use `.kiln-summary-grid` for multi-item summaries (`.kiln-summary-grid--1col` or `.kiln-summary-grid--3col` for 1 or 3 columns, `.kiln-summary-grid--plain` to remove background fills, and `.kiln-summary-grid__item--span` to span long values across columns). Compare long text wrapping in the [summary example](../docs.html#card). Combine `.kiln-table--fixed` with `<colgroup>` to stabilize column widths between skeleton and loaded states; see [Table Modes](#adaptive-table) for responsiveness.

#### Card, Integrated Tabs, Section & Summary Grid
```html
<!-- .kiln-card--subtle for quiet tinted surface; .kiln-card--overflow-visible to allow inner popovers/badges to overflow -->
<section class="kiln-card">
  <!-- Integrated top status tabs (fires kiln:change { value }); trailing metadata goes in .kiln-card__tabs-meta -->
  <div class="kiln-card__tabs" data-kiln-card-tabs role="group" aria-label="Status filter">
    <div class="kiln-card__tabs-list">
      <button type="button" class="kiln-card__tab is-active" data-value="all" aria-pressed="true">All <span class="kiln-card__tab-count">12</span></button>
      <button type="button" class="kiln-card__tab" data-value="pending" aria-pressed="false">Pending <span class="kiln-card__tab-count">3</span></button>
    </div>
    <div class="kiln-card__tabs-meta">Updated 10:42</div>
  </div>
  <header class="kiln-card__head">
    <div><h2 class="kiln-card__title">Title</h2><p class="kiln-card__desc">Subtitle</p></div>
    <!-- .kiln-card__actions (.kiln-card__actions--nowrap prevents short buttons from wrapping) -->
    <div class="kiln-card__actions kiln-card__actions--nowrap">
      <span class="kiln-badge kiln-badge--success">Healthy</span>
    </div>
  </header>
  <!-- Use .kiln-card__body--flush for edge-to-edge tables or lists -->
  <div class="kiln-card__body">
    <!-- 24px spaced drawer/sidebar section + borderless tinted 2-col summary grid (--1col for narrow columns) -->
    <section class="kiln-section">
      <div class="kiln-section__head"><h3 class="kiln-section__title">Details</h3></div>
      <dl class="kiln-summary-grid">
        <div class="kiln-summary-grid__item"><dt>Version</dt><dd><code>v2.4.2</code></dd></div>
        <div class="kiln-summary-grid__item"><dt>Status</dt><dd><span class="kiln-badge kiln-badge--success">Healthy</span></dd></div>
      </dl>
    </section>
  </div>
  <footer class="kiln-card__foot">
    <span>Footer note</span>
    <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Refresh</button>
  </footer>
</section>
```

#### Stat Cards

When grouping related KPIs inside one card, use `<dl class="kiln-stat-grid kiln-stat-grid--grouped">`, with each `.kiln-stat` containing `dt.kiln-stat__label` and `dd.kiln-stat__value`. An optional `.kiln-stat__mark` sits before the label `span` inside `dt` with `aria-hidden="true"`; standalone stat cards use `.kiln-stat__icon` in the header. See the [dashboard template](templates/dashboard.html) for summary rows, splits, and full-width breakdowns.

Use `ul.kiln-card-list` for task/status rows inside a card: each `li.kiln-card-list__row` holds a wrappable `.kiln-card-list__body` with action links as siblings. Compact footer metadata can use `dl.kiln-cluster.kiln-meta-list`.
```html
<section class="kiln-stat-grid">
  <div class="kiln-stat">
    <div class="kiln-stat__head"><span class="kiln-stat__label">24h Deliveries</span></div>
    <div class="kiln-stat__value">4,920</div>
    <!-- Delta tone: .is-up (green) / .is-down (red) / .is-flat (gray) -->
    <div class="kiln-stat__foot"><span class="kiln-stat__delta is-up">99.6%</span><span>Success rate</span></div>
  </div>
</section>
```

**Opt-in numeric count-up (`data-kiln-countup` & `KilnUI.countUp`)**: Add `data-kiln-countup` (optional duration in ms, default `520`, clamped `120–2000`) to any `.kiln-stat__value` to animate smoothly once it enters the viewport while preserving prefixes, commas, decimals, and suffixes. Call `KilnUI.countUp(el, nextText)` to transition from the current displayed number to a new value (respects `prefers-reduced-motion` and cleans up on `KilnUI.destroy()`).

<a id="adaptive-table"></a>

#### Adaptive Data Table (2.0.0)

Place `data-kiln-table` on the container wrapping filters, bulk bar, table, and pagination. Use a separate container for short tables inside drawers. Responsiveness reacts to container width rather than viewport sniffing or DOM duplication. See the runnable [orders & amount compare example](examples/orders.php) and [integration guide](INTEGRATION.md).

| Use Case | Markup & Behavior |
| --- | --- |
| Management list | `data-kiln-table="adaptive"`. Optional leading `.is-check`, followed by `.kiln-table__primary` title, `.kiln-table__status`, and `.kiln-table__value`. Keep primary actions as real links/buttons. Add `.kiln-table__select-label` inside the select-all header for narrow screens |
| Secondary columns | Mark both `<th>` and each `<td>` with `data-priority="3"` or `"2"`. Priority 3 hides at `≤ 900px`; priority 2 hides at `≤ 720px` and reveals `.kiln-table__summary` inside the primary cell. At `≤ 500px` rows reflow into stacked lists. Keep full values inspectable if summaries truncate |
| Comparison report | Under `data-kiln-table="compare"`, place `.kiln-table-scroll-hint` immediately before `.kiln-table-wrap` (`role="region"` + accessible label). Keep the first column a short row label so it stays sticky while scrolling; the hint and keyboard entry show only on actual overflow |
| Drawers, modals, metaboxes | Choose one of the modes above and set `data-density="compact"` on `table.kiln-table`. Keep header associations via `scope="row"` and `scope="col"`. Provide standalone sort controls if a sortable column might collapse |

These rules assume the column structure above. Do not drop them onto arbitrary wide reports or hide unique actions, inputs, or sensitive values in collapsible columns. Reflow preserves live controls and focus. Selection continues to use `data-kiln-table-select`, listening to `kiln:selection-change` (`detail.values`) by row ID. Dispatch `kiln:table-sync` on the selection container after replacing `<tbody>`. Clear selections on query changes; keep only still-authorized rows after same-query refreshes. Never enable client-only `data-kiln-sort-client` on server-paginated tables.

#### Data Table (Filter, Sort, Bulk Select, Density, Pagination)
```html
<section class="kiln-card" data-kiln-table-select>
  <div class="kiln-filter-bar">
    <div class="kiln-filter-bar__controls"><!-- Search box and Listbox filters --></div>
    <div class="kiln-filter-bar__meta"><!-- Density switcher or counts --></div>
  </div>
  <div class="kiln-bulk-bar" data-kiln-bulk-bar hidden>
    <div>Selected <span class="kiln-bulk-bar__count" data-kiln-bulk-count>0</span></div>
    <div class="kiln-btn-group">
      <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-kiln-bulk-clear>Cancel</button>
      <button type="button" class="kiln-btn kiln-btn--danger kiln-btn--sm">Delete selected</button>
    </div>
  </div>
  <div class="kiln-table-scroll-hint"><span>Scroll horizontally to see more</span></div>
  <div class="kiln-table-wrap">
    <!-- data-density="standard|compact"; add data-kiln-sort-client for client-side sorting -->
    <table class="kiln-table" data-density="standard" data-kiln-sort-client>
      <thead>
        <tr>
          <th class="is-check"><input type="checkbox" class="kiln-checkbox" data-kiln-select-all aria-label="Select all"></th>
          <th aria-sort="none"><button type="button" class="kiln-table__sort" data-sort-key="name">Name <span class="kiln-table__sort-icon"></span></button></th>
          <th class="is-numeric" aria-sort="none"><button type="button" class="kiln-table__sort" data-sort-key="count">Count <span class="kiln-table__sort-icon"></span></button></th>
          <th class="is-actions">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="is-check"><input type="checkbox" class="kiln-checkbox" data-kiln-row-check value="1" aria-label="Select 1"></td>
          <td><strong>Rule name</strong><span class="kiln-table__cell-sub">Secondary note</span></td>
          <td class="is-numeric" data-sort-value="1420">1,420</td>
          <td class="is-actions"><button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Details</button></td>
        </tr>
      </tbody>
    </table>
  </div>
  <div class="kiln-table-foot">
    <span>12 items</span>
    <nav class="kiln-pagination" aria-label="Pagination">
      <button type="button" class="kiln-pagination__page is-active" aria-current="page">1</button>
      <button type="button" class="kiln-pagination__page">2</button>
    </nav>
  </div>
</section>
```
- **Two-Line Cells & Clickable Rows**: Add `.kiln-table--clickable` to `<table>` and `data-kiln-row-click` or `.is-clickable` to rows for pointer cursor and hover highlight (`tr[data-kiln-row-click]` automatically receives `tabindex="0"` and `Enter` / `Space` keyboard click activation). Use `<span class="kiln-table__cell-main">Title</span><span class="kiln-table__cell-sub">Subtitle/time</span>` for two-line cells, and `.kiln-input--inline` / `.kiln-input-group--inline` for compact inline inputs.
- **Drag-Sweep Select & 3-State Select-All**: Drag vertically across `tbody .is-check` cells to toggle ranges. After selecting a partial subset, clicking `[data-kiln-select-all]` cycles `partial → all → none → restore partial` (`[data-kiln-bulk-clear]` resets memory).
- **Hidden Row Sync**: After setting `row.hidden = true/false`, dispatch `new Event('kiln:table-sync')` on `[data-kiln-table-select]` so select-all skips hidden and disabled rows.
- **Full Pagination Bar**: Wrap `.kiln-pagination-bar__total` and `.kiln-pagination-bar__controls` (with `.kiln-pagination`, `.kiln-pagination__ellipsis`, and `.kiln-pagination__jumper`) inside `.kiln-pagination-bar`. Use `.kiln-pagination--sm` for compact sizing, or `.kiln-pagination--simple` with `.kiln-pagination__status` for `Prev 2 / 12 Next`.
- **Events**: `kiln:selection-change` (`{ count, values }`), `kiln:sort` (`{ key, direction }`).

#### Badge, Indicator, Status, Tag, Avatar & Image
```html
<!-- Badge tones: default | .kiln-badge--info | .kiln-badge--success | .kiln-badge--warning | .kiln-badge--danger; compact .kiln-badge--sm -->
<span class="kiln-badge kiln-badge--success">Active</span>
<span class="kiln-badge kiln-badge--info kiln-badge--sm">Beta</span>

<!-- Indicator corner dot / counter (separate from .kiln-badge) -->
<!-- Dot: .kiln-indicator__dot (.kiln-indicator__dot--primary / .kiln-indicator__dot--success / .kiln-indicator__dot--warning / .kiln-indicator__dot--info / .kiln-indicator__dot--neutral / .kiln-indicator__dot--pulse) -->
<!-- Count: .kiln-indicator__count (.kiln-indicator__count--primary / .kiln-indicator__count--success / .kiln-indicator__count--warning / .kiln-indicator__count--neutral) -->
<span class="kiln-indicator">
  <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--icon" aria-label="Notifications"><svg class="kiln-icon"><use href=".../kiln-ui.svg#bell"></use></svg></button>
  <span class="kiln-indicator__dot kiln-indicator__dot--pulse" aria-hidden="true"></span>
</span>
<span class="kiln-indicator">
  <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Tickets</button>
  <span class="kiln-indicator__count kiln-indicator__count--primary">12</span>
</span>

<!-- Status dot: .kiln-status--neutral | .kiln-status--info | .kiln-status--success | .kiln-status--warning | .kiln-status--danger -->
<span class="kiln-status kiln-status--warning">Retrying</span>

<!-- Tag with smooth collapse removal -->
<span class="kiln-tag kiln-tag--primary">
  <span>core-api</span>
  <button type="button" class="kiln-tag__remove" data-kiln-tag-remove aria-label="Remove"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#x"></use></svg></button>
</span>

<!-- Avatar: .kiln-avatar--xs | .kiln-avatar--sm | default | .kiln-avatar--lg | .kiln-avatar--square | .kiln-avatar--primary; auto-fallback via data-kiln-fallback -->
<div class="kiln-avatar-group">
  <span class="kiln-avatar kiln-avatar--sm kiln-avatar--primary">AD</span>
  <span class="kiln-avatar kiln-avatar--sm" data-kiln-fallback="A"><img src="/avatar.jpg" alt="Alex"></span>
  <span class="kiln-avatar kiln-avatar--sm kiln-avatar-group__more">+5</span>
</div>

<!-- Image frame: .kiln-image (.kiln-image--square / .kiln-image--photo / .kiln-image--video) with __img, __mask, __fallback (auto-adds .is-error on broken image) -->
<div class="kiln-image kiln-image--square" data-kiln-lightbox>
  <img class="kiln-image__img" src="/uploads/cover.jpg" alt="Cover">
  <div class="kiln-image__mask">Preview</div>
  <div class="kiln-image__fallback">Failed to load</div>
</div>
```
- Removing a Tag dispatches `kiln:tag-remove`.

<a id="loading-patterns"></a>

#### Choosing a Loading State

| Scenario | Component / Pattern | Contract |
| --- | --- | --- |
| Cold boot / workspace switch (standalone Web Admin) | `.kiln-loading-screen` or `KilnUI.loading.show()` | Set logo via `KilnUI.configure({ brand })`; solid fill prevents blank flash; add `--backdrop` / `backdrop: true` for switches; falls back to `.kiln-spinner--lg` without logo |
| Embedded shell / WordPress admin area | `.kiln-loading-screen--contained` or `show({ container })` | Covers only the app area without blocking host nav or locking body scroll; add `.kiln-loading-screen__brand--card` for light/white-box logos |
| Single button submitting | `.kiln-btn.is-loading` | Set native `disabled` to prevent double submit; restore on success or failure |
| Inline check or waiting state | `.kiln-loading-inline` + `.kiln-loading-dots` or `.kiln-spinner` | Show concrete action copy; mark decorative animation `aria-hidden` |
| Initial list or card fetch | `.kiln-skeleton` | Match real table columns or card geometry; hide skeleton from AT and keep one live status label |
| Refreshing existing content | `.kiln-loading-region` + `.kiln-loading-overlay` | Keep existing data visible, mark content layer `inert`, clear when done; keep title, retry, and close controls outside |
| Unknown total progress | `.kiln-progress--indeterminate` | Give the track `role="progressbar"` and a label, omitting `aria-valuenow` |
| Known completed / total count | `.kiln-progress` | Drive both width percentage and `aria-valuenow` from the same real measurement |
| Background job allowing browsing | `KilnUI.toast.show` / `update` | Reuse the same `id` to update `loading` into `success` or `error` while keeping details on the page |

```html
<!-- Inline wait -->
<span role="status" class="kiln-loading-inline">
  <span class="kiln-loading-dots" aria-hidden="true"><span></span></span>Verifying connection
</span>

<!-- Indeterminate progress -->
<div class="kiln-progress kiln-progress--indeterminate">
  <div class="kiln-progress__track" role="progressbar" aria-label="Building index">
    <div class="kiln-progress__bar"></div>
  </div>
</div>

<!-- Refreshing existing content; keep status outside the busy region -->
<p role="status" id="queue-status"></p>
<div class="kiln-loading-region" id="queue" aria-busy="false">
  <div class="kiln-table-wrap"><!-- Existing queue table --></div>
  <div class="kiln-loading-overlay" aria-hidden="true" hidden>
    <span class="kiln-loading-inline"><span class="kiln-spinner kiln-spinner--sm"></span>Refreshing</span>
  </div>
</div>
```

The helper below wraps a host-provided async update. Resolve after the request and render both succeed, or throw on failure; retry buttons can call the same function.

```js
async function refreshQueue(updateQueue) {
  const region = document.getElementById('queue');
  if (region.getAttribute('aria-busy') === 'true') return;
  const status = document.getElementById('queue-status');
  const content = region.querySelector('.kiln-table-wrap');
  const overlay = region.querySelector('.kiln-loading-overlay');
  const wasInert = content.inert;
  region.setAttribute('aria-busy', 'true');
  content.inert = true;
  overlay.hidden = false;
  status.textContent = 'Refreshing queue…';
  try {
    await updateQueue(content);
    status.textContent = 'Queue updated.';
  } catch {
    status.textContent = 'Refresh failed. Try again.';
  } finally {
    content.inert = wasInert;
    overlay.hidden = true;
    region.setAttribute('aria-busy', 'false');
  }
}
```

Try the [live loading example](../docs.html#loading) to switch between initial fetch, refresh, simulated failure, and retry. All variants fall back to text or static placeholders under reduced motion.

#### Full-Screen Loading & Brand Startup Screen
```html
<!-- Solid full-screen (default) | .kiln-loading-screen--backdrop (frosted) | .kiln-loading-screen--contained (embedded / WP area) -->
<div class="kiln-loading-screen" role="status" aria-live="polite">
  <div class="kiln-loading-screen__inner">
    <!-- Includes diagonal sheen; add .kiln-loading-screen__brand--card for white-box JPGs, light marks, or odd aspect ratios -->
    <div class="kiln-loading-screen__brand kiln-loading-screen__brand--card">
      <img src="/assets/logo.svg" alt="Brand name">
    </div>
    <!-- Dual-beam fluid bar; optional -->
    <span class="kiln-loading-screen__bar" aria-hidden="true"></span>
    <div class="kiln-loading-screen__copy">
      <p class="kiln-loading-screen__text">Opening console…</p>
      <p class="kiln-loading-screen__hint">Syncing workspace permissions and settings</p>
    </div>
  </div>
</div>
```
- **Pure-HTML Anti-Flash**: Drop directly into initial HTML so the branded screen renders before JS finishes loading. Add `is-leaving` before removing for a 200ms fade-out, or control via `KilnUI.loading.show()` / `update()` / `hide()` once mounted.
- **Fallback & Accessibility**: Falls back to `.kiln-spinner--lg` when no logo is configured or the URL fails protocol validation. Full-screen mode acquires the shared scroll lock above modals/drawers (below toasts so timeout errors stay visible). Disables sheen, beams, and transitions under `prefers-reduced-motion: reduce`.

#### Progress, Spinner & Skeleton
```html
<!-- Progress tones: default | .kiln-progress--success | .kiln-progress--warning | .kiln-progress--danger -->
<div class="kiln-progress kiln-progress--success">
  <div class="kiln-progress__head"><span>Progress</span><strong class="kiln-num">68%</strong></div>
  <div class="kiln-progress__track" role="progressbar" aria-label="Task progress" aria-valuenow="68"><div class="kiln-progress__bar" data-kiln-progress="68"></div></div>
</div>

<!-- Spinner: .kiln-spinner--sm | default | .kiln-spinner--lg -->
<span class="kiln-spinner"></span>

<!-- Skeleton: .kiln-skeleton--circle | .kiln-skeleton--thumb | .kiln-skeleton--title | .kiln-skeleton--text | .kiln-skeleton--pill | .kiln-skeleton--num | .kiln-skeleton--btn | .kiln-skeleton--block -->
<!-- Composed skeletons: .kiln-skeleton-media (media + text) + .kiln-skeleton-stack (text stack) -->
<div class="kiln-skeleton-media">
  <span class="kiln-skeleton kiln-skeleton--thumb"></span>
  <div class="kiln-skeleton-stack">
    <span class="kiln-skeleton kiln-skeleton--title"></span>
    <span class="kiln-skeleton kiln-skeleton--text"></span>
  </div>
  <span class="kiln-skeleton kiln-skeleton--num"></span>
  <span class="kiln-skeleton kiln-skeleton--btn"></span>
</div>
```
- When updating dynamically, update `aria-valuenow`, the label text, and `data-kiln-progress` together, then call `bar.style.setProperty('--kiln-progress', '85%')` for a smooth width transition.

#### Quiet Inline Table Editing, Hover Actions & Bleed Tables
- **Quiet Inline Editing**: Wrap `.kiln-quiet-prefix` and `.kiln-quiet-input` inside `.kiln-quiet-group` (optional `.kiln-quiet-group--flush`) to hide input chrome until the row is hovered or focused.
- **Hover Row Actions**: Place trailing buttons inside `.kiln-table__row-actions`. They fade in on hover/focus-within on desktop and stay visible on touch devices.
- **Edge-to-Edge Bleed Table**: Wrap a table inside padded card/drawer/modal bodies with `.kiln-table-wrap.kiln-table-wrap--bleed` to align flush with outer edges via negative margins.

#### Tree View & Permission Tree
```html
<!-- Modifiers: .kiln-tree--compact, .kiln-tree--bordered, .kiln-tree--lined -->
<!-- Optional attrs: data-kiln-tree-checkable, data-kiln-tree-cascade="false", data-kiln-tree-selectable -->
<ul class="kiln-tree kiln-tree--bordered kiln-tree--lined" data-kiln-tree data-kiln-tree-checkable role="tree" aria-label="Permissions">
  <li class="kiln-tree__item" role="treeitem" aria-expanded="true" data-value="orders">
    <div class="kiln-tree__row">
      <button type="button" class="kiln-tree__toggle" aria-label="Toggle">
        <svg class="kiln-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="/assets/kiln-ui/icons/kiln-ui.svg#chevron-right"></use></svg>
      </button>
      <input type="checkbox" class="kiln-checkbox kiln-tree__check" name="perms[]" value="orders">
      <span class="kiln-tree__label">Orders</span>
      <span class="kiln-tree__meta">2 items</span>
    </div>
    <ul class="kiln-tree__group" role="group">
      <li class="kiln-tree__item" role="treeitem" data-value="orders.read">
        <div class="kiln-tree__row">
          <span class="kiln-tree__spacer" aria-hidden="true"></span>
          <input type="checkbox" class="kiln-checkbox kiln-tree__check" name="perms[]" value="orders.read" checked>
          <button type="button" class="kiln-tree__node">View orders</button>
        </div>
      </li>
    </ul>
  </li>
</ul>
```
- **Behavior**: Smooth WAAPI expand/collapse (respects `prefers-reduced-motion`), WAI-ARIA roving `tabindex` (`ArrowDown`/`ArrowUp`/`ArrowRight`/`ArrowLeft`/`Home`/`End`/`Space`/`Enter`), automatic tri-state parent-child checkbox cascade with initial DOM sync and `form.reset()` recovery (disable via `data-kiln-tree-cascade="false"`), and single-node `.is-selected` mode (`data-kiln-tree-selectable`).
- **Events**: `kiln:tree-toggle` (`{ item, value, expanded }`), `kiln:tree-change` (`{ checkedValues, leafValues, target }`), `kiln:tree-select` (`{ item, value }`).
- **Mobile**: Caps `--kiln-tree-indent` to `16px` at `<= 600px` and enlarges row/toggle targets (`40px–44px`) on coarse pointers.

#### Timeline & Empty State
```html
<ul class="kiln-timeline kiln-timeline--split">
  <!-- Node tones: default | .is-primary | .is-success | .is-warning | .is-danger | .is-pending (dashed in-progress) -->
  <!-- Left timestamp column .kiln-timeline__side + optional icon node .kiln-timeline__icon (replaces .kiln-timeline__dot) -->
  <li class="kiln-timeline__item is-success">
    <span class="kiln-timeline__side">10:42</span>
    <span class="kiln-timeline__dot"></span>
    <div class="kiln-timeline__content">
      <div class="kiln-timeline__head"><span class="kiln-timeline__title">Sync completed</span><span class="kiln-timeline__time">10:42</span></div>
      <p class="kiln-timeline__desc">Object cache refreshed successfully.</p>
    </div>
  </li>
</ul>

<!-- Compact empty state: .kiln-empty--sm -->
<div class="kiln-empty">
  <div class="kiln-empty__icon"><svg class="kiln-icon kiln-icon--lg"><use href=".../kiln-ui.svg#inbox"></use></svg></div>
  <div class="kiln-empty__title">No records yet</div>
  <p class="kiln-empty__desc">Helper text</p>
  <div class="kiln-empty__actions"><button type="button" class="kiln-btn kiln-btn--primary kiln-btn--sm">New</button></div>
</div>
```

#### Code Block (self-framed — never wrap in `.kiln-card`)
```html
<div class="kiln-code-block">
  <div class="kiln-code-block__head">
    <span>Webhook Payload</span>
    <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-copy='{"event":"order.paid"}'>Copy</button>
  </div>
  <pre><code>{"event": "order.paid", "id": "ord_9021"}</code></pre>
</div>
```

---

### 4.5 Feedback & Overlays

#### Notice Banner (smooth WAAPI collapse on dismiss)
```html
<!-- Tones: .kiln-notice--info | .kiln-notice--success | .kiln-notice--warning | .kiln-notice--danger; light variant .kiln-notice--soft -->
<div class="kiln-notice kiln-notice--warning kiln-notice--soft">
  <svg class="kiln-icon kiln-notice__icon"><use href=".../kiln-ui.svg#triangle-alert"></use></svg>
  <div class="kiln-notice__content">
    <strong class="kiln-notice__title">Debug mode is enabled</strong>
    <p class="kiln-notice__desc">Disable verbose logging on production sites.</p>
  </div>
  <div class="kiln-notice__actions"><button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm">Open settings</button></div>
  <button type="button" class="kiln-notice__dismiss" data-kiln-notice-dismiss aria-label="Dismiss"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#x"></use></svg></button>
</div>
```

#### Result State (pure CSS, zero JS)
```html
<!-- Tones: .kiln-result--success | .kiln-result--warning | .kiln-result--danger | .kiln-result--info; compact .kiln-result--sm -->
<div class="kiln-result kiln-result--success">
  <div class="kiln-result__icon" aria-hidden="true">
    <svg class="kiln-icon"><use href=".../kiln-ui.svg#circle-check"></use></svg>
  </div>
  <h3 class="kiln-result__title">Import complete</h3>
  <p class="kiln-result__desc">Synced 128 records successfully.</p>
  <div class="kiln-result__extra"><!-- Optional summary details --></div>
  <div class="kiln-result__actions">
    <button type="button" class="kiln-btn kiln-btn--primary">Back to list</button>
  </div>
</div>
```

#### Toast (dark-ink floating bar; JS API or server load marker)
```js
KilnUI.configure({ toastPosition: 'top' }); // 'top' (default) | 'bottom-right'
KilnUI.toast.show({ id: 'sync', type: 'loading', title: 'Syncing…' });
KilnUI.toast.update('sync', { type: 'success', title: 'Sync complete', message: 'Updated 18 records.' });

// Offer retry after timeout. Host provides syncInventory() and throws on failure.
function showSyncError() {
  let retrying = false;
  KilnUI.toast.show({
    id: 'sync', type: 'error', title: 'Sync failed',
    action: {
      label: 'Retry', dismiss: false,
      async onClick({ id }) {
        if (retrying) return;
        retrying = true;
        KilnUI.toast.update(id, { type: 'loading', title: 'Syncing…' });
        try {
          await syncInventory();
          KilnUI.toast.update(id, { type: 'success', title: 'Sync complete' });
        } catch {
          showSyncError();
        }
      },
    },
  });
}
```
- Both `show` and `update` accept an `action` with a `label`. Clicking invokes `onClick(item)` and dismisses immediately by default without awaiting async results. Pass `dismiss: false` to update in place and guard against double clicks in your handler.
- `dismiss: false` only prevents click-to-dismiss; pass `duration: 0` to disable auto-dismiss as well. Omitting `action` on `update` removes the button.
- Server-redirect flash toast: emit `<span data-kiln-toast-on-load="success" data-toast-title="Settings saved" data-toast-message="Cache cleared"></span>`.

#### Modal & Async Confirm
```html
<button type="button" class="kiln-btn kiln-btn--primary" data-kiln-modal-open="my-modal">Open modal</button>

<!-- Sizes: .kiln-modal--sm (420px) | default (560px) | .kiln-modal--lg (760px) | .kiln-modal--preview (1080px) | .kiln-modal--full (fullscreen) -->
<div class="kiln-modal" id="my-modal" data-kiln-modal aria-hidden="true" inert>
  <div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="my-modal-title">
    <header class="kiln-modal__head">
      <div><h2 class="kiln-modal__title" id="my-modal-title">Title</h2><p class="kiln-modal__desc">Subtitle</p></div>
      <button type="button" class="kiln-modal__close" data-kiln-modal-close aria-label="Close"><svg class="kiln-icon"><use href=".../kiln-ui.svg#x"></use></svg></button>
    </header>
    <div class="kiln-modal__body">Body content (dirty form[data-kiln-unsaved-guard] triggers a discard prompt on close)</div>
    <footer class="kiln-modal__foot">
      <!-- Optional leading helper/actions go in .kiln-modal__foot-start -->
      <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-modal-close>Cancel</button>
      <button type="button" class="kiln-btn kiln-btn--primary">Save</button>
    </footer>
  </div>
</div>
```
- Async confirm dialog (no pre-rendered HTML required):
  ```js
  const ok = await KilnUI.confirm({
    title: 'Delete rule?',
    description: 'This cannot be undone.',
    body: 'The selected rule and its delivery history will be permanently removed.',
    confirmLabel: 'Delete',
    danger: true,
  }, triggerButton);
  ```

Separate body paragraphs with blank lines (multi-paragraph bodies automatically sit inside a left-aligned callout). Override the semantic icon with `icon` (must be one of the 152 core UI icons), pass an impact list via `details`, or require typing a confirmation token via `verification: { label, code }`. When `danger: true`, the confirm button (`[data-confirm-submit]`) uses `.kiln-btn--danger-solid` (target `[data-confirm-submit]` in automated tests).

<a id="modal-dismissal"></a>

##### Dismissal, Unsaved Guard & Focus

- Close buttons, `Escape`, backdrop clicks, and `requestClose()` share one dismissal pipeline. `data-kiln-static` disables `Escape` and backdrop dismissal while leaving explicit close buttons active. Add `data-kiln-initial-focus` to focus a specific control on open. Starting a text selection drag inside the dialog and releasing on the backdrop keeps the modal open.
- Set `aria-busy="true"` on the modal root or `.kiln-modal__dialog` while saving, and clear it when finished (same rule for drawers). For partial async loads, place `aria-busy` on that sub-region only. Custom scrollable containers inside an active modal or drawer can carry `data-kiln-scrollable` so wheel/touch scrolling stays allowed inside the overlay (guarded by `activeModal.contains(scrollable)`).
- To intercept dismissal, listen for cancelable `kiln:modal-before-close` on the overlay root. `detail.reason` is `button`, `escape`, `backdrop`, or `api`; `detail.trigger` is the close button or `null`. Call `event.preventDefault()` to keep it open.
- Dirty forms marked `data-kiln-unsaved-guard` open a confirmation prompt focusing "Keep editing" by default (override label with `unsavedModalCancel`). Continuing returns to the control that triggered dismissal; discarding restores focus to the opener (or menu trigger when opened from a portaled menu item).
- Call `KilnUI.forms.markClean(form)` and `KilnUI.modal.close()` after saving. Calling `KilnUI.confirm()` while another confirm is open immediately returns `false`.

#### Tables in Modals & Drawer Details

For editable multi-column tables, use `.kiln-modal--lg` (`760px`) or `.kiln-modal--full` on the `.kiln-modal` root; compact confirmations and short forms use `.kiln-modal--sm` (`420px`).

The [delivery log example](../docs.html#modal) filters by event, status code, and failures. Keep filters and table inside the same scrolling body so the title and close controls stay pinned.

```html
<!-- Place inside .kiln-modal--lg > .kiln-modal__dialog between standard head and foot -->
<div class="kiln-modal__body kiln-modal__body--flush">
  <div class="kiln-table-wrap">
    <table class="kiln-table" aria-label="Delivery log">
      <thead><tr><th scope="col">Event</th><th scope="col">Result</th></tr></thead>
      <tbody><tr><td>Order paid</td><td><span class="kiln-status kiln-status--success">Success</span></td></tr></tbody>
    </table>
  </div>
</div>
```

When comparing before/after field values inside a drawer body, keep standard body padding and add `.kiln-table-wrap--framed` with explicit Before and After columns (see the [audit drawer template](templates/detail-drawer.html)). Use `.kiln-drawer__body--flush` when a drawer body holds only a filter bar and table.

#### Drawer
```html
<button type="button" class="kiln-btn kiln-btn--primary" data-kiln-drawer-open="my-drawer">View details</button>

<!-- Side: default right | .kiln-drawer--left; width: .kiln-drawer--sm (380px) | default (480px) | .kiln-drawer--md (540px) | .kiln-drawer--lg (640px) -->
<div class="kiln-drawer" id="my-drawer" data-kiln-drawer aria-hidden="true" inert>
  <div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="my-drawer-title">
    <header class="kiln-drawer__head">
      <div><h2 class="kiln-drawer__title" id="my-drawer-title">Details</h2><p class="kiln-drawer__desc">Subtitle</p></div>
      <button type="button" class="kiln-drawer__close" data-kiln-drawer-close aria-label="Close"><svg class="kiln-icon"><use href=".../kiln-ui.svg#x"></use></svg></button>
    </header>
    <div class="kiln-drawer__body">Content</div>
    <footer class="kiln-drawer__foot">
      <!-- Optional leading helper/status goes in .kiln-drawer__foot-start -->
      <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-drawer-close>Close</button>
    </footer>
  </div>
</div>
```
- **Segmented Detail Drawer**: Add `.kiln-drawer__head--glass` / `.kiln-drawer__foot--glass` for frosted chrome. Inside `.kiln-drawer__body--flush`, stack `.kiln-drawer__banner` (`.kiln-drawer__banner--warning` / `.kiln-drawer__banner--info` / `.kiln-drawer__banner--danger`), white `.kiln-drawer__surface`, and tinted `.kiln-drawer__workbench` (optionally housing `.kiln-stepper.kiln-stepper--interactive`).
- **Live Preview Stage**: Place `.kiln-drawer__stage` (containing `.kiln-phone-wrap`) beside `.kiln-drawer__panel` inside `.kiln-drawer`. On screens wider than `1120px`, it renders a frosted companion preview stage.
- **Preview Workbench Modal**: Add `.kiln-modal--preview` (`1080px`) to the modal root and combine `.kiln-split` + `.kiln-sticky` + `.kiln-phone--slim`.

#### Lightbox
```html
<!-- Declarative: click to zoom fullscreen; matching groups support keyboard arrows and nav buttons -->
<div data-kiln-lightbox data-kiln-lightbox-group="product" data-kiln-lightbox-caption="Primary view">
  <img src="/uploads/hero.jpg" alt="Primary view">
</div>
```
- Or open imperatively via `KilnUI.lightbox.open([{ src, caption }], startIndex)`. Supports `Escape`, `ArrowLeft`, `ArrowRight`, wheel/double-click/button zoom (`+`/`-`/`0`), and 90° counter-clockwise rotation (`r`); switching images or closing resets zoom and angle. Mark interactive children (e.g., delete buttons) with `data-kiln-lightbox-ignore`.

#### Popover & Tooltip
```html
<div class="kiln-popover" data-kiln-popover>
  <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-popover-trigger data-kiln-align="center">Filter help</button>
  <div class="kiln-popover__panel" data-kiln-popover-panel hidden>
    <h3 class="kiln-popover__title">Title</h3>
    <p class="kiln-popover__desc">Description</p>
    <button type="button" class="kiln-btn kiln-btn--primary kiln-btn--sm" data-kiln-popover-close>Got it</button>
  </div>
</div>

<button type="button" class="kiln-btn kiln-btn--ghost" data-kiln-tooltip="Shown on hover or keyboard focus" data-kiln-tooltip-placement="right">Help button</button>
```
- Optional `data-kiln-tooltip-placement="top|bottom|left|right"` (default `top`); automatically flips to the opposite side when constrained by viewport edges and sets `data-placement` on the floating layer for directional entry motion.

#### Popconfirm
```html
<!-- Declarative: bubbles kiln:popconfirm-confirm on confirm, kiln:popconfirm-cancel on cancel -->
<button type="button" class="kiln-btn kiln-btn--danger-ghost kiln-btn--sm"
  data-kiln-popconfirm="Delete this rule?"
  data-kiln-popconfirm-desc="This action cannot be undone."
  data-kiln-popconfirm-confirm="Delete"
  data-kiln-popconfirm-cancel="Cancel"
  data-kiln-popconfirm-danger>Delete</button>
```
- Imperative: `const ok = await KilnUI.popconfirm(triggerEl, { title, description, confirmLabel, cancelLabel, danger, placement });`. Defaults focus to Cancel to prevent accidental deletes; `Escape` or outside click closes and restores focus.

#### Command Palette (⌘K)
```html
<button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-command-open="app-command">Open command palette</button>

<div class="kiln-command" id="app-command" data-kiln-command="default" aria-hidden="true" hidden>
  <div class="kiln-command__panel" role="dialog" aria-modal="true" aria-label="Command palette">
    <div class="kiln-command__head">
      <input type="search" class="kiln-command__input" data-kiln-command-input placeholder="Search pages or commands…" aria-label="Search commands">
      <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-command-close>Esc</button>
    </div>
    <div class="kiln-command__list" role="listbox">
      <div class="kiln-command__group">
        <div class="kiln-command__group-label">Quick jump</div>
        <a class="kiln-command__item" role="option" href="/orders" data-keywords="orders sales"><span>Orders</span><span class="kiln-command__item-meta">Page</span></a>
        <button type="button" class="kiln-command__item" role="option" data-value="clear-cache"><span>Clear cache</span><span class="kiln-command__item-meta">Action</span></button>
      </div>
      <div class="kiln-command__empty" hidden>No matching commands.</div>
    </div>
    <div class="kiln-command__foot">↑ ↓ Navigate · Enter Run · Esc Close</div>
  </div>
</div>
```
- Pressing `⌘K` / `Ctrl+K` toggles the default palette (prefers `data-kiln-command="default"`). Supports Arrow keys / `Home` / `End`, `Enter` (fires cancelable `kiln:command-select` with `detail: { item, value }`), and `Escape` to close and restore focus.

---

### 4.6 Composite Business Controls

#### Sticky Save Bar (auto-linked to unsaved guard)
```html
<form data-kiln-unsaved-guard>
  <!-- Form fields... -->
  <div class="kiln-save-bar" data-kiln-save-bar hidden>
    <div class="kiln-save-bar__info">
      <span class="kiln-save-bar__dot" aria-hidden="true"></span>
      <span>You have unsaved changes</span>
    </div>
    <div class="kiln-save-bar__actions">
      <button type="reset" class="kiln-btn kiln-btn--ghost kiln-btn--sm">Reset</button>
      <button type="submit" class="kiln-btn kiln-btn--primary kiln-btn--sm">Save changes</button>
    </div>
  </div>
</form>
```
- No manual toggle JS needed: slides in automatically when `form[data-kiln-unsaved-guard]` becomes dirty and hides after `KilnUI.forms.markClean(form)` or `reset`.

#### Tag Input (product tags, allowlists, exclusions)
```html
<div class="kiln-tag-input" data-kiln-tag-input>
  <div class="kiln-tag-input__list"></div>
  <input type="text" class="kiln-tag-input__entry" placeholder="Type and press Enter or comma…">
  <input type="hidden" name="tags" data-kiln-tag-value value="Featured,VIP">
</div>
```
- Splits on Enter or comma (ASCII/CJK), deduplicates, and deletes the last tag on Backspace when empty. Clicking a tag's `×` holds an inline `3.2s` dashed Undo slot to prevent accidental rapid deletes (disable with `data-kiln-tag-undo="off"`). Syncs to the hidden input and dispatches `kiln:tags-change` (`detail: { values }`).

#### Repeater (shipping zones, field maps, key-value rules)
```html
<!-- Use .kiln-repeater--2col or .kiln-repeater--3col; data-min-rows / data-max-rows bound minimum and maximum rows -->
<div class="kiln-repeater kiln-repeater--2col" data-kiln-repeater data-min-rows="1">
  <div class="kiln-repeater__head"><span>Shipping zone</span><span>Base fee ($)</span><span></span></div>
  <div class="kiln-repeater__list">
    <div class="kiln-repeater__row">
      <input class="kiln-input" name="shipping[0][region]" value="Domestic">
      <input class="kiln-input kiln-num" name="shipping[0][fee]" value="0">
      <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon" data-kiln-repeater-remove aria-label="Remove"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#trash-2"></use></svg></button>
    </div>
  </div>
  <template data-kiln-repeater-template>
    <div class="kiln-repeater__row">
      <input class="kiln-input" name="shipping[__INDEX__][region]" placeholder="Shipping zone">
      <input class="kiln-input kiln-num" name="shipping[__INDEX__][fee]" placeholder="Fee">
      <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon" data-kiln-repeater-remove aria-label="Remove"><svg class="kiln-icon kiln-icon--sm"><use href=".../kiln-ui.svg#trash-2"></use></svg></button>
    </div>
  </template>
  <div class="kiln-repeater__foot">
    <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-kiln-repeater-add>Add row</button>
    <span class="kiln-hint"><strong class="kiln-num" data-kiln-repeater-count>1</strong> rows</span>
  </div>
</div>
```
- Adding a row replaces `__INDEX__`, runs `KilnUI.init(row)` (so nested `data-kiln-listbox` controls work immediately), and fires `kiln:repeater-change` (`detail: { count }`); optional `data-max-rows` caps additions (disabling `[data-kiln-repeater-add]` at the limit), and native `form.reset()` restores the initial rows.

#### Media Picker (1 shell, 4 forms: row, transparent logo, avatar, 16:9 cover)
```html
<!-- One DOM skeleton with modifier variants:
     default bar (max-width: 520px) | .kiln-media-picker--square | .kiln-media-picker--checker (checkerboard for light/transparent logos)
     .kiln-media-picker--avatar (circle) | .kiln-media-picker--cover (16:9 hero, max-width: 560px) | .kiln-media-picker--full (fills parent) -->
<div class="kiln-media-picker" data-kiln-media-picker data-kiln-max-mb="5" data-kiln-empty-name="No cover image" data-kiln-empty-hint="Recommended 1200 × 630 px; drag & drop or paste with ⌘/Ctrl+V" data-kiln-pick-label="Choose image" data-kiln-replace-label="Replace image">
  <div class="kiln-media-picker__thumb"><svg class="kiln-icon kiln-icon--lg"><use href=".../kiln-ui.svg#image"></use></svg></div>
  <div class="kiln-media-picker__meta">
    <span class="kiln-media-picker__name">No cover image</span>
    <span class="kiln-media-picker__hint">Recommended 1200 × 630 px; drag &amp; drop or paste with ⌘/Ctrl+V</span>
  </div>
  <div class="kiln-media-picker__actions">
    <button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-kiln-media-pick>Choose image</button>
    <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-media-clear hidden>Remove</button>
  </div>
  <!-- Optional upload overlay: toggle hidden from app code -->
  <div class="kiln-media-picker__loading" hidden><span class="kiln-spinner kiln-spinner--sm"></span><span>Uploading…</span></div>
  <input type="hidden" name="cover_image_id" data-kiln-media-id>
  <input type="hidden" name="cover_image_url" data-kiln-media-url>
</div>
```
- Built-in features: drag-and-drop local files, `⌘/Ctrl+V` clipboard paste on focus, clicking the thumbnail opens `KilnUI.lightbox` when populated (or picks when empty), auto-reads pixel dimensions into the hint, and blocks oversized files via `data-kiln-max-mb`.
- Modern Web Admins can listen for `kiln:media-pick`, call `event.preventDefault()` to run a custom uploader or `.kiln-modal--lg` library modal, and apply results via `event.detail.apply({ id, url, filename, meta })`. Otherwise it falls back to local preview and dispatches `kiln:media-change` (`{ id, url, filename }`).
- In WordPress, loading `kiln-ui-wp.js` alongside `wp_enqueue_media()` automatically opens native `wp.media()`; customize via `data-kiln-modal-title`, `data-kiln-button-text`, and `data-kiln-media-type`. For server-rendered pre-filled values, add `.has-media` on the picker root, render the `<img>` inside `.kiln-media-picker__thumb`, remove `hidden` from `[data-kiln-media-clear]`, and populate both `[data-kiln-media-id]` and `[data-kiln-media-url]` (omit `name` on `[data-kiln-media-url]` if only the attachment ID should be posted).

#### Color Input
```html
<div class="kiln-color" data-kiln-color>
  <div class="kiln-color__control">
    <span class="kiln-color__swatch"><input type="color" value="#3b5bdb" aria-label="Pick color"></span>
    <input type="text" class="kiln-color__hex" name="accent_color" value="#3b5bdb" maxlength="7">
  </div>
  <div class="kiln-color__presets">
    <button type="button" class="kiln-color__preset" style="--swatch:#3b5bdb" data-kiln-color-preset="#3b5bdb" aria-label="Indigo"></button>
    <button type="button" class="kiln-color__preset" style="--swatch:#087b78" data-kiln-color-preset="#087b78" aria-label="Teal"></button>
  </div>
</div>
```
- Two-way syncs the native color picker, Hex field, and preset swatches, firing `kiln:color-change` (`detail: { value }`). Includes a WCAG contrast guard against `#ffffff` (`< 4.5:1` warns and offers a hue-preserving darken fix; disable with `data-kiln-color-guard="off"`).

#### Search Result Preview (SERP) & Character Meter
```html
<div class="kiln-serp" data-kiln-serp data-device="desktop" data-serp-base-url="https://example.com/" data-serp-title-for="page-title" data-serp-slug-for="page-slug" data-serp-desc-for="page-desc">
  <div class="kiln-serp__site">
    <span class="kiln-serp__favicon">S</span>
    <div class="kiln-serp__site-copy"><span class="kiln-serp__site-name">Store</span><span class="kiln-serp__url"></span></div>
  </div>
  <h3 class="kiln-serp__title"></h3>
  <p class="kiln-serp__desc"></p>
</div>

<input class="kiln-input" id="page-title" value="Page title">
<div class="kiln-meter" data-kiln-meter-for="page-title" data-min="15" data-ideal-max="35" data-max="42">
  <div class="kiln-meter__meta"><span class="kiln-meter__status" data-kiln-meter-status></span><span data-kiln-meter-count></span></div>
  <div class="kiln-meter__track"><div class="kiln-meter__fill"></div></div>
</div>
```
- Switch width with `data-device="desktop|mobile"`. Meter colors switch between `low`, `good`, `warn`, and `over` based on `data-min`, `data-ideal-max`, and `data-max`.
- **Card Variant with Thumbnail**: `.kiln-serp.kiln-serp--card` containing `.kiln-serp__thumb` (`64×64`) and `.kiln-serp__content`.

#### Gallery Grid, Inline Thumbs, Drag Sort & Phone Preview Shell
- **Gallery Grid**: `.kiln-gallery-grid` > `.kiln-gallery-tile` (`.is-dragging`, `.is-drop-target`, `.kiln-gallery-tile__badge`, `.kiln-gallery-tile__del`, `.kiln-gallery-tile__action`). Add `data-kiln-gallery` for native drag-reorder, "Set as primary", automatic cover badges, and `kiln:gallery-change` events.
- **Hero & Empty Gallery**: Add `.kiln-gallery-grid--hero` to span the first tile 2×2. Append `button.kiln-gallery-add` at the end of the grid, or replace the empty grid with `button.kiln-gallery-empty`. Your app owns mutations and badge sync.
- **Inline Thumb & Color Dot**: `.kiln-inline-thumb` (`36px`, or `.kiln-inline-thumb--sm` `32px`; `.has-img`, `.has-swatch`, `.has-override`) and `8px` `.kiln-color-dot`.
- **Drag Sort & Square Crop**: `.kiln-sortable-item` (`.is-dragging`, `.is-drop-before`, `.is-drop-after`) + `.kiln-drag-handle`; 1:1 focal crop canvas via `.kiln-crop-square`.
- **Phone Preview Shell**: `.kiln-phone-wrap` + `.kiln-phone` (`.kiln-phone--slim` for tight spaces), containing `.kiln-phone__bezel` > `.kiln-phone__chrome` (`.kiln-phone__url` + optional refresh button) + `.kiln-phone__screen` (`.kiln-phone-gallery` > `.kiln-phone-gallery__stage`, `.kiln-phone-gallery__img`, `.kiln-phone-gallery__tag`, and `.kiln-phone-gallery__thumbs` > `.kiln-phone-gallery__thumb`) + `.kiln-phone__dock` (`.kiln-phone__dock-meta`, `.kiln-phone__dock-label`, `.kiln-phone__dock-price`, `.kiln-phone__dock-cta`).

#### Combobox (Searchable Single/Multi Select)

Add `data-kiln-combobox` to a native `<select>` (with optional `multiple`) to render a searchable overlay and removable chip display while preserving native `change` events and unsaved guards:

```html
<select data-kiln-combobox multiple data-placeholder="Select shipping methods…" data-search-placeholder="Search methods…">
  <option value="express" selected>Express Courier</option>
  <option value="cold">Cold Chain</option>
</select>
```

#### Batch Progress Card, Diff & Log Stream

- **Batch Progress Card**: `.kiln-batch` (`is-running` / `is-done` / `is-warning` / `is-error`) combining `.kiln-batch__head` (`.kiln-batch__dot`, `.kiln-batch__title-wrap` with `.kiln-batch__title` & `.kiln-batch__meta`, `.kiln-batch__actions`), `.kiln-progress`, and `.kiln-batch__metrics` (`.kiln-batch__metric` with `.kiln-batch__metric--success` / `.kiln-batch__metric--warning` / `.kiln-batch__metric--danger`).
- **Two-Pane Diff**: `.kiln-diff` containing two `.kiln-diff__pane` elements (`.kiln-diff__pane--removed` / `.kiln-diff__pane--added`, each with `.kiln-diff__head` and `.kiln-diff__body`; highlight edits with `<del class="kiln-diff__del">` and `<ins class="kiln-diff__ins">`).
- **Structured Log Stream**: `.kiln-log` > `.kiln-log__head` + `.kiln-log__body`, with `.kiln-log__row` (`.kiln-log__row--success` / `.kiln-log__row--warning` / `.kiln-log__row--error`) holding `.kiln-log__time`, `.kiln-log__level`, and `.kiln-log__msg`.

---

### 4.7 Utilities (Affix / BorderBeam / AI Build Effects / Watermark / Print / Global Config)

#### Affix (pure CSS, zero JS)
```html
<!-- Sticky top: clears --kiln-host-top automatically (64px standalone / 32px WP #wpadminbar) -->
<div class="kiln-affix">…</div>
<!-- Sticky bottom -->
<div class="kiln-affix kiln-affix--bottom">…</div>
```
- Tune offset with `--kiln-affix-offset`; override `--kiln-host-top: 0px` inside local scroll containers.
- When placing `.kiln-affix` inside a `.kiln-card`, add `.kiln-card--overflow-visible` to the card (default `overflow: hidden` blocks `position: sticky`).

#### BorderBeam (pure CSS, decorative only)
```html
<div class="kiln-card">
  <!-- Single beam (default) | .kiln-border-beam--dual | .kiln-border-beam--subtle -->
  <div class="kiln-border-beam" aria-hidden="true"></div>
  <div class="kiln-card__body">AI assistant or featured card</div>
</div>
```
- Configurable CSS variables: `--kiln-beam-color`, `--kiln-beam-color-end`, `--kiln-beam-duration` (`5.5s`), `--kiln-beam-width` (`1.5px`), `--kiln-beam-size` (`120px`), `--kiln-beam-radius` (`var(--kiln-radius-lg)`), `--kiln-beam-outset` (`0px`).
- **Constraint**: Decorative only — never replace focus rings or error borders. Limit to 1–2 per screen; auto-hidden under `prefers-reduced-motion: reduce`.

#### AI Build Effects (CSS utilities + `KilnUI.aiStage.mount` + `KilnUI.aiStream`)
```html
<!-- Medium: shimmering status text -->
<span class="kiln-ai-shimmer">Analyzing structure and key selling points…</span>

<!-- Light: reveal block + caret (bar default; .kiln-ai-cursor--dot for dot) -->
<p class="kiln-ai-reveal">Lead the hero headline with your core differentiator.<span class="kiln-ai-cursor kiln-ai-cursor--dot" aria-hidden="true"></span></p>

<!-- Medium: SSE streaming prose container (paired with KilnUI.aiStream) -->
<div class="kiln-ai-stream" id="ai-reply"></div>

<!-- Medium: collapsible reasoning block (native details) -->
<details class="kiln-ai-thought" open>
  <summary class="kiln-ai-thought__head">
    <span>Thought for 1.8s</span>
    <svg class="kiln-icon kiln-icon--sm kiln-ai-thought__caret" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#chevron-right"></use></svg>
  </summary>
  <div class="kiln-ai-thought__body"><p>Reviewed 30-day funnel metrics and product highlights.</p></div>
</details>

<!-- Medium: one-shot rewrite confirmation glow (remove .kiln-ai-flash after 1.2s) -->
<div class="kiln-card kiln-ai-flash">…</div>
```
- **Medium · Streaming Renderer**: `const stream = KilnUI.aiStream(container, { speed: 36, cursor: 'dot' | 'bar' | false, thinking, onComplete })`. Feed SSE chunks with `stream.push(chunk)` and finish with `stream.end()` (safely parses `### ` headings, `- ` lists, `**bold**`, and inline `` `code` ``; hides caret when complete).
- **Heavy · Full-Page/Section Reveal Stage**: `KilnUI.aiStage.mount(container, options)` (built into core `kiln-ui.js`; defaults to `theme: 'light'` frosted porcelain, optional `theme: 'dark'`; `palette: 'aurora'` or `'brand'` tracking `--kiln-primary`; falls back to CSS glow without WebGL2 or under `prefers-reduced-motion: reduce`).
- Public classes: `.kiln-ai-shimmer`, `.kiln-ai-cursor`, `.kiln-ai-cursor--dot`, `.kiln-ai-reveal`, `.kiln-ai-stream`, `.kiln-ai-thought` (`__head` / `__caret` / `__body`), `.kiln-ai-flash`. `aiStage` runtime nodes are internal; never hand-author them.
- **Three-Tier Choice**: Light accents use `.kiln-border-beam` / `.kiln-ai-cursor` (`--dot`) / `.kiln-ai-reveal`; medium waits, thought accordions, rewrite flashes, and streaming prose use `.kiln-ai-shimmer` / `.kiln-ai-thought` / `.kiln-ai-flash` + `KilnUI.aiStream()`; full-page/email/code generation sweeps use `KilnUI.aiStage.mount`.

#### Watermark (tiled overlay with tamper recovery)
```html
<!-- Declarative: data-kiln-watermark, data-kiln-watermark-sub, data-kiln-watermark-opacity (0.11), data-kiln-watermark-gap (180) -->
<div class="kiln-card" data-kiln-watermark="Kiln UI Internal" data-kiln-watermark-sub="Alex Rivera" data-kiln-watermark-opacity="0.12" data-kiln-watermark-gap="180">
  <div class="kiln-card__body">Confidential financial or profile data</div>
</div>
```
- Imperative: `const wm = KilnUI.watermark.mount(container, { text, sub, opacity, gap, rotate, color });` returning `{ update(next), destroy() }`. Uses Canvas tiles with automatic SVG fallback and a `MutationObserver` to restore removed or altered watermark nodes (runtime nodes are internal; never hand-author them).

#### Print Stylesheet & Visibility Utilities
```html
<div class="kiln-no-print">Hidden in @media print (alongside sidebar, topbar, save/filter/bulk bars, pagination, actions, overlays, and portals)</div>
<div class="kiln-print-only">Hidden on screen; rendered cleanly when printing invoices or order slips</div>
```
- Built-in `@media print` expands `.kiln-shell*` and `.kiln-app__workspace` to full width on a white `#ffffff` canvas, strips shadows, repeats `.kiln-table thead` (`table-header-group`), avoids mid-row/card breaks (while allowing table cards to paginate), unwraps `.kiln-table-wrap` overflow, and preserves badge/status/checkbox ink via `print-color-adjust: exact`.

#### Global Config (KilnUI.configure)
```js
KilnUI.configure({
  locale: 'en', // 'en' | 'zh' (overrides <html lang> auto-detection)
  i18n: { comboboxSearchPlaceholder: 'Filter options…' },
  spriteUrl: '/assets/kiln-ui/icons/kiln-ui.svg', // same-origin SVG sprite only
  toastPosition: 'top', // 'top' | 'bottom-right'
  brand: { logo: '/logo.svg', name: 'Acme Admin', card: true },
  root: document.querySelector('.my-app.kiln-admin'), // optional per-root isolation
});
```
- Call `KilnUI.configure({ locale, i18n, spriteUrl, toastPosition, brand, root })` before `KilnUI.init()` for global defaults, or pass `root` to isolate each `.kiln-admin` root on multi-root pages (`KilnUI.getI18n(root)` inspects merged strings; full TypeScript signatures in §5).

---

## 5. Complete JavaScript API (TypeScript Signatures)

All `methods` in the [public API index](ai/public.json) live under `KilnUI` (legacy globals `window.KilnToast` / `window.KilnModal` / `window.KilnConfirm` were removed in 2.0.0). Static checks validate direct calls; verify aliased or dynamic lookups manually.

**Portals & Dynamic Fields** — Opening a drawer or modal moves it into `.kiln-portal`. Hold a reference to the overlay root at init time and query fields via `drawer.querySelector(...)`, delegating form listeners inside the overlay or form. Never re-query moved fields from the original page container. After switching records, verify ID, draft state, close focus, and reopening. `kiln:modal-open` and `kiln:modal-close` bubble from the overlay; `kiln:modal-discard` fires directly on the discarded form (never dispatch it manually to bypass confirmation).

**Media Picking** — Modern Web Admins can listen for `kiln:media-pick`, call `event.preventDefault()`, and populate values via `event.detail.apply({ id, url, filename, meta })`. Default local preview does not upload. WordPress uses the adapter layer and depends on `wp_enqueue_media()` on that screen.

```ts
interface ToastAction {
  label: string;
  dismiss?: boolean;
  onClick?: (item: { id: string }) => void;
}

interface ToastOptions {
  id?: string;
  type?: 'info' | 'success' | 'warning' | 'error' | 'loading';
  title?: string;
  message?: string;
  duration?: number; // loading is always 0 (no auto-dismiss)
  action?: ToastAction;
  root?: Element | null;
}

interface KilnUI {
  readonly __kilnLoaded: true;
  readonly version: string;
  readonly buildId: string;

  /** Configure spriteUrl, toastPosition, brand (startup screen logo), locale ('zh' | 'en'), and i18n overrides globally or per .kiln-admin root */
  configure(options: {
    root?: Element | null;
    spriteUrl?: string;
    toastPosition?: 'top' | 'bottom-right';
    brand?: { logo?: string; name?: string; card?: boolean } | string | null | false;
    locale?: 'zh' | 'en';
    i18n?: Partial<Record<string, string>>;
  }): KilnUI;

  /** Return the merged i18n dictionary globally or for a specific .kiln-admin root */
  getI18n(root?: Element | null): Record<string, string>;

  /** Idempotently initialize all interactive components inside root (sweeps detached portal nodes) */
  init(root?: Document | Element): void;

  /** Clean up portal overlays and observers belonging to root (or detached nodes) */
  destroy(root?: Element | null): void;

  /** Sync --kiln-primary* tokens from the current .kiln-admin root into .kiln-portal immediately */
  syncTheme(sourceEl?: Element | null): void;

  toast: {
    show(opts: ToastOptions): object | null;
    show(title: string, opts?: Omit<ToastOptions, 'title'>): object | null;
    update(id: string, opts: Omit<ToastOptions, 'id' | 'root'>): object | null;
    update(id: string, title: string, opts?: Omit<ToastOptions, 'title'>): object | null;
    dismiss(id?: string): void;
    clear(): void;
  };

  modal: {
    open(idOrElement: string | Element, trigger?: HTMLElement | null): void;
    close(): void;
    /** Runs busy check, cancelable close event, and unsaved-form guard. */
    requestClose(trigger?: HTMLElement | null): void;
    getActive(): Element | null;
  };

  drawer: KilnUI['modal'];

  popconfirm(trigger: Element, opts?: string | {
    title?: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    placement?: 'top' | 'bottom';
  }): Promise<boolean>;

  confirm(opts?: {
    title?: string;
    description?: string;
    body?: string;
    icon?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    warning?: boolean;
    details?: string[];
    verification?: { label: string; code: string };
  }, trigger?: HTMLElement | null): Promise<boolean>;

  prompt(opts?: {
    title?: string;
    description?: string;
    icon?: string;
    label?: string;
    placeholder?: string;
    defaultValue?: string;
    inputType?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    validate?: (value: string) => boolean | string;
  }, trigger?: HTMLElement | null): Promise<string | null>;

  copy(text: string, opts?: {
    successMessage?: string;
    errorMessage?: string;
    toast?: boolean;
    root?: Element | null;
  }): Promise<boolean>;

  forms: {
    markClean(form: HTMLFormElement): void;
    isDirty(form: HTMLFormElement): boolean;
  };

  lightbox: {
    open(items: string | { src: string; caption?: string } | Array<string | { src: string; caption?: string }>, startIndex?: number): void;
    close(): void;
  };

  command: {
    open(target?: string | Element | null, trigger?: HTMLElement | null): boolean;
    close(restoreFocus?: boolean): boolean;
    toggle(target?: string | Element | null, trigger?: HTMLElement | null): boolean;
  };

  /** Full-screen / contained branded startup loader (reads configure({ brand }); falls back to .kiln-spinner--lg without a valid logo) */
  loading: {
    show(opts?: string | {
      text?: string;
      hint?: string;
      logo?: string | false;
      alt?: string;
      name?: string;
      card?: boolean;
      bar?: boolean;
      backdrop?: boolean;
      container?: Element | null;
      root?: Element | null;
    }): HTMLElement;
    update(opts?: string | {
      text?: string;
      hint?: string;
      logo?: string | false;
      alt?: string;
      name?: string;
      card?: boolean;
      bar?: boolean;
      backdrop?: boolean;
      root?: Element | null;
    }): boolean;
    hide(immediate?: boolean): void;
    isVisible(): boolean;
  };

  /** AI reveal stage (OKLab WebGL2 sweep; defaults to light frosted porcelain; falls back to CSS glow without WebGL2 or under reduced motion) */
  aiStage: {
    mount(container: Element, opts?: {
      title?: string;
      step?: string;
      steps?: string[];
      theme?: 'light' | 'dark';
      palette?: 'aurora' | 'brand';
      elapsed?: boolean;
      stopLabel?: string;
      onStop?: () => void;
      forceFallback?: boolean;
      root?: Element | null;
    }): {
      readonly element: HTMLElement;
      readonly isFallback: boolean;
      setTitle(text: string): void;
      setStep(text: string): void;
      reveal(onMidSwap?: () => void): void;
      stop(): void;
      destroy(): void;
    } | null;
  };

  /** Lightweight AI streaming prose renderer (smooth SSE buffering + safe heading/list/bold/code parsing + auto-hiding caret) */
  aiStream(container: Element, opts?: {
    speed?: number;
    cursor?: 'dot' | 'bar' | false;
    thinking?: string;
    onComplete?: () => void;
  }): {
    readonly element: Element;
    thinking(text?: string): this;
    push(chunk: string): this;
    end(): this;
    flush(): this;
    clear(): void;
    destroy(): void;
    isStreaming(): boolean;
  } | null;

  /** Tiled tamper-resistant watermark (Canvas tiles + SVG fallback + MutationObserver recovery) */
  watermark: {
    mount(target: Element | string, options?: {
      text?: string;
      sub?: string;
      opacity?: number;
      gap?: number;
      rotate?: number;
      color?: string;
    }): {
      update(next?: Record<string, unknown>): void;
      destroy(): void;
    };
  };

  /** Opt-in numeric count-up transition (preserves prefix, commas, decimals, suffix; respects reduced motion) */
  countUp(
    target: Element | string,
    nextText?: string | number,
    options?: { from?: number; duration?: number }
  ): {
    finish(): void;
    cancel(): void;
  } | null;
}
```

---

## 6. WordPress Host Conflict Prevention & Common Pitfalls

1. **Never place components outside `.kiln-admin`**: Styles will not apply and WordPress core styles will leak in.
2. **Never write `.kiln-admin a { color: ... }` in plugin CSS**: Higher specificity overrides white text on `<a class="kiln-btn kiln-btn--primary">`. Use `:where(.kiln-admin a)` if you need a link base rule.
3. **Always set `type="button"` on non-submit buttons**: Omitting `type` inside a `<form>` causes accidental form submissions.
4. **Always call `KilnUI.init(root)` after AJAX DOM swaps**: New Listbox, Dropdown, Tabs, Segmented, and Unsaved Guard controls will not bind otherwise.
5. **Nested overlay `Escape` order**: Pressing `Escape` inside a Listbox, Dropdown, or Popover within a Modal or Drawer closes only the innermost layer first; pressing again closes the outer overlay. No custom handler needed.
6. **WP core form overrides are built in**: `src/css/12-wp-compat.css` already neutralizes WordPress `forms.css` Dashicons checkmarks on `checkbox/radio:checked::before` and the `.wp-core-ui select` `max-width: 25rem` cap.
7. **Never use `wpOnly` classes in pure Web Admins**: `.kiln-admin--fullbleed`, `.kiln-admin--metabox`, and `.kiln-metabox-result` live in `12-wp-compat.css` and only take effect on WordPress screens loading the WP adapter.
8. **SVG sprites must be same-origin**: Browser `<svg><use href>` blocks cross-origin URLs silently, leaving icons blank even when `KilnUI.configure({ spriteUrl })` is set. Serve `icons/kiln-ui.svg` from the same origin or a same-origin proxy path.
9. **WordPress `SCRIPT_DEBUG` integrity & `KilnAssets::ready()`**: Under `SCRIPT_DEBUG`, `KilnAssets::enqueue()` verifies SHA-256 on the non-`.min` CSS/JS files (`kiln-ui.*`, `kiln-ui-wp.*`). Never prune non-`.min` files or `manifest.json`. Because checks run on `admin_print_styles` priority `1`, call `KilnAssets::ready()` during page render (after that hook), not inside `admin_enqueue_scripts`.
10. **Multi-root pages require `{ root }`**: When more than one `.kiln-admin` root exists on a page, pass `{ root }` to async `toast.show()`, `confirm()`, `prompt()`, `copy()`, `loading.show()`, and `aiStage.mount()`. Without it, theme/locale resolution warns and falls back ambiguously.
11. **`<html lang>` locale detection & `configure({ locale })`**: Kiln UI reads `<html lang>` at load (`en*` → English, `zh*` → Simplified Chinese, fallback English); override globally or per root via `KilnUI.configure({ locale, i18n, root })`. Client table sorting (`data-kiln-sort-client`) and dropzone drag-reject toasts (`dropzoneInvalidType`, `dropzoneAllowedHint`) follow the enclosing root locale automatically.
12. **Shadow DOM is unsupported**: `.kiln-portal` always mounts on `document.body`, and focus/theme sync query light DOM. Keep Kiln UI outside Shadow DOM roots.
13. **Never set `--kiln-host-top` on WordPress**: The WP adapter (`kiln-ui-wp.min.js`) owns the `#wpadminbar` offset via `--kiln-wp-top` and must load **before** `kiln-ui.min.js`. Setting `--kiln-host-top` under `--host wp` fails static audit as `shared-style-override`.


---
