#!/usr/bin/env node
// Zero-dependency Kiln UI official template skeleton extractor for AI agents.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export const TEMPLATE_CATALOG = [
  {
    id: 'dashboard',
    file: 'docs/templates/dashboard.html',
    title: 'Overview Dashboard',
    titleZh: '店铺经营概览',
    shellWidth: '--dashboard',
    description: 'Store KPI overview with time-range segmented switch, promo notice, stat grid, split action list, and recent orders table.',
    descriptionZh: '经营概览仪表盘：统计周期分段切换、活动提示条、指标卡网格、双栏待办列表与近期订单表。',
    aliases: ['dashboard', 'overview', 'kpi', 'home', 'stats', 'analytics', 'summary', '概览', '经营概览', '仪表盘', '看板', '首页', '统计'],
    components: ['kiln-shell--dashboard', 'kiln-breadcrumb', 'kiln-page-header', 'kiln-segmented', 'kiln-notice', 'kiln-stat-grid', 'kiln-split', 'kiln-card-list', 'kiln-empty', 'kiln-table'],
  },
  {
    id: 'products',
    file: 'docs/templates/products.html',
    title: 'Product Catalog',
    titleZh: '商品管理',
    shellWidth: '--wide',
    description: 'Catalog CRUD table with status tabs, listbox filters, bulk selection bar, thumbnails, inline row popconfirm delete, and quick price drawer.',
    descriptionZh: '商品目录管理：状态页签、Listbox 筛选栏、批量操作栏、缩略图自适应表格、行内气泡确认删除与快速改价抽屉。',
    aliases: ['products', 'product', 'catalog', 'sku', 'items', 'inventory list', '商品', '商品管理', '商品列表', '目录', '商品目录'],
    components: ['kiln-shell--wide', 'kiln-card', 'kiln-card__tabs', 'kiln-filter-bar', 'kiln-select', 'data-kiln-listbox', 'kiln-bulk-bar', 'kiln-table', 'data-kiln-table-select', 'kiln-avatar--square', 'kiln-switch', 'data-kiln-popconfirm', 'kiln-empty', 'kiln-drawer'],
  },
  {
    id: 'workbench',
    file: 'docs/templates/workbench.html',
    title: 'Split Workbench',
    titleZh: '发布与编辑商品',
    shellWidth: 'default',
    description: 'Split editor workbench with unsaved guard, sticky editor bar, sortable media gallery, SKU repeater, live phone preview, and auto-synced SERP preview.',
    descriptionZh: '双栏编辑工作台：未保存守卫、顶部编辑条、拖拽排序图库、SKU 重复器、手机实时预览与自动绑定 SEO 预览。',
    aliases: ['workbench', 'editor', 'publish', 'create product', 'edit product', 'split editor', 'form editor', '工作台', '商品发布', '发布商品', '编辑商品', '双栏编辑', '发布', '编辑器'],
    components: ['kiln-workbench', 'kiln-editor-bar', 'kiln-gallery-grid', 'data-kiln-gallery', 'kiln-tag-input', 'kiln-repeater', 'kiln-switch', 'kiln-phone', 'kiln-serp'],
  },
  {
    id: 'categories',
    file: 'docs/templates/categories.html',
    title: 'Categories & Inventory',
    titleZh: '分类与库存盘点',
    shellWidth: 'default',
    description: 'Tabbed category hierarchy table, low-stock alert table, inventory movement log, and category creation modal.',
    descriptionZh: '分类与库存盘点：页签切换分类表、低库存预警表、出入库流水日志与新增分类弹窗。',
    aliases: ['categories', 'category', 'inventory', 'stock', 'warehouse', 'taxonomy', '分类', '类目', '库存', '库存盘点', '低库存', '盘点'],
    components: ['kiln-tabs', 'kiln-card', 'kiln-filter-bar', 'kiln-search', 'kiln-table', 'kiln-modal'],
  },
  {
    id: 'list-page',
    file: 'docs/templates/list-page.html',
    title: 'Orders & Manual Order',
    titleZh: '订单管理',
    shellWidth: '--wide',
    description: 'Full order list with KPI strip, 6-state card tabs, listbox & date-range filter bar, bulk bar, adaptive table, fulfillment modal, searchable combobox manual order modal, and quick-view drawer.',
    descriptionZh: '订单管理列表页：指标栏、多状态页签、Listbox 与日期范围筛选栏、批量条、自适应表格、发货弹窗、Combobox 可搜索代客下单弹窗与订单速览抽屉。',
    aliases: ['list-page', 'list', 'orders', 'order', 'crud', 'table', 'fulfillment', 'manual order', '订单', '订单管理', '订单列表', '列表', '列表页', '表格', '发货', '代客下单'],
    components: ['kiln-shell--wide', 'kiln-stat-grid', 'kiln-card__tabs', 'kiln-filter-bar', 'data-kiln-listbox', 'kiln-date-range', 'kiln-bulk-bar', 'kiln-table', 'kiln-pagination', 'data-kiln-combobox', 'kiln-modal', 'kiln-drawer'],
  },
  {
    id: 'detail-drawer',
    file: 'docs/templates/detail-drawer.html',
    title: 'Order Detail & Slip',
    titleZh: '订单详情与物流',
    shellWidth: 'default',
    description: 'Detail page with breadcrumb, fulfillment stepper, split layout, line-items table, diff block, timeline, stacked kv panel, edit/ship drawers, and print modal.',
    descriptionZh: '订单详情与物流页：面包屑、履约步骤条、双栏布局、商品明细表、改价差异对比、时间线、键值摘要、编辑抽屉与打印面单弹窗。',
    aliases: ['detail-drawer', 'detail', 'order detail', 'shipping', 'slip', 'tracking', 'timeline', '详情', '订单详情', '物流', '详情页', '面单', '时间线'],
    components: ['kiln-breadcrumb', 'kiln-stepper', 'kiln-split', 'kiln-table', 'kiln-diff', 'kiln-timeline', 'kiln-kv--stacked', 'kiln-drawer', 'kiln-modal', 'kiln-no-print', 'kiln-print-only'],
  },
  {
    id: 'refunds',
    file: 'docs/templates/refunds.html',
    title: 'Refunds & Disputes',
    titleZh: '售后退款维权',
    shellWidth: '--wide',
    description: 'After-sales dispute queue with summary stats, type-filtered adaptive table, and inspection drawer with restock option.',
    descriptionZh: '售后退款维权：统计卡、类型筛选表格与审核抽屉（含自动回补库存勾选）。',
    aliases: ['refunds', 'refund', 'disputes', 'dispute', 'returns', 'after-sales', '售后', '退款', '维权', '退货', '售后退款', '争议'],
    components: ['kiln-shell--wide', 'kiln-stat-grid', 'kiln-card__tabs', 'kiln-filter-bar', 'kiln-table', 'kiln-empty', 'kiln-drawer', 'kiln-kv'],
  },
  {
    id: 'compare',
    file: 'docs/templates/compare.html',
    title: 'Customers & VIP Matrix',
    titleZh: '客户与会员等级',
    shellWidth: '--wide',
    description: 'Customer directory with stats, pinned compare matrix table for VIP tiers, customer modal, and wide order-history drawer.',
    descriptionZh: '客户与会员等级：统计指标、固定列对比矩阵表、新增客户弹窗与宽版消费历史抽屉。',
    aliases: ['compare', 'customers', 'customer', 'members', 'vip', 'matrix', 'tiers', 'crm', '客户', '会员', '会员等级', '对比', '对比表', '矩阵', 'vip矩阵'],
    components: ['kiln-shell--wide', 'kiln-stat-grid', 'kiln-tabs', 'kiln-filter-bar', 'kiln-table', 'kiln-empty', 'kiln-modal', 'kiln-drawer--lg'],
  },
  {
    id: 'marketing',
    file: 'docs/templates/marketing.html',
    title: 'Coupons & Notices',
    titleZh: '优惠券与促销',
    shellWidth: '--wide',
    description: 'Marketing console with KPI stats, progress-bar coupon table, datetime-scheduled coupon modal, announcement form, and live notice banner preview.',
    descriptionZh: '营销促销页：统计栏、带核销进度条的优惠券表、带日期时间选择的建券弹窗、全站公告表单与实时通知预览。',
    aliases: ['marketing', 'coupons', 'coupon', 'promotions', 'promo', 'campaigns', 'announcements', '营销', '促销', '优惠券', '活动', '公告'],
    components: ['kiln-shell--wide', 'kiln-stat-grid', 'kiln-card__tabs', 'kiln-filter-bar', 'kiln-progress', 'kiln-table', 'kiln-empty', 'kiln-date-picker', 'kiln-switch', 'kiln-modal', 'kiln-notice', 'kiln-card'],
  },
  {
    id: 'finance',
    file: 'docs/templates/finance.html',
    title: 'Finance & Payouts',
    titleZh: '资金对账与提现',
    shellWidth: 'default',
    description: 'Balance summary stats, payment-channel progress meters, filtered ledger table, and withdrawal payout modal.',
    descriptionZh: '财务对账与提现：余额统计卡、收款渠道占比进度条、筛选账务流水表与申请提现弹窗。',
    aliases: ['finance', 'payouts', 'payout', 'ledger', 'billing', 'settlement', 'wallet', 'withdraw', '财务', '资金', '对账', '提现', '流水', '结算', '余额'],
    components: ['kiln-stat-grid', 'kiln-progress', 'kiln-card', 'kiln-card__tabs', 'kiln-filter-bar', 'kiln-table', 'kiln-empty', 'kiln-status', 'kiln-modal'],
  },
  {
    id: 'settings-page',
    file: 'docs/templates/settings-page.html',
    title: 'Payment & Shipping Settings',
    titleZh: '店铺与支付物流设置',
    shellWidth: 'default',
    description: 'Vertical pill-tab settings form with unsaved guard, square brand logo media picker, secret input toggles, shipping zone repeater, sticky save bar, and danger reset section.',
    descriptionZh: '系统设置页：纵向胶囊页签、未保存守卫、方形店铺 Logo 媒体选择器、密钥显隐输入框、运费模板重复器、吸底保存栏与危险重置区。',
    aliases: ['settings-page', 'settings', 'setting', 'config', 'configuration', 'preferences', 'payment', 'shipping', '设置', '系统设置', '店铺设置', '配置', '支付设置', '物流设置'],
    components: ['kiln-tabs--vertical', 'kiln-tabs--pills', 'kiln-media-picker', 'kiln-secret', 'kiln-repeater', 'kiln-save-bar', 'kiln-card', 'kiln-switch'],
  },
  {
    id: 'entry-states',
    file: 'docs/templates/entry-states.html',
    title: 'Staff Roles, Login & States',
    titleZh: '员工权限与登录',
    shellWidth: '--wide',
    description: 'Hash-synced tabs for staff directory table, role modal, and checkable permission tree, standalone entry/login screen with 6-digit OTP verification, and 503/403 result state pages.',
    descriptionZh: '员工权限与入口状态：Hash 同步页签、员工表与角色弹窗、可勾选权限树、带 6 位 OTP 验证码的独立登录页、以及 503 维护 / 403 权限拦截 Result 状态页。',
    aliases: ['entry-states', 'entry', 'login', 'signin', 'auth', 'staff', 'roles', 'rbac', 'permissions', 'maintenance', '503', '403', '404', 'error page', '登录', '权限', '员工', '角色', '维护', '状态页', '入口'],
    components: ['kiln-shell--wide', 'kiln-tabs', 'kiln-table', 'kiln-switch', 'kiln-tree', 'kiln-modal', 'kiln-entry', 'kiln-otp', 'kiln-error', 'kiln-result'],
  },
];

