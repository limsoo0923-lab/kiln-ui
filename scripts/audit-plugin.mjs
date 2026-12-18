#!/usr/bin/env node
/**
 * Kiln UI static compliance auditor for WordPress plugins.
 * Zero-dependency CLI & library to catch common AI violations before delivery:
 * - Invented .kiln-* class names not present in dist/css/kiln-ui.css
 * - SVG icon references outside the 49-icon dist/icons/kiln-ui.svg whitelist
 * - Native alert() / confirm() / prompt() calls
 * - High-specificity `.kiln-admin a` overrides in plugin CSS
 * - <button> missing explicit type="..."
 * - Inline style="..." used for layout/spacing/typography instead of .kiln-* classes
 * - Bloated custom CSS (> 30 non-token lines), hardcoded colors, or .5px font sizes
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'vendor',
  'dist',
  'build',
  '.cache',
  '.next',
]);

const KILN_ASSET_NAMES = new Set([
  'kiln-ui.css',
  'kiln-ui.min.css',
  'kiln-ui.js',
  'kiln-ui.min.js',
  'kiln-ui.svg',
  'kiln-ui-wp.css',
  'kiln-ui-wp.min.css',
  'kiln-ui-wp.js',
  'kiln-ui-wp.min.js',
]);

const SCAN_EXTS = new Set(['.php', '.html', '.htm', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.css']);
const MARKUP_EXTS = new Set(['.php', '.html', '.htm']);
const SCRIPT_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx']);

export function loadKilnRegistry(kilnRoot = rootDir) {
  const cssPath = path.join(kilnRoot, 'dist/css/kiln-ui.css');
  const jsPath = path.join(kilnRoot, 'dist/js/kiln-ui.js');
  const svgPath = path.join(kilnRoot, 'dist/icons/kiln-ui.svg');

  if (!fs.existsSync(cssPath) || !fs.existsSync(svgPath)) {
    throw new Error('Kiln UI dist artifacts not found. Run `npm run build` in kiln-ui first.');
  }

  const adapter = path.join(kilnRoot, 'dist/css/kiln-ui-wp.css');
  const css = fs.readFileSync(cssPath, 'utf8') + (fs.existsSync(adapter) ? fs.readFileSync(adapter, 'utf8') : '');
  const js = fs.existsSync(jsPath) ? fs.readFileSync(jsPath, 'utf8') : '';
  const svg = fs.readFileSync(svgPath, 'utf8');

  const validClasses = new Set();
  for (const m of css.matchAll(/\.(kiln-[a-z0-9_-]+)/g)) {
    validClasses.add(m[1]);
  }
  for (const m of js.matchAll(/['"`](kiln-[a-z0-9_-]+)['"`]/g)) {
    validClasses.add(m[1]);
  }

  const validIcons = new Set();
  for (const m of svg.matchAll(/<symbol\b[^>]*\bid="([a-z0-9-]+)"/g)) {
    validIcons.add(m[1]);
  }

  return { validClasses, validIcons };
}

function lineNumberAt(content, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (content.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function collectFiles(targetPath) {
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) return [targetPath];

  const results = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        walk(path.join(dir, entry.name));
        continue;
      }
      if (!entry.isFile()) continue;
      if (KILN_ASSET_NAMES.has(entry.name)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!SCAN_EXTS.has(ext)) continue;
      results.push(path.join(dir, entry.name));
    }
  }
  walk(targetPath);
  return results.sort((a, b) => a.localeCompare(b, 'en'));
}

function stripJsComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:\\])\/\/[^\n]*/g, (m, prefix) => prefix + ' '.repeat(m.length - prefix.length));
}

