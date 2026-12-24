/* Core namespace, config, safe sprite resolver, portal theme sync, floating coordinator & lifecycle */
const defaultI18n = {
  toastRegionLabel: '消息通知',
  previewLabel: '图片预览',
  previousImage: '上一张',
  nextImage: '下一张',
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
  meterLow: '偏短',
  meterOver: '超出上限，可能被截断',
  meterWarn: '接近上限',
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
  wpMediaUnavailable: '媒体库未加载，请检查此页的媒体资源。',
  wpMediaModalTitle: '选择媒体文件',
  wpMediaButtonText: '使用所选图片',
};

const hostAdapter = window.KilnUIHost || {};
const rootConfigs = new WeakMap();
const overlayOwners = new WeakMap();

function sourceRoot(element) {
  const owner = element?.closest?.('.kiln-admin, .kiln-modal, .kiln-drawer, .kiln-lightbox');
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
  i18n: { ...defaultI18n },
};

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
  return getI18n(source)[key] ?? defaultI18n[key] ?? '';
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
  const rect = trigger.getBoundingClientRect();
  if (matchWidth) {
    panel.style.width = `${rect.width}px`;
  }
  const panelRect = panel.getBoundingClientRect();
  const below = Math.max(0, window.innerHeight - rect.bottom - edge);
  const above = Math.max(0, rect.top - edge);
  const openAbove = below < Math.min(260, panelRect.height + gap) && above > below;
  panel.dataset.placement = openAbove ? 'top' : 'bottom';

  let left = align === 'end' ? rect.right - panelRect.width : rect.left;
  if (align === 'center') left = rect.left + (rect.width - panelRect.width) / 2;
  left = Math.max(edge, Math.min(left, window.innerWidth - panelRect.width - edge));

  const top = openAbove
    ? Math.max(edge, rect.top - panelRect.height - gap)
    : Math.min(window.innerHeight - panelRect.height - edge, rect.bottom + gap);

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
  const panel = element?.closest?.('.kiln-dropdown__menu, .kiln-popover__panel, .kiln-date-range__panel');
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
    if (resizeBindings.has(element)) return;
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
