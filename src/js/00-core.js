/* Core namespace, config, safe sprite resolver, portal theme sync, floating coordinator & lifecycle */
const defaultI18n = {
  toastRegionLabel: '消息通知',
  previewLabel: '图片预览',
  previousImage: '上一张',
  nextImage: '下一张',
  zoomIn: '放大',
  zoomOut: '缩小',
  rotateLeft: '逆时针旋转 90°',
  resetZoom: '重置缩放与角度',
  closeNotification: '关闭通知',
  closeDialog: '关闭窗口',
  confirmDefaultTitle: '确认操作？',
  confirmDefaultDesc: '请确认后继续。',
  confirmDefaultBody: '确认后将执行此操作。',
  confirmLabel: '确认',
  cancelLabel: '取消',
  unsavedLeaveTitle: '离开当前页面？',
  unsavedLeaveDesc: '当前表单存在未保存的修改。',
  unsavedLeaveBody: '离开后这些修改将丢失，点击取消可留在本页继续编辑。',
  unsavedLeaveConfirm: '放弃修改并离开',
  unsavedModalTitle: '放弃未保存的修改？',
  unsavedModalBody: '关闭后将丢失本次修改。',
  unsavedModalConfirm: '放弃修改',
  unsavedModalCancel: '继续编辑',
  listboxDefaultLabel: '选项列表',
  showSecret: '显示内容',
  hideSecret: '隐藏内容',
  copySuccess: '已复制到剪贴板',
  copyError: '复制失败，请手动复制',
  removeLabel: '移除',
  comboboxPlaceholder: '请选择…',
  comboboxSearchPlaceholder: '搜索选项…',
  comboboxEmptyText: '没有匹配的选项',
  mediaEmptyName: '未选择图片',
  mediaEmptyHint: '推荐 JPG / PNG / WebP',
  mediaSelectedName: '已选择图片',
  mediaReplaceLabel: '更换图片',
  mediaPickLabel: '选择图片',
  mediaLocalPreview: '本地预览',
  mediaInvalidType: '仅支持图片格式（JPG / PNG / WebP / SVG）',
  mediaTooLarge: '图片体积超过 {max} MB 上限',
  dropzoneInvalidType: '不支持的文件类型',
  dropzoneAllowedHint: '仅限 {accept}',
  meterLow: '偏短',
  meterOver: '超出上限，可能被截断',
  meterWarn: '略超建议长度',
  meterGood: '长度理想',
  meterEmpty: '未填写',
  meterCharsUnit: '字符',
  serpFallbackTitle: '未填写 SEO 标题',
  serpFallbackDesc: '请输入 Meta Description 以预览搜索结果摘要…',
  tagUndoLabel: '撤回',
  colorContrastWarn: '白字偏淡',
  colorContrastFix: '一键调深',
  dateRangePlaceholder: '选择日期区间…',
  dateRangeClearLabel: '清空日期区间',
  dateRangePrevMonth: '上个月',
  dateRangeNextMonth: '下个月',
  dateRangePresetToday: '今日',
  dateRangePreset7d: '近 7 天',
  dateRangePreset30d: '近 30 天',
  dateRangePresetMonth: '本月',
  dateRangePickEndHint: '请选择结束日期',
  dateRangeEmptyHint: '点击起止日期或左侧快捷项',
  dateRangeDaysUnit: '天',
  dateRangeWeekdays: '一,二,三,四,五,六,日',
  dateRangeMonthTitle: '{year} 年 {month} 月',
  dateRangeMonths: '1月,2月,3月,4月,5月,6月,7月,8月,9月,10月,11月,12月',
  datePickerPlaceholder: '选择日期…',
  datePickerTimePlaceholder: '选择日期与时间…',
  datePickerClearLabel: '清空日期',
  datePickerClear: '清空',
  datePickerToday: '今天',
  datePickerNow: '此刻',
  datePickerConfirm: '确定',
  datePickerTimeLabel: '时间',
  datePickerHourLabel: '小时',
  datePickerMinuteLabel: '分钟',
  datePickerPresetYesterday: '昨天',
  datePickerPresetTomorrow: '明天',
  datePickerPresetNext7: '7 天后',
  datePickerPresetNext30: '30 天后',
  wpMediaUnavailable: '媒体库未加载，请检查此页的媒体资源。',
  wpMediaModalTitle: '选择媒体文件',
  wpMediaButtonText: '使用所选图片',
  loadingDefaultText: '正在加载…',
  aiStageDefaultTitle: 'AI 正在构建内容…',
  aiStageDefaultStep: '正在分析结构与样式…',
  aiStageStopLabel: '停止生成',
  aiStageElapsed: '已耗时 {seconds}s',
};

