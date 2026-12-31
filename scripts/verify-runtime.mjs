#!/usr/bin/env node
// Zero-dependency pre-delivery runtime contract verifier for Kiln UI.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MARKUP_EXTS = new Set(['.html', '.htm', '.php', '.jsx', '.tsx', '.vue', '.svelte']);
const SCRIPT_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts']);
const VERIFY_EXTS = new Set([...MARKUP_EXTS, ...SCRIPT_EXTS]);
const IGNORED_DIRS = new Set(['node_modules', '.git', 'vendor', 'dist', 'build', '.cache', '.next']);
const SELF_LIB_SCRIPT_RE = /^kiln-ui(?:-wp)?(?:\.min)?\.js$/i;
const KILN_ASSETS_DIR_RE = /(?:^|\/)assets\/kiln-ui(?:\/|$)/i;
const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
]);
const NON_LABEL_INPUT_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image']);
const BUILTIN_OVERLAY_IDS = new Set([
  'kiln-confirm-dialog',
  'kiln-confirm-action',
  'kiln-prompt-dialog',
]);
const KILN_COMPONENT_CLASSES = new Set([
  'kiln-app',
  'kiln-shell',
  'kiln-page-header',
  'kiln-card',
  'kiln-table',
  'kiln-btn',
  'kiln-stat-grid',
  'kiln-workbench',
]);

const KILN_INTERACTIVE_ATTRS = new Set([
  'data-kiln-tabs',
  'data-kiln-modal-open',
  'data-kiln-drawer-open',
  'data-kiln-repeater',
  'data-kiln-listbox',
  'data-kiln-combobox',
  'data-kiln-date-range',
  'data-kiln-date-picker',
  'data-kiln-tree',
  'data-kiln-unsaved-guard',
  'data-kiln-app',
]);
const NATIVE_DIALOG_CALL_RE = /(?:^|[^\w$.]|window\.)(?:alert|confirm|prompt)\s*\(/;

const CHECK_CATEGORIES = {
  domAndTargets: new Set([
    'missing-admin-root',
    'nested-form',
    'missing-modal-target',
    'missing-drawer-target',
    'table-missing-mode',
    'overlay-primary-in-body',
    'invalid-toast-call',
  ]),
  idsAndForms: new Set([
    'duplicate-id',
    'unsaved-form-no-submit',
    'mixed-save-bars',
  ]),
  a11yAndKeyboard: new Set([
    'icon-button-no-label',
    'form-control-no-label',
    'dialog-missing-a11y',
    'inline-native-handler',
    'native-dialog-in-script',
  ]),
  assetsAndSprites: new Set([
    'wp-js-load-order',
    'wp-css-load-order',
    'cross-origin-sprite',
    'missing-kiln-js',
  ]),
};

function resolveLang(explicit) {
  if (explicit !== undefined && explicit !== null && explicit !== '') {
    return explicit;
  }
  const env = process.env.KILN_LANG;
  return env === 'en' || env === 'zh' ? env : 'en';
}

function isSkippedScriptFile(filePath) {
  const lowerName = path.basename(filePath).toLowerCase();
  if (lowerName.endsWith('.d.ts')) return true;
  const ext = path.extname(filePath).toLowerCase();
  if (!SCRIPT_EXTS.has(ext)) return false;
  if (KILN_ASSETS_DIR_RE.test(toPosix(filePath))) return true;
  if (SELF_LIB_SCRIPT_RE.test(lowerName)) return true;
  return false;
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function lineAt(source, index) {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i += 1) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function blankKeepNewlines(text) {
  return text.replace(/[^\n]/g, ' ');
}

function msg(lang, en, zh) {
  return lang === 'zh' ? zh : en;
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
  let pat = toPosix(String(rawPattern || '').trim()).replace(/^\.\//, '');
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
        if (hasWildcard) return regex.test(baseName) || regex.test(norm);
        if (baseName === pat || norm === pat) return true;
        return segments.slice(0, -1).includes(pat);
      }
      return regex.test(norm) || prefixRegex.test(norm);
    },
    couldMatchInside(relDir) {
      const norm = toPosix(relDir).replace(/^\.\//, '').replace(/\/+$/, '');
      if (!norm || norm === '.') return true;
      if (this.matches(norm, true)) return true;
      if (!hasSlash || !literalPrefix) return true;
      return literalPrefix.startsWith(norm + '/') || norm.startsWith(literalPrefix + '/') || literalPrefix === norm;
    },
  };
}

function inferConfigRoot(configPath) {
  const dir = path.dirname(configPath);
  return path.basename(dir) === '.kiln' ? path.dirname(dir) : dir;
}

function findAuditConfigPath(base) {
  const direct = path.join(base, '.kiln/audit.json');
  if (fs.existsSync(direct)) return direct;
  const home = os.homedir();
  let current = path.dirname(base);
  while (current && current !== path.dirname(current) && current !== home) {
    const candidate = path.join(current, '.kiln/audit.json');
    if (fs.existsSync(candidate)) return candidate;
    current = path.dirname(current);
  }
  return null;
}

function loadVerifyAuditConfig(base, configOption) {
  let configPath = null;
  if (configOption) {
    configPath = path.resolve(configOption);
    if (!fs.existsSync(configPath)) {
      throw new Error(`Specified audit config file does not exist: ${configOption}`);
    }
  } else {
    configPath = findAuditConfigPath(base);
    if (!configPath) return { configPath: null, configRoot: base, include: [], exclude: [] };
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    throw new Error(`Invalid JSON in audit config file: ${configPath}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Audit config file must be a JSON object: ${configPath}`);
  }
  const include = [];
  const exclude = [];
  if (parsed.include !== undefined) {
    if (!Array.isArray(parsed.include) || !parsed.include.every(x => typeof x === 'string' && x.trim())) {
      throw new Error(`Audit config include must be an array of non-empty strings: ${configPath}`);
    }
    include.push(...parsed.include);
  }
  if (parsed.exclude !== undefined) {
    if (!Array.isArray(parsed.exclude) || !parsed.exclude.every(x => typeof x === 'string' && x.trim())) {
      throw new Error(`Audit config exclude must be an array of non-empty strings: ${configPath}`);
    }
    exclude.push(...parsed.exclude);
  }
  return { configPath, configRoot: inferConfigRoot(configPath), include, exclude };
}

function collectTargets(rawTargets, options = {}) {
  const list = (Array.isArray(rawTargets) ? rawTargets : [rawTargets]).filter(Boolean);
  if (!list.length) {
    throw new Error('At least one target file or directory is required.');
  }
  const resolved = list.map((item) => path.resolve(item));
  for (const target of resolved) {
    if (!fs.existsSync(target)) {
      throw new Error(`Target path does not exist: ${target}`);
    }
  }
  const dirs = resolved.map((t) => (fs.statSync(t).isDirectory() ? t : path.dirname(t)));
  let base = dirs[0];
  for (const dir of dirs.slice(1)) {
    while (base !== dir && !dir.startsWith(base + path.sep)) {
      const parent = path.dirname(base);
      if (parent === base) break;
      base = parent;
    }
  }

  const auditConfig = loadVerifyAuditConfig(base, options.config);
  const configRoot = auditConfig.configRoot;
  const configIncludes = auditConfig.include.map(compilePattern).filter(Boolean);
  const configExcludes = auditConfig.exclude.map(compilePattern).filter(Boolean);
  const cliExcludes = (Array.isArray(options.exclude) ? options.exclude : []).map(compilePattern).filter(Boolean);
  const targetSet = new Set(resolved);

  const files = [];
  const seen = new Set();

  const walk = (entry) => {
    const abs = path.resolve(entry);
    const stat = fs.lstatSync(abs);
    if (stat.isSymbolicLink()) return;
    const isDir = stat.isDirectory();
    const isRootTarget = targetSet.has(abs);
    const relative = toPosix(path.relative(base, abs) || '.');
    const relConfig = toPosix(path.relative(configRoot, abs) || '.');

    if (!isRootTarget || !isDir) {
      const excludedByConfig = configExcludes.some((m) => m.matches(relConfig, isDir));
      const excludedByCli = cliExcludes.some((m) => m.matches(relative, isDir) || m.matches(relConfig, isDir));
      if (excludedByConfig || excludedByCli) return;
    }

    if (configIncludes.length > 0 && !(isRootTarget && isDir && relConfig === '.')) {
      if (isDir) {
        if (!configIncludes.some((m) => m.couldMatchInside(relConfig))) return;
      } else if (!configIncludes.some((m) => m.matches(relConfig, false))) {
        return;
      }
    }

    if (isDir) {
      const entries = fs.readdirSync(abs, { withFileTypes: true });
      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const dirent of entries) {
        if (dirent.isDirectory() && IGNORED_DIRS.has(dirent.name)) continue;
        walk(path.join(abs, dirent.name));
      }
      return;
    }
    if (!stat.isFile()) return;
    const ext = path.extname(abs).toLowerCase();
    if (VERIFY_EXTS.has(ext) && !isSkippedScriptFile(abs) && !seen.has(abs)) {
      seen.add(abs);
      files.push(abs);
    }
  };

  for (const target of resolved) walk(target);
  return { base, files, configPath: auditConfig.configPath };
}

