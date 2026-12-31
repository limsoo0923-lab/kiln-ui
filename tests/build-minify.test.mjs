import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  build,
  getMinifierEngine,
  minifyCss,
  minifyCssFallback,
  minifyJs,
  minifyJsFallback,
} from '../scripts/build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const banner = `/*! Kiln UI v${pkg.version} | Web and WordPress Admin UI */`;

function readDist(rel) {
  return fs.readFileSync(path.join(rootDir, 'dist', rel), 'utf8');
}

function gzipKb(strOrBuf) {
  return gzipSync(Buffer.isBuffer(strOrBuf) ? strOrBuf : Buffer.from(strOrBuf, 'utf8')).length / 1024;
}

function createBootSandbox() {
  let domReadyBindings = 0;
  const fakeDoc = {
    readyState: 'loading',
    currentScript: null,
    addEventListener: (type) => {
      if (type === 'DOMContentLoaded') domReadyBindings += 1;
    },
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
  return { sandbox, getDomReadyBindings: () => domReadyBindings };
}

test('package.json preserves zero runtime dependencies and keeps esbuild dev-only', () => {
  const deps = pkg.dependencies ? Object.keys(pkg.dependencies) : [];
  assert.equal(deps.length, 0, `Expected zero runtime dependencies, found: ${deps.join(', ')}`);
  assert.ok(pkg.devDependencies?.esbuild, 'Expected esbuild in devDependencies');
  assert.ok(Array.isArray(pkg.files) && pkg.files.length > 0, 'Expected explicit files whitelist');
  for (const entry of pkg.files) {
    assert.ok(!entry.includes('node_modules'), `package.json files must not bundle node_modules (${entry})`);
    assert.ok(!entry.includes('package-lock.json'), `package.json files must not bundle package-lock.json (${entry})`);
  }
});

test('esbuild minification shrinks JS/ESM/core bundles, preserves banners, syntax, and runtime API', async () => {
  const result = build({ minifier: 'esbuild' });
  assert.equal(result.engine, 'esbuild');
  assert.equal(getMinifierEngine('esbuild'), 'esbuild');
  const repeat = build({ minifier: 'esbuild' });
  assert.equal(repeat.manifest.buildId, result.manifest.buildId, 'Repeated esbuild builds must be byte-deterministic');
  assert.deepEqual(repeat.manifest.assets, result.manifest.assets, 'Repeated esbuild asset hashes must match');

  const manifest = JSON.parse(readDist('manifest.json'));
  const minifiedFiles = [
    'css/kiln-ui.min.css',
    'css/kiln-ui-wp.min.css',
    'js/kiln-ui.min.js',
    'js/kiln-ui-wp.min.js',
    'esm/kiln-ui.mjs',
    'esm/kiln-ui-core.mjs',
    'esm/kiln-ui-core.min.js',
    'esm/kiln-ui-core.min.css',
  ];
  for (const rel of minifiedFiles) {
    const content = readDist(rel);
    assert.ok(content.startsWith(`${banner}\n`), `${rel} must start with license banner`);
    assert.equal(content.indexOf(banner, banner.length), -1, `${rel} must not duplicate license banner`);
  }

  // Unminified bundles remain readable for WordPress SCRIPT_DEBUG
  const fullRawJs = readDist('js/kiln-ui.js');
  const fullRawCss = readDist('css/kiln-ui.css');
  assert.ok(fullRawJs.includes('/* === 00-core.js === */'), 'dist/js/kiln-ui.js must stay unminified');
  assert.ok(fullRawCss.includes('/* === 00-tokens.css === */'), 'dist/css/kiln-ui.css must stay unminified');

  const fullMinCss = readDist('css/kiln-ui.min.css');
  const coreMinCss = readDist('esm/kiln-ui-core.min.css');
  const fullMinJs = readDist('js/kiln-ui.min.js');
  const wpMinJs = readDist('js/kiln-ui-wp.min.js');
  const esmFull = readDist('esm/kiln-ui.mjs');
  const esmCore = readDist('esm/kiln-ui-core.mjs');
  const coreMinJs = readDist('esm/kiln-ui-core.min.js');

  // Core CSS bundle stays outside manifest.json, matches package.json exports, and omits optional modules
  assert.equal(pkg.exports['./core.css'], './dist/esm/kiln-ui-core.min.css');
  assert.ok(fs.existsSync(path.join(rootDir, pkg.exports['./core.css'])));
  assert.ok(!Object.hasOwn(manifest.assets, 'esm/kiln-ui-core.min.css'), 'dist/esm/kiln-ui-core.min.css must stay outside manifest.json');
  assert.ok(
    coreMinCss.length < fullMinCss.length - 20 * 1024,
    `Expected kiln-ui-core.min.css (${(coreMinCss.length / 1024).toFixed(2)} KB) to be >20 KB raw smaller than kiln-ui.min.css (${(fullMinCss.length / 1024).toFixed(2)} KB)`,
  );
  // Actual combined gzip delta for omitting 11c-preview-frame.css + 11e-other.css is ~4.18 KB
  assert.ok(
    gzipKb(coreMinCss) < gzipKb(fullMinCss) - 3.5,
    `Expected kiln-ui-core.min.css gzip (${gzipKb(coreMinCss).toFixed(2)} KB) to shrink by >3.5 KB vs kiln-ui.min.css (${gzipKb(fullMinCss).toFixed(2)} KB)`,
  );
  assert.match(fullMinCss, /\.kiln-ai-stage(?![-_])/, 'kiln-ui.min.css must include .kiln-ai-stage');
  assert.doesNotMatch(coreMinCss, /\.kiln-ai-stage(?![-_])/, 'kiln-ui-core.min.css must omit .kiln-ai-stage');
  for (const omitted of ['.kiln-ai-stage--dark', '.kiln-ai-stage__canvas', '.kiln-ai-stream', '.kiln-watermark-layer', '.kiln-phone__bezel', '.kiln-border-beam']) {
    assert.ok(fullMinCss.includes(omitted), `kiln-ui.min.css must include ${omitted}`);
    assert.ok(!coreMinCss.includes(omitted), `kiln-ui-core.min.css must omit optional selector ${omitted}`);
  }
  for (const retained of ['.kiln-admin', '.kiln-btn', '.kiln-table', '.kiln-date-picker', '.kiln-tree', '.kiln-save-bar', '.kiln-bulk-bar', '.kiln-drawer', '.kiln-modal', '.kiln-ai-field']) {
    assert.ok(coreMinCss.includes(retained), `kiln-ui-core.min.css must retain core selector ${retained}`);
  }

  // Valid JS syntax across IIFE bundles
  assert.doesNotThrow(() => new vm.Script(fullMinJs), 'kiln-ui.min.js must parse as valid JS');
  assert.doesNotThrow(() => new vm.Script(wpMinJs), 'kiln-ui-wp.min.js must parse as valid JS');
  assert.doesNotThrow(() => new vm.Script(coreMinJs), 'kiln-ui-core.min.js must parse as valid JS');

  // Meaningful size reductions compared to fallback / unminified output
  const fallbackFullJs = minifyJsFallback(fullRawJs);
  assert.ok(
    fullMinJs.length < fallbackFullJs.length * 0.72,
    `Expected esbuild full JS (${fullMinJs.length}B) to shrink significantly vs fallback (${fallbackFullJs.length}B)`,
  );
  assert.ok(
    coreMinJs.length < 200 * 1024,
    `Expected kiln-ui-core.min.js (${(coreMinJs.length / 1024).toFixed(2)} KB) to be well under 200 KB raw`,
  );
  assert.ok(
    coreMinJs.length < fullMinJs.length - 15 * 1024,
    `Expected kiln-ui-core.min.js (${coreMinJs.length}B) to be significantly smaller than kiln-ui.min.js (${fullMinJs.length}B)`,
  );
  assert.ok(
    gzipKb(coreMinJs) < 58,
    `Expected kiln-ui-core.min.js gzip (${gzipKb(coreMinJs).toFixed(2)} KB) to be < 58 KB`,
  );
  assert.ok(
    gzipKb(fullMinJs) < 68,
    `Expected kiln-ui.min.js gzip (${gzipKb(fullMinJs).toFixed(2)} KB) to be < 68 KB`,
  );
  assert.ok(
    gzipKb(fullMinJs) < gzipKb(fallbackFullJs) - 10,
    `Expected kiln-ui.min.js gzip (${gzipKb(fullMinJs).toFixed(2)} KB) to beat fallback (${gzipKb(fallbackFullJs).toFixed(2)} KB) by > 10 KB`,
  );

  // Minified IIFE boots window.KilnUI with full API and double-load guard
  const fullEnv = createBootSandbox();
  vm.runInNewContext(fullMinJs, fullEnv.sandbox);
  assert.equal(fullEnv.sandbox.KilnUI.__kilnLoaded, true);
  assert.equal(fullEnv.sandbox.KilnUI.version, pkg.version);
  assert.equal(fullEnv.sandbox.KilnUI.buildId, manifest.buildId);
  assert.equal(fullEnv.getDomReadyBindings(), 1);
  for (const api of ['init', 'destroy', 'toast', 'modal', 'drawer', 'aiStage', 'aiStream', 'watermark', 'countUp']) {
    assert.ok(fullEnv.sandbox.KilnUI[api], `kiln-ui.min.js missing KilnUI.${api}`);
  }
  vm.runInNewContext(fullMinJs, fullEnv.sandbox);
  assert.equal(fullEnv.getDomReadyBindings(), 1, 'Double-loading minified kiln-ui.min.js must be a safe no-op');

  // Minified core IIFE boots window.KilnUI without optional modules
  const coreEnv = createBootSandbox();
  vm.runInNewContext(coreMinJs, coreEnv.sandbox);
  assert.equal(coreEnv.sandbox.KilnUI.__kilnLoaded, true);
  assert.equal(coreEnv.sandbox.KilnUI.buildId, manifest.buildId);
  for (const api of ['init', 'destroy', 'toast', 'modal', 'drawer', 'forms']) {
    assert.ok(coreEnv.sandbox.KilnUI[api], `kiln-ui-core.min.js missing KilnUI.${api}`);
  }
  for (const opt of ['aiStage', 'aiStream', 'watermark', 'countUp']) {
    assert.equal(coreEnv.sandbox.KilnUI[opt], undefined, `kiln-ui-core.min.js must omit optional KilnUI.${opt}`);
  }

  // ESM bundles preserve default export, named exports, and SSR safety
  assert.match(esmFull, /export\s+default\s+KilnUI\s*;/);
  assert.match(esmFull, /export\s+const\s*\{[^}]+\}\s*=\s*KilnUI\s*;/);
  assert.match(esmCore, /export\s+default\s+KilnUI\s*;/);
  assert.match(esmCore, /export\s+const\s*\{[^}]+\}\s*=\s*KilnUI\s*;/);

  const bust = `?t=${Date.now()}`;
  const fullMod = await import(`${pathToFileURL(path.join(rootDir, 'dist/esm/kiln-ui.mjs')).href}${bust}`);
  const coreMod = await import(`${pathToFileURL(path.join(rootDir, 'dist/esm/kiln-ui-core.mjs')).href}${bust}`);
  assert.equal(fullMod.default.version, pkg.version);
  assert.equal(fullMod.default.buildId, manifest.buildId);
  assert.ok(Object.hasOwn(fullMod, 'aiStage'));
  assert.ok(Object.hasOwn(fullMod, 'countUp'));
  assert.equal(coreMod.default.version, pkg.version);
  assert.equal(coreMod.default.buildId, manifest.buildId);
  assert.ok(Object.hasOwn(coreMod, 'toast'));
  assert.ok(!Object.hasOwn(coreMod, 'aiStage'));
});