const TEMPLATE_BY_ID = new Map(TEMPLATE_CATALOG.map(t => [t.id, t]));
const TEMPLATE_ID_PATTERN = TEMPLATE_CATALOG.map(t => t.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const CROSS_PAGE_LINK_RE = new RegExp(`(\\bhref\\s*=\\s*["'])(?:\\.\\/)?(${TEMPLATE_ID_PATTERN})\\.html(?:#([a-zA-Z0-9_-]+))?(["'])`, 'gi');
const PROTECTED_PROSE_CLASSES = new Set(['kiln-page-sub', 'kiln-subtitle', 'kiln-card__desc', 'kiln-hint']);

function sanitizeBrandAndLinks(html) {
  let out = html
    .replace(/岚物生活商城商家后台/g, 'Acme Store Admin')
    .replace(/岚物生活商城/g, 'Acme Store')
    .replace(/岚物商城/g, 'Acme Store')
    .replace(/岚物/g, 'Acme')
    .replace(/Looma Living Admin/gi, 'Acme Store Admin')
    .replace(/Looma Living/gi, 'Acme Store')
    .replace(/Looma Store Admin/gi, 'Acme Store Admin')
    .replace(/Looma Store/gi, 'Acme Store')
    .replace(/\bLooma\b/gi, 'Acme')
    .replace(/https:\/\/shop\.looma\.example/gi, 'https://store.example.com')
    .replace(/shop\.looma\.example/gi, 'store.example.com')
    .replace(/looma-store\.example/gi, 'store.example.com')
    .replace(/looma\.example/gi, 'example.com')
    .replace(/\blooma-/gi, 'acme-');

  out = out.replace(CROSS_PAGE_LINK_RE, (_, open, id, hash, close) => {
    const anchor = hash ? `${id}-${hash}` : id;
    return `${open}#${anchor}${close}`;
  });
  return out;
}

function hasProtectedProseClass(openTag) {
  const m = openTag.match(/\bclass\s*=\s*"([^"]*)"/i);
  if (!m) return false;
  return m[1].split(/\s+/).some(c => PROTECTED_PROSE_CLASSES.has(c));
}

