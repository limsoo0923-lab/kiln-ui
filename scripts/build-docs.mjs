#!/usr/bin/env node
/**
 * Kiln UI zero-dependency static bilingual docs compiler.
 * Compiles docs/src/{index,docs}.tpl.html + docs/i18n/{home,docs}.{en,zh}.json
 * into root English pages (index.html, docs.html) and Chinese pages (zh/index.html, zh/docs.html).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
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
        altHref: './zh/index.html',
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
        altHref: '../index.html',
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
      };
      const html = renderTemplate(template, sysVars, dict, getAssetHash);
      const outPath = path.join(rootDir, target.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, html, 'utf8');
      generated.push(target.out);
    }
  }
  console.log(`Docs compiled (${generated.length} files): ${generated.join(', ')}`);
  return generated;
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  buildDocs();
}
