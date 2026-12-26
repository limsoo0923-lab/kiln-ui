import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { build } from '../scripts/build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('build produces complete dist artifacts', () => {
  build();
  const expectedFiles = [
    'dist/css/kiln-ui.css',
    'dist/css/kiln-ui.min.css',
    'dist/js/kiln-ui.js',
    'dist/js/kiln-ui.min.js',
    'dist/icons/kiln-ui.svg',
    'dist/icons/LUCIDE-LICENSE.txt',
    'dist/manifest.json',
    'dist/css/kiln-ui-wp.css',
    'dist/css/kiln-ui-wp.min.css',
    'dist/js/kiln-ui-wp.js',
    'dist/js/kiln-ui-wp.min.js',
  ];
  for (const rel of expectedFiles) {
    const full = path.join(rootDir, rel);
    assert.ok(fs.existsSync(full), `Missing artifact: ${rel}`);
    assert.ok(fs.statSync(full).size > 0, `Empty artifact: ${rel}`);
  }
});

test('CSS bundle includes unified tokens, new Stepper/Sort, search double-X fix, and WP guards', () => {
  const css = fs.readFileSync(path.join(rootDir, 'dist/css/kiln-ui.css'), 'utf8');
  const minCss = fs.readFileSync(path.join(rootDir, 'dist/css/kiln-ui.min.css'), 'utf8');
  const required = [
    '.kiln-admin',
    '.kiln-shell',
    '.kiln-stepper',
    '.kiln-stepper--compact',
    '.kiln-tabs--vertical',
    '.kiln-card__tabs',
    '.kiln-section',
    '.kiln-summary-grid',
    '.kiln-table__sort',
    '.kiln-table__cell-main',
    '.kiln-table--clickable',
    '.kiln-drawer__panel > form',
    '.kiln-save-bar',
    '.kiln-tag-input',
    '.kiln-repeater',
    '.kiln-media-picker',
    '.kiln-color',
    '.kiln-serp',
    '.kiln-meter',
    '::-webkit-search-cancel-button',
    '.kiln-dropzone__files:empty',
    '.kiln-toast-region[data-position="bottom-right"]',
    '.kiln-stack > .kiln-section-nav',
    '.kiln-stack--lg > .kiln-section + .kiln-section',
    '.kiln-card__body:not(.kiln-card__body--flush) > .kiln-empty:only-child',
    ':is(.kiln-modal__body--flush, .kiln-drawer__body--flush, .kiln-card__body--flush) > .kiln-code-block',
    '.kiln-modal--full .kiln-modal__dialog',
    '.kiln-admin.kiln-admin--embedded',
    '--kiln-switch-width: 38px',
  ];
  for (const selector of required) {
    assert.ok(css.includes(selector), `Missing CSS rule: ${selector}`);
  }
  assert.doesNotMatch(css, /\.kiln-save-bar--light\b|\.kiln-phone-wrap__bar\b/, 'Removed bloat selectors must not appear in dist CSS');

  const wp = fs.readFileSync(path.join(rootDir, 'dist/css/kiln-ui-wp.css'), 'utf8');
  const wpMin = fs.readFileSync(path.join(rootDir, 'dist/css/kiln-ui-wp.min.css'), 'utf8');
  for (const selector of [
    'input[type="checkbox"].kiln-checkbox:checked::before',
    'content: none !important',
    '.wp-core-ui .kiln-admin select.kiln-select',
    'body.wp-admin .kiln-admin:not(.kiln-admin--embedded)',
    'body.wp-admin .kiln-admin:not(.kiln-admin--embedded) > .kiln-shell',
  ]) assert.ok(wp.includes(selector), 'Missing WP rule: ' + selector);
  assert.doesNotMatch(css, /\.wp-core-ui|body\.wp-admin|--wp-admin--|#wpcontent/);
  assert.doesNotMatch(wp, /\.wrap:not\(\.kiln-admin\)/);

  // Minifier must preserve descendant combinator spaces before :is / :where / :not pseudo-classes
  assert.ok(wpMin.includes('body.wp-admin :is(.kiln-admin,.kiln-portal)'), 'Minifier ate space before :is()');
  assert.ok(minCss.includes('.kiln-admin :is(a,button,summary,[tabindex]):focus-visible'), 'Minifier ate space before :is():focus-visible');
  assert.ok(minCss.includes('.kiln-admin :not(pre)>code'), 'Minifier ate space before :not(pre)');
  assert.ok(wpMin.includes('.wp-core-ui .kiln-admin :where(.kiln-btn)'), 'Minifier ate space before :where(.kiln-btn)');
  assert.ok(wpMin.includes('.wp-core-ui .kiln-admin .kiln-search>input.kiln-input'), 'Missing WP search input padding override in min CSS');

  // Ensure integer typography tokens (no sub-pixel .5px tokens)
  assert.ok(!css.includes('12.5px'), 'Found sub-pixel 12.5px in dist CSS');
  assert.ok(!css.includes('13.5px'), 'Found sub-pixel 13.5px in dist CSS');
  assert.ok(!css.includes('15.5px'), 'Found sub-pixel 15.5px in dist CSS');
});

test('JS bundle supports double-load protection, toastPosition, syncTheme, and headless boot', () => {
  const js = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  assert.ok(!js.includes('已粘贴 API Key'), 'Found hardcoded legacy copy');

  let domReadyBindings = 0;
  const fakeDoc = {
    readyState: 'loading',
    currentScript: null,
    addEventListener: (type) => { if (type === 'DOMContentLoaded') domReadyBindings += 1; },
    querySelectorAll: () => [],
    querySelector: () => null,
    getElementById: () => null,
    body: { appendChild: () => {}, classList: { add: () => {}, remove: () => {} } },
    documentElement: { classList: { add: () => {}, remove: () => {} } },
  };
  const sandbox = {
    window: null,
    document: fakeDoc,
    console,
    URL,
    Event: class {},
    CustomEvent: class {},
    setTimeout,
    clearTimeout,
  };
  sandbox.window = sandbox;

  // First load
  vm.runInNewContext(js, sandbox);
  assert.equal(sandbox.KilnUI.__kilnLoaded, true);
  assert.equal(domReadyBindings, 1);

  // Second load from another WP plugin on the same page should be a safe no-op!
  vm.runInNewContext(js, sandbox);
  assert.equal(domReadyBindings, 1, 'Double-loading kiln-ui.js should not re-bind listeners');

  assert.equal(typeof sandbox.KilnUI.destroy, 'function');
  assert.equal(typeof sandbox.KilnUI.syncTheme, 'function');
  assert.doesNotThrow(() => sandbox.KilnUI.configure({ toastPosition: 'bottom-right' }));
  assert.doesNotThrow(() => sandbox.KilnUI.destroy());
});

test('toast.show and toast.update accept string shorthand and safely reject invalid values', () => {
  const js = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');

  const createStyle = () => {
    const map = new Map();
    return {
      animation: '',
      setProperty: (k, v) => map.set(k, v),
      removeProperty: (k) => map.delete(k),
      getPropertyValue: (k) => map.get(k) || '',
    };
  };

  const makeEl = (tag = 'div') => {
    const attrs = new Map();
    const classes = new Set();
    const children = [];
    const subEls = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      isConnected: true,
      dataset: {},
      style: createStyle(),
      hidden: false,
      textContent: '',
      offsetWidth: 100,
      get className() { return [...classes].join(' '); },
      set className(val) {
        classes.clear();
        String(val || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
      },
      classList: {
        add: (...names) => names.forEach((n) => classes.add(n)),
        remove: (...names) => names.forEach((n) => classes.delete(n)),
        contains: (n) => classes.has(n),
      },
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: (k) => attrs.get(k) ?? null,
      hasAttribute: (k) => attrs.has(k),
      removeAttribute: (k) => attrs.delete(k),
      addEventListener: () => {},
      removeEventListener: () => {},
      appendChild: (child) => {
        children.push(child);
        child.parentNode = el;
        child.isConnected = true;
        return child;
      },
      remove: () => {
        el.isConnected = false;
        if (el.parentNode) {
          const idx = el.parentNode._children.indexOf(el);
          if (idx !== -1) el.parentNode._children.splice(idx, 1);
          el.parentNode = null;
        }
      },
      contains: (other) => other === el || children.includes(other),
      _children: children,
      set innerHTML(html) {
        el._innerHTML = html;
        subEls.clear();
        for (const cls of [
          'kiln-toast__icon',
          'kiln-toast__title',
          'kiln-toast__message',
          'kiln-toast__action',
          'kiln-toast__close',
          'kiln-toast__progress',
        ]) {
          if (html.includes(cls)) subEls.set(`.${cls}`, makeEl('span'));
        }
      },
      get innerHTML() { return el._innerHTML || ''; },
      querySelector: (sel) => subEls.get(sel) || null,
      querySelectorAll: () => [],
      closest: () => null,
    };
    return el;
  };

  const body = makeEl('body');
  const fakeDoc = {
    readyState: 'loading',
    currentScript: null,
    activeElement: null,
    body,
    documentElement: makeEl('html'),
    createElement: (tag) => makeEl(tag),
    addEventListener: () => {},
    querySelectorAll: () => [],
    querySelector: () => null,
    getElementById: () => null,
  };
  const sandbox = {
    window: null,
    document: fakeDoc,
    Node: class {},
    Event: class {},
    CustomEvent: class {},
    URL,
    console,
    setTimeout: () => 1,
    clearTimeout: () => {},
    requestAnimationFrame: (cb) => { cb(); return 1; },
    matchMedia: () => ({ matches: true }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
  };
  sandbox.window = sandbox;

  vm.runInNewContext(js, sandbox);
  const { toast } = sandbox.KilnUI;

  // Invalid inputs must return null safely without throwing
  assert.equal(toast.show(null), null);
  assert.equal(toast.show(undefined), null);
  assert.equal(toast.show(123), null);
  assert.equal(toast.show(['Saved']), null);
  assert.equal(toast.show(''), null);
  assert.equal(toast.show({}), null);
  assert.equal(toast.update('missing-id', null), null);
  assert.equal(toast.update('missing-id', 42), null);
  assert.equal(toast.update('missing-id', ['Bad']), null);

  // String shorthand defaults to info
  const item1 = toast.show('Saved');
  assert.ok(item1, 'toast.show("Saved") should return a toast item');
  assert.equal(item1.type, 'info');
  assert.equal(item1.element.querySelector('.kiln-toast__title').textContent, 'Saved');
  assert.ok(item1.element.classList.contains('kiln-toast--info'));
  toast.clear();

  // String shorthand with extra options
  const item2 = toast.show('Saved', { type: 'success', id: 'save-job' });
  assert.ok(item2, 'toast.show("Saved", { type: "success" }) should return a toast item');
  assert.equal(item2.type, 'success');
  assert.equal(item2.element.querySelector('.kiln-toast__title').textContent, 'Saved');
  assert.ok(item2.element.classList.contains('kiln-toast--success'));

  // Update with string shorthand and extra options
  const updated = toast.update(item2.id, 'Done', { type: 'success' });
  assert.equal(updated, item2);
  assert.equal(item2.type, 'success');
  assert.equal(item2.element.querySelector('.kiln-toast__title').textContent, 'Done');
  assert.ok(item2.element.classList.contains('kiln-toast--success'));
  assert.equal(toast.update(item2.id, null), null);
  toast.clear();
});

test('every SVG icon reference in HTML docs/templates exists in dist/icons/kiln-ui.svg', () => {
  const svg = fs.readFileSync(path.join(rootDir, 'dist/icons/kiln-ui.svg'), 'utf8');
  const definedSymbols = new Set([...svg.matchAll(/<symbol\s+id="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(definedSymbols.size >= 40);

  const filesToScan = [
    'index.html',
    'docs.html',
    'docs/wp-sim.js',
    'docs/templates/dashboard.html',
    'docs/templates/products.html',
    'docs/templates/workbench.html',
    'docs/templates/categories.html',
    'docs/templates/list-page.html',
    'docs/templates/detail-drawer.html',
    'docs/templates/refunds.html',
    'docs/templates/compare.html',
    'docs/templates/marketing.html',
    'docs/templates/finance.html',
    'docs/templates/settings-page.html',
    'docs/templates/entry-states.html',
  ];
  for (const rel of filesToScan) {
    const content = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    const refs = [
      ...[...content.matchAll(/kiln-ui\.svg#([a-z0-9-]+)/g)].map((m) => m[1]),
      ...[...content.matchAll(/icon:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]),
    ];
    for (const ref of refs) {
      assert.ok(definedSymbols.has(ref), `Missing SVG symbol "#${ref}" referenced in ${rel}`);
    }
  }
});

test('overview directory and sidebar cover the component demos and report current bundle sizes', () => {
  const html = fs.readFileSync(path.join(rootDir, 'docs.html'), 'utf8');
  const shell = fs.readFileSync(path.join(rootDir, 'docs/wp-sim.js'), 'utf8');
  const articles = [...html.matchAll(/<article[^>]+data-doc-page="([^"]+)"([^>]*)>/g)];
  const pages = articles.filter((m) => !m[2].includes('data-doc-meta')).map((m) => m[1]).sort();
  const metaPages = articles.filter((m) => m[2].includes('data-doc-meta')).map((m) => m[1]).sort();
  const sidebar = [...new Set([...[...shell.matchAll(/\{ slug: '([^']+)'/g)].map((m) => m[1]), 'icons'])].sort();
  const links = [...html.matchAll(/class="kiln-dir-link" href="#([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(sidebar, pages);
  assert.deepEqual(links, pages);
  assert.deepEqual(metaPages, ['credits', 'sponsor']);
  for (const ch of ['guide', 'components', 'icons']) {
    assert.ok(shell.includes(`data-doc-channel="${ch}"`), `Top nav must include channel "${ch}"`);
  }
  for (const meta of metaPages) {
    assert.ok(shell.includes(`data-doc-link="${meta}"`), `Sidebar footer must link to meta page "#${meta}"`);
  }
  for (const ext of ['css', 'js']) {
    const bundle = fs.readFileSync(path.join(rootDir, 'dist', ext, `kiln-ui.min.${ext}`));
    const kb = Math.round(gzipSync(bundle).length / 1024);
    assert.ok(html.includes(`${kb} <small>KB ${ext.toUpperCase()}</small>`), `Update the displayed ${ext} gzip size`);
  }

  const homeHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.ok(homeHtml.includes('https://github.com/limsoo0923-lab/kiln-ui'), 'Homepage must link to GitHub repository');
  assert.ok(homeHtml.includes('./docs/home.css'), 'Homepage must load docs/home.css');
  assert.ok(homeHtml.includes('./docs/home.js'), 'Homepage must load docs/home.js');
  assert.ok(homeHtml.includes("./docs.html' + hash"), 'Homepage must redirect legacy #slug hashes to docs.html');
  assert.ok(!homeHtml.includes('kiln-notice__body'), 'Homepage must not use non-existent .kiln-notice__body');
  assert.ok(!homeHtml.includes('kiln-cluster--sm'), 'Homepage must not use non-existent .kiln-cluster--sm');
  assert.ok(!homeHtml.includes('class="kiln-check"'), 'Homepage must use .kiln-checkbox instead of non-existent .kiln-check');
  const slugsBlock = homeHtml.match(/var docSlugs = \{([\s\S]*?)\};/);
  assert.ok(slugsBlock, 'Homepage must declare docSlugs map');
  const homeSlugs = new Set([...slugsBlock[1].matchAll(/(?:'([^']+)'|([a-zA-Z0-9_-]+))\s*:\s*1/g)].map((m) => m[1] || m[2]));
  for (const pageSlug of [...pages, ...metaPages]) {
    assert.ok(homeSlugs.has(pageSlug), `Homepage docSlugs missing redirect for docs.html#${pageSlug}`);
  }
});

test('release support files exist', () => {
  for (const rel of ['AGENTS.md', '.gitignore', 'CHANGELOG.md', 'docs/INTEGRATION.md', 'docs/SPEC.md', 'docs/ai/registry.md', 'docs/ai/public.json', 'scripts/init-project.mjs', 'docs/wp-helper.php', 'docs/wp-sim.js']) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file: ${rel}`);
  }
});

test('integration example and documented icon whitelist match the bundled release', () => {
  const read = (file) => fs.readFileSync(path.join(rootDir, file), 'utf8');
  const version = JSON.parse(read('package.json')).version;
  assert.ok(read('docs/wp-helper.php').includes(`const VERSION = '${version}'`));
  assert.ok(read('docs/examples/kiln-example.php').includes(`const VERSION = '${version}'`));

  const spec = read('docs/SPEC.md');
  const iconSection = spec.slice(spec.indexOf('**Complete Icon Allowlist'), spec.indexOf('## 4.'));
  const documented = [...iconSection.matchAll(/`([a-z0-9-]+)`/g)].map((match) => match[1]).sort();
  const bundled = [...read('dist/icons/kiln-ui.svg').matchAll(/<symbol\s+id="([^"]+)"/g)]
    .map((match) => match[1]).sort();
  assert.deepEqual(documented, bundled);

  for (const file of ['README.md', 'README.zh-CN.md', 'AGENTS.md', 'docs/INTEGRATION.md', 'docs/SPEC.md', 'docs/ai/registry.md', 'docs/ai/prompts.md', 'docs/ai/audit.md', 'docs/ai/feedback.md']) {
    for (const [, target] of read(file).matchAll(/\[[^\]]+\]\(([^\s)]+)\)/g)) {
      if (target.startsWith('#') || target.includes('://')) continue;
      const resource = path.resolve(rootDir, path.dirname(file), target.split('#')[0]);
      assert.ok(fs.existsSync(resource), `Broken link in ${file}: ${target}`);
    }
  }
});

test('the manifest identifies both builds of each asset and WP code stays optional', async () => {
  const { createHash } = await import('node:crypto');
  const read = (name) => fs.readFileSync(path.join(rootDir, 'dist', name), 'utf8');
  const manifest = JSON.parse(read('manifest.json'));
  assert.equal(manifest.version, JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'))).version);
  assert.match(manifest.buildId, /^[a-f0-9]{64}$/);
  for (const [asset, hash] of Object.entries(manifest.assets)) {
    assert.equal(createHash('sha256').update(read(asset)).digest('hex'), hash, asset);
  }
  for (const suffix of ['', '.min']) {
    const js = read('js/kiln-ui' + suffix + '.js');
    const wp = read('js/kiln-ui-wp' + suffix + '.js');
    assert.ok(js.includes(manifest.buildId));
    assert.doesNotMatch(js, /window\.wp\b|wpwrap|KilnAdmin|\.media-modal/);
    assert.match(wp, /window\.wp\.media/);
    assert.match(wp, /wpadminbar/);
    assert.ok(read('css/kiln-ui' + suffix + '.css').includes('var(--kiln-host-top,'));
    assert.doesNotMatch(read('css/kiln-ui-wp' + suffix + '.css'), /\.wrap:not\(\.kiln-admin\)/);
    const previous = { __kilnLoaded: true, version: '1.3.0' };
    const window = { KilnUI: previous };
    const errors = [];
    vm.runInNewContext(js, { window, document: {}, console: { error: (...args) => errors.push(args) } });
    assert.equal(window.KilnUI, previous);
    assert.equal(errors.length, 1);
  }
});

test('drawer widths agree in distribution and docs', () => {
  const read = file => fs.readFileSync(path.join(rootDir, file), 'utf8');
  const files = ['dist/css/kiln-ui.css', 'dist/css/kiln-ui.min.css'];
  const variants = [['sm', '380'], ['md', '540'], ['lg', '640']];
  for (const [label, width] of variants) {
    const selector = new RegExp('\\.kiln-drawer--' + label + '\\s+\\.kiln-drawer__panel\\s*\\{\\s*width:\\s*min\\(' + width + 'px,');
    for (const file of files) assert.match(read(file), selector, file + ' ' + label);
    assert.match(read('docs/SPEC.md'), new RegExp('--' + label + '[^\\n]*?\\b' + width + 'px'));
    assert.match(read('docs/ai/registry.md'), new RegExp('kiln-drawer--' + label + '`\\s*[\\(（]`?' + width + 'px`?[\\)）]'));
  }
});

test('all source and docs CSS files have balanced braces', () => {
  const cssFiles = [
    'docs/docs.css',
    ...fs.readdirSync(path.join(rootDir, 'src/css'))
      .filter(f => f.endsWith('.css'))
      .map(f => path.posix.join('src/css', f)),
  ];
  for (const rel of cssFiles) {
    const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    const lines = src.split('\n');
    let depth = 0;
    let inComment = false;
    let inStr = null;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      for (let j = 0; j < line.length; j += 1) {
        const ch = line[j];
        const next = line[j + 1];
        if (inComment) {
          if (ch === '*' && next === '/') { inComment = false; j += 1; }
          continue;
        }
        if (inStr) {
          if (ch === '\\') { j += 1; continue; }
          if (ch === inStr) inStr = null;
          continue;
        }
        if (ch === '/' && next === '*') { inComment = true; j += 1; continue; }
        if (ch === '"' || ch === "'") { inStr = ch; continue; }
        if (ch === '{') depth += 1;
        else if (ch === '}') {
          depth -= 1;
          assert.ok(depth >= 0, `Unmatched closing brace in ${rel}:${i + 1}`);
        }
      }
    }
    assert.equal(depth, 0, `Unclosed brace(s) in ${rel}`);
  }
});

test('ESM full and slim core bundles build, stay outside manifest.json, and are SSR-safe', async () => {
  const fullPath = path.join(rootDir, 'dist/esm/kiln-ui.mjs');
  const corePath = path.join(rootDir, 'dist/esm/kiln-ui-core.mjs');
  const coreMinPath = path.join(rootDir, 'dist/esm/kiln-ui-core.min.js');
  for (const file of [fullPath, corePath, coreMinPath]) {
    assert.ok(fs.existsSync(file), `Missing ESM/core artifact: ${file}`);
    assert.ok(fs.statSync(file).size > 0, `Empty ESM/core artifact: ${file}`);
  }

  const fullSize = fs.statSync(fullPath).size;
  const coreSize = fs.statSync(corePath).size;
  assert.ok(coreSize < fullSize - 15000, `Expected slim core (${coreSize}B) to be significantly smaller than full ESM (${fullSize}B)`);

  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'dist/manifest.json'), 'utf8'));
  for (const key of Object.keys(manifest.assets)) {
    assert.ok(!key.startsWith('esm/'), `manifest.json must not include dist/esm/ asset: ${key}`);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const { pathToFileURL } = await import('node:url');
  const fullMod = await import(pathToFileURL(fullPath).href);
  const coreMod = await import(pathToFileURL(corePath).href);

  assert.equal(fullMod.default.version, pkg.version);
  assert.equal(fullMod.default.__kilnLoaded, false);
  assert.equal(typeof fullMod.default.configure, 'function');
  assert.equal(fullMod.default.configure({ locale: 'en' }), fullMod.default);
  assert.deepEqual(fullMod.default.getI18n(), {});
  assert.doesNotThrow(() => {
    fullMod.default.init();
    fullMod.default.destroy();
    fullMod.default.syncTheme();
  });
  for (const name of [
    'version', 'buildId', 'configure', 'getI18n', 'init', 'destroy', 'syncTheme',
    'toast', 'modal', 'drawer', 'command', 'loading', 'aiStage', 'aiStream',
    'watermark', 'countUp', 'popconfirm', 'confirm', 'prompt', 'lightbox',
    'copy', 'aiField', 'forms',
  ]) {
    assert.ok(Object.hasOwn(fullMod, name), `Full ESM missing named export: ${name}`);
  }

  assert.equal(coreMod.default.version, pkg.version);
  assert.equal(coreMod.default.__kilnLoaded, false);
  for (const opt of ['aiStage', 'aiStream', 'watermark', 'countUp']) {
    assert.ok(!Object.hasOwn(coreMod, opt), `Core ESM must exclude optional export: ${opt}`);
  }
});

test('all 12 store admin templates and companion JS are single-language English with zero CJK characters', () => {
  const tplDir = path.join(rootDir, 'docs/templates');
  const files = fs.readdirSync(tplDir).sort();
  const htmlFiles = files.filter((f) => f.endsWith('.html'));
  assert.equal(htmlFiles.length, 12, `Expected 12 template HTML files, found ${htmlFiles.length}`);
  for (const name of files) {
    const content = fs.readFileSync(path.join(tplDir, name), 'utf8');
    if (name.endsWith('.html')) {
      assert.match(content, /<html\s+lang="en">/i, `${name} must declare <html lang="en">`);
    }
    const cjkMatch = content.match(/[\u4e00-\u9fff]/);
    assert.equal(cjkMatch, null, `${name} must not contain CJK characters (found "${cjkMatch?.[0]}")`);
  }
});