function trimProseAtBoundary(text, maxLen = 120) {
  if (text.length <= maxLen) return text;
  const slice = text.slice(0, maxLen);

  // Prefer complete sentence boundary (Chinese or English).
  const sentenceMatches = [...slice.matchAll(/[。！？；]|[.!?](?=\s|$)/g)];
  const lastSentence = sentenceMatches.at(-1);
  if (lastSentence && lastSentence.index >= 40) {
    return slice.slice(0, lastSentence.index + 1).trim();
  }

  // Next prefer clause or word boundary.
  const clauseMatches = [...slice.matchAll(/[，,;]|\s+/g)];
  const lastClause = clauseMatches.at(-1);
  if (lastClause && lastClause.index >= 60) {
    return `${slice.slice(0, lastClause.index).replace(/[,，;；\s]+$/, '')}…`;
  }

  return `${slice.trimEnd()}…`;
}

export function listTemplates(kilnRoot = rootDir) {
  return TEMPLATE_CATALOG.map(meta => {
    const fullPath = path.join(kilnRoot, meta.file);
    return {
      id: meta.id,
      file: meta.file,
      exists: fs.existsSync(fullPath),
      title: meta.title,
      titleZh: meta.titleZh,
      shellWidth: meta.shellWidth,
      description: meta.description,
      descriptionZh: meta.descriptionZh,
      aliases: [...meta.aliases],
      components: [...meta.components],
    };
  });
}