function assertCssCompatInvariants(label, css) {
  const blocks = css.match(/\{[^{}]+\}/g) || [];
  assert.ok(blocks.length > 10, `${label} should contain CSS rule blocks`);

  let dvhDeclCount = 0;
  let backdropDeclCount = 0;
  let mozAppearanceCount = 0;

  for (const rawBlock of blocks) {
    const decls = rawBlock.slice(1, -1).split(';').map((d) => d.trim()).filter(Boolean);
    for (let i = 0; i < decls.length; i += 1) {
      const decl = decls[i];
      const dvhMatch = /^([a-z-]+)\s*:\s*(.*?)\b(\d+)dvh\b/.exec(decl);
      if (dvhMatch) {
        dvhDeclCount += 1;
        const prop = dvhMatch[1];
        const prev = decls[i - 1] || '';
        assert.ok(
          prev.startsWith(`${prop}:`) && prev.includes('vh') && !prev.includes('dvh'),
          `${label} lost vh fallback before "${decl}" (prev: "${prev}")`,
        );
      }
      if (/^backdrop-filter\s*:/.test(decl)) {
        backdropDeclCount += 1;
        const prev = decls[i - 1] || '';
        assert.ok(
          prev.startsWith('-webkit-backdrop-filter:'),
          `${label} lost -webkit-backdrop-filter before "${decl}" (prev: "${prev}")`,
        );
      }
      if (/^-moz-appearance\s*:\s*textfield$/.test(decl)) {
        mozAppearanceCount += 1;
        const next = decls[i + 1] || '';
        assert.equal(
          next,
          'appearance:textfield',
          `${label} lost appearance:textfield after "${decl}" (next: "${next}")`,
        );
      }
    }
  }

  return { dvhDeclCount, backdropDeclCount, mozAppearanceCount };
}

