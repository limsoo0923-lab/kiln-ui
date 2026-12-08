/* Core namespace, config, safe sprite resolver, portal theme sync, floating coordinator & lifecycle */
const defaultI18n = {
  toastRegionLabel: '消息通知',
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
};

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

function resolveSpriteUrl() {
  if (config.spriteUrl) return config.spriteUrl;
  if (window.KilnUI && typeof window.KilnUI.spriteUrl === 'string' && window.KilnUI.spriteUrl) {
    return window.KilnUI.spriteUrl;
  }
  if (window.KilnAdmin && typeof window.KilnAdmin.iconSpriteUrl === 'string' && window.KilnAdmin.iconSpriteUrl) {
    return window.KilnAdmin.iconSpriteUrl;
  }
  try {
    if (document.currentScript && document.currentScript.src) {
      return new URL('../icons/kiln-ui.svg', document.currentScript.src).href;
    }
    const scripts = document.querySelectorAll('script[src]');
    for (let i = scripts.length - 1; i >= 0; i -= 1) {
      const src = scripts[i].src || '';
      if (/kiln-ui(\.min)?\.js(\?|$|#)/.test(src)) {
        return new URL('../icons/kiln-ui.svg', src).href;
      }
    }
  } catch {
    // Fallback below.
  }
  return './dist/icons/kiln-ui.svg';
}

config.spriteUrl = resolveSpriteUrl();

function t(key) {
  return config.i18n[key] ?? defaultI18n[key] ?? '';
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

function createIconSvg(symbol, className = 'kiln-icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  if (className) svg.setAttribute('class', className);
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  use.setAttribute('href', `${resolveSpriteUrl()}#${symbol}`);
  svg.appendChild(use);
  return svg;
}

function iconMarkup(symbol, className = 'kiln-icon') {
  if (!symbol) return '';
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="${resolveSpriteUrl()}#${symbol}"></use></svg>`;
}

let sharedPortal = null;
function syncPortalTheme(sourceEl = null) {
  if (!sharedPortal || !sharedPortal.isConnected || typeof window.getComputedStyle !== 'function') return;
  const host = sourceEl?.closest?.('.kiln-admin') || document.querySelector('.kiln-admin');
  if (!host) return;
  const computed = window.getComputedStyle(host);
  THEME_SYNC_VARS.forEach((prop) => {
    const val = computed.getPropertyValue(prop).trim();
    if (val) sharedPortal.style.setProperty(prop, val);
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
  const panel = element?.closest?.('.kiln-dropdown__menu, .kiln-popover__panel');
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
  mountHandlers.forEach((fn) => {
    try {
      fn(scope);
    } catch (err) {
      console.error('[KilnUI] Module init error:', err);
    }
  });
  syncPortalTheme();
}
