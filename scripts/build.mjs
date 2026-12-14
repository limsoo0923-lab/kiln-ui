#!/usr/bin/env node
/**
 * Kiln UI zero-dependency builder.
 * Bundles modular src/css, src/js, and src/icons into dist/.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

const banner = `/*! Kiln UI v${pkg.version} | Lightweight WordPress Admin UI Library */`;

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
  const cssFiles = listFiles(cssDir, '.css');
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
  const jsFiles = listFiles(jsDir, '.js');
  const jsParts = jsFiles.map((file) => {
    const content = fs.readFileSync(path.join(jsDir, file), 'utf8').trim();
    return `  /* === ${file} === */\n${content
      .split('\n')
      .map((line) => (line ? `  ${line}` : ''))
      .join('\n')}`;
  });

  const jsBundle = [
    banner,
    `(function (window, document) {`,
    `  'use strict';`,
    `  if (window.KilnUI && window.KilnUI.__kilnLoaded) return;`,
    `  const KILN_UI_VERSION = ${JSON.stringify(pkg.version)};`,
    '',
    ...jsParts,
    `})(window, document);`,
    '',
  ].join('\n');

  const jsMin = `${banner}\n${minifyJs(jsBundle)}\n`;
  fs.writeFileSync(path.join(distDir, 'js', 'kiln-ui.js'), jsBundle, 'utf8');
  fs.writeFileSync(path.join(distDir, 'js', 'kiln-ui.min.js'), jsMin, 'utf8');

  // 3. Copy icons
  for (const file of fs.readdirSync(iconsDir)) {
    if (file.startsWith('.')) continue;
    fs.copyFileSync(path.join(iconsDir, file), path.join(distDir, 'icons', file));
  }

  console.log(`Kiln UI v${pkg.version} built successfully:`);
  console.log(`  dist/css/kiln-ui.css     ${formatSize(Buffer.from(cssBundle))}`);
  console.log(`  dist/css/kiln-ui.min.css ${formatSize(Buffer.from(cssMin))}`);
  console.log(`  dist/js/kiln-ui.js       ${formatSize(Buffer.from(jsBundle))}`);
  console.log(`  dist/js/kiln-ui.min.js   ${formatSize(Buffer.from(jsMin))}`);
  console.log(`  dist/icons/kiln-ui.svg   ${formatSize(fs.readFileSync(path.join(distDir, 'icons', 'kiln-ui.svg')))}`);
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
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
