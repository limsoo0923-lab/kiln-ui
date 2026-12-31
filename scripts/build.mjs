#!/usr/bin/env node
/**
 * Kiln UI builder.
 * Bundles modular src/css, src/js, and src/icons into dist/.
 * Uses dev-only esbuild when installed, with an automatic zero-dependency fallback.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { buildDocs } from './build-docs.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

const banner = `/*! Kiln UI v${pkg.version} | Web and WordPress Admin UI */`;
const OPTIONAL_JS_FILES = new Set([
  '17-ai-stage.js',
  '18-ai-stream.js',
  '19-watermark.js',
  '20-countup.js',
]);
const OPTIONAL_CSS_FILES = new Set([
  '11c-preview-frame.css',
  '11e-other.css',
]);
const CORE_NAMED_EXPORTS = [
  'version',
  'buildId',
  'configure',
  'getI18n',
  'init',
  'destroy',
  'syncTheme',
  'toast',
  'modal',
  'drawer',
  'command',
  'loading',
  'popconfirm',
  'confirm',
  'prompt',
  'lightbox',
  'copy',
  'aiField',
  'forms',
];
const FULL_NAMED_EXPORTS = [
  ...CORE_NAMED_EXPORTS.slice(0, 12),
  'aiStage',
  'aiStream',
  'watermark',
  'countUp',
  ...CORE_NAMED_EXPORTS.slice(12),
];

function listFiles(dir, ext) {
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(ext))
    .sort((a, b) => a.localeCompare(b, 'en'));
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

let cachedEsbuild;

function loadEsbuild() {
  if (cachedEsbuild !== undefined) return cachedEsbuild;
  try {
    const req = createRequire(import.meta.url);
    const mod = req('esbuild');
    cachedEsbuild = typeof mod?.transformSync === 'function' ? mod : null;
  } catch {
    cachedEsbuild = null;
  }
  return cachedEsbuild;
}

export function getMinifierEngine(preferred = process.env.KILN_MINIFIER || 'auto') {
  if (preferred === 'fallback') return 'fallback';
  const esb = loadEsbuild();
  if (preferred === 'esbuild' && !esb) {
    throw new Error('Requested esbuild minifier, but devDependency "esbuild" is not installed.');
  }
  return esb ? 'esbuild' : 'fallback';
}

export function minifyCssFallback(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,>~])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .replace(/\s*!\s*important/g, '!important')
    .trim();
}

export function minifyCss(css, { engine = getMinifierEngine() } = {}) {
  if (engine === 'esbuild') {
    const esb = loadEsbuild();
    if (esb) {
      return esb.transformSync(css, {
        loader: 'css',
        minify: true,
        legalComments: 'none',
      }).code.trim();
    }
  }
  return minifyCssFallback(css);
}

export function minifyJsFallback(js) {
  // Safe conservative fallback minifier: strips comments and excess blank lines/indentation
  // without breaking template literals, URLs, or regexes.
  const lines = js.split('\n');
  const out = [];
  let inBlockComment = false;
  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) continue;
    if (inBlockComment) {
      const endIdx = line.indexOf('*/');
      if (endIdx !== -1) {
        inBlockComment = false;
        line = line.slice(endIdx + 2).trim();
        if (!line) continue;
      } else {
        continue;
      }
    }
    if (line.startsWith('/*')) {
      const endIdx = line.indexOf('*/');
      if (endIdx !== -1) {
        line = line.slice(endIdx + 2).trim();
        if (!line) continue;
      } else {
        inBlockComment = true;
        continue;
      }
    }
    if (line.startsWith('//')) continue;
    out.push(line);
  }
  return out.join('\n');
}

export function minifyJs(js, { engine = getMinifierEngine(), target = 'es2020' } = {}) {
  if (engine === 'esbuild') {
    const esb = loadEsbuild();
    if (esb) {
      return esb.transformSync(js, {
        loader: 'js',
        minify: true,
        legalComments: 'none',
        target,
      }).code.trim();
    }
  }
  return minifyJsFallback(js);
}

function formatSize(buf) {
  const kb = (buf.length / 1024).toFixed(2);
  const gz = (zlib.gzipSync(buf).length / 1024).toFixed(2);
  return `${kb} KB (gzip ${gz} KB)`;
}

export function build(options = {}) {
  const engine = getMinifierEngine(options.minifier);
  const minOpts = { engine };
  const cssDir = path.join(srcDir, 'css');
  const jsDir = path.join(srcDir, 'js');
  const iconsDir = path.join(srcDir, 'icons');

  ensureDir(path.join(distDir, 'css'));
  ensureDir(path.join(distDir, 'js'));
  ensureDir(path.join(distDir, 'icons'));

  // 1. Bundle CSS
  const wpCssName = '12-wp-compat.css';
  const cssFiles = listFiles(cssDir, '.css').filter((name) => name !== wpCssName);
  const wpCss = banner + '\n' + fs.readFileSync(path.join(cssDir, wpCssName), 'utf8');
  const wpCssMinBody = minifyCss(wpCss, minOpts);
  const wpCssMin = `${banner}\n${wpCssMinBody}\n`;
  const wpJsRaw = fs.readFileSync(path.join(srcDir, 'hosts/wp.js'), 'utf8');
  const wpJs = banner + '\n' + wpJsRaw;
  const wpJsMinBody = minifyJs(wpJsRaw, minOpts);
  const wpJsMin = `${banner}\n${wpJsMinBody}\n`;
  fs.writeFileSync(path.join(distDir, 'css/kiln-ui-wp.css'), wpCss);
  fs.writeFileSync(path.join(distDir, 'css/kiln-ui-wp.min.css'), wpCssMin);
  fs.writeFileSync(path.join(distDir, 'js/kiln-ui-wp.js'), wpJs);
  fs.writeFileSync(path.join(distDir, 'js/kiln-ui-wp.min.js'), wpJsMin);
  const toCssBundle = (files) => [
    banner,
    '',
    ...files.map((file) => {
      const content = fs.readFileSync(path.join(cssDir, file), 'utf8').trim();
      return `/* === ${file} === */\n${content}\n`;
    }),
  ].join('\n');
  const cssBundle = toCssBundle(cssFiles);
  const coreCssFiles = cssFiles.filter((file) => !OPTIONAL_CSS_FILES.has(file));
  const coreCssBundle = toCssBundle(coreCssFiles);

  const cssMin = `${banner}\n${minifyCss(cssBundle, minOpts)}\n`;
  fs.writeFileSync(path.join(distDir, 'css', 'kiln-ui.css'), cssBundle, 'utf8');
  fs.writeFileSync(path.join(distDir, 'css', 'kiln-ui.min.css'), cssMin, 'utf8');

  // 2. Bundle JS
  const toJsParts = (files) => files.map((file) => {
    const content = fs.readFileSync(path.join(jsDir, file), 'utf8').trim();
    return `  /* === ${file} === */\n${content
      .split('\n')
      .map((line) => (line ? `  ${line}` : ''))
      .join('\n')}`;
  });
  const jsFiles = listFiles(jsDir, '.js');
  const coreJsFiles = jsFiles.filter((file) => !OPTIONAL_JS_FILES.has(file));
  const jsParts = toJsParts(jsFiles);
  const coreJsParts = toJsParts(coreJsFiles);

  const createIifeTemplate = (parts, returnOnGuard = false) => [
    banner,
    `(function (window, document) {`,
    `  'use strict';`,
    `  const KILN_BUILD = '__KILN_BUILD__';`,
    `  if (window.KilnUI?.__kilnLoaded) {`,
    `    if (window.KilnUI.buildId !== KILN_BUILD) console.error('[KilnUI] Conflicting build', document.currentScript?.src, window.KilnUI.version);`,
    returnOnGuard ? `    return window.KilnUI;` : `    return;`,
    `  }`,
    `  const KILN_UI_VERSION = ${JSON.stringify(pkg.version)};`,
    '',
    ...parts,
    returnOnGuard ? `  return window.KilnUI;` : '',
    `})(window, document);`,
    '',
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');

  const createEsmModule = (parts, namedExports, buildIdValue) => {
    const body = parts.join('\n\n');
    const bootRaw = [
      `function __kilnBoot(window, document, KILN_UI_VERSION, KILN_BUILD) {`,
      `  'use strict';`,
      `  if (window.KilnUI?.__kilnLoaded) {`,
      `    if (window.KilnUI.buildId !== KILN_BUILD) console.error('[KilnUI] Conflicting build', document.currentScript?.src, window.KilnUI.version);`,
      `    return window.KilnUI;`,
      `  }`,
      '',
      body,
      `  return window.KilnUI;`,
      `}`,
    ].join('\n');
    const bootMin = minifyJs(bootRaw, minOpts);
    const exportNames = namedExports.join(',');
    const entry = [
      `const KILN_UI_VERSION=${JSON.stringify(pkg.version)},KILN_BUILD=${JSON.stringify(buildIdValue)};`,
      `const KilnUI=typeof window!=='undefined'&&typeof document!=='undefined'?__kilnBoot(window,document,KILN_UI_VERSION,KILN_BUILD):{__kilnLoaded:false,version:KILN_UI_VERSION,buildId:KILN_BUILD,configure(){return this;},getI18n(){return{};},init(){},destroy(){},syncTheme(){}};`,
      `export default KilnUI;`,
      `export const {${exportNames}} = KilnUI;`,
    ].join('\n');
    return `${banner}\n${bootMin}\n${entry}\n`;
  };

  const digest = (value) => createHash('sha256').update(value).digest('hex');
  const jsTemplate = [
    banner,
    `(function (window, document) {`,
    `  'use strict';`,
    `  const KILN_BUILD = '__KILN_BUILD__';`,
    `  if (window.KilnUI?.__kilnLoaded) {`,
    `    if (window.KilnUI.buildId !== KILN_BUILD) console.error('[KilnUI] Conflicting build', document.currentScript?.src, window.KilnUI.version);`,
    `    return;`,
    `  }`,
    `  const KILN_UI_VERSION = ${JSON.stringify(pkg.version)};`,
    '',
    ...jsParts,
    `})(window, document);`,
    '',
  ].join('\n');

  // Hash the final templates before embedding the ID to avoid a circular digest.
  const brandsSvgPath = path.join(iconsDir, 'kiln-brands.svg');
  const buildId = digest(JSON.stringify([
    cssBundle, cssMin, wpCss, wpCssMinBody, wpJs, wpJsMinBody,
    jsTemplate, minifyJs(jsTemplate, minOpts), fs.readFileSync(path.join(iconsDir, 'kiln-ui.svg'), 'utf8'),
    fs.existsSync(brandsSvgPath) ? fs.readFileSync(brandsSvgPath, 'utf8') : '',
  ]));
  const jsBundle = jsTemplate.replace('__KILN_BUILD__', buildId);
  const jsMin = `${banner}\n${minifyJs(jsBundle, minOpts)}\n`;
  fs.writeFileSync(path.join(distDir, 'js', 'kiln-ui.js'), jsBundle, 'utf8');
  fs.writeFileSync(path.join(distDir, 'js', 'kiln-ui.min.js'), jsMin, 'utf8');

  // 2b. Bundle ESM & slim Core artifacts in dist/esm/ (kept outside manifest.json so WP installs stay lean)
  ensureDir(path.join(distDir, 'esm'));
  const esmFull = createEsmModule(jsParts, FULL_NAMED_EXPORTS, buildId);
  const esmCore = createEsmModule(coreJsParts, CORE_NAMED_EXPORTS, buildId);
  const coreIife = createIifeTemplate(coreJsParts, false).replace('__KILN_BUILD__', buildId);
  const coreMin = `${banner}\n${minifyJs(coreIife, minOpts)}\n`;
  const coreCssMin = `${banner}\n${minifyCss(coreCssBundle, minOpts)}\n`;
  fs.writeFileSync(path.join(distDir, 'esm', 'kiln-ui.mjs'), esmFull, 'utf8');
  fs.writeFileSync(path.join(distDir, 'esm', 'kiln-ui-core.mjs'), esmCore, 'utf8');
  fs.writeFileSync(path.join(distDir, 'esm', 'kiln-ui-core.min.js'), coreMin, 'utf8');
  fs.writeFileSync(path.join(distDir, 'esm', 'kiln-ui-core.min.css'), coreCssMin, 'utf8');

  // 3. Copy icons
  for (const file of fs.readdirSync(iconsDir)) {
    if (file.startsWith('.')) continue;
    fs.copyFileSync(path.join(iconsDir, file), path.join(distDir, 'icons', file));
  }

  const assets = {};
  for (const dir of ['css', 'js', 'icons']) {
    for (const file of fs.readdirSync(path.join(distDir, dir)).sort()) {
      if (file.startsWith('.')) continue;
      const name = `${dir}/${file}`;
      assets[name] = digest(fs.readFileSync(path.join(distDir, name)));
    }
  }
  const manifest = { version: pkg.version, buildId, assets };
  fs.writeFileSync(path.join(distDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  console.log(`Kiln UI v${pkg.version} built successfully (minifier: ${engine}):`);
  console.log(`  dist/css/kiln-ui.css          ${formatSize(Buffer.from(cssBundle))}`);
  console.log(`  dist/css/kiln-ui.min.css      ${formatSize(Buffer.from(cssMin))}`);
  console.log(`  dist/css/kiln-ui-wp.css       ${formatSize(Buffer.from(wpCss))}`);
  console.log(`  dist/css/kiln-ui-wp.min.css   ${formatSize(Buffer.from(wpCssMin))}`);
  console.log(`  dist/js/kiln-ui.js            ${formatSize(Buffer.from(jsBundle))}`);
  console.log(`  dist/js/kiln-ui.min.js        ${formatSize(Buffer.from(jsMin))}`);
  console.log(`  dist/js/kiln-ui-wp.js         ${formatSize(Buffer.from(wpJs))}`);
  console.log(`  dist/js/kiln-ui-wp.min.js     ${formatSize(Buffer.from(wpJsMin))}`);
  console.log(`  dist/esm/kiln-ui.mjs          ${formatSize(Buffer.from(esmFull))}`);
  console.log(`  dist/esm/kiln-ui-core.mjs     ${formatSize(Buffer.from(esmCore))}`);
  console.log(`  dist/esm/kiln-ui-core.min.js  ${formatSize(Buffer.from(coreMin))}`);
  console.log(`  dist/esm/kiln-ui-core.min.css ${formatSize(Buffer.from(coreCssMin))}`);
  console.log(`  dist/icons/kiln-ui.svg        ${formatSize(fs.readFileSync(path.join(distDir, 'icons', 'kiln-ui.svg')))}`);
  if (fs.existsSync(path.join(distDir, 'icons', 'kiln-brands.svg'))) {
    console.log(`  dist/icons/kiln-brands.svg    ${formatSize(fs.readFileSync(path.join(distDir, 'icons', 'kiln-brands.svg')))}`);
  }

  // 4. Compile bilingual docs (index.html, zh/index.html, docs.html, zh/docs.html)
  if (fs.existsSync(path.join(rootDir, 'docs/src/index.tpl.html')) && fs.existsSync(path.join(rootDir, 'docs/src/docs.tpl.html'))) {
    buildDocs();
  }

  return { engine, manifest };
}

function isMainEntry(metaUrl) {
  if (!process.argv[1]) return false;
  const selfPath = fileURLToPath(metaUrl);
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(selfPath);
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(selfPath);
  }
}

const isCli = isMainEntry(import.meta.url);
if (isCli) {
  build();
  if (process.argv.includes('--watch')) {
    console.log('Watching src/ for changes...');
    let timer = null;
    fs.watch(srcDir, { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          build();
        } catch (err) {
          console.error('Build failed:', err);
        }
      }, 120);
    });
  }
}
