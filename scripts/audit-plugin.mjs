#!/usr/bin/env node
// Static Web and WordPress integration audit.
import { registryFor, identify, auditStyles, applyReviews } from './audit-policy.mjs';
import fs from 'node:fs';
import os from 'node:os';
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
  'kiln-brands.svg',
  'kiln-ui-wp.css',
  'kiln-ui-wp.min.css',
  'kiln-ui-wp.js',
  'kiln-ui-wp.min.js',
]);

const SCAN_EXTS = new Set(['.php', '.html', '.htm', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.css']);
const MARKUP_EXTS = new Set(['.php', '.html', '.htm']);
const SCRIPT_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx']);

export function loadKilnRegistry(kilnRoot = rootDir, host) {
  return registryFor(kilnRoot, host);
}

const RULE_GUIDANCE = {
  'external-ui': {
    hint: '移除 Bootstrap / Tailwind / FontAwesome 引用，改用 Kiln UI 内置布局类与组件。',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'demo-dependency': {
    hint: '移除 docs/wp-sim.js、suite-store.js、docs.js 或 docs.css，仅加载项目 assets/kiln-ui/ 下的核心资源。',
    spec: 'docs/SPEC.md#L26-L69',
  },
  'unknown-kiln-attribute': {
    hint: '替换为 suggestions 中的合法 data-kiln-* 属性，或查 docs/ai/public.json 的 attributes[]。',
    spec: 'docs/ai/public.json',
  },
  'invalid-kiln-value': {
    hint: '将属性值改为 suggestions 中列出的合法枚举值。',
    spec: 'docs/ai/public.json',
  },
  'missing-repeater-template': {
    hint: '在 [data-kiln-repeater] 容器内补齐 <template data-kiln-repeater-template> 克隆模板。',
    spec: 'docs/SPEC.md#L1184-L1209',
  },
  'missing-tag-input-value': {
    hint: '在 [data-kiln-tag-input] 容器内补齐 <input type="hidden" data-kiln-tag-value name="...">。',
    spec: 'docs/SPEC.md#L1174-L1182',
  },
  'missing-otp-value': {
    hint: '在 [data-kiln-otp] 容器内补齐 <input type="hidden" data-kiln-otp-value name="...">。',
    spec: 'docs/SPEC.md#L599-L617',
  },
  'unknown-kiln-icon': {
    hint: '从 suggestions 中选择接近的内置图标名，或查 152 个 UI 图标 / 8 个品牌图标白名单。',
    spec: 'docs/SPEC.md#L103-L135',
  },
  'internal-kiln-class': {
    hint: '该类名由 KilnUI 运行时自动生成，请删除手写标记并改用对应的公开触发器或 JS API。',
    spec: 'docs/ai/registry.md',
  },
  'host-mismatch': {
    hint: 'WordPress 后台复用原生侧栏与顶栏，请移除 .kiln-app / .kiln-standalone 并改用 .wrap.kiln-admin > .kiln-shell。',
    spec: 'docs/SPEC.md#L26-L69',
  },
  'unknown-kiln-class': {
    hint: '替换为 suggestions 中的合法 .kiln-* 类名，或运行 kiln-ui spec <关键词> 查询准确结构。',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'unknown-kiln-method': {
    hint: '替换为 suggestions 中的合法 KilnUI.* 方法，或查阅完整 JS API 签名。',
    spec: 'docs/SPEC.md#L1360-L1587',
  },
  'native-dialog': {
    hint: '改用 await KilnUI.confirm({ title, body, danger })、KilnUI.prompt(...) 或 KilnUI.toast.show(...)。',
    spec: 'docs/SPEC.md#L975-L1068',
  },
  'unsafe-kiln-link-override': {
    hint: '将选择器包裹为 :where(.kiln-admin a) { text-decoration: none; }，避免覆盖按钮链接前景色。',
    spec: 'docs/SPEC.md#L26-L69',
  },
  'shared-style-override': {
    hint: '删除对 .kiln-* / [data-kiln-*] 或裸标签的覆盖（WP 宿主禁止覆写 --kiln-host-top）；仅允许在复合根类下覆写 --kiln-primary*。',
    spec: 'docs/SPEC.md#L26-L69',
  },
  'invalid-exception': {
    hint: '核对 .kiln/private-styles.json 字段完整性、host、buildId、reviewBy 日期及唯一 id。',
    spec: 'docs/ai/feedback.md',
  },
  'stale-exception': {
    hint: '代码行号、选择器或哈希已变动，请更新该条登记或删除不再使用的临时例外。',
    spec: 'docs/ai/feedback.md',
  },
  'missing-button-type': {
    hint: '在 <button> 上显式添加 type="button"（仅表单提交按钮写 type="submit"）。',
    spec: 'docs/SPEC.md#L365-L399',
  },
  'inline-layout-style': {
    hint: '移除内联排版样式，改用 .kiln-stack、.kiln-cluster、.kiln-grid 或 .kiln-text-* 布局与文字类。',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'nested-card-padding': {
    hint: '将 .kiln-card__body 改为 .kiln-card__body.kiln-card__body--flush，或将子块直接放在 .kiln-card 下。',
    spec: 'docs/SPEC.md#L619-L660',
  },
  'nested-drawer-card': {
    hint: '移除 .kiln-drawer__body 内的 .kiln-card，改用 .kiln-section + .kiln-summary-grid。',
    spec: 'docs/SPEC.md#L1070-L1091',
  },
  'subpixel-font-size': {
    hint: '改为整数 Token 字号（var(--kiln-text-xs/sm/md/lg/xl/2xl)，即 12/13/14/15/18/22px）。',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'hardcoded-color': {
    hint: '将硬编码色值替换为 --kiln-* 语义或中性色 Token（仅品牌根覆写允许写主色十六进制）。',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'hardcoded-ui-size': {
    hint: '将像素间距、圆角、字号或阴影替换为对应的 --kiln-* Token。',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'possible-ui-duplicate': {
    hint: '先运行 kiln-ui spec <关键词> 检查是否已有内置组件；通用 UI 控件禁止在私有 CSS 中重造。',
    spec: 'docs/ai/registry.md',
  },
  'private-style': {
    hint: '确认确属领域专属样式且 100% 使用 --kiln-* Token，再按规则登记到 .kiln/private-styles.json。',
    spec: 'docs/ai/feedback.md',
  },
  'custom-css-bloat': {
    hint: '精简超过 30 行阈值的自定义 CSS，优先复用内置布局与组件类。',
    spec: 'docs/ai/audit.md',
  },
};

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j += 1) prev[j] = j;
  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j += 1) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

function suggestClosest(input, candidates, limit = 3) {
  const query = String(input || '').trim().toLowerCase();
  if (!query || !candidates) return [];
  const qTokens = new Set(query.split(/[-_.]+/).filter(Boolean));
  const scored = [];
  for (const raw of candidates) {
    const cand = String(raw);
    const low = cand.toLowerCase();
    if (low === query) continue;
    const maxLen = Math.max(query.length, low.length);
    const dist = levenshtein(query, low);
    const normDist = dist / maxLen;
    let bonus = 0;
    if (low.startsWith(query) || query.startsWith(low)) bonus += 0.25;
    else if (low.includes(query) || query.includes(low)) bonus += 0.16;
    const cTokens = low.split(/[-_.]+/).filter(Boolean);
    let overlap = 0;
    for (const tok of cTokens) {
      if (qTokens.has(tok)) overlap += 1;
    }
    if (overlap > 0) {
      bonus += Math.min(0.28, (overlap / Math.max(qTokens.size, cTokens.length)) * 0.28);
    }
    const score = normDist - bonus;
    if (normDist <= 0.55 || bonus >= 0.2 || dist <= 2) {
      scored.push({ cand, score, dist });
    }
  }
  scored.sort((a, b) => a.score - b.score || a.dist - b.dist || a.cand.localeCompare(b.cand));
  return scored.slice(0, limit).map(item => item.cand);
}

function lineNumberAt(content, index) {
  return content.slice(0, index).split('\n').length;
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function globToRegExp(glob) {
  let re = '^';
  for (let i = 0; i < glob.length; i += 1) {
    const ch = glob[i];
    if (ch === '*') {
      if (glob[i + 1] === '*') {
        if (glob[i + 2] === '/') {
          re += '(?:.*/)?';
          i += 2;
        } else {
          re += '.*';
          i += 1;
        }
      } else {
        re += '[^/]*';
      }
    } else if (ch === '?') {
      re += '[^/]';
    } else if ('.+^$()|[]\\{}'.includes(ch)) {
      re += '\\' + ch;
    } else {
      re += ch;
    }
  }
  return new RegExp(re + '$');
}

function compilePattern(rawPattern) {
  let pat = toPosix(String(rawPattern).trim()).replace(/^\.\//, '');
  const dirOnly = pat.endsWith('/');
  pat = pat.replace(/\/+$/, '');
  if (!pat) return null;
  const hasSlash = pat.includes('/');
  const hasWildcard = /[*?]/.test(pat);
  const regex = globToRegExp(pat);
  const prefixRegex = globToRegExp(pat + '/**');
  const firstWild = pat.search(/[*?]/);
  const literalPrefix = firstWild === -1 ? pat : pat.slice(0, firstWild).replace(/\/$/, '');

  return {
    raw: rawPattern,
    pat,
    dirOnly,
    hasSlash,
    hasWildcard,
    matches(relPath, isDir) {
      const norm = toPosix(relPath).replace(/^\.\//, '').replace(/\/+$/, '');
      if (!norm || norm === '.') return false;
      const segments = norm.split('/');
      const baseName = segments[segments.length - 1];
      if (!hasSlash) {
        if (dirOnly) {
          if (isDir && regex.test(baseName)) return true;
          return segments.slice(0, isDir ? segments.length : -1).some(seg => regex.test(seg));
        }
        if (hasWildcard) {
          return regex.test(baseName) || regex.test(norm);
        }
        if (baseName === pat || norm === pat) return true;
        return segments.slice(0, -1).includes(pat);
      }
      if (regex.test(norm)) return true;
      if (prefixRegex.test(norm)) return true;
      return false;
    },
    couldMatchInside(relDir) {
      const norm = toPosix(relDir).replace(/^\.\//, '').replace(/\/+$/, '');
      if (!norm || norm === '.') return true;
      if (this.matches(norm, true)) return true;
      if (!hasSlash) return true;
      if (!literalPrefix) return true;
      return literalPrefix.startsWith(norm + '/') || norm.startsWith(literalPrefix + '/') || literalPrefix === norm;
    },
  };
}

function commonDir(dirs) {
  const splitDirs = dirs.map(d => path.resolve(d).split(path.sep));
  let i = 0;
  while (splitDirs.every(parts => i < parts.length && parts[i] === splitDirs[0][i])) {
    i += 1;
  }
  const joined = splitDirs[0].slice(0, i).join(path.sep);
  return joined || path.sep;
}

function inferConfigRoot(configPath) {
  const dir = path.dirname(configPath);
  return path.basename(dir) === '.kiln' ? path.dirname(dir) : dir;
}

function findAuditConfigPath(base, installedDir) {
  const direct = path.join(base, '.kiln/audit.json');
  if (fs.existsSync(direct)) return direct;
  if (installedDir) {
    const normAssets = toPosix(installedDir);
    if (normAssets.endsWith('/assets/kiln-ui')) {
      const assetRoot = path.dirname(path.dirname(installedDir));
      const candidate = path.join(assetRoot, '.kiln/audit.json');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  const home = os.homedir();
  let current = path.dirname(base);
  while (current && current !== path.dirname(current) && current !== home) {
    const candidate = path.join(current, '.kiln/audit.json');
    if (fs.existsSync(candidate)) return candidate;
    current = path.dirname(current);
  }
  return null;
}

function loadAuditConfig(base, configOption, installedDir, gaps) {
  let configPath = null;
  if (configOption) {
    configPath = path.resolve(configOption);
    if (!fs.existsSync(configPath)) {
      gaps.push('指定的审计配置文件不存在：' + configOption);
      return { configPath: null, configRoot: base, include: [], exclude: [] };
    }
  } else {
    configPath = findAuditConfigPath(base, installedDir);
    if (!configPath) {
      return { configPath: null, configRoot: base, include: [], exclude: [] };
    }
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    gaps.push('审计配置文件 JSON 格式无效：' + configPath);
    return { configPath, configRoot: inferConfigRoot(configPath), include: [], exclude: [] };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    gaps.push('审计配置文件须为 JSON 对象：' + configPath);
    return { configPath, configRoot: inferConfigRoot(configPath), include: [], exclude: [] };
  }
  const include = [];
  const exclude = [];
  if (parsed.include !== undefined) {
    if (!Array.isArray(parsed.include) || !parsed.include.every(x => typeof x === 'string' && x.trim())) {
      gaps.push('审计配置文件中的 include 须为非空字符串数组：' + configPath);
    } else {
      include.push(...parsed.include);
    }
  }
  if (parsed.exclude !== undefined) {
    if (!Array.isArray(parsed.exclude) || !parsed.exclude.every(x => typeof x === 'string' && x.trim())) {
      gaps.push('审计配置文件中的 exclude 须为非空字符串数组：' + configPath);
    } else {
      exclude.push(...parsed.exclude);
    }
  }
  return { configPath, configRoot: inferConfigRoot(configPath), include, exclude };
}

function collectFiles(targets, base, installed, skipped, gaps, filter) {
  const results = [];
  const seen = new Set();
  const targetSet = new Set(targets);
  const { configRoot, configIncludes, configExcludes, cliExcludes } = filter;

  function walk(file) {
    const resolved = path.resolve(file);
    if (seen.has(resolved)) return;
    seen.add(resolved);

    const relative = toPosix(path.relative(base, resolved) || '.');
    const relConfig = toPosix(path.relative(configRoot, resolved) || '.');
    const stat = fs.lstatSync(resolved);
    const name = path.basename(resolved);
    const isDir = stat.isDirectory();
    const isRootTarget = targetSet.has(resolved);

    // Check explicit excludes before symlink / extension / directory traversal checks
    if (!isRootTarget || !isDir) {
      const excludedByConfig = configExcludes.some(m => m.matches(relConfig, isDir));
      const excludedByCli = cliExcludes.some(m => m.matches(relative, isDir) || m.matches(relConfig, isDir));
      if (excludedByConfig || excludedByCli) {
        skipped.push({ file: relative, reason: 'excluded' });
        return;
      }
    }

    // Check config.include filter before symlink / extension checks
    if (configIncludes.length > 0 && !(isRootTarget && isDir && relConfig === '.')) {
      if (isDir) {
        if (!configIncludes.some(m => m.couldMatchInside(relConfig))) {
          skipped.push({ file: relative, reason: 'not included' });
          return;
        }
      } else if (!configIncludes.some(m => m.matches(relConfig, false))) {
        skipped.push({ file: relative, reason: 'not included' });
        return;
      }
    }

    let reason;
    if (stat.isSymbolicLink()) reason = 'symlink';
    else if (isDir) {
      if (!isRootTarget && IGNORED_DIRS.has(name)) reason = 'excluded directory';
      else {
        for (const entry of fs.readdirSync(resolved).sort()) walk(path.join(resolved, entry));
        return;
      }
    } else if (!stat.isFile()) reason = 'special file';
    else if (KILN_ASSET_NAMES.has(name) && installed && resolved === path.join(installed, path.extname(name).slice(1), name)) reason = 'library asset';
    else if (!SCAN_EXTS.has(path.extname(name).toLowerCase())) reason = 'unsupported extension';
    if (!reason) results.push(resolved);
    else {
      skipped.push({ file: relative, reason });
      if (/\.(?:vue|svelte|astro|twig|hbs|liquid|scss|less|sass|phtml|erb)$/i.test(name) || reason === 'symlink') {
        gaps.push(relative + ' 未扫描，需另行验证。');
      }
    }
  }
  for (const target of targets) walk(target);
  return results;
}

// Keep offsets intact. Expressions inside template literals need rendered verification.
function maskJsLiterals(code) {
  return code.replace(/(["'`])(?:\\[\s\S]|(?!\1)[^\\])*\1|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    match => match.replace(/[^\n]/g, ' '));
}

function auditFile(filePath, relPath, registry, findings, manual, host) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const content = raw.replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ' '));
  const ext = path.extname(filePath).toLowerCase();
  const gap = reason => manual.add(relPath + ' · ' + reason);
  const official = path.dirname(filePath) === path.join(rootDir, 'docs/templates')
    && ['dashboard.html', 'products.html', 'workbench.html', 'categories.html', 'list-page.html', 'detail-drawer.html', 'refunds.html', 'compare.html', 'marketing.html', 'finance.html', 'settings-page.html', 'entry-states.html'].includes(path.basename(filePath));
  const push = (severity, rule, line, message, details = {}) => {
    const guide = RULE_GUIDANCE[rule] || {};
    const entry = { severity, rule, file: relPath, line, message };
    if (guide.hint) entry.hint = guide.hint;
    if (guide.spec) entry.spec = guide.spec;
    Object.assign(entry, details);
    findings.push(entry);
  };
  const at = index => lineNumberAt(content, index);
  const markup = MARKUP_EXTS.has(ext) || ['.jsx', '.tsx'].includes(ext);
  if (markup || SCRIPT_EXTS.has(ext)) {
    if (/\b(?:class(?:Name)?|style)\s*=\s*(?:\{|["'`][^"'`]*(?:<\?|\$\{))|\.classList\.|\.innerHTML\s*=/.test(content)) {
      gap('动态类、样式或注入内容需检查渲染后的 DOM');
    }
    for (const m of content.matchAll(/(?:href|src)\s*=\s*["'][^"']*(?:bootstrap(?:\.min)?\.(?:css|js)|tailwindcss(?:\.com|\/)|font-awesome(?:\.min)?\.css)/gi)) {
      push('error', 'external-ui', at(m.index), '移除额外 UI 样式或脚本，复用组件选型表中的方案。');
    }
    if (!official) {
      for (const m of content.matchAll(/\b(?:href|src)\s*=\s*["'][^"']*(?:wp-sim\.js|suite-store\.js|docs\.(?:js|css))(?=[?"'#])/gi)) {
        push('error', 'demo-dependency', at(m.index), '移除文档站依赖，使用匹配宿主的 dist 资源。');
      }
    }
    for (const m of content.matchAll(/<[a-zA-Z][\w:-]*\b(?:[^<>"']|"[^"]*"|'[^']*')*>/g)) {
      for (const attr of m[0].matchAll(/\s(data-kiln-[\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        const key = attr[1], value = attr[2] ?? attr[3] ?? attr[4];
        const line = at(m.index + attr.index + 1);
        if (!registry.attributes.has(key)) {
          const suggestions = suggestClosest(key, registry.attributes);
          push('error', 'unknown-kiln-attribute', line, key + ' 未公开，请查 docs/ai/public.json。',
            suggestions.length ? { suggestions } : {});
        } else if (registry.policy.values[key]) {
          if (value && /[<{`]/.test(value)) gap(key + ' 动态值需核对');
          else if (!registry.policy.values[key].includes(value)) {
            const suggestions = [...registry.policy.values[key]];
            push('error', 'invalid-kiln-value', line, key + ' 仅支持 ' + suggestions.join(' / '), { suggestions });
          }
        }
      }
    }
    // Structural integrity checks for dynamic widgets that silently fail without required child slots
    const repeaterMatches = [...content.matchAll(/<[a-zA-Z][\w:-]*\b(?:[^<>"']|"[^"]*"|'[^']*')*\sdata-kiln-repeater(?:\s|=|>)/g)];
    const repeaterTemplates = (content.match(/\bdata-kiln-repeater-template\b/g) || []).length;
    if (repeaterMatches.length > repeaterTemplates) {
      const m = repeaterMatches[repeaterTemplates] || repeaterMatches[0];
      push('error', 'missing-repeater-template', at(m.index), '[data-kiln-repeater] 容器内必须提供 <template data-kiln-repeater-template> 克隆模板。');
    }
    const tagInputMatches = [...content.matchAll(/<[a-zA-Z][\w:-]*\b(?:[^<>"']|"[^"]*"|'[^']*')*\sdata-kiln-tag-input(?:\s|=|>)/g)];
    const tagValues = (content.match(/\bdata-kiln-tag-value\b/g) || []).length;
    if (tagInputMatches.length > tagValues) {
      const m = tagInputMatches[tagValues] || tagInputMatches[0];
      push('error', 'missing-tag-input-value', at(m.index), '[data-kiln-tag-input] 容器内必须包含 input[type="hidden"][data-kiln-tag-value] 隐藏表单域。');
    }
    const otpMatches = [...content.matchAll(/<[a-zA-Z][\w:-]*\b(?:[^<>"']|"[^"]*"|'[^']*')*\sdata-kiln-otp(?:\s|=|>)/g)];
    const otpValues = (content.match(/\bdata-kiln-otp-value\b/g) || []).length;
    if (otpMatches.length > otpValues) {
      const m = otpMatches[otpValues] || otpMatches[0];
      push('error', 'missing-otp-value', at(m.index), '[data-kiln-otp] 容器内必须包含 input[type="hidden"][data-kiln-otp-value] 隐藏表单域。');
    }
  }
  if (markup) {
    for (const m of content.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      auditStyles(m[1], m.index + m[0].indexOf('>') + 1, push, at, gap, host);
    }
    for (const m of content.matchAll(/\sstyle\s*=\s*\{\{/g)) {
      push('warn', 'inline-layout-style', at(m.index), '复核 JSX 内联样式，请复用公共布局和控件。');
    }
  }
  if (ext === '.css') auditStyles(content, 0, push, at, gap, host);

  // 1. Unknown SVG icon references (all file types)
  for (const m of content.matchAll(/kiln-ui\.svg(?:\?[^"'`\s>#]*)?#([a-z0-9-]+)(?=["'`\s>])/gi)) {
    const iconName = m[1];
    if (!registry.validIcons.has(iconName)) {
      const suggestions = suggestClosest(iconName, registry.validIcons);
      push(
        'error',
        'unknown-kiln-icon',
        lineNumberAt(content, m.index),
        `图标 "#${iconName}" 不在 Kiln UI 152 个内置 UI 图标白名单中`,
        suggestions.length ? { suggestions } : {}
      );
    }
  }
  for (const m of content.matchAll(/kiln-brands\.svg(?:\?[^"'`\s>#]*)?#([a-z0-9-]+)(?=["'`\s>])/gi)) {
    const brandName = m[1];
    if (registry.validBrandIcons && !registry.validBrandIcons.has(brandName)) {
      const suggestions = suggestClosest(brandName, registry.validBrandIcons);
      push(
        'error',
        'unknown-kiln-icon',
        lineNumberAt(content, m.index),
        `品牌图标 "#${brandName}" 不在 kiln-brands.svg 白名单中`,
        suggestions.length ? { suggestions } : {}
      );
    }
  }
  if (ext === '.php') {
    for (const m of content.matchAll(/\bKilnAssets::icon\(\s*(['"])([a-z0-9-]+)\1/gi)) {
      if (!registry.validIcons.has(m[2])) {
        const suggestions = suggestClosest(m[2], registry.validIcons);
        push('error', 'unknown-kiln-icon', lineNumberAt(content, m.index), `图标 "${m[2]}" 不在 Kiln UI 152 个内置 UI 图标白名单中`,
          suggestions.length ? { suggestions } : {});
      }
    }
    for (const m of content.matchAll(/\bKilnAssets::brand_icon\(\s*(['"])([a-z0-9-]+)\1/gi)) {
      if (registry.validBrandIcons && !registry.validBrandIcons.has(m[2])) {
        const suggestions = suggestClosest(m[2], registry.validBrandIcons);
        push('error', 'unknown-kiln-icon', lineNumberAt(content, m.index), `品牌图标 "${m[2]}" 不在 kiln-brands.svg 白名单中`,
          suggestions.length ? { suggestions } : {});
      }
    }
  }

  // 2. Invented .kiln-* class names
  if (markup || SCRIPT_EXTS.has(ext)) {
    for (const m of content.matchAll(/\b(?:class|className)\s*=\s*(?:\{\s*)?(["'`])([\s\S]*?)\1/g)) {
      const classAttr = m[2];
      const baseIndex = m.index;
      // Ignore dynamic PHP / JS interpolation fragments attached directly to a class token
      const cleaned = classAttr
        .replace(/<\?[\s\S]*?\?>/g, ' __DYN__ ')
        .replace(/\$\{[\s\S]*?\}/g, ' __DYN__ ');
      for (const token of cleaned.split(/\s+/)) {
        if (!token.startsWith('kiln-')) continue;
        if ((token.endsWith('-') || token.endsWith('_')) && cleaned.includes('__DYN__')) continue;
        if (!/^kiln-[a-zA-Z0-9_-]+$/.test(token)) { gap('复杂类名需核对实际 DOM'); continue; }
        if (official && content.slice(0, baseIndex).endsWith('<body ') && ['kiln-docs-shell', 'kiln-wp-shell'].includes(token)) continue;
        if (registry.policy.internal.includes(token)) {
          push('error', 'internal-kiln-class', at(baseIndex), token + ' 由运行时生成，请改用公开的触发器或 API。');
        } else if (host === 'wp' && ['kiln-app', 'kiln-standalone'].includes(token)) {
          push('error', 'host-mismatch', at(baseIndex), 'WP 复用原生导航，移除独立 Web 外壳。');
        } else if (!registry.validClasses.has(token)) {
          const isWpOnly = host === 'web' && registry.policy.wpOnly.includes(token);
          const suggestions = isWpOnly ? [] : suggestClosest(token, registry.validClasses);
          const details = isWpOnly
            ? { hint: `".${token}" 为 WordPress 宿主专用类，Web 宿主请移除或改用 .kiln-admin / .kiln-shell。`, spec: 'docs/SPEC.md#L26-L69' }
            : (suggestions.length ? { suggestions } : {});
          push(
            'error',
            'unknown-kiln-class',
            lineNumberAt(content, baseIndex),
            `类名 ".${token}" 不存在于 Kiln UI 中，请核对 docs/SPEC.md`,
            details
          );
        }
      }
    }
  } else if (ext === '.css') {
    const strippedCss = content.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    for (const m of strippedCss.matchAll(/\.(kiln-[a-z0-9_-]+)/g)) {
      const cls = m[1];
      if (!registry.validClasses.has(cls)) {
        const isWpOnly = host === 'web' && registry.policy.wpOnly.includes(cls);
        const suggestions = isWpOnly ? [] : suggestClosest(cls, registry.validClasses);
        const details = isWpOnly
          ? { hint: `".${cls}" 为 WordPress 宿主专用类，Web 宿主请移除或改用 .kiln-admin / .kiln-shell。`, spec: 'docs/SPEC.md#L26-L69' }
          : (suggestions.length ? { suggestions } : {});
        push(
          'error',
          'unknown-kiln-class',
          lineNumberAt(strippedCss, m.index),
          `CSS 选择器 ".${cls}" 不存在于 Kiln UI 中，请核对 docs/SPEC.md`,
          details
        );
      }
    }
  }

  // 3. Markup checks: <button> missing type & inline layout styles
  if (markup) {
    for (const m of content.matchAll(/<button\b([^>]*)>/gi)) {
      const attrs = m[1];
      if (!/\stype\s*=/i.test(attrs)) {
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
          '内联排版请改用 .kiln-stack、.kiln-cluster 或内置文字类。'
        );
      }
    }

    // Nested double-padding checks: padded card body directly wrapping flush-intended blocks
    for (const m of content.matchAll(/<[a-z]+\b[^>]*\bclass\s*=\s*(["'])([^"']*\bkiln-card__body\b[^"']*)\1[^>]*>\s*<[a-z]+\b[^>]*\bclass\s*=\s*(["'])[^"']*\b(kiln-filter-bar|kiln-table-wrap|kiln-card-list|kiln-card__tabs)\b[^"']*\3/gi)) {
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
  } else if (markup) {
    for (const m of content.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
      jsSegments.push({ code: m[1], offset: m.index + m[0].indexOf(m[1]) });
    }
  }
  if (markup) {
    for (const m of content.matchAll(/\son\w+\s*=\s*(["'])(.*?)\1/gi)) {
      jsSegments.push({ code: m[2], offset: m.index });
    }
  }
  for (const seg of jsSegments) {
    if (/\$\{|\b(?:style\.\w+|setAttribute)\s*(?:=|\()/.test(seg.code)) gap('检查模板表达式和动态属性');
    const cleanJs = maskJsLiterals(seg.code);
    for (const m of cleanJs.matchAll(/\bKilnUI(?:\?)?\.([\w$]+(?:\.[\w$]+)?)\s*\(/g)) {
      if (!registry.policy.methods.includes(m[1])) {
        const suggestions = suggestClosest(m[1], registry.policy.methods);
        push('error', 'unknown-kiln-method', at(seg.offset + m.index), '未知调用 KilnUI.' + m[1] + '，请查 docs/SPEC.md。',
          suggestions.length ? { suggestions } : {});
      }
    }
    for (const m of cleanJs.matchAll(/(?<![.\w$])(?:(?:window|globalThis)\s*\.\s*)?(alert|confirm|prompt)\s*\(/g)) {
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

    // Count non-token CSS lines. Check colours on declarations in auditStyles.
    let nonTokenRuleLines = 0;
    const lines = cleanCss.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      if (!line) continue;
      const isKilnVarDecl = /^--kiln-[a-z0-9_-]+\s*:/.test(line);
      if (!isKilnVarDecl && line !== '{' && line !== '}' && !line.startsWith('@')) {
        nonTokenRuleLines += 1;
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
  const rawTargets = Array.isArray(targetPath) ? targetPath : [targetPath];
  if (!rawTargets.length) {
    throw new Error('At least one target path is required.');
  }
  const resolvedTargets = rawTargets.map(t => path.resolve(t));
  for (const resolvedTarget of resolvedTargets) {
    if (!fs.existsSync(resolvedTarget)) {
      throw new Error(`Target path does not exist: ${resolvedTarget}`);
    }
  }
  const root = options.kilnRoot || rootDir;
  const registry = loadKilnRegistry(root, options.host);
  const targetDirs = resolvedTargets.map(t => (fs.statSync(t).isDirectory() ? t : path.dirname(t)));
  const base = commonDir(targetDirs);
  const gaps = [], skipped = [], findings = [];
  const manual = new Set(['运行时加载、权限、请求回读、焦点和窄屏行为须单独验证。']);
  const identity = identify(root, base, options, registry, gaps);
  const auditConfig = loadAuditConfig(base, options.config, identity.directory, gaps);
  const filter = {
    configRoot: auditConfig.configRoot,
    configIncludes: auditConfig.include.map(compilePattern).filter(Boolean),
    configExcludes: auditConfig.exclude.map(compilePattern).filter(Boolean),
    cliExcludes: (options.exclude || []).map(compilePattern).filter(Boolean),
  };
  const files = collectFiles(resolvedTargets, base, identity.directory, skipped, gaps, filter);
  if (!files.length) gaps.push('未扫描任何业务文件。');
  const scanned = files.map(file => toPosix(path.relative(base, file)));
  for (const expected of options.expect || []) {
    const normExpected = toPosix(expected);
    if (!scanned.includes(normExpected)) gaps.push('未覆盖指定文件 ' + expected);
  }
  if (identity.verified) {
    files.forEach((file, index) => auditFile(file, scanned[index], registry, findings, manual, options.host));
  } else {
    scanned.forEach(file => skipped.push({ file, reason: 'unverified version' }));
    scanned.length = 0;
  }
  const exceptions = applyReviews(base, identity, findings, auditConfig.configRoot);
  const errors = findings.filter(f => f.severity === 'error');
  const warnings = findings.filter(f => f.severity === 'warn');
  const status = gaps.length ? 'uncovered' : errors.length ? 'error' : warnings.length ? 'review' : 'static-pass';
  return {
    target: resolvedTargets.length === 1 ? resolvedTargets[0] : base,
    targets: resolvedTargets,
    config: auditConfig.configPath,
    identity,
    status,
    scannedFiles: scanned.length,
    scanned,
    skipped,
    errors,
    warnings,
    exceptions,
    gaps,
    manual: [...manual],
    findings,
  };
}

const usage = 'node scripts/audit-plugin.mjs <dir-or-file> [<dir-or-file> ...] --host web|wp [--assets <installed-dir>] [--exclude <pattern>] [--config <file>] [--expect <relative-file>] [--strict] [--json]';
export function runCli(argv = process.argv.slice(2)) {
  const args = argv;
  const targets = [];
  const options = { expect: [], exclude: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--strict' || arg === '--json') options[arg.slice(2)] = true;
    else if (arg === '-h' || arg === '--help') return console.log(usage);
    else if (['--host', '--assets', '--expect', '--exclude', '--config'].includes(arg) && args[i + 1] && !args[i + 1].startsWith('-')) {
      const value = args[++i];
      if (arg === '--expect') options.expect.push(value);
      else if (arg === '--exclude') options.exclude.push(value);
      else options[arg.slice(2)] = value;
    } else if (!arg.startsWith('-')) targets.push(arg);
    else throw new Error(usage);
  }
  if (!targets.length || (options.host && !['web', 'wp'].includes(options.host))) throw new Error(usage);
  const report = auditPlugin(targets.length === 1 ? targets[0] : targets, options);
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else {
    const { identity } = report;
    console.log('Kiln UI', report.status, identity.host, identity.installed?.version, identity.installed?.buildId);
    console.log('目标', report.targets.length > 1 ? report.targets.join(', ') : report.target, '扫描', report.scannedFiles, '跳过', report.skipped.length, '项');
    for (const f of [...report.findings, ...report.exceptions]) {
      console.log('['+f.severity+']', f.file+':'+f.line, f.rule, f.message, f.selector || '', f.sha256 || '');
      if (f.severity !== 'exception' && ((f.suggestions && f.suggestions.length) || f.hint)) {
        const parts = [];
        if (f.suggestions?.length) parts.push(`候选 [${f.suggestions.join(', ')}]`);
        if (f.hint) parts.push(f.hint);
        const ref = f.spec ? ` (${f.spec})` : '';
        console.log(`  ↳ 建议: ${parts.join(' · ')}${ref}`);
      }
    }
    report.gaps.forEach(gap => console.log('[未覆盖]', gap));
    report.manual.forEach(item => console.log('[人工验证]', item));
    console.log('错误', report.errors.length, '待复核', report.warnings.length, '登记例外', report.exceptions.length);
  }
  process.exitCode = report.gaps.length ? 2 : report.errors.length || (options.strict && report.warnings.length) ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { runCli(); }
  catch (err) {
    if (process.argv.includes('--json')) console.log(JSON.stringify({ status: 'uncovered', gaps: [err.message] }));
    else console.error(err.message);
    process.exitCode = 2;
  }
}
