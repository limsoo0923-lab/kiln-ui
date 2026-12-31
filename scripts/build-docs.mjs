#!/usr/bin/env node
/**
 * Kiln UI zero-dependency static bilingual docs compiler.
 * Compiles docs/src/{index,docs}.tpl.html + docs/i18n/{home,docs}.{en,zh}.json
 * into root English pages (index.html, docs.html) and Chinese pages (zh/index.html, zh/docs.html).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const SITE_ORIGIN = 'https://kilnui.r-66.cn';

const PAGES = [
  {
    name: 'home',
    template: 'docs/src/index.tpl.html',
    enDict: 'docs/i18n/home.en.json',
    zhDict: 'docs/i18n/home.zh.json',
    outputs: [
      {
        locale: 'en',
        lang: 'en',
        root: './',
        altHref: './zh/',
        altLabel: '中文',
        altAriaLabel: '切换到简体中文',
        altLang: 'zh-CN',
        canonical: `${SITE_ORIGIN}/`,
        enUrl: `${SITE_ORIGIN}/`,
        zhUrl: `${SITE_ORIGIN}/zh/`,
        out: 'index.html',
      },
      {
        locale: 'zh',
        lang: 'zh-CN',
        root: '../',
        altHref: '../',
        altLabel: 'EN',
        altAriaLabel: 'Switch to English',
        altLang: 'en',
        canonical: `${SITE_ORIGIN}/zh/`,
        enUrl: `${SITE_ORIGIN}/`,
        zhUrl: `${SITE_ORIGIN}/zh/`,
        out: 'zh/index.html',
      },
    ],
  },
  {
    name: 'docs',
    template: 'docs/src/docs.tpl.html',
    enDict: 'docs/i18n/docs.en.json',
    zhDict: 'docs/i18n/docs.zh.json',
    outputs: [
      {
        locale: 'en',
        lang: 'en',
        root: './',
        altHref: './zh/docs.html',
        altLabel: '中文',
        altAriaLabel: '切换到简体中文',
        altLang: 'zh-CN',
        canonical: `${SITE_ORIGIN}/docs.html`,
        enUrl: `${SITE_ORIGIN}/docs.html`,
        zhUrl: `${SITE_ORIGIN}/zh/docs.html`,
        out: 'docs.html',
      },
      {
        locale: 'zh',
        lang: 'zh-CN',
        root: '../',
        altHref: '../docs.html',
        altLabel: 'EN',
        altAriaLabel: 'Switch to English',
        altLang: 'en',
        canonical: `${SITE_ORIGIN}/zh/docs.html`,
        enUrl: `${SITE_ORIGIN}/docs.html`,
        zhUrl: `${SITE_ORIGIN}/zh/docs.html`,
        zhDemoDict: 'docs/i18n/docs.zh-demos.json',
        out: 'zh/docs.html',
      },
    ],
  },
];

function readJson(relPath) {
  const full = path.join(rootDir, relPath);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function validateDictPair(pageName, enDict, zhDict, usedKeys) {
  const enKeys = new Set(Object.keys(enDict));
  const zhKeys = new Set(Object.keys(zhDict));
  const errors = [];

  for (const key of enKeys) {
    if (!zhKeys.has(key)) errors.push(`[${pageName}] Missing key in zh dict: "${key}"`);
  }
  for (const key of zhKeys) {
    if (!enKeys.has(key)) errors.push(`[${pageName}] Missing key in en dict: "${key}"`);
  }
  for (const [locale, dict] of [['en', enDict], ['zh', zhDict]]) {
    for (const [key, val] of Object.entries(dict)) {
      if (typeof val !== 'string' || val.trim().length === 0) {
        errors.push(`[${pageName}] Empty value in ${locale} dict for key: "${key}"`);
      }
    }
  }
  for (const key of usedKeys) {
    if (!enKeys.has(key)) errors.push(`[${pageName}] Template uses unknown key in en dict: "${key}"`);
    if (!zhKeys.has(key)) errors.push(`[${pageName}] Template uses unknown key in zh dict: "${key}"`);
  }
  if (errors.length > 0) {
    throw new Error(`Docs i18n validation failed:\n${errors.join('\n')}`);
  }
}

const DEMO_ATTR_NAMES = [
  'placeholder',
  'aria-label',
  'title',
  'data-kiln-tooltip',
  'data-kiln-popconfirm-title',
  'data-kiln-popconfirm-desc',
  'data-kiln-popconfirm-confirm',
  'data-kiln-popconfirm-cancel',
  'data-kiln-replace-label',
  'data-kiln-preview-label',
  'data-demo-link',
  'data-item-name',
  'data-kiln-empty-text',
  'data-kiln-placeholder',
  'data-shell-label',
  'data-demo-nav',
  'data-kiln-edit-label',
  'data-kiln-hide-label',
  'data-copy-success',
  'data-kiln-empty-name',
  'data-kiln-empty-hint',
  'data-kiln-popconfirm',
  'data-gallery-thumb',
  'data-tag-val',
];
const DEMO_ATTR_RE = new RegExp(`\\b(${DEMO_ATTR_NAMES.join('|')})="([^"]*)"`, 'g');
const AUDIT_ATTR_NAMES = [
  'placeholder',
  'data-kiln-tooltip',
  'data-kiln-popconfirm-title',
  'data-kiln-popconfirm-desc',
  'data-kiln-popconfirm-confirm',
  'data-kiln-popconfirm-cancel',
  'data-kiln-replace-label',
  'data-kiln-preview-label',
  'data-demo-link',
  'data-item-name',
  'data-kiln-empty-text',
  'data-kiln-placeholder',
  'data-shell-label',
  'data-demo-nav',
  'data-kiln-edit-label',
  'data-kiln-hide-label',
  'data-copy-success',
  'data-kiln-empty-name',
  'data-kiln-empty-hint',
  'data-kiln-popconfirm',
  'data-gallery-thumb',
  'data-tag-val',
];
const AUDIT_ATTR_RE = new RegExp(`\\b(${AUDIT_ATTR_NAMES.join('|')})="([^"]*)"`, 'g');
const ONCLICK_MSG_RE = /\b(title|body|description|confirmLabel|cancelLabel|text)\s*:\s*'((?:\\.|[^'\\])*)'/g;
const HTML_TOKEN_RE = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<pre\b[^>]*>[\s\S]*?<\/pre>|<code\b[^>]*>[\s\S]*?<\/code>|<span\b[^>]*class="[^"]*\bdocs-h1-en\b[^"]*"[^>]*>[\s\S]*?<\/span>|<[^>]+>|[^<]+/gi;

function decodeBasicEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function escapeHtmlText(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeHtmlAttr(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function isAllowedTechToken(raw) {
  const s = decodeBasicEntities(raw).replace(/\s+/g, ' ').trim();
  if (!s) return true;
  if (!/[A-Za-z]{2,}/.test(s)) return true;
  // Already contains Chinese — check only if long untranslated English phrase slips through
  if (/[\u4e00-\u9fff]/.test(s)) return true;
  if (/^(?:ORD|SKU|GAP|INV|REF|REQ|TXN|PAY|USER|LOG|JOB|RUN|DOC|MEM|ITEM|RULE|KEY|ID|MC|BATCH|GIFT)(?:-[\w-]*|\d[\w-]*)$/.test(s)) return true;
  const allowFull = /^(?:--kiln-[\w-]+|\.kiln-[\w-]+|kiln-[\w-]+|data-kiln-[\w-]+|KilnUI(?:\.[\w$]+)*|#[0-9a-fA-F]{3,8}|#MC-[\d-]+|(?:https?:\/\/|mailto:)\S+|[\w.-]+\.(?:example\.com|test|invalid)(?:\/\S*)?|[\w.+-]+@[\w.-]+\.\w+|[\w./-]+\.(?:md|html|htm|css|js|mjs|cjs|ts|tsx|jsx|svg|png|jpe?g|webp|gif|pdf|csv|json|php|xml|zip|gz|pem|crt)(?:\s*\(\d+\s*[KMG]?B\))?|\/[\w./*-]+(?:\s+\/[\w./*-]+)*|\{\s*"[^"]+"\s*:\s*"[^"]+"\s*\}|[a-z0-9_]+:\s*(?:true|false|\d+)|[a-z]+(?:[._-][a-z]+)+|(?:sk|pk|whsec|tok|ak|secret)_[A-Za-z0-9_*•.-]+|\d+(?:\.\d+)?\s*(?:px|rem|em|ms|s|m|h|d|KB|MB|GB|dB|%|deg|mL\/h)?|v\d+(?:\.\d+)*|20\d{2}-\d{2}-\d{2}|(?:⌘|Ctrl|Alt|Shift|Opt|Enter|Esc|Tab|Space|Backspace)(?:[\s+/+-]+(?:[A-Z]|Enter|Esc|Tab|K|F|P))*|Kiln UI|WordPress|WooCommerce|GitHub|Lucide Icons|Simple Icons|Studio K|English\s+\(en\)|Webhooks?|webhook|INFO|WARN|ERROR|DEBUG|LN|CH|GU|EV|KL|JX|Google|Chrome|Safari|Firefox|Edge|Figma|Notion|Slack|Stripe|PayPal|Alipay|WeChat|OpenAI|Claude|Gemini|Looma|Alex|Alex Chen|Pro|Plus|VIP|Enterprise|MIT|ISC|CC0(?:\s+1\.0)?|ISC\s*\/\s*MIT|USD|CNY|EUR|GBP|JPY|OK|N\/A|TBD|WIP|ETA|MoM|YoY|QoQ|PII|HSTS|ETag|TTL|CORS|CDN|CTA|KPI|SEO|SERP|SSE|OTP|MFA|2FA|CSV|PDF|PNG|JPG|JPEG|WEBP|GIF|SVG|CSS|HTML|JS|JSON|XML|YAML|URL|URI|API|REST|SDK|CLI|MCP|DOM|SPA|SSR|CSP|ARIA|WCAG|AA|AAA|UI|UX|AI|WP|ID|IP|OS|RGB|RGBA|HEX|HSL|HSLA|UTF-8|HTTP|HTTPS|TLS|SSL|DNS|SMTP|IMAP|SKU|GMT|UTC|AM|PM|MD|TXT|PHP|SQL|JSON-RPC|NDJSON|WebGL2|GPU|CPU|RAM|FAQ|DOC|DOCS|HTML|EN|ZH|CN|US|UK|EU|JP|iOS|macOS|Linux|Windows|Android|React|Vue|Svelte|Next\.js|Node\.js|npm|npx|git|bash|zsh|curl|ssh|nginx)$/i;
  if (allowFull.test(s)) return true;
  // Numbers/units/punctuation mixed with short codes like "14:22 UTC", "SKU-1042", "512 KB", "EN", "ORD #2048"
  const stripped = s
    .replace(/(?:--kiln-|data-kiln-|\.?kiln-)[a-z0-9_-]*/gi, '')
    .replace(/KilnUI\.[a-z0-9_.$()]+/gi, '')
    .replace(/\b(?:https?:\/\/\S+|[\w.+-]+@[\w.-]+\.\w+)\b/g, '')
    .replace(/\b[\w./-]+\.(?:md|html|css|js|mjs|svg|png|jpe?g|webp|pdf|csv|json|php|zip)\b/gi, '')
    .replace(/\b(?:ORD|SKU|INV|REF|REQ|TXN|PAY|GAP|RULE|JOB|RUN|WH|LOG|ITEM|CERT|LIC)-?[A-Z0-9#*._-]*\b/g, '')
    .replace(/\b(?:sk|pk|whsec|ak)_[A-Za-z0-9_*•.-]+\b/g, '')
    .replace(/\b(?:Kiln UI|WordPress|WooCommerce|GitHub|Lucide Icons|Simple Icons|Google|Stripe|PayPal|Alipay|WeChat|OpenAI|Claude|Gemini|Looma|Shopify|Cloudflare|Vercel|Figma|Notion|Slack|React|Vue|Svelte|Chrome|Safari|Node\.js)\b/gi, '')
    .replace(/\b(?:API|CLI|MCP|CSS|HTML|JS|JSON|SVG|CSV|PDF|PNG|JPG|JPEG|WEBP|URL|SKU|OTP|SEO|SERP|SSE|DOM|SPA|CSP|ARIA|WCAG|UI|UX|AI|WP|ID|IP|CDN|CTA|KPI|PII|HSTS|ETag|TTL|RGB|RGBA|HEX|HSL|UTF-8|HTTP|HTTPS|TLS|SSL|SMTP|OK|VIP|MFA|2FA|MoM|YoY|Pro|Plus|MIT|ISC|CC0|UTC|GMT|AM|PM|Esc|Ctrl|Tab|Enter|Shift|Alt|KB|MB|GB|px|rem|em|ms|dB|mL\/h|USD|CNY|EUR|JPY|GBP|v\d+(?:\.\d+)*|20\d{2})\b/gi, '')
    .replace(/[\d\s.,:;!?·•—–\-+*/=()[\]{}<>'"`~@#$%^&|\\¥$€£→←↑↓✓×⌘⌥⇧↵]+/g, '');
  return stripped.length < 2;
}

export function applyDemoPhraseDict(html, phraseDict) {
  const usedKeys = new Set();
  const lookup = (raw, { isAttr = false } = {}) => {
    const leading = (raw.match(/^\s*/) || [''])[0];
    const trailing = (raw.match(/\s*$/) || [''])[0];
    const collapsed = raw.replace(/\s+/g, ' ').trim();
    if (!collapsed) return null;
    if (Object.prototype.hasOwnProperty.call(phraseDict, collapsed)) {
      usedKeys.add(collapsed);
      const val = phraseDict[collapsed];
      return leading + (isAttr ? escapeHtmlAttr(val) : escapeHtmlText(val)) + trailing;
    }
    const decoded = decodeBasicEntities(collapsed);
    if (decoded !== collapsed && Object.prototype.hasOwnProperty.call(phraseDict, decoded)) {
      usedKeys.add(decoded);
      const val = phraseDict[decoded];
      return leading + (isAttr ? escapeHtmlAttr(val) : escapeHtmlText(val)) + trailing;
    }
    return null;
  };

  const out = html.replace(HTML_TOKEN_RE, (tok) => {
    if (tok.startsWith('<!--') || /^<(?:script|style|pre|code)\b/i.test(tok) || /^<span\b[^>]*class="[^"]*\bdocs-h1-en\b/i.test(tok)) {
      return tok;
    }
    if (tok.startsWith('<')) {
      let tag = tok.replace(DEMO_ATTR_RE, (match, attr, val) => {
        const replaced = lookup(val, { isAttr: true });
        return replaced !== null ? `${attr}="${replaced}"` : match;
      });
      if (/^<input\b/i.test(tag)) {
        const typeMatch = tag.match(/\btype="([^"]*)"/i);
        const inputType = typeMatch ? typeMatch[1].toLowerCase() : 'text';
        if (inputType === 'text' || inputType === 'search') {
          tag = tag.replace(/\bvalue="([^"]*)"/i, (match, val) => {
            const replaced = lookup(val, { isAttr: true });
            return replaced !== null ? `value="${replaced}"` : match;
          });
        } else if (/\bdata-kiln-tag-value\b/i.test(tag)) {
          tag = tag.replace(/\bvalue="([^"]*)"/i, (match, val) => {
            if (!val) return match;
            let changed = false;
            const parts = val.split(',').map((part) => {
              const replaced = lookup(part, { isAttr: true });
              if (replaced !== null) {
                changed = true;
                return replaced.trim();
              }
              return part;
            });
            return changed ? `value="${parts.join(',')}"` : match;
          });
        }
      }
      if (/\bonclick="/i.test(tag)) {
        tag = tag.replace(/\bonclick="([^"]*)"/i, (match, code) => {
          const updated = code.replace(ONCLICK_MSG_RE, (m, key, val) => {
            const unescaped = val.replace(/\\'/g, "'");
            const decoded = decodeBasicEntities(unescaped);
            const hit = Object.prototype.hasOwnProperty.call(phraseDict, unescaped)
              ? unescaped
              : (Object.prototype.hasOwnProperty.call(phraseDict, decoded) ? decoded : null);
            if (!hit) return m;
            usedKeys.add(hit);
            const nextVal = phraseDict[hit].replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            return `${key}:'${escapeHtmlAttr(nextVal)}'`;
          });
          return `onclick="${updated}"`;
        });
      }
      return tag;
    }
    const replaced = lookup(tok, { isAttr: false });
    return replaced !== null ? replaced : tok;
  });

  return { html: out, usedKeys };
}

