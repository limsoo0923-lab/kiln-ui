#!/usr/bin/env node
/**
 * Kiln UI zero-dependency builder.
 * Bundles modular src/css, src/js, and src/icons into dist/.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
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

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,>~])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .replace(/\s*!\s*important/g, '!important')
    .trim();
}

function minifyJs(js) {
  // Safe conservative minifier: strips full-line comments and excess blank lines/indentation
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
      if (line.startsWith('/*!')) {
        out.push(line);
        continue;
      }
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

function formatSize(buf) {
  const kb = (buf.length / 1024).toFixed(2);
  const gz = (zlib.gzipSync(buf).length / 1024).toFixed(2);
  return `${kb} KB (gzip ${gz} KB)`;
}

export function build() {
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
  const wpJs = banner + '\n' + fs.readFileSync(path.join(srcDir, 'hosts/wp.js'), 'utf8');
  fs.writeFileSync(path.join(distDir, 'css/kiln-ui-wp.css'), wpCss);
  fs.writeFileSync(path.join(distDir, 'css/kiln-ui-wp.min.css'), banner + '\n' + minifyCss(wpCss) + '\n');
  fs.writeFileSync(path.join(distDir, 'js/kiln-ui-wp.js'), wpJs);
  fs.writeFileSync(path.join(distDir, 'js/kiln-ui-wp.min.js'), minifyJs(wpJs) + '\n');
  const cssBundle = [
    banner,
    '',
    ...cssFiles.map((file) => {
      const content = fs.readFileSync(path.join(cssDir, file), 'utf8').trim();
      return `/* === ${file} === */\n${content}\n`;
    }),
  ].join('\n');

  const cssMin = `${banner}\n${minifyCss(cssBundle)}\n`;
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
    const destructured = namedExports.join(',\n  ');
    const raw = [
      banner,
      `const KILN_UI_VERSION = ${JSON.stringify(pkg.version)};`,
      `const KILN_BUILD = ${JSON.stringify(buildIdValue)};`,
      `const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';`,
      `const KilnUI = hasDom ? (function (window, document) {`,
      `  'use strict';`,
      `  if (window.KilnUI?.__kilnLoaded) {`,
      `    if (window.KilnUI.buildId !== KILN_BUILD) console.error('[KilnUI] Conflicting build', document.currentScript?.src, window.KilnUI.version);`,
      `    return window.KilnUI;`,
      `  }`,
      '',
      body,
      `  return window.KilnUI;`,
      `})(window, document) : {`,
      `  __kilnLoaded: false,`,
      `  version: KILN_UI_VERSION,`,
      `  buildId: KILN_BUILD,`,
      `  configure() { return this; },`,
      `  getI18n() { return {}; },`,
      `  init() {},`,
      `  destroy() {},`,
      `  syncTheme() {},`,
      `};`,
      `export default KilnUI;`,
      `export const {`,
      `  ${destructured},`,
      `} = KilnUI;`,
      '',
    ].join('\n');
    return `${banner}\n${minifyJs(raw)}\n`;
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
    cssBundle, cssMin, wpCss, minifyCss(wpCss), wpJs, minifyJs(wpJs),
    jsTemplate, minifyJs(jsTemplate), fs.readFileSync(path.join(iconsDir, 'kiln-ui.svg'), 'utf8'),
    fs.existsSync(brandsSvgPath) ? fs.readFileSync(brandsSvgPath, 'utf8') : '',
  ]));
  const jsBundle = jsTemplate.replace('__KILN_BUILD__', buildId);
  const jsMin = `${banner}\n${minifyJs(jsBundle)}\n`;
  fs.writeFileSync(path.join(distDir, 'js', 'kiln-ui.js'), jsBundle, 'utf8');
  fs.writeFileSync(path.join(distDir, 'js', 'kiln-ui.min.js'), jsMin, 'utf8');

  // 2b. Bundle ESM & slim Core artifacts in dist/esm/ (kept outside manifest.json so WP installs stay lean)
  ensureDir(path.join(distDir, 'esm'));
  const esmFull = createEsmModule(jsParts, FULL_NAMED_EXPORTS, buildId);
  const esmCore = createEsmModule(coreJsParts, CORE_NAMED_EXPORTS, buildId);
  const coreIife = createIifeTemplate(coreJsParts, false).replace('__KILN_BUILD__', buildId);
  const coreMin = `${banner}\n${minifyJs(coreIife)}\n`;
  fs.writeFileSync(path.join(distDir, 'esm', 'kiln-ui.mjs'), esmFull, 'utf8');
  fs.writeFileSync(path.join(distDir, 'esm', 'kiln-ui-core.mjs'), esmCore, 'utf8');
  fs.writeFileSync(path.join(distDir, 'esm', 'kiln-ui-core.min.js'), coreMin, 'utf8');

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

  console.log(`Kiln UI v${pkg.version} built successfully:`);
  console.log(`  dist/css/kiln-ui.css     ${formatSize(Buffer.from(cssBundle))}`);
  console.log(`  dist/css/kiln-ui.min.css ${formatSize(Buffer.from(cssMin))}`);
  console.log(`  dist/js/kiln-ui.js       ${formatSize(Buffer.from(jsBundle))}`);
  console.log(`  dist/js/kiln-ui.min.js        ${formatSize(Buffer.from(jsMin))}`);
  console.log(`  dist/esm/kiln-ui.mjs          ${formatSize(Buffer.from(esmFull))}`);
  console.log(`  dist/esm/kiln-ui-core.mjs     ${formatSize(Buffer.from(esmCore))}`);
  console.log(`  dist/esm/kiln-ui-core.min.js  ${formatSize(Buffer.from(coreMin))}`);
  console.log(`  dist/icons/kiln-ui.svg   ${formatSize(fs.readFileSync(path.join(distDir, 'icons', 'kiln-ui.svg')))}`);
  if (fs.existsSync(path.join(distDir, 'icons', 'kiln-brands.svg'))) {
    console.log(`  dist/icons/kiln-brands.svg ${formatSize(fs.readFileSync(path.join(distDir, 'icons', 'kiln-brands.svg')))}`);
  }

  // 4. Compile bilingual docs (index.html, zh/index.html, docs.html, zh/docs.html)
  if (fs.existsSync(path.join(rootDir, 'docs/src/index.tpl.html')) && fs.existsSync(path.join(rootDir, 'docs/src/docs.tpl.html'))) {
    buildDocs();
  }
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
