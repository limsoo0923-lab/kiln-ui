#!/usr/bin/env node
// Live browser DOM & stylesheet forensics inspector for Kiln UI (zero dependencies, CDP).
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_DESKTOP = { width: 1440, height: 900 };
const DEFAULT_MOBILE = { width: 390, height: 844 };

function resolveLang(explicit) {
  if (explicit !== undefined && explicit !== null && explicit !== '') {
    return explicit;
  }
  const envLang = process.env.KILN_LANG;
  return envLang === 'en' || envLang === 'zh' ? envLang : 'en';
}

function trMsg(lang, en, zh) {
  return lang === 'zh' ? zh : en;
}

function findChromeBinary(explicit) {
  if (explicit) {
    if (!fs.existsSync(explicit)) {
      throw new Error(`Chrome binary not found at --chrome path: ${explicit}`);
    }
    return explicit;
  }
  const envBin = process.env.CHROME_BIN;
  if (envBin && fs.existsSync(envBin)) return envBin;

  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ];
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  for (const name of ['google-chrome', 'chromium', 'chromium-browser']) {
    const res = spawnSync('which', [name], { encoding: 'utf8' });
    if (res.status === 0 && res.stdout.trim()) return res.stdout.trim();
  }
  return null;
}

function launchChrome(chromeBin, userDataDir, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const args = [
      '--headless=new',
      '--remote-debugging-port=0',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-background-networking',
      ...(process.env.CI || process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ];
    const proc = spawn(chromeBin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        proc.kill('SIGKILL');
        reject(new Error(`Timed out waiting for Chrome DevTools endpoint.\n${stderr}`));
      }
    }, timeoutMs);

    proc.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });

    proc.on('exit', (code, signal) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Chrome exited early (code=${code}, signal=${signal}).\n${stderr}`));
      }
    });

    proc.stderr.setEncoding('utf8');
    proc.stderr.on('data', (chunk) => {
      stderr += chunk;
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m && !settled) {
        settled = true;
        clearTimeout(timer);
        const wsUrl = new URL(m[1]);
        resolve({ proc, port: wsUrl.port });
      }
    });
  });
}

async function getPageWsUrl(debugPort) {
  const listUrl = `http://127.0.0.1:${debugPort}/json/list`;
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(listUrl);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry briefly
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Could not obtain Chrome page WebSocket URL');
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ws = null;
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => resolve(), { once: true });
      ws.addEventListener('error', (err) => reject(err?.error || new Error('CDP WebSocket error')), { once: true });
      ws.addEventListener('message', (event) => {
        const msg = JSON.parse(String(event.data));
        if (msg.id) {
          const entry = this.pending.get(msg.id);
          if (!entry) return;
          this.pending.delete(msg.id);
          if (msg.error) entry.reject(new Error(`${msg.error.message} (${JSON.stringify(msg.error.data || '')})`));
          else entry.resolve(msg.result);
          return;
        }
        if (msg.method) {
          const fns = this.listeners.get(msg.method);
          if (fns) {
            for (const fn of [...fns]) fn(msg.params);
          }
        }
      });
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
    return () => this.listeners.get(method)?.delete(fn);
  }

  send(method, params = {}, timeoutMs = 15000) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression, awaitPromise = true, timeoutMs = 15000) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise,
    }, timeoutMs);
    if (res.exceptionDetails) {
      const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
      throw new Error(`Page eval error: ${desc}`);
    }
    return res.result?.value;
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
  }
}

async function waitForPageLoad(cdp, url, timeoutMs = 20000) {
  let loadResolve;
  const loaded = new Promise((resolve) => {
    loadResolve = resolve;
  });
  const offLoad = cdp.on('Page.loadEventFired', () => loadResolve());
  try {
    await cdp.send('Page.navigate', { url }, timeoutMs);
    await Promise.race([
      loaded,
      new Promise((_, reject) => setTimeout(() => reject(new Error(`Load timeout: ${url}`)), timeoutMs)),
    ]);
  } finally {
    offLoad();
  }
  await cdp.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
}

async function setViewport(cdp, width, height, mobile = false) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  });
  await cdp.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
}

function parseViewport(raw, label) {
  const m = String(raw || '').trim().match(/^(\d{2,5})x(\d{2,5})$/i);
  if (!m) throw new Error(`Invalid ${label} "${raw}". Expected WxH (e.g. 1440x900).`);
  const width = Number(m[1]);
  const height = Number(m[2]);
  if (width < 200 || height < 200 || width > 5000 || height > 5000) {
    throw new Error(`Out-of-range ${label} "${raw}".`);
  }
  return { width, height };
}

function slugFromUrl(rawUrl, index) {
  try {
    const u = new URL(rawUrl);
    const joined = `${u.hostname || 'local'}${u.pathname || ''}`
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    return `${String(index + 1).padStart(2, '0')}-${(joined || 'page').slice(0, 48)}`;
  } catch {
    return `${String(index + 1).padStart(2, '0')}-page`;
  }
}