export function auditZhHtmlCoverage(html) {
  const untranslatedTexts = new Set();
  const untranslatedAttrs = new Set();
  for (const m of html.matchAll(HTML_TOKEN_RE)) {
    const tok = m[0];
    if (tok.startsWith('<!--') || /^<(?:script|style|pre|code)\b/i.test(tok) || /^<span\b[^>]*class="[^"]*\bdocs-h1-en\b/i.test(tok)) {
      continue;
    }
    if (tok.startsWith('<')) {
      for (const attr of tok.matchAll(AUDIT_ATTR_RE)) {
        const val = attr[2].replace(/\s+/g, ' ').trim();
        if (!isAllowedTechToken(val)) untranslatedAttrs.add(`${attr[1]}="${val}"`);
      }
      if (/\bonclick="/i.test(tok)) {
        const om = tok.match(/\bonclick="([^"]*)"/i);
        if (om) {
          for (const cm of om[1].matchAll(ONCLICK_MSG_RE)) {
            const val = cm[2].replace(/\\'/g, "'").trim();
            if (!isAllowedTechToken(val)) untranslatedAttrs.add(`onclick.${cm[1]}="${val}"`);
          }
        }
      }
      continue;
    }
    const text = tok.replace(/\s+/g, ' ').trim();
    if (!isAllowedTechToken(text)) untranslatedTexts.add(text);
  }
  return {
    untranslatedTexts: [...untranslatedTexts],
    untranslatedAttrs: [...untranslatedAttrs],
  };
}