function auditFile(filePath, relPath, registry, findings) {
  const content = fs.readFileSync(filePath, 'utf8');
  const ext = path.extname(filePath).toLowerCase();

  const push = (severity, rule, line, message) => {
    findings.push({ severity, rule, file: relPath, line, message });
  };

  // 1. Unknown SVG icon references (all file types)
  for (const m of content.matchAll(/kiln-ui\.svg#([a-z0-9-]+)(?=["'`\s>])/gi)) {
    const iconName = m[1];
    if (!registry.validIcons.has(iconName)) {
      push(
        'error',
        'unknown-kiln-icon',
        lineNumberAt(content, m.index),
        `图标 "#${iconName}" 不在 Kiln UI 49 个内置图标白名单中`
      );
    }
  }

  // 2. Invented .kiln-* class names
  if (MARKUP_EXTS.has(ext)) {
    for (const m of content.matchAll(/\bclass\s*=\s*(["'])([\s\S]*?)\1/g)) {
      const classAttr = m[2];
      const baseIndex = m.index;
      // Ignore dynamic PHP / JS interpolation fragments attached directly to a class token
      const cleaned = classAttr
        .replace(/<\?[\s\S]*?\?>/g, ' __DYN__ ')
        .replace(/\$\{[\s\S]*?\}/g, ' __DYN__ ');
      for (const token of cleaned.split(/\s+/)) {
        if (!token.startsWith('kiln-')) continue;
        if (token.includes('__DYN__') || token.endsWith('-') || token.endsWith('_')) continue;
        if (!/^kiln-[a-z0-9_-]+$/.test(token)) continue;
        if (!registry.validClasses.has(token)) {
          push(
            'error',
            'unknown-kiln-class',
            lineNumberAt(content, baseIndex),
            `类名 ".${token}" 不存在于 Kiln UI 中，请核对 docs/SPEC.md`
          );
        }
      }
    }
  } else if (ext === '.css') {
    const strippedCss = content.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    for (const m of strippedCss.matchAll(/\.(kiln-[a-z0-9_-]+)/g)) {
      const cls = m[1];
      if (!registry.validClasses.has(cls)) {
        push(
          'error',
          'unknown-kiln-class',
          lineNumberAt(strippedCss, m.index),
          `CSS 选择器 ".${cls}" 不存在于 Kiln UI 中，请核对 docs/SPEC.md`
        );
      }
    }
  }

  // 3. Markup checks: <button> missing type & inline layout styles
  if (MARKUP_EXTS.has(ext)) {
    for (const m of content.matchAll(/<button\b([^>]*)>/gi)) {
      const attrs = m[1];
      if (!/\btype\s*=/i.test(attrs)) {
        push(
          'warn',
          'missing-button-type',
          lineNumberAt(content, m.index),
          '<button> 缺少显式 type 属性（非提交按钮必须写 type="button"）'
        );
      }
    }

    const forbiddenInlineStyle = /(?:^|;)\s*(margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|gap|row-gap|column-gap|font-size|font-weight|border-radius|box-shadow|color)\s*:|(?:^|;)\s*display\s*:\s*(?:flex|inline-flex|grid|inline-grid)\b/i;
    for (const m of content.matchAll(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/gi)) {
      const styleVal = m[2];
      if (forbiddenInlineStyle.test(styleVal)) {
        push(
          'warn',
          'inline-layout-style',
          lineNumberAt(content, m.index),
          `检测到内联样式拼布局/视觉（style="${styleVal.slice(0, 60).trim()}"），请改用 .kiln-stack/.kiln-cluster/.kiln-text-* 等内置类`
        );
      }
    }

    // Nested double-padding checks: padded card body directly wrapping flush-intended blocks
    for (const m of content.matchAll(/<[a-z]+\b[^>]*\bclass\s*=\s*(["'])([^"']*\bkiln-card__body\b[^"']*)\1[^>]*>\s*<[a-z]+\b[^>]*\bclass\s*=\s*(["'])[^"']*\b(kiln-filter-bar|kiln-table-wrap|kiln-card-list)\b[^"']*\3/gi)) {
      if (/\bkiln-card__body--flush\b/.test(m[2])) continue;
      push(
        'warn',
        'nested-card-padding',
        lineNumberAt(content, m.index),
        `".kiln-card__body" 直接包裹 ".${m[4]}" 会产生多余 20px 嵌套白边，请改用 ".kiln-card__body.kiln-card__body--flush"`
      );
    }

    // Nested card inside drawer body (20px drawer padding + 20px card padding)
    for (const m of content.matchAll(/<[a-z]+\b[^>]*\bclass\s*=\s*(["'])[^"']*\bkiln-drawer__body\b[^"']*\1[^>]*>\s*<[a-z]+\b[^>]*\bclass\s*=\s*(["'])[^"']*\bkiln-card\b[^"']*\2/gi)) {
      push(
        'warn',
        'nested-drawer-card',
        lineNumberAt(content, m.index),
        '".kiln-drawer__body" 内直接嵌套 ".kiln-card" 会导致双层留白与空间缩水，请改用 ".kiln-section" + ".kiln-summary-grid"'
      );
    }
  }

  // 4. Native alert / confirm / prompt calls in scripts or inline <script>
  const jsSegments = [];
  if (SCRIPT_EXTS.has(ext)) {
    jsSegments.push({ code: content, offset: 0 });
  } else if (MARKUP_EXTS.has(ext)) {
    for (const m of content.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
      jsSegments.push({ code: m[1], offset: m.index + m[0].indexOf(m[1]) });
    }
  }
  for (const seg of jsSegments) {
    const cleanJs = stripJsComments(seg.code);
    for (const m of cleanJs.matchAll(/(?:window\.)?(?<![.\w$])(alert|confirm|prompt)\s*\(/g)) {
      const fnName = m[1];
      const before = cleanJs.slice(Math.max(0, m.index - 16), m.index);
      if (/\bfunction\s+$/.test(before)) continue;
      push(
        'error',
        'native-dialog',
        lineNumberAt(content, seg.offset + m.index),
        `禁止使用原生 ${fnName}()，请改用 KilnUI.confirm() 或 KilnUI.toast.show()`
      );
    }
  }

  // 5. Plugin custom CSS checks
  if (ext === '.css') {
    const cleanCss = content.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

    // High-specificity .kiln-admin a rule outside :where(...)
    for (const m of cleanCss.matchAll(/(^|[},])\s*([^{},]*\.kiln-admin\s+a(?:\b|:)[^,{]*)(?=[,{])/gm)) {
      const selector = m[2].trim();
      if (/:where\([^)]*\.kiln-admin\s+a/.test(selector)) continue;
      push(
        'error',
        'unsafe-kiln-link-override',
        lineNumberAt(cleanCss, m.index),
        `禁止写高优先级 "${selector}" 规则（会破坏 .kiln-btn--primary 链接文字颜色），请改用 :where(.kiln-admin a)`
      );
    }

    // Sub-pixel .5px font sizes
    for (const m of cleanCss.matchAll(/font-size\s*:\s*([0-9]+\.5px)/gi)) {
      push(
        'warn',
        'subpixel-font-size',
        lineNumberAt(cleanCss, m.index),
        `检测到半像素字号 "${m[1]}"，Kiln UI 仅使用整数字号 Token（12/13/14/16/18/24px）`
      );
    }

    // Count non-token CSS lines & check hardcoded colors outside --kiln-* custom property declarations
    let nonTokenRuleLines = 0;
    const lines = cleanCss.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      if (!line) continue;
      const isKilnVarDecl = /^--kiln-[a-z0-9_-]+\s*:/.test(line);
      if (!isKilnVarDecl && line !== '{' && line !== '}' && !line.startsWith('@')) {
        nonTokenRuleLines += 1;
      }
      if (!isKilnVarDecl && /:\s*[^;]*(?:#[0-9a-f]{3,8}\b|rgba?\s*\()/i.test(line)) {
        push(
          'warn',
          'hardcoded-color',
          i + 1,
          `检测到硬编码色值（${line.slice(0, 60)}），请复用 --kiln-* 视觉 Token`
        );
      }
    }

    if (nonTokenRuleLines > 30) {
      push(
        'warn',
        'custom-css-bloat',
        1,
        `自定义 CSS 有效行数约 ${nonTokenRuleLines} 行（超过 30 行阈值），请复查是否重复造了 Kiln 已有组件或布局类`
      );
    }
  }
}

export function auditPlugin(targetPath, options = {}) {
  const resolvedTarget = path.resolve(targetPath);
  if (!fs.existsSync(resolvedTarget)) {
    throw new Error(`Target path does not exist: ${resolvedTarget}`);
  }
  const registry = loadKilnRegistry(options.kilnRoot || rootDir);
  if (Array.isArray(options.allowClasses)) {
    for (const cls of options.allowClasses) {
      if (cls) registry.validClasses.add(cls);
    }
  }
  const files = collectFiles(resolvedTarget);
  const baseDir = fs.statSync(resolvedTarget).isDirectory()
    ? resolvedTarget
    : path.dirname(resolvedTarget);

  const findings = [];
  for (const file of files) {
    const relPath = path.relative(baseDir, file) || path.basename(file);
    auditFile(file, relPath, registry, findings);
  }

  const errors = findings.filter((f) => f.severity === 'error');
  const warnings = findings.filter((f) => f.severity === 'warn');

  return {
    target: resolvedTarget,
    scannedFiles: files.length,
    errors,
    warnings,
    findings,
  };
}

function runCli() {
  const args = process.argv.slice(2);
  let strict = false;
  let json = false;
  let target = null;
  const allowClasses = [];

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--strict') strict = true;
    else if (arg === '--json') json = true;
    else if (arg === '--allow-class' && args[i + 1]) {
      allowClasses.push(args[i + 1]);
      i += 1;
    } else if (arg === '-h' || arg === '--help') {
      console.log('Usage: node scripts/audit-plugin.mjs <plugin-dir-or-file> [--strict] [--json] [--allow-class <name>]');
      process.exit(0);
    } else if (!target) {
      target = arg;
    }
  }

  if (!target) {
    console.error('Usage: node scripts/audit-plugin.mjs <plugin-dir-or-file> [--strict] [--json] [--allow-class <name>]');
    process.exit(2);
  }

  const report = auditPlugin(target, { allowClasses });

  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Kiln UI Audit: scanned ${report.scannedFiles} file(s) in ${report.target}`);
    if (report.findings.length === 0) {
      console.log('PASS: 0 errors, 0 warnings.');
    } else {
      for (const f of report.findings) {
        const tag = f.severity === 'error' ? 'ERROR' : 'WARN ';
        console.log(`  [${tag}] ${f.file}:${f.line} (${f.rule}) ${f.message}`);
      }
      console.log(
        `\nSummary: ${report.errors.length} error(s), ${report.warnings.length} warning(s).`
      );
    }
  }

  const failed = report.errors.length > 0 || (strict && report.warnings.length > 0);
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli();
}
