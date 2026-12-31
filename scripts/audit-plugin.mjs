#!/usr/bin/env node
// Static Web and WordPress integration audit.
import { registryFor, identify, auditStyles, applyReviews, resolveLang } from './audit-policy.mjs';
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
const KILN_ESM_ASSET_NAMES = new Set([
  'kiln-ui.mjs',
  'kiln-ui-core.mjs',
  'kiln-ui-core.min.js',
  'kiln-ui-core.min.css',
]);

const SCAN_EXTS = new Set(['.php', '.html', '.htm', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.css', '.vue', '.svelte']);
const MARKUP_EXTS = new Set(['.php', '.html', '.htm']);
const SFC_EXTS = new Set(['.vue', '.svelte']);
const SCRIPT_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx']);
const VOID_HTML_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const FLUSH_CARD_CHILDREN = new Set(['kiln-filter-bar', 'kiln-table-wrap', 'kiln-card-list', 'kiln-card__tabs', 'kiln-stat-grid--grouped']);
const SELF_BORDERED_BLOCKS = new Set(['kiln-notice', 'kiln-stat-grid', 'kiln-code-block', 'kiln-disclosure-group', 'kiln-serp']);
const ACTION_CONTAINERS = new Set(['kiln-page-actions', 'kiln-card__actions', 'kiln-modal__foot', 'kiln-drawer__foot', 'kiln-editor-bar', 'kiln-save-bar']);
const NON_PURE_CSS_LANGS = new Set(['scss', 'sass', 'less', 'stylus', 'styl', 'postcss', 'pcss']);
const BARE_INPUT_IGNORED_TYPES = new Set(['hidden', 'checkbox', 'radio', 'file', 'range', 'color']);
const BARE_INPUT_IGNORED_ANCESTORS = new Set(['kiln-checkbox', 'kiln-choice', 'kiln-radio', 'kiln-switch', 'kiln-choice-card', 'kiln-dropzone', 'kiln-otp', 'kiln-date-picker', 'kiln-date-range']);
const DATE_PICKER_VALID_INPUT_TYPES = new Set(['', 'hidden', 'text', 'date', 'datetime-local']);
const MISSING_ATTR_CHECKS = [
  [
    'kiln-number',
    /\bdata-kiln-number(?:\s|=|>|\/)/i,
    'number-missing-attr',
    '".kiln-number" 缺少 "data-kiln-number" 属性，步进按钮与边界钳制将不会初始化。',
    '".kiln-number" is missing "data-kiln-number" and will not wire up stepper buttons or min/max clamping.',
  ],
  [
    'kiln-slider',
    /\bdata-kiln-slider(?:\s|=|>|\/)/i,
    'slider-missing-attr',
    '".kiln-slider" 缺少 "data-kiln-slider" 属性，轨道填充进度与数值同步将不会初始化。',
    '".kiln-slider" is missing "data-kiln-slider" and will not sync track fill progress or value readouts.',
  ],
  [
    'kiln-color',
    /\bdata-kiln-color(?:\s|=|>|\/)/i,
    'color-missing-attr',
    '".kiln-color" 缺少 "data-kiln-color" 属性，取色器与 Hex 双向同步及预设色点将不会初始化。',
    '".kiln-color" is missing "data-kiln-color" and will not sync the color swatch, hex input, or presets.',
  ],
  [
    'kiln-dropzone',
    /\bdata-kiln-dropzone(?:\s|=|>|\/)/i,
    'dropzone-missing-attr',
    '".kiln-dropzone" 缺少 "data-kiln-dropzone" 属性，拖拽上传高亮与类型校验将不会初始化。',
    '".kiln-dropzone" is missing "data-kiln-dropzone" and will not wire up drag-and-drop states or file validation.',
  ],
  [
    'kiln-media-picker',
    /\bdata-kiln-media-picker(?:\s|=|>|\/)/i,
    'media-picker-missing-attr',
    '".kiln-media-picker" 缺少 "data-kiln-media-picker" 属性，选图、拖拽粘贴与清除交互将不会初始化。',
    '".kiln-media-picker" is missing "data-kiln-media-picker" and will not wire up media picking, paste/drop, or clearing.',
  ],
  [
    'kiln-gallery-grid',
    /\bdata-kiln-gallery(?:\s|=|>|\/)/i,
    'gallery-missing-attr',
    '".kiln-gallery-grid" 缺少 "data-kiln-gallery" 属性，拖拽排序与主图角标同步将不会初始化。',
    '".kiln-gallery-grid" is missing "data-kiln-gallery" and will not wire up drag reordering or cover badge sync.',
  ],
  [
    'kiln-ai-field',
    /\bdata-kiln-ai-field(?:\s|=|>|\/)/i,
    'ai-field-missing-attr',
    '".kiln-ai-field" 缺少 "data-kiln-ai-field" 属性，AI 触发按钮与撤销恢复将不会初始化。',
    '".kiln-ai-field" is missing "data-kiln-ai-field" and will not wire up AI trigger actions or undo state.',
  ],
];

const STRONG_UTILITY_PREFIX_RE = /^(?:(?:sm|md|lg|xl|2xl|hover|focus|dark|active):)+(?:flex|grid|block|hidden|p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|w|h|bg|text|border|rounded|shadow|grid-cols|col-span|items|justify)(?:$|-|\[)/;
const STRONG_UTILITY_ARBITRARY_RE = /^(?:p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|w|h|min-w|max-w|bg|text|border|rounded)-\[[^\]]+\]$/;
const STRONG_BOOTSTRAP_UTILITY_RE = /^(?:d-flex|d-grid|d-inline-flex|d-none|justify-content-(?:between|center|end|start)|align-items-(?:center|start|end)|flex-column|row-cols-\d+|col-(?:sm|md|lg|xl)-\d+|btn-primary|btn-secondary|btn-outline-\w+|form-control|form-select|card-body|card-header)$/;
const TAILWIND_SCALE_UTILITY_RE = /^(?:p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y|w|h|min-w|max-w|min-h|max-h)-(?:\d+(?:\.\d+)?|px|full|screen|fit)$/;
const TAILWIND_COLOR_UTILITY_RE = /^(?:bg|text|border|ring|divide)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)(?:\/\d+)?$/;
const TAILWIND_TOKEN_UTILITY_RE = /^(?:bg-white|bg-black|bg-transparent|text-white|text-black|text-xs|text-sm|text-base|text-lg|text-xl|text-2xl|text-3xl|font-medium|font-semibold|font-bold|rounded-sm|rounded-md|rounded-lg|rounded-xl|rounded-2xl|rounded-full|shadow-xs|shadow-sm|shadow-md|shadow-lg|shadow-xl|flex-col|flex-row|items-center|items-start|items-end|justify-between|justify-center|justify-end|grid-cols-\d+|col-span-\d+|shrink-0|flex-1)$/;
const WEAK_UTILITY_RE = /^(?:flex|grid)$/;

function detectUtilityCssClasses(tokens) {
  const strong = [];
  const standard = [];
  const weak = [];
  const seen = new Set();
  for (const raw of tokens) {
    const token = String(raw || '').trim();
    if (!token || token.startsWith('kiln-') || seen.has(token)) continue;
    seen.add(token);
    if (
      STRONG_UTILITY_PREFIX_RE.test(token) ||
      STRONG_UTILITY_ARBITRARY_RE.test(token) ||
      STRONG_BOOTSTRAP_UTILITY_RE.test(token)
    ) {
      strong.push(token);
    } else if (
      TAILWIND_SCALE_UTILITY_RE.test(token) ||
      TAILWIND_COLOR_UTILITY_RE.test(token) ||
      TAILWIND_TOKEN_UTILITY_RE.test(token)
    ) {
      standard.push(token);
    } else if (WEAK_UTILITY_RE.test(token)) {
      weak.push(token);
    }
  }
  const hasDeterminate = strong.length > 0 || standard.length > 0;
  const matched = hasDeterminate ? [...strong, ...standard, ...weak] : [];
  if (strong.length >= 1 || matched.length >= 2) {
    return matched.slice(0, 4);
  }
  return [];
}

export function loadKilnRegistry(kilnRoot = rootDir, host, lang = resolveLang()) {
  return registryFor(kilnRoot, host, lang);
}

const RULE_GUIDANCE = {
  'external-ui': {
    hint: '移除 Bootstrap / Tailwind / FontAwesome 引用，改用 Kiln UI 内置布局类与组件。',
    hintEn: 'Remove Bootstrap / Tailwind / FontAwesome references and use Kiln UI layout utilities and components.',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'demo-dependency': {
    hint: '移除 docs/wp-sim.js、suite-store.js、docs.js、docs.css 或演示图 entry-console-art.jpg，仅加载项目 assets/kiln-ui/ 核心资源或业务品牌图。',
    hintEn: 'Remove docs/wp-sim.js, suite-store.js, docs.js, docs.css, or demo image entry-console-art.jpg; load only host-matched assets/kiln-ui/ files or your own brand image.',
    spec: 'docs/SPEC.md#L26-L69',
  },
  'unknown-state-class': {
    hint: '将 is-* 状态类替换为 suggestions 中的官方状态类，或查 docs/ai/public.json 的 stateClasses[]。',
    hintEn: 'Replace with a valid official is-* state class from suggestions, or check stateClasses[] in docs/ai/public.json.',
    spec: 'docs/ai/public.json',
  },
  'segmented-missing-attr': {
    hint: '在 .kiln-segmented 容器上补齐 data-kiln-segmented 属性以启用滑动高亮与键盘切换。',
    hintEn: 'Add data-kiln-segmented to .kiln-segmented to enable sliding active indicator and click/keyboard handling.',
    spec: 'docs/SPEC.md#L569-L575',
  },
  'segmented-bare-item': {
    hint: '.kiln-segmented 下的每个直接子 <button>/<a> 必须带 .kiln-segmented__item 类。',
    hintEn: 'Each direct <button>/<a> inside .kiln-segmented must include .kiln-segmented__item.',
    spec: 'docs/SPEC.md#L569-L575',
  },
  'notice-bare-content': {
    hint: '将 .kiln-notice__title 与 .kiln-notice__desc 包裹在 <div class="kiln-notice__content"> 内。',
    hintEn: 'Wrap .kiln-notice__title and .kiln-notice__desc inside <div class="kiln-notice__content">.',
    spec: 'docs/SPEC.md#L968-L980',
  },
  'notice-dismiss-missing-attr': {
    hint: '在 .kiln-notice__dismiss 关闭按钮上补齐 data-kiln-notice-dismiss 属性以启用关闭动画与 kiln:notice-dismiss 事件。',
    hintEn: 'Add data-kiln-notice-dismiss to .kiln-notice__dismiss so the close button works.',
    spec: 'docs/SPEC.md#L968-L980',
  },
  'unknown-kiln-attribute': {
    hint: '替换为 suggestions 中的合法 data-kiln-* 属性，或查 docs/ai/public.json 的 attributes[]。',
    hintEn: 'Replace with a valid data-kiln-* attribute from suggestions, or check attributes[] in docs/ai/public.json.',
    spec: 'docs/ai/public.json',
  },
  'invalid-kiln-value': {
    hint: '将属性值改为 suggestions 中列出的合法枚举值。',
    hintEn: 'Change the attribute value to one of the valid enum values listed in suggestions.',
    spec: 'docs/ai/public.json',
  },
  'missing-repeater-template': {
    hint: '在 [data-kiln-repeater] 容器内补齐 <template data-kiln-repeater-template> 克隆模板。',
    hintEn: 'Add a <template data-kiln-repeater-template> clone template inside [data-kiln-repeater].',
    spec: 'docs/SPEC.md#L1184-L1209',
  },
  'missing-tag-input-value': {
    hint: '在 [data-kiln-tag-input] 容器内补齐 <input type="hidden" data-kiln-tag-value name="...">。',
    hintEn: 'Add <input type="hidden" data-kiln-tag-value name="..."> inside [data-kiln-tag-input].',
    spec: 'docs/SPEC.md#L1174-L1182',
  },
  'missing-otp-value': {
    hint: '在 [data-kiln-otp] 容器内补齐 <input type="hidden" data-kiln-otp-value name="...">。',
    hintEn: 'Add <input type="hidden" data-kiln-otp-value name="..."> inside [data-kiln-otp].',
    spec: 'docs/SPEC.md#L599-L617',
  },
  'missing-date-picker-input': {
    hint: '在 [data-kiln-date-picker] 容器内补齐 <input type="hidden" name="..." value="...">（或 text / date / datetime-local 输入框）。',
    hintEn: 'Add an <input type="hidden" name="..." value="..."> (or text / date / datetime-local input) inside [data-kiln-date-picker].',
    spec: 'docs/SPEC.md#L599-L614',
  },
  'missing-date-range-inputs': {
    hint: '在 [data-kiln-date-range] 容器内补齐带 data-kiln-date-start 和 data-kiln-date-end 的两个 <input> 表单域。',
    hintEn: 'Add both data-kiln-date-start and data-kiln-date-end <input> fields inside [data-kiln-date-range].',
    spec: 'docs/SPEC.md#L588-L597',
  },
  'tree-missing-attr': {
    hint: '在 .kiln-tree 容器上补齐 data-kiln-tree 属性以启用键盘导航、展开折叠与三态勾选级联。',
    hintEn: 'Add data-kiln-tree to .kiln-tree to enable keyboard navigation, expand/collapse, and tri-state checkbox cascade.',
    spec: 'docs/SPEC.md#L944-L971',
  },
  'number-missing-attr': {
    hint: '在 .kiln-number 容器上补齐 data-kiln-number 属性以启用步进按钮、上下方向键与边界钳制。',
    hintEn: 'Add data-kiln-number to .kiln-number to enable stepper buttons, arrow-key stepping, and min/max clamping.',
    spec: 'docs/SPEC.md#L614-L632',
  },
  'slider-missing-attr': {
    hint: '在 .kiln-slider 容器上补齐 data-kiln-slider 属性以启用轨道进度填充与数值实时同步。',
    hintEn: 'Add data-kiln-slider to .kiln-slider to enable track fill progress and live value readouts.',
    spec: 'docs/SPEC.md#L614-L632',
  },
  'color-missing-attr': {
    hint: '在 .kiln-color 容器上补齐 data-kiln-color 属性以启用色板双向同步、预设色点与对比度守护。',
    hintEn: 'Add data-kiln-color to .kiln-color to enable swatch/hex sync, preset swatches, and contrast guard.',
    spec: 'docs/SPEC.md#L1304-L1317',
  },
  'dropzone-missing-attr': {
    hint: '在 .kiln-dropzone 容器上补齐 data-kiln-dropzone 属性以启用拖拽高亮、文件类型校验与已选文件列表。',
    hintEn: 'Add data-kiln-dropzone to .kiln-dropzone to enable drag-over states, accept validation, and file list rendering.',
    spec: 'docs/SPEC.md#L576-L586',
  },
  'media-picker-missing-attr': {
    hint: '在 .kiln-media-picker 容器上补齐 data-kiln-media-picker 属性以启用选图、拖拽粘贴、清除与大图预览。',
    hintEn: 'Add data-kiln-media-picker to .kiln-media-picker to enable picking, drag/paste upload, clearing, and lightbox preview.',
    spec: 'docs/SPEC.md#L1279-L1302',
  },
  'gallery-missing-attr': {
    hint: '在 .kiln-gallery-grid 容器上补齐 data-kiln-gallery 属性以启用拖拽排序、设为主图与封面角标同步。',
    hintEn: 'Add data-kiln-gallery to .kiln-gallery-grid to enable drag reordering, primary-tile promotion, and cover badge sync.',
    spec: 'docs/SPEC.md#L1339-L1345',
  },
  'ai-field-missing-attr': {
    hint: '在 .kiln-ai-field 容器上补齐 data-kiln-ai-field 属性以启用 kiln:ai-trigger 事件派发与撤销恢复。',
    hintEn: 'Add data-kiln-ai-field to .kiln-ai-field to enable kiln:ai-trigger event dispatch and undo restoration.',
    spec: 'docs/SPEC.md#L520-L565',
  },
  'tree-bare-item': {
    hint: '.kiln-tree 与 .kiln-tree__group 下的每个直接 <li> 必须带 .kiln-tree__item 类（内部放 .kiln-tree__row）。',
    hintEn: 'Each direct <li> inside .kiln-tree or .kiln-tree__group must include .kiln-tree__item (wrapping .kiln-tree__row).',
    spec: 'docs/SPEC.md#L944-L971',
  },
  'unknown-kiln-icon': {
    hint: '从 suggestions 中选择接近的内置图标名，或查 152 个 UI 图标 / 8 个品牌图标白名单。',
    hintEn: 'Pick a close built-in icon from suggestions, or check the 152 UI / 8 brand icon whitelist.',
    spec: 'docs/SPEC.md#L103-L135',
  },
  'internal-kiln-class': {
    hint: '该类名由 KilnUI 运行时自动生成，请删除手写标记并改用对应的公开触发器或 JS API。',
    hintEn: 'This class is generated at runtime by KilnUI; remove manual markup and use the public trigger or JS API.',
    spec: 'docs/ai/registry.md',
  },
  'host-mismatch': {
    hint: 'WordPress 后台复用原生侧栏与顶栏，请移除 .kiln-app / .kiln-standalone 并改用 .wrap.kiln-admin > .kiln-shell。',
    hintEn: 'WordPress admin reuses native chrome; remove .kiln-app / .kiln-standalone and use .wrap.kiln-admin > .kiln-shell.',
    spec: 'docs/SPEC.md#L26-L69',
  },
  'unknown-kiln-class': {
    hint: '替换为 suggestions 中的合法 .kiln-* 类名，或运行 kiln-ui spec <关键词> 查询准确结构。',
    hintEn: 'Replace with a valid .kiln-* class from suggestions, or run `kiln-ui spec <keyword>` for exact markup.',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'unknown-kiln-method': {
    hint: '替换为 suggestions 中的合法 KilnUI.* 方法，或查阅完整 JS API 签名。',
    hintEn: 'Replace with a valid KilnUI.* method from suggestions, or check the JS API signatures.',
    spec: 'docs/SPEC.md#L1360-L1587',
  },
  'native-dialog': {
    hint: '改用 await KilnUI.confirm({ title, body, danger })、KilnUI.prompt(...) 或 KilnUI.toast.show(...)。',
    hintEn: 'Use await KilnUI.confirm({ title, body, danger }), KilnUI.prompt(...), or KilnUI.toast.show(...).',
    spec: 'docs/SPEC.md#L975-L1068',
  },
  'unsafe-kiln-link-override': {
    hint: '将选择器包裹为 :where(.kiln-admin a) { text-decoration: none; }，避免覆盖按钮链接前景色。',
    hintEn: 'Wrap the selector as :where(.kiln-admin a) { text-decoration: none; } to avoid overriding button link colors.',
    spec: 'docs/SPEC.md#L26-L69',
  },
  'shared-style-override': {
    hint: '删除对 .kiln-* / [data-kiln-*] 或裸标签的覆盖（WP 宿主禁止覆写 --kiln-host-top）；仅允许在复合根类下覆写 --kiln-primary*。',
    hintEn: 'Remove overrides of .kiln-* / [data-kiln-*] or bare elements (--kiln-host-top is forbidden on WP); only override --kiln-primary* under a scoped root.',
    spec: 'docs/SPEC.md#L26-L69',
  },
  'invalid-exception': {
    hint: '核对 .kiln/private-styles.json 字段完整性、host、buildId、reviewBy 日期及唯一 id。',
    hintEn: 'Verify required fields, host, buildId, reviewBy date, and unique id in .kiln/private-styles.json.',
    spec: 'docs/ai/feedback.md',
  },
  'stale-exception': {
    hint: '代码行号、选择器或哈希已变动，请更新该条登记或删除不再使用的临时例外。',
    hintEn: 'Line number, selector, or hash changed; update this entry or remove the stale temporary exception.',
    spec: 'docs/ai/feedback.md',
  },
  'missing-button-type': {
    hint: '在 <button> 上显式添加 type="button"（仅表单提交按钮写 type="submit"）。',
    hintEn: 'Add explicit type="button" on <button> (use type="submit" only for form submit buttons).',
    spec: 'docs/SPEC.md#L365-L399',
  },
  'inline-layout-style': {
    hint: '移除内联排版样式，改用 .kiln-stack、.kiln-cluster、.kiln-grid 或 .kiln-text-* 布局与文字类。',
    hintEn: 'Remove inline layout/appearance styles and use .kiln-stack, .kiln-cluster, .kiln-grid, or .kiln-text-* utilities (dynamic width/height/CSS vars are allowed).',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'nested-card-padding': {
    hint: '将 .kiln-card__body 改为 .kiln-card__body.kiln-card__body--flush，或将子块直接放在 .kiln-card 下。',
    hintEn: 'Use .kiln-card__body.kiln-card__body--flush or place the child block directly under .kiln-card.',
    spec: 'docs/SPEC.md#L619-L660',
  },
  'nested-drawer-card': {
    hint: '移除 .kiln-drawer__body 内的 .kiln-card，改用 .kiln-section + .kiln-summary-grid。',
    hintEn: 'Remove .kiln-card inside .kiln-drawer__body and use .kiln-section + .kiln-summary-grid.',
    spec: 'docs/SPEC.md#L1070-L1091',
  },
  'nested-self-bordered': {
    hint: '自成边框块（.kiln-notice / .kiln-stat-grid / .kiln-code-block / .kiln-disclosure-group / .kiln-serp）请直接放在 .kiln-shell / .kiln-stack 下，避免嵌套在 .kiln-card 内（卡片内分组指标请用 .kiln-stat-grid.kiln-stat-grid--grouped）。',
    hintEn: 'Place self-bordered blocks (.kiln-notice / .kiln-stat-grid / .kiln-code-block / .kiln-disclosure-group / .kiln-serp) directly under .kiln-shell or .kiln-stack instead of inside .kiln-card (use .kiln-stat-grid.kiln-stat-grid--grouped for grouped in-card KPIs).',
    spec: 'docs/SPEC.md#L619-L660',
  },
  'multiple-primary-buttons': {
    hint: '同一操作容器内最多保留 1 个 .kiln-btn--primary，其余降级为 .kiln-btn--secondary 或 .kiln-btn--ghost。',
    hintEn: 'Keep at most 1 .kiln-btn--primary per action container; downgrade others to .kiln-btn--secondary or .kiln-btn--ghost.',
    spec: 'docs/SPEC.md#L365-L399',
  },
  'empty-with-stepper': {
    hint: '空态卡片请只保留 .kiln-empty（自动命中 :only-child 紧凑留白），不要在同一 .kiln-card 内拼接 .kiln-stepper 复读进度。',
    hintEn: 'Keep empty-state cards focused on .kiln-empty (:only-child spacing) instead of appending .kiln-stepper inside the same .kiln-card.',
    spec: 'docs/SPEC.md#L940-L955',
  },
  'missing-admin-root': {
    hint: '完整 HTML 文档使用 Kiln UI 组件时，请用 .kiln-admin（WP 为 .wrap.kiln-admin）包裹根容器。',
    hintEn: 'Wrap Kiln UI components inside a .kiln-admin root container (.wrap.kiln-admin on WordPress) in full HTML documents.',
    spec: 'docs/SPEC.md#L26-L69',
  },
  'bare-card-list-item': {
    hint: 'ul.kiln-card-list 下的每个 <li> 必须带 .kiln-card-list__row（内容包在 .kiln-card-list__body 内）。',
    hintEn: 'Each <li> inside ul.kiln-card-list must include .kiln-card-list__row (with content wrapped in .kiln-card-list__body).',
    spec: 'docs/SPEC.md#L621-L675',
  },
  'bare-kv-item': {
    hint: 'dl.kiln-kv 下的每组 <dt>/<dd> 必须用 <div class="kiln-kv__row"> 包裹。',
    hintEn: 'Wrap each <dt>/<dd> pair inside dl.kiln-kv with <div class="kiln-kv__row">.',
    spec: 'docs/SPEC.md#L621-L675',
  },
  'subpixel-font-size': {
    hint: '改为整数 Token 字号（var(--kiln-text-xs/sm/md/lg/xl/2xl)，即 12/13/14/15/18/22px）。',
    hintEn: 'Use integer token font sizes (var(--kiln-text-xs/sm/md/lg/xl/2xl), i.e., 12/13/14/15/18/22px).',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'hardcoded-color': {
    hint: '将硬编码色值替换为 --kiln-* 语义或中性色 Token（仅品牌根覆写允许写主色十六进制）。',
    hintEn: 'Replace hardcoded colors with --kiln-* semantic or neutral tokens (brand root primary overrides allowed).',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'hardcoded-ui-size': {
    hint: '将像素间距、圆角、字号或阴影替换为对应的 --kiln-* Token。',
    hintEn: 'Replace pixel spacing, radius, font size, or box-shadow with matching --kiln-* tokens.',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'possible-ui-duplicate': {
    hint: '先运行 kiln-ui spec <关键词> 检查是否已有内置组件；通用 UI 控件禁止在私有 CSS 中重造。',
    hintEn: 'Run `kiln-ui spec <keyword>` to check for a built-in component; do not re-implement shared controls in private CSS.',
    spec: 'docs/ai/registry.md',
  },
  'private-style': {
    hint: '确认确属领域专属样式且 100% 使用 --kiln-* Token，再按规则登记到 .kiln/private-styles.json。',
    hintEn: 'Confirm this is domain-specific CSS using --kiln-* tokens only, then register it in .kiln/private-styles.json.',
    spec: 'docs/ai/feedback.md',
  },
  'custom-css-bloat': {
    hint: '精简超过 30 行阈值的自定义 CSS，优先复用内置布局与组件类。',
    hintEn: 'Trim custom CSS beyond the 30-line threshold and reuse built-in layout and component classes.',
    spec: 'docs/ai/audit.md',
  },
  'utility-css-drift': {
    hint: '移除 Tailwind / UnoCSS / Bootstrap 原子类，改用 Kiln UI 语义组件及布局工具类（.kiln-stack / .kiln-cluster / .kiln-grid）。',
    hintEn: 'Remove Tailwind / UnoCSS / Bootstrap utility classes and use Kiln UI components and layout helpers (.kiln-stack / .kiln-cluster / .kiln-grid).',
    spec: 'docs/SPEC.md#L70-L102',
  },
  'bare-native-control': {
    hint: '为原生交互控件补齐对应的 Kiln UI 类名（如 .kiln-btn / .kiln-input / .kiln-select / .kiln-textarea / .kiln-table）。',
    hintEn: 'Apply the matching Kiln UI class (.kiln-btn / .kiln-input / .kiln-select / .kiln-textarea / .kiln-table) to native controls instead of bare or custom-styled elements.',
    spec: 'docs/ai/registry.md',
  },
  'inline-svg-icon': {
    hint: '将手绘内联 SVG 图标替换为同源雪碧图 <svg class="kiln-icon" aria-hidden="true"><use href=".../kiln-ui.svg#<name>"></use></svg>。',
    hintEn: 'Replace inline hand-drawn SVG icons with same-origin sprite references <svg class="kiln-icon" aria-hidden="true"><use href=".../kiln-ui.svg#<name>"></use></svg>.',
    spec: 'docs/SPEC.md#L103-L135',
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

function findHighConfidenceMatch(input, candidates) {
  const query = String(input || '').trim();
  const lowQuery = query.toLowerCase();
  if (!lowQuery || !candidates) return { match: null, reason: 'no candidates' };
  let best = null;
  let bestDist = Infinity;
  let secondDist = Infinity;
  let bestCandidates = [];
  for (const raw of candidates) {
    const cand = String(raw);
    const low = cand.toLowerCase();
    if (low === lowQuery) return { match: null, reason: 'exact match' };
    const dist = levenshtein(lowQuery, low);
    if (dist < bestDist) {
      secondDist = bestDist;
      bestDist = dist;
      best = cand;
      bestCandidates = [cand];
    } else if (dist === bestDist) {
      bestCandidates.push(cand);
    } else if (dist < secondDist) {
      secondDist = dist;
    }
  }
  if (!best) return { match: null, reason: 'no candidates' };
  if (bestDist === 1 && bestCandidates.length === 1) {
    return { match: best, distance: bestDist };
  }
  if (bestDist === 2 && bestCandidates.length === 1 && secondDist >= 4) {
    return { match: best, distance: bestDist };
  }
  if (bestCandidates.length > 1) {
    return {
      match: null,
      distance: bestDist,
      reason: `ambiguous candidates at distance ${bestDist}: ${bestCandidates.slice(0, 3).join(', ')}`,
    };
  }
  if (bestDist === 2 && secondDist < 4) {
    return {
      match: null,
      distance: bestDist,
      reason: `low confidence (best distance ${bestDist}, second distance ${secondDist})`,
    };
  }
  return {
    match: null,
    distance: bestDist,
    reason: `edit distance ${bestDist} too large for auto-fix`,
  };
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

function loadAuditConfig(base, configOption, installedDir, gaps, lang = resolveLang()) {
  const isEn = lang === 'en';
  const tr = (zh, en) => (isEn ? en : zh);
  let configPath = null;
  if (configOption) {
    configPath = path.resolve(configOption);
    if (!fs.existsSync(configPath)) {
      gaps.push(tr('指定的审计配置文件不存在：', 'Specified audit config file does not exist: ') + configOption);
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
    gaps.push(tr('审计配置文件 JSON 格式无效：', 'Invalid JSON in audit config file: ') + configPath);
    return { configPath, configRoot: inferConfigRoot(configPath), include: [], exclude: [] };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    gaps.push(tr('审计配置文件须为 JSON 对象：', 'Audit config file must be a JSON object: ') + configPath);
    return { configPath, configRoot: inferConfigRoot(configPath), include: [], exclude: [] };
  }
  const include = [];
  const exclude = [];
  if (parsed.include !== undefined) {
    if (!Array.isArray(parsed.include) || !parsed.include.every(x => typeof x === 'string' && x.trim())) {
      gaps.push(tr('审计配置文件中的 include 须为非空字符串数组：', 'Audit config include must be an array of non-empty strings: ') + configPath);
    } else {
      include.push(...parsed.include);
    }
  }
  if (parsed.exclude !== undefined) {
    if (!Array.isArray(parsed.exclude) || !parsed.exclude.every(x => typeof x === 'string' && x.trim())) {
      gaps.push(tr('审计配置文件中的 exclude 须为非空字符串数组：', 'Audit config exclude must be an array of non-empty strings: ') + configPath);
    } else {
      exclude.push(...parsed.exclude);
    }
  }
  return { configPath, configRoot: inferConfigRoot(configPath), include, exclude };
}

function collectFiles(targets, base, installed, skipped, gaps, filter, lang = resolveLang()) {
  const isEn = lang === 'en';
  const tr = (zh, en) => (isEn ? en : zh);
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
    else if (name.toLowerCase().endsWith('.d.ts')) {
      const underInstalled = Boolean(installed && resolved.startsWith(path.resolve(installed) + path.sep));
      reason = underInstalled ? 'library asset' : 'type declaration';
    }
    else if (KILN_ASSET_NAMES.has(name) && installed && resolved === path.join(installed, path.extname(name).slice(1), name)) reason = 'library asset';
    else if (KILN_ESM_ASSET_NAMES.has(name) && installed && resolved === path.join(installed, 'esm', name)) reason = 'library asset';
    else if (!SCAN_EXTS.has(path.extname(name).toLowerCase())) reason = 'unsupported extension';
    if (!reason) results.push(resolved);
    else {
      skipped.push({ file: relative, reason });
      if (/\.(?:astro|twig|hbs|liquid|scss|less|sass|phtml|erb)$/i.test(name) || reason === 'symlink') {
        gaps.push(relative + tr(' 未扫描，需另行验证。', ' was not scanned and requires separate verification.'));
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

function blankKeepNewlines(str) {
  return str.replace(/[^\n]/g, ' ');
}

function readOpenTagEnd(src, start, braceAware = false) {
  let i = start + 1;
  let quote = null;
  let braceDepth = 0;
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\' && quote !== null && braceDepth > 0) {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '<' && src[i + 1] === '?') {
      const endPhp = src.indexOf('?>', i + 2);
      if (endPhp !== -1) {
        i = endPhp + 2;
        continue;
      }
    }
    if (ch === '"' || ch === "'" || (braceDepth > 0 && ch === '`')) {
      quote = ch;
      i += 1;
      continue;
    }
    if (braceAware && ch === '{') {
      braceDepth += 1;
      i += 1;
      continue;
    }
    if (braceAware && ch === '}' && braceDepth > 0) {
      braceDepth -= 1;
      i += 1;
      continue;
    }
    if (ch === '>' && braceDepth === 0) {
      return i + 1;
    }
    i += 1;
  }
  return -1;
}

function iterOpenTags(src, braceAware = false) {
  const tags = [];
  let i = 0;
  const len = src.length;
  while (i < len) {
    const lt = src.indexOf('<', i);
    if (lt === -1) break;
    if (src[lt + 1] === '?') {
      const endPhp = src.indexOf('?>', lt + 2);
      i = endPhp === -1 ? lt + 2 : endPhp + 2;
      continue;
    }
    const ch1 = src[lt + 1];
    if (!ch1 || !/[a-zA-Z]/.test(ch1)) {
      i = lt + 1;
      continue;
    }
    const end = readOpenTagEnd(src, lt, braceAware);
    if (end === -1) break;
    const raw = src.slice(lt, end);
    const nameMatch = /^<([a-zA-Z][\w:-]*)/.exec(raw);
    if (nameMatch) {
      tags.push({ index: lt, end, raw, tag: nameMatch[1].toLowerCase() });
    }
    i = end;
  }
  return tags;
}

function getTagAttrValue(tagRaw, attrName) {
  const re = new RegExp(`\\s${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const m = re.exec(tagRaw);
  if (!m) return null;
  return m[1] ?? m[2] ?? m[3] ?? '';
}

function extractStaticClasses(tagRaw) {
  const classes = new Set();
  for (const m of tagRaw.matchAll(/\s(?:class|className)\s*=\s*(?:\{\s*)?(["'`])([\s\S]*?)\1/g)) {
    const cleaned = m[2]
      .replace(/<\?[\s\S]*?\?>/g, ' __DYN__ ')
      .replace(/\$\{[\s\S]*?\}/g, ' __DYN__ ');
    for (const token of cleaned.split(/\s+/)) {
      if (!token || token === '__DYN__') continue;
      if ((token.endsWith('-') || token.endsWith('_')) && cleaned.includes('__DYN__')) continue;
      if (/^[a-zA-Z0-9_-]+$/.test(token)) classes.add(token);
    }
  }
  return classes;
}

function parseSfcBlocks(content, ext) {
  const isVue = ext === '.vue';
  const scripts = [];
  const styles = [];
  const templates = [];
  const blockRanges = [];
  let i = 0;
  const len = content.length;

  while (i < len) {
    const lt = content.indexOf('<', i);
    if (lt === -1) break;
    const match = /^<(template|script|style)(?=[\s>/])/i.exec(content.slice(lt));
    if (!match) {
      i = lt + 1;
      continue;
    }
    const tag = match[1].toLowerCase();
    if (!isVue && tag === 'template') {
      i = lt + 1;
      continue;
    }
    const openEnd = readOpenTagEnd(content, lt, false);
    if (openEnd === -1) break;
    const openRaw = content.slice(lt, openEnd);
    const selfClosing = /\/\s*>$/.test(openRaw);
    if (selfClosing) {
      blockRanges.push([lt, openEnd]);
      i = openEnd;
      continue;
    }
    let closeStart = -1;
    let closeEnd = -1;
    if (tag === 'template') {
      let depth = 1;
      let cursor = openEnd;
      while (cursor < len && depth > 0) {
        const nextLt = content.indexOf('<', cursor);
        if (nextLt === -1) break;
        const closeM = /^<\/template\s*>/i.exec(content.slice(nextLt));
        if (closeM) {
          depth -= 1;
          if (depth === 0) {
            closeStart = nextLt;
            closeEnd = nextLt + closeM[0].length;
            break;
          }
          cursor = nextLt + closeM[0].length;
          continue;
        }
        const openM = /^<template(?=[\s>/])/i.exec(content.slice(nextLt));
        if (openM) {
          const innerEnd = readOpenTagEnd(content, nextLt, false);
          if (innerEnd === -1) break;
          if (!/\/\s*>$/.test(content.slice(nextLt, innerEnd))) depth += 1;
          cursor = innerEnd;
          continue;
        }
        cursor = nextLt + 1;
      }
    } else {
      const closeRe = new RegExp(`<\\/${tag}\\s*>`, 'ig');
      closeRe.lastIndex = openEnd;
      const closeM = closeRe.exec(content);
      if (closeM) {
        closeStart = closeM.index;
        closeEnd = closeM.index + closeM[0].length;
      }
    }
    if (closeStart === -1) {
      closeStart = len;
      closeEnd = len;
    }
    const langAttr = (getTagAttrValue(openRaw, 'lang') || '').trim().toLowerCase();
    const inner = content.slice(openEnd, closeStart);
    const seg = { code: inner, offset: openEnd, end: closeStart, attrs: openRaw, lang: langAttr, blockStart: lt, blockEnd: closeEnd };
    if (tag === 'script') scripts.push(seg);
    else if (tag === 'style') styles.push(seg);
    else if (tag === 'template') templates.push(seg);
    blockRanges.push([lt, closeEnd]);
    i = closeEnd;
  }

  let templateMask;
  if (isVue) {
    const chars = blankKeepNewlines(content).split('');
    for (const tpl of templates) {
      if (tpl.lang && tpl.lang !== 'html') continue;
      for (let k = tpl.offset; k < tpl.end; k += 1) {
        chars[k] = content[k];
      }
    }
    templateMask = chars.join('');
  } else {
    const chars = content.split('');
    for (const [start, end] of blockRanges) {
      for (let k = start; k < end; k += 1) {
        if (chars[k] !== '\n') chars[k] = ' ';
      }
    }
    templateMask = chars.join('');
  }

  return { templateMask, scripts, styles, templates };
}

function maskTagsForStructure(markup, isVue) {
  const chars = markup.split('');
  const tagSet = isVue ? new Set(['script', 'style']) : new Set(['script', 'style', 'template']);
  let i = 0;
  const len = markup.length;
  while (i < len) {
    const lt = markup.indexOf('<', i);
    if (lt === -1) break;
    if (markup[lt + 1] === '?') {
      const endPhp = markup.indexOf('?>', lt + 2);
      i = endPhp === -1 ? lt + 2 : endPhp + 2;
      continue;
    }
    const m = /^<(script|style|template)(?=[\s>/])/i.exec(markup.slice(lt));
    if (!m || !tagSet.has(m[1].toLowerCase())) {
      i = lt + 1;
      continue;
    }
    const tag = m[1].toLowerCase();
    const openEnd = readOpenTagEnd(markup, lt, false);
    if (openEnd === -1) break;
    if (/\/\s*>$/.test(markup.slice(lt, openEnd))) {
      i = openEnd;
      continue;
    }
    let closeEnd = len;
    if (tag === 'template') {
      let depth = 1;
      let cursor = openEnd;
      while (cursor < len && depth > 0) {
        const nextLt = markup.indexOf('<', cursor);
        if (nextLt === -1) break;
        const closeM = /^<\/template\s*>/i.exec(markup.slice(nextLt));
        if (closeM) {
          depth -= 1;
          if (depth === 0) {
            closeEnd = nextLt + closeM[0].length;
            break;
          }
          cursor = nextLt + closeM[0].length;
          continue;
        }
        const openM = /^<template(?=[\s>/])/i.exec(markup.slice(nextLt));
        if (openM) {
          const innerEnd = readOpenTagEnd(markup, nextLt, false);
          if (innerEnd === -1) break;
          if (!/\/\s*>$/.test(markup.slice(nextLt, innerEnd))) depth += 1;
          cursor = innerEnd;
          continue;
        }
        cursor = nextLt + 1;
      }
    } else {
      const closeRe = new RegExp(`<\\/${tag}\\s*>`, 'ig');
      closeRe.lastIndex = openEnd;
      const closeM = closeRe.exec(markup);
      if (closeM) closeEnd = closeM.index + closeM[0].length;
    }
    for (let k = lt; k < closeEnd; k += 1) {
      if (chars[k] !== '\n') chars[k] = ' ';
    }
    i = closeEnd;
  }
  return chars.join('');
}

const FORBIDDEN_JSX_STYLE_KEYS = new Set([
  'gap', 'rowGap', 'row-gap', 'columnGap', 'column-gap',
  'fontSize', 'font-size', 'fontWeight', 'font-weight',
  'borderRadius', 'border-radius', 'boxShadow', 'box-shadow', 'color',
]);

function isForbiddenJsxStyleKey(key) {
  if (!key || key.startsWith('--')) return false;
  if (FORBIDDEN_JSX_STYLE_KEYS.has(key)) return true;
  if (/^(?:margin|padding)(?:[A-Z-][a-zA-Z-]*)?$/.test(key)) return true;
  return false;
}

function analyzeJsxStyle(src, openBraceIndex) {
  const len = src.length;
  let i = openBraceIndex + 1;
  let braceDepth = 1;
  let parenDepth = 0;
  let bracketDepth = 0;
  let quote = null;
  let lineComment = false;
  let blockComment = false;
  let entryStart = i;
  const entries = [];

  while (i < len && braceDepth > 0) {
    const ch = src[i];
    const next = src[i + 1];
    if (lineComment) {
      if (ch === '\n') lineComment = false;
      i += 1;
      continue;
    }
    if (blockComment) {
      if (ch === '*' && next === '/') {
        blockComment = false;
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }
    if (quote) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (quote === '`' && ch === '$' && next === '{') {
        let tplDepth = 1;
        i += 2;
        while (i < len && tplDepth > 0) {
          if (src[i] === '{') tplDepth += 1;
          else if (src[i] === '}') tplDepth -= 1;
          i += 1;
        }
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/') { lineComment = true; i += 2; continue; }
    if (ch === '/' && next === '*') { blockComment = true; i += 2; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; i += 1; continue; }
    if (ch === '{') { braceDepth += 1; i += 1; continue; }
    if (ch === '}') {
      braceDepth -= 1;
      if (braceDepth === 0) {
        entries.push(src.slice(entryStart, i));
        break;
      }
      i += 1;
      continue;
    }
    if (ch === '(') { parenDepth += 1; i += 1; continue; }
    if (ch === ')' && parenDepth > 0) { parenDepth -= 1; i += 1; continue; }
    if (ch === '[') { bracketDepth += 1; i += 1; continue; }
    if (ch === ']' && bracketDepth > 0) { bracketDepth -= 1; i += 1; continue; }
    if (ch === ',' && braceDepth === 1 && parenDepth === 0 && bracketDepth === 0) {
      entries.push(src.slice(entryStart, i));
      entryStart = i + 1;
    }
    i += 1;
  }

  const badKeys = [];
  let hasDynamicSpread = false;
  for (const rawEntry of entries) {
    const entry = rawEntry.trim();
    if (!entry) continue;
    if (entry.startsWith('...')) {
      hasDynamicSpread = true;
      continue;
    }
    // Parse key: identifier, quoted string, or computed string literal
    let key = null;
    let val = '';
    const keyMatch = /^(?:(['"])([^'"]+)\1|\[\s*(['"])([^'"]+)\3\s*\]|([a-zA-Z_$][\w$-]*))\s*:\s*([\s\S]*)$/.exec(entry);
    if (!keyMatch) {
      // Shorthand property like { color }
      if (/^[a-zA-Z_$][\w$]*$/.test(entry)) {
        key = entry;
      } else {
        continue;
      }
    } else {
      key = keyMatch[2] ?? keyMatch[4] ?? keyMatch[5];
      val = (keyMatch[6] || '').trim();
    }
    if (isForbiddenJsxStyleKey(key)) {
      badKeys.push(key);
    } else if (key === 'display' && /^(['"`])\s*(?:flex|inline-flex|grid|inline-grid)\s*\1$/i.test(val)) {
      badKeys.push(`display: ${val}`);
    }
  }
  return { badKeys, hasDynamicSpread, endIndex: Math.min(i + 1, len) };
}

function auditMarkupStructure(markup, fullContent, { isVue, isSvelte = false, isJsx, push, at, tr, onNestedCardBody }) {
  const clean = maskTagsForStructure(markup, isVue);
  const stack = [];
  let usesKilnComponents = false;
  let bodyLine = -1;

  const finalizeFrame = (frame) => {
    if (frame.isDatePicker && !frame.hasDatePickerInput && !frame.hasDynamicChild) {
      push(
        'error',
        'missing-date-picker-input',
        frame.line,
        tr(
          '[data-kiln-date-picker] 容器内必须包含至少一个 <input>（hidden / text / date / datetime-local）用于绑定和提交所选日期。',
          '[data-kiln-date-picker] container must include at least one <input> (hidden, text, date, or datetime-local) to bind and submit the selected value.'
        )
      );
    }
    if (frame.isDateRange && (!frame.hasDateStart || !frame.hasDateEnd) && !frame.hasDynamicChild) {
      const missingAttrs = [
        !frame.hasDateStart ? 'data-kiln-date-start' : null,
        !frame.hasDateEnd ? 'data-kiln-date-end' : null,
      ].filter(Boolean);
      push(
        'error',
        'missing-date-range-inputs',
        frame.line,
        tr(
          `[data-kiln-date-range] 容器内必须同时包含带 data-kiln-date-start 和 data-kiln-date-end 的 <input>（当前缺少 ${missingAttrs.join('、')}）。`,
          `[data-kiln-date-range] container must include both data-kiln-date-start and data-kiln-date-end <input> fields (missing ${missingAttrs.join(', ')}).`
        )
      );
    }
    if (frame.primaryButtons && frame.primaryButtons.length >= 2) {
      const containerCls = [...frame.classes].find(c => ACTION_CONTAINERS.has(c)) || frame.tag;
      const reportLine = frame.primaryButtons[1].line;
      push(
        'warn',
        'multiple-primary-buttons',
        reportLine,
        tr(
          `同一操作容器 ".${containerCls}" 内出现 ${frame.primaryButtons.length} 个 ".kiln-btn--primary"，每个操作区最多保留 1 个主按钮。`,
          `Action container ".${containerCls}" contains ${frame.primaryButtons.length} ".kiln-btn--primary" buttons; keep at most 1 primary action per container.`
        )
      );
    }
    if (frame.classes.has('kiln-card') && frame.emptyLine && frame.stepperLine) {
      push(
        'warn',
        'empty-with-stepper',
        frame.stepperLine,
        tr(
          '同一 ".kiln-card" 内混拼了 ".kiln-empty" 与 ".kiln-stepper"，会破坏空态留白并拉扯构图，请只保留纯粹空态或拆分为独立模块。',
          'Do not combine ".kiln-empty" and ".kiln-stepper" inside the same ".kiln-card"; keep the empty card standalone or separate the workflow into its own surface.'
        )
      );
    }
  };

  let i = 0;
  const len = clean.length;
  while (i < len) {
    const lt = clean.indexOf('<', i);
    if (lt === -1) break;
    const curTop = stack[stack.length - 1];
    if (curTop && (curTop.isDatePicker || curTop.isDateRange) && !curTop.hasDynamicChild && lt > i) {
      const between = clean.slice(i, lt);
      if (isSvelte) {
        if (/\{@(?:html|render)\b/.test(between)) curTop.hasDynamicChild = true;
      } else if (isJsx) {
        const noJsxComments = between.replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '');
        if (/\{/.test(noJsxComments)) curTop.hasDynamicChild = true;
      }
    }
    if (clean[lt + 1] === '?') {
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        if (stack[s].isDatePicker || stack[s].isDateRange) stack[s].hasDynamicChild = true;
      }
      const endPhp = clean.indexOf('?>', lt + 2);
      i = endPhp === -1 ? lt + 2 : endPhp + 2;
      continue;
    }
    // Closing tag
    if (clean[lt + 1] === '/') {
      const closeMatch = /^<\/([a-zA-Z][\w:-]*)\s*>/.exec(clean.slice(lt));
      if (!closeMatch) {
        i = lt + 1;
        continue;
      }
      const closeTag = closeMatch[1].toLowerCase();
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        if (stack[s].tag === closeTag) {
          const popped = stack.splice(s);
          for (let p = popped.length - 1; p >= 0; p -= 1) finalizeFrame(popped[p]);
          break;
        }
      }
      i = lt + closeMatch[0].length;
      continue;
    }
    if (!clean[lt + 1] || !/[a-zA-Z]/.test(clean[lt + 1])) {
      i = lt + 1;
      continue;
    }
    const end = readOpenTagEnd(clean, lt, isJsx);
    if (end === -1) break;
    const raw = clean.slice(lt, end);
    const nameMatch = /^<([a-zA-Z][\w:-]*)/.exec(raw);
    if (!nameMatch) {
      i = end;
      continue;
    }
    const tag = nameMatch[1].toLowerCase();
    const selfClosing = /\/\s*>$/.test(raw) || VOID_HTML_TAGS.has(tag);
    const classes = extractStaticClasses(raw);
    const line = at(lt);

    if (tag === 'body' && bodyLine === -1) bodyLine = line;
    for (const c of classes) {
      if (/^kiln-(?:shell|card|table|page-header|btn)(?:__|--|$)/.test(c)) {
        usesKilnComponents = true;
        break;
      }
    }

    // 1. nested-card-padding: flush-intended child inside non-flush .kiln-card__body (0..2 wrapper layers)
    const flushChild = [...classes].find(c => FLUSH_CARD_CHILDREN.has(c));
    if (flushChild) {
      let wrappers = 0;
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        const anc = stack[s];
        if (anc.classes.has('kiln-card__body--flush')) break;
        if (anc.classes.has('kiln-card__body')) {
          if (onNestedCardBody) onNestedCardBody(anc, flushChild, line);
          push(
            'warn',
            'nested-card-padding',
            line,
            tr(
              `".kiln-card__body" 包裹 ".${flushChild}" 会产生多余 20px 嵌套白边，请改用 ".kiln-card__body.kiln-card__body--flush"`,
              `".kiln-card__body" wrapping ".${flushChild}" adds redundant 20px nested padding; use ".kiln-card__body.kiln-card__body--flush".`
            )
          );
          break;
        }
        if (anc.classes.has('kiln-card') || anc.classes.has('kiln-modal') || anc.classes.has('kiln-drawer') || anc.classes.has('kiln-section')) {
          break;
        }
        wrappers += 1;
        if (wrappers > 2) break;
      }
    }

    // 2. nested-drawer-card: any .kiln-card descendant inside .kiln-drawer__body
    if (classes.has('kiln-card')) {
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        if (stack[s].classes.has('kiln-drawer__body')) {
          push(
            'warn',
            'nested-drawer-card',
            line,
            tr(
              '".kiln-drawer__body" 内嵌套 ".kiln-card" 会导致双层留白与空间缩水，请改用 ".kiln-section" + ".kiln-summary-grid"',
              '".kiln-card" nested inside ".kiln-drawer__body" causes double padding; use ".kiln-section" + ".kiln-summary-grid".'
            )
          );
          break;
        }
      }
    }

    // 3. nested-self-bordered: self-bordered block anywhere inside .kiln-card
    // (.kiln-stat-grid.kiln-stat-grid--grouped is borderless and designed for direct/flush use inside .kiln-card)
    const selfBordered = [...classes].find(
      c => SELF_BORDERED_BLOCKS.has(c) && !(c === 'kiln-stat-grid' && classes.has('kiln-stat-grid--grouped'))
    );
    if (selfBordered) {
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        const anc = stack[s];
        if (anc.classes.has('kiln-modal') || anc.classes.has('kiln-drawer')) break;
        if (anc.classes.has('kiln-card')) {
          push(
            'warn',
            'nested-self-bordered',
            line,
            tr(
              `".kiln-card" 内嵌套自成边框块 ".${selfBordered}"，请将其移至 ".kiln-shell" / ".kiln-stack" 下`,
              `Self-bordered block ".${selfBordered}" should not be nested inside ".kiln-card"; place it directly under ".kiln-shell" or ".kiln-stack".`
            )
          );
          break;
        }
      }
    }

    // 4. multiple-primary-buttons: count .kiln-btn--primary inside nearest action container
    if (classes.has('kiln-btn--primary')) {
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        const anc = stack[s];
        if (anc.isActionContainer) {
          anc.primaryButtons.push({ line });
          break;
        }
      }
    }

    // 4a. empty-with-stepper: track .kiln-empty and .kiln-stepper inside nearest .kiln-card
    if (classes.has('kiln-empty') || classes.has('kiln-stepper')) {
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        const anc = stack[s];
        if (anc.classes.has('kiln-modal') || anc.classes.has('kiln-drawer')) break;
        if (anc.classes.has('kiln-card')) {
          if (classes.has('kiln-empty') && !anc.emptyLine) anc.emptyLine = line;
          if (classes.has('kiln-stepper') && !anc.stepperLine) anc.stepperLine = line;
          break;
        }
      }
    }

    // 4b. bare-card-list-item, bare-kv-item, segmented, tree, date-picker, date-range & notice structural checks
    const isDatePicker = /\sdata-kiln-date-picker(?:\s|=|\/|>)/i.test(raw);
    const isDateRange = /\sdata-kiln-date-range(?:\s|=|\/|>)/i.test(raw);
    const hasRawHtmlAttr = /\s(?:v-html|dangerouslySetInnerHTML)\s*=/i.test(raw);
    const isCustomComponent = (isJsx || isVue) && /^<[A-Z]/.test(raw);

    if (isCustomComponent || tag === 'slot' || (isVue && tag === 'component')) {
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        if (stack[s].isDatePicker || stack[s].isDateRange) stack[s].hasDynamicChild = true;
      }
    }
    if (tag === 'input') {
      const rawType = getTagAttrValue(raw, 'type');
      const hasDynamicType = /\s(?::type|v-bind:type)\s*=|\stype\s*=\s*\{|\stype\s*=\s*["'][^"']*(?:<\?|\{\{)/i.test(raw);
      const normType = (rawType || '').trim().toLowerCase();
      const isDatePickerInput = hasDynamicType || DATE_PICKER_VALID_INPUT_TYPES.has(normType);
      const hasDateStart = /\sdata-kiln-date-start(?:\s|=|\/|>)/i.test(raw);
      const hasDateEnd = /\sdata-kiln-date-end(?:\s|=|\/|>)/i.test(raw);
      const hasJsxSpread = isJsx && /\{\s*\.\.\./.test(raw);
      for (let s = stack.length - 1; s >= 0; s -= 1) {
        const anc = stack[s];
        if (anc.isDatePicker && isDatePickerInput) anc.hasDatePickerInput = true;
        if (anc.isDateRange) {
          if (hasDateStart) anc.hasDateStart = true;
          if (hasDateEnd) anc.hasDateEnd = true;
          if (hasJsxSpread) anc.hasDynamicChild = true;
        }
      }
    }
    if (selfClosing && !hasRawHtmlAttr) {
      if (isDatePicker) {
        push(
          'error',
          'missing-date-picker-input',
          line,
          tr(
            '[data-kiln-date-picker] 容器内必须包含至少一个 <input>（hidden / text / date / datetime-local）用于绑定和提交所选日期。',
            '[data-kiln-date-picker] container must include at least one <input> (hidden, text, date, or datetime-local) to bind and submit the selected value.'
          )
        );
      }
      if (isDateRange) {
        push(
          'error',
          'missing-date-range-inputs',
          line,
          tr(
            '[data-kiln-date-range] 容器内必须同时包含带 data-kiln-date-start 和 data-kiln-date-end 的 <input> 表单域。',
            '[data-kiln-date-range] container must include both data-kiln-date-start and data-kiln-date-end <input> fields.'
          )
        );
      }
    }

    const hasDynClass = /\s(?::class|v-bind:class|className\s*=\s*\{|class:)/i.test(raw);
    if (classes.has('kiln-segmented') && !/\bdata-kiln-segmented(?:\s|=|>|\/)/i.test(raw)) {
      push(
        'warn',
        'segmented-missing-attr',
        line,
        tr(
          '".kiln-segmented" 缺少 "data-kiln-segmented" 属性，点击切换与滑块动效将不会生效。',
          '".kiln-segmented" is missing "data-kiln-segmented" and will not wire up click/slider interaction.'
        )
      );
    }
    if (
      classes.has('kiln-tree') &&
      !/\bdata-kiln-tree(?:\s|=|>|\/)/i.test(raw) &&
      !(isJsx && /\{\s*\.\.\./.test(raw))
    ) {
      push(
        'warn',
        'tree-missing-attr',
        line,
        tr(
          '".kiln-tree" 缺少 "data-kiln-tree" 属性，键盘导航、展开折叠与三态勾选级联将不会初始化。',
          '".kiln-tree" is missing "data-kiln-tree" and will not initialize keyboard navigation, expand/collapse, or tri-state cascade.'
        )
      );
    }
    if (classes.has('kiln-notice__dismiss') && !/\bdata-kiln-notice-dismiss(?:\s|=|>|\/)/i.test(raw)) {
      push(
        'warn',
        'notice-dismiss-missing-attr',
        line,
        tr(
          '".kiln-notice__dismiss" 缺少 "data-kiln-notice-dismiss" 属性，关闭按钮不会生效。',
          '".kiln-notice__dismiss" is missing "data-kiln-notice-dismiss" and will not dismiss the notice.'
        )
      );
    }
    if (!(isJsx && /\{\s*\.\.\./.test(raw))) {
      for (const [cls, attrRe, ruleId, zhMsg, enMsg] of MISSING_ATTR_CHECKS) {
        if (classes.has(cls) && !attrRe.test(raw)) {
          push('warn', ruleId, line, tr(zhMsg, enMsg));
        }
      }
    }
    const parentFrame = stack[stack.length - 1];
    if (parentFrame) {
      if (
        ['li', 'div', 'a', 'article'].includes(tag) &&
        ['ul', 'ol', 'div'].includes(parentFrame.tag) &&
        parentFrame.classes.has('kiln-card-list') &&
        !parentFrame.reportedBareCardList &&
        !classes.has('kiln-card-list__row') &&
        !hasDynClass
      ) {
        parentFrame.reportedBareCardList = true;
        push(
          'warn',
          'bare-card-list-item',
          line,
          tr(
            '".kiln-card-list" 下的直接行元素缺少 ".kiln-card-list__row"，将丢失分割线与内边距。',
            'Direct row element inside ".kiln-card-list" is missing ".kiln-card-list__row" and loses row dividers/padding.'
          )
        );
      }
      if (
        tag === 'li' &&
        (parentFrame.classes.has('kiln-tree') || parentFrame.classes.has('kiln-tree__group')) &&
        !parentFrame.reportedBareTreeItem &&
        !classes.has('kiln-tree__item') &&
        !hasDynClass
      ) {
        parentFrame.reportedBareTreeItem = true;
        push(
          'warn',
          'tree-bare-item',
          line,
          tr(
            '".kiln-tree" / ".kiln-tree__group" 下的直接 <li> 缺少 ".kiln-tree__item"，将丢失树节点布局、键盘导航与折叠绑定。',
            'Direct <li> inside ".kiln-tree" or ".kiln-tree__group" is missing ".kiln-tree__item" and loses tree layout, keyboard navigation, and expand/collapse wiring.'
          )
        );
      }
      if (
        ['button', 'a'].includes(tag) &&
        parentFrame.classes.has('kiln-segmented') &&
        !parentFrame.reportedBareSegmented &&
        !classes.has('kiln-segmented__item') &&
        !hasDynClass
      ) {
        parentFrame.reportedBareSegmented = true;
        push(
          'warn',
          'segmented-bare-item',
          line,
          tr(
            '".kiln-segmented" 下的直接按钮/链接缺少 ".kiln-segmented__item"，将丢失选中态与布局样式。',
            'Direct <button>/<a> inside ".kiln-segmented" is missing ".kiln-segmented__item".'
          )
        );
      }
      if (
        parentFrame.classes.has('kiln-notice') &&
        (classes.has('kiln-notice__title') || classes.has('kiln-notice__desc')) &&
        !parentFrame.reportedBareNotice
      ) {
        parentFrame.reportedBareNotice = true;
        push(
          'warn',
          'notice-bare-content',
          line,
          tr(
            '".kiln-notice__title" / ".kiln-notice__desc" 直接放在 ".kiln-notice" 下，请包在 ".kiln-notice__content" 内以保持对齐。',
            '".kiln-notice__title" / ".kiln-notice__desc" must be wrapped inside ".kiln-notice__content".'
          )
        );
      }
      if (
        (tag === 'dt' || tag === 'dd') &&
        parentFrame.tag === 'dl' &&
        parentFrame.classes.has('kiln-kv') &&
        !parentFrame.reportedBareKv
      ) {
        parentFrame.reportedBareKv = true;
        push(
          'warn',
          'bare-kv-item',
          line,
          tr(
            '"dl.kiln-kv" 下的 <dt>/<dd> 缺少 ".kiln-kv__row" 包裹，将丢失分隔线并退化为默认缩进。',
            '<dt>/<dd> directly inside "dl.kiln-kv" must be wrapped in <div class="kiln-kv__row">.'
          )
        );
      }
    }

    // 4c. bare-native-control: native interactive controls missing any .kiln-* class
    if (!hasDynClass && !/\s(?:hidden|data-hidden)(?:\s|=|>|\/|$)/i.test(raw)) {
      const hasAnyKilnClass = [...classes].some(c => c.startsWith('kiln-'));
      if (!hasAnyKilnClass) {
        if (tag === 'button') {
          const skipSegmentedChild = parentFrame && parentFrame.classes.has('kiln-segmented');
          if (!skipSegmentedChild) {
            push(
              'warn',
              'bare-native-control',
              line,
              tr(
                '<button> 缺少 Kiln UI 类名，请使用 ".kiln-btn"（或对应图标/分段/关闭按钮类），不要使用裸控件或自造按钮样式。',
                '<button> is missing a Kiln UI class; use ".kiln-btn" (or the matching built-in button class) instead of a bare or custom-styled control.'
              )
            );
          }
        } else if (tag === 'table' || tag === 'select' || tag === 'textarea') {
          const suggested = tag === 'table' ? '.kiln-table' : (tag === 'select' ? '.kiln-select' : '.kiln-textarea');
          push(
            'warn',
            'bare-native-control',
            line,
            tr(
              `<${tag}> 缺少 Kiln UI 类名，请使用 "${suggested}"。`,
              `<${tag}> is missing a Kiln UI class; use "${suggested}".`
            )
          );
        } else if (tag === 'input') {
          const typeVal = (getTagAttrValue(raw, 'type') || 'text').trim().toLowerCase();
          const inIgnoredAncestor = stack.some(
            anc => anc.isDatePicker || anc.isDateRange || [...anc.classes].some(c => BARE_INPUT_IGNORED_ANCESTORS.has(c))
          );
          if (!BARE_INPUT_IGNORED_TYPES.has(typeVal) && !inIgnoredAncestor) {
            push(
              'warn',
              'bare-native-control',
              line,
              tr(
                '<input> 缺少 Kiln UI 类名，请使用 ".kiln-input"（或对应搜索/数字/OTP 控件类）。',
                '<input> is missing a Kiln UI class; use ".kiln-input" (or the matching built-in input class).'
              )
            );
          }
        }
      }
    }

    if (!selfClosing) {
      const isActionContainer = [...classes].some(c => ACTION_CONTAINERS.has(c));
      stack.push({
        tag,
        classes,
        line,
        index: lt,
        end,
        raw,
        isActionContainer,
        primaryButtons: isActionContainer ? [] : null,
        emptyLine: 0,
        stepperLine: 0,
        isDatePicker,
        isDateRange,
        hasDatePickerInput: false,
        hasDateStart: false,
        hasDateEnd: false,
        hasDynamicChild: hasRawHtmlAttr,
        reportedBareCardList: false,
        reportedBareKv: false,
        reportedBareSegmented: false,
        reportedBareNotice: false,
        reportedBareTreeItem: false,
      });
    }
    i = end;
  }

  for (let s = stack.length - 1; s >= 0; s -= 1) finalizeFrame(stack[s]);

  // 5. missing-admin-root: full HTML document (has <body>) using Kiln components without kiln-admin root
  if (!isVue && bodyLine !== -1 && usesKilnComponents && !/\bkiln-admin\b/.test(fullContent)) {
    push(
      'warn',
      'missing-admin-root',
      bodyLine,
      tr(
        '完整 HTML 文档使用了 Kiln UI 组件，但缺少 ".kiln-admin" 根容器类',
        'Full HTML document uses Kiln UI components without a ".kiln-admin" root container class.'
      )
    );
  }
}

function extractBalancedSpan(src, openIdx, openChar, closeChar) {
  const len = src.length;
  let i = openIdx + 1;
  let depth = 1;
  const tplBraceStack = [];
  let inLineComment = false;
  let inBlockComment = false;

  while (i < len) {
    const ch = src[i];
    const next = src[i + 1];
    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      i += 1;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/') { inLineComment = true; i += 2; continue; }
    if (ch === '/' && next === '*') { inBlockComment = true; i += 2; continue; }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      while (i < len) {
        if (src[i] === '\\' && i + 1 < len) { i += 2; continue; }
        if (src[i] === quote) { i += 1; break; }
        if (src[i] === '\n') break;
        i += 1;
      }
      continue;
    }
    if (ch === '`') {
      i += 1;
      while (i < len) {
        if (src[i] === '\\' && i + 1 < len) { i += 2; continue; }
        if (src[i] === '`') { i += 1; break; }
        if (src[i] === '$' && src[i + 1] === '{') {
          tplBraceStack.push(0);
          i += 2;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (tplBraceStack.length > 0) {
      if (ch === '{') {
        tplBraceStack[tplBraceStack.length - 1] += 1;
        i += 1;
        continue;
      }
      if (ch === '}') {
        if (tplBraceStack[tplBraceStack.length - 1] === 0) {
          tplBraceStack.pop();
          i += 1;
          while (i < len) {
            if (src[i] === '\\' && i + 1 < len) { i += 2; continue; }
            if (src[i] === '`') { i += 1; break; }
            if (src[i] === '$' && src[i + 1] === '{') {
              tplBraceStack.push(0);
              i += 2;
              break;
            }
            i += 1;
          }
          continue;
        }
        tplBraceStack[tplBraceStack.length - 1] -= 1;
        i += 1;
        continue;
      }
    }
    if (ch === openChar) depth += 1;
    else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return -1;
}

function isComparisonBoundary(src, startIdx, endIdx) {
  let left = startIdx - 1;
  while (left >= 0 && /\s/.test(src[left])) left -= 1;
  const leftSlice = src.slice(Math.max(0, left - 2), left + 1);
  if (/(?:===|!==|==|!=)$/.test(leftSlice)) return true;
  let right = endIdx;
  while (right < src.length && /\s/.test(src[right])) right += 1;
  const rightSlice = src.slice(right, Math.min(src.length, right + 3));
  if (/^(?:===|!==|==|!=)/.test(rightSlice)) return true;
  return false;
}

function extractKilnTokensFromStaticChunk(chunk, chunkOffset, { touchesStart = false, touchesEnd = false } = {}, out) {
  for (const m of chunk.matchAll(/[^\s,]+/g)) {
    const token = m[0];
    if (!token.startsWith('kiln-')) continue;
    const tokStart = m.index;
    const tokEnd = tokStart + token.length;
    if (touchesStart && tokStart === 0) continue;
    if (touchesEnd && tokEnd === chunk.length) continue;
    if (token.endsWith('-') || token.endsWith('_')) continue;
    if (!/^kiln-[a-zA-Z0-9_-]+$/.test(token)) continue;
    out.push({ token, offset: chunkOffset + tokStart });
  }
}

function collectDynamicKilnClassTokens(expr, baseOffset = 0) {
  const out = [];
  const walk = (src, offsetBase) => {
    const len = src.length;
    let i = 0;
    while (i < len) {
      const ch = src[i];
      const next = src[i + 1];
      if (ch === '/' && next === '/') {
        while (i < len && src[i] !== '\n') i += 1;
        continue;
      }
      if (ch === '/' && next === '*') {
        i += 2;
        while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i += 1;
        i += 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        const quote = ch;
        const start = i;
        i += 1;
        while (i < len) {
          if (src[i] === '\\' && i + 1 < len) { i += 2; continue; }
          if (src[i] === quote) break;
          if (src[i] === '\n') break;
          i += 1;
        }
        const rawEnd = i;
        const afterQuote = src[i] === quote ? i + 1 : i;
        if (!isComparisonBoundary(src, start, afterQuote)) {
          let prev = start - 1;
          while (prev >= 0 && /\s/.test(src[prev])) prev -= 1;
          let after = afterQuote;
          while (after < len && /\s/.test(src[after])) after += 1;
          const touchesStart = prev >= 0 && src[prev] === '+';
          const touchesEnd = after < len && src[after] === '+';
          const body = src.slice(start + 1, rawEnd);
          extractKilnTokensFromStaticChunk(body, offsetBase + start + 1, { touchesStart, touchesEnd }, out);
        }
        i = afterQuote;
        continue;
      }
      if (ch === '`') {
        const tplStart = i;
        const chunks = [];
        let segStart = i + 1;
        let touchesPrevDyn = false;
        i += 1;
        while (i < len) {
          if (src[i] === '\\' && i + 1 < len) { i += 2; continue; }
          if (src[i] === '`') {
            chunks.push({ text: src.slice(segStart, i), offset: offsetBase + segStart, touchesPrevDyn, touchesNextDyn: false });
            i += 1;
            break;
          }
          if (src[i] === '$' && src[i + 1] === '{') {
            chunks.push({ text: src.slice(segStart, i), offset: offsetBase + segStart, touchesPrevDyn, touchesNextDyn: true });
            const exprStart = i + 2;
            const closeBrace = extractBalancedSpan(src, i + 1, '{', '}');
            const exprEnd = closeBrace === -1 ? len : closeBrace;
            walk(src.slice(exprStart, exprEnd), offsetBase + exprStart);
            i = closeBrace === -1 ? len : closeBrace + 1;
            segStart = i;
            touchesPrevDyn = true;
            continue;
          }
          i += 1;
        }
        const tplEnd = i;
        if (!isComparisonBoundary(src, tplStart, tplEnd)) {
          let prev = tplStart - 1;
          while (prev >= 0 && /\s/.test(src[prev])) prev -= 1;
          let after = tplEnd;
          while (after < len && /\s/.test(src[after])) after += 1;
          const outerTouchesStart = prev >= 0 && src[prev] === '+';
          const outerTouchesEnd = after < len && src[after] === '+';
          chunks.forEach((c, idx) => {
            extractKilnTokensFromStaticChunk(
              c.text,
              c.offset,
              {
                touchesStart: c.touchesPrevDyn || (idx === 0 && outerTouchesStart),
                touchesEnd: c.touchesNextDyn || (idx === chunks.length - 1 && outerTouchesEnd),
              },
              out
            );
          });
        }
        continue;
      }
      i += 1;
    }
  };
  walk(expr, baseOffset);
  return out;
}

function isOfficialTemplate(filePath) {
  return path.dirname(filePath) === path.join(rootDir, 'docs/templates')
    && ['dashboard.html', 'products.html', 'workbench.html', 'categories.html', 'list-page.html', 'detail-drawer.html', 'refunds.html', 'compare.html', 'marketing.html', 'finance.html', 'settings-page.html', 'entry-states.html'].includes(path.basename(filePath));
}

function expandRemovalToWholeLine(src, start, end) {
  let lineStart = start;
  while (lineStart > 0 && (src[lineStart - 1] === ' ' || src[lineStart - 1] === '\t')) {
    lineStart -= 1;
  }
  const atLineStart = lineStart === 0 || src[lineStart - 1] === '\n';
  let lineEnd = end;
  while (lineEnd < src.length && (src[lineEnd] === ' ' || src[lineEnd] === '\t')) {
    lineEnd += 1;
  }
  const hasCrlf = src[lineEnd] === '\r' && src[lineEnd + 1] === '\n';
  const hasLf = src[lineEnd] === '\n';
  const atLineEnd = lineEnd === src.length || hasCrlf || hasLf;
  if (atLineStart && atLineEnd) {
    if (hasCrlf) return { start: lineStart, end: lineEnd + 2 };
    if (hasLf) return { start: lineStart, end: lineEnd + 1 };
    if (lineStart > 0 && src[lineStart - 1] === '\n') {
      const prevCr = lineStart > 1 && src[lineStart - 2] === '\r';
      return { start: prevCr ? lineStart - 2 : lineStart - 1, end: lineEnd };
    }
    return { start: lineStart, end: lineEnd };
  }
  return { start, end };
}

function findStaticClassTokenSpans(text, baseOffset) {
  const spans = [];
  for (const m of text.matchAll(/\b(?:class|className)\s*=\s*(?:\{\s*)?(["'`])([\s\S]*?)\1/g)) {
    const fullMatch = m[0];
    const quoteChar = m[1];
    const val = m[2];
    const openQuoteIdx = fullMatch.indexOf(quoteChar);
    const valStartInText = m.index + openQuoteIdx + 1;
    const maskedVal = val.replace(/<\?[\s\S]*?\?>|\$\{[\s\S]*?\}/g, seg => ' '.repeat(seg.length));
    for (const tok of maskedVal.matchAll(/[^\s]+/g)) {
      const token = tok[0];
      const tokStartInVal = tok.index;
      const tokEndInVal = tokStartInVal + token.length;
      const prevChar = tokStartInVal > 0 ? val[tokStartInVal - 1] : '';
      const nextChar = tokEndInVal < val.length ? val[tokEndInVal] : '';
      const prevMasked = tokStartInVal > 0 ? maskedVal[tokStartInVal - 1] : '';
      const nextMasked = tokEndInVal < val.length ? maskedVal[tokEndInVal] : '';
      const touchesDynamic = prevMasked !== prevChar || nextMasked !== nextChar;
      spans.push({
        token,
        start: baseOffset + valStartInText + tokStartInVal,
        end: baseOffset + valStartInText + tokEndInVal,
        attrStart: baseOffset + m.index,
        touchesDynamic,
      });
    }
  }
  return spans;
}

function collectFileFixes(filePath, relPath, registry, host, lang = resolveLang()) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const content = raw.replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ' '));
  const ext = path.extname(filePath).toLowerCase();
  const isVue = ext === '.vue';
  const isSvelte = ext === '.svelte';
  const isSfc = SFC_EXTS.has(ext);
  const isJsx = ext === '.jsx' || ext === '.tsx' || isSvelte;
  const official = isOfficialTemplate(filePath);
  const sfc = isSfc ? parseSfcBlocks(content, ext) : null;
  const markupContent = sfc ? sfc.templateMask : content;
  const markup = MARKUP_EXTS.has(ext) || ['.jsx', '.tsx'].includes(ext) || isSfc;
  const at = index => lineNumberAt(raw, index);

  const candidates = [];
  const skipped = [];
  const handledDemoRanges = [];

  // 1. demo-dependency removal (non-official files only)
  if (!official && (markup || SCRIPT_EXTS.has(ext))) {
    const scriptRe = /<script\b[^>]*\bsrc\s*=\s*(["'])[^"']*(?:wp-sim\.js|suite-store\.js|docs\.js)(?:[?#][^"']*)?\1[^>]*>([\s\S]*?)<\/script\s*>/gi;
    for (const m of content.matchAll(scriptRe)) {
      const tagStart = m.index;
      const tagEnd = m.index + m[0].length;
      handledDemoRanges.push([tagStart, tagEnd]);
      if (m[2].trim().length > 0) {
        skipped.push({
          file: relPath,
          line: at(tagStart),
          rule: 'demo-dependency',
          reason: 'script tag has inline body; remove manually',
        });
        continue;
      }
      const range = expandRemovalToWholeLine(raw, tagStart, tagEnd);
      candidates.push({
        rule: 'demo-dependency',
        start: range.start,
        end: range.end,
        replacement: '',
        line: at(tagStart),
        before: raw.slice(tagStart, tagEnd).trim(),
        after: '',
        isRemoval: true,
      });
    }

    const linkRe = /<link\b[^>]*\bhref\s*=\s*(["'])[^"']*docs\.css(?:[?#][^"']*)?\1[^>]*\/?>/gi;
    for (const m of content.matchAll(linkRe)) {
      const tagStart = m.index;
      const tagEnd = m.index + m[0].length;
      handledDemoRanges.push([tagStart, tagEnd]);
      const range = expandRemovalToWholeLine(raw, tagStart, tagEnd);
      candidates.push({
        rule: 'demo-dependency',
        start: range.start,
        end: range.end,
        replacement: '',
        line: at(tagStart),
        before: raw.slice(tagStart, tagEnd).trim(),
        after: '',
        isRemoval: true,
      });
    }

    for (const m of content.matchAll(/\b(?:href|src)\s*=\s*["'][^"']*(?:wp-sim\.js|suite-store\.js|docs\.(?:js|css)|entry-console-art\.jpg)(?=[?"'#])/gi)) {
      const pos = m.index;
      const alreadyHandled = handledDemoRanges.some(([s, e]) => pos >= s && pos < e);
      if (!alreadyHandled) {
        skipped.push({
          file: relPath,
          line: at(pos),
          rule: 'demo-dependency',
          reason: 'non-standard demo dependency reference; remove manually',
        });
      }
    }
  }

  // 2. missing-button-type
  if (markup) {
    const btnScanSrc = isSfc ? markupContent : maskTagsForStructure(content, false);
    for (const tagInfo of iterOpenTags(btnScanSrc, isJsx)) {
      if (tagInfo.tag === 'button' && !/\s(?::|v-bind:)?type\s*=/i.test(tagInfo.raw)) {
        const insertAt = tagInfo.index + '<button'.length;
        const beforeTag = raw.slice(tagInfo.index, tagInfo.end);
        const afterTag = beforeTag.slice(0, '<button'.length) + ' type="button"' + beforeTag.slice('<button'.length);
        candidates.push({
          rule: 'missing-button-type',
          start: insertAt,
          end: insertAt,
          replacement: ' type="button"',
          line: at(tagInfo.index),
          before: beforeTag,
          after: afterTag,
        });
      }
    }
  }

  // 3. nested-card-padding (add kiln-card__body--flush to non-flush ancestor .kiln-card__body)
  if (markup) {
    const seenCardBodies = new Set();
    const noopPush = () => {};
    const tr = (zh, en) => (lang === 'en' ? en : zh);
    auditMarkupStructure(markupContent, content, {
      isVue,
      isJsx,
      push: noopPush,
      at,
      tr,
      onNestedCardBody(anc, _flushChild, childLine) {
        if (seenCardBodies.has(anc.index)) return;
        seenCardBodies.add(anc.index);
        const rawAnc = raw.slice(anc.index, anc.end);
        const spans = findStaticClassTokenSpans(rawAnc, anc.index);
        const bodySpan = spans.find(s => s.token === 'kiln-card__body' && !s.touchesDynamic);
        if (!bodySpan) {
          skipped.push({
            file: relPath,
            line: childLine,
            rule: 'nested-card-padding',
            reason: 'ancestor .kiln-card__body uses dynamic class binding; add kiln-card__body--flush manually',
          });
          return;
        }
        const replacement = 'kiln-card__body kiln-card__body--flush';
        const afterAnc = raw.slice(anc.index, bodySpan.start) + replacement + raw.slice(bodySpan.end, anc.end);
        candidates.push({
          rule: 'nested-card-padding',
          start: bodySpan.start,
          end: bodySpan.end,
          replacement,
          line: at(anc.index),
          before: rawAnc,
          after: afterAnc,
        });
      },
    });
  }

  // 4. unknown-kiln-attribute (high-confidence unique Levenshtein match only)
  if (markup || SCRIPT_EXTS.has(ext)) {
    const attrScanSource = isSfc ? markupContent : content;
    for (const tagInfo of iterOpenTags(attrScanSource, isJsx)) {
      for (const attr of tagInfo.raw.matchAll(/\s(data-kiln-[\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        const key = attr[1];
        if (registry.attributes.has(key)) continue;
        const start = tagInfo.index + attr.index + 1;
        const end = start + key.length;
        const res = findHighConfidenceMatch(key, registry.attributes);
        if (res.match) {
          candidates.push({
            rule: 'unknown-kiln-attribute',
            start,
            end,
            replacement: res.match,
            line: at(start),
            before: key,
            after: res.match,
          });
        } else {
          skipped.push({
            file: relPath,
            line: at(start),
            rule: 'unknown-kiln-attribute',
            reason: `${key}: ${res.reason}`,
          });
        }
      }
    }
  }

  // 5. unknown-kiln-icon (high-confidence unique Levenshtein match only)
  const handleIconMatch = (iconName, nameStart, pool) => {
    if (!pool || pool.has(iconName)) return;
    const res = findHighConfidenceMatch(iconName, pool);
    if (res.match) {
      candidates.push({
        rule: 'unknown-kiln-icon',
        start: nameStart,
        end: nameStart + iconName.length,
        replacement: res.match,
        line: at(nameStart),
        before: iconName,
        after: res.match,
      });
    } else {
      skipped.push({
        file: relPath,
        line: at(nameStart),
        rule: 'unknown-kiln-icon',
        reason: `${iconName}: ${res.reason}`,
      });
    }
  };
  for (const m of content.matchAll(/kiln-ui\.svg(?:\?[^"'`\s>#]*)?#([a-z0-9-]+)(?=["'`\s>])/gi)) {
    const iconName = m[1];
    const hashPos = m[0].lastIndexOf('#');
    handleIconMatch(iconName, m.index + hashPos + 1, registry.validIcons);
  }
  for (const m of content.matchAll(/kiln-brands\.svg(?:\?[^"'`\s>#]*)?#([a-z0-9-]+)(?=["'`\s>])/gi)) {
    const brandName = m[1];
    const hashPos = m[0].lastIndexOf('#');
    handleIconMatch(brandName, m.index + hashPos + 1, registry.validBrandIcons);
  }
  if (ext === '.php') {
    for (const m of content.matchAll(/\bKilnAssets::icon\(\s*(['"])([a-z0-9-]+)\1/gi)) {
      const nameStart = m.index + m[0].lastIndexOf(m[2]);
      handleIconMatch(m[2], nameStart, registry.validIcons);
    }
    for (const m of content.matchAll(/\bKilnAssets::brand_icon\(\s*(['"])([a-z0-9-]+)\1/gi)) {
      const nameStart = m.index + m[0].lastIndexOf(m[2]);
      handleIconMatch(m[2], nameStart, registry.validBrandIcons);
    }
  }

  // 6. unknown-kiln-class (high-confidence unique Levenshtein match only)
  if (markup || SCRIPT_EXTS.has(ext)) {
    const classScanTargets = isSfc
      ? [{ text: markupContent, offset: 0 }, ...sfc.scripts.map(s => ({ text: s.code, offset: s.offset }))]
      : [{ text: content, offset: 0 }];
    for (const target of classScanTargets) {
      for (const span of findStaticClassTokenSpans(target.text, target.offset)) {
        const token = span.token;
        if (!token.startsWith('kiln-')) continue;
        if (span.touchesDynamic) continue;
        if (!/^kiln-[a-zA-Z0-9_-]+$/.test(token)) continue;
        if (official && content.slice(0, span.attrStart).endsWith('<body ') && ['kiln-docs-shell', 'kiln-wp-shell'].includes(token)) continue;
        if (registry.policy.internal.includes(token)) continue;
        if (host === 'wp' && ['kiln-app', 'kiln-standalone'].includes(token)) continue;
        if (registry.validClasses.has(token)) continue;
        if (host === 'web' && registry.policy.wpOnly.includes(token)) {
          skipped.push({
            file: relPath,
            line: at(span.start),
            rule: 'unknown-kiln-class',
            reason: `${token}: WordPress-only class; remove manually or switch host`,
          });
          continue;
        }
        const res = findHighConfidenceMatch(token, registry.validClasses);
        if (res.match) {
          candidates.push({
            rule: 'unknown-kiln-class',
            start: span.start,
            end: span.end,
            replacement: res.match,
            line: at(span.start),
            before: token,
            after: res.match,
          });
        } else {
          skipped.push({
            file: relPath,
            line: at(span.start),
            rule: 'unknown-kiln-class',
            reason: `${token}: ${res.reason}`,
          });
        }
      }
    }
  }
  const cssTargets = ext === '.css'
    ? [{ code: content, offset: 0 }]
    : (sfc ? sfc.styles.filter(s => !s.lang || s.lang === 'css') : []);
  for (const cssSeg of cssTargets) {
    const strippedCss = cssSeg.code.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
    for (const m of strippedCss.matchAll(/\.(kiln-[a-z0-9_-]+)/g)) {
      const cls = m[1];
      if (registry.validClasses.has(cls)) continue;
      const start = cssSeg.offset + m.index + 1;
      const end = start + cls.length;
      if (host === 'web' && registry.policy.wpOnly.includes(cls)) {
        skipped.push({
          file: relPath,
          line: at(start),
          rule: 'unknown-kiln-class',
          reason: `${cls}: WordPress-only class; remove manually or switch host`,
        });
        continue;
      }
      const res = findHighConfidenceMatch(cls, registry.validClasses);
      if (res.match) {
        candidates.push({
          rule: 'unknown-kiln-class',
          start,
          end,
          replacement: res.match,
          line: at(start),
          before: cls,
          after: res.match,
        });
      } else {
        skipped.push({
          file: relPath,
          line: at(start),
          rule: 'unknown-kiln-class',
          reason: `${cls}: ${res.reason}`,
        });
      }
    }
  }

  // Filter out edits completely swallowed by a demo-dependency removal, and resolve any overlaps safely
  const removals = candidates.filter(c => c.isRemoval);
  const filtered = candidates.filter(c => {
    if (c.isRemoval) return true;
    return !removals.some(r => c.start >= r.start && c.end <= r.end);
  });

  // Sort ascending to detect overlaps cleanly, prioritizing removals and non-empty spans
  filtered.sort((a, b) => a.start - b.start || (b.isRemoval ? 1 : 0) - (a.isRemoval ? 1 : 0) || a.end - b.end);
  const accepted = [];
  for (const cand of filtered) {
    const prev = accepted[accepted.length - 1];
    if (prev && (cand.start < prev.end || (cand.start === prev.start && cand.end === prev.end && prev.replacement === cand.replacement))) {
      if (!(cand.start === prev.start && cand.end === prev.end && prev.replacement === cand.replacement && prev.rule === cand.rule)) {
        skipped.push({
          file: relPath,
          line: cand.line,
          rule: cand.rule,
          reason: 'overlapping edit skipped',
        });
      }
      continue;
    }
    accepted.push(cand);
  }

  let updated = raw;
  for (let i = accepted.length - 1; i >= 0; i -= 1) {
    const edit = accepted[i];
    updated = updated.slice(0, edit.start) + edit.replacement + updated.slice(edit.end);
  }

  return { raw, updated, changed: updated !== raw, accepted, skipped };
}

function auditFile(filePath, relPath, registry, findings, manual, host, gaps = [], lang = resolveLang()) {
  const isEn = lang === 'en';
  const tr = (zh, en) => (isEn ? en : zh);
  const raw = fs.readFileSync(filePath, 'utf8');
  const content = raw.replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ' '));
  const ext = path.extname(filePath).toLowerCase();
  const isVue = ext === '.vue';
  const isSvelte = ext === '.svelte';
  const isSfc = SFC_EXTS.has(ext);
  const isJsx = ext === '.jsx' || ext === '.tsx' || isSvelte;
  const gap = reason => manual.add(relPath + ' · ' + reason);
  const official = isOfficialTemplate(filePath);
  const push = (severity, rule, line, message, details = {}) => {
    const guide = RULE_GUIDANCE[rule] || {};
    const entry = { severity, rule, file: relPath, line, message };
    const hintText = isEn ? (guide.hintEn || guide.hint) : guide.hint;
    if (hintText) entry.hint = hintText;
    if (guide.spec) entry.spec = guide.spec;
    Object.assign(entry, details);
    findings.push(entry);
  };
  const at = index => lineNumberAt(content, index);
  const sfc = isSfc ? parseSfcBlocks(content, ext) : null;
  const markupContent = sfc ? sfc.templateMask : content;
  const markup = MARKUP_EXTS.has(ext) || ['.jsx', '.tsx'].includes(ext) || isSfc;

  // Report non-pure-CSS <style lang="..."> blocks in Vue/Svelte SFCs as uncovered gaps
  if (sfc) {
    for (const styleSeg of sfc.styles) {
      if (styleSeg.lang && styleSeg.lang !== 'css') {
        const label = NON_PURE_CSS_LANGS.has(styleSeg.lang) ? styleSeg.lang : styleSeg.lang;
        gaps.push(
          relPath + ':' + at(styleSeg.blockStart) + tr(
            ` <style lang="${label}"> 为非纯 CSS，请改用纯 CSS 或通过 --exclude 排除后另行验证。`,
            ` <style lang="${label}"> is non-plain CSS; convert to plain CSS or exclude it with --exclude.`
          )
        );
      } else {
        auditStyles(styleSeg.code, styleSeg.offset, push, at, gap, host, lang);
      }
    }
    for (const tplSeg of sfc.templates) {
      if (tplSeg.lang && tplSeg.lang !== 'html') {
        gaps.push(
          relPath + ':' + at(tplSeg.blockStart) + tr(
            ` <template lang="${tplSeg.lang}"> 为非 HTML 模板语言，需另行验证。`,
            ` <template lang="${tplSeg.lang}"> is not plain HTML and requires separate verification.`
          )
        );
      }
    }
    if (isVue && /(?:^|\s)(?::class|v-bind:class)\s*=/m.test(markupContent)) {
      gap(tr('Vue 动态 :class 绑定需检查渲染后的 DOM', 'Vue dynamic :class binding requires rendered DOM review'));
    }
    if (isVue && /(?:^|\s)(?::style|v-bind:style)\s*=/m.test(markupContent)) {
      gap(tr('Vue 动态 :style 绑定需检查渲染后的 DOM', 'Vue dynamic :style binding requires rendered DOM review'));
    }
    if (isSvelte && /(?:^|\s)class:[a-zA-Z0-9_-]+(?:\s*=|\s|>|\/)/m.test(markupContent)) {
      gap(tr('Svelte 动态 class: 指令需检查渲染后的 DOM', 'Svelte dynamic class: directive requires rendered DOM review'));
    }
  }

  if (markup || SCRIPT_EXTS.has(ext)) {
    if (/\b(?:class(?:Name)?|style)\s*=\s*(?:\{|["'`][^"'`]*(?:<\?|\$\{))|\.classList\.|\.innerHTML\s*=/.test(content)) {
      gap(tr('动态类、样式或注入内容需检查渲染后的 DOM', 'Dynamic classes, styles, or injected HTML require rendered DOM review'));
    }
    for (const m of content.matchAll(/(?:href|src)\s*=\s*["'][^"']*(?:bootstrap(?:\.min)?\.(?:css|js)|tailwindcss(?:\.com|\/)|font-awesome(?:\.min)?\.css)/gi)) {
      push('error', 'external-ui', at(m.index), tr('移除额外 UI 样式或脚本，复用组件选型表中的方案。', 'Remove external UI framework assets and reuse Kiln UI components.'));
    }
    if (!official) {
      for (const m of content.matchAll(/\b(?:href|src)\s*=\s*["'][^"']*(?:wp-sim\.js|suite-store\.js|docs\.(?:js|css)|entry-console-art\.jpg)(?=[?"'#])/gi)) {
        push('error', 'demo-dependency', at(m.index), tr('移除文档站演示资源（含 entry-console-art.jpg），改用 assets/kiln-ui/ 核心资源或业务品牌图。', 'Remove docs demo dependencies (including entry-console-art.jpg); load host-matched assets/kiln-ui/ files or your own brand image.'));
      }
    }
    const attrScanSource = isSfc ? markupContent : content;
    const openTagsForAttrs = iterOpenTags(attrScanSource, isJsx);
    for (const tagInfo of openTagsForAttrs) {
      for (const attr of tagInfo.raw.matchAll(/\s(data-kiln-[\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        const key = attr[1], value = attr[2] ?? attr[3] ?? attr[4];
        const line = at(tagInfo.index + attr.index + 1);
        if (!registry.attributes.has(key)) {
          const suggestions = suggestClosest(key, registry.attributes);
          push('error', 'unknown-kiln-attribute', line,
            tr(key + ' 未公开，请查 docs/ai/public.json。', key + ' is not a public attribute; check docs/ai/public.json.'),
            suggestions.length ? { suggestions } : {});
        } else if (registry.policy.values[key]) {
          if (value && /[<{`]/.test(value)) gap(key + tr(' 动态值需核对', ' dynamic value needs verification'));
          else if (!registry.policy.values[key].includes(value)) {
            const suggestions = [...registry.policy.values[key]];
            push('error', 'invalid-kiln-value', line,
              tr(key + ' 仅支持 ' + suggestions.join(' / '), key + ' only supports ' + suggestions.join(' / ')),
              { suggestions });
          }
        }
      }
    }
    // Structural integrity checks for dynamic widgets that silently fail without required child slots
    const repeaterMatches = openTagsForAttrs.filter(t => /\sdata-kiln-repeater(?:\s|=|\/|>)/.test(t.raw));
    const repeaterTemplates = (attrScanSource.match(/\bdata-kiln-repeater-template\b/g) || []).length;
    if (repeaterMatches.length > repeaterTemplates) {
      const m = repeaterMatches[repeaterTemplates] || repeaterMatches[0];
      push('error', 'missing-repeater-template', at(m.index),
        tr('[data-kiln-repeater] 容器内必须提供 <template data-kiln-repeater-template> 克隆模板。', '[data-kiln-repeater] requires a <template data-kiln-repeater-template> child template.'));
    }
    const tagInputMatches = openTagsForAttrs.filter(t => /\sdata-kiln-tag-input(?:\s|=|\/|>)/.test(t.raw));
    const tagValues = (attrScanSource.match(/\bdata-kiln-tag-value\b/g) || []).length;
    if (tagInputMatches.length > tagValues) {
      const m = tagInputMatches[tagValues] || tagInputMatches[0];
      push('error', 'missing-tag-input-value', at(m.index),
        tr('[data-kiln-tag-input] 容器内必须包含 input[type="hidden"][data-kiln-tag-value] 隐藏表单域。', '[data-kiln-tag-input] requires an input[type="hidden"][data-kiln-tag-value] field.'));
    }
    const otpMatches = openTagsForAttrs.filter(t => /\sdata-kiln-otp(?:\s|=|\/|>)/.test(t.raw));
    const otpValues = (attrScanSource.match(/\bdata-kiln-otp-value\b/g) || []).length;
    if (otpMatches.length > otpValues) {
      const m = otpMatches[otpValues] || otpMatches[0];
      push('error', 'missing-otp-value', at(m.index),
        tr('[data-kiln-otp] 容器内必须包含 input[type="hidden"][data-kiln-otp-value] 隐藏表单域。', '[data-kiln-otp] requires an input[type="hidden"][data-kiln-otp-value] field.'));
    }
  }
  if (markup && !isSfc) {
    for (const m of content.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      auditStyles(m[1], m.index + m[0].indexOf('>') + 1, push, at, gap, host, lang);
    }
  }
  if (markup) {
    const jsxScanSrc = isSfc ? markupContent : content;
    for (const m of jsxScanSrc.matchAll(/\bstyle\s*=\s*\{\s*\{/g)) {
      const innerBrace = m.index + m[0].length - 1;
      const parsed = analyzeJsxStyle(jsxScanSrc, innerBrace);
      if (parsed.hasDynamicSpread) {
        gap(tr('JSX style={{ ...spread }} 需检查渲染后的 DOM', 'JSX style={{ ...spread }} requires rendered DOM review'));
      }
      if (parsed.badKeys.length > 0) {
        push(
          'warn',
          'inline-layout-style',
          at(m.index),
          tr(
            `JSX 内联样式含硬编码排版/外观属性 (${parsed.badKeys.join(', ')})，请复用公共布局和控件。`,
            `JSX inline style contains hardcoded layout/appearance properties (${parsed.badKeys.join(', ')}); reuse Kiln UI utilities and components.`
          )
        );
      }
    }
  }
  if (ext === '.css') auditStyles(content, 0, push, at, gap, host, lang);

  // 1. Unknown SVG icon references (all file types)
  for (const m of content.matchAll(/kiln-ui\.svg(?:\?[^"'`\s>#]*)?#([a-z0-9-]+)(?=["'`\s>])/gi)) {
    const iconName = m[1];
    if (!registry.validIcons.has(iconName)) {
      const suggestions = suggestClosest(iconName, registry.validIcons);
      push(
        'error',
        'unknown-kiln-icon',
        lineNumberAt(content, m.index),
        tr(
          `图标 "#${iconName}" 不在 Kiln UI 152 个内置 UI 图标白名单中`,
          `Icon "#${iconName}" is not in the 152 built-in Kiln UI icon whitelist.`
        ),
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
        tr(
          `品牌图标 "#${brandName}" 不在 kiln-brands.svg 白名单中`,
          `Brand icon "#${brandName}" is not in the kiln-brands.svg whitelist.`
        ),
        suggestions.length ? { suggestions } : {}
      );
    }
  }
  if (ext === '.php') {
    for (const m of content.matchAll(/\bKilnAssets::icon\(\s*(['"])([a-z0-9-]+)\1/gi)) {
      if (!registry.validIcons.has(m[2])) {
        const suggestions = suggestClosest(m[2], registry.validIcons);
        push('error', 'unknown-kiln-icon', lineNumberAt(content, m.index),
          tr(`图标 "${m[2]}" 不在 Kiln UI 152 个内置 UI 图标白名单中`, `Icon "${m[2]}" is not in the 152 built-in Kiln UI icon whitelist.`),
          suggestions.length ? { suggestions } : {});
      }
    }
    for (const m of content.matchAll(/\bKilnAssets::brand_icon\(\s*(['"])([a-z0-9-]+)\1/gi)) {
      if (registry.validBrandIcons && !registry.validBrandIcons.has(m[2])) {
        const suggestions = suggestClosest(m[2], registry.validBrandIcons);
        push('error', 'unknown-kiln-icon', lineNumberAt(content, m.index),
          tr(`品牌图标 "${m[2]}" 不在 kiln-brands.svg 白名单中`, `Brand icon "${m[2]}" is not in the kiln-brands.svg whitelist.`),
          suggestions.length ? { suggestions } : {});
      }
    }
  }

  // 2. Invented .kiln-* class names (static + dynamic JSX/Vue/Svelte/classList bindings)
  const reportedClassKeys = new Set();
  const hasSameClassFinding = (rule, line, token) => {
    if (reportedClassKeys.has(`${line}:${rule}:${token}`)) return true;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (rule === 'unknown-kiln-class') {
      const re = new RegExp(`\\.${escaped}(?![a-zA-Z0-9_-])`);
      return findings.some(f => f.file === relPath && f.line === line && f.rule === rule && re.test(f.message));
    }
    if (rule === 'internal-kiln-class') {
      const re = new RegExp(`(?:^|\\s|\\.)${escaped}(?![a-zA-Z0-9_-])`);
      return findings.some(f => f.file === relPath && f.line === line && f.rule === rule && re.test(f.message));
    }
    return findings.some(f => f.file === relPath && f.line === line && f.rule === rule && f.message.includes(token));
  };
  const checkKilnClassToken = (token, line, { allowInternal = false } = {}) => {
    if (!token.startsWith('kiln-')) return;
    if (!/^kiln-[a-zA-Z0-9_-]+$/.test(token)) return;
    if (registry.policy.internal.includes(token)) {
      if (allowInternal) return;
      if (hasSameClassFinding('internal-kiln-class', line, token)) return;
      reportedClassKeys.add(`${line}:internal-kiln-class:${token}`);
      push('error', 'internal-kiln-class', line,
        tr(token + ' 由运行时生成，请改用公开的触发器或 API。', token + ' is generated at runtime; use the public trigger or JS API.'));
      return;
    }
    if (host === 'wp' && ['kiln-app', 'kiln-standalone'].includes(token)) {
      if (hasSameClassFinding('host-mismatch', line, token)) return;
      reportedClassKeys.add(`${line}:host-mismatch:${token}`);
      push('error', 'host-mismatch', line,
        tr(`WP 复用原生导航，移除独立 Web 外壳类 ".${token}"。`, `WordPress reuses native navigation; remove standalone web shell class ".${token}".`));
      return;
    }
    if (registry.validClasses.has(token)) return;
    if (hasSameClassFinding('unknown-kiln-class', line, token)) return;
    reportedClassKeys.add(`${line}:unknown-kiln-class:${token}`);
    const isWpOnly = host === 'web' && registry.policy.wpOnly.includes(token);
    const suggestions = isWpOnly ? [] : suggestClosest(token, registry.validClasses);
    const details = isWpOnly
      ? {
          hint: tr(
            `".${token}" 为 WordPress 宿主专用类，Web 宿主请移除或改用 .kiln-admin / .kiln-shell。`,
            `".${token}" is a WordPress-only class; remove it or use .kiln-admin / .kiln-shell for web.`
          ),
          spec: 'docs/SPEC.md#L26-L69',
        }
      : (suggestions.length ? { suggestions } : {});
    push(
      'error',
      'unknown-kiln-class',
      line,
      tr(
        `类名 ".${token}" 不存在于 Kiln UI 中，请核对 docs/SPEC.md`,
        `Class ".${token}" does not exist in Kiln UI; check docs/SPEC.md.`
      ),
      details
    );
  };

  if (markup || SCRIPT_EXTS.has(ext)) {
    const classScanTargets = isSfc
      ? [{ text: markupContent, offset: 0 }, ...sfc.scripts.map(s => ({ text: s.code, offset: s.offset }))]
      : [{ text: content, offset: 0 }];
    for (const target of classScanTargets) {
      for (const m of target.text.matchAll(/\b(?:class|className)\s*=\s*(?:\{\s*)?(["'`])([\s\S]*?)\1/g)) {
        const classAttr = m[2];
        const baseIndex = target.offset + m.index;
        const concatAfter = /^\s*\+/.test(target.text.slice(m.index + m[0].length));
        const maskedAttr = classAttr.replace(/<\?[\s\S]*?\?>|\$\{[\s\S]*?\}/g, seg => ' '.repeat(seg.length));
        const hasKilnToken = /\bkiln-[a-zA-Z0-9_-]+/.test(maskedAttr);
        const attrTokens = [];
        for (const tm of maskedAttr.matchAll(/[^\s]+/g)) {
          const token = tm[0];
          const tokStart = tm.index;
          const tokEnd = tokStart + token.length;
          const touchesDynBefore = tokStart > 0 && maskedAttr[tokStart - 1] !== classAttr[tokStart - 1];
          const touchesDynAfter = tokEnd < classAttr.length && maskedAttr[tokEnd] !== classAttr[tokEnd];
          if (touchesDynBefore || touchesDynAfter) continue;
          if (concatAfter && tokEnd === classAttr.length) continue;
          attrTokens.push(token);
          if (token.startsWith('is-')) {
            if (hasKilnToken && registry.stateClasses?.size && /^is-[a-zA-Z0-9_-]+$/.test(token) && !token.endsWith('-') && !registry.stateClasses.has(token)) {
              const lineNum = at(baseIndex);
              if (!hasSameClassFinding('unknown-state-class', lineNum, token)) {
                reportedClassKeys.add(`${lineNum}:unknown-state-class:${token}`);
                const suggestions = suggestClosest(token, registry.stateClasses);
                push(
                  'warn',
                  'unknown-state-class',
                  lineNum,
                  tr(
                    `状态类 ".${token}" 不在 Kiln UI 官方 is-* 白名单中，请核对 docs/ai/public.json 的 stateClasses[]`,
                    `State class ".${token}" is not in Kiln UI's official is-* whitelist; check stateClasses[] in docs/ai/public.json.`
                  ),
                  suggestions.length ? { suggestions } : {}
                );
              }
            }
            continue;
          }
          if (!token.startsWith('kiln-')) continue;
          if (token.endsWith('-') || token.endsWith('_')) continue;
          if (!/^kiln-[a-zA-Z0-9_-]+$/.test(token)) { gap(tr('复杂类名需核对实际 DOM', 'Complex class expression needs rendered DOM verification')); continue; }
          if (official && content.slice(0, baseIndex).endsWith('<body ') && ['kiln-docs-shell', 'kiln-wp-shell'].includes(token)) continue;
          checkKilnClassToken(token, at(baseIndex));
        }
        const utilHits = detectUtilityCssClasses(attrTokens);
        if (utilHits.length > 0) {
          const lineNum = at(baseIndex);
          const utilKey = `${lineNum}:utility-css-drift:${utilHits.join(',')}`;
          if (!reportedClassKeys.has(utilKey)) {
            reportedClassKeys.add(utilKey);
            push(
              'warn',
              'utility-css-drift',
              lineNum,
              tr(
                `检测到疑似 Tailwind / Bootstrap 原子类 (${utilHits.join(', ')})，请改用 Kiln UI 语义组件与布局类。`,
                `Detected likely Tailwind / Bootstrap utility classes (${utilHits.join(', ')}); use Kiln UI components and layout helpers.`
              )
            );
          }
        }
      }
    }

    // Dynamic bindings: JSX className={...}, Vue :class / v-bind:class, Svelte class:kiln-xxx
    if (ext === '.jsx' || ext === '.tsx') {
      for (const tagInfo of iterOpenTags(content, true)) {
        for (const m of tagInfo.raw.matchAll(/(?:^|\s)className\s*=\s*\{/g)) {
          const openIdx = m.index + m[0].length - 1;
          const closeIdx = extractBalancedSpan(tagInfo.raw, openIdx, '{', '}');
          if (closeIdx === -1) continue;
          const expr = tagInfo.raw.slice(openIdx + 1, closeIdx);
          const exprOffset = tagInfo.index + openIdx + 1;
          for (const item of collectDynamicKilnClassTokens(expr, exprOffset)) {
            checkKilnClassToken(item.token, at(item.offset));
          }
          const jsxStaticTokens = [];
          for (const sm of expr.matchAll(/(["'`])([^"'`]*)\1/g)) {
            const cleanChunk = sm[2].replace(/\$\{[\s\S]*?\}/g, ' ');
            for (const tok of cleanChunk.split(/\s+/)) {
              if (tok) jsxStaticTokens.push(tok);
            }
          }
          const jsxUtilHits = detectUtilityCssClasses(jsxStaticTokens);
          if (jsxUtilHits.length > 0) {
            const lineNum = at(exprOffset);
            const utilKey = `${lineNum}:utility-css-drift:${jsxUtilHits.join(',')}`;
            if (!reportedClassKeys.has(utilKey)) {
              reportedClassKeys.add(utilKey);
              push(
                'warn',
                'utility-css-drift',
                lineNum,
                tr(
                  `检测到疑似 Tailwind / Bootstrap 原子类 (${jsxUtilHits.join(', ')})，请改用 Kiln UI 语义组件与布局类。`,
                  `Detected likely Tailwind / Bootstrap utility classes (${jsxUtilHits.join(', ')}); use Kiln UI components and layout helpers.`
                )
              );
            }
          }
        }
      }
    }
    if (isVue) {
      for (const tagInfo of iterOpenTags(markupContent, false)) {
        for (const m of tagInfo.raw.matchAll(/(?:^|\s)(?::class|v-bind:class)\s*=\s*(?:"([\s\S]*?)"|'([\s\S]*?)')/g)) {
          const quote = m[1] !== undefined ? '"' : "'";
          const expr = m[1] ?? m[2] ?? '';
          const exprOffset = tagInfo.index + m.index + m[0].indexOf(quote) + 1;
          for (const item of collectDynamicKilnClassTokens(expr, exprOffset)) {
            checkKilnClassToken(item.token, at(item.offset));
          }
        }
      }
    }
    if (isSvelte) {
      for (const tagInfo of iterOpenTags(markupContent, true)) {
        for (const m of tagInfo.raw.matchAll(/(?:^|\s)class:(kiln-[a-zA-Z0-9_-]+)(?=\s|=|\/|>|$)/g)) {
          const token = m[1];
          const tokOffset = tagInfo.index + m.index + m[0].indexOf(token);
          checkKilnClassToken(token, at(tokOffset));
        }
      }
    }
  }
  const cssTargets = ext === '.css'
    ? [{ code: content, offset: 0 }]
    : (sfc ? sfc.styles.filter(s => !s.lang || s.lang === 'css') : []);
  for (const cssSeg of cssTargets) {
    const strippedCss = cssSeg.code.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    for (const m of strippedCss.matchAll(/\.(kiln-[a-z0-9_-]+)/g)) {
      const cls = m[1];
      if (!registry.validClasses.has(cls)) {
        const isWpOnly = host === 'web' && registry.policy.wpOnly.includes(cls);
        const suggestions = isWpOnly ? [] : suggestClosest(cls, registry.validClasses);
        const details = isWpOnly
          ? {
              hint: tr(
                `".${cls}" 为 WordPress 宿主专用类，Web 宿主请移除或改用 .kiln-admin / .kiln-shell。`,
                `".${cls}" is a WordPress-only class; remove it or use .kiln-admin / .kiln-shell for web.`
              ),
              spec: 'docs/SPEC.md#L26-L69',
            }
          : (suggestions.length ? { suggestions } : {});
        push(
          'error',
          'unknown-kiln-class',
          lineNumberAt(content, cssSeg.offset + m.index),
          tr(
            `CSS 选择器 ".${cls}" 不存在于 Kiln UI 中，请核对 docs/SPEC.md`,
            `CSS selector ".${cls}" does not exist in Kiln UI; check docs/SPEC.md.`
          ),
          details
        );
      }
    }
  }

  // 3. Markup checks: <button> missing type, inline layout styles, and tag-stack structural audit
  if (markup) {
    const btnScanSrc = isSfc ? markupContent : maskTagsForStructure(content, false);
    for (const tagInfo of iterOpenTags(btnScanSrc, isJsx)) {
      if (tagInfo.tag === 'button' && !/\s(?::|v-bind:)?type\s*=/i.test(tagInfo.raw)) {
        push(
          'warn',
          'missing-button-type',
          at(tagInfo.index),
          tr(
            '<button> 缺少显式 type 属性（非提交按钮必须写 type="button"）',
            '<button> is missing an explicit type attribute (add type="button" for non-submit buttons).'
          )
        );
      }
    }

    const forbiddenInlineStyle = /(?:^|;)\s*(margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|gap|row-gap|column-gap|font-size|font-weight|border-radius|box-shadow|color)\s*:|(?:^|;)\s*display\s*:\s*(?:flex|inline-flex|grid|inline-grid)\b/i;
    for (const m of btnScanSrc.matchAll(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/gi)) {
      const styleVal = m[2];
      if (forbiddenInlineStyle.test(styleVal)) {
        push(
          'warn',
          'inline-layout-style',
          at(m.index),
          tr(
            '内联排版请改用 .kiln-stack、.kiln-cluster 或内置文字类。',
            'Replace inline layout styles with .kiln-stack, .kiln-cluster, or built-in text utilities.'
          )
        );
      }
    }

    // Inline hand-drawn SVG icon check (exclude sprite <use> and large charts/illustrations)
    for (const m of btnScanSrc.matchAll(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/gi)) {
      const attrs = m[1] || '';
      const body = m[2] || '';
      if (/<use\b/i.test(body)) continue;
      if (!/<(?:path|circle|rect|line|polyline|polygon|ellipse)\b/i.test(body)) continue;
      const openTag = `<svg${attrs}>`;
      const clsSet = extractStaticClasses(openTag);
      const isKilnIconClass = clsSet.has('kiln-icon');
      const vbRaw = getTagAttrValue(openTag, 'viewBox') || '';
      const vbMatch = vbRaw.trim().match(/^-?\d+(?:\.\d+)?[\s,]+-?\d+(?:\.\d+)?[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)$/);
      const vbW = vbMatch ? Number(vbMatch[1]) : null;
      const vbH = vbMatch ? Number(vbMatch[2]) : null;
      const hasSmallViewBox = vbW !== null && vbH !== null && vbW <= 48 && vbH <= 48;
      const wRaw = getTagAttrValue(openTag, 'width');
      const hRaw = getTagAttrValue(openTag, 'height');
      const parsePx = (v) => {
        if (!v || /%/.test(v)) return null;
        const pm = String(v).trim().match(/^(\d+(?:\.\d+)?)(?:px)?$/i);
        return pm ? Number(pm[1]) : null;
      };
      const wNum = parsePx(wRaw);
      const hNum = parsePx(hRaw);
      const hasSmallDim = ((wNum !== null && wNum <= 40) || (hNum !== null && hNum <= 40)) && (vbW === null || (vbW <= 48 && vbH <= 48));
      if (isKilnIconClass || hasSmallViewBox || hasSmallDim) {
        push(
          'warn',
          'inline-svg-icon',
          at(m.index),
          tr(
            '检测到手绘内联 SVG 图标，请改用内置雪碧图 kiln-ui.svg（152 个 UI 图标）或 kiln-brands.svg（8 个品牌图标）。',
            'Detected inline hand-drawn SVG icon; use built-in sprite icons from kiln-ui.svg (152 UI icons) or kiln-brands.svg (8 brand icons).'
          )
        );
      }
    }

    // Tag-stack structural audit (nested-card-padding, nested-drawer-card, nested-self-bordered, multiple-primary-buttons, missing-admin-root, date-picker/date-range/tree wiring)
    auditMarkupStructure(markupContent, content, { isVue, isSvelte, isJsx, push, at, tr });
  }

  // 4. Native alert / confirm / prompt calls in scripts or inline <script>
  const jsSegments = [];
  if (SCRIPT_EXTS.has(ext)) {
    jsSegments.push({ code: content, offset: 0 });
  } else if (sfc) {
    for (const s of sfc.scripts) jsSegments.push({ code: s.code, offset: s.offset });
  } else if (markup) {
    for (const m of content.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
      jsSegments.push({ code: m[1], offset: m.index + m[0].indexOf(m[1]) });
    }
  }
  if (markup) {
    const handlerSrc = isSfc ? markupContent : content;
    for (const m of handlerSrc.matchAll(/\son\w+\s*=\s*(["'])(.*?)\1/gi)) {
      jsSegments.push({ code: m[2], offset: m.index });
    }
  }
  for (const seg of jsSegments) {
    if (/\$\{|\b(?:style\.\w+|setAttribute)\s*(?:=|\()/.test(seg.code)) {
      gap(tr('检查模板表达式和动态属性', 'Review template expressions and dynamic attributes'));
    }
    for (const m of seg.code.matchAll(/<ul\b[^>]*\bclass\s*=\s*["'][^"']*\bkiln-card-list\b[^"']*["'][^>]*>(?:\s|['"`+])*<li(?![^>]*\bkiln-card-list__row\b)(?=[\s>])/gi)) {
      push(
        'warn',
        'bare-card-list-item',
        lineNumberAt(content, seg.offset + m.index),
        tr(
          '脚本模板中的 "ul.kiln-card-list" 下的 <li> 缺少 ".kiln-card-list__row"，将丢失分割线与内边距。',
          '<li> directly inside "ul.kiln-card-list" in script markup is missing ".kiln-card-list__row" and loses row dividers/padding.'
        )
      );
    }
    for (const m of seg.code.matchAll(/<ul\b[^>]*\bclass\s*=\s*["'][^"']*\bkiln-tree(?:__group)?\b[^"']*["'][^>]*>(?:\s|['"`+])*<li(?![^>]*\bkiln-tree__item\b)(?=[\s>])/gi)) {
      push(
        'warn',
        'tree-bare-item',
        lineNumberAt(content, seg.offset + m.index),
        tr(
          '脚本模板中的 ".kiln-tree" / ".kiln-tree__group" 下的 <li> 缺少 ".kiln-tree__item"，将丢失树节点布局、键盘导航与折叠绑定。',
          '<li> directly inside ".kiln-tree" or ".kiln-tree__group" in script markup is missing ".kiln-tree__item" and loses tree layout, keyboard navigation, and expand/collapse wiring.'
        )
      );
    }
    for (const m of seg.code.matchAll(/<dl\b[^>]*\bclass\s*=\s*["'][^"']*\bkiln-kv\b[^"']*["'][^>]*>(?:\s|['"`+])*<d[td](?=[\s>])/gi)) {
      push(
        'warn',
        'bare-kv-item',
        lineNumberAt(content, seg.offset + m.index),
        tr(
          '脚本模板中的 "dl.kiln-kv" 下的 <dt>/<dd> 缺少 ".kiln-kv__row" 包裹，将丢失分隔线并退化为默认缩进。',
          '<dt>/<dd> directly inside "dl.kiln-kv" in script markup must be wrapped in <div class="kiln-kv__row">.'
        )
      );
    }
    const cleanJs = maskJsLiterals(seg.code);
    for (const m of cleanJs.matchAll(/\bKilnUI(?:\?)?\.([\w$]+(?:\.[\w$]+)?)\s*\(/g)) {
      if (!registry.policy.methods.includes(m[1])) {
        const suggestions = suggestClosest(m[1], registry.policy.methods);
        push('error', 'unknown-kiln-method', at(seg.offset + m.index),
          tr('未知调用 KilnUI.' + m[1] + '，请查 docs/SPEC.md。', 'Unknown call KilnUI.' + m[1] + '; check docs/SPEC.md.'),
          suggestions.length ? { suggestions } : {});
      }
    }
    for (const m of cleanJs.matchAll(/(?<![.\w$])(?:(?:window|globalThis)\s*\.\s*)?(alert|confirm|prompt)\s*\(/g)) {
      const fnName = m[1];
      const before = cleanJs.slice(Math.max(0, m.index - 16), m.index);
      if (/\bfunction\s+$/.test(before)) continue;
      const hasGlobalPrefix = /^(?:window|globalThis)\s*\./.test(m[0]);
      if (!hasGlobalPrefix) {
        const openIdx = m.index + m[0].length - 1;
        let depth = 1;
        let j = openIdx + 1;
        while (j < cleanJs.length && depth > 0) {
          if (cleanJs[j] === '(') depth += 1;
          else if (cleanJs[j] === ')') depth -= 1;
          j += 1;
        }
        if (depth === 0) {
          while (j < cleanJs.length && /\s/.test(cleanJs[j])) j += 1;
          if (cleanJs[j] === ':' || cleanJs[j] === '{') continue;
        }
      }
      push(
        'error',
        'native-dialog',
        lineNumberAt(content, seg.offset + m.index),
        tr(
          `禁止使用原生 ${fnName}()，请改用 KilnUI.confirm() 或 KilnUI.toast.show()`,
          `Do not use native ${fnName}(); use KilnUI.confirm() or KilnUI.toast.show().`
        )
      );
    }
    // Check classList.(add|remove|toggle|contains)(...) static string literals (internal classes allowed)
    const jsNoComments = seg.code.replace(/(["'`])(?:\\[\s\S]|(?!\1)[^\\])*\1|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
      match => (match.startsWith('/*') || match.startsWith('//') ? match.replace(/[^\n]/g, ' ') : match));
    for (const clm of cleanJs.matchAll(/\.classList\s*\?\.\s*(?:add|remove|toggle|contains)\s*\(|\.classList\s*\.\s*(?:add|remove|toggle|contains)\s*\(/g)) {
      const openIdx = clm.index + clm[0].length - 1;
      const closeIdx = extractBalancedSpan(seg.code, openIdx, '(', ')');
      if (closeIdx === -1) continue;
      const argsExpr = seg.code.slice(openIdx + 1, closeIdx);
      const argsOffset = seg.offset + openIdx + 1;
      for (const item of collectDynamicKilnClassTokens(argsExpr, argsOffset)) {
        checkKilnClassToken(item.token, at(item.offset), { allowInternal: true });
      }
    }
    // Check explicit BEM modifier classes (kiln-*--*) inside JS/TS string literals
    for (const strMatch of jsNoComments.matchAll(/(["'`])((?:\\[\s\S]|(?!\1)[^\\])*)\1/g)) {
      const rawBody = strMatch[2];
      if (!rawBody.includes('kiln-') || !rawBody.includes('--')) continue;
      const bodyStart = strMatch.index + 1;
      for (const cm of rawBody.matchAll(/(?<![\w-/.:])(kiln-[a-z0-9]+(?:__[a-z0-9-]+)?--[a-z0-9-]+)(?![\w-/.])/g)) {
        const token = cm[1];
        const afterTok = rawBody.slice(cm.index + token.length);
        if (afterTok.startsWith('${') || (token.endsWith('-') && /^\s*$/.test(afterTok))) continue;
        if (registry.policy.internal.includes(token) || registry.validClasses.has(token)) continue;
        const line = lineNumberAt(content, seg.offset + bodyStart + cm.index);
        if (findings.some(f => f.file === relPath && f.line === line && f.rule === 'unknown-kiln-class' && f.message.includes(`.${token}`))) {
          continue;
        }
        const isWpOnly = host === 'web' && registry.policy.wpOnly.includes(token);
        const suggestions = isWpOnly ? [] : suggestClosest(token, registry.validClasses);
        const details = isWpOnly
          ? {
              hint: tr(
                `".${token}" 为 WordPress 宿主专用类，Web 宿主请移除或改用 .kiln-admin / .kiln-shell。`,
                `".${token}" is WordPress-only; remove it on Web hosts or use .kiln-admin / .kiln-shell.`
              ),
              spec: 'docs/SPEC.md#L26-L69',
            }
          : (suggestions.length ? { suggestions } : {});
        push(
          'error',
          'unknown-kiln-class',
          line,
          tr(
            `类名 ".${token}" 不存在于 Kiln UI 中，请核对 docs/SPEC.md`,
            `Class ".${token}" does not exist in Kiln UI; check docs/SPEC.md.`
          ),
          details
        );
      }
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
        tr(
          `禁止写高优先级 "${selector}" 规则（会破坏 .kiln-btn--primary 链接文字颜色），请改用 :where(.kiln-admin a)`,
          `Avoid high-specificity "${selector}" (breaks .kiln-btn--primary link color); wrap in :where(.kiln-admin a).`
        )
      );
    }

    // Sub-pixel .5px font sizes
    for (const m of cleanCss.matchAll(/font-size\s*:\s*([0-9]+\.5px)/gi)) {
      push(
        'warn',
        'subpixel-font-size',
        lineNumberAt(cleanCss, m.index),
        tr(
          `检测到半像素字号 "${m[1]}"，Kiln UI 仅使用整数字号 Token（12/13/14/16/18/24px）`,
          `Sub-pixel font-size "${m[1]}" detected; Kiln UI uses integer font-size tokens (12/13/14/15/18/22px).`
        )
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
        tr(
          `自定义 CSS 有效行数约 ${nonTokenRuleLines} 行（超过 30 行阈值），请复查是否重复造了 Kiln 已有组件或布局类`,
          `Custom CSS has ~${nonTokenRuleLines} non-token lines (threshold: 30); reuse built-in Kiln UI components and layout classes.`
        )
      );
    }
  }
}

export function auditPlugin(targetPath, options = {}) {
  const lang = resolveLang(options.lang);
  if (!['en', 'zh'].includes(lang)) {
    throw new Error(`Invalid --lang value "${lang}". Expected "en" or "zh".`);
  }
  const isEn = lang === 'en';
  const tr = (zh, en) => (isEn ? en : zh);
  const strict = Boolean(options.strict);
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
  const registry = loadKilnRegistry(root, options.host, lang);
  const targetDirs = resolvedTargets.map(t => (fs.statSync(t).isDirectory() ? t : path.dirname(t)));
  const base = commonDir(targetDirs);
  const gaps = [], skipped = [], findings = [];
  const manual = new Set([tr(
    '运行时加载、权限、请求回读、焦点和窄屏行为须单独验证。',
    'Runtime loading, permissions, save/reload persistence, focus return, and narrow-viewport behavior must be verified separately.'
  )]);
  const identity = identify(root, base, { ...options, lang }, registry, gaps);
  const auditConfig = loadAuditConfig(base, options.config, identity.directory, gaps, lang);
  const filter = {
    configRoot: auditConfig.configRoot,
    configIncludes: auditConfig.include.map(compilePattern).filter(Boolean),
    configExcludes: auditConfig.exclude.map(compilePattern).filter(Boolean),
    cliExcludes: (options.exclude || []).map(compilePattern).filter(Boolean),
  };
  const files = collectFiles(resolvedTargets, base, identity.directory, skipped, gaps, filter, lang);
  if (!files.length) gaps.push(tr('未扫描任何业务文件。', 'No source files were scanned.'));
  const scanned = files.map(file => toPosix(path.relative(base, file)));
  for (const expected of options.expect || []) {
    const normExpected = path.isAbsolute(expected)
      ? toPosix(path.relative(base, path.resolve(expected)))
      : toPosix(expected).replace(/^\.\//, '');
    if (!scanned.includes(normExpected)) gaps.push(tr('未覆盖指定文件 ', 'Expected file not covered: ') + expected);
  }
  if (identity.verified) {
    files.forEach((file, index) => auditFile(file, scanned[index], registry, findings, manual, options.host, gaps, lang));
  } else {
    scanned.forEach(file => skipped.push({ file, reason: 'unverified version' }));
    scanned.length = 0;
  }
  const exceptions = applyReviews(base, identity, findings, auditConfig.configRoot, lang);
  const errors = findings.filter(f => f.severity === 'error');
  const warnings = findings.filter(f => f.severity === 'warn');
  const status = gaps.length ? 'uncovered' : errors.length ? 'error' : warnings.length ? 'review' : 'static-pass';
  const passed = !gaps.length && !errors.length && (!strict || !warnings.length);
  return {
    target: resolvedTargets.length === 1 ? resolvedTargets[0] : base,
    targets: resolvedTargets,
    config: auditConfig.configPath,
    identity,
    status,
    strict,
    lang,
    passed,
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

export function fixAuditFindings(targetPath, options = {}) {
  const lang = resolveLang(options.lang);
  if (!['en', 'zh'].includes(lang)) {
    throw new Error(`Invalid --lang value "${lang}". Expected "en" or "zh".`);
  }
  const dryRun = Boolean(options.dryRun);
  const { dryRun: _omitDryRun, ...auditOptions } = options;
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
  const registry = loadKilnRegistry(root, options.host, lang);
  const targetDirs = resolvedTargets.map(t => (fs.statSync(t).isDirectory() ? t : path.dirname(t)));
  const base = commonDir(targetDirs);
  const beforeReport = auditPlugin(targetPath, { ...auditOptions, lang });

  const edits = [];
  const skipped = [];
  let wroteFiles = 0;

  if (beforeReport.identity.verified) {
    for (const relPath of beforeReport.scanned) {
      const absPath = path.resolve(base, relPath);
      const fileResult = collectFileFixes(absPath, relPath, registry, options.host, lang);
      for (const s of fileResult.skipped) skipped.push(s);
      for (const c of fileResult.accepted) {
        edits.push({
          file: relPath,
          line: c.line,
          rule: c.rule,
          before: c.before,
          after: c.after,
          applied: !dryRun,
        });
      }
      if (!dryRun && fileResult.changed) {
        fs.writeFileSync(absPath, fileResult.updated, 'utf8');
        wroteFiles += 1;
      }
    }
  }

  const afterReport = !dryRun && wroteFiles > 0
    ? auditPlugin(targetPath, { ...auditOptions, lang })
    : beforeReport;

  return {
    fixes: {
      applied: dryRun ? 0 : edits.length,
      fixableCount: edits.length,
      skipped,
      edits,
    },
    ...afterReport,
  };
}

const usage = 'node scripts/audit-plugin.mjs <dir-or-file> [<dir-or-file> ...] --host web|wp [--assets <installed-dir>] [--exclude <pattern>] [--config <file>] [--expect <relative-file>] [--allow-version-mismatch] [--lang en|zh (default en, or KILN_LANG)] [--strict] [--fix] [--dry-run] [--json]';
export function runCli(argv = process.argv.slice(2)) {
  const args = argv;
  const targets = [];
  const options = { expect: [], exclude: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--strict' || arg === '--json' || arg === '--fix') options[arg.slice(2)] = true;
    else if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--allow-version-mismatch') options.allowVersionMismatch = true;
    else if (arg === '-h' || arg === '--help') return console.log(usage);
    else if (arg === '--lang') {
      const value = args[++i];
      if (!value || !['en', 'zh'].includes(value)) {
        throw new Error(`Invalid --lang value "${value ?? ''}". Expected "en" or "zh".`);
      }
      options.lang = value;
    } else if (['--host', '--assets', '--expect', '--exclude', '--config'].includes(arg) && args[i + 1] && !args[i + 1].startsWith('-')) {
      const value = args[++i];
      if (arg === '--expect') options.expect.push(value);
      else if (arg === '--exclude') options.exclude.push(value);
      else options[arg.slice(2)] = value;
    } else if (!arg.startsWith('-')) targets.push(arg);
    else throw new Error(usage);
  }
  if (!targets.length || (options.host && !['web', 'wp'].includes(options.host))) throw new Error(usage);
  if (options.dryRun && !options.fix) {
    throw new Error('--dry-run requires --fix.');
  }
  const targetInput = targets.length === 1 ? targets[0] : targets;
  const report = options.fix
    ? fixAuditFindings(targetInput, options)
    : auditPlugin(targetInput, options);
  const isEn = report.lang === 'en';
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else {
    const { identity } = report;
    if (report.fixes) {
      const { fixes } = report;
      if (options.dryRun) {
        console.log(
          isEn
            ? `Auto-fix preview (dry-run): ${fixes.fixableCount} fixable, ${fixes.skipped.length} skipped (no files modified)`
            : `自动修复预览（dry-run）：可修 ${fixes.fixableCount} 处，跳过 ${fixes.skipped.length} 处（未修改文件）`
        );
      } else {
        console.log(
          isEn
            ? `Auto-fix applied: ${fixes.applied} edit(s), ${fixes.skipped.length} skipped`
            : `自动修复已应用：修复 ${fixes.applied} 处，跳过 ${fixes.skipped.length} 处`
        );
      }
      for (const edit of fixes.edits) {
        const tag = edit.applied ? 'fix' : 'fix:preview';
        const detail = edit.after === ''
          ? (isEn ? `removed "${edit.before}"` : `移除 "${edit.before}"`)
          : `"${edit.before}" -> "${edit.after}"`;
        console.log(`  [${tag}] ${edit.file}:${edit.line} ${edit.rule} ${detail}`);
      }
      for (const item of fixes.skipped) {
        console.log(`  [fix:skip] ${item.file}:${item.line} ${item.rule} (${item.reason})`);
      }
    }
    console.log('Kiln UI', report.status, identity.host, identity.installed?.version, identity.installed?.buildId);
    if (identity.versionMismatch) {
      console.log(
        isEn
          ? `[Note] Installed v${identity.installed?.version} differs from toolkit v${identity.expected?.version} (--allow-version-mismatch active)`
          : `[提示] 已装版本 v${identity.installed?.version} 与审计工具 v${identity.expected?.version} 不同（已启用 --allow-version-mismatch）`
      );
    }
    console.log(
      isEn ? 'Target' : '目标',
      report.targets.length > 1 ? report.targets.join(', ') : report.target,
      isEn ? 'Scanned' : '扫描', report.scannedFiles,
      isEn ? 'Skipped' : '跳过', report.skipped.length,
      isEn ? 'items' : '项'
    );
    for (const f of [...report.findings, ...report.exceptions]) {
      console.log('['+f.severity+']', f.file+':'+f.line, f.rule, f.message, f.selector || '', f.sha256 || '');
      if (f.severity !== 'exception' && ((f.suggestions && f.suggestions.length) || f.hint)) {
        const parts = [];
        if (f.suggestions?.length) parts.push(`${isEn ? 'Suggestions' : '候选'} [${f.suggestions.join(', ')}]`);
        if (f.hint) parts.push(f.hint);
        const ref = f.spec ? ` (${f.spec})` : '';
        console.log(`  ↳ ${isEn ? 'Fix' : '建议'}: ${parts.join(' · ')}${ref}`);
      }
    }
    report.gaps.forEach(gap => console.log(isEn ? '[uncovered]' : '[未覆盖]', gap));
    report.manual.forEach(item => console.log(isEn ? '[manual]' : '[人工验证]', item));
    console.log(
      isEn
        ? `Errors ${report.errors.length}  Warnings ${report.warnings.length}  Exceptions ${report.exceptions.length}`
        : `错误 ${report.errors.length} 待复核 ${report.warnings.length} 登记例外 ${report.exceptions.length}`
    );
  }
  process.exitCode = report.gaps.length ? 2 : report.errors.length || (options.strict && report.warnings.length) ? 1 : 0;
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
  try { runCli(); }
  catch (err) {
    if (process.argv.includes('--json')) console.log(JSON.stringify({ status: 'uncovered', gaps: [err.message] }));
    else console.error(err.message);
    process.exitCode = 2;
  }
}