function scoreTemplate(meta, rawQuery) {
  const q = rawQuery.toLowerCase().trim();
  if (!q) return 0;
  let score = 0;
  if (meta.id === q) return 1000;
  if (meta.id === q.replace(/\.html$/i, '')) return 950;
  if (meta.aliases.some(a => a.toLowerCase() === q)) score += 200;
  if (meta.title.toLowerCase() === q || meta.titleZh.toLowerCase() === q) score += 180;
  if (meta.id.includes(q)) score += 90;
  for (const alias of meta.aliases) {
    const low = alias.toLowerCase();
    if (low.includes(q)) score += 60;
    else if (q.length >= 2 && q.includes(low)) score += 50;
  }
  const tokens = q.split(/[\s,;/|_-]+/).filter(t => t.length >= 2);
  const haystack = `${meta.id} ${meta.title} ${meta.titleZh} ${meta.description} ${meta.descriptionZh} ${meta.aliases.join(' ')} ${meta.components.join(' ')}`.toLowerCase();
  for (const tok of tokens) {
    if (meta.id.includes(tok)) score += 35;
    if (meta.aliases.some(a => a.toLowerCase() === tok)) score += 45;
    else if (haystack.includes(tok)) score += 18;
  }
  return score;
}

function resolveTemplate(query) {
  const raw = String(query || '').trim();
  if (!raw) return null;
  const ranked = TEMPLATE_CATALOG
    .map(meta => ({ meta, score: scoreTemplate(meta, raw) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || a.meta.id.localeCompare(b.meta.id));
  return ranked[0]?.meta || null;
}

function stripClassTokens(htmlTag, removeSet) {
  return htmlTag.replace(/\bclass\s*=\s*"([^"]*)"/i, (_, value) => {
    const next = value.split(/\s+/).filter(c => c && !removeSet.has(c));
    return next.length ? `class="${next.join(' ')}"` : '';
  });
}

function buildAssetHeadBlock(host) {
  if (host === 'wp') {
    return [
      '  <link rel="stylesheet" href="assets/kiln-ui/css/kiln-ui.min.css">',
      '  <link rel="stylesheet" href="assets/kiln-ui/css/kiln-ui-wp.min.css">',
      '  <script src="assets/kiln-ui/js/kiln-ui-wp.min.js" defer></script>',
      '  <script src="assets/kiln-ui/js/kiln-ui.min.js" defer></script>',
    ].join('\n');
  }
  return [
    '  <link rel="stylesheet" href="assets/kiln-ui/css/kiln-ui.min.css">',
    '  <script src="assets/kiln-ui/js/kiln-ui.min.js" defer></script>',
  ].join('\n');
}