const enI18n = {
  toastRegionLabel: 'Notifications',
  previewLabel: 'Image preview',
  previousImage: 'Previous image',
  nextImage: 'Next image',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  rotateLeft: 'Rotate left 90°',
  resetZoom: 'Reset zoom and rotation',
  closeNotification: 'Dismiss notification',
  closeDialog: 'Close dialog',
  confirmDefaultTitle: 'Confirm action?',
  confirmDefaultDesc: 'Please confirm to continue.',
  confirmDefaultBody: 'This action will be executed after confirmation.',
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
  unsavedLeaveTitle: 'Leave this page?',
  unsavedLeaveDesc: 'You have unsaved changes in this form.',
  unsavedLeaveBody: 'Leaving will discard these changes. Click Cancel to stay and keep editing.',
  unsavedLeaveConfirm: 'Discard and leave',
  unsavedModalTitle: 'Discard unsaved changes?',
  unsavedModalBody: 'Closing will discard your recent changes.',
  unsavedModalConfirm: 'Discard changes',
  unsavedModalCancel: 'Keep editing',
  listboxDefaultLabel: 'Options',
  showSecret: 'Show value',
  hideSecret: 'Hide value',
  copySuccess: 'Copied to clipboard',
  copyError: 'Copy failed, please copy manually',
  removeLabel: 'Remove',
  comboboxPlaceholder: 'Select...',
  comboboxSearchPlaceholder: 'Search options...',
  comboboxEmptyText: 'No matching options',
  mediaEmptyName: 'No image selected',
  mediaEmptyHint: 'Recommended: JPG / PNG / WebP',
  mediaSelectedName: 'Selected image',
  mediaReplaceLabel: 'Replace image',
  mediaPickLabel: 'Select image',
  mediaLocalPreview: 'Local preview',
  mediaInvalidType: 'Only image files are supported (JPG / PNG / WebP / SVG)',
  mediaTooLarge: 'Image exceeds the {max} MB limit',
  dropzoneInvalidType: 'Unsupported file type',
  dropzoneAllowedHint: 'Allowed: {accept}',
  meterLow: 'Too short',
  meterOver: 'Over limit, may be truncated',
  meterWarn: 'Above ideal length',
  meterGood: 'Ideal length',
  meterEmpty: 'Empty',
  meterCharsUnit: 'chars',
  serpFallbackTitle: 'Untitled SEO title',
  serpFallbackDesc: 'Enter a Meta Description to preview search snippet...',
  tagUndoLabel: 'Undo',
  colorContrastWarn: 'Low contrast on white text',
  colorContrastFix: 'Darken',
  dateRangePlaceholder: 'Select date range...',
  dateRangeClearLabel: 'Clear date range',
  dateRangePrevMonth: 'Previous month',
  dateRangeNextMonth: 'Next month',
  dateRangePresetToday: 'Today',
  dateRangePreset7d: 'Last 7 days',
  dateRangePreset30d: 'Last 30 days',
  dateRangePresetMonth: 'This month',
  dateRangePickEndHint: 'Select an end date',
  dateRangeEmptyHint: 'Pick start and end dates or a preset',
  dateRangeDaysUnit: 'days',
  dateRangeWeekdays: 'Mo,Tu,We,Th,Fr,Sa,Su',
  dateRangeMonthTitle: '{monthName} {year}',
  dateRangeMonths: 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec',
  datePickerPlaceholder: 'Select date...',
  datePickerTimePlaceholder: 'Select date & time...',
  datePickerClearLabel: 'Clear date',
  datePickerClear: 'Clear',
  datePickerToday: 'Today',
  datePickerNow: 'Now',
  datePickerConfirm: 'Confirm',
  datePickerTimeLabel: 'Time',
  datePickerHourLabel: 'Hour',
  datePickerMinuteLabel: 'Minute',
  datePickerPresetYesterday: 'Yesterday',
  datePickerPresetTomorrow: 'Tomorrow',
  datePickerPresetNext7: 'In 7 days',
  datePickerPresetNext30: 'In 30 days',
  wpMediaUnavailable: 'Media library is unavailable on this screen.',
  wpMediaModalTitle: 'Select media file',
  wpMediaButtonText: 'Use selected image',
  loadingDefaultText: 'Loading…',
  aiStageDefaultTitle: 'AI is building…',
  aiStageDefaultStep: 'Analyzing structure and layout…',
  aiStageStopLabel: 'Stop',
  aiStageElapsed: 'Elapsed {seconds}s',
};