export function buildProbeScript(options = {}) {
  const host = options.host === 'wp' ? 'wp' : 'web';
  const lang = resolveLang(options.lang);
  const config = JSON.stringify({ host, lang });

  return `(() => {
  const CONFIG = ${config};
  const isZh = CONFIG.lang === 'zh';
  const t = (en, zh) => (isZh ? zh : en);
  const findings = [];
  const crossOriginSheets = [];
  const stats = {
    stylesheetsTotal: 0,
    kilnStylesheets: 0,
    customRules: 0,
    checkedElements: 0,
    svgUsesChecked: 0,
  };

  const add = (severity, rule, message, details = {}) => {
    findings.push({ severity, rule, message, ...details });
  };

  // Offscreen canvas color normalizer (zero DOM mutations).
  let colorCtx = null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    colorCtx = canvas.getContext('2d');
  } catch {
    colorCtx = null;
  }
  const normalizeColor = (val) => {
    if (!val || !colorCtx) return null;
    const trimmed = String(val).trim();
    if (!trimmed) return null;
    colorCtx.fillStyle = '#010203';
    colorCtx.fillStyle = trimmed;
    const a = colorCtx.fillStyle;
    colorCtx.fillStyle = '#fefdfc';
    colorCtx.fillStyle = trimmed;
    const b = colorCtx.fillStyle;
    return a === b ? a.toLowerCase() : null;
  };
  const isTransparent = (colorStr) => {
    if (!colorStr) return true;
    const s = String(colorStr).trim().toLowerCase();
    return s === 'transparent' || s === 'rgba(0, 0, 0, 0)' || s === 'rgba(0,0,0,0)';
  };
  const isVisible = (el) => {
    if (!el || el.nodeType !== 1) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const describeEl = (el) => {
    if (!el || el.nodeType !== 1) return '';
    const parts = [];
    let cur = el;
    let depth = 0;
    while (cur && cur.nodeType === 1 && depth < 4) {
      let part = cur.tagName.toLowerCase();
      if (cur.id) {
        part += '#' + cur.id;
        parts.unshift(part);
        break;
      }
      const cls = [...(cur.classList || [])].slice(0, 3);
      if (cls.length) part += '.' + cls.join('.');
      parts.unshift(part);
      cur = cur.parentElement;
      depth += 1;
    }
    return parts.join(' > ');
  };

  // Utility class detectors aligned with scripts/audit-plugin.mjs.
  const STRONG_UTILITY_PREFIX_RE = /^(?:(?:sm|md|lg|xl|2xl|hover|focus|dark|active):)+(?:flex|grid|block|hidden|p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|w|h|bg|text|border|rounded|shadow|grid-cols|col-span|items|justify)(?:$|-|\\[)/;
  const STRONG_UTILITY_ARBITRARY_RE = /^(?:p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|w|h|min-w|max-w|bg|text|border|rounded)-\\[[^\\]]+\\]$/;
  const STRONG_BOOTSTRAP_UTILITY_RE = /^(?:d-flex|d-grid|d-inline-flex|d-none|justify-content-(?:between|center|end|start)|align-items-(?:center|start|end)|flex-column|row-cols-\\d+|col-(?:sm|md|lg|xl)-\\d+|btn-primary|btn-secondary|btn-outline-\\w+|form-control|form-select|card-body|card-header)$/;
  const TAILWIND_SCALE_UTILITY_RE = /^(?:p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y|w|h|min-w|max-w|min-h|max-h)-(?:\\d+(?:\\.\\d+)?|px|full|screen|fit)$/;
  const TAILWIND_COLOR_UTILITY_RE = /^(?:bg|text|border|ring|divide)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)(?:\\/\\d+)?$/;
  const TAILWIND_TOKEN_UTILITY_RE = /^(?:bg-white|bg-black|bg-transparent|text-white|text-black|text-xs|text-sm|text-base|text-lg|text-xl|text-2xl|text-3xl|font-medium|font-semibold|font-bold|rounded-sm|rounded-md|rounded-lg|rounded-xl|rounded-2xl|rounded-full|shadow-xs|shadow-sm|shadow-md|shadow-lg|shadow-xl|flex-col|flex-row|items-center|items-start|items-end|justify-between|justify-center|justify-end|grid-cols-\\d+|col-span-\\d+|shrink-0|flex-1)$/;
  const WEAK_UTILITY_RE = /^(?:flex|grid)$/;

  const detectUtilities = (tokens) => {
    const strong = [];
    const standard = [];
    const weak = [];
    const seen = new Set();
    for (const raw of tokens) {
      const tok = String(raw || '').trim();
      if (!tok || tok.startsWith('kiln-') || seen.has(tok)) continue;
      seen.add(tok);
      if (STRONG_UTILITY_PREFIX_RE.test(tok) || STRONG_UTILITY_ARBITRARY_RE.test(tok) || STRONG_BOOTSTRAP_UTILITY_RE.test(tok)) {
        strong.push(tok);
      } else if (TAILWIND_SCALE_UTILITY_RE.test(tok) || TAILWIND_COLOR_UTILITY_RE.test(tok) || TAILWIND_TOKEN_UTILITY_RE.test(tok)) {
        standard.push(tok);
      } else if (WEAK_UTILITY_RE.test(tok)) {
        weak.push(tok);
      }
    }
    const matched = (strong.length > 0 || standard.length > 0) ? [...strong, ...standard, ...weak] : [];
    return (strong.length >= 1 || matched.length >= 2) ? matched.slice(0, 4) : [];
  };

  // 1. Root & asset sanity checks.
  const adminRoots = [...document.querySelectorAll('.kiln-admin')];
  if (!adminRoots.length) {
    add('error', 'missing-admin-root', t(
      'Page is missing a .kiln-admin root container.',
      '页面缺少 .kiln-admin 根容器。'
    ));
  }
  if (CONFIG.host === 'wp' && document.querySelector('.kiln-app, .kiln-standalone')) {
    add('error', 'wp-shell-leak', t(
      'WordPress host must not render .kiln-app or .kiln-standalone.',
      'WordPress 宿主禁止渲染 .kiln-app 或 .kiln-standalone。'
    ));
  }

  const rootProbeEl = adminRoots[0] || document.documentElement;
  const rootPrimary = getComputedStyle(rootProbeEl).getPropertyValue('--kiln-primary').trim();
  const hasInteractiveAttrs = Boolean(document.querySelector('[data-kiln-modal-open], [data-kiln-drawer-open], [data-kiln-tabs], [data-kiln-segmented], [data-kiln-listbox], [data-kiln-combobox], [data-kiln-repeater], [data-kiln-tag-input], [data-kiln-otp], [data-kiln-dropzone], [data-kiln-date-range], [data-kiln-date-picker], [data-kiln-tree], [data-kiln-table]'));
  if (hasInteractiveAttrs && !window.KilnUI) {
    add('warn', 'missing-kiln-js', t(
      'Interactive data-kiln-* attributes found, but window.KilnUI is not loaded.',
      '页面存在交互 data-kiln-* 属性，但 window.KilnUI 未加载。'
    ));
  }

  // 2. Stylesheet forensics.
  const isAllowedRootOverride = (selector, style) => {
    const trimmed = selector.trim();
    if (trimmed === ':where(.kiln-admin a)') {
      return style.length === 1 && style[0] === 'text-decoration' && style.getPropertyValue('text-decoration').trim() === 'none';
    }
    if (!/^\\.\\w[\\w-]*\\.kiln-admin$|^\\.kiln-admin\\.\\w[\\w-]*$/.test(trimmed)) return false;
    if (!style.length) return false;
    for (let i = 0; i < style.length; i += 1) {
      const prop = style[i];
      const ok = /^--kiln-primary(?:-hover|-active|-soft|-border)?$/.test(prop) ||
        (CONFIG.host === 'web' && prop === '--kiln-host-top');
      if (!ok) return false;
    }
    return true;
  };

  let sawTailwindCssRule = false;
  const walkRules = (rules, sheetLabel, isWpSys, overrideSeen, bucket) => {
    for (let i = 0; i < rules.length; i += 1) {
      const rule = rules[i];
      if (rule.cssRules && rule.cssRules.length) {
        walkRules(rule.cssRules, sheetLabel, isWpSys, overrideSeen, bucket);
        continue;
      }
      if (rule.type !== 1 || !rule.selectorText) continue;
      if (!isWpSys) {
        bucket.customRules += 1;
        if (rule.cssText && /--tw-(?:translate|rotate|scale|ring|shadow|bg-opacity|text-opacity)/.test(rule.cssText)) {
          sawTailwindCssRule = true;
        }
      }
      if (isWpSys) continue;
      const selText = rule.selectorText;
      if (!/(?:\\.kiln-|\\[data-kiln-)/i.test(selText)) continue;
      const selectors = selText.split(',');
      for (const rawSel of selectors) {
        const sel = rawSel.trim();
        if (!/(?:\\.kiln-|\\[data-kiln-)/i.test(sel)) continue;
        if (isAllowedRootOverride(sel, rule.style)) continue;
        const key = sheetLabel + '::' + sel;
        if (overrideSeen.has(key)) continue;
        overrideSeen.add(key);
        add('error', 'foreign-kiln-override', t(
          'Non-Kiln stylesheet overrides Kiln UI selector "' + sel + '" (' + sheetLabel + ').',
          '非 Kiln 样式表覆写了 Kiln UI 选择器 "' + sel + '"（' + sheetLabel + '）。'
        ), { sheet: sheetLabel, selector: sel });
      }
    }
  };

  const overrideSeen = new Set();
  for (const sheet of [...document.styleSheets]) {
    stats.stylesheetsTotal += 1;
    const href = sheet.href || '';
    const sheetLabel = href || '<inline style>';
    const isWpSys = CONFIG.host === 'wp' && /\\/wp-(?:admin|includes)\\//.test(href);
    const isKilnByHref = /kiln-ui(?:-[\\w]+)?(?:\\.min)?\\.css(?:[?#]|$)/i.test(href);
    let rules = null;
    try {
      rules = sheet.cssRules;
    } catch {
      crossOriginSheets.push(sheetLabel);
      if (isKilnByHref) stats.kilnStylesheets += 1;
      continue;
    }
    let isKilnInline = false;
    if (!isKilnByHref && rules) {
      let hasKilnAdmin = false;
      let hasKilnBg = false;
      const limit = Math.min(rules.length, 400);
      for (let i = 0; i < limit; i += 1) {
        const txt = rules[i].cssText || '';
        if (txt.includes('.kiln-admin')) hasKilnAdmin = true;
        if (txt.includes('--kiln-bg')) hasKilnBg = true;
        if (hasKilnAdmin && hasKilnBg) break;
      }
      isKilnInline = hasKilnAdmin && hasKilnBg;
    }
    if (isKilnByHref || isKilnInline) {
      stats.kilnStylesheets += 1;
      continue;
    }
    if (rules) walkRules(rules, sheetLabel, isWpSys, overrideSeen, stats);
  }

  if (!rootPrimary && stats.kilnStylesheets === 0) {
    add('error', 'missing-kiln-css', t(
      'Kiln UI stylesheet is not loaded (--kiln-primary is undefined and no kiln-ui CSS sheet was found).',
      'Kiln UI 样式表未加载（--kiln-primary 未定义且未检测到 kiln-ui 样式表）。'
    ));
  }
  if (stats.customRules > 25 || sawTailwindCssRule) {
    add('warn', 'custom-css-runtime-bloat', sawTailwindCssRule
      ? t(
          'Detected Tailwind runtime CSS rules alongside Kiln UI (' + stats.customRules + ' custom rules).',
          '检测到页面同时加载了 Tailwind 运行时样式规则（自定义规则 ' + stats.customRules + ' 条）。'
        )
      : t(
          'Found ' + stats.customRules + ' non-Kiln CSS rules loaded on this page (threshold: 25).',
          '当前页面加载了 ' + stats.customRules + ' 条非 Kiln 自定义 CSS 规则（阈值：25）。'
        ), { customRules: stats.customRules, tailwindDetected: sawTailwindCssRule });
  }

  // 3. DOM inspection scoped to .kiln-admin roots (falls back to document.body if none).
  const scopes = adminRoots.length ? adminRoots : [document.body].filter(Boolean);
  const FORBIDDEN_STYLE_PROPS = new Set([
    'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'gap', 'row-gap', 'column-gap',
    'font-size', 'font-weight', 'border-radius', 'box-shadow', 'color',
  ]);
  const IGNORED_INPUT_TYPES = new Set(['hidden', 'checkbox', 'radio', 'file', 'range', 'color']);
  const SELF_STYLED_TAGS = new Set(['DIV', 'SECTION', 'ARTICLE', 'ASIDE', 'HEADER', 'NAV', 'SPAN', 'A', 'UL', 'LI']);
  const utilityGroups = new Map();
  const inlineGroups = new Map();
  const rogueControlGroups = new Map();
  const selfStyledGroups = new Map();
  const inlineSvgSamples = [];
  const brokenSpriteSamples = [];
  const visited = new Set();

  for (const scope of scopes) {
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_ELEMENT);
    let el = scope;
    while (el) {
      if (!visited.has(el) && !el.closest('.kiln-portal')) {
        visited.add(el);
        const tag = el.tagName;
        const lowerTag = tag.toLowerCase();
        const isSvgEl = el.namespaceURI === 'http://www.w3.org/2000/svg';
        const classes = [...(el.classList || [])];
        const hasKilnClass = classes.some((c) => c.startsWith('kiln-'));

        if (isVisible(el)) {
          stats.checkedElements += 1;

          // 3a. Runtime utility classes
          const utilHits = detectUtilities(classes);
          if (utilHits.length) {
            const key = lowerTag + '::' + utilHits.join(',');
            const g = utilityGroups.get(key) || { count: 0, sample: describeEl(el), hits: utilHits };
            g.count += 1;
            utilityGroups.set(key, g);
          }

          // 3b. Inline layout/appearance styles (exclude SVG internals)
          if (!isSvgEl && el.style && el.style.length > 0) {
            const badProps = [];
            for (let i = 0; i < el.style.length; i += 1) {
              const prop = el.style[i];
              if (FORBIDDEN_STYLE_PROPS.has(prop)) {
                badProps.push(prop);
              } else if (prop === 'display') {
                const dv = el.style.getPropertyValue('display').trim().toLowerCase();
                if (/^(?:flex|inline-flex|grid|inline-grid)$/.test(dv)) badProps.push('display:' + dv);
              }
            }
            if (badProps.length) {
              const uniqProps = [...new Set(badProps)].slice(0, 4);
              const key = lowerTag + '::' + uniqProps.join(',');
              const g = inlineGroups.get(key) || { count: 0, sample: describeEl(el), props: uniqProps };
              g.count += 1;
              inlineGroups.set(key, g);
            }
          }

          // 3c. Rogue native controls missing .kiln-* class
          if (!hasKilnClass && (tag === 'BUTTON' || tag === 'TABLE' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'INPUT')) {
            let skip = false;
            if (tag === 'INPUT') {
              const inputType = (el.getAttribute('type') || 'text').trim().toLowerCase();
              if (IGNORED_INPUT_TYPES.has(inputType)) skip = true;
              if (!skip && el.closest('.kiln-checkbox, .kiln-choice, .kiln-radio, .kiln-switch, .kiln-choice-card, .kiln-dropzone, .kiln-otp')) skip = true;
            }
            if (!skip) {
              const key = lowerTag + '::' + classes.slice().sort().join('.');
              const g = rogueControlGroups.get(key) || { count: 0, sample: describeEl(el), tag: lowerTag };
              g.count += 1;
              rogueControlGroups.set(key, g);
            }
          }

          // 3d. Rogue self-styled containers (no kiln-* class, >=2 visual shell traits)
          if (!hasKilnClass && !isSvgEl && SELF_STYLED_TAGS.has(tag) && (classes.length > 0 || el.getAttribute('style'))) {
            const cs = getComputedStyle(el);
            const traits = [];
            if (!isTransparent(cs.backgroundColor)) traits.push('bg');
            const hasBorder = (
              (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && !isTransparent(cs.borderTopColor)) ||
              (parseFloat(cs.borderRightWidth) > 0 && cs.borderRightStyle !== 'none' && !isTransparent(cs.borderRightColor)) ||
              (parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== 'none' && !isTransparent(cs.borderBottomColor)) ||
              (parseFloat(cs.borderLeftWidth) > 0 && cs.borderLeftStyle !== 'none' && !isTransparent(cs.borderLeftColor))
            );
            if (hasBorder) traits.push('border');
            if (cs.boxShadow && cs.boxShadow !== 'none') traits.push('shadow');
            const hasRadius = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius]
              .some((v) => parseFloat(v) >= 4);
            if (hasRadius) traits.push('radius');
            const hasPadding = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft]
              .some((v) => parseFloat(v) >= 8);
            if (hasPadding) traits.push('padding');
            if (traits.length >= 2) {
              const key = lowerTag + '::' + classes.slice().sort().join('.');
              const g = selfStyledGroups.get(key) || { count: 0, sample: describeEl(el), traits };
              g.count += 1;
              selfStyledGroups.set(key, g);
            }
          }

          // 3e. Hand-drawn inline SVG icons
          if (lowerTag === 'svg') {
            const hasUse = Boolean(el.querySelector('use'));
            if (!hasUse) {
              const hasShape = Boolean(el.querySelector('path, circle, rect, line, polyline, polygon, ellipse'));
              const r = el.getBoundingClientRect();
              if (hasShape && r.width <= 40 && r.height <= 40 && inlineSvgSamples.length < 8) {
                inlineSvgSamples.push(describeEl(el));
              }
            }
          }
        }
      }
      el = walker.nextNode();
    }
  }

  // 3f. SVG sprite <use> integrity (measure <use> rect itself, not fixed-size <svg.kiln-icon>).
  for (const svg of [...document.querySelectorAll('svg')]) {
    if (svg.closest('.kiln-portal')) continue;
    if (!isVisible(svg)) continue;
    const uses = [...svg.querySelectorAll('use')];
    for (const useEl of uses) {
      stats.svgUsesChecked += 1;
      const href = useEl.getAttribute('href') || useEl.getAttribute('xlink:href') || '';
      if (/^https?:\\/\\//i.test(href) && location.protocol !== 'file:') {
        try {
          const targetUrl = new URL(href, location.href);
          if (targetUrl.origin !== location.origin) {
            brokenSpriteSamples.push(describeEl(svg) + ' (cross-origin: ' + href + ')');
            continue;
          }
        } catch {
          // ignore malformed href
        }
      }
      const ur = useEl.getBoundingClientRect();
      if (ur.width === 0 && ur.height === 0) {
        brokenSpriteSamples.push(describeEl(svg) + ' (' + (href || 'empty href') + ')');
      }
    }
  }

  for (const g of utilityGroups.values()) {
    add('warn', 'runtime-utility-classes', t(
      'Element uses likely Tailwind / Bootstrap utility classes (' + g.hits.join(', ') + ') ×' + g.count + ' (e.g. ' + g.sample + ').',
      '元素使用了疑似 Tailwind / Bootstrap 原子类（' + g.hits.join(', ') + '）×' + g.count + '（例：' + g.sample + '）。'
    ), { count: g.count, selector: g.sample, classes: g.hits });
  }
  for (const g of inlineGroups.values()) {
    add('warn', 'runtime-inline-layout-style', t(
      'Element sets inline layout/appearance styles (' + g.props.join(', ') + ') ×' + g.count + ' (e.g. ' + g.sample + ').',
      '元素存在内联排版/外观样式（' + g.props.join(', ') + '）×' + g.count + '（例：' + g.sample + '）。'
    ), { count: g.count, selector: g.sample, properties: g.props });
  }
  for (const g of rogueControlGroups.values()) {
    const suggested = g.tag === 'table' ? '.kiln-table' : (g.tag === 'select' ? '.kiln-select' : (g.tag === 'textarea' ? '.kiln-textarea' : (g.tag === 'input' ? '.kiln-input' : '.kiln-btn')));
    add('warn', 'rogue-native-control', t(
      'Visible <' + g.tag + '> lacks a Kiln UI class ×' + g.count + ' (e.g. ' + g.sample + '). Use ' + suggested + '.',
      '可见 <' + g.tag + '> 缺少 Kiln UI 类名 ×' + g.count + '（例：' + g.sample + '），建议改用 ' + suggested + '。'
    ), { count: g.count, selector: g.sample, tag: g.tag });
  }
  for (const g of selfStyledGroups.values()) {
    add('warn', 'rogue-self-styled-element', t(
      'Self-styled container without kiln-* class [' + g.traits.join('+') + '] ×' + g.count + ' (e.g. ' + g.sample + ').',
      '疑似自造组件容器（无 kiln-* 类，特征：' + g.traits.join('+') + '）×' + g.count + '（例：' + g.sample + '）。'
    ), { count: g.count, selector: g.sample, traits: g.traits });
  }
  if (inlineSvgSamples.length) {
    add('warn', 'inline-svg-icon-runtime', t(
      'Found ' + inlineSvgSamples.length + ' inline hand-drawn SVG icon(s) (e.g. ' + inlineSvgSamples.slice(0, 3).join(', ') + '). Use kiln-ui.svg sprite.',
      '检测到 ' + inlineSvgSamples.length + ' 个手绘内联 SVG 图标（例：' + inlineSvgSamples.slice(0, 3).join(', ') + '），建议改用 kiln-ui.svg 雪碧图。'
    ), { count: inlineSvgSamples.length, samples: inlineSvgSamples });
  }
  if (brokenSpriteSamples.length) {
    add('error', 'broken-svg-sprite', t(
      'Broken or cross-origin SVG <use> sprite reference(s): ' + brokenSpriteSamples.slice(0, 4).join(', '),
      'SVG <use> 雪碧图引用断链或跨域：' + brokenSpriteSamples.slice(0, 4).join(', ')
    ), { count: brokenSpriteSamples.length, samples: brokenSpriteSamples });
  }

  // 4. Token baseline drift check (zero DOM mutation).
  const checkTokenBg = (el, tokenName, label) => {
    if (!el || !isVisible(el)) return;
    const cs = getComputedStyle(el);
    const tokenRaw = cs.getPropertyValue(tokenName).trim();
    if (!tokenRaw) return;
    const expected = normalizeColor(tokenRaw);
    const actual = normalizeColor(cs.backgroundColor);
    if (!expected || !actual || isTransparent(cs.backgroundColor)) return;
    if (expected !== actual) {
      add('warn', 'token-baseline-drift', t(
        label + ' backgroundColor (' + actual + ') drifted from ' + tokenName + ' (' + expected + ').',
        label + ' 背景色（' + actual + '）偏离 ' + tokenName + '（' + expected + '）。'
      ), { selector: describeEl(el), expected, actual, token: tokenName });
    }
  };
  if (adminRoots[0]) checkTokenBg(adminRoots[0], '--kiln-bg', '.kiln-admin');
  const firstCard = document.querySelector('.kiln-admin .kiln-card');
  if (firstCard) checkTokenBg(firstCard, '--kiln-surface', '.kiln-card');

  // 5. Horizontal overflow check for current viewport.
  const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 2;
  return {
    url: location.href,
    title: document.title || '',
    viewport: { width: window.innerWidth, height: window.innerHeight },
    overflow,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    stats,
    crossOriginSheets,
    findings,
  };
})()`;
}