test('CSS compat invariants survive esbuild minification intact', () => {
  const minCss = readDist('css/kiln-ui.min.css');
  const coreMinCss = readDist('esm/kiln-ui-core.min.css');
  const wpMinCss = readDist('css/kiln-ui-wp.min.css');

  for (const [label, css] of [
    ['kiln-ui.min.css', minCss],
    ['kiln-ui-core.min.css', coreMinCss],
    ['kiln-ui-wp.min.css', wpMinCss],
  ]) {
    const { dvhDeclCount, backdropDeclCount, mozAppearanceCount } = assertCssCompatInvariants(label, css);

    if (label === 'kiln-ui.min.css') {
      assert.ok(dvhDeclCount >= 25, `Expected >=25 dvh rules in ${label}, found ${dvhDeclCount}`);
      assert.ok(backdropDeclCount >= 20, `Expected >=20 backdrop-filter rules in ${label}, found ${backdropDeclCount}`);
      assert.ok(mozAppearanceCount >= 3, `Expected >=3 -moz-appearance:textfield rules in ${label}, found ${mozAppearanceCount}`);
    } else if (label === 'kiln-ui-core.min.css') {
      assert.ok(dvhDeclCount >= 20, `Expected >=20 dvh rules in ${label}, found ${dvhDeclCount}`);
      assert.ok(backdropDeclCount >= 10, `Expected >=10 backdrop-filter rules in ${label}, found ${backdropDeclCount}`);
      assert.ok(mozAppearanceCount >= 3, `Expected >=3 -moz-appearance:textfield rules in ${label}, found ${mozAppearanceCount}`);
    } else {
      assert.ok(dvhDeclCount >= 2, `Expected >=2 dvh rules in ${label}, found ${dvhDeclCount}`);
    }
  }

  // Descendant combinators before :is/:where/:not stay intact
  assert.ok(wpMinCss.includes('body.wp-admin :is(.kiln-admin,.kiln-portal)'));
  assert.ok(minCss.includes('.kiln-admin :is(a,button,summary,[tabindex]):focus-visible'));
  assert.ok(minCss.includes('.kiln-admin :not(pre)>code'));
  assert.ok(coreMinCss.includes('.kiln-admin :is(a,button,summary,[tabindex]):focus-visible'));
  assert.ok(coreMinCss.includes('.kiln-admin :not(pre)>code'));
  assert.ok(wpMinCss.includes('.wp-core-ui .kiln-admin :where(.kiln-btn)'));
});