function maskJsComments(code) {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < code.length) {
        const c = code[i];
        out += c;
        if (c === '\\' && i + 1 < code.length) {
          out += code[i + 1];
          i += 2;
          continue;
        }
        i += 1;
        if (c === quote) break;
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') {
        out += ' ';
        i += 1;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < code.length) {
        if (code[i] === '*' && code[i + 1] === '/') {
          out += '  ';
          i += 2;
          break;
        }
        out += code[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function maskHtmlComments(source) {
  return source.replace(/<!--[\s\S]*?-->/g, blankKeepNewlines);
}

function extractVueTemplate(source) {
  const masked = maskHtmlComments(source);
  const startMatch = masked.match(/<template(?:\s[^>]*)?>/i);
  if (!startMatch) return blankKeepNewlines(masked);
  const contentStart = startMatch.index + startMatch[0].length;
  const tagRe = /<\/?template\b[^>]*>/gi;
  tagRe.lastIndex = contentStart;
  let depth = 1;
  let endIndex = masked.length;
  let m;
  while ((m = tagRe.exec(masked)) !== null) {
    if (m[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        endIndex = m.index;
        break;
      }
    } else if (!m[0].endsWith('/>')) {
      depth += 1;
    }
  }
  return (
    blankKeepNewlines(masked.slice(0, contentStart)) +
    masked.slice(contentStart, endIndex) +
    blankKeepNewlines(masked.slice(endIndex))
  );
}

function isDynamicValue(raw, ext) {
  if (raw == null) return false;
  const val = String(raw);
  if (val.includes('<?') || val.includes('{{') || val.includes('${')) return true;
  if ((ext === '.jsx' || ext === '.tsx' || ext === '.svelte') && /^\{[\s\S]*\}$/.test(val.trim())) {
    return true;
  }
  return false;
}

function parseAttributes(attrText, ext) {
  const attrs = new Map();
  let i = 0;
  const len = attrText.length;

  while (i < len) {
    while (i < len && /\s/.test(attrText[i])) i += 1;
    if (i >= len || attrText[i] === '/') break;
    if (attrText[i] === '{') {
      // JSX/Svelte spread attribute {...props}
      let depth = 1;
      i += 1;
      while (i < len && depth > 0) {
        const ch = attrText[i];
        if (ch === '{') depth += 1;
        else if (ch === '}') depth -= 1;
        i += 1;
      }
      continue;
    }
    if (attrText.startsWith('<?', i)) {
      const end = attrText.indexOf('?>', i + 2);
      i = end === -1 ? len : end + 2;
      continue;
    }

    const nameStart = i;
    while (i < len && !/[\s=/>]/.test(attrText[i])) i += 1;
    const rawName = attrText.slice(nameStart, i);
    if (!rawName) {
      i += 1;
      continue;
    }
    const name = rawName.toLowerCase();

    while (i < len && /\s/.test(attrText[i])) i += 1;
    if (attrText[i] !== '=') {
      attrs.set(name, { rawName, value: '', dynamic: false, boolean: true });
      continue;
    }
    i += 1;
    while (i < len && /\s/.test(attrText[i])) i += 1;

    let value = '';
    let dynamic = false;
    const ch = attrText[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      const valStart = i;
      while (i < len) {
        if (ext === '.php' && attrText.startsWith('<?', i)) {
          const end = attrText.indexOf('?>', i + 2);
          i = end === -1 ? len : end + 2;
          continue;
        }
        if (attrText[i] === quote) break;
        i += 1;
      }
      value = attrText.slice(valStart, i);
      if (attrText[i] === quote) i += 1;
      dynamic = isDynamicValue(value, ext);
    } else if (ch === '{') {
      const valStart = i;
      let depth = 1;
      i += 1;
      while (i < len && depth > 0) {
        const c = attrText[i];
        if (c === '"' || c === "'" || c === '`') {
          const q = c;
          i += 1;
          while (i < len) {
            if (attrText[i] === '\\') {
              i += 2;
              continue;
            }
            if (attrText[i] === q) {
              i += 1;
              break;
            }
            i += 1;
          }
          continue;
        }
        if (c === '{') depth += 1;
        else if (c === '}') depth -= 1;
        i += 1;
      }
      value = attrText.slice(valStart, i);
      dynamic = true;
    } else {
      const valStart = i;
      while (i < len && !/[\s>]/.test(attrText[i])) i += 1;
      value = attrText.slice(valStart, i);
      dynamic = isDynamicValue(value, ext);
    }

    // Handle Vue/Svelte dynamic bound attributes (e.g. :id, v-bind:id, bind:id)
    if (name.startsWith(':') || name.startsWith('v-bind:')) {
      const baseName = name.replace(/^(?:v-bind)?:|^:/, '');
      attrs.set(baseName, { rawName, value, dynamic: true, boolean: false });
    } else {
      attrs.set(name, { rawName, value, dynamic, boolean: false });
    }
  }
  return attrs;
}

function getClassTokens(attrs, ext) {
  const clsAttr = attrs.get('class') || attrs.get('classname');
  const tokens = new Set();
  if (clsAttr && !clsAttr.dynamic) {
    for (const tok of clsAttr.value.split(/\s+/)) {
      if (tok) tokens.add(tok);
    }
  } else if (clsAttr && clsAttr.value) {
    for (const m of clsAttr.value.matchAll(/kiln-[a-z0-9-]+/g)) {
      tokens.add(m[0]);
    }
  }
  if (ext === '.svelte') {
    for (const [k] of attrs) {
      if (k.startsWith('class:')) {
        tokens.add(k.slice('class:'.length));
      }
    }
  }
  return tokens;
}

function findTagEnd(source, startIdx, ext) {
  let i = startIdx;
  const len = source.length;
  let quote = null;
  let braceDepth = 0;

  while (i < len) {
    if (ext === '.php' && source.startsWith('<?', i)) {
      const phpEnd = source.indexOf('?>', i + 2);
      i = phpEnd === -1 ? len : phpEnd + 2;
      continue;
    }
    const ch = source[i];
    if (quote) {
      if (ch === '\\' && quote !== '"' && quote !== "'") {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      i += 1;
      continue;
    }
    if ((ext === '.jsx' || ext === '.tsx' || ext === '.svelte' || ext === '.vue') && ch === '{') {
      braceDepth += 1;
      i += 1;
      continue;
    }
    if (braceDepth > 0) {
      if (ch === '}') braceDepth -= 1;
      i += 1;
      continue;
    }
    if (ch === '>') return i;
    i += 1;
  }
  return -1;
}

function scanMarkupTokens(source, ext) {
  const tokens = [];
  let i = 0;
  const len = source.length;

  while (i < len) {
    if (ext === '.svelte' && source.startsWith('{#each', i)) {
      tokens.push({ type: 'svelte-each-open', index: i });
      const end = source.indexOf('}', i + 6);
      i = end === -1 ? len : end + 1;
      continue;
    }
    if (ext === '.svelte' && source.startsWith('{/each', i)) {
      tokens.push({ type: 'svelte-each-close', index: i });
      const end = source.indexOf('}', i + 6);
      i = end === -1 ? len : end + 1;
      continue;
    }
    if (ext === '.php' && source.startsWith('<?', i)) {
      const phpEnd = source.indexOf('?>', i + 2);
      const end = phpEnd === -1 ? len : phpEnd + 2;
      const code = source.slice(i + 2, phpEnd === -1 ? len : phpEnd);
      tokens.push({ type: 'php-block', code, index: i, end });
      i = end;
      continue;
    }
    const lt = source.indexOf('<', i);
    if (lt === -1) {
      const text = source.slice(i);
      if (text.trim()) tokens.push({ type: 'text', text, index: i });
      break;
    }
    if (lt > i) {
      const text = source.slice(i, lt);
      if (text.trim()) tokens.push({ type: 'text', text, index: i });
    }
    if (source.startsWith('<!--', lt)) {
      const end = source.indexOf('-->', lt + 4);
      i = end === -1 ? len : end + 3;
      continue;
    }
    if (source.startsWith('<?', lt)) {
      const phpEnd = source.indexOf('?>', lt + 2);
      const end = phpEnd === -1 ? len : phpEnd + 2;
      if (ext === '.php') {
        tokens.push({ type: 'php-block', code: source.slice(lt + 2, phpEnd === -1 ? len : phpEnd), index: lt, end });
      }
      i = end;
      continue;
    }
    if (source.startsWith('<!', lt)) {
      const end = source.indexOf('>', lt + 2);
      i = end === -1 ? len : end + 1;
      continue;
    }

    const isClosing = source[lt + 1] === '/';
    const nameStart = isClosing ? lt + 2 : lt + 1;
    let p = nameStart;
    while (p < len && /[A-Za-z0-9:_-]/.test(source[p])) p += 1;
    const rawTag = source.slice(nameStart, p);
    if (!rawTag || !/^[A-Za-z]/.test(rawTag)) {
      i = lt + 1;
      continue;
    }
    const tagEnd = findTagEnd(source, p, ext);
    if (tagEnd === -1) {
      i = lt + 1;
      continue;
    }
    const rawTagText = source.slice(lt, tagEnd + 1);
    const tag = rawTag.toLowerCase();

    if (isClosing) {
      tokens.push({ type: 'close', tag, rawTag, index: lt, end: tagEnd + 1 });
      i = tagEnd + 1;
      continue;
    }

    const attrText = source.slice(p, tagEnd);
    const selfClosing = VOID_TAGS.has(tag) || /\/\s*$/.test(attrText);
    const attrs = parseAttributes(attrText, ext);
    const classes = getClassTokens(attrs, ext);

    tokens.push({
      type: 'open',
      tag,
      rawTag,
      attrs,
      classes,
      selfClosing,
      index: lt,
      end: tagEnd + 1,
      rawTagText,
    });

    if (tag === 'script' && !selfClosing) {
      const closeRe = /<\/script\s*>/gi;
      closeRe.lastIndex = tagEnd + 1;
      const closeMatch = closeRe.exec(source);
      const bodyEnd = closeMatch ? closeMatch.index : len;
      tokens.push({
        type: 'raw-script',
        text: source.slice(tagEnd + 1, bodyEnd),
        index: tagEnd + 1,
        end: bodyEnd,
      });
      if (closeMatch) {
        tokens.push({ type: 'close', tag: 'script', rawTag: 'script', index: closeMatch.index, end: closeRe.lastIndex });
        i = closeRe.lastIndex;
      } else {
        i = len;
      }
      continue;
    }

    if (tag === 'style' && !selfClosing) {
      const closeRe = /<\/style\s*>/gi;
      closeRe.lastIndex = tagEnd + 1;
      const closeMatch = closeRe.exec(source);
      const bodyEnd = closeMatch ? closeMatch.index : len;
      if (closeMatch) {
        tokens.push({ type: 'close', tag: 'style', rawTag: 'style', index: closeMatch.index, end: closeRe.lastIndex });
        i = closeRe.lastIndex;
      } else {
        i = len;
      }
      continue;
    }

    i = tagEnd + 1;
  }

  return tokens;
}

function getAttrValue(attrs, name) {
  const entry = attrs.get(name);
  if (!entry || entry.boolean) return null;
  return entry.value;
}

function hasStaticAttrValue(attrs, name) {
  const entry = attrs.get(name);
  if (!entry || entry.dynamic || entry.boolean) return false;
  return entry.value.trim().length > 0;
}

function hasAnyLabelAttr(attrs) {
  for (const key of ['aria-label', 'aria-labelledby', 'title']) {
    const entry = attrs.get(key);
    if (!entry || entry.boolean) continue;
    if (entry.dynamic || entry.value.trim().length > 0) return true;
  }
  return false;
}

function normalizeAttrExpr(val) {
  return String(val || '').trim().replace(/\s+/g, ' ');
}

const REGEX_PREV_KEYWORDS = new Set([
  'return', 'typeof', 'case', 'delete', 'void', 'yield', 'await',
  'throw', 'in', 'of', 'new', 'instanceof', 'else', 'do',
]);

function scanJsMasks(code) {
  const len = code.length;
  const commentChars = code.split('');
  const codeChars = code.split('');
  const templateBraceStack = [];
  let lastNonWs = '';
  let lastWord = '';
  let i = 0;

  const canStartRegex = () => {
    if (!lastNonWs) return true;
    if ('(=,:;[!&|?{}~+-*%^<>'.includes(lastNonWs)) return true;
    if (REGEX_PREV_KEYWORDS.has(lastWord)) return true;
    return false;
  };

  const blankRange = (arr, start, end) => {
    for (let k = start; k < end; k += 1) {
      if (arr[k] !== '\n') arr[k] = ' ';
    }
  };

  const scanTemplateText = () => {
    while (i < len) {
      const c = code[i];
      if (c === '\\' && i + 1 < len) {
        blankRange(codeChars, i, i + 2);
        i += 2;
        continue;
      }
      if (c === '`') {
        codeChars[i] = ' ';
        i += 1;
        lastNonWs = '`';
        lastWord = '';
        return;
      }
      if (c === '$' && code[i + 1] === '{') {
        codeChars[i] = ' ';
        codeChars[i + 1] = ' ';
        i += 2;
        templateBraceStack.push(0);
        lastNonWs = '{';
        lastWord = '';
        return;
      }
      if (c !== '\n') codeChars[i] = ' ';
      i += 1;
    }
  };

  while (i < len) {
    const ch = code[i];
    const next = code[i + 1];

    // Single-line comment
    if (ch === '/' && next === '/') {
      const start = i;
      while (i < len && code[i] !== '\n') i += 1;
      blankRange(commentChars, start, i);
      blankRange(codeChars, start, i);
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      const start = i;
      i += 2;
      while (i < len) {
        if (code[i] === '*' && code[i + 1] === '/') {
          i += 2;
          break;
        }
        i += 1;
      }
      blankRange(commentChars, start, i);
      blankRange(codeChars, start, i);
      continue;
    }

    // Single/double quoted string literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const start = i;
      i += 1;
      while (i < len) {
        if (code[i] === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (code[i] === quote) {
          i += 1;
          break;
        }
        if (code[i] === '\n') break;
        i += 1;
      }
      blankRange(codeChars, start, i);
      lastNonWs = quote;
      lastWord = '';
      continue;
    }

    // Template literal
    if (ch === '`') {
      codeChars[i] = ' ';
      i += 1;
      scanTemplateText();
      continue;
    }

    // Regex literal
    if (ch === '/' && canStartRegex()) {
      const start = i;
      let inClass = false;
      i += 1;
      while (i < len) {
        const c = code[i];
        if (c === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (c === '\n') break;
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          i += 1;
          while (i < len && /[a-z]/i.test(code[i])) i += 1;
          break;
        }
        i += 1;
      }
      blankRange(codeChars, start, i);
      lastNonWs = '/';
      lastWord = '';
      continue;
    }

    // Braces inside template literal expressions
    if (templateBraceStack.length > 0) {
      if (ch === '{') {
        templateBraceStack[templateBraceStack.length - 1] += 1;
      } else if (ch === '}') {
        if (templateBraceStack[templateBraceStack.length - 1] === 0) {
          templateBraceStack.pop();
          codeChars[i] = ' ';
          i += 1;
          scanTemplateText();
          continue;
        }
        templateBraceStack[templateBraceStack.length - 1] -= 1;
      }
    }

    if (/[A-Za-z0-9_$]/.test(ch)) {
      const start = i;
      while (i < len && /[A-Za-z0-9_$]/.test(code[i])) i += 1;
      lastWord = code.slice(start, i);
      lastNonWs = code[i - 1];
      continue;
    }

    if (!/\s/.test(ch)) {
      lastNonWs = ch;
      lastWord = '';
    }
    i += 1;
  }

  return {
    commentMasked: commentChars.join(''),
    codeMasked: codeChars.join(''),
  };
}

function prevNonWsIndex(str, idx) {
  let k = idx - 1;
  while (k >= 0 && /\s/.test(str[k])) k -= 1;
  return k;
}

function prevWordBefore(str, idx) {
  let k = prevNonWsIndex(str, idx);
  if (k >= 0 && str[k] === '*') {
    k = prevNonWsIndex(str, k);
  }
  const end = k + 1;
  while (k >= 0 && /[A-Za-z0-9_$]/.test(str[k])) k -= 1;
  return k + 1 < end ? str.slice(k + 1, end) : '';
}

function extractCallArgSpan(codeMasked, openParenIdx) {
  let depth = 0;
  let firstArgEnd = null;
  for (let i = openParenIdx; i < codeMasked.length; i += 1) {
    const ch = codeMasked[i];
    if (ch === '(' || ch === '[' || ch === '{') {
      depth += 1;
    } else if (ch === ')' || ch === ']' || ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return { argsEnd: i, firstArgEnd: firstArgEnd ?? i, hasClose: true };
      }
    } else if (ch === ',' && depth === 1 && firstArgEnd === null) {
      firstArgEnd = i;
    }
  }
  return { argsEnd: codeMasked.length, firstArgEnd: firstArgEnd ?? codeMasked.length, hasClose: false };
}

function parseStaticStringLiteral(rawExpr) {
  const s = rawExpr.trim();
  const m = s.match(/^(['"])((?:\\.|(?!\1)[^\\\r\n])*)\1$/);
  if (m) return m[2];
  const t = s.match(/^`((?:\\.|[^`\\])*)`$/);
  if (t && !t[1].includes('${')) return t[1];
  return null;
}

const OBVIOUS_NON_OBJECT_NON_STRING_RE = /^(?:null|undefined|true|false|[+-]?(?:0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+n?|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?))$/;

function isObviousInvalidToastFirstArg(rawFirstArg) {
  const s = rawFirstArg.trim();
  if (!s) return false;
  if (OBVIOUS_NON_OBJECT_NON_STRING_RE.test(s)) return true;
  if (s.startsWith('[') && s.endsWith(']')) return true;
  return false;
}

function analyzeScriptFile(doc, allIds, hasMarkupFiles, lang, pushFinding) {
  const { relPath, raw } = doc;
  const { commentMasked, codeMasked } = scanJsMasks(raw);

  // 1. Cross-file KilnUI.modal.open('id') / KilnUI.drawer.open('id')
  if (hasMarkupFiles) {
    const openRe = /\b(?:(?:window|globalThis)\s*\.\s*)?KilnUI\s*\??\.\s*(modal|drawer)\s*\??\.\s*open\s*\(/g;
    let m;
    while ((m = openRe.exec(codeMasked)) !== null) {
      const prevIdx = prevNonWsIndex(codeMasked, m.index);
      if (prevIdx >= 0 && codeMasked[prevIdx] === '.') continue;
      const openParenIdx = m.index + m[0].length - 1;
      const span = extractCallArgSpan(codeMasked, openParenIdx);
      const firstArgRaw = commentMasked.slice(openParenIdx + 1, span.firstArgEnd);
      const targetId = parseStaticStringLiteral(firstArgRaw);
      if (!targetId || BUILTIN_OVERLAY_IDS.has(targetId)) continue;
      if (!allIds.has(targetId)) {
        const isModal = m[1] === 'modal';
        pushFinding(
          relPath,
          lineAt(raw, m.index),
          isModal ? 'missing-modal-target' : 'missing-drawer-target',
          'error',
          msg(
            lang,
            `KilnUI.${m[1]}.open() references missing ${isModal ? 'modal' : 'drawer'} id "${targetId}".`,
            `KilnUI.${m[1]}.open() 指向的${isModal ? '弹窗' : '抽屉'} ID "${targetId}" 在当前扫描的标记文件中不存在。`
          ),
          msg(
            lang,
            `Add a matching id="${targetId}" overlay element or fix the ID passed to KilnUI.${m[1]}.open().`,
            `补充对应 id="${targetId}" 的${isModal ? '弹窗' : '抽屉'}节点，或修正传入 KilnUI.${m[1]}.open() 的 ID。`
          )
        );
      }
    }
  }

  // 2. Cross-origin absolute SVG sprite URLs (comments skipped, strings kept)
  const spriteReportedLines = new Set();
  const spriteRe = /https?:\/\/[^"'\s`<>)]*kiln-(?:ui|brands)\.svg(?:#[^"'\s`<>)]*)?/gi;
  let sm;
  while ((sm = spriteRe.exec(commentMasked)) !== null) {
    const line = lineAt(raw, sm.index);
    if (spriteReportedLines.has(line)) continue;
    spriteReportedLines.add(line);
    pushFinding(
      relPath,
      line,
      'cross-origin-sprite',
      'error',
      msg(
        lang,
        `Absolute URL reference to SVG sprite "${sm[0]}" will render blank icons under browser same-origin rules.`,
        `SVG 精灵图引用了绝对 URL "${sm[0]}"，浏览器同源策略会导致全站图标空白。`
      ),
      msg(
        lang,
        'Serve kiln-ui.svg / kiln-brands.svg from the same origin (e.g. /assets/kiln-ui/icons/kiln-ui.svg).',
        '将 kiln-ui.svg / kiln-brands.svg 部署在同源路径下（如 /assets/kiln-ui/icons/kiln-ui.svg）。'
      )
    );
  }

  // 3. Native alert() / confirm() / prompt() calls (bare or window./globalThis.)
  const dialogRe = /(?:(?:window|globalThis)\s*\.\s*)?\b(alert|confirm|prompt)\s*\(/g;
  let dm;
  while ((dm = dialogRe.exec(codeMasked)) !== null) {
    const prevIdx = prevNonWsIndex(codeMasked, dm.index);
    if (prevIdx >= 0 && codeMasked[prevIdx] === '.') continue;
    const isWindowPrefixed = /^(?:window|globalThis)\s*\./.test(dm[0]);
    if (!isWindowPrefixed) {
      const prevWord = prevWordBefore(codeMasked, dm.index);
      if (prevWord === 'function' || prevWord === 'new') continue;
      // Exclude object/class method shorthand definitions like `confirm(msg) {`
      const openParenIdx = dm.index + dm[0].length - 1;
      const span = extractCallArgSpan(codeMasked, openParenIdx);
      if (span.hasClose) {
        let afterIdx = span.argsEnd + 1;
        while (afterIdx < codeMasked.length && /\s/.test(codeMasked[afterIdx])) afterIdx += 1;
        if (codeMasked[afterIdx] === '{') continue;
      }
    }
    const fn = dm[1];
    pushFinding(
      relPath,
      lineAt(raw, dm.index),
      'native-dialog-in-script',
      'error',
      msg(
        lang,
        `Script invokes native ${fn}() dialog instead of Kiln UI feedback overlays.`,
        `脚本调用了原生 ${fn}() 弹窗。`
      ),
      msg(
        lang,
        'Replace native browser dialogs with KilnUI.confirm(), KilnUI.prompt(), or KilnUI.toast.show().',
        '改用 KilnUI.confirm()、KilnUI.prompt() 或 KilnUI.toast.show() 替代原生弹窗。'
      )
    );
  }

  // 4. Invalid KilnUI.toast.show() calls (no args or obvious non-object/non-string literal)
  const toastRe = /\b(?:(?:window|globalThis)\s*\.\s*)?KilnUI\s*\??\.\s*toast\s*\??\.\s*show\s*\(/g;
  let tm;
  while ((tm = toastRe.exec(codeMasked)) !== null) {
    const prevIdx = prevNonWsIndex(codeMasked, tm.index);
    if (prevIdx >= 0 && codeMasked[prevIdx] === '.') continue;
    const openParenIdx = tm.index + tm[0].length - 1;
    const span = extractCallArgSpan(codeMasked, openParenIdx);
    const allArgsRaw = commentMasked.slice(openParenIdx + 1, span.argsEnd);
    const firstArgRaw = commentMasked.slice(openParenIdx + 1, span.firstArgEnd);
    if (allArgsRaw.trim() === '' || isObviousInvalidToastFirstArg(firstArgRaw)) {
      pushFinding(
        relPath,
        lineAt(raw, tm.index),
        'invalid-toast-call',
        'warn',
        msg(
          lang,
          'Invalid KilnUI.toast.show() call: pass an options object or a title string as the first argument.',
          '无效的 KilnUI.toast.show() 调用：首参应为配置对象或标题字符串。'
        ),
        msg(
          lang,
          "Use KilnUI.toast.show({ type, title }) or KilnUI.toast.show('Title', { type }).",
          "请改用 KilnUI.toast.show({ type, title }) 或 KilnUI.toast.show('Title', { type })。"
        )
      );
    }
  }
}

function parseSingleFile(filePath, relPath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const ext = path.extname(filePath).toLowerCase();
  if (SCRIPT_EXTS.has(ext)) {
    return {
      filePath,
      relPath,
      ext,
      isScript: true,
      raw,
    };
  }
  const commentMasked = maskHtmlComments(raw);
  const allTokens = scanMarkupTokens(commentMasked, ext);
  const markupSource = ext === '.vue' ? extractVueTemplate(raw) : commentMasked;
  const markupTokens = ext === '.vue' ? scanMarkupTokens(markupSource, ext) : allTokens;

  return {
    filePath,
    relPath,
    ext,
    isScript: false,
    raw,
    commentMasked,
    allTokens,
    markupTokens,
  };
}

function analyzeFilePass1(doc, allIds) {
  const { markupTokens, allTokens, ext } = doc;
  const fileIds = new Set();
  const labelForIds = new Set();
  const labelForDynamicIds = new Set();
  const submitFormIds = new Set();
  const scripts = [];
  const stylesheets = [];
  const templateDepthStack = [];
  const triggers = [];

  for (const tok of allTokens) {
    if (tok.type === 'open' && tok.tag === 'script') {
      const src = getAttrValue(tok.attrs, 'src');
      if (src) scripts.push({ src, index: tok.index });
    } else if (tok.type === 'open' && tok.tag === 'link') {
      const rel = (getAttrValue(tok.attrs, 'rel') || '').toLowerCase();
      const href = getAttrValue(tok.attrs, 'href');
      if (href && (!rel || rel.includes('stylesheet'))) {
        stylesheets.push({ href, index: tok.index });
      }
    } else if (ext === '.php' && tok.type === 'php-block') {
      const phpCode = maskJsComments(tok.code);
      const phpScanRe = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b((?:[a-zA-Z_]\w*)?(?:drawer|modal|dialog))\s*\(\s*(['"])([a-zA-Z][\w:-]*)\2/gi;
      let hm;
      while ((hm = phpScanRe.exec(phpCode)) !== null) {
        if (!hm[1]) continue;
        const fnName = hm[1].toLowerCase();
        if (/^(?:open|close|toggle|show|hide)_?(?:drawer|modal|dialog)$/.test(fnName)) continue;
        const prevIdx = prevNonWsIndex(phpCode, hm.index);
        if (prevIdx >= 0 && phpCode[prevIdx] === '.') continue;
        if (prevWordBefore(phpCode, hm.index).toLowerCase() === 'new') continue;
        allIds.add(hm[3]);
      }
    }
  }

  let svelteEachDepth = 0;
  const stack = [];
  let inTemplateCount = 0;
  let inVueForCount = 0;

  for (const tok of markupTokens) {
    if (tok.type === 'svelte-each-open') {
      svelteEachDepth += 1;
      continue;
    }
    if (tok.type === 'svelte-each-close') {
      svelteEachDepth = Math.max(0, svelteEachDepth - 1);
      continue;
    }
    if (tok.type === 'open') {
      const isTemplate = tok.tag === 'template';
      const hasVFor = ext === '.vue' && tok.attrs.has('v-for');
      const idEntry = tok.attrs.get('id');
      const idVal = idEntry && !idEntry.dynamic && !idEntry.boolean ? idEntry.value.trim() : '';

      if (inTemplateCount === 0 && idVal) {
        fileIds.add(idVal);
        allIds.add(idVal);
      }

      if (tok.tag === 'label') {
        const forEntry = tok.attrs.get('for') || tok.attrs.get('htmlfor');
        if (forEntry && !forEntry.boolean) {
          const normalized = normalizeAttrExpr(forEntry.value);
          if (normalized) {
            if (forEntry.dynamic) {
              labelForDynamicIds.add(normalized);
            } else {
              labelForIds.add(forEntry.value.trim());
            }
          }
        }
      }

      const typeVal = (getAttrValue(tok.attrs, 'type') || '').toLowerCase();
      const isSubmitControl =
        (tok.tag === 'button' && (typeVal === 'submit' || typeVal === '')) ||
        (tok.tag === 'input' && typeVal === 'submit');
      if (isSubmitControl) {
        const formAttr = getAttrValue(tok.attrs, 'form');
        if (formAttr && formAttr.trim()) submitFormIds.add(formAttr.trim());
      }

      const modalOpen = tok.attrs.get('data-kiln-modal-open') || tok.attrs.get('data-modal-open');
      if (modalOpen && !modalOpen.dynamic && modalOpen.value.trim()) {
        triggers.push({
          kind: 'modal',
          targetId: modalOpen.value.trim(),
          index: tok.index,
        });
      }
      const drawerOpen = tok.attrs.get('data-kiln-drawer-open');
      if (drawerOpen && !drawerOpen.dynamic && drawerOpen.value.trim()) {
        triggers.push({
          kind: 'drawer',
          targetId: drawerOpen.value.trim(),
          index: tok.index,
        });
      }

      if (!tok.selfClosing) {
        stack.push({ tag: tok.tag, isTemplate, hasVFor, svelteEachDepth });
        if (isTemplate) inTemplateCount += 1;
        if (hasVFor) inVueForCount += 1;
      }
      templateDepthStack.push(inTemplateCount);
    } else if (tok.type === 'close') {
      for (let idx = stack.length - 1; idx >= 0; idx -= 1) {
        if (stack[idx].tag === tok.tag) {
          for (let k = stack.length - 1; k >= idx; k -= 1) {
            const popped = stack.pop();
            if (popped.isTemplate) inTemplateCount = Math.max(0, inTemplateCount - 1);
            if (popped.hasVFor) inVueForCount = Math.max(0, inVueForCount - 1);
          }
          break;
        }
      }
    }
  }

  return { fileIds, labelForIds, labelForDynamicIds, submitFormIds, scripts, stylesheets, triggers, hasVFor: inVueForCount };
}

function analyzeFilePass2(doc, pass1, allIds, host, lang, pushFinding) {
  const { relPath, commentMasked, raw, ext, markupTokens, allTokens } = doc;
  const { labelForIds, labelForDynamicIds, submitFormIds, scripts, stylesheets, triggers } = pass1;

  // 4. Asset load order checks (same file)
  const coreJsIdx = scripts.findIndex((s) => /kiln-ui(?:\.min)?\.js(?:\?|$|#)/i.test(s.src));
  const wpJsIdx = scripts.findIndex((s) => /kiln-ui-wp(?:\.min)?\.js(?:\?|$|#)/i.test(s.src));
  if (coreJsIdx !== -1 && wpJsIdx !== -1 && wpJsIdx > coreJsIdx) {
    pushFinding(
      relPath,
      lineAt(commentMasked, scripts[wpJsIdx].index),
      'wp-js-load-order',
      'error',
      msg(
        lang,
        'kiln-ui-wp.js is loaded after kiln-ui.js; the WordPress adapter will silently exit.',
        'kiln-ui-wp.js 在 kiln-ui.js 之后加载，WordPress 适配层将静默失效。'
      ),
      msg(
        lang,
        'Load kiln-ui-wp(.min).js before kiln-ui(.min).js.',
        '将 kiln-ui-wp(.min).js 移到 kiln-ui(.min).js 之前加载。'
      )
    );
  }

  const coreCssIdx = stylesheets.findIndex((s) => /kiln-ui(?:\.min)?\.css(?:\?|$|#)/i.test(s.href));
  const wpCssIdx = stylesheets.findIndex((s) => /kiln-ui-wp(?:\.min)?\.css(?:\?|$|#)/i.test(s.href));
  if (coreCssIdx !== -1 && wpCssIdx !== -1 && wpCssIdx < coreCssIdx) {
    pushFinding(
      relPath,
      lineAt(commentMasked, stylesheets[wpCssIdx].index),
      'wp-css-load-order',
      'error',
      msg(
        lang,
        'kiln-ui-wp.css is loaded before kiln-ui.css; WordPress compatibility overrides will be shadowed.',
        'kiln-ui-wp.css 在 kiln-ui.css 之前加载，WordPress 兼容覆盖样式将被覆盖失效。'
      ),
      msg(
        lang,
        'Load kiln-ui(.min).css first, then kiln-ui-wp(.min).css after it.',
        '先加载 kiln-ui(.min).css，再加载 kiln-ui-wp(.min).css。'
      )
    );
  }

  // 4. Cross-origin absolute SVG sprite references (markup + script bodies, comments skipped)
  const spriteReportedLines = new Set();
  const reportCrossOriginSprite = (index, matched) => {
    const line = lineAt(raw, index);
    if (spriteReportedLines.has(line)) return;
    spriteReportedLines.add(line);
    pushFinding(
      relPath,
      line,
      'cross-origin-sprite',
      'error',
      msg(
        lang,
        `Absolute URL reference to SVG sprite "${matched}" will render blank icons under browser same-origin rules.`,
        `SVG 精灵图引用了绝对 URL "${matched}"，浏览器同源策略会导致全站图标空白。`
      ),
      msg(
        lang,
        'Serve kiln-ui.svg / kiln-brands.svg from the same origin (e.g. /assets/kiln-ui/icons/kiln-ui.svg).',
        '将 kiln-ui.svg / kiln-brands.svg 部署在同源路径下（如 /assets/kiln-ui/icons/kiln-ui.svg）。'
      )
    );
  };

  for (const tok of allTokens) {
    if (tok.type === 'open') {
      for (const [, entry] of tok.attrs) {
        if (!entry.value) continue;
        const m = entry.value.match(/https?:\/\/[^"'\s)>]*kiln-(?:ui|brands)\.svg(?:#[^"'\s)>]*)?/i);
        if (m) reportCrossOriginSprite(tok.index, m[0]);
      }
    } else if (tok.type === 'raw-script') {
      const cleaned = maskJsComments(tok.text);
      const re = /https?:\/\/[^"'\s`<>)]*kiln-(?:ui|brands)\.svg(?:#[^"'\s`<>)]*)?/gi;
      let m;
      while ((m = re.exec(cleaned)) !== null) {
        reportCrossOriginSprite(tok.index + m.index, m[0]);
      }
    }
  }
  if (ext === '.jsx' || ext === '.tsx') {
    const cleaned = maskJsComments(raw);
    const re = /https?:\/\/[^"'\s`<>)]*kiln-(?:ui|brands)\.svg(?:#[^"'\s`<>)]*)?/gi;
    let m;
    while ((m = re.exec(cleaned)) !== null) {
      reportCrossOriginSprite(m.index, m[0]);
    }
  }

  // 1. Dead modal / drawer trigger targets
  for (const trig of triggers) {
    if (BUILTIN_OVERLAY_IDS.has(trig.targetId)) continue;
    if (!allIds.has(trig.targetId)) {
      const isModal = trig.kind === 'modal';
      pushFinding(
        relPath,
        lineAt(commentMasked, trig.index),
        isModal ? 'missing-modal-target' : 'missing-drawer-target',
        'error',
        msg(
          lang,
          `Trigger references missing ${isModal ? 'modal' : 'drawer'} id "${trig.targetId}".`,
          `触发器指向的${isModal ? '弹窗' : '抽屉'} ID "${trig.targetId}" 不存在。`
        ),
        msg(
          lang,
          `Add a matching id="${trig.targetId}" overlay element or fix the trigger attribute value.`,
          `补充对应 id="${trig.targetId}" 的${isModal ? '弹窗' : '抽屉'}节点，或修正触发器属性值。`
        )
      );
    }
  }

  // DOM walk for full-doc admin root, nested forms, duplicate IDs, save bars, and a11y
  let hasBody = false;
  let hasAdminRoot = false;
  let hasKilnComponent = false;
  let firstInteractiveAttr = null;
  let hasSaveBar = false;
  let hasEditorBar = false;
  let firstSaveBarIndex = -1;
  let firstEditorBarIndex = -1;
  let svelteEachDepth = 0;
  let phpBraceDepth = 0;
  const phpFnStack = [];
  let phpIfSeq = 0;
  const phpBranchStack = [];

  const seenIds = new Map();
  const stack = [];
  const formNodes = [];
  const overlayNodes = [];
  const buttonNodes = [];

  const areBranchesExclusive = (a, b) => {
    const min = Math.min(a.length, b.length);
    for (let i = 0; i < min; i += 1) {
      if (a[i].id === b[i].id && a[i].arm !== b[i].arm) return true;
    }
    return false;
  };

  const trackPhpBlock = (rawCode) => {
    const code = maskJsComments(rawCode).replace(/^\s*php\b/i, '');
    const tokenRe = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\bfunction\s+([A-Za-z_]\w*)\s*\(|\b(if|elseif|else|endif)\b|[{}]/g;
    let m;
    while ((m = tokenRe.exec(code)) !== null) {
      const tok = m[0];
      if (tok[0] === '"' || tok[0] === "'") continue;
      if (m[1]) {
        phpFnStack.push({ name: m[1], startDepth: phpBraceDepth });
      } else if (m[2]) {
        const kw = m[2];
        let pos = tokenRe.lastIndex;
        while (pos < code.length && /\s/.test(code[pos])) pos += 1;
        if (kw === 'if' || kw === 'elseif') {
          if (code[pos] === '(') {
            let depth = 1;
            pos += 1;
            while (pos < code.length && depth > 0) {
              const ch = code[pos];
              if (ch === '"' || ch === "'") {
                pos += 1;
                while (pos < code.length) {
                  if (code[pos] === '\\') { pos += 2; continue; }
                  if (code[pos] === ch) { pos += 1; break; }
                  pos += 1;
                }
                continue;
              }
              if (ch === '(') depth += 1;
              else if (ch === ')') depth -= 1;
              pos += 1;
            }
            while (pos < code.length && /\s/.test(code[pos])) pos += 1;
            if (code[pos] === ':') {
              if (kw === 'if') {
                phpIfSeq += 1;
                phpBranchStack.push({ id: phpIfSeq, arm: 0, alt: true });
              } else {
                const top = phpBranchStack.at(-1);
                if (top && top.alt) top.arm += 1;
              }
            }
          }
        } else if (kw === 'else' && code[pos] === ':') {
          const top = phpBranchStack.at(-1);
          if (top && top.alt) top.arm += 1;
        } else if (kw === 'endif') {
          for (let k = phpBranchStack.length - 1; k >= 0; k -= 1) {
            if (phpBranchStack[k].alt) {
              phpBranchStack.splice(k, 1);
              break;
            }
          }
        }
      } else if (tok === '{') {
        phpBraceDepth += 1;
      } else if (tok === '}') {
        phpBraceDepth = Math.max(0, phpBraceDepth - 1);
        while (phpFnStack.length && phpBraceDepth <= phpFnStack.at(-1).startDepth) {
          phpFnStack.pop();
        }
      }
    }
  };

  for (const tok of markupTokens) {
    if (tok.type === 'php-block') {
      trackPhpBlock(tok.code);
      continue;
    }
    if (tok.type === 'svelte-each-open') {
      svelteEachDepth += 1;
      continue;
    }
    if (tok.type === 'svelte-each-close') {
      svelteEachDepth = Math.max(0, svelteEachDepth - 1);
      continue;
    }
    if (tok.type === 'text') {
      for (let k = stack.length - 1; k >= 0; k -= 1) {
        if (stack[k].tag === 'button') {
          if (stack[k].svgDepth === 0) stack[k].hasVisibleText = true;
          break;
        }
      }
      continue;
    }
    if (tok.type === 'open') {
      const { tag, attrs, classes, index, selfClosing } = tok;
      if (tag === 'body') hasBody = true;
      if (classes.has('kiln-admin')) hasAdminRoot = true;
      for (const cls of classes) {
        if (KILN_COMPONENT_CLASSES.has(cls)) {
          hasKilnComponent = true;
          break;
        }
      }
      if (classes.has('kiln-save-bar')) {
        if (!hasSaveBar) firstSaveBarIndex = index;
        hasSaveBar = true;
      }
      if (classes.has('kiln-editor-bar')) {
        if (!hasEditorBar) firstEditorBarIndex = index;
        hasEditorBar = true;
      }

      const inTemplate = stack.some((n) => n.tag === 'template');
      const inLoop = svelteEachDepth > 0 || (ext === '.vue' && (attrs.has('v-for') || stack.some((n) => n.hasVFor)));
      const inLabel = stack.some((n) => n.tag === 'label');
      const inMetabox = stack.some((n) => n.classes.has('kiln-admin--metabox')) || classes.has('kiln-admin--metabox');

      // Track first interactive Kiln attribute for missing-kiln-js check
      if (!inTemplate && !firstInteractiveAttr) {
        for (const key of attrs.keys()) {
          if (KILN_INTERACTIVE_ATTRS.has(key)) {
            firstInteractiveAttr = { attr: key, index };
            break;
          }
        }
      }

      // Inline native dialog calls in on* event attributes
      for (const [attrName, attrEntry] of attrs) {
        if (!/^on:?[a-z]+$/.test(attrName)) continue;
        if (attrEntry.boolean || !attrEntry.value) continue;
        if (NATIVE_DIALOG_CALL_RE.test(attrEntry.value)) {
          pushFinding(
            relPath,
            lineAt(commentMasked, index),
            'inline-native-handler',
            'error',
            msg(
              lang,
              `Inline event handler "${attrEntry.rawName}" invokes a native alert()/confirm()/prompt() dialog.`,
              `内联事件属性 "${attrEntry.rawName}" 调用了原生 alert()/confirm()/prompt() 弹窗。`
            ),
            msg(
              lang,
              'Replace native browser dialogs with KilnUI.confirm(), KilnUI.prompt(), or KilnUI.toast.show().',
              '改用 KilnUI.confirm()、KilnUI.prompt() 或 KilnUI.toast.show() 替代原生弹窗。'
            )
          );
          break;
        }
      }

      // .kiln-table missing data-kiln-table="adaptive|compare" on self or ancestor
      const tableModeEntry = attrs.get('data-kiln-table');
      const hasValidTableMode = Boolean(
        tableModeEntry &&
        !tableModeEntry.boolean &&
        (tableModeEntry.dynamic || /^(?:adaptive|compare)$/i.test(tableModeEntry.value.trim()))
      );
      if (classes.has('kiln-table') && !inTemplate) {
        const ancestorHasMode = stack.some((n) => n.hasTableMode);
        if (!hasValidTableMode && !ancestorHasMode) {
          pushFinding(
            relPath,
            lineAt(commentMasked, index),
            'table-missing-mode',
            'warn',
            msg(
              lang,
              '.kiln-table is missing data-kiln-table="adaptive" or "compare" on itself or an ancestor.',
              '.kiln-table 自身及祖先容器均未声明 data-kiln-table="adaptive" 或 "compare"。'
            ),
            msg(
              lang,
              'Add data-kiln-table="adaptive" for CRUD tables or data-kiln-table="compare" for pinned matrices on the card/table wrapper.',
              '在所在卡片或表格包裹容器上补充 data-kiln-table="adaptive"（CRUD 列表）或 "compare"（对比矩阵）。'
            )
          );
        }
      }

      // Primary button placed inside .kiln-modal__body / .kiln-drawer__body instead of __foot
      if (classes.has('kiln-btn--primary') && !inTemplate) {
        const inOverlayBody = stack.some(
          (n) => n.classes.has('kiln-modal__body') || n.classes.has('kiln-drawer__body')
        );
        if (inOverlayBody) {
          pushFinding(
            relPath,
            lineAt(commentMasked, index),
            'overlay-primary-in-body',
            'warn',
            msg(
              lang,
              'Primary button (.kiln-btn--primary) is placed inside a modal/drawer body instead of __foot.',
              '主操作按钮（.kiln-btn--primary）被放置在弹窗/抽屉的 __body 内，应移至 __foot。'
            ),
            msg(
              lang,
              'Move the primary action button into .kiln-modal__foot or .kiln-drawer__foot (use form="<id>" if submitting a form inside __body).',
              '将主操作按钮移至 .kiln-modal__foot 或 .kiln-drawer__foot（如需提交 __body 内表单，请使用 form="<id>" 关联）。'
            )
          );
        }
      }

      // 2. Duplicate static IDs (skip template, comments, loop scopes, dynamic expressions,
      // and mutually exclusive PHP functions / if-else branches)
      const idEntry = attrs.get('id');
      const idVal = idEntry && !idEntry.dynamic && !idEntry.boolean ? idEntry.value.trim() : '';
      if (!inTemplate && !inLoop && idVal) {
        const fnScope = ext === '.php' ? (phpFnStack.at(-1)?.name || '') : '';
        const branchSnap = ext === '.php' ? phpBranchStack.map((b) => ({ id: b.id, arm: b.arm })) : [];
        const idKey = fnScope ? `${fnScope}::${idVal}` : idVal;
        const priorList = seenIds.get(idKey) || [];
        const conflict = priorList.find((prev) => !areBranchesExclusive(prev.branches, branchSnap));
        if (conflict) {
          pushFinding(
            relPath,
            lineAt(commentMasked, index),
            'duplicate-id',
            'error',
            msg(
              lang,
              `Duplicate id "${idVal}" (first defined at line ${conflict.line}).`,
              `检测到重复的 id "${idVal}"（首次出现于第 ${conflict.line} 行）。`
            ),
            msg(
              lang,
              'Ensure every static DOM id is unique within the page so labels, modals, and ARIA links resolve reliably.',
              '确保同页静态 id 唯一，避免 label、弹窗与 ARIA 引用错乱。'
            )
          );
        } else {
          priorList.push({ line: lineAt(commentMasked, index), branches: branchSnap });
          seenIds.set(idKey, priorList);
        }
      }

      // 1. Nested <form> (or <form> inside WP metabox)
      if (tag === 'form') {
        const parentForm = stack.find((n) => n.tag === 'form');
        if (parentForm && !inTemplate) {
          pushFinding(
            relPath,
            lineAt(commentMasked, index),
            'nested-form',
            'error',
            msg(
              lang,
              'Nested <form> element is invalid HTML and breaks submission.',
              '检测到嵌套的 <form> 元素，违反 HTML 规范并会导致表单提交异常。'
            ),
            msg(
              lang,
              'Flatten the markup so forms are siblings, or attach external controls using the form="<id>" attribute.',
              '将嵌套表单拆平为兄弟节点，或通过 form="<id>" 关联外部控件。'
            )
          );
        } else if (host === 'wp' && inMetabox && !inTemplate) {
          pushFinding(
            relPath,
            lineAt(commentMasked, index),
            'nested-form',
            'error',
            msg(
              lang,
              'WordPress edit screens wrap meta boxes in <form id="post">; do not add a <form> inside .kiln-admin--metabox.',
              'WordPress 编辑页外层已包裹 <form id="post">，禁止在 .kiln-admin--metabox 内再写 <form>。'
            ),
            msg(
              lang,
              'Remove the inner <form> tag and rely on the outer WordPress post form.',
              '移除内层 <form> 标签，直接复用外层 WordPress 表单。'
            )
          );
        }
      }

      // Track <svg> inside <button>
      if (tag === 'svg') {
        for (let k = stack.length - 1; k >= 0; k -= 1) {
          if (stack[k].tag === 'button') {
            stack[k].hasSvg = true;
            if (!selfClosing) stack[k].svgDepth += 1;
            break;
          }
        }
      }

      // 3. Form control labeling
      if ((tag === 'input' || tag === 'select' || tag === 'textarea') && !inTemplate) {
        const typeVal = (getAttrValue(attrs, 'type') || '').toLowerCase();
        const skipInput = tag === 'input' && (NON_LABEL_INPUT_TYPES.has(typeVal) || attrs.has('hidden'));
        if (!skipInput) {
          const rawIdExpr = idEntry && !idEntry.boolean ? normalizeAttrExpr(idEntry.value) : '';
          const hasForLabel = Boolean(
            (idVal && labelForIds.has(idVal)) ||
            (rawIdExpr && labelForDynamicIds.has(rawIdExpr))
          );
          if (!inLabel && !hasForLabel && !hasAnyLabelAttr(attrs)) {
            pushFinding(
              relPath,
              lineAt(commentMasked, index),
              'form-control-no-label',
              'warn',
              msg(
                lang,
                `<${tag}> control is missing an associated <label>, aria-label, or aria-labelledby.`,
                `<${tag}> 控件缺少关联的 <label>、aria-label 或 aria-labelledby。`
              ),
              msg(
                lang,
                'Wrap the control in a <label>, link <label for="...">, or add aria-label.',
                '使用 <label> 包裹该控件、配置 <label for="...">，或补充 aria-label。'
              )
            );
          }
        }
      }

      const node = {
        tag,
        attrs,
        classes,
        index,
        hasVFor: ext === '.vue' && attrs.has('v-for'),
        hasSvg: false,
        svgDepth: 0,
        hasVisibleText: false,
        hasSrOnlyText: false,
        hasSubmit: false,
        hasDialogRole: false,
        hasDialogLabel: false,
        isOverlayRoot: classes.has('kiln-modal') || classes.has('kiln-drawer'),
        isOverlayDialog: classes.has('kiln-modal__dialog') || classes.has('kiln-drawer__panel'),
        hasTableMode: hasValidTableMode,
        inTemplate,
      };

      // Update enclosing <button> with sr-only / img alt / text metadata
      for (let k = stack.length - 1; k >= 0; k -= 1) {
        if (stack[k].tag === 'button') {
          if (classes.has('kiln-sr-only')) stack[k].hasSrOnlyText = true;
          if (tag === 'img' && hasStaticAttrValue(attrs, 'alt')) stack[k].hasVisibleText = true;
          break;
        }
      }

      // Check submit button/input for enclosing form
      const typeVal = (getAttrValue(attrs, 'type') || '').toLowerCase();
      if (
        (tag === 'button' && (typeVal === 'submit' || typeVal === '')) ||
        (tag === 'input' && typeVal === 'submit')
      ) {
        for (let k = stack.length - 1; k >= 0; k -= 1) {
          if (stack[k].tag === 'form') {
            stack[k].hasSubmit = true;
            break;
          }
        }
      }

      // Overlay role & accessible name tracking
      const roleVal = (getAttrValue(attrs, 'role') || '').toLowerCase();
      const isDialogRole = roleVal === 'dialog' || roleVal === 'alertdialog';
      const hasDialogName = hasStaticAttrValue(attrs, 'aria-labelledby') || hasStaticAttrValue(attrs, 'aria-label')
        || (attrs.get('aria-labelledby')?.dynamic || attrs.get('aria-label')?.dynamic);
      if (node.isOverlayRoot && !inTemplate) {
        if (isDialogRole) node.hasDialogRole = true;
        if (hasDialogName) node.hasDialogLabel = true;
      }
      if ((node.isOverlayDialog || isDialogRole) && !inTemplate) {
        for (let k = stack.length - 1; k >= 0; k -= 1) {
          if (stack[k].isOverlayRoot) {
            if (isDialogRole) stack[k].hasDialogRole = true;
            if (hasDialogName) stack[k].hasDialogLabel = true;
            break;
          }
        }
      }

      if (tag === 'button' && !inTemplate) buttonNodes.push(node);
      if (tag === 'form' && !inTemplate) formNodes.push(node);
      if (node.isOverlayRoot && !inTemplate) overlayNodes.push(node);

      if (!selfClosing) {
        stack.push(node);
      } else if (tag === 'input' || tag === 'button') {
        // Already handled submit check above
      }
    } else if (tok.type === 'close') {
      if (tok.tag === 'svg') {
        for (let k = stack.length - 1; k >= 0; k -= 1) {
          if (stack[k].tag === 'button' && stack[k].svgDepth > 0) {
            stack[k].svgDepth -= 1;
            break;
          }
        }
      }
      for (let idx = stack.length - 1; idx >= 0; idx -= 1) {
        if (stack[idx].tag === tok.tag) {
          stack.length = idx;
          break;
        }
      }
    }
  }

  // 1. Full document missing .kiln-admin root
  if (hasBody && hasKilnComponent && !hasAdminRoot) {
    pushFinding(
      relPath,
      1,
      'missing-admin-root',
      'warn',
      msg(
        lang,
        'Full HTML document uses Kiln UI components without a .kiln-admin root container.',
        '完整 HTML 文档使用了 Kiln UI 组件，但缺少 .kiln-admin 根容器。'
      ),
      msg(
        lang,
        'Wrap your admin content in <div class="kiln-admin"> (or <div class="wrap kiln-admin"> on WordPress).',
        '用 <div class="kiln-admin"> 包裹后台内容（WordPress 使用 <div class="wrap kiln-admin">）。'
      )
    );
  }

  // 4. Full HTML document using interactive data-kiln-* attributes without kiln-ui(.min).js
  const hasWpEnqueue = /KilnAssets::enqueue\b/.test(raw) || /wp_enqueue_script\s*\([^)]*kiln-ui/i.test(raw);
  if (
    hasBody &&
    ext !== '.vue' &&
    ext !== '.svelte' &&
    ext !== '.jsx' &&
    ext !== '.tsx' &&
    firstInteractiveAttr &&
    coreJsIdx === -1 &&
    !hasWpEnqueue
  ) {
    pushFinding(
      relPath,
      lineAt(commentMasked, firstInteractiveAttr.index),
      'missing-kiln-js',
      'warn',
      msg(
        lang,
        `Full HTML document uses interactive attribute "${firstInteractiveAttr.attr}" without loading kiln-ui(.min).js.`,
        `完整 HTML 文档使用了交互属性 "${firstInteractiveAttr.attr}"，但未引入 kiln-ui(.min).js。`
      ),
      msg(
        lang,
        'Include <script src="assets/kiln-ui/js/kiln-ui.min.js" defer></script> (load kiln-ui-wp.min.js before it on WordPress).',
        '引入 <script src="assets/kiln-ui/js/kiln-ui.min.js" defer></script>（WordPress 需在其前加载 kiln-ui-wp.min.js）。'
      )
    );
  }

  // 2. Mixed .kiln-save-bar and .kiln-editor-bar
  if (hasSaveBar && hasEditorBar) {
    pushFinding(
      relPath,
      lineAt(commentMasked, Math.max(firstSaveBarIndex, firstEditorBarIndex)),
      'mixed-save-bars',
      'warn',
      msg(
        lang,
        'Page mixes .kiln-save-bar and .kiln-editor-bar on the same screen.',
        '同一页面混用了 .kiln-save-bar 与 .kiln-editor-bar。'
      ),
      msg(
        lang,
        'Use .kiln-save-bar for multi-section settings forms or .kiln-editor-bar for split editors, not both.',
        '多分组设置页统一使用 .kiln-save-bar，分栏编辑器统一使用 .kiln-editor-bar，不要混用。'
      )
    );
  }

  // 2. Unsaved-guarded form missing submit button or save/editor bar
  for (const formNode of formNodes) {
    if (!formNode.attrs.has('data-kiln-unsaved-guard')) continue;
    const idVal = getAttrValue(formNode.attrs, 'id');
    const linkedSubmit = Boolean(idVal && submitFormIds.has(idVal.trim()));
    if (!formNode.hasSubmit && !linkedSubmit && !hasSaveBar && !hasEditorBar) {
      pushFinding(
        relPath,
        lineAt(commentMasked, formNode.index),
        'unsaved-form-no-submit',
        'warn',
        msg(
          lang,
          'form[data-kiln-unsaved-guard] has no submit button or paired .kiln-save-bar / .kiln-editor-bar.',
          'form[data-kiln-unsaved-guard] 缺少提交按钮或配对的 .kiln-save-bar / .kiln-editor-bar。'
        ),
        msg(
          lang,
          'Add a <button type="submit"> inside the form (or link one with form="<id>") or pair a save/editor bar.',
          '在表单内补充 <button type="submit">（或通过 form="<id>" 关联），或配对保存栏/编辑栏。'
        )
      );
    }
  }

  // 3. Icon-only buttons without accessible name
  for (const btn of buttonNodes) {
    const isIconBtn = btn.classes.has('kiln-btn--icon') || (btn.hasSvg && !btn.hasVisibleText);
    if (!isIconBtn) continue;
    if (btn.hasSrOnlyText || hasAnyLabelAttr(btn.attrs)) continue;
    pushFinding(
      relPath,
      lineAt(commentMasked, btn.index),
      'icon-button-no-label',
      'warn',
      msg(
        lang,
        'Icon-only <button> is missing aria-label or title.',
        '纯图标 <button> 缺少 aria-label 或 title 无障碍名称。'
      ),
      msg(
        lang,
        'Add a concise aria-label (or title / .kiln-sr-only text) describing the button action.',
        '添加简短的 aria-label（或 title / .kiln-sr-only 文本）说明按钮作用。'
      )
    );
  }

  // 3. Modal / drawer dialog role & label
  for (const overlay of overlayNodes) {
    if (overlay.hasDialogRole && overlay.hasDialogLabel) continue;
    const missingParts = [];
    if (!overlay.hasDialogRole) missingParts.push('role="dialog"');
    if (!overlay.hasDialogLabel) missingParts.push('aria-labelledby / aria-label');
    const kind = overlay.classes.has('kiln-drawer') ? 'drawer' : 'modal';
    pushFinding(
      relPath,
      lineAt(commentMasked, overlay.index),
      'dialog-missing-a11y',
      'warn',
      msg(
        lang,
        `.kiln-${kind} overlay is missing ${missingParts.join(' and ')}.`,
        `.kiln-${kind} 浮层缺少 ${missingParts.join(' 与 ')}。`
      ),
      msg(
        lang,
        'Set role="dialog" (or "alertdialog") and aria-labelledby pointing to the overlay title.',
        '补充 role="dialog"（或 "alertdialog"）并将 aria-labelledby 指向标题 id。'
      )
    );
  }
}

export function verifyRuntime(targets, options = {}) {
  const host = options.host || 'web';
  const strict = Boolean(options.strict);
  const lang = resolveLang(options.lang);
  if (!['web', 'wp'].includes(host)) {
    throw new Error(`Invalid host "${host}". Expected "web" or "wp".`);
  }
  if (!['en', 'zh'].includes(lang)) {
    throw new Error(`Invalid lang "${lang}". Expected "en" or "zh".`);
  }

  const { base, files, configPath } = collectTargets(targets, options);
  if (!files.length) {
    throw new Error(msg(lang, 'No matching source files were scanned.', '未扫描到任何匹配的业务文件。'));
  }
  const allIds = new Set();
  const docs = files.map((filePath) => parseSingleFile(filePath, toPosix(path.relative(base, filePath))));
  const hasMarkupFiles = docs.some((doc) => !doc.isScript);
  const pass1Results = docs.map((doc) => (doc.isScript ? null : analyzeFilePass1(doc, allIds)));

  const findings = [];
  const pushFinding = (file, line, rule, severity, message, fix) => {
    findings.push({ file, line, rule, severity, message, fix });
  };

  docs.forEach((doc, idx) => {
    if (doc.isScript) {
      analyzeScriptFile(doc, allIds, hasMarkupFiles, lang, pushFinding);
    } else {
      analyzeFilePass2(doc, pass1Results[idx], allIds, host, lang, pushFinding);
    }
  });

  const checks = {};
  for (const [category, ruleSet] of Object.entries(CHECK_CATEGORIES)) {
    const catFindings = findings.filter((f) => ruleSet.has(f.rule));
    const catErrors = catFindings.filter((f) => f.severity === 'error').length;
    const catWarnings = catFindings.filter((f) => f.severity === 'warn').length;
    checks[category] = {
      status: catErrors > 0 ? 'fail' : catWarnings > 0 ? 'warn' : 'pass',
      errors: catErrors,
      warnings: catWarnings,
    };
  }

  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.filter((f) => f.severity === 'warn').length;
  const score = Math.max(0, 100 - errors * 15 - warnings * 5);
  const status = errors > 0 ? 'fail' : warnings > 0 ? 'warn' : 'pass';
  const passed = strict ? status === 'pass' : status !== 'fail';

  return {
    status,
    score,
    host,
    strict,
    lang,
    passed,
    config: configPath,
    scannedFiles: docs.length,
    checks,
    findings,
    summary: {
      errors,
      warnings,
      total: findings.length,
    },
  };
}

const USAGE = 'Usage: node scripts/verify-runtime.mjs <dir-or-file...> [--host web|wp] [--exclude <pattern>] [--config <file>] [--strict] [--json] [--lang en|zh] [-h|--help]';

export function runVerifyCli(argv = process.argv.slice(2)) {
  const targets = [];
  const options = { host: 'web', strict: false, exclude: [] };
  let asJson = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      console.log(USAGE);
      return;
    }
    if (arg === '--strict') {
      options.strict = true;
    } else if (arg === '--json') {
      asJson = true;
    } else if (arg === '--exclude' && argv[i + 1] && !argv[i + 1].startsWith('-')) {
      options.exclude.push(argv[++i]);
    } else if (arg.startsWith('--exclude=')) {
      options.exclude.push(arg.slice('--exclude='.length));
    } else if (arg === '--config' && argv[i + 1] && !argv[i + 1].startsWith('-')) {
      options.config = argv[++i];
    } else if (arg.startsWith('--config=')) {
      options.config = arg.slice('--config='.length);
    } else if ((arg === '--host' || arg === '--lang') && argv[i + 1] && !argv[i + 1].startsWith('-')) {
      options[arg.slice(2)] = argv[++i];
    } else if (arg.startsWith('--host=')) {
      options.host = arg.slice('--host='.length);
    } else if (arg.startsWith('--lang=')) {
      options.lang = arg.slice('--lang='.length);
    } else if (!arg.startsWith('-')) {
      targets.push(arg);
    } else {
      throw new Error(USAGE);
    }
  }

  if (!targets.length) throw new Error(USAGE);
  const report = verifyRuntime(targets.length === 1 ? targets[0] : targets, options);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `Kiln UI runtime verify: ${report.status.toUpperCase()} (${report.score}/100) ` +
      `host=${report.host} files=${report.scannedFiles} errors=${report.summary.errors} warnings=${report.summary.warnings}`
    );
    for (const f of report.findings) {
      console.log(`[${f.severity}] ${f.file}:${f.line} ${f.rule} — ${f.message}`);
      console.log(`  fix: ${f.fix}`);
    }
  }
  process.exitCode = report.passed ? 0 : 1;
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

if (isMainEntry(import.meta.url)) {
  try {
    runVerifyCli();
  } catch (err) {
    if (process.argv.includes('--json')) {
      console.log(JSON.stringify({ status: 'fail', passed: false, error: err.message }));
    } else {
      console.error(err.message);
    }
    process.exitCode = 2;
  }
}