function summarizeReport(pages, { host, strict, lang }) {
  let errors = 0;
  let warnings = 0;
  for (const page of pages) {
    for (const f of page.findings) {
      if (f.severity === 'error') errors += 1;
      else warnings += 1;
    }
  }
  const score = Math.max(0, 100 - errors * 15 - warnings * 5);
  const status = errors > 0 ? 'fail' : (warnings > 0 ? 'warn' : 'pass');
  const passed = strict ? status === 'pass' : status !== 'fail';
  return {
    status,
    host,
    strict: Boolean(strict),
    lang,
    passed,
    score,
    errors,
    warnings,
    pages,
  };
}

export async function inspectRuntime(urls, options = {}) {
  const list = Array.isArray(urls) ? urls : [urls];
  if (!list.length) {
    throw new Error('At least one URL is required.');
  }
  for (const rawUrl of list) {
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      throw new Error(`Invalid URL: ${rawUrl}`);
    }
    if (!['http:', 'https:', 'file:'].includes(parsed.protocol)) {
      throw new Error(`Unsupported URL protocol "${parsed.protocol}" in "${rawUrl}". Only http:, https:, and file: are allowed.`);
    }
  }

  const host = options.host || 'web';
  if (!['web', 'wp'].includes(host)) {
    throw new Error(`Invalid host "${host}". Use "web" or "wp".`);
  }
  const lang = resolveLang(options.lang);
  if (!['en', 'zh'].includes(lang)) {
    throw new Error(`Invalid lang "${lang}". Use "en" or "zh".`);
  }
  const strict = Boolean(options.strict);
  const waitMs = Math.max(0, Number(options.waitMs ?? 300));
  const timeoutMs = Math.max(2000, Number(options.timeoutMs ?? 20000));
  const desktopVp = options.viewport || DEFAULT_DESKTOP;
  const mobileVp = options.mobileViewport || DEFAULT_MOBILE;
  const screenshotsDir = options.screenshotsDir ? path.resolve(options.screenshotsDir) : null;
  if (screenshotsDir) fs.mkdirSync(screenshotsDir, { recursive: true });

  const chromeBin = findChromeBinary(options.chromeBin);
  if (!chromeBin) {
    throw new Error('No Chrome/Chromium binary found. Install Google Chrome/Chromium or pass --chrome <path> / CHROME_BIN.');
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-inspect-'));
  let proc = null;
  let cdp = null;
  const pages = [];

  try {
    const launched = await launchChrome(chromeBin, userDataDir, Math.min(timeoutMs, 20000));
    proc = launched.proc;
    const wsUrl = await getPageWsUrl(launched.port);
    cdp = new CdpClient(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    if (options.headers && Object.keys(options.headers).length > 0) {
      await cdp.send('Network.setExtraHTTPHeaders', { headers: options.headers });
    }

    const probeExpr = buildProbeScript({ host, lang });

    for (let idx = 0; idx < list.length; idx += 1) {
      const targetUrl = list[idx];
      const runtimeErrors = [];
      const failedRequests = [];
      const parsedTarget = new URL(targetUrl);

      if (options.cookies && options.cookies.length > 0 && (parsedTarget.protocol === 'http:' || parsedTarget.protocol === 'https:')) {
        await cdp.send('Network.setCookies', {
          cookies: options.cookies.map((c) => ({
            name: c.name,
            value: c.value,
            url: parsedTarget.origin,
          })),
        });
      }

      const offExc = cdp.on('Runtime.exceptionThrown', (params) => {
        const desc = params?.exceptionDetails?.exception?.description || params?.exceptionDetails?.text || 'Uncaught exception';
        runtimeErrors.push(String(desc).split('\n')[0].slice(0, 200));
      });
      const offRes = cdp.on('Network.responseReceived', (params) => {
        const resp = params?.response;
        if (!resp || resp.status < 400) return;
        if (/\/favicon\.ico(?:\?|$)/i.test(resp.url || '')) return;
        let relevant = /kiln-ui/i.test(resp.url || '');
        if (!relevant && parsedTarget.protocol !== 'file:') {
          try {
            relevant = new URL(resp.url).origin === parsedTarget.origin;
          } catch {
            relevant = false;
          }
        }
        if (relevant) {
          failedRequests.push(`${resp.status} ${resp.url}`);
        }
      });

      const screenshots = {};
      let desktopResult;
      let mobileOverflow = null;
      try {
        await setViewport(cdp, desktopVp.width, desktopVp.height, false);
        await waitForPageLoad(cdp, targetUrl, timeoutMs);
        if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));

        desktopResult = await cdp.eval(probeExpr, true, timeoutMs);
        if (screenshotsDir) {
          const slug = slugFromUrl(targetUrl, idx);
          const desktopFile = path.join(screenshotsDir, `${slug}-desktop.png`);
          const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, timeoutMs);
          fs.writeFileSync(desktopFile, Buffer.from(shot.data, 'base64'));
          screenshots.desktop = desktopFile;
        }

        await setViewport(cdp, mobileVp.width, mobileVp.height, true);
        if (waitMs > 0) await new Promise((r) => setTimeout(r, Math.min(waitMs, 200)));
        mobileOverflow = await cdp.eval(
          '({ overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth })',
          true,
          timeoutMs
        );
        if (screenshotsDir) {
          const slug = slugFromUrl(targetUrl, idx);
          const mobileFile = path.join(screenshotsDir, `${slug}-mobile.png`);
          const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, timeoutMs);
          fs.writeFileSync(mobileFile, Buffer.from(shot.data, 'base64'));
          screenshots.mobile = mobileFile;
        }
      } finally {
        offExc();
        offRes();
      }

      const pageFindings = [...(desktopResult?.findings || [])];
      if (desktopResult?.overflow) {
        pageFindings.push({
          severity: 'warn',
          rule: 'horizontal-overflow',
          viewport: `${desktopVp.width}x${desktopVp.height}`,
          message: trMsg(
            lang,
            `Horizontal overflow at desktop viewport ${desktopVp.width}x${desktopVp.height} (scrollWidth=${desktopResult.scrollWidth}, clientWidth=${desktopResult.clientWidth}).`,
            `桌面视口 ${desktopVp.width}x${desktopVp.height} 出现横向溢出（scrollWidth=${desktopResult.scrollWidth}, clientWidth=${desktopResult.clientWidth}）。`
          ),
        });
      }
      if (mobileOverflow?.overflow) {
        pageFindings.push({
          severity: 'warn',
          rule: 'horizontal-overflow',
          viewport: `${mobileVp.width}x${mobileVp.height}`,
          message: trMsg(
            lang,
            `Horizontal overflow at mobile viewport ${mobileVp.width}x${mobileVp.height} (scrollWidth=${mobileOverflow.scrollWidth}, clientWidth=${mobileOverflow.clientWidth}).`,
            `窄屏视口 ${mobileVp.width}x${mobileVp.height} 出现横向溢出（scrollWidth=${mobileOverflow.scrollWidth}, clientWidth=${mobileOverflow.clientWidth}）。`
          ),
        });
      }
      for (const msg of runtimeErrors.slice(0, 5)) {
        pageFindings.push({
          severity: 'warn',
          rule: 'console-error',
          message: trMsg(lang, `Runtime JS error: ${msg}`, `运行时 JS 报错：${msg}`),
        });
      }
      for (const reqInfo of failedRequests.slice(0, 5)) {
        pageFindings.push({
          severity: 'warn',
          rule: 'console-error',
          message: trMsg(lang, `Failed resource request: ${reqInfo}`, `资源请求失败：${reqInfo}`),
        });
      }

      pages.push({
        url: targetUrl,
        finalUrl: desktopResult?.url || targetUrl,
        title: desktopResult?.title || '',
        stats: desktopResult?.stats || {},
        crossOriginSheets: desktopResult?.crossOriginSheets || [],
        screenshots,
        errors: pageFindings.filter((f) => f.severity === 'error').length,
        warnings: pageFindings.filter((f) => f.severity === 'warn').length,
        findings: pageFindings,
      });
    }
  } finally {
    if (cdp) cdp.close();
    if (proc && !proc.killed) {
      try { proc.kill('SIGKILL'); } catch { /* ignore */ }
    }
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }

  return summarizeReport(pages, { host, strict, lang });
}