function cleanTemplateHtml(rawHtml, host) {
  let html = rawHtml.replace(/\r\n/g, '\n');

  // Remove demo stylesheets and Kiln dev stylesheets (re-injected cleanly below).
  html = html.replace(/^[ \t]*<link\b[^>]*\bhref\s*=\s*"[^"]*(?:docs\.css|kiln-ui(?:-wp)?(?:\.min)?\.css)"[^>]*>[ \t]*\n?/gim, '');

  // Remove demo external scripts (wp-sim, suite-store, docs, list-page, kiln-ui*).
  html = html.replace(/^[ \t]*<script\b[^>]*\bsrc\s*=\s*"[^"]*(?:wp-sim\.js|suite-store\.js|docs\.js|list-page\.js|kiln-ui(?:-wp)?(?:\.min)?\.js)"[^>]*>\s*<\/script>[ \t]*\n?/gim, '');

  // Remove all inline <script>...</script> blocks (demo host-switchers and mock store renderers).
  html = html.replace(/^[ \t]*<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>[ \t]*\n?/gim, '');

  // Remove demo-only HTML comments mentioning wp-sim / suite-store / docs.
  html = html.replace(/<!--[^-]*(?:wp-sim|suite-store|docs\.|kiln_suite_host)[\s\S]*?-->/gi, '');

  // Rewrite SVG sprite paths from docs/templates/ to project assets path.
  html = html.replace(/(?:\.\.\/)+dist\/icons\/(kiln-(?:ui|brands)\.svg)/g, 'assets/kiln-ui/icons/$1');
  html = html.replace(/dist\/icons\/(kiln-(?:ui|brands)\.svg)/g, 'assets/kiln-ui/icons/$1');

  // Strip demo entry banner image so downstream apps never hit 404 (falls back to pure-CSS art).
  html = html.replace(
    /(<div\b[^>]*\bkiln-entry__art\b[^>]*>)\s*<img\b[^>]*\bsrc\s*=\s*"[^"]*entry-console-art\.jpg"[^>]*>\s*(<\/div>)/gi,
    '$1<!-- Optional: insert your own 16:9 brand <img src="..." alt="">; leave empty for pure-CSS fallback -->$2'
  );

  // Inject clean host-specific Kiln UI assets before </head>.
  const assetBlock = buildAssetHeadBlock(host);
  if (/<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, `${assetBlock}\n</head>`);
  }

  // Strip demo body classes and data-wp-template attribute.
  const bodyRemoveClasses = new Set(host === 'wp'
    ? ['kiln-wp-shell', 'kiln-docs-shell', 'kiln-standalone']
    : ['kiln-wp-shell', 'kiln-docs-shell']);
  html = html.replace(/<body\b[^>]*>/i, tag => {
    let next = stripClassTokens(tag, bodyRemoveClasses);
    next = next.replace(/\s+data-wp-template\s*=\s*"[^"]*"/i, '');
    return next.replace(/\s+>/g, '>');
  });

  // Clean admin root container.
  if (host === 'wp') {
    const wpRootRemove = new Set(['wp-sim__content', 'kiln-app', 'kiln-standalone']);
    html = html.replace(/<main\b([^>]*\bkiln-admin\b[^>]*)>/i, (_, attrs) => {
      let tag = `<div${attrs}>`;
      tag = stripClassTokens(tag, wpRootRemove);
      if (!/\bwrap\b/.test(tag)) {
        tag = tag.replace(/\bclass\s*=\s*"([^"]*)"/i, (__, cls) => `class="wrap ${cls}"`);
      }
      return tag.replace(/\s+>/g, '>');
    });
    // Close matching </main> with </div> (official templates have one <main>).
    html = html.replace(/<\/main>/i, '</div>');
    // Guard against any nested .kiln-app or .kiln-standalone classes left inside.
    html = html.replace(/\bclass\s*=\s*"([^"]*\b(?:kiln-app|kiln-standalone)\b[^"]*)"/g, (_, cls) => {
      const filtered = cls.split(/\s+/).filter(c => c && c !== 'kiln-app' && c !== 'kiln-standalone');
      return filtered.length ? `class="${filtered.join(' ')}"` : '';
    });
  } else {
    html = html.replace(/<main\b([^>]*\bkiln-admin\b[^>]*)>/i, (_, attrs) => {
      let tag = `<main${attrs}>`;
      tag = stripClassTokens(tag, new Set(['wp-sim__content']));
      return tag.replace(/\s+>/g, '>');
    });
  }

  // Replace demo brand names, demo domains, and cross-page demo template .html links.
  html = sanitizeBrandAndLinks(html);

  // Collapse excessive blank lines.
  html = html.replace(/\n{3,}/g, '\n\n').trim() + '\n';
  return html;
}

