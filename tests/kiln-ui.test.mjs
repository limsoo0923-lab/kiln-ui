import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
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
    'input[type="checkbox"].kiln-checkbox:checked::before',
    'content: none !important',
    '.wp-core-ui .kiln-admin select.kiln-select',
    'body.wp-admin .kiln-admin:not(.kiln-admin--embedded)',
    'body.wp-admin .kiln-admin:not(.kiln-admin--embedded) > .kiln-shell',
    '.kiln-stack > .kiln-section-nav',
    '.kiln-stack--lg > .kiln-section + .kiln-section',
    '.kiln-card__body:not(.kiln-card__body--flush) > .kiln-empty:only-child',
    '.kiln-admin.kiln-admin--embedded',
    '--kiln-switch-width: 38px',
  ];
  for (const selector of required) {
    assert.ok(css.includes(selector), `Missing CSS rule: ${selector}`);
  }

  // Minifier must preserve descendant combinator spaces before :is / :where / :not pseudo-classes
  assert.ok(minCss.includes('body.wp-admin :is(.kiln-admin,.kiln-portal)'), 'Minifier ate space before :is()');
  assert.ok(minCss.includes('.kiln-admin :is(a,button,summary,[tabindex]):focus-visible'), 'Minifier ate space before :is():focus-visible');
  assert.ok(minCss.includes('.kiln-admin :not(pre)>code'), 'Minifier ate space before :not(pre)');
  assert.ok(minCss.includes('.wp-core-ui .kiln-admin :where(.kiln-btn)'), 'Minifier ate space before :where(.kiln-btn)');
  assert.ok(minCss.includes('.wp-core-ui .kiln-admin .kiln-search>input.kiln-input'), 'Missing WP search input padding override in min CSS');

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

test('every SVG icon reference in HTML docs/templates exists in dist/icons/kiln-ui.svg', () => {
  const svg = fs.readFileSync(path.join(rootDir, 'dist/icons/kiln-ui.svg'), 'utf8');
  const definedSymbols = new Set([...svg.matchAll(/<symbol\s+id="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(definedSymbols.size >= 40);

  const filesToScan = [
    'index.html',
    'docs/wp-sim.js',
    'docs/templates/dashboard.html',
    'docs/templates/list-page.html',
    'docs/templates/settings-page.html',
    'docs/templates/detail-drawer.html',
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

test('release support files exist', () => {
  for (const rel of ['AGENTS.md', '.gitignore', 'CHANGELOG.md', 'docs/AI-DEVELOPMENT-GUIDE.md', 'docs/SPEC.md', 'docs/wp-helper.php', 'docs/wp-sim.js']) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file: ${rel}`);
  }
});

test('integration example and documented icon whitelist match the bundled release', () => {
  const read = (file) => fs.readFileSync(path.join(rootDir, file), 'utf8');
  const version = JSON.parse(read('package.json')).version;
  assert.ok(read('docs/wp-helper.php').includes(`const VERSION = '${version}'`));
  assert.ok(read('docs/examples/kiln-example.php').includes(`const VERSION = '${version}'`));

  const spec = read('docs/SPEC.md');
  const iconSection = spec.slice(spec.indexOf('**可用图标完整列表'), spec.indexOf('## 4.'));
  const documented = [...iconSection.matchAll(/`([a-z0-9-]+)`/g)].map((match) => match[1]).sort();
  const bundled = [...read('dist/icons/kiln-ui.svg').matchAll(/<symbol\s+id="([^"]+)"/g)]
    .map((match) => match[1]).sort();
  assert.deepEqual(documented, bundled);

  for (const file of ['README.md', 'AGENTS.md', 'docs/AI-DEVELOPMENT-GUIDE.md', 'docs/INTEGRATION.md', 'docs/SPEC.md']) {
    for (const [, target] of read(file).matchAll(/\[[^\]]+\]\(([^\s)]+)\)/g)) {
      if (target.startsWith('#') || target.includes('://')) continue;
      const resource = path.resolve(rootDir, path.dirname(file), target.split('#')[0]);
      assert.ok(fs.existsSync(resource), `Broken link in ${file}: ${target}`);
    }
  }
});