const i18nPresets = { zh: defaultI18n, en: enI18n };

function resolveLocalePreset(locale) {
  if (typeof locale !== 'string' || !locale.trim()) return null;
  const norm = locale.trim().toLowerCase();
  if (norm === 'en' || norm.startsWith('en-') || norm.startsWith('en_')) return i18nPresets.en;
  if (norm === 'zh' || norm.startsWith('zh-') || norm.startsWith('zh_')) return i18nPresets.zh;
  return null;
}

function detectDocumentLocale() {
  const html = document?.documentElement;
  const lang = (typeof html?.getAttribute === 'function' ? html.getAttribute('lang') : '') || html?.lang || '';
  return resolveLocalePreset(lang);
}

function formatI18n(template, vars = {}) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, key) => (vars[key] != null ? String(vars[key]) : ''));
}

const scrollLockOwners = new Set();
let savedBodyPaddingRight = null;
let savedScrollX = null;
let savedScrollY = null;

function hasScrollLock() {
  return scrollLockOwners.size > 0;
}

function acquireScrollLock(owner = 'modal') {
  if (scrollLockOwners.has(owner)) return;
  const shouldLock = scrollLockOwners.size === 0 && !document.documentElement.classList.contains('kiln-modal-open');
  scrollLockOwners.add(owner);
  if (!shouldLock) return;
  savedScrollX = typeof window.scrollX === 'number' ? window.scrollX : (window.pageXOffset || 0);
  savedScrollY = typeof window.scrollY === 'number' ? window.scrollY : (window.pageYOffset || 0);
  const root = document.documentElement;
  const canMeasure = typeof root.getBoundingClientRect === 'function';
  const beforeWidth = canMeasure ? root.getBoundingClientRect().width : 0;
  root.classList.add('kiln-modal-open');
  document.body.classList.add('kiln-modal-open');
  const afterWidth = canMeasure ? root.getBoundingClientRect().width : 0;
  const delta = canMeasure ? Math.max(0, Math.round(afterWidth - beforeWidth)) : 0;
  if (delta > 0) {
    savedBodyPaddingRight = document.body.style.paddingRight;
    const computedPad = typeof window.getComputedStyle === 'function'
      ? (parseFloat(window.getComputedStyle(document.body).paddingRight) || 0)
      : 0;
    document.body.style.paddingRight = `${computedPad + delta}px`;
    root.style?.setProperty('--kiln-scrollbar-compensation', `${delta}px`);
  }
}

function releaseScrollLock(owner = 'modal') {
  if (!scrollLockOwners.delete(owner)) return;
  if (scrollLockOwners.size > 0) return;
  document.body.classList.remove('kiln-modal-open');
  document.documentElement.classList.remove('kiln-modal-open');
  document.documentElement.style?.removeProperty('--kiln-scrollbar-compensation');
  if (savedBodyPaddingRight !== null) {
    document.body.style.paddingRight = savedBodyPaddingRight;
    savedBodyPaddingRight = null;
  }
  const restoreX = savedScrollX;
  const restoreY = savedScrollY;
  savedScrollX = null;
  savedScrollY = null;
  if (restoreY !== null && typeof window.scrollTo === 'function') {
    const curX = typeof window.scrollX === 'number' ? window.scrollX : (window.pageXOffset || 0);
    const curY = typeof window.scrollY === 'number' ? window.scrollY : (window.pageYOffset || 0);
    if (curX !== restoreX || curY !== restoreY) {
      try {
        window.scrollTo({ left: restoreX, top: restoreY, behavior: 'instant' });
      } catch {
        window.scrollTo(restoreX, restoreY);
      }
    }
  }
}

const inertNodeOwners = new WeakMap();
const inertNodeInitial = new WeakMap();
const inertOwnerNodes = new Map();

function acquireInert(owner, targets = []) {
  releaseInert(owner);
  const owned = new Set();
  targets.forEach((node) => {
    if (!node || typeof node.setAttribute !== 'function') return;
    let owners = inertNodeOwners.get(node);
    if (!owners) {
      owners = new Set();
      inertNodeOwners.set(node, owners);
      inertNodeInitial.set(node, node.hasAttribute?.('inert') || false);
    }
    owners.add(owner);
    owned.add(node);
    node.setAttribute('inert', '');
  });
  if (owned.size > 0) inertOwnerNodes.set(owner, owned);
}