const HELP = `Usage:
  kiln-ui inspect <url...> [--host web|wp] [--strict] [--lang en|zh] [--json]
    [--screenshots <dir>] [--wait <ms>] [--viewport <WxH>] [--mobile-viewport <WxH>]
    [--header <Key:Value>] [--cookie <name=value>] [--timeout <ms>] [--chrome <path>]
  kiln-ui inspect --print-probe [--host web|wp] [--lang en|zh]`;

function formatTextReport(report) {
  const isZh = report.lang === 'zh';
  const lines = [];
  lines.push(
    isZh
      ? `Kiln UI 运行时巡检 [${report.status}] 分数=${report.score} 错误=${report.errors} 警告=${report.warnings} 宿主=${report.host}`
      : `Kiln UI Runtime Inspect [${report.status}] score=${report.score} errors=${report.errors} warnings=${report.warnings} host=${report.host}`
  );
  for (const page of report.pages) {
    lines.push(`\n• ${page.url} (${page.errors} errors, ${page.warnings} warnings)`);
    if (page.screenshots?.desktop) lines.push(`  screenshot[desktop]: ${page.screenshots.desktop}`);
    if (page.screenshots?.mobile) lines.push(`  screenshot[mobile]:  ${page.screenshots.mobile}`);
    if (page.crossOriginSheets?.length) {
      lines.push(`  cross-origin sheets skipped: ${page.crossOriginSheets.length}`);
    }
    for (const f of page.findings) {
      const badge = f.severity === 'error' ? 'ERROR' : 'WARN ';
      lines.push(`  [${badge}] ${f.rule}: ${f.message}`);
    }
  }
  return lines.join('\n');
}