test('fallback minifier path works deterministically when esbuild is bypassed', () => {
  const sampleCss = `
    /* block comment */
    .kiln-admin :is(a, button) {
      max-height: calc(100vh - 24px);
      max-height: calc(100dvh - 24px);
      -webkit-backdrop-filter: blur(8px);
      backdrop-filter: blur(8px);
      color: #ffffff !important;
    }
  `;
  const fbCss1 = minifyCss(sampleCss, { engine: 'fallback' });
  const fbCss2 = minifyCssFallback(sampleCss);
  assert.equal(fbCss1, fbCss2);
  assert.ok(fbCss1.includes('.kiln-admin :is(a,button)'));
  assert.ok(fbCss1.includes('max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px)'));
  assert.ok(fbCss1.includes('-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)'));
  assert.ok(!fbCss1.includes('block comment'));

  const sampleJs = `
    /*! banner */
    // line comment
    (function (window) {
      /* multi-line
         comment */
      const url = 'https://kilnui.r-66.cn/cli.tgz';
      const re = /foo\\/bar/i;
      window.__kilnFallbackTest = { url, ok: re.test('foo/bar') };
    })(window);
  `;
  const fbJs1 = minifyJs(sampleJs, { engine: 'fallback' });
  const fbJs2 = minifyJsFallback(sampleJs);
  assert.equal(fbJs1, fbJs2);
  assert.ok(!fbJs1.includes('line comment'));
  assert.ok(!fbJs1.includes('multi-line'));
  assert.ok(fbJs1.includes('https://kilnui.r-66.cn/cli.tgz'));

  const sandbox = { window: null };
  sandbox.window = sandbox;
  vm.runInNewContext(fbJs1, sandbox);
  assert.equal(sandbox.__kilnFallbackTest.url, 'https://kilnui.r-66.cn/cli.tgz');
  assert.equal(sandbox.__kilnFallbackTest.ok, true);

  // Fallback minifier also produces valid JS and slim core CSS on full build
  const rawFullJs = readDist('js/kiln-ui.js');
  const fallbackFull = minifyJs(rawFullJs, { engine: 'fallback' });
  assert.doesNotThrow(() => new vm.Script(fallbackFull));
  assert.equal(getMinifierEngine('fallback'), 'fallback');

  try {
    const fbResult = build({ minifier: 'fallback' });
    assert.equal(fbResult.engine, 'fallback');
    assert.ok(!Object.hasOwn(fbResult.manifest.assets, 'esm/kiln-ui-core.min.css'));
    const fbFullMinCss = readDist('css/kiln-ui.min.css');
    const fbCoreMinCss = readDist('esm/kiln-ui-core.min.css');
    assert.ok(fbCoreMinCss.startsWith(`${banner}\n`), 'fallback core CSS must start with license banner');
    assert.equal(fbCoreMinCss.indexOf(banner, banner.length), -1, 'fallback core CSS must not duplicate banner');
    assert.ok(fbCoreMinCss.length < fbFullMinCss.length - 20 * 1024);
    assert.ok(gzipKb(fbCoreMinCss) < gzipKb(fbFullMinCss) - 3.5);
    assert.doesNotMatch(fbCoreMinCss, /\.kiln-ai-stage(?![-_])/);
    assert.ok(!fbCoreMinCss.includes('.kiln-watermark-layer'));
    assert.ok(!fbCoreMinCss.includes('.kiln-phone__bezel'));
    assert.ok(fbCoreMinCss.includes('.kiln-admin'));
    assert.ok(fbCoreMinCss.includes('.kiln-date-picker'));
    assert.ok(fbCoreMinCss.includes('.kiln-tree'));
    assert.ok(fbCoreMinCss.includes('.kiln-admin :is(a,button,summary,[tabindex]):focus-visible'));
    const fbCompat = assertCssCompatInvariants('fallback kiln-ui-core.min.css', fbCoreMinCss);
    assert.ok(fbCompat.dvhDeclCount >= 20);
    assert.ok(fbCompat.backdropDeclCount >= 10);
    assert.ok(fbCompat.mozAppearanceCount >= 3);
  } finally {
    build({ minifier: 'esbuild' });
  }
});