function buildSkeleton(cleanedHtml, meta, host) {
  let skel = cleanedHtml;

  // Keep only the minimal head shell (doctype + title + standard Kiln assets).
  const titleMatch = skel.match(/<title>([^<]+)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s*·\s*(?:Acme Store|Looma Living|Looma Store|岚物生活商城)(?:\s+Admin)?\s*/, ' ') : `${meta.title} — Kiln UI`;
  const langMatch = skel.match(/<html\b[^>]*\blang="([^"]+)"/i);
  const lang = langMatch ? langMatch[1] : 'en';
  const bodyMatch = skel.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  let body = bodyMatch ? bodyMatch[1] : skel;

  // Remove HTML comments to save tokens (header below summarizes structure).
  body = body.replace(/<!--[\s\S]*?-->/g, '');

  // Collapse <tbody> with multiple <tr> rows into one representative row.
  body = body.replace(/<tbody([^>]*)>([\s\S]*?)<\/tbody>/gi, (_, attrs, inner) => {
    const rows = [...inner.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)];
    if (!rows.length) return `<tbody${attrs}></tbody>`;
    const first = rows[0][0].replace(/\s+/g, ' ').trim();
    const extra = rows.length > 1 ? `\n<!-- … ${rows.length - 1} more row(s) -->` : '';
    return `<tbody${attrs}>\n${first}${extra}\n</tbody>`;
  });

  // Compact repeated <option> elements inside <select> when there are many.
  body = body.replace(/<select([^>]*)>([\s\S]*?)<\/select>/gi, (full, attrs, inner) => {
    const opts = [...inner.matchAll(/<option\b[\s\S]*?<\/option>/gi)];
    if (opts.length <= 3) return full;
    const kept = opts.slice(0, 2).map(m => m[0].replace(/\s+/g, ' ').trim()).join('\n');
    return `<select${attrs}>\n${kept}\n<!-- … ${opts.length - 2} more option(s) -->\n</select>`;
  });

  // Keep short subtitles/descriptions intact; only trim long regular prose (>120 chars) at a boundary.
  body = body.replace(/(<(?:p|dd)\b[^>]*>)([\s\S]*?)(<\/(?:p|dd)>)/gi, (full, open, text, close) => {
    if (/<(?:input|button|select|textarea|a|svg)\b/i.test(text)) return full;
    if (hasProtectedProseClass(open)) return full;
    const plain = text.replace(/\s+/g, ' ').trim();
    if (plain.length <= 120) return full;
    return `${open}${trimProseAtBoundary(plain, 120)}${close}`;
  });

  // Normalize indentation to compact 2-space-free lines for token efficiency.
  body = body
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');

  const headerComment = [
    `  <!-- Kiln UI Template Skeleton: ${meta.id} (${meta.title}) -->`,
    `  <!-- Host: ${host} | Shell width: ${meta.shellWidth} | Core: ${meta.components.slice(0, 8).join(', ')} -->`,
  ].join('\n');

  return [
    '<!doctype html>',
    `<html lang="${lang}">`,
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${title.trim()}</title>`,
    buildAssetHeadBlock(host),
    '</head>',
    '<body>',
    headerComment,
    body,
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

function extractSymbols(html) {
  const classes = new Set();
  for (const m of html.matchAll(/\bclass\s*=\s*"([^"]+)"/g)) {
    for (const c of m[1].split(/\s+/)) {
      if (c.startsWith('kiln-')) classes.add(c);
    }
  }
  const attributes = new Set();
  for (const m of html.matchAll(/\b(data-kiln-[a-z0-9-]+)\b/g)) {
    attributes.add(m[1]);
  }
  const icons = new Set();
  for (const m of html.matchAll(/kiln-ui\.svg#([a-z0-9-]+)/g)) {
    icons.add(m[1]);
  }
  return {
    classes: [...classes].sort(),
    attributes: [...attributes].sort(),
    icons: [...icons].sort(),
  };
}

const SECTION_ORDER = ['header', 'filters', 'table', 'form', 'drawer', 'modal'];
const SECTION_ALIASES = new Map([
  ['header', 'header'],
  ['head', 'header'],
  ['page-header', 'header'],
  ['topbar', 'header'],
  ['stats', 'header'],
  ['stat', 'header'],
  ['kpi', 'header'],
  ['顶栏', 'header'],
  ['页头', 'header'],
  ['标题栏', 'header'],
  ['头部', 'header'],
  ['统计', 'header'],
  ['指标', 'header'],
  ['filters', 'filters'],
  ['filter', 'filters'],
  ['filter-bar', 'filters'],
  ['tabs', 'filters'],
  ['筛选', 'filters'],
  ['筛选栏', 'filters'],
  ['过滤', 'filters'],
  ['页签', 'filters'],
  ['table', 'table'],
  ['tables', 'table'],
  ['list', 'table'],
  ['表格', 'table'],
  ['数据表', 'table'],
  ['列表', 'table'],
  ['form', 'form'],
  ['forms', 'form'],
  ['editor', 'form'],
  ['workbench', 'form'],
  ['表单', 'form'],
  ['编辑', 'form'],
  ['工作台', 'form'],
  ['drawer', 'drawer'],
  ['drawers', 'drawer'],
  ['panel', 'drawer'],
  ['抽屉', 'drawer'],
  ['侧滑', 'drawer'],
  ['modal', 'modal'],
  ['modals', 'modal'],
  ['dialog', 'modal'],
  ['popup', 'modal'],
  ['弹窗', 'modal'],
  ['对话框', 'modal'],
]);

const HTML_VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

function normalizeMaxChars(raw) {
  if (raw === undefined || raw === null || raw === '' || raw === false || raw === 0 || raw === '0') {
    return 0;
  }
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 400) {
    throw new Error(`Invalid maxChars "${raw}". Expected an integer >= 400 (or 0 to disable).`);
  }
  return num;
}

function normalizeSectionName(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return null;
  const key = String(raw).trim().toLowerCase();
  const mapped = SECTION_ALIASES.get(key);
  if (!mapped) {
    throw new Error(`Unknown section "${raw}". Valid sections: ${SECTION_ORDER.join(', ')}.`);
  }
  return mapped;
}

function parseClassSet(attrText) {
  const m = attrText.match(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
  const raw = m ? (m[1] ?? m[2] ?? m[3] ?? '') : '';
  return new Set(raw.split(/\s+/).filter(Boolean));
}

function parseHtmlElements(html) {
  const nodes = [];
  const stack = [];
  const len = html.length;
  let i = 0;

  while (i < len) {
    const lt = html.indexOf('<', i);
    if (lt === -1) break;

    // Skip HTML comments.
    if (html.startsWith('<!--', lt)) {
      const endComment = html.indexOf('-->', lt + 4);
      i = endComment === -1 ? len : endComment + 3;
      continue;
    }

    // Skip doctype / processing instructions.
    if (html[lt + 1] === '!' || html[lt + 1] === '?') {
      const gt = html.indexOf('>', lt + 2);
      i = gt === -1 ? len : gt + 1;
      continue;
    }

    const isClose = html[lt + 1] === '/';
    let j = isClose ? lt + 2 : lt + 1;
    let quote = '';
    while (j < len) {
      const ch = html[j];
      if (quote) {
        if (ch === quote) quote = '';
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      j += 1;
    }
    if (j >= len) break;

    const rawTag = html.slice(isClose ? lt + 2 : lt + 1, j);
    const nameMatch = rawTag.match(/^\s*([a-zA-Z][a-zA-Z0-9:-]*)/);
    if (!nameMatch) {
      i = j + 1;
      continue;
    }
    const tag = nameMatch[1].toLowerCase();

    if (isClose) {
      let matchIdx = -1;
      for (let k = stack.length - 1; k >= 0; k -= 1) {
        if (stack[k].tag === tag) {
          matchIdx = k;
          break;
        }
      }
      if (matchIdx !== -1) {
        for (let k = stack.length - 1; k >= matchIdx; k -= 1) {
          const entry = stack[k];
          const endPos = k === matchIdx ? j + 1 : lt;
          nodes.push({
            tag: entry.tag,
            start: entry.start,
            end: endPos,
            classes: entry.classes,
          });
        }
        stack.length = matchIdx;
      }
      i = j + 1;
      continue;
    }

    const attrs = rawTag.slice(nameMatch[0].length);
    const selfClosing = /\/\s*$/.test(rawTag) || HTML_VOID_TAGS.has(tag);
    const classes = parseClassSet(attrs);

    // Skip raw text content of <script>/<style> if any remain.
    if (!selfClosing && (tag === 'script' || tag === 'style')) {
      const closeRe = new RegExp(`</${tag}\\s*>`, 'gi');
      closeRe.lastIndex = j + 1;
      const cm = closeRe.exec(html);
      const endPos = cm ? cm.index + cm[0].length : len;
      nodes.push({ tag, start: lt, end: endPos, classes });
      i = endPos;
      continue;
    }

    if (selfClosing) {
      nodes.push({ tag, start: lt, end: j + 1, classes });
    } else {
      stack.push({ tag, start: lt, classes });
    }
    i = j + 1;
  }

  // Close any remaining open tags cleanly at EOF.
  for (let k = stack.length - 1; k >= 0; k -= 1) {
    nodes.push({ tag: stack[k].tag, start: stack[k].start, end: len, classes: stack[k].classes });
  }

  nodes.sort((a, b) => a.start - b.start || b.end - a.end);
  return nodes;
}

function selectOutermost(nodes) {
  const out = [];
  for (const node of nodes) {
    if (out.some(parent => node.start >= parent.start && node.end <= parent.end)) continue;
    out.push(node);
  }
  return out;
}

function collectSections(html) {
  const nodes = parseHtmlElements(html);
  const matched = new Map();

  for (const name of SECTION_ORDER) {
    let candidates = [];
    if (name === 'header') {
      candidates = nodes.filter(n => n.classes.has('kiln-page-header') || n.classes.has('kiln-editor-bar'));
    } else if (name === 'filters') {
      candidates = nodes.filter(n => n.classes.has('kiln-filter-bar') || n.classes.has('kiln-card__tabs'));
    } else if (name === 'table') {
      const cardsWithTable = nodes.filter(n => n.classes.has('kiln-card') && /\bdata-kiln-table\b/i.test(html.slice(n.start, n.end)));
      const wraps = nodes.filter(n => n.classes.has('kiln-table-wrap'));
      candidates = [...cardsWithTable, ...wraps].sort((a, b) => a.start - b.start || b.end - a.end);
    } else if (name === 'form') {
      candidates = nodes.filter(n => n.tag === 'form' || n.classes.has('kiln-workbench'));
    } else if (name === 'drawer') {
      candidates = nodes.filter(n => n.classes.has('kiln-drawer'));
    } else if (name === 'modal') {
      candidates = nodes.filter(n => n.classes.has('kiln-modal'));
    }
    const outer = selectOutermost(candidates);
    if (outer.length) {
      matched.set(name, outer.map(n => html.slice(n.start, n.end)));
    }
  }

  return matched;
}

function truncateHtmlLines(html, maxChars, availableSections) {
  if (html.length <= maxChars) {
    return { html, truncated: false };
  }
  const sectionHint = availableSections.length ? `<${availableSections.join('|')}>` : '<section>';
  const comment = `\n<!-- ... truncated; Use --section ${sectionHint} to fetch a focused block. -->`;
  const room = Math.max(0, maxChars - comment.length);
  let cut = html.slice(0, room);
  const lastNl = cut.lastIndexOf('\n');
  if (lastNl > 0) {
    cut = cut.slice(0, lastNl);
  }
  return { html: cut + comment, truncated: true };
}

export function lookupTemplate(query, options = {}) {
  const q = String(query || '').trim();
  if (!q) {
    throw new Error('Template query is required. Use --list to inspect all 12 templates.');
  }
  const kilnRoot = options.kilnRoot || rootDir;
  const host = options.host || 'web';
  if (!['web', 'wp'].includes(host)) {
    throw new Error(`Invalid host "${host}". Expected "web" or "wp".`);
  }
  const skeletonOnly = Boolean(options.skeletonOnly);
  const section = normalizeSectionName(options.section);
  const maxChars = normalizeMaxChars(options.maxChars);

  const meta = TEMPLATE_BY_ID.get(q) || resolveTemplate(q);
  if (!meta) {
    const ids = TEMPLATE_CATALOG.map(t => t.id).join(', ');
    throw new Error(`No template matched "${q}". Available templates: ${ids}`);
  }

  const fullPath = path.join(kilnRoot, meta.file);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Template source file missing: ${meta.file}`);
  }
  const rawHtml = fs.readFileSync(fullPath, 'utf8');
  const cleanedHtml = cleanTemplateHtml(rawHtml, host);
  let outputHtml = skeletonOnly ? buildSkeleton(cleanedHtml, meta, host) : cleanedHtml;

  const sectionMap = collectSections(outputHtml);
  const availableSections = SECTION_ORDER.filter(name => sectionMap.has(name));

  if (section) {
    const blocks = sectionMap.get(section);
    if (!blocks || !blocks.length) {
      const avail = availableSections.length ? availableSections.join(', ') : 'none';
      throw new Error(`Section "${section}" not found in "${meta.id}". Available sections: ${avail}.`);
    }
    outputHtml = blocks.join('\n\n') + '\n';
  }

  let truncated = false;
  if (maxChars > 0) {
    const res = truncateHtmlLines(outputHtml.trimEnd(), Math.max(1, maxChars - 1), availableSections);
    outputHtml = res.html + '\n';
    truncated = res.truncated;
  }

  const symbols = extractSymbols(cleanedHtml);
  const originalBytes = Buffer.byteLength(rawHtml, 'utf8');
  const cleanedBytes = Buffer.byteLength(cleanedHtml, 'utf8');
  const outputBytes = Buffer.byteLength(outputHtml, 'utf8');

  return {
    id: meta.id,
    file: meta.file,
    title: meta.title,
    titleZh: meta.titleZh,
    host,
    shellWidth: meta.shellWidth,
    skeletonOnly,
    section,
    availableSections,
    maxChars,
    truncated,
    description: meta.description,
    descriptionZh: meta.descriptionZh,
    aliases: [...meta.aliases],
    components: [...meta.components],
    detectedClasses: symbols.classes,
    detectedAttributes: symbols.attributes,
    detectedIcons: symbols.icons,
    strippedDemoDeps: ['docs.css', 'wp-sim.js', 'suite-store.js', 'list-page.js', 'kiln-docs-shell', 'kiln-wp-shell', 'wp-sim__content', 'inline-demo-scripts'],
    stats: {
      originalBytes,
      cleanedBytes,
      outputBytes,
      savedPercent: originalBytes > 0 ? Math.max(0, Math.round((1 - outputBytes / originalBytes) * 100)) : 0,
    },
    html: outputHtml,
  };
}