export async function runInspectCli(argv = process.argv.slice(2)) {
  const urls = [];
  let host = 'web';
  let strict = false;
  let lang;
  let asJson = false;
  let printProbe = false;
  let screenshotsDir = null;
  let waitMs = 300;
  let timeoutMs = 20000;
  let viewport = DEFAULT_DESKTOP;
  let mobileViewport = DEFAULT_MOBILE;
  let chromeBin = null;
  const headers = {};
  const cookies = [];

  try {
    for (let i = 0; i < argv.length; i += 1) {
      const arg = argv[i];
      if (arg === '-h' || arg === '--help') {
        console.log(HELP);
        return;
      } else if (arg === '--print-probe') {
        printProbe = true;
      } else if (arg === '--strict') {
        strict = true;
      } else if (arg === '--json') {
        asJson = true;
      } else if (arg === '--host') {
        host = argv[++i];
        if (!['web', 'wp'].includes(host)) throw new Error(`Invalid --host "${host || ''}". Use web or wp.`);
      } else if (arg === '--lang') {
        lang = argv[++i];
        if (!['en', 'zh'].includes(lang)) throw new Error(`Invalid --lang "${lang || ''}". Use en or zh.`);
      } else if (arg === '--screenshots') {
        screenshotsDir = argv[++i];
        if (!screenshotsDir) throw new Error('Missing directory after --screenshots.');
      } else if (arg === '--wait') {
        waitMs = Number(argv[++i]);
        if (!Number.isFinite(waitMs) || waitMs < 0) throw new Error('Invalid --wait milliseconds.');
      } else if (arg === '--timeout') {
        timeoutMs = Number(argv[++i]);
        if (!Number.isFinite(timeoutMs) || timeoutMs < 1000) throw new Error('Invalid --timeout milliseconds.');
      } else if (arg === '--viewport') {
        viewport = parseViewport(argv[++i], '--viewport');
      } else if (arg === '--mobile-viewport') {
        mobileViewport = parseViewport(argv[++i], '--mobile-viewport');
      } else if (arg === '--chrome') {
        chromeBin = argv[++i];
        if (!chromeBin) throw new Error('Missing path after --chrome.');
      } else if (arg === '--header') {
        const raw = argv[++i] || '';
        const sep = raw.indexOf(':');
        if (sep <= 0) throw new Error(`Invalid --header "${raw}". Expected Key:Value.`);
        headers[raw.slice(0, sep).trim()] = raw.slice(sep + 1).trim();
      } else if (arg === '--cookie') {
        const raw = argv[++i] || '';
        const sep = raw.indexOf('=');
        if (sep <= 0) throw new Error(`Invalid --cookie "${raw}". Expected name=value.`);
        cookies.push({ name: raw.slice(0, sep).trim(), value: raw.slice(sep + 1) });
      } else if (arg.startsWith('-')) {
        throw new Error(`Unknown flag: ${arg}`);
      } else {
        urls.push(arg);
      }
    }

    const resolvedLang = resolveLang(lang);
    if (printProbe) {
      process.stdout.write(buildProbeScript({ host, lang: resolvedLang }) + '\n');
      return;
    }

    if (!urls.length) {
      throw new Error('Missing target URL. Usage: kiln-ui inspect <url...> or --print-probe');
    }

    const report = await inspectRuntime(urls, {
      host,
      strict,
      lang: resolvedLang,
      screenshotsDir,
      waitMs,
      timeoutMs,
      viewport,
      mobileViewport,
      chromeBin,
      headers,
      cookies,
    });

    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatTextReport(report));
    }
    process.exitCode = report.passed ? 0 : 1;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (asJson || argv.includes('--json')) {
      console.log(JSON.stringify({ status: 'error', error: message }, null, 2));
    } else {
      console.error(message);
    }
    process.exitCode = 2;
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

if (isMainEntry(import.meta.url)) {
  await runInspectCli();
}