function renderTemplate(template, sysVars, dict, getAssetHash) {
  let out = template.replace(/\{\{t:([a-zA-Z0-9._-]+)\}\}/g, (_, key) => {
    if (!(key in dict)) {
      throw new Error(`Missing translation key "${key}"`);
    }
    return dict[key];
  });
  out = out.replace(/\{\{asset:([a-zA-Z0-9._/-]+)\}\}/g, (_, relPath) => getAssetHash(relPath));
  out = out.replace(/\{\{([A-Z_]+)\}\}/g, (match, name) => {
    if (Object.prototype.hasOwnProperty.call(sysVars, name)) {
      return sysVars[name];
    }
    return match;
  });
  const leftover = out.match(/\{\{[^}\n]{1,64}\}\}/g);
  if (leftover) {
    throw new Error(`Unresolved template placeholder(s): ${[...new Set(leftover)].join(', ')}`);
  }
  return out;
}

export function buildDocs() {
  const hashCache = new Map();
  const getAssetHash = (relPath) => {
    if (hashCache.has(relPath)) return hashCache.get(relPath);
    const full = path.join(rootDir, relPath);
    if (!fs.existsSync(full)) {
      throw new Error(`Missing asset for hash placeholder: ${relPath}`);
    }
    const digest = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').slice(0, 8);
    hashCache.set(relPath, digest);
    return digest;
  };
  const getGzipKb = (relPath) => {
    const full = path.join(rootDir, relPath);
    if (!fs.existsSync(full)) return '0';
    return String(Math.round(zlib.gzipSync(fs.readFileSync(full)).length / 1024));
  };
  const gzipCssKb = getGzipKb('dist/css/kiln-ui.min.css');
  const gzipJsKb = getGzipKb('dist/js/kiln-ui.min.js');
  const generated = [];
  for (const page of PAGES) {
    const tplPath = path.join(rootDir, page.template);
    if (!fs.existsSync(tplPath)) {
      throw new Error(`Missing docs template: ${page.template}`);
    }
    const template = fs.readFileSync(tplPath, 'utf8');
    const enDict = readJson(page.enDict);
    const zhDict = readJson(page.zhDict);
    const usedKeys = new Set();
    for (const match of template.matchAll(/\{\{t:([a-zA-Z0-9._-]+)\}\}/g)) {
      usedKeys.add(match[1]);
    }
    validateDictPair(page.name, enDict, zhDict, usedKeys);

    for (const target of page.outputs) {
      const dict = target.locale === 'zh' ? zhDict : enDict;
      const langSwitchHtml = target.locale === 'zh'
        ? `<div class="home-lang-switch" role="group" aria-label="语言切换"><span class="home-lang-switch__item is-active" aria-current="true">中文</span><a class="home-lang-switch__item" href="${target.altHref}" hreflang="en" data-lang-switch>EN</a></div>`
        : `<div class="home-lang-switch" role="group" aria-label="Language"><a class="home-lang-switch__item" href="${target.altHref}" hreflang="zh-CN" data-lang-switch>中文</a><span class="home-lang-switch__item is-active" aria-current="true">EN</span></div>`;
      const sysVars = {
        LANG: target.lang,
        ROOT: target.root,
        ALT_HREF: target.altHref,
        ALT_LABEL: target.altLabel,
        ALT_ARIA_LABEL: target.altAriaLabel,
        ALT_LANG: target.altLang,
        LANG_SWITCH_HTML: langSwitchHtml,
        CANONICAL: target.canonical,
        EN_URL: target.enUrl,
        ZH_URL: target.zhUrl,
        GZIP_CSS_KB: gzipCssKb,
        GZIP_JS_KB: gzipJsKb,
      };
      let html = renderTemplate(template, sysVars, dict, getAssetHash);
      if (target.zhDemoDict) {
        const demoDictPath = path.join(rootDir, target.zhDemoDict);
        if (fs.existsSync(demoDictPath)) {
          const phraseDict = JSON.parse(fs.readFileSync(demoDictPath, 'utf8'));
          const badVals = Object.entries(phraseDict).filter(([, v]) => typeof v !== 'string' || !v.trim());
          if (badVals.length) {
            throw new Error(`Empty value(s) in ${target.zhDemoDict}: ${badVals.map(([k]) => k).join(', ')}`);
          }
          const applied = applyDemoPhraseDict(html, phraseDict);
          html = applied.html;
          const unused = Object.keys(phraseDict).filter((k) => !applied.usedKeys.has(k));
          if (unused.length) {
            throw new Error(`Unused key(s) in ${target.zhDemoDict} (${unused.length}): ${unused.slice(0, 10).join(' | ')}`);
          }
        }
      }
      const outPath = path.join(rootDir, target.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, html, 'utf8');
      generated.push(target.out);
    }
  }
  console.log(`Docs compiled (${generated.length} files): ${generated.join(', ')}`);
  return generated;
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
  buildDocs();
}