const USAGE = 'kiln-ui template <query|--list> [--host web|wp] [--skeleton-only] [--section <name>] [--max-chars <n>] [--json]';

export function runTemplateCli(argv = process.argv.slice(2)) {
  let list = false;
  let json = false;
  let skeletonOnly = false;
  let host = 'web';
  let section;
  let maxChars = 0;
  const terms = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      console.log(USAGE);
      return;
    } else if (arg === '--list') {
      list = true;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--skeleton-only' || arg === '--skeleton') {
      skeletonOnly = true;
    } else if (arg === '--host') {
      const next = argv[++i];
      if (!next || !['web', 'wp'].includes(next)) {
        throw new Error('Option --host requires "web" or "wp".');
      }
      host = next;
    } else if (arg.startsWith('--host=')) {
      const val = arg.slice('--host='.length);
      if (!['web', 'wp'].includes(val)) {
        throw new Error('Option --host requires "web" or "wp".');
      }
      host = val;
    } else if (arg === '--section') {
      const next = argv[++i];
      if (!next || next.startsWith('-')) {
        throw new Error(`Option --section requires one of: ${SECTION_ORDER.join(', ')}.`);
      }
      section = next;
    } else if (arg.startsWith('--section=')) {
      section = arg.slice('--section='.length);
    } else if (arg === '--max-chars') {
      const next = argv[++i];
      if (next === undefined) {
        throw new Error('Option --max-chars requires an integer >= 400.');
      }
      maxChars = normalizeMaxChars(next);
    } else if (arg.startsWith('--max-chars=')) {
      maxChars = normalizeMaxChars(arg.slice('--max-chars='.length));
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}\n${USAGE}`);
    } else {
      terms.push(arg);
    }
  }

  if (list) {
    if (terms.length || section || skeletonOnly || maxChars > 0) {
      throw new Error('Option --list cannot be combined with a template query, --section, --skeleton-only, or --max-chars.');
    }
    const items = listTemplates();
    if (json) {
      console.log(JSON.stringify(items, null, 2));
      return;
    }
    console.log(`Kiln UI official templates (${items.length}):`);
    for (const item of items) {
      console.log(`  ${item.id.padEnd(15)} [${item.shellWidth.padEnd(11)}] ${item.title} (${item.titleZh})`);
      console.log(`    ${item.description}`);
      console.log(`    Components: ${item.components.join(', ')}`);
    }
    return;
  }

  if (!terms.length) {
    throw new Error(USAGE);
  }

  const result = lookupTemplate(terms.join(' '), { host, skeletonOnly, section, maxChars });
  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(result.html.trimEnd());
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
    runTemplateCli();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  }
}