function releaseInert(owner) {
  const owned = inertOwnerNodes.get(owner);
  if (!owned) return;
  inertOwnerNodes.delete(owner);
  owned.forEach((node) => {
    const owners = inertNodeOwners.get(node);
    if (!owners) return;
    owners.delete(owner);
    if (owners.size === 0) {
      const hadInitial = inertNodeInitial.get(node);
      inertNodeOwners.delete(node);
      inertNodeInitial.delete(node);
      if (!hadInitial) node.removeAttribute?.('inert');
    }
  });
}

function isAnchorInView(trigger) {
  if (!trigger || !trigger.isConnected || typeof trigger.getBoundingClientRect !== 'function') return false;
  const rect = trigger.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return false;
  const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  if (rect.bottom < 0 || rect.top > vh || rect.right < 0 || rect.left > vw) return false;
  let parent = trigger.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    if (typeof window.getComputedStyle === 'function') {
      const cs = window.getComputedStyle(parent);
      const ox = cs.overflowX;
      const oy = cs.overflowY;
      if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip' || oy === 'auto' || oy === 'scroll' || oy === 'hidden' || oy === 'clip') {
        const pr = parent.getBoundingClientRect();
        if (pr.width > 0 && (rect.right < pr.left || rect.left > pr.right)) return false;
        if (pr.height > 0 && (rect.bottom < pr.top || rect.top > pr.bottom)) return false;
      }
    }
    parent = parent.parentElement;
  }
  return true;
}

const hostAdapter = window.KilnUIHost || {};
const rootConfigs = new WeakMap();
const overlayOwners = new WeakMap();

function sourceRoot(element) {
  const owner = element?.closest?.('.kiln-admin, .kiln-modal, .kiln-drawer, .kiln-lightbox, .kiln-command');
  return overlayOwners.get(owner) || element?.closest?.('.kiln-admin') || null;
}

function feedbackRoot(root) {
  if (root) return sourceRoot(root) || root;
  const current = sourceRoot(document.activeElement);
  if (current) return current;
  const roots = document.querySelectorAll('.kiln-admin');
  if (roots.length > 1) console.warn('[KilnUI] Provide root for asynchronous feedback on a multi-root page.');
  return roots.length === 1 ? roots[0] : null;
}
const config = {
  spriteUrl: '',
  toastPosition: 'top',
  brand: null,
  i18n: { ...(detectDocumentLocale() || enI18n) },
};

function isSafeMediaUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx !== -1) {
    const firstDelim = trimmed.search(/[/?#]/);
    if (firstDelim === -1 || colonIdx < firstDelim) {
      return /^(https?:|blob:|data:image\/)/i.test(trimmed);
    }
  }
  return true;
}

function normalizeBrand(value) {
  if (value === null || value === false) return null;
  if (typeof value === 'string') {
    const logo = value.trim();
    return logo ? { logo, name: '', card: false } : null;
  }
  if (typeof value === 'object') {
    const logo = typeof value.logo === 'string' ? value.logo.trim() : '';
    const name = typeof value.name === 'string' ? value.name.trim() : '';
    const card = Boolean(value.card);
    return { logo, name, card };
  }
  return null;
}

const THEME_SYNC_VARS = [
  '--kiln-primary',
  '--kiln-primary-hover',
  '--kiln-primary-active',
  '--kiln-primary-soft',
  '--kiln-primary-border',
  '--kiln-focus-color',
  '--kiln-focus-ring',
];

function resolveSpriteUrl(source) {
  const url = sourceConfig(source).spriteUrl;
  if (url) return url;
  if (hostAdapter.spriteUrl) return hostAdapter.spriteUrl;
  try {
    const existingUse = typeof document.querySelector === 'function'
      ? document.querySelector('use[href*="kiln-ui.svg#"]')
      : null;
    const existingHref = existingUse?.getAttribute?.('href') || '';
    if (existingHref.includes('#')) {
      const base = existingHref.split('#')[0];
      if (base) return base;
    }
    const toSameOriginPath = (resolved) => (
      window.location && resolved.origin === window.location.origin
        ? `${resolved.pathname}${resolved.search}`
        : resolved.href
    );
    if (document.currentScript && document.currentScript.src) {
      return toSameOriginPath(new URL('../icons/kiln-ui.svg', document.currentScript.src));
    }
    const scripts = document.querySelectorAll('script[src]');
    for (let i = scripts.length - 1; i >= 0; i -= 1) {
      const src = scripts[i].src || '';
      if (/kiln-ui(\.min)?\.js(\?|$|#)/.test(src)) {
        return toSameOriginPath(new URL('../icons/kiln-ui.svg', src));
      }
    }
  } catch {
    // Fallback below.
  }
  return './dist/icons/kiln-ui.svg';
}

config.spriteUrl = resolveSpriteUrl();

function sourceConfig(source) {
  return rootConfigs.get(sourceRoot(source)) || config;
}

function getI18n(source) {
  return sourceConfig(source).i18n;
}

function t(key, source) {
  return getI18n(source)[key] ?? enI18n[key] ?? defaultI18n[key] ?? '';
}

function getSortLocale(source) {
  const dict = getI18n(source);
  return (
    dict?.dropzoneInvalidType === defaultI18n.dropzoneInvalidType ||
    dict?.dateRangeWeekdays === defaultI18n.dateRangeWeekdays
  ) ? 'zh-CN' : 'en';
}

function queryAllWithSelf(scope, selector) {
  if (!scope || typeof scope.querySelectorAll !== 'function') return [];
  const results = [];
  if (typeof scope.matches === 'function' && scope.matches(selector)) {
    results.push(scope);
  }
  scope.querySelectorAll(selector).forEach((el) => results.push(el));
  return results;
}

function reducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function escapeSelector(value) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(String(value));
  }
  return String(value).replace(/["\\\n\r\f]/g, (char) => `\\${char.codePointAt(0).toString(16)} `);
}

function createIconSvg(symbol, className = 'kiln-icon', source) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  if (className) svg.setAttribute('class', className);
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  use.setAttribute('href', `${resolveSpriteUrl(source)}#${symbol}`);
  svg.appendChild(use);
  return svg;
}

function iconMarkup(symbol, className = 'kiln-icon', source) {
  if (!symbol) return '';
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="${resolveSpriteUrl(source)}#${symbol}"></use></svg>`;
}

let sharedPortal = null;
function syncPortalTheme(sourceEl = null, target = sharedPortal) {
  if (!target || !target.isConnected || typeof window.getComputedStyle !== 'function') return;
  const host = sourceRoot(sourceEl) || sourceRoot(document.activeElement) || document.querySelector('.kiln-admin');
  if (!host) return;
  const computed = window.getComputedStyle(host);
  if (!hostAdapter.mount) {
    target.style.setProperty('--kiln-host-top', computed.getPropertyValue('--kiln-host-top').trim() || '0px');
  }
  THEME_SYNC_VARS.forEach((prop) => {
    const val = computed.getPropertyValue(prop).trim();
    if (val) target.style.setProperty(prop, val);
    else target.style.removeProperty(prop);
  });
}

function getPortal(sourceEl = null) {
  if (!sharedPortal || !sharedPortal.isConnected) {
    sharedPortal = document.createElement('div');
    sharedPortal.className = 'kiln-portal';
    sharedPortal.setAttribute('data-kiln-portal', '');
    document.body.appendChild(sharedPortal);
  }
  syncPortalTheme(sourceEl);
  return sharedPortal;
}

function parseCssTimeMs(raw) {
  if (!raw || typeof raw !== 'string') return 0;
  return raw.split(',').reduce((max, part) => {
    const token = part.trim();
    const num = parseFloat(token);
    if (!Number.isFinite(num) || num <= 0) return max;
    const ms = token.endsWith('ms') ? num : num * 1000;
    return Math.max(max, ms);
  }, 0);
}

function getTransitionMs(el) {
  if (!el || reducedMotion() || typeof window.getComputedStyle !== 'function') return 0;
  const style = window.getComputedStyle(el);
  if (!style) return 0;
  const dur = parseCssTimeMs(style.transitionDuration);
  if (dur <= 0) return 0;
  return dur + parseCssTimeMs(style.transitionDelay);
}

const flipSlideAnims = new WeakMap();

function smoothCollapse(el, options = {}) {
  const {
    axis = 'y',
    duration = axis === 'x' ? 180 : 220,
    onComplete = null,
  } = options;
  const finish = () => {
    if (typeof onComplete === 'function') onComplete();
    else el?.remove?.();
  };
  if (!el || !el.isConnected) {
    if (typeof onComplete === 'function') onComplete();
    return;
  }
  if (el.dataset.kilnRemoving === 'true') return;
  el.dataset.kilnRemoving = 'true';

  if (reducedMotion() || typeof el.animate !== 'function') {
    finish();
    return;
  }

  const cs = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const prevFlip = flipSlideAnims.get(el);
  if (prevFlip) {
    prevFlip.cancel();
    flipSlideAnims.delete(el);
  }
  const parent = el.parentElement;
  const pcs = parent ? window.getComputedStyle(parent) : null;
  const isGridLayout = Boolean(pcs && /^(?:inline-)?grid$/.test(pcs.display || ''));
  const isGapLayout = Boolean(pcs && /^(?:inline-)?(?:flex|grid)$/.test(pcs.display || ''));

  const isVisibleSibling = (node) => (
    node instanceof Element &&
    !node.hidden &&
    node.dataset.kilnRemoving !== 'true' &&
    window.getComputedStyle(node).display !== 'none'
  );
  let prevVis = el.previousElementSibling;
  while (prevVis && !isVisibleSibling(prevVis)) prevVis = prevVis.previousElementSibling;
  let nextVis = el.nextElementSibling;
  while (nextVis && !isVisibleSibling(nextVis)) nextVis = nextVis.nextElementSibling;

  // CSS Grid tracks cannot collapse below 0 via negative margin, so removing a grid item
  // causes a sudden row-gap jump at removal time. Use GPU FLIP sibling slide + in-place fade instead.
  if (axis === 'y' && isGridLayout && parent) {
    const following = [];
    for (let node = el.nextElementSibling; node; node = node.nextElementSibling) {
      if (isVisibleSibling(node)) {
        following.push({ el: node, oldTop: node.getBoundingClientRect().top });
      }
    }
    const oldParentHeight = parent.getBoundingClientRect().height;

    // Detach el from grid flow immediately while pinning it at its exact visual position
    el.style.transition = 'none';
    el.style.pointerEvents = 'none';
    el.style.boxSizing = 'border-box';
    el.style.position = 'fixed';
    el.style.top = `${rect.top}px`;
    el.style.left = `${rect.left}px`;
    el.style.width = `${rect.width}px`;
    el.style.height = `${rect.height}px`;
    el.style.margin = '0';
    el.style.zIndex = '1';
    const pinned = el.getBoundingClientRect();
    if (Math.abs(pinned.top - rect.top) > 0.5 || Math.abs(pinned.left - rect.left) > 0.5) {
      el.style.top = `${rect.top + (rect.top - pinned.top)}px`;
      el.style.left = `${rect.left + (rect.left - pinned.left)}px`;
    }

    const newParentHeight = parent.getBoundingClientRect().height;
    const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';

    following.forEach(({ el: sib, oldTop }) => {
      const running = flipSlideAnims.get(sib);
      if (running) {
        running.cancel();
        flipSlideAnims.delete(sib);
      }
      const newTop = sib.getBoundingClientRect().top;
      const dy = oldTop - newTop;
      if (Math.abs(dy) > 0.5 && typeof sib.animate === 'function') {
        const slide = sib.animate(
          [
            { transform: `translate3d(0, ${dy}px, 0)` },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          { duration, easing }
        );
        flipSlideAnims.set(sib, slide);
        const clear = () => {
          if (flipSlideAnims.get(sib) === slide) flipSlideAnims.delete(sib);
        };
        slide.onfinish = clear;
        slide.oncancel = clear;
      }
    });

    if (Math.abs(oldParentHeight - newParentHeight) > 0.5 && typeof parent.animate === 'function') {
      parent.animate(
        [
          { minHeight: `${oldParentHeight}px` },
          { minHeight: `${newParentHeight}px` },
        ],
        { duration, easing }
      );
    }

    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      finish();
    };
    const fadeAnim = el.animate(
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        { opacity: 0, transform: 'translate3d(0, -6px, 0) scale(0.985)' },
      ],
      { duration: Math.min(160, duration), easing: 'cubic-bezier(0.4, 0, 0.85, 0.15)', fill: 'forwards' }
    );
    fadeAnim.onfinish = done;
    fadeAnim.oncancel = done;
    return;
  }

  el.style.transition = 'none';
  el.style.overflow = 'hidden';
  el.style.pointerEvents = 'none';
  el.style.boxSizing = 'border-box';

  let keyframes;
  if (axis === 'x') {
    const colGap = isGapLayout ? (parseFloat(pcs.columnGap) || 0) : 0;
    const ml = parseFloat(cs.marginLeft) || 0;
    const mr = parseFloat(cs.marginRight) || 0;
    let endMl = 0;
    let endMr = 0;
    if (colGap > 0) {
      const nextSameRow = nextVis && nextVis.getBoundingClientRect().top < rect.bottom - 2;
      const prevSameRow = prevVis && prevVis.getBoundingClientRect().bottom > rect.top + 2;
      if (nextSameRow) endMr = -colGap;
      else if (prevSameRow) endMl = -colGap;
    }
    keyframes = [
      {
        opacity: 1,
        width: `${rect.width}px`,
        minWidth: '0px',
        paddingLeft: cs.paddingLeft,
        paddingRight: cs.paddingRight,
        borderLeftWidth: cs.borderLeftWidth,
        borderRightWidth: cs.borderRightWidth,
        marginLeft: `${ml}px`,
        marginRight: `${mr}px`,
        transform: 'scale(1)',
      },
      {
        opacity: 0,
        width: '0px',
        minWidth: '0px',
        paddingLeft: '0px',
        paddingRight: '0px',
        borderLeftWidth: '0px',
        borderRightWidth: '0px',
        marginLeft: `${endMl}px`,
        marginRight: `${endMr}px`,
        transform: 'scale(0.86)',
      },
    ];
  } else {
    const rowGap = isGapLayout ? (parseFloat(pcs.rowGap) || 0) : 0;
    const mt = parseFloat(cs.marginTop) || 0;
    const mb = parseFloat(cs.marginBottom) || 0;
    let endMt = 0;
    let endMb = 0;
    if (rowGap > 0) {
      if (nextVis) endMb = -rowGap;
      else if (prevVis) endMt = -rowGap;
    }
    keyframes = [
      {
        opacity: 1,
        height: `${rect.height}px`,
        minHeight: '0px',
        paddingTop: cs.paddingTop,
        paddingBottom: cs.paddingBottom,
        borderTopWidth: cs.borderTopWidth,
        borderBottomWidth: cs.borderBottomWidth,
        marginTop: `${mt}px`,
        marginBottom: `${mb}px`,
        transform: 'translate3d(0, 0, 0)',
      },
      {
        opacity: 0,
        height: '0px',
        minHeight: '0px',
        paddingTop: '0px',
        paddingBottom: '0px',
        borderTopWidth: '0px',
        borderBottomWidth: '0px',
        marginTop: `${endMt}px`,
        marginBottom: `${endMb}px`,
        transform: 'translate3d(0, -4px, 0)',
      },
    ];
  }

  let settled = false;
  const done = () => {
    if (settled) return;
    settled = true;
    finish();
  };
  const anim = el.animate(keyframes, {
    duration,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    fill: 'forwards',
  });
  anim.onfinish = done;
  anim.oncancel = done;
}

const floatCloseTimers = new WeakMap();

function showFloatingPanel(panel, positionFn = null) {
  const existing = floatCloseTimers.get(panel);
  if (existing != null) {
    window.clearTimeout(existing);
    floatCloseTimers.delete(panel);
  }
  panel.classList.remove('is-open');
  panel.hidden = false;
  if (typeof positionFn === 'function') positionFn();
  if (reducedMotion()) {
    panel.classList.add('is-open');
    return;
  }
  void panel.offsetWidth;
  window.requestAnimationFrame(() => {
    if (!panel.hidden && !floatCloseTimers.has(panel)) panel.classList.add('is-open');
  });
}

function hideFloatingPanel(panel, immediate = false) {
  const existing = floatCloseTimers.get(panel);
  if (existing != null) {
    window.clearTimeout(existing);
    floatCloseTimers.delete(panel);
  }
  panel.classList.remove('is-open');
  if (immediate || reducedMotion()) {
    panel.hidden = true;
    return;
  }
  floatCloseTimers.set(
    panel,
    window.setTimeout(() => {
      floatCloseTimers.delete(panel);
      if (!panel.classList.contains('is-open')) panel.hidden = true;
    }, 150)
  );
}

function positionFloating(trigger, panel, { align = 'start', gap = 6, edge = 12, matchWidth = false } = {}) {
  const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  const rect = trigger.getBoundingClientRect();
  if (matchWidth === 'min') {
    const maxW = Math.max(0, vw - edge * 2);
    panel.style.width = 'max-content';
    panel.style.minWidth = `${Math.max(0, Math.min(rect.width, maxW))}px`;
    panel.style.maxWidth = `${Math.min(360, maxW)}px`;
  } else if (matchWidth) {
    const maxW = Math.max(0, vw - edge * 2);
    panel.style.width = `${Math.max(0, Math.min(rect.width, maxW))}px`;
  }
  const panelRect = panel.getBoundingClientRect();
  const below = Math.max(0, vh - rect.bottom - edge);
  const above = Math.max(0, rect.top - edge);
  const openAbove = below < panelRect.height + gap && above > below;
  panel.dataset.placement = openAbove ? 'top' : 'bottom';

  let left = align === 'end' ? rect.right - panelRect.width : rect.left;
  if (align === 'center') left = rect.left + (rect.width - panelRect.width) / 2;
  const maxLeft = Math.max(edge, vw - panelRect.width - edge);
  left = Math.max(edge, Math.min(left, maxLeft));

  const maxTop = Math.max(edge, vh - panelRect.height - edge);
  const top = openAbove
    ? Math.max(edge, rect.top - panelRect.height - gap)
    : Math.min(maxTop, rect.bottom + gap);

  panel.style.left = `${Math.round(left)}px`;
  panel.style.top = `${Math.round(Math.max(edge, top))}px`;
}

/* Floating layer coordinator (Listbox / Dropdown / Popover) for clean Escape & modal closing */
const floatingControllers = [];
const floatingTriggers = new WeakMap();

function registerFloatingPanel(panel, trigger) {
  floatingTriggers.set(panel, trigger);
}

function getFloatingTrigger(element) {
  const panel = element?.closest?.('.kiln-dropdown__menu, .kiln-popover__panel, .kiln-popconfirm, .kiln-date-range__panel, .kiln-date-picker__panel');
  return floatingTriggers.get(panel) || element;
}

function registerFloatingController(controller) {
  floatingControllers.push(controller);
}

function closeTopFloating(restoreFocus = true) {
  for (let i = floatingControllers.length - 1; i >= 0; i -= 1) {
    if (floatingControllers[i].isOpen()) {
      floatingControllers[i].close(restoreFocus);
      return true;
    }
  }
  return false;
}

function closeAllFloating() {
  floatingControllers.forEach((ctrl) => {
    if (ctrl.isOpen()) ctrl.close(false);
  });
}

/* Module mount & cleanup lifecycle */
const mountHandlers = [];
const cleanupHandlers = [];

function registerModule(fn) {
  mountHandlers.push(fn);
}

function registerCleanup(fn) {
  cleanupHandlers.push(fn);
}

function destroyScope(root = null) {
  const scope = root && typeof Element !== 'undefined' && root instanceof Element ? root : null;
  hostAdapter.destroy?.(scope);
  cleanupHandlers.forEach((fn) => {
    try {
      fn(scope);
    } catch (err) {
      console.error('[KilnUI] Cleanup error:', err);
    }
  });
}

function initAll(root = document) {
  destroyScope(null);
  const scope =
    root && ((typeof Element !== 'undefined' && root instanceof Element) || (typeof Document !== 'undefined' && root instanceof Document))
      ? root
      : document;
  hostAdapter.mount?.(scope);
  mountHandlers.forEach((fn) => {
    try {
      fn(scope);
    } catch (err) {
      console.error('[KilnUI] Module init error:', err);
    }
  });
  syncPortalTheme();
}

function rafThrottle(fn) {
  let frame = 0;
  return () => {
    if (typeof window.requestAnimationFrame !== 'function') {
      fn();
      return;
    }
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      fn();
    });
  };
}

// Track resize work independently of event handlers on the controls themselves.
// Re-observe existing controls after a detach/attach cycle without rebinding them.
const resizeBindings = new Map();
const resizeMounts = new WeakMap();
function watchSize(element, measure) {
  const mount = () => {
    if (resizeBindings.has(element) || typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    resizeBindings.set(element, observer);
  };
  resizeMounts.set(element, mount);
  mount();
}
registerCleanup((scope) => {
  for (const [element, observer] of resizeBindings) {
    if (!element.isConnected || scope?.contains(element)) {
      observer.disconnect();
      resizeBindings.delete(element);
    }
  }
});
