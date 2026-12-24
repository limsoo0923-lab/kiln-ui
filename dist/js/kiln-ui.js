/*! Kiln UI v2.0.0 | Web and WordPress Admin UI */
(function (window, document) {
  'use strict';
  const KILN_BUILD = 'b1514f547ee6be8f626a560b35930016b3d6af5c60aebc83d21b3955979f52b5';
  if (window.KilnUI?.__kilnLoaded) {
    if (window.KilnUI.buildId !== KILN_BUILD) console.error('[KilnUI] Conflicting build', document.currentScript?.src, window.KilnUI.version);
    return;
  }
  const KILN_UI_VERSION = "2.0.0";

  /* === 00-core.js === */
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
  /* === 01-toast.js === */
  /* Option A: Dark Ink Floating Toast Notification System */
  const toastApi = (() => {
    const queue = [];
    let active = null;
    let exiting = false;
    let serial = 0;
    let region = null;

    const solidIcons = {
      success: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm4.2 8.2-4.8 4.8a1 1 0 0 1-1.4 0l-2.2-2.2a1 1 0 1 1 1.4-1.4l1.5 1.5 4.1-4.1a1 1 0 1 1 1.4 1.4Z"/></svg>',
      warning: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9a1 1 0 0 1 1 1v3.5a1 1 0 1 1-2 0V10a1 1 0 0 1 1-1Zm0 8.5a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z"/></svg>',
      error: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 14a1 1 0 1 1-2 0v-1a1 1 0 1 1 2 0Zm0-4a1 1 0 1 1-2 0V8a1 1 0 1 1 2 0Z"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 14a1 1 0 1 1-2 0v-4a1 1 0 1 1 2 0Zm-1-6.5a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z"/></svg>',
      loading: '<svg class="kiln-toast__spinner" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.16" stroke-width="2.2"/><path d="M12 3a9 9 0 0 1 8.485 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M20.485 9a9 9 0 0 1-.82 7.5" stroke="currentColor" stroke-opacity="0.35" stroke-width="2.2" stroke-linecap="round"/></svg>',
    };

    function applyPosition(root = null) {
      if (!region) return;
      region.dataset.position = sourceConfig(active?.root || root).toastPosition === 'bottom-right' ? 'bottom-right' : 'top';
    }

    function getRegion() {
      if (region && region.isConnected) {
        applyPosition();
        return region;
      }
      region = document.createElement('div');
      region.className = 'kiln-portal kiln-toast-region';
      region.setAttribute('aria-label', t('toastRegionLabel'));
      applyPosition();
      document.body.appendChild(region);
      return region;
    }

    function normalizeType(type) {
      return ['success', 'error', 'warning', 'info', 'loading'].includes(type) ? type : 'info';
    }

    function normalizeDuration(type, duration) {
      if (type === 'loading') return 0;
      if (typeof duration === 'number') return duration;
      return type === 'success' || type === 'info' ? 2800 : 5200;
    }

    function clearTimer(item) {
      if (!item) return;
      window.clearTimeout(item.timer);
      item.timer = null;
      item.timerStartedAt = 0;
    }

    function pauseTimer(item) {
      if (!item || item.paused || item.exiting || item.duration <= 0) return;
      if (item.timer) {
        const elapsed = item.timerStartedAt ? Math.max(0, Date.now() - item.timerStartedAt) : 0;
        const base = item.remaining ?? item.duration;
        item.remaining = Math.max(0, base - elapsed);
        clearTimer(item);
      }
      item.paused = true;
      item.element?.classList.add('is-paused');
    }

    function scheduleDismiss(item) {
      clearTimer(item);
      if (!item || item !== active || item.exiting || item.duration <= 0) return;
      if (item.hovered || item.focused) {
        item.paused = true;
        item.element?.classList.add('is-paused');
        return;
      }
      item.paused = false;
      item.element?.classList.remove('is-paused');
      const delay = Math.min(item.duration, Math.max(400, item.remaining ?? item.duration));
      item.timerStartedAt = Date.now();
      item.timer = window.setTimeout(() => remove(item), delay);
    }

    function resumeTimer(item) {
      if (!item || item !== active || item.exiting || item.duration <= 0) return;
      if (item.hovered || item.focused) return;
      item.paused = false;
      scheduleDismiss(item);
    }

    function showNext() {
      if (active || exiting || !queue.length) return;
      active = queue.shift();
      active.exiting = false;
      const target = getRegion();
      syncPortalTheme(active.root, target);
      target.setAttribute('aria-label', t('toastRegionLabel', active.root));
      target.appendChild(active.element);
      void active.element.offsetWidth;
      window.requestAnimationFrame(() => {
        if (active?.element && !active.exiting) active.element.classList.add('is-visible');
      });
      scheduleDismiss(active);
    }

    function remove(item, immediate = false) {
      if (!item?.element) return;
      clearTimer(item);
      window.clearTimeout(item.transitionTimer);
      window.clearTimeout(item.exitTimer);
      item.exiting = true;
      item.element.classList.remove('is-visible');
      if (active === item) {
        active = null;
        exiting = !immediate;
      }
      if (immediate || reducedMotion()) {
        item.element.remove();
        exiting = false;
        showNext();
        return;
      }
      item.exitTimer = window.setTimeout(() => {
        item.element.remove();
        exiting = false;
        showNext();
      }, 180);
    }

    function applyState(item, options, visible = false) {
      const type = normalizeType(options.type);
      const hasMessage = Boolean(options.message);
      item.type = type;
      item.duration = normalizeDuration(type, options.duration);
      item.remaining = item.duration;
      item.element.className = `kiln-toast kiln-toast--${type}${hasMessage ? '' : ' is-single'}${visible ? ' is-visible' : ''}${item.paused ? ' is-paused' : ''}`;
      item.element.setAttribute('role', type === 'error' ? 'alert' : 'status');
      item.element.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
      item.element.setAttribute('aria-atomic', 'true');
      item.element.querySelector('.kiln-toast__icon').innerHTML = solidIcons[type] || '';
      const titleEl = item.element.querySelector('.kiln-toast__title');
      const msgEl = item.element.querySelector('.kiln-toast__message');
      const actionEl = item.element.querySelector('.kiln-toast__action');
      const progEl = item.element.querySelector('.kiln-toast__progress');
      titleEl.textContent = options.title || '';
      msgEl.textContent = options.message || '';
      msgEl.hidden = !hasMessage;
      item.action = options.action && typeof options.action === 'object' && options.action.label ? options.action : null;
      if (actionEl) {
        if (item.action) {
          actionEl.textContent = String(item.action.label);
          actionEl.hidden = false;
        } else {
          actionEl.textContent = '';
          actionEl.hidden = true;
        }
      }
      if (progEl) {
        const showProgress = type === 'loading' || item.duration > 0;
        progEl.hidden = !showProgress;
        progEl.style.animation = 'none';
        if (item.duration > 0) {
          progEl.style.setProperty('--kiln-toast-duration', `${item.duration}ms`);
        } else {
          progEl.style.removeProperty('--kiln-toast-duration');
        }
        if (showProgress) {
          void progEl.offsetWidth;
          progEl.style.removeProperty('animation');
        }
      }
    }

    function createItem(options) {
      const el = document.createElement('div');
      el.innerHTML = `<span class="kiln-toast__icon"></span><div class="kiln-toast__content"><strong class="kiln-toast__title"></strong><span class="kiln-toast__message"></span></div><button type="button" class="kiln-toast__action" hidden></button><button type="button" class="kiln-toast__close" aria-label="${t('closeNotification', options.root)}">${iconMarkup('x', 'kiln-icon kiln-icon--sm', options.root)}</button><span class="kiln-toast__progress" aria-hidden="true"></span>`;
      const item = {
        root: options.root,
        id: options.id || `kiln-toast-${++serial}`,
        type: normalizeType(options.type),
        duration: 0,
        remaining: 0,
        timer: null,
        timerStartedAt: 0,
        transitionTimer: null,
        exitTimer: null,
        hovered: false,
        focused: false,
        paused: false,
        exiting: false,
        action: null,
        element: el,
      };
      applyState(item, options, false);
      el.querySelector('.kiln-toast__action').addEventListener('click', () => {
        const act = item.action;
        if (!act) return;
        if (typeof act.onClick === 'function') act.onClick(item);
        if (act.dismiss !== false) remove(item);
      });
      el.querySelector('.kiln-toast__close').addEventListener('click', () => remove(item));
      el.addEventListener('pointerenter', () => { item.hovered = true; pauseTimer(item); });
      el.addEventListener('pointerleave', () => { item.hovered = false; resumeTimer(item); });
      el.addEventListener('focusin', () => { item.focused = true; pauseTimer(item); });
      el.addEventListener('focusout', (event) => {
        if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) return;
        item.focused = false;
        resumeTimer(item);
      });
      return item;
    }

    function show(options = {}) {
      if (!options.title && !options.message) return null;
      options = { ...options, root: feedbackRoot(options.root) };
      if (options.id && active?.id === options.id) {
        return update(options.id, options);
      }
      const nextType = normalizeType(options.type);
      const preemptLoading = Boolean(active && active.type === 'loading' && active.duration === 0 && nextType !== 'loading');
      const duplicate = queue.find((item) => item.id === options.id);
      if (duplicate) {
        applyState(duplicate, options, false);
        if (preemptLoading) {
          queue.splice(queue.indexOf(duplicate), 1);
          queue.unshift(duplicate);
          remove(active, true);
        }
        return duplicate;
      }
      const item = createItem(options);
      if (preemptLoading) {
        queue.unshift(item);
        remove(active, true);
      } else {
        queue.push(item);
        showNext();
      }
      return item;
    }

    function update(id, options = {}) {
      const item = active?.id === id ? active : queue.find((q) => q.id === id);
      if (!item) return show({ ...options, id });
      const commit = () => {
        applyState(item, options, active === item);
        scheduleDismiss(item);
      };
      if (active !== item || reducedMotion()) {
        commit();
        return item;
      }
      window.clearTimeout(item.transitionTimer);
      item.element.classList.add('is-updating');
      item.transitionTimer = window.setTimeout(() => {
        commit();
        window.requestAnimationFrame(() => item.element.classList.remove('is-updating'));
      }, 110);
      return item;
    }

    function dismiss(id) {
      if (!id) {
        if (active) remove(active);
        return;
      }
      const item = active?.id === id ? active : queue.find((q) => q.id === id);
      if (item === active) remove(item);
      else if (item) queue.splice(queue.indexOf(item), 1);
    }

    function clear() {
      queue.length = 0;
      if (active) remove(active, true);
    }

    registerCleanup((scope) => {
      const stale = (item) => item?.root && (!item.root.isConnected || scope?.contains(item.root));
      for (let i = queue.length - 1; i >= 0; i--) {
        if (stale(queue[i])) queue.splice(i, 1);
      }
      if (stale(active)) remove(active, true);
    });

    registerModule((scope) => {
      queryAllWithSelf(scope, '[data-kiln-toast-on-load]').forEach((marker) => {
        const type = marker.dataset.kilnToastOnLoad || 'info';
        show({
          root: sourceRoot(marker),
          type,
          title: marker.dataset.toastTitle || marker.textContent?.trim() || '',
          message: marker.dataset.toastMessage || '',
        });
        marker.remove();
      });
    });

    return { show, update, dismiss, clear, syncPosition: applyPosition };
  })();
  /* === 02-modal.js === */
  /* Unified Modal, Drawer & Promise-based Confirm Engine */
  const overlayEngine = (() => {
    const modalStack = [];
    const origins = new Map();
    let activeModal = null;
    let pendingConfirm = null;
    let pendingPrompt = null;
    let backgroundInertState = null;
    let backdropPress = null;
    let listenersBound = false;

    const focusableSelector =
      'a[href], button, input, select, textarea, summary, [tabindex]';

    function canFocus(element) {
      return element instanceof HTMLElement && element.isConnected &&
        !element.matches(':disabled, [aria-disabled="true"]') &&
        !element.closest('[hidden], [inert], [aria-hidden="true"]') &&
        (typeof element.getClientRects !== 'function' || element.getClientRects().length > 0);
    }

    function getFocusable(modal) {
      return [...modal.querySelectorAll(focusableSelector)].filter((element) => element.tabIndex >= 0 && canFocus(element));
    }

    function getDialog(modal) {
      return modal.querySelector('.kiln-modal__dialog, .kiln-drawer__panel, [role="dialog"], [role="alertdialog"]') || modal;
    }

    function focusDialog(modal) {
      const cancel = modal.querySelector('[data-confirm-cancel]');
      const explicit = modal.querySelector('[data-kiln-initial-focus], [data-modal-initial-focus]');
      const firstInput = [...modal.querySelectorAll('input:not([type="hidden"]):not([readonly]), select, textarea:not([readonly])')]
        .find((element) => element.tabIndex >= 0 && canFocus(element));
      const target = [cancel, explicit, firstInput, getFocusable(modal)[0]].find(canFocus);
      const dialog = getDialog(modal);
      if (!target && !dialog.hasAttribute('tabindex')) dialog.tabIndex = -1;
      (target || dialog).focus({ preventScroll: true });
    }

    function findModal(id) {
      if (!id) return null;
      if (id instanceof Element) return id;
      return document.getElementById(id);
    }

    function applyBackgroundInert(portal) {
      if (backgroundInertState) return;
      const candidates = [hostAdapter.background?.(), ...document.querySelectorAll('.kiln-admin')];
      const targets = [...new Set(candidates.filter((node) => node && !node.contains(portal) && !portal.contains(node)))];
      backgroundInertState = targets.map((node) => [node, node.hasAttribute('inert')]);
      targets.forEach((node) => node.setAttribute('inert', ''));
    }

    function restoreBackgroundInert() {
      if (!backgroundInertState) return;
      backgroundInertState.forEach(([node, hadInert]) => {
        if (!hadInert) node.removeAttribute('inert');
      });
      backgroundInertState = null;
    }

    function ensureConfirmDialog() {
      let dialog = findModal('kiln-confirm-dialog') || findModal('kiln-confirm-action');
      if (dialog) return dialog;
      dialog = document.createElement('div');
      dialog.id = 'kiln-confirm-dialog';
      dialog.className = 'kiln-modal kiln-modal--sm kiln-confirm';
      dialog.setAttribute('data-kiln-modal', '');
      dialog.setAttribute('aria-hidden', 'true');
      dialog.setAttribute('inert', '');
      dialog.innerHTML = `
        <div class="kiln-modal__dialog" role="alertdialog" aria-modal="true" aria-labelledby="kiln-confirm-title" aria-describedby="kiln-confirm-body kiln-confirm-description">
          <button type="button" class="kiln-modal__close kiln-confirm__close" data-kiln-modal-close data-confirm-close aria-label="${t('closeDialog')}">${iconMarkup('x')}</button>
          <div class="kiln-modal__body kiln-confirm__content">
            <div class="kiln-confirm__title-row">
              <span class="kiln-confirm__icon" data-confirm-icon hidden>${iconMarkup('triangle-alert')}</span>
              <h2 class="kiln-modal__title kiln-confirm__title" id="kiln-confirm-title" data-confirm-title></h2>
            </div>
            <div class="kiln-confirm__copy">
              <div class="kiln-confirm__body" id="kiln-confirm-body" data-confirm-body></div>
              <p class="kiln-confirm__description" id="kiln-confirm-description" data-confirm-description hidden></p>
              <ul class="kiln-confirm__details" data-confirm-details hidden></ul>
              <label class="kiln-field kiln-confirm__verification" data-confirm-verification hidden>
                <span class="kiln-label" data-confirm-verification-label></span>
                <input class="kiln-input" type="text" autocomplete="off" spellcheck="false">
              </label>
            </div>
          </div>
          <footer class="kiln-modal__foot kiln-confirm__actions">
            <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-modal-close data-confirm-cancel></button>
            <button type="button" class="kiln-btn" data-confirm-submit></button>
          </footer>
        </div>`;
      getPortal().appendChild(dialog);
      return dialog;
    }

    function ensurePromptDialog() {
      let dialog = findModal('kiln-prompt-dialog');
      if (dialog) return dialog;
      dialog = document.createElement('div');
      dialog.id = 'kiln-prompt-dialog';
      dialog.className = 'kiln-modal kiln-modal--sm kiln-confirm kiln-prompt';
      dialog.setAttribute('data-kiln-modal', '');
      dialog.setAttribute('aria-hidden', 'true');
      dialog.setAttribute('inert', '');
      dialog.innerHTML = `
        <div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="kiln-prompt-title" aria-describedby="kiln-prompt-desc">
          <button type="button" class="kiln-modal__close kiln-confirm__close" data-kiln-modal-close aria-label="${t('closeDialog')}">${iconMarkup('x')}</button>
          <form class="kiln-prompt__form" data-prompt-form novalidate>
            <div class="kiln-modal__body kiln-confirm__content">
              <div class="kiln-confirm__title-row">
                <span class="kiln-confirm__icon" data-prompt-icon hidden>${iconMarkup('pencil')}</span>
                <h2 class="kiln-modal__title kiln-confirm__title" id="kiln-prompt-title" data-prompt-title></h2>
              </div>
              <div class="kiln-confirm__copy">
                <p class="kiln-confirm__description" id="kiln-prompt-desc" data-prompt-desc hidden></p>
                <label class="kiln-field kiln-prompt__field">
                  <span class="kiln-label" data-prompt-label hidden></span>
                  <input class="kiln-input" type="text" data-prompt-input data-kiln-initial-focus autocomplete="off">
                  <span class="kiln-error" data-prompt-error hidden></span>
                </label>
              </div>
            </div>
            <footer class="kiln-modal__foot kiln-confirm__actions">
              <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-modal-close data-prompt-cancel></button>
              <button type="submit" class="kiln-btn kiln-btn--primary" data-prompt-submit></button>
            </footer>
          </form>
        </div>`;
      const form = dialog.querySelector('[data-prompt-form]');
      const input = dialog.querySelector('[data-prompt-input]');
      const errorEl = dialog.querySelector('[data-prompt-error]');
      input?.addEventListener('input', () => {
        if (errorEl) errorEl.hidden = true;
        input.removeAttribute('aria-invalid');
      });
      form?.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!pendingPrompt || pendingPrompt.modal !== activeModal || isBusy(activeModal)) return;
        const val = input.value;
        if (typeof pendingPrompt.validate === 'function') {
          const result = pendingPrompt.validate(val);
          if (typeof result === 'string' && result.trim()) {
            errorEl.textContent = result;
            errorEl.hidden = false;
            input.setAttribute('aria-invalid', 'true');
            input.focus();
            return;
          }
          if (result === false) {
            input.setAttribute('aria-invalid', 'true');
            input.focus();
            return;
          }
        }
        const resolve = pendingPrompt.resolve;
        pendingPrompt = null;
        close();
        if (typeof resolve === 'function') resolve(val);
      });
      getPortal().appendChild(dialog);
      return dialog;
    }

    let savedBodyPaddingRight = null;

    function lockScroll() {
      if (document.documentElement.classList.contains('kiln-modal-open')) return;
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

    function unlockScroll() {
      document.body.classList.remove('kiln-modal-open');
      document.documentElement.classList.remove('kiln-modal-open');
      document.documentElement.style?.removeProperty('--kiln-scrollbar-compensation');
      if (savedBodyPaddingRight !== null) {
        document.body.style.paddingRight = savedBodyPaddingRight;
        savedBodyPaddingRight = null;
      }
    }

    function open(target, trigger = null, source = null) {
      const modal = findModal(target);
      if (!modal || modalStack.some((frame) => frame.modal === modal)) return;
      const parent = modalStack.at(-1);
      const focused = getFloatingTrigger(trigger || document.activeElement);
      const savedTrigger = focused instanceof HTMLElement ? focused : null;
      const themeSource = source || savedTrigger?.closest('.kiln-admin') || parent?.themeSource || modal.closest('.kiln-admin') || origins.get(modal)?.parentElement?.closest('.kiln-admin');
      closeAllFloating();
      const portal = getPortal(themeSource);
      if (!portal.contains(modal)) {
        if (modal.parentNode) {
          const anchor = document.createComment('kiln-overlay');
          modal.before(anchor);
          origins.set(modal, anchor);
        }
        portal.appendChild(modal);
        void modal.offsetWidth;
      }

      applyBackgroundInert(portal);
      if (activeModal && activeModal !== modal) {
        activeModal.classList?.add('is-stacked-parent');
        activeModal.setAttribute('aria-hidden', 'true');
        activeModal.setAttribute('inert', '');
      }

      activeModal = modal;
      if (themeSource) overlayOwners.set(modal, themeSource);
      modalStack.push({ modal, trigger: savedTrigger, themeSource, lastFocus: null });
      modal.removeAttribute('inert');
      void modal.offsetWidth;
      modal.setAttribute('aria-hidden', 'false');
      lockScroll();
      modal.dispatchEvent(new CustomEvent('kiln:modal-open', { bubbles: true }));

      window.requestAnimationFrame(() => {
        if (activeModal === modal) focusDialog(modal);
      });
    }

    function close() {
      if (!activeModal) return;
      closeAllFloating();
      const closing = activeModal;
      const frame = modalStack.pop();
      const trigger = frame?.trigger || null;

      if (pendingConfirm?.modal === closing) {
        const resolve = pendingConfirm.resolve;
        pendingConfirm = null;
        if (typeof resolve === 'function') resolve(false);
      }
      if (pendingPrompt?.modal === closing) {
        const resolve = pendingPrompt.resolve;
        pendingPrompt = null;
        if (typeof resolve === 'function') resolve(null);
      }

      closing.dispatchEvent(new CustomEvent('kiln:modal-close', { bubbles: true }));
      closing.setAttribute('aria-hidden', 'true');
      closing.setAttribute('inert', '');

      overlayOwners.delete(closing);
      const parent = modalStack.at(-1);
      activeModal = parent?.modal || null;
      if (activeModal) {
        activeModal.classList?.remove('is-stacked-parent');
        activeModal.removeAttribute('inert');
        activeModal.setAttribute('aria-hidden', 'false');
        syncPortalTheme(parent.themeSource);
      } else {
        restoreBackgroundInert();
        unlockScroll();
      }

      if (canFocus(trigger) && (!activeModal || activeModal.contains(trigger))) {
        trigger.focus({ preventScroll: true });
      } else if (activeModal) {
        if (canFocus(parent.lastFocus)) {
          parent.lastFocus.focus({ preventScroll: true });
        } else {
          focusDialog(activeModal);
        }
      } else if (frame?.themeSource?.isConnected) {
        getFocusable(frame.themeSource)[0]?.focus({ preventScroll: true });
      }
    }

    function isBusy(modal) {
      return modal.matches('[aria-busy="true"]') || getDialog(modal).matches('[aria-busy="true"]');
    }

    function requestClose(trigger = null, reason = 'api') {
      if (!activeModal || isBusy(activeModal)) return;
      const modalToClose = activeModal;
      const beforeClose = new CustomEvent('kiln:modal-before-close', {
        bubbles: true,
        cancelable: true,
        detail: { reason, trigger },
      });
      if (!modalToClose.dispatchEvent(beforeClose) || activeModal !== modalToClose) return;
      const isConfirm = modalToClose.id === 'kiln-confirm-dialog' || modalToClose.id === 'kiln-confirm-action' || modalToClose.id === 'kiln-prompt-dialog';
      const dirtyForms = isConfirm
        ? []
        : [...modalToClose.querySelectorAll('form')].filter((form) => form.dataset.dirty === 'true');

      if (dirtyForms.length === 0) {
        close();
        return;
      }

      const returnFocus = trigger || modalStack.at(-1).lastFocus;
      confirm({
        title: t('unsavedModalTitle'),
        body: t('unsavedModalBody'),
        confirmLabel: t('unsavedModalConfirm'),
        cancelLabel: t('unsavedModalCancel'),
      }, returnFocus, { keepEditing: true }).then((confirmed) => {
        if (!confirmed || activeModal !== modalToClose || isBusy(modalToClose)) return;
        dirtyForms.forEach((form) => form.dispatchEvent(new CustomEvent('kiln:modal-discard')));
        close();
      });
    }

    function confirm(options = {}, trigger = null, { keepEditing = false } = {}) {
      if (pendingConfirm) return Promise.resolve(false);
      options = { ...options, root: options.root || sourceRoot(trigger) || modalStack.at(-1)?.themeSource || feedbackRoot() };
      return new Promise((resolve) => {
        const modal = ensureConfirmDialog();
        const titleEl = modal.querySelector('[data-confirm-title]');
        const descEl = modal.querySelector('[data-confirm-description]');
        const bodyEl = modal.querySelector('[data-confirm-body]');
        const iconEl = modal.querySelector('[data-confirm-icon]');
        const submitBtn = modal.querySelector('[data-confirm-submit]');
        const cancelBtn = modal.querySelector('[data-confirm-cancel]');
        const closeBtn = modal.querySelector('[data-confirm-close]');
        const danger = options.danger === true;
        const warning = options.warning === true || keepEditing;
        const details = modal.querySelector('[data-confirm-details]');
        const verification = modal.querySelector('[data-confirm-verification]');
        const verificationInput = verification?.querySelector('input');
        const verificationCode = options.verification?.code;

        if (options.verification && (!verificationInput || !verificationCode)) {
          resolve(false);
          return;
        }

        const tone = danger ? 'danger' : (warning ? 'warning' : 'default');
        modal.setAttribute('data-confirm-tone', tone);
        if (titleEl) titleEl.textContent = options.title || t('confirmDefaultTitle', options.root);
        if (descEl) {
          descEl.textContent = options.description || '';
          descEl.hidden = !options.description;
        }
        if (bodyEl) {
          const rawBody = options.body === undefined ? t('confirmDefaultBody', options.root) : String(options.body || '');
          const paragraphs = rawBody.split(/\r?\n\s*\r?\n/).map((part) => part.trim()).filter(Boolean);
          bodyEl.replaceChildren(...paragraphs.map((text) => {
            const p = document.createElement('p');
            p.className = 'kiln-confirm__paragraph';
            p.textContent = text;
            return p;
          }));
          bodyEl.hidden = !paragraphs.length;
        }
        if (details) {
          details.replaceChildren(...(options.details || []).map((item) => {
            const row = document.createElement('li');
            row.textContent = item;
            return row;
          }));
          details.hidden = !details.childElementCount;
        }
        if (verification && verificationInput) {
          verification.hidden = !verificationCode;
          verification.querySelector('[data-confirm-verification-label]').textContent = options.verification?.label || verificationCode || '';
          verificationInput.value = '';
          verificationInput.oninput = verificationCode ? () => {
            if (submitBtn) submitBtn.disabled = verificationInput.value.trim() !== verificationCode;
          } : null;
        }
        if (iconEl) {
          const customIcon = typeof options.icon === 'string' ? options.icon.trim() : '';
          const iconName = (options.icon === false || options.icon === null)
            ? ''
            : (customIcon || ((danger || warning) ? 'triangle-alert' : ''));
          const showIcon = Boolean(iconName);
          iconEl.hidden = !showIcon;
          iconEl.classList.toggle('is-danger', danger);
          iconEl.classList.toggle('is-warning', !danger && warning);
          if (showIcon) {
            const spriteUrl = typeof resolveSpriteUrl === 'function'
              ? resolveSpriteUrl(options.root)
              : './dist/icons/kiln-ui.svg';
            iconEl.querySelector('use')?.setAttribute('href', `${spriteUrl}#${iconName}`);
          }
        }
        if (closeBtn) closeBtn.hidden = keepEditing;
        if (cancelBtn) {
          cancelBtn.textContent = options.cancelLabel || t('cancelLabel', options.root);
          cancelBtn.classList.toggle('kiln-btn--primary', keepEditing);
          cancelBtn.classList.toggle('kiln-btn--secondary', !keepEditing);
        }
        if (submitBtn) {
          submitBtn.disabled = Boolean(verificationCode);
          submitBtn.textContent = options.confirmLabel || t('confirmLabel', options.root);
          submitBtn.classList.toggle('kiln-btn--danger-solid', danger);
          submitBtn.classList.toggle('kiln-btn--primary', !danger && !keepEditing);
          submitBtn.classList.toggle('kiln-btn--ghost', keepEditing);
        }
        if (cancelBtn && submitBtn && cancelBtn.parentElement && cancelBtn.parentElement === submitBtn.parentElement) {
          const btnParent = cancelBtn.parentElement;
          if (keepEditing) {
            btnParent.insertBefore(cancelBtn, submitBtn.nextSibling || null);
          } else {
            btnParent.insertBefore(submitBtn, cancelBtn.nextSibling || null);
          }
        }

        pendingConfirm = { modal, resolve, verificationInput, verificationCode };
        open(modal, trigger, options.root);
      });
    }

    function prompt(options = {}, trigger = null) {
      if (pendingPrompt || pendingConfirm) return Promise.resolve(null);
      options = { ...options, root: options.root || sourceRoot(trigger) || modalStack.at(-1)?.themeSource || feedbackRoot() };
      return new Promise((resolve) => {
        const modal = ensurePromptDialog();
        const titleEl = modal.querySelector('[data-prompt-title]');
        const descEl = modal.querySelector('[data-prompt-desc]');
        const labelEl = modal.querySelector('[data-prompt-label]');
        const inputEl = modal.querySelector('[data-prompt-input]');
        const errorEl = modal.querySelector('[data-prompt-error]');
        const iconEl = modal.querySelector('[data-prompt-icon]');
        const cancelBtn = modal.querySelector('[data-prompt-cancel]');
        const submitBtn = modal.querySelector('[data-prompt-submit]');

        if (titleEl) titleEl.textContent = options.title || t('confirmDefaultTitle', options.root);
        if (descEl) {
          descEl.textContent = options.description || '';
          descEl.hidden = !options.description;
        }
        if (labelEl) {
          labelEl.textContent = options.label || '';
          labelEl.hidden = !options.label;
        }
        if (inputEl) {
          inputEl.type = options.inputType || 'text';
          inputEl.placeholder = options.placeholder || '';
          inputEl.value = options.defaultValue ?? '';
          inputEl.removeAttribute('aria-invalid');
        }
        if (errorEl) {
          errorEl.textContent = '';
          errorEl.hidden = true;
        }
        if (iconEl) {
          const customIcon = typeof options.icon === 'string' ? options.icon.trim() : '';
          iconEl.hidden = !customIcon;
          if (customIcon) {
            iconEl.querySelector('use')?.setAttribute('href', `${resolveSpriteUrl(options.root)}#${customIcon}`);
          }
        }
        if (cancelBtn) cancelBtn.textContent = options.cancelLabel || t('cancelLabel', options.root);
        if (submitBtn) submitBtn.textContent = options.confirmLabel || t('confirmLabel', options.root);

        pendingPrompt = { modal, resolve, validate: options.validate };
        open(modal, trigger, options.root);
        if (inputEl && inputEl.value) {
          window.requestAnimationFrame(() => inputEl.select());
        }
      });
    }

    function isBackdropElement(target) {
      if (!activeModal || !target) return false;
      return target === activeModal ||
        (target instanceof Element && target.classList.contains('kiln-drawer__stage') && activeModal.contains(target));
    }

    function preventBackgroundScroll(event) {
      if (!activeModal) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (hostAdapter.ownsOverlay?.(target)) return;
      if (target.closest('.kiln-listbox__menu, .kiln-dropdown__menu, .kiln-popover__panel')) return;
      if (target.closest('.kiln-modal__body, .kiln-drawer__body, .kiln-phone__screen, [data-kiln-scrollable]')) return;
      event.preventDefault();
    }

    function bindGlobalListeners() {
      if (listenersBound) return;
      listenersBound = true;

      document.addEventListener('wheel', preventBackgroundScroll, { passive: false });
      document.addEventListener('touchmove', preventBackgroundScroll, { passive: false });
      document.addEventListener('pointerdown', (event) => {
        backdropPress = isBackdropElement(event.target) ? activeModal : null;
      }, true);
      document.addEventListener('focusin', (event) => {
        if (activeModal?.contains(event.target)) modalStack.at(-1).lastFocus = event.target;
      });

      document.addEventListener('click', (event) => {
        const pressedBackdrop = backdropPress;
        backdropPress = null;
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const confirmSubmit = target.closest('[data-confirm-submit]');
        if (confirmSubmit && pendingConfirm?.modal === activeModal && activeModal?.contains(confirmSubmit)) {
          event.preventDefault();
          if (isBusy(activeModal) || confirmSubmit.disabled ||
              (pendingConfirm.verificationCode && pendingConfirm.verificationInput.value.trim() !== pendingConfirm.verificationCode)) return;
          const resolve = pendingConfirm.resolve;
          pendingConfirm = null;
          close();
          if (typeof resolve === 'function') resolve(true);
          return;
        }

        const openTrigger = target.closest('[data-kiln-modal-open], [data-kiln-drawer-open], [data-modal-open]');
        if (openTrigger) {
          event.preventDefault();
          const modalId = openTrigger.dataset.kilnModalOpen || openTrigger.dataset.kilnDrawerOpen || openTrigger.dataset.modalOpen;
          open(modalId, openTrigger);
          return;
        }

        const closeTrigger = target.closest('[data-kiln-modal-close], [data-kiln-drawer-close], [data-modal-close]');
        if (closeTrigger && activeModal && activeModal.contains(closeTrigger)) {
          event.preventDefault();
          requestClose(closeTrigger, 'button');
          return;
        }

        if (activeModal && isBackdropElement(target) && !activeModal.hasAttribute('data-kiln-static') &&
            (event.detail === 0 || pressedBackdrop === activeModal)) {
          requestClose(null, 'backdrop');
        }
      });

      document.addEventListener('keydown', (event) => {
        if (!activeModal || event.defaultPrevented) return;
        if (event.target instanceof Element && hostAdapter.ownsOverlay?.(event.target)) return;

        if (event.key === 'Escape') {
          // Priority: close any inner floating menu (Listbox / Dropdown / Popover) before closing the modal/drawer.
          if (closeTopFloating(true)) {
            event.preventDefault();
            return;
          }
          if (!activeModal.hasAttribute('data-kiln-static')) {
            event.preventDefault();
            requestClose(null, 'escape');
          }
          return;
        }

        if (event.key !== 'Tab') return;
        closeTopFloating(true);
        const focusable = getFocusable(activeModal);
        if (!focusable.length) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const current = document.activeElement;
        if (!activeModal.contains(current)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
          return;
        }
        if (event.shiftKey && current === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && current === last) {
          event.preventDefault();
          first.focus();
        }
      });
    }

    registerCleanup((scope) => {
      const removed = (node) => node && (!node.isConnected || scope?.contains(node));
      const first = modalStack.findIndex(({ modal, themeSource }) =>
        removed(themeSource) || removed(origins.get(modal)));
      if (first >= 0) while (modalStack.length > first) close();
      for (const [modal, anchor] of origins) {
        if (!removed(anchor)) continue;
        if (anchor.parentNode) anchor.replaceWith(modal);
        else modal.remove();
        origins.delete(modal);
      }
    });

    registerModule((scope) => {
      bindGlobalListeners();
      queryAllWithSelf(scope, '[data-kiln-modal], [data-kiln-drawer], [data-modal]').forEach((modal) => {
        if (modal.dataset.kilnOverlayReady === 'true') return;
        modal.dataset.kilnOverlayReady = 'true';
        modal.setAttribute('aria-hidden', 'true');
        modal.setAttribute('inert', '');
      });
    });

    return {
      modal: {
        open,
        close,
        requestClose,
        getActive: () => activeModal,
      },
      drawer: {
        open,
        close,
        requestClose,
        getActive: () => activeModal,
      },
      confirm,
      prompt,
    };
  })();
  /* === 03-listbox.js === */
  /* Accessible Enhanced Select (Listbox) with silky enter/exit & Portal Lifecycle Cleanup */
  (() => {
    let serial = 0;
    let openInstance = null;
    let globalListenersBound = false;
    const instances = new Set();

    function place(instance) {
      if (!instance || instance.menu.hidden) return;
      positionFloating(instance.trigger, instance.menu, { align: 'start', gap: 6, edge: 12, matchWidth: true });
    }

    function close(instance, restoreFocus = false, immediate = false) {
      if (!instance) return;
      hideFloatingPanel(instance.menu, immediate);
      instance.trigger.setAttribute('aria-expanded', 'false');
      if (openInstance === instance) openInstance = null;
      if (restoreFocus && instance.trigger.isConnected) instance.trigger.focus();
    }

    function restoreSelect(instance) {
      instance.controller.abort();
      instance.observer?.disconnect();
      const { select, wrapper, previous } = instance;
      delete select.dataset.kilnListboxReady;
      delete select.dataset.kilnComboboxReady;
      for (const [attr, value] of previous) {
        if (value == null) select.removeAttribute(attr);
        else select.setAttribute(attr, value);
      }
      if (select.parentNode === wrapper) wrapper.replaceWith(select);
    }

    function teardownInstance(instance) {
      if (openInstance === instance) close(instance, false, true);
      restoreSelect(instance);
      instance.menu.remove();
      instances.delete(instance);
    }

    function resolveLabels(select, wrapper, menuId) {
      const associated = [];
      if (select.labels && select.labels.length > 0) {
        associated.push(...select.labels);
      } else {
        if (select.id) {
          associated.push(...document.querySelectorAll(`label[for="${escapeSelector(select.id)}"]`));
        }
        const wrapping = select.closest('label');
        if (wrapping && !associated.includes(wrapping)) associated.push(wrapping);
      }

      const labelIds = [];
      associated.forEach((labelEl, idx) => {
        if (labelEl.contains(wrapper)) {
          const heading = labelEl.querySelector('.kiln-label');
          if (heading && !heading.contains(wrapper)) {
            if (!heading.id) heading.id = `${menuId}-lbl-${idx}`;
            labelIds.push(heading.id);
          }
        } else {
          if (!labelEl.id) labelEl.id = `${menuId}-lbl-${idx}`;
          labelIds.push(labelEl.id);
        }
      });

      return { labels: associated, labelId: labelIds.join(' ') };
    }

    function sync(instance) {
      const { select, trigger, valueEl, menu, labelId } = instance;
      const options = [...select.options];
      const selected = select.selectedOptions[0] || options[0];
      valueEl.textContent = selected?.textContent?.trim() || '';
      trigger.disabled = select.disabled;
      if (select.getAttribute('aria-invalid') === 'true') trigger.setAttribute('aria-invalid', 'true');
      else trigger.removeAttribute('aria-invalid');
      const description = select.getAttribute('aria-describedby');
      if (description) trigger.setAttribute('aria-describedby', description);
      else trigger.removeAttribute('aria-describedby');

      const explicitLabelledBy = select.getAttribute('aria-labelledby')?.trim() || labelId;
      if (explicitLabelledBy) {
        menu.setAttribute('aria-labelledby', explicitLabelledBy);
        trigger.setAttribute('aria-labelledby', `${explicitLabelledBy} ${valueEl.id}`);
      } else {
        const explicitLabel = select.getAttribute('aria-label')?.trim() || t('listboxDefaultLabel');
        menu.setAttribute('aria-label', explicitLabel);
      }

      menu.replaceChildren();
      let currentGroup = null;
      let currentGroupLabel = '';

      options.forEach((option) => {
        const optgroup = option.parentElement?.tagName === 'OPTGROUP' ? option.parentElement : null;
        const groupLabel = optgroup?.label?.trim() || '';
        if (groupLabel !== currentGroupLabel) {
          currentGroupLabel = groupLabel;
          currentGroup = null;
          if (groupLabel) {
            currentGroup = document.createElement('div');
            currentGroup.className = 'kiln-listbox__group';
            currentGroup.setAttribute('role', 'group');
            const heading = document.createElement('div');
            heading.className = 'kiln-listbox__group-label';
            heading.id = `${menu.id}-g-${++serial}`;
            heading.textContent = groupLabel;
            currentGroup.setAttribute('aria-labelledby', heading.id);
            currentGroup.appendChild(heading);
            menu.appendChild(currentGroup);
          }
        }

        const item = document.createElement('div');
        item.className = 'kiln-listbox__option';
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(option === selected));
        item.setAttribute('tabindex', '-1');
        if (option.disabled || optgroup?.disabled) item.setAttribute('aria-disabled', 'true');
        item.dataset.value = option.value;

        const labelSpan = document.createElement('span');
        labelSpan.textContent = option.textContent.trim();
        item.append(labelSpan, createIconSvg('check', 'kiln-icon kiln-listbox__check', select));
        (currentGroup || menu).appendChild(item);
      });

      if (!menu.hidden) place(instance);
    }

    function choose(instance, val) {
      const option = [...instance.select.options].find((o) => o.value === val);
      if (!option || option.disabled || option.parentElement?.disabled) return;
      instance.select.value = val;
      instance.select.dispatchEvent(new Event('change', { bubbles: true }));
      sync(instance);
      close(instance, true);
    }

    function open(instance, focusDir = 0) {
      if (instance.select.disabled) return;
      if (openInstance && openInstance !== instance) close(openInstance, false, true);
      closeAllFloating();
      syncPortalTheme(instance.trigger);
      sync(instance);
      openInstance = instance;
      showFloatingPanel(instance.menu, () => place(instance));
      instance.trigger.setAttribute('aria-expanded', 'true');

      const options = [...instance.menu.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
      if (!options.length) return;
      const selectedIdx = options.findIndex((o) => o.getAttribute('aria-selected') === 'true');
      let nextIdx = selectedIdx < 0 ? (focusDir < 0 ? options.length - 1 : 0) : selectedIdx;
      if (focusDir > 0) nextIdx = Math.min(options.length - 1, nextIdx + 1);
      else if (focusDir < 0) nextIdx = Math.max(0, nextIdx - 1);
      window.requestAnimationFrame(() => options[nextIdx]?.focus());
    }

    registerFloatingController({
      isOpen: () => Boolean(openInstance && openInstance.menu.classList.contains('is-open')),
      close: (restoreFocus) => { if (openInstance) close(openInstance, restoreFocus); },
    });

    registerCleanup((scope) => {
      for (const inst of [...instances]) {
        if (!inst.select.isConnected || (scope && scope.contains(inst.select))) {
          teardownInstance(inst);
        }
      }
    });

    function bindGlobal() {
      if (globalListenersBound) return;
      globalListenersBound = true;
      document.addEventListener('click', (event) => {
        if (openInstance && !openInstance.wrapper.contains(event.target) && !openInstance.menu.contains(event.target)) {
          close(openInstance);
        }
      });
      const reposition = rafThrottle(() => { if (openInstance) place(openInstance); });
      window.addEventListener('resize', reposition, { passive: true });
      document.addEventListener('scroll', reposition, { capture: true, passive: true });
    }

    registerModule((scope) => {
      bindGlobal();
      queryAllWithSelf(scope, 'select[data-kiln-listbox]').forEach((select) => {
        if (select.dataset.kilnListboxReady === 'true') return;
        select.dataset.kilnListboxReady = 'true';
        const controller = new AbortController();
        const { signal } = controller;
        const previous = ['aria-hidden', 'tabindex'].map((attr) => [attr, select.getAttribute(attr)]);

        const wrapper = document.createElement('div');
        wrapper.className = `kiln-listbox${select.classList.contains('kiln-select--sm') ? ' kiln-listbox--sm' : ''}`;
        select.parentNode?.insertBefore(wrapper, select);
        wrapper.appendChild(select);
        select.setAttribute('aria-hidden', 'true');
        select.tabIndex = -1;

        const menuId = `kiln-listbox-${++serial}`;
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'kiln-listbox__trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', menuId);

        const valueEl = document.createElement('span');
        valueEl.id = `${menuId}-val`;
        valueEl.className = 'kiln-listbox__value';
        trigger.append(valueEl, createIconSvg('chevron-down', 'kiln-icon kiln-listbox__chevron', select));
        wrapper.appendChild(trigger);

        const menu = document.createElement('div');
        menu.id = menuId;
        menu.className = 'kiln-listbox__menu';
        menu.setAttribute('role', 'listbox');
        menu.hidden = true;
        getPortal(select).appendChild(menu);

        const labelInfo = resolveLabels(select, wrapper, menuId);
        labelInfo.labels.forEach((labelEl) => {
          labelEl.addEventListener('click', (event) => {
            if (wrapper.contains(event.target) || menu.contains(event.target)) return;
            if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select')) return;
            event.preventDefault();
            if (!trigger.disabled) trigger.focus();
          }, { signal });
        });

        const instance = { controller, previous, select, wrapper, trigger, menu, valueEl, labelId: labelInfo.labelId, observer: null };

        trigger.addEventListener('click', () => {
          if (!menu.classList.contains('is-open')) open(instance);
          else close(instance);
        });

        trigger.addEventListener('keydown', (event) => {
          if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
            event.preventDefault();
            open(instance, event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0);
          } else if (event.key === 'Escape' && menu.classList.contains('is-open')) {
            event.preventDefault();
            event.stopPropagation();
            close(instance);
          }
        });

        menu.addEventListener('click', (event) => {
          const opt = event.target instanceof Element ? event.target.closest('[role="option"]') : null;
          if (opt && opt.getAttribute('aria-disabled') !== 'true') choose(instance, opt.dataset.value ?? '');
        });

        menu.addEventListener('keydown', (event) => {
          const options = [...menu.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
          const current = options.indexOf(document.activeElement);
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close(instance, true);
          } else if (event.key === 'Tab') {
            close(instance, true);
          } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            if (!options.length) return;
            const next =
              event.key === 'Home' ? 0
              : event.key === 'End' ? options.length - 1
              : event.key === 'ArrowDown' ? (current < 0 ? 0 : Math.min(options.length - 1, current + 1))
              : (current < 0 ? options.length - 1 : Math.max(0, current - 1));
            options[next]?.focus();
          } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            const opt = document.activeElement?.closest?.('[role="option"]');
            if (opt && opt.getAttribute('aria-disabled') !== 'true') choose(instance, opt.dataset.value ?? '');
          }
        });

        select.addEventListener('change', () => sync(instance), { signal });
        select.form?.addEventListener('reset', () => queueMicrotask(() => { if (!signal.aborted) sync(instance); }), { signal });

        instance.observer = new MutationObserver(() => sync(instance));
        instance.observer.observe(select, {
          attributes: true,
          attributeFilter: ['disabled', 'aria-invalid', 'aria-describedby', 'aria-label', 'aria-labelledby'],
          childList: true,
          subtree: true,
        });

        instances.add(instance);
        sync(instance);
      });
    });

    /* Searchable Single / Multi-Select Combobox (select[data-kiln-combobox]) */
    let comboSerial = 0;
    let openCombo = null;
    let comboGlobalBound = false;
    const comboInstances = new Set();

    function placeCombo(inst) {
      if (!inst || inst.menu.hidden) return;
      positionFloating(inst.trigger, inst.menu, { align: 'start', gap: 6, edge: 12, matchWidth: true });
    }

    function closeCombo(inst, restoreFocus = false, immediate = false) {
      if (!inst) return;
      hideFloatingPanel(inst.menu, immediate);
      inst.trigger.setAttribute('aria-expanded', 'false');
      if (openCombo === inst) openCombo = null;
      if (restoreFocus && inst.trigger.isConnected) inst.trigger.focus();
    }

    function teardownCombo(inst) {
      if (openCombo === inst) closeCombo(inst, false, true);
      restoreSelect(inst);
      inst.menu.remove();
      comboInstances.delete(inst);
    }

    function renderComboOptions(inst, query = '') {
      const q = query.trim().toLowerCase();
      const { select, listEl, emptyEl } = inst;
      listEl.replaceChildren();
      let visibleCount = 0;

      [...select.options].forEach((option) => {
        const label = option.textContent.trim();
        if (q && !label.toLowerCase().includes(q) && !option.value.toLowerCase().includes(q)) return;
        visibleCount += 1;
        const row = document.createElement('div');
        row.className = 'kiln-listbox__option';
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', String(option.selected));
        row.setAttribute('tabindex', '-1');
        if (option.disabled) row.setAttribute('aria-disabled', 'true');
        row.dataset.value = option.value;
        const textSpan = document.createElement('span');
        textSpan.textContent = label;
        row.append(textSpan, createIconSvg('check', 'kiln-icon kiln-listbox__check', select));
        listEl.appendChild(row);
      });

      emptyEl.hidden = visibleCount > 0;
      if (!inst.menu.hidden) placeCombo(inst);
    }

    function syncCombo(inst) {
      const { select, trigger, valuesEl, searchInput } = inst;
      const isMulti = select.multiple;
      const selected = [...select.selectedOptions];
      const i18n = getI18n(select);
      const placeholder = select.dataset.placeholder || i18n.comboboxPlaceholder;
      trigger.setAttribute('aria-disabled', String(select.disabled));
      trigger.tabIndex = select.disabled ? -1 : 0;

      valuesEl.replaceChildren();
      if (!selected.length) {
        const ph = document.createElement('span');
        ph.className = 'kiln-combobox__placeholder';
        ph.textContent = placeholder;
        valuesEl.appendChild(ph);
      } else if (!isMulti) {
        const valSpan = document.createElement('span');
        valSpan.className = 'kiln-listbox__value';
        valSpan.textContent = selected[0].textContent.trim();
        valuesEl.appendChild(valSpan);
      } else {
        selected.forEach((opt) => {
          const chip = document.createElement('span');
          chip.className = 'kiln-combobox__chip';
          const txt = document.createElement('span');
          txt.textContent = opt.textContent.trim();
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'kiln-combobox__chip-remove';
          btn.setAttribute('aria-label', `${i18n.removeLabel} ${opt.textContent.trim()}`);
          btn.appendChild(createIconSvg('x', 'kiln-icon', select));
          btn.addEventListener('click', (event) => {
            event.stopPropagation();
            if (select.disabled) return;
            opt.selected = false;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            syncCombo(inst);
          });
          chip.append(txt, btn);
          valuesEl.appendChild(chip);
        });
      }

      renderComboOptions(inst, searchInput.value);
    }

    function openComboMenu(inst) {
      if (inst.select.disabled) return;
      closeAllFloating();
      getPortal(inst.select).appendChild(inst.menu);
      inst.searchInput.value = '';
      syncCombo(inst);
      openCombo = inst;
      inst.trigger.setAttribute('aria-expanded', 'true');
      showFloatingPanel(inst.menu, () => placeCombo(inst));
      window.requestAnimationFrame(() => inst.searchInput.focus({ preventScroll: true }));
    }

    registerFloatingController({
      isOpen: () => Boolean(openCombo && openCombo.menu.classList.contains('is-open')),
      close: (restoreFocus) => { if (openCombo) closeCombo(openCombo, restoreFocus); },
    });

    registerCleanup((scope) => {
      for (const inst of [...comboInstances]) {
        if (!inst.select.isConnected || (scope && scope.contains(inst.select))) {
          teardownCombo(inst);
        }
      }
    });

    function bindComboGlobals() {
      if (comboGlobalBound) return;
      comboGlobalBound = true;
      document.addEventListener('pointerdown', (event) => {
        if (!openCombo) return;
        if (openCombo.wrapper.contains(event.target) || openCombo.menu.contains(event.target)) return;
        closeCombo(openCombo);
      });
      const reposition = rafThrottle(() => { if (openCombo) placeCombo(openCombo); });
      window.addEventListener('resize', reposition, { passive: true });
      window.addEventListener('scroll', reposition, { capture: true, passive: true });
    }

    registerModule((scope) => {
      bindComboGlobals();
      queryAllWithSelf(scope, 'select[data-kiln-combobox]').forEach((select) => {
        if (select.dataset.kilnComboboxReady === 'true') return;
        select.dataset.kilnComboboxReady = 'true';
        const controller = new AbortController();
        const { signal } = controller;
        const previous = ['aria-hidden', 'tabindex'].map((attr) => [attr, select.getAttribute(attr)]);

        const wrapper = document.createElement('div');
        wrapper.className = 'kiln-combobox';
        select.parentNode.insertBefore(wrapper, select);
        wrapper.appendChild(select);
        select.tabIndex = -1;
        select.setAttribute('aria-hidden', 'true');

        const menuId = `kiln-combobox-menu-${++comboSerial}`;
        const trigger = document.createElement('div');
        trigger.className = 'kiln-combobox__trigger';
        trigger.setAttribute('role', 'combobox');
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', menuId);
        trigger.tabIndex = 0;

        const valuesEl = document.createElement('div');
        valuesEl.className = 'kiln-combobox__values';
        const chevron = createIconSvg('chevron-down', 'kiln-icon kiln-listbox__chevron', select);
        trigger.append(valuesEl, chevron);
        wrapper.appendChild(trigger);

        const menu = document.createElement('div');
        menu.className = 'kiln-listbox__menu kiln-combobox__menu';
        menu.id = menuId;
        menu.hidden = true;

        const searchWrap = document.createElement('div');
        searchWrap.className = 'kiln-combobox__search-wrap';
        const i18n = getI18n(select);
        const searchInput = document.createElement('input');
        searchInput.type = 'search';
        searchInput.className = 'kiln-combobox__search';
        searchInput.placeholder = select.dataset.searchPlaceholder || i18n.comboboxSearchPlaceholder;
        searchInput.autocomplete = 'off';
        searchWrap.append(createIconSvg('search', 'kiln-icon', select), searchInput);

        const listEl = document.createElement('div');
        listEl.className = 'kiln-combobox__list';
        listEl.setAttribute('role', 'listbox');
        if (select.multiple) listEl.setAttribute('aria-multiselectable', 'true');

        const emptyEl = document.createElement('div');
        emptyEl.className = 'kiln-combobox__empty';
        emptyEl.textContent = select.dataset.emptyText || i18n.comboboxEmptyText;
        emptyEl.hidden = true;

        menu.append(searchWrap, listEl, emptyEl);
        getPortal(select).appendChild(menu);

        const inst = { controller, previous, select, wrapper, trigger, valuesEl, menu, searchInput, listEl, emptyEl, observer: null };

        const labelInfo = resolveLabels(select, wrapper, menuId);
        if (labelInfo.labelId) {
          trigger.setAttribute('aria-labelledby', labelInfo.labelId);
          listEl.setAttribute('aria-labelledby', labelInfo.labelId);
        }
        labelInfo.labels.forEach((labelEl) => {
          labelEl.addEventListener('click', (event) => {
            if (menu.contains(event.target)) return;
            if (event.target instanceof Element && event.target.closest('a, button, input, textarea')) return;
            event.preventDefault();
            if (!wrapper.contains(event.target) && !select.disabled) {
              trigger.focus();
              if (!menu.classList.contains('is-open')) openComboMenu(inst);
            }
          }, { signal });
        });

        trigger.addEventListener('click', () => {
          if (!menu.classList.contains('is-open')) openComboMenu(inst);
          else closeCombo(inst);
        });

        trigger.addEventListener('keydown', (event) => {
          if (['Enter', ' ', 'ArrowDown'].includes(event.key)) {
            event.preventDefault();
            openComboMenu(inst);
          }
        });

        searchInput.addEventListener('input', () => renderComboOptions(inst, searchInput.value));
        searchInput.addEventListener('keydown', (event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeCombo(inst, true);
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            listEl.querySelector('[role="option"]:not([aria-disabled="true"])')?.focus();
          }
        });

        function toggleValue(val) {
          const opt = [...select.options].find((o) => o.value === val);
          if (!opt || opt.disabled) return;
          if (select.multiple) {
            opt.selected = !opt.selected;
          } else {
            select.value = val;
            closeCombo(inst, true);
          }
          select.dispatchEvent(new Event('change', { bubbles: true }));
          syncCombo(inst);
        }

        listEl.addEventListener('click', (event) => {
          const row = event.target instanceof Element ? event.target.closest('[role="option"]') : null;
          if (row && row.getAttribute('aria-disabled') !== 'true') toggleValue(row.dataset.value ?? '');
        });

        listEl.addEventListener('keydown', (event) => {
          const rows = [...listEl.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
          const idx = rows.indexOf(document.activeElement);
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeCombo(inst, true);
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            rows[Math.min(rows.length - 1, idx + 1)]?.focus();
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (idx <= 0) searchInput.focus();
            else rows[idx - 1]?.focus();
          } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            const row = document.activeElement?.closest?.('[role="option"]');
            if (row) toggleValue(row.dataset.value ?? '');
          }
        });

        select.addEventListener('change', () => syncCombo(inst), { signal });
        select.form?.addEventListener('reset', () => queueMicrotask(() => { if (!signal.aborted) syncCombo(inst); }), { signal });

        inst.observer = new MutationObserver(() => syncCombo(inst));
        inst.observer.observe(select, { attributes: true, attributeFilter: ['disabled'], childList: true, subtree: true });

        comboInstances.add(inst);
        syncCombo(inst);
      });
    });
  })();
  /* === 04-dropdown.js === */
  /* Dropdown Menu & Popover Controller with smooth enter/exit & Portal Lifecycle Cleanup */
  (() => {
    let activeFloat = null;
    let globalBound = false;
    let panelSequence = 0;
    const entries = new Set();

    function connectTrigger(panel, trigger) {
      if (!panel.id) {
        let id;
        do {
          id = `kiln-floating-${++panelSequence}`;
        } while (document.getElementById(id));
        panel.id = id;
      }
      trigger.setAttribute('aria-controls', panel.id);
      registerFloatingPanel(panel, trigger);
    }

    function closeActive(restoreFocus = false, immediate = false) {
      if (!activeFloat) return;
      const { trigger, panel } = activeFloat;
      hideFloatingPanel(panel, immediate);
      trigger.setAttribute('aria-expanded', 'false');
      activeFloat = null;
      if (restoreFocus && trigger.isConnected) trigger.focus();
    }

    function openFloat(trigger, panel, type) {
      if (activeFloat && activeFloat.panel === panel) {
        closeActive(false);
        return;
      }
      closeAllFloating();
      if (!getPortal(trigger).contains(panel)) {
        getPortal(trigger).appendChild(panel);
      } else {
        syncPortalTheme(trigger);
      }
      const align = trigger.dataset.kilnAlign || (type === 'popover' ? 'center' : 'start');
      showFloatingPanel(panel, () => {
        positionFloating(trigger, panel, { align, gap: 6, edge: 12 });
      });
      trigger.setAttribute('aria-expanded', 'true');
      activeFloat = { trigger, panel, type, align };
    }

    function getMenuItems(panel) {
      return [...panel.querySelectorAll('[role="menuitem"]:not(:disabled):not([aria-disabled="true"]), .kiln-dropdown__item:not(:disabled):not([aria-disabled="true"])')]
        .filter((el) => !el.hidden && el.getClientRects().length > 0);
    }

    registerFloatingController({
      isOpen: () => activeFloat !== null,
      close: (restoreFocus) => closeActive(restoreFocus),
    });

    registerCleanup((scope) => {
      for (const item of [...entries]) {
        if (!item.container.isConnected || (scope && scope.contains(item.container))) {
          if (activeFloat && activeFloat.panel === item.panel) closeActive(false, true);
          item.panel.remove();
          entries.delete(item);
        }
      }
    });

    function bindGlobal() {
      if (globalBound) return;
      globalBound = true;

      document.addEventListener('click', (event) => {
        if (!activeFloat) return;
        const target = event.target instanceof Node ? event.target : null;
        if (!target) return;
        if (activeFloat.trigger.contains(target)) return;
        if (activeFloat.panel.contains(target)) {
          if (activeFloat.type === 'dropdown' && target instanceof Element && target.closest('.kiln-dropdown__item, [role="menuitem"]')) {
            closeActive(false);
          }
          return;
        }
        closeActive(false);
      });

      document.addEventListener('keydown', (event) => {
        if (!activeFloat || event.defaultPrevented) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeActive(true);
          return;
        }
        if (activeFloat.type === 'dropdown' && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          const items = getMenuItems(activeFloat.panel);
          if (!items.length) return;
          event.preventDefault();
          const idx = items.indexOf(document.activeElement);
          const next =
            event.key === 'Home' ? 0
            : event.key === 'End' ? items.length - 1
            : event.key === 'ArrowDown' ? (idx + 1) % items.length
            : (idx - 1 + items.length) % items.length;
          items[next]?.focus();
        }
      });

      const reposition = rafThrottle(() => {
        if (!activeFloat) return;
        positionFloating(activeFloat.trigger, activeFloat.panel, { align: activeFloat.align, gap: 6, edge: 12 });
      });
      window.addEventListener('resize', reposition, { passive: true });
      document.addEventListener('scroll', reposition, { capture: true, passive: true });
    }

    registerModule((scope) => {
      bindGlobal();

      queryAllWithSelf(scope, '[data-kiln-dropdown]').forEach((container) => {
        if (container.dataset.kilnDropdownReady === 'true') return;
        const trigger = container.querySelector('[data-kiln-dropdown-trigger]');
        const panel = container.querySelector('[data-kiln-dropdown-menu], .kiln-dropdown__menu');
        if (!trigger || !panel) return;
        container.dataset.kilnDropdownReady = 'true';
        panel.hidden = true;
        trigger.setAttribute('aria-haspopup', 'menu');
        trigger.setAttribute('aria-expanded', 'false');
        connectTrigger(panel, trigger);
        entries.add({ container, trigger, panel });

        trigger.addEventListener('click', (event) => {
          event.preventDefault();
          openFloat(trigger, panel, 'dropdown');
        });

        trigger.addEventListener('keydown', (event) => {
          if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            if (!panel.classList.contains('is-open')) openFloat(trigger, panel, 'dropdown');
            const items = getMenuItems(panel);
            (event.key === 'ArrowUp' ? items[items.length - 1] : items[0])?.focus();
          }
        });
      });

      queryAllWithSelf(scope, '[data-kiln-popover]').forEach((container) => {
        if (container.dataset.kilnPopoverReady === 'true') return;
        const trigger = container.querySelector('[data-kiln-popover-trigger]');
        const panel = container.querySelector('[data-kiln-popover-panel], .kiln-popover__panel');
        if (!trigger || !panel) return;
        container.dataset.kilnPopoverReady = 'true';
        panel.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        connectTrigger(panel, trigger);
        entries.add({ container, trigger, panel });

        trigger.addEventListener('click', (event) => {
          event.preventDefault();
          openFloat(trigger, panel, 'popover');
        });

        panel.querySelectorAll('[data-kiln-popover-close]').forEach((btn) => {
          btn.addEventListener('click', () => closeActive(true));
        });
      });
    });
  })();
  /* === 05-tabs.js === */
  /* Accessible Tabs Controller with GPU Sliding Ink Bar & Directional Panel Cross-Fade */
  (() => {
    const tabCleanups = new Map();

    registerCleanup((scope) => {
      for (const [group, cleanup] of [...tabCleanups]) {
        if (!group.isConnected || (scope && scope.contains(group))) {
          cleanup();
          tabCleanups.delete(group);
        }
      }
    });

    registerModule((scope) => {
      queryAllWithSelf(scope, '[data-kiln-tabs]').forEach((group) => {
        if (group.dataset.kilnTabsReady === 'true') return resizeMounts.get(group.querySelector('.kiln-tabs__list'))?.();
        group.dataset.kilnTabsReady = 'true';

        const controller = new AbortController();
        const { signal } = controller;

        const list = [...group.querySelectorAll('.kiln-tabs__list')].find((el) => el.closest('[data-kiln-tabs]') === group) || null;
        const tabs = [...group.querySelectorAll('[role="tab"][data-kiln-tab]')].filter((el) => el.closest('[data-kiln-tabs]') === group);
        const panels = [...group.querySelectorAll('[role="tabpanel"][data-kiln-panel]')].filter((el) => el.closest('[data-kiln-tabs]') === group);
        if (!tabs.length) {
          delete group.dataset.kilnTabsReady;
          return;
        }

        let ink = null;
        if (list) {
          ink = document.createElement('span');
          ink.className = 'kiln-tabs__ink is-instant';
          ink.setAttribute('aria-hidden', 'true');
          list.appendChild(ink);
        }

        tabCleanups.set(group, () => {
          controller.abort();
          ink?.remove();
          list?.classList.remove('has-ink');
          delete group.dataset.kilnTabsReady;
        });

        const isVertical = () => {
          if (!list) return false;
          if (typeof window.getComputedStyle === 'function') {
            const dir = window.getComputedStyle(list).flexDirection;
            if (dir) return dir.startsWith('column');
          }
          return group.classList.contains('kiln-tabs--vertical') || list.getAttribute('aria-orientation') === 'vertical';
        };

        let currentIndex = Math.max(0, tabs.findIndex((t) => t.classList.contains('is-active') || t.getAttribute('aria-selected') === 'true'));

        const syncInk = (instant = false) => {
          if (!ink || !list) return;
          const activeTab = tabs.find((t) => t.classList.contains('is-active') || t.getAttribute('aria-selected') === 'true');
          if (!activeTab || (activeTab.offsetWidth === 0 && activeTab.offsetHeight === 0)) return;
          const vertical = isVertical();
          list.classList.add('has-ink');
          ink.classList.toggle('is-instant', instant || reducedMotion());
          if (vertical) {
            ink.style.width = '';
            ink.style.height = `${activeTab.offsetHeight}px`;
            ink.style.transform = `translateY(${activeTab.offsetTop}px)`;
          } else {
            ink.style.height = '';
            ink.style.width = `${activeTab.offsetWidth}px`;
            ink.style.transform = `translateX(${activeTab.offsetLeft}px)`;
          }
          if (instant) {
            void ink.offsetWidth;
            ink.classList.remove('is-instant');
          }
        };

        const activate = (name, { focus = false, updateHash = false, animate = true } = {}) => {
          const nextIdx = tabs.findIndex((t) => t.dataset.kilnTab === name);
          const dir = nextIdx >= currentIndex ? 1 : -1;
          currentIndex = nextIdx >= 0 ? nextIdx : currentIndex;

          tabs.forEach((tab) => {
            const active = tab.dataset.kilnTab === name;
            tab.setAttribute('aria-selected', active ? 'true' : 'false');
            tab.setAttribute('tabindex', active ? '0' : '-1');
            tab.classList.toggle('is-active', active);
            if (active && focus) tab.focus();
          });

          const vertical = isVertical();
          panels.forEach((panel) => {
            const show = panel.dataset.kilnPanel === name;
            const wasHidden = panel.hidden;
            panel.hidden = !show;
            if (show && wasHidden && animate && !reducedMotion() && typeof panel.animate === 'function') {
              const fromTransform = vertical ? `translateY(${dir * 6}px)` : `translateX(${dir * 8}px)`;
              const toTransform = vertical ? 'translateY(0)' : 'translateX(0)';
              panel.animate(
                [
                  { opacity: 0, transform: fromTransform },
                  { opacity: 1, transform: toTransform },
                ],
                { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
              );
            }
          });

          syncInk(!animate);

          if (updateHash && group.hasAttribute('data-kiln-tabs-hash')) {
            try {
              window.history.replaceState(null, '', `#${encodeURIComponent(name)}`);
            } catch {
              // Ignore history restrictions in opaque origins.
            }
          }
          group.dispatchEvent(new CustomEvent('kiln:tab-change', { bubbles: true, detail: { tab: name } }));
        };

        tabs.forEach((tab) => {
          tab.addEventListener('click', () => {
            if (tab.disabled) return;
            activate(tab.dataset.kilnTab || '', { updateHash: true });
          }, { signal });

          tab.addEventListener('keydown', (event) => {
            const vertical = isVertical();
            const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft';
            const nextKey = vertical ? 'ArrowDown' : 'ArrowRight';
            if (![prevKey, nextKey, 'Home', 'End'].includes(event.key)) return;
            const enabledTabs = tabs.filter((el) => !el.disabled);
            if (!enabledTabs.length) return;
            event.preventDefault();
            const cur = enabledTabs.indexOf(tab);
            const nextIdx =
              event.key === 'Home' ? 0
              : event.key === 'End' ? enabledTabs.length - 1
              : event.key === nextKey ? (cur + 1) % enabledTabs.length
              : (cur - 1 + enabledTabs.length) % enabledTabs.length;
            activate(enabledTabs[nextIdx].dataset.kilnTab || '', { focus: true, updateHash: true });
          }, { signal });
        });

        if (list) watchSize(list, () => syncInk(true));

        if (group.hasAttribute('data-kiln-tabs-hash')) {
          const syncFromHash = (animate = false) => {
            if (!window.location.hash) return false;
            const hashName = decodeURIComponent(window.location.hash.slice(1));
            if (tabs.some((tab) => tab.dataset.kilnTab === hashName && !tab.disabled)) {
              activate(hashName, { animate });
              return true;
            }
            return false;
          };
          window.addEventListener('hashchange', () => {
            if (group.isConnected) syncFromHash(true);
          }, { signal });
          if (syncFromHash(false)) return;
        }
        syncInk(true);
        window.requestAnimationFrame(() => syncInk(true));
      });
    });
  })();
  /* === 06-disclosure.js === */
  /* Smooth WAAPI Disclosure & Accordion Controller (zero padding jump, mid-flight interruptible) */
  (() => {
    let bound = false;
    const runningAnims = new WeakMap();

    function cancelAnim(details) {
      const anim = runningAnims.get(details);
      if (anim) {
        anim.cancel();
        runningAnims.delete(details);
      }
    }

    function openDisclosure(details) {
      const body = details.querySelector(':scope > .kiln-disclosure__body');
      cancelAnim(details);
      details.classList.remove('is-closing');
      details.open = true;
      if (!body || reducedMotion() || typeof body.animate !== 'function') return;

      const styles = window.getComputedStyle(body);
      const fullHeight = body.getBoundingClientRect().height;
      const pt = styles.paddingTop;
      const pb = styles.paddingBottom;

      const anim = body.animate(
        [
          { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 },
          { height: `${fullHeight}px`, paddingTop: pt, paddingBottom: pb, opacity: 1 },
        ],
        { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
      runningAnims.set(details, anim);
      anim.onfinish = () => { runningAnims.delete(details); };
      anim.oncancel = () => { runningAnims.delete(details); };
    }

    function closeDisclosure(details) {
      if (!details.open || details.classList.contains('is-closing')) return;
      const body = details.querySelector(':scope > .kiln-disclosure__body');
      cancelAnim(details);
      if (!body || reducedMotion() || typeof body.animate !== 'function') {
        details.open = false;
        details.classList.remove('is-closing');
        return;
      }

      const styles = window.getComputedStyle(body);
      const startHeight = body.getBoundingClientRect().height;
      const pt = styles.paddingTop;
      const pb = styles.paddingBottom;
      details.classList.add('is-closing');

      const anim = body.animate(
        [
          { height: `${startHeight}px`, paddingTop: pt, paddingBottom: pb, opacity: 1 },
          { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 },
        ],
        { duration: 180, easing: 'cubic-bezier(0.4, 0, 1, 1)' }
      );
      runningAnims.set(details, anim);
      anim.onfinish = () => {
        runningAnims.delete(details);
        details.open = false;
        details.classList.remove('is-closing');
      };
      anim.oncancel = () => {
        runningAnims.delete(details);
        details.classList.remove('is-closing');
      };
    }

    function bindGlobal() {
      if (bound) return;
      bound = true;

      document.addEventListener('click', (event) => {
        if (event.defaultPrevented || !(event.target instanceof Element)) return;
        const summary = event.target.closest('details.kiln-disclosure > summary');
        if (!summary) return;
        const details = summary.parentElement;
        if (!(details instanceof HTMLDetailsElement)) return;
        event.preventDefault();

        if (details.open && !details.classList.contains('is-closing')) {
          closeDisclosure(details);
        } else {
          const group = details.closest('[data-kiln-disclosure-group]');
          if (group) {
            group.querySelectorAll('details.kiln-disclosure[open]').forEach((sibling) => {
              if (sibling !== details) closeDisclosure(sibling);
            });
          }
          openDisclosure(details);
        }
      });
    }

    registerModule(() => {
      bindGlobal();
    });
  })();
  /* === 07-tooltip.js === */
  /* Floating Tooltip Controller — hover intent delay, warm gliding & synchronous focus accessibility */
  (() => {
    const INTENT_DELAY = 180;
    const WARM_WINDOW = 360;

    let layer = null;
    let activeTrigger = null;
    let pendingTrigger = null;
    let originalDescribedBy = null;
    let intentTimer = 0;
    let hideTimer = 0;
    let warmUntil = 0;
    let bound = false;

    function clearIntent() {
      if (intentTimer) {
        window.clearTimeout(intentTimer);
        intentTimer = 0;
      }
      pendingTrigger = null;
    }

    function isWarm() {
      return Boolean((activeTrigger && layer && !layer.hidden) || Date.now() < warmUntil);
    }

    function releaseActiveTrigger() {
      if (!activeTrigger) return;
      if (originalDescribedBy === null) activeTrigger.removeAttribute('aria-describedby');
      else activeTrigger.setAttribute('aria-describedby', originalDescribedBy);
      originalDescribedBy = null;
      activeTrigger = null;
    }

    function getLayer(trigger = null) {
      const portal = getPortal(trigger);
      if (layer && layer.isConnected) {
        if (!portal.contains(layer)) portal.appendChild(layer);
        else syncPortalTheme(trigger);
        return layer;
      }
      layer = document.createElement('div');
      layer.id = 'kiln-tooltip-layer';
      layer.className = 'kiln-tooltip';
      layer.setAttribute('role', 'tooltip');
      layer.hidden = true;
      portal.appendChild(layer);
      return layer;
    }

    function positionNow() {
      if (!activeTrigger || !layer || layer.hidden) return;
      const tr = activeTrigger.getBoundingClientRect();
      const tip = layer.getBoundingClientRect();
      const gap = 8;
      const left = Math.max(gap, Math.min(window.innerWidth - tip.width - gap, tr.left + (tr.width - tip.width) / 2));
      const above = tr.top - tip.height - gap;
      const top = above >= gap ? above : tr.bottom + gap;
      layer.style.left = `${Math.round(left)}px`;
      layer.style.top = `${Math.round(top)}px`;
    }

    function hide(immediate = false) {
      clearIntent();
      window.clearTimeout(hideTimer);
      hideTimer = 0;
      const wasVisible = Boolean(activeTrigger && layer && !layer.hidden);
      releaseActiveTrigger();
      if (immediate) warmUntil = 0;
      else if (wasVisible) warmUntil = Date.now() + WARM_WINDOW;
      if (!layer) return;
      layer.classList.remove('is-visible', 'is-gliding');
      if (immediate || reducedMotion()) {
        layer.hidden = true;
        return;
      }
      hideTimer = window.setTimeout(() => {
        hideTimer = 0;
        if (!activeTrigger && layer) layer.hidden = true;
      }, 140);
    }

    function show(trigger, { glide = false } = {}) {
      const text = trigger?.getAttribute('data-kiln-tooltip') || '';
      if (!text) return;
      clearIntent();
      window.clearTimeout(hideTimer);
      hideTimer = 0;
      const tip = getLayer(trigger);
      const canGlide = glide && !reducedMotion() && !tip.hidden && activeTrigger !== trigger;

      if (activeTrigger !== trigger) {
        releaseActiveTrigger();
        activeTrigger = trigger;
        originalDescribedBy = trigger.getAttribute('aria-describedby');
        const ids = originalDescribedBy ? originalDescribedBy.split(/\s+/).filter(Boolean) : [];
        if (!ids.includes(tip.id)) ids.push(tip.id);
        trigger.setAttribute('aria-describedby', ids.join(' '));
      }

      tip.textContent = text;
      if (canGlide) {
        tip.classList.add('is-gliding', 'is-visible');
        tip.hidden = false;
        positionNow();
        return;
      }

      tip.classList.remove('is-gliding', 'is-visible');
      tip.hidden = false;
      // Measure & position synchronously BEFORE fading in so it NEVER flashes at (0, 0).
      positionNow();
      window.requestAnimationFrame(() => {
        if (activeTrigger === trigger && !tip.hidden) tip.classList.add('is-visible');
      });
    }

    function scheduleHoverShow(trigger) {
      const text = trigger?.getAttribute('data-kiln-tooltip') || '';
      if (!text) return;
      if (activeTrigger === trigger) {
        window.clearTimeout(hideTimer);
        hideTimer = 0;
        return;
      }
      if (isWarm()) {
        show(trigger, { glide: true });
        return;
      }
      clearIntent();
      pendingTrigger = trigger;
      intentTimer = window.setTimeout(() => {
        intentTimer = 0;
        if (pendingTrigger === trigger && trigger.isConnected) {
          pendingTrigger = null;
          show(trigger, { glide: false });
        }
      }, INTENT_DELAY);
    }

    function resolveTrigger(node) {
      if (!(node instanceof Element)) return null;
      return node.closest('[data-kiln-tooltip]');
    }

    registerFloatingController({
      isOpen: () => Boolean(activeTrigger && layer && !layer.hidden),
      close: () => hide(true),
    });

    registerCleanup((scope) => {
      if (pendingTrigger && (!pendingTrigger.isConnected || (scope && scope.contains(pendingTrigger)))) {
        clearIntent();
      }
      if (activeTrigger && (!activeTrigger.isConnected || (scope && scope.contains(activeTrigger)))) {
        hide(true);
      }
      if (!scope && layer && !layer.isConnected) {
        layer = null;
      }
    });

    function bindGlobal() {
      if (bound) return;
      bound = true;

      const reposition = rafThrottle(positionNow);
      window.addEventListener('resize', reposition, { passive: true });
      document.addEventListener('scroll', reposition, { capture: true, passive: true });

      document.addEventListener('mouseenter', (event) => {
        if (!(event.target instanceof Element)) return;
        if (!event.target.matches('[data-kiln-tooltip]')) return;
        if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
        scheduleHoverShow(event.target);
      }, true);

      document.addEventListener('mouseleave', (event) => {
        if (pendingTrigger && event.target === pendingTrigger) {
          clearIntent();
          return;
        }
        if (activeTrigger && event.target === activeTrigger) hide();
      }, true);

      document.addEventListener('focusin', (event) => {
        const trigger = resolveTrigger(event.target);
        if (trigger) show(trigger, { glide: isWarm() });
      });

      document.addEventListener('focusout', () => {
        if (activeTrigger) hide();
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && activeTrigger && !event.defaultPrevented) {
          event.preventDefault();
          event.stopPropagation();
          hide(true);
        }
      });
    }

    registerModule(() => {
      bindGlobal();
    });
  })();
  /* === 08-forms.js === */
  /* Forms, Clipboard Copy, Secret Toggle, Search Clear, Segmented, Dropzone, Table Selection/Sort/Overflow & Cleanup */
  const formsApi = (() => {
    const formEntries = new Map();
    const tableSelectCleanups = new Map();
    let leaving = false;
    let beforeUnloadBound = false;
    let globalListenersBound = false;

    function serializeForm(form) {
      const params = new URLSearchParams(new FormData(form));
      const unnamed = form.elements ? Array.from(form.elements) : [];
      for (let i = 0; i < unnamed.length; i += 1) {
        const el = unnamed[i];
        if (!el || el.disabled || el.name) continue;
        const tag = el.tagName;
        if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') continue;
        const type = (el.type || '').toLowerCase();
        if (type === 'button' || type === 'submit' || type === 'reset' || type === 'image' || type === 'file') continue;
        const key = `__kiln_unnamed_${el.id || i}`;
        if (type === 'checkbox' || type === 'radio') {
          if (el.checked) params.append(key, el.value || 'on');
        } else if (tag === 'SELECT' && el.multiple) {
          for (const opt of Array.from(el.selectedOptions)) params.append(key, opt.value);
        } else {
          params.append(key, el.value);
        }
      }
      params.sort();
      return params.toString();
    }

    function hasUnsavedChanges() {
      if (leaving) return false;
      for (const entry of formEntries.values()) {
        if (entry.form.isConnected && entry.dirty && !entry.submitting) return true;
      }
      return false;
    }

    function onBeforeUnload(event) {
      if (!hasUnsavedChanges()) return;
      event.preventDefault();
      event.returnValue = '';
    }

    function syncBeforeUnload() {
      const shouldGuard = hasUnsavedChanges();
      if (shouldGuard && !beforeUnloadBound) {
        window.addEventListener('beforeunload', onBeforeUnload);
        beforeUnloadBound = true;
      } else if (!shouldGuard && beforeUnloadBound) {
        window.removeEventListener('beforeunload', onBeforeUnload);
        beforeUnloadBound = false;
      }
    }

    function markClean(form) {
      const entry = formEntries.get(form);
      if (!entry) return;
      const wasDirty = entry.dirty;
      entry.baseline = serializeForm(form);
      entry.dirty = false;
      form.classList.remove('is-dirty');
      form.dataset.dirty = 'false';
      if (wasDirty) {
        form.dispatchEvent(new CustomEvent('kiln:dirty-change', { bubbles: true, detail: { dirty: false } }));
      }
      syncBeforeUnload();
    }

    function isDirty(form) {
      return formEntries.get(form)?.dirty === true;
    }

    function copyText(text, options = {}) {
      const successMsg = options.successMessage || t('copySuccess');
      const errorMsg = options.errorMessage || t('copyError');
      const showToast = options.toast !== false;

      const done = (ok) => {
        if (showToast) {
          toastApi.show({
            id: 'kiln-copy-feedback',
            type: ok ? 'success' : 'error',
            title: ok ? successMsg : errorMsg,
          });
        }
        return ok;
      };

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(fallbackCopy(text)));
      }
      return Promise.resolve(done(fallbackCopy(text)));
    }

    function fallbackCopy(text) {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      helper.remove();
      return ok;
    }

    function smoothRemove(el) {
      if (!el) return;
      if (reducedMotion() || typeof el.animate !== 'function') {
        el.remove();
        return;
      }
      el.classList.add('is-removing');
      const isTag = el.classList.contains('kiln-tag');
      if (isTag) {
        const rect = el.getBoundingClientRect();
        el.style.overflow = 'hidden';
        const anim = el.animate(
          [
            { opacity: 1, transform: 'scale(1)', width: `${rect.width}px` },
            { opacity: 0, transform: 'scale(0.84)', width: '0px', paddingLeft: '0px', paddingRight: '0px', marginLeft: '0px', marginRight: '0px', borderWidth: '0px' },
          ],
          { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
        );
        anim.onfinish = () => el.remove();
        return;
      }
      const styles = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      el.style.overflow = 'hidden';
      const anim = el.animate(
        [
          {
            opacity: 1,
            height: `${rect.height}px`,
            paddingTop: styles.paddingTop,
            paddingBottom: styles.paddingBottom,
            marginTop: styles.marginTop,
            marginBottom: styles.marginBottom,
            transform: 'translateY(0)',
          },
          {
            opacity: 0,
            height: '0px',
            paddingTop: '0px',
            paddingBottom: '0px',
            marginTop: '0px',
            marginBottom: '0px',
            borderTopWidth: '0px',
            borderBottomWidth: '0px',
            transform: 'translateY(-4px)',
          },
        ],
        { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
      );
      anim.onfinish = () => el.remove();
    }

    function syncTableWrapOverflow(wrap) {
      if (!(wrap instanceof HTMLElement)) return;
      const overflows = wrap.clientWidth > 0 && wrap.scrollWidth > wrap.clientWidth + 1;
      if (overflows) wrap.setAttribute('tabindex', '0');
      else wrap.removeAttribute('tabindex');
      // Only reveal adjacent scroll hint when table genuinely overflows!
      const prev = wrap.previousElementSibling;
      if (prev && prev.classList.contains('kiln-table-scroll-hint')) {
        prev.classList.toggle('is-visible', overflows);
      }
    }

    registerCleanup((scope) => {
      for (const [form] of [...formEntries]) {
        if (!form.isConnected || (scope && scope.contains(form))) {
          formEntries.get(form).controller.abort();
          formEntries.delete(form);
        }
      }
      for (const [container, cleanup] of [...tableSelectCleanups]) {
        if (!container.isConnected || (scope && scope.contains(container))) {
          cleanup();
          tableSelectCleanups.delete(container);
        }
      }
      syncBeforeUnload();
    });

    function bindGlobal() {
      if (globalListenersBound) return;
      globalListenersBound = true;

      document.addEventListener('click', async (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        // Dismissible notice (smooth fade)
        const dismissBtn = target.closest('[data-kiln-notice-dismiss]');
        if (dismissBtn) {
          smoothRemove(dismissBtn.closest('.kiln-notice'));
          return;
        }

        // Removable tag (smooth fade)
        const tagRemove = target.closest('[data-kiln-tag-remove]');
        if (tagRemove) {
          const tag = tagRemove.closest('.kiln-tag');
          if (tag) {
            tag.dispatchEvent(new CustomEvent('kiln:tag-remove', { bubbles: true }));
            smoothRemove(tag);
          }
          return;
        }

        // Copy button (race-free icon cache & timer cleanup)
        const copyBtn = target.closest('[data-kiln-copy], [data-copy-value]');
        if (copyBtn) {
          event.preventDefault();
          const value = copyBtn.dataset.kilnCopy ?? copyBtn.dataset.copyValue ?? '';
          const ok = await copyText(value, {
            successMessage: copyBtn.dataset.copySuccess || t('copySuccess'),
            errorMessage: copyBtn.dataset.copyError || t('copyError'),
          });
          if (ok) {
            if (copyBtn._kilnCopyTimer) {
              window.clearTimeout(copyBtn._kilnCopyTimer);
              copyBtn._kilnCopyTimer = null;
            }
            copyBtn.classList.add('is-copied');
            const useEl = copyBtn.querySelector('use');
            if (useEl) {
              if (!copyBtn.dataset.kilnOrigIcon) {
                const cur = useEl.getAttribute('href') || '';
                if (cur) copyBtn.dataset.kilnOrigIcon = cur.replace(/#circle-check$/, '#copy');
              }
              const orig = copyBtn.dataset.kilnOrigIcon || '';
              if (orig) useEl.setAttribute('href', orig.replace(/#[^#]+$/, '#circle-check'));
            }
            copyBtn._kilnCopyTimer = window.setTimeout(() => {
              copyBtn._kilnCopyTimer = null;
              if (useEl && copyBtn.dataset.kilnOrigIcon) {
                useEl.setAttribute('href', copyBtn.dataset.kilnOrigIcon);
              }
              copyBtn.classList.remove('is-copied');
            }, 1600);
          }
          return;
        }

        // Sortable table column header
        const sortBtn = target.closest('.kiln-table__sort');
        if (sortBtn) {
          const th = sortBtn.closest('th');
          const table = sortBtn.closest('table');
          if (th && table) {
            const current = th.getAttribute('aria-sort');
            const next = current === 'ascending' ? 'descending' : 'ascending';
            table.querySelectorAll('th[aria-sort]').forEach((cell) => {
              if (cell !== th) cell.setAttribute('aria-sort', 'none');
            });
            th.setAttribute('aria-sort', next);
            const colIdx = [...th.parentElement.children].indexOf(th);
            const key = sortBtn.dataset.sortKey || String(colIdx);
            if (table.hasAttribute('data-kiln-sort-client') && table.tBodies[0]) {
              const tbody = table.tBodies[0];
              const rows = [...tbody.rows];
              rows.sort((a, b) => {
                const va = a.cells[colIdx]?.dataset.sortValue ?? a.cells[colIdx]?.textContent?.trim() ?? '';
                const vb = b.cells[colIdx]?.dataset.sortValue ?? b.cells[colIdx]?.textContent?.trim() ?? '';
                const na = Number(va.replace(/,/g, ''));
                const nb = Number(vb.replace(/,/g, ''));
                const cmp = !Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== ''
                  ? na - nb
                  : va.localeCompare(vb, 'zh-CN');
                return next === 'ascending' ? cmp : -cmp;
              });
              rows.forEach((r) => tbody.appendChild(r));
            }
            table.dispatchEvent(new CustomEvent('kiln:sort', { bubbles: true, detail: { key, direction: next } }));
          }
          return;
        }

        // Unsaved link navigation guard
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (!hasUnsavedChanges()) return;
        const link = target.closest('a[href]');
        if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
        if (!['http:', 'https:'].includes(link.protocol)) return;
        const dest = new URL(link.href);
        const curr = new URL(window.location.href);
        if (dest.hash && dest.origin === curr.origin && dest.pathname === curr.pathname && dest.search === curr.search) return;

        event.preventDefault();
        const confirmed = await overlayEngine.confirm({
          title: t('unsavedLeaveTitle'),
          description: t('unsavedLeaveDesc'),
          body: t('unsavedLeaveBody'),
          confirmLabel: t('unsavedLeaveConfirm'),
          warning: true,
          danger: false,
        }, link.closest('[inert]') ? document.activeElement : link);
        if (!confirmed) return;
        leaving = true;
        syncBeforeUnload();
        window.location.assign(dest.href);
      });
    }

    const aiUndoHistory = new WeakMap();

    function getAiFieldInput(field) {
      return field ? field.querySelector('input.kiln-input, textarea.kiln-textarea') : null;
    }

    function setAiFieldLoading(field, loading) {
      const el = typeof field === 'string' ? document.querySelector(field) : field;
      if (!el) return;
      const isBusy = Boolean(loading);
      el.classList.toggle('is-loading', isBusy);
      el.setAttribute('aria-busy', isBusy ? 'true' : 'false');
      const input = getAiFieldInput(el);
      if (input) {
        if (isBusy) {
          if (!input.hasAttribute('data-kiln-ai-prev-ro')) {
            input.setAttribute('data-kiln-ai-prev-ro', input.readOnly ? '1' : '0');
          }
          input.readOnly = true;
        } else {
          const prevRo = input.getAttribute('data-kiln-ai-prev-ro');
          if (prevRo !== null) {
            input.readOnly = prevRo === '1';
            input.removeAttribute('data-kiln-ai-prev-ro');
          }
        }
      }
      el.querySelectorAll('[data-kiln-ai-trigger], [data-kiln-ai-action], [data-kiln-ai-undo]').forEach((btn) => {
        btn.disabled = isBusy;
      });
    }

    function applyAiFieldResult(field, nextValue) {
      const el = typeof field === 'string' ? document.querySelector(field) : field;
      if (!el) return;
      const input = getAiFieldInput(el);
      if (!input) return;
      const prevValue = input.value;
      aiUndoHistory.set(el, prevValue);
      input.value = String(nextValue ?? '');
      const undoBtn = el.querySelector('[data-kiln-ai-undo]');
      if (undoBtn) {
        undoBtn.hidden = false;
        el.classList.add('has-undo');
      }
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function undoAiField(field) {
      const el = typeof field === 'string' ? document.querySelector(field) : field;
      if (!el || !aiUndoHistory.has(el)) return;
      const input = getAiFieldInput(el);
      if (!input) return;
      input.value = aiUndoHistory.get(el);
      aiUndoHistory.delete(el);
      const undoBtn = el.querySelector('[data-kiln-ai-undo]');
      if (undoBtn) undoBtn.hidden = true;
      el.classList.remove('has-undo');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }

    registerModule((scope) => {
      bindGlobal();

      // 1. Progress bars
      queryAllWithSelf(scope, '[data-kiln-progress], [data-progress-value]').forEach((el) => {
        const raw = el.dataset.kilnProgress ?? el.dataset.progressValue ?? '0';
        const val = Math.min(100, Math.max(0, Number(raw) || 0));
        el.style.setProperty('--kiln-progress', `${val}%`);
      });

      // 2. Table overflow tabindex & real-overflow scroll hint
      queryAllWithSelf(scope, '.kiln-table-wrap').forEach(wrap => {
        syncTableWrapOverflow(wrap);
        watchSize(wrap, () => syncTableWrapOverflow(wrap));
        const table = wrap.querySelector('.kiln-table');
        if (table) watchSize(table, () => syncTableWrapOverflow(wrap));
      });

      // 3. Table select-all + bulk bar (memory tri-state cycle & first-column pointer drag-swipe)
      queryAllWithSelf(scope, '[data-kiln-table-select]').forEach((container) => {
        if (container.dataset.kilnTableSelectReady === 'true') return;
        container.dataset.kilnTableSelectReady = 'true';
        const selectCtrl = new AbortController();
        const { signal } = selectCtrl;
        let activeDragCtrl = null;
        tableSelectCleanups.set(container, () => {
          activeDragCtrl?.abort();
          activeDragCtrl = null;
          selectCtrl.abort();
          container.classList.remove('is-swiping-check');
          delete container.dataset.kilnTableSelectReady;
        });

        const master = container.querySelector('[data-kiln-select-all]');
        const bulkBar = container.querySelector('[data-kiln-bulk-bar]');
        const countEl = container.querySelector('[data-kiln-bulk-count]');
        const clearBtn = container.querySelector('[data-kiln-bulk-clear]');

        const getVisibleChecks = () =>
          [...container.querySelectorAll('tbody input[type="checkbox"][data-kiln-row-check]')].filter(
            (c) => !c.disabled && !c.closest('tr[hidden]')
          );

        let savedPartial = null;
        const rememberPartialIfAny = () => {
          const vis = getVisibleChecks();
          const chk = vis.filter((c) => c.checked);
          if (chk.length > 0 && chk.length < vis.length) {
            savedPartial = new Set(chk);
          } else {
            savedPartial = null;
          }
        };

        let transition;
        const syncSelection = () => {
          const visibleChecks = getVisibleChecks();
          const checked = visibleChecks.filter((c) => c.checked);
          container.querySelectorAll('tbody input[type="checkbox"][data-kiln-row-check]').forEach((c) => {
            c.closest('tr')?.classList.toggle('is-selected', !c.disabled && c.checked && !c.closest('tr[hidden]'));
          });
          if (master) {
            master.checked = visibleChecks.length > 0 && checked.length === visibleChecks.length;
            master.indeterminate = checked.length > 0 && checked.length < visibleChecks.length;
          }
          if (bulkBar) {
            const show = checked.length > 0;
            // A re-selection must invalidate the pending hide, even if the bar is still visible.
            if (transition && transition.show !== show) {
              transition.animation.cancel();
              transition = null;
            }
            bulkBar.inert = !show;
            if (!transition && bulkBar.hidden === show) {
              bulkBar.hidden = false;
              if (reducedMotion() || typeof bulkBar.animate !== 'function') {
                bulkBar.hidden = !show;
              } else {
                const styles = getComputedStyle(bulkBar);
                const full = { height: `${bulkBar.offsetHeight}px`, paddingTop: styles.paddingTop, paddingBottom: styles.paddingBottom, opacity: 1, overflow: 'hidden' };
                const empty = { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0, overflow: 'hidden' };
                const animation = bulkBar.animate(show ? [empty, full] : [full, empty], {
                  duration: show ? 200 : 170, easing: show ? 'ease-out' : 'ease-in',
                });
                transition = { animation, show };
                animation.onfinish = () => {
                  if (transition?.animation !== animation) return;
                  transition = null;
                  bulkBar.hidden = !show;
                };
              }
            }
          }
          if (countEl) countEl.textContent = String(checked.length);
          container.dispatchEvent(new CustomEvent('kiln:selection-change', {
            bubbles: true,
            detail: { count: checked.length, values: checked.map((c) => c.value) },
          }));
        };

        master?.addEventListener('change', () => {
          const vis = getVisibleChecks();
          if (!vis.length) {
            syncSelection();
            return;
          }
          const prevChecked = vis.filter((c) => c.checked);
          if (prevChecked.length > 0 && prevChecked.length < vis.length) {
            savedPartial = new Set(prevChecked);
            vis.forEach((c) => { c.checked = true; });
          } else if (prevChecked.length === vis.length) {
            vis.forEach((c) => { c.checked = false; });
          } else {
            const restorable = savedPartial ? vis.filter((c) => savedPartial.has(c)) : [];
            if (restorable.length > 0 && restorable.length < vis.length) {
              vis.forEach((c) => { c.checked = savedPartial.has(c); });
            } else {
              vis.forEach((c) => { c.checked = true; });
            }
          }
          syncSelection();
        }, { signal });

        container.addEventListener('change', (event) => {
          if (event.target instanceof Element && event.target.matches('[data-kiln-row-check]')) {
            rememberPartialIfAny();
            syncSelection();
          }
        }, { signal });

        let suppressNextClick = false;
        container.addEventListener('click', (event) => {
          if (!suppressNextClick) return;
          suppressNextClick = false;
          event.preventDefault();
          event.stopPropagation();
        }, { capture: true, signal });

        container.addEventListener('pointerdown', (event) => {
          if (event.button != null && event.button !== 0) return;
          const cell = event.target instanceof Element ? event.target.closest('tbody .is-check') : null;
          if (!cell || !container.contains(cell)) return;
          const startCheck = cell.querySelector('input[type="checkbox"][data-kiln-row-check]');
          if (!startCheck || startCheck.disabled || startCheck.closest('tr[hidden]')) return;
          const vis = getVisibleChecks();
          const startIdx = vis.indexOf(startCheck);
          if (startIdx < 0 || vis.length < 2) return;

          activeDragCtrl?.abort();
          const dragCtrl = new AbortController();
          activeDragCtrl = dragCtrl;
          const targetState = !startCheck.checked;
          let lastIdx = startIdx;
          let swiping = false;

          const resolveRowIndex = (ev) => {
            const tr = ev.target instanceof Element ? ev.target.closest('tbody tr') : null;
            if (tr && container.contains(tr)) {
              const chk = tr.querySelector('input[type="checkbox"][data-kiln-row-check]');
              const idx = vis.indexOf(chk);
              if (idx >= 0) return idx;
            }
            if (typeof ev.clientY === 'number') {
              for (let i = 0; i < vis.length; i += 1) {
                const r = vis[i].closest('tr')?.getBoundingClientRect?.();
                if (r && r.height > 0 && ev.clientY >= r.top && ev.clientY <= r.bottom) return i;
              }
            }
            return -1;
          };

          document.addEventListener('pointermove', (ev) => {
            const idx = resolveRowIndex(ev);
            if (idx < 0) return;
            if (!swiping && idx === startIdx) return;
            let changed = false;
            if (!swiping) {
              swiping = true;
              container.classList.add('is-swiping-check');
              if (startCheck.checked !== targetState) {
                startCheck.checked = targetState;
                changed = true;
              }
            }
            const lo = Math.min(lastIdx, idx);
            const hi = Math.max(lastIdx, idx);
            for (let i = lo; i <= hi; i += 1) {
              if (vis[i].checked !== targetState) {
                vis[i].checked = targetState;
                changed = true;
              }
            }
            lastIdx = idx;
            if (changed) {
              rememberPartialIfAny();
              syncSelection();
            }
          }, { signal: dragCtrl.signal });

          const finishSwipe = () => {
            dragCtrl.abort();
            if (activeDragCtrl === dragCtrl) activeDragCtrl = null;
            if (!swiping) return;
            container.classList.remove('is-swiping-check');
            suppressNextClick = true;
            window.setTimeout(() => { suppressNextClick = false; }, 0);
            rememberPartialIfAny();
            syncSelection();
          };

          document.addEventListener('pointerup', finishSwipe, { signal: dragCtrl.signal });
          document.addEventListener('pointercancel', finishSwipe, { signal: dragCtrl.signal });
        }, { signal });

        container.addEventListener('kiln:table-sync', syncSelection, { signal });

        clearBtn?.addEventListener('click', () => {
          savedPartial = null;
          container.querySelectorAll('tbody input[type="checkbox"][data-kiln-row-check]').forEach((c) => { c.checked = false; });
          syncSelection();
        }, { signal });

        rememberPartialIfAny();
        syncSelection();
      });

      // 4. Search input clear button (with form reset sync)
      queryAllWithSelf(scope, '.kiln-search').forEach((wrap) => {
        if (wrap.dataset.kilnSearchReady === 'true') return;
        wrap.dataset.kilnSearchReady = 'true';
        const input = wrap.querySelector('input');
        const clearBtn = wrap.querySelector('.kiln-search__clear');
        if (!input || !clearBtn) return;
        const sync = () => { clearBtn.hidden = input.value.length === 0; };
        input.addEventListener('input', sync);
        input.form?.addEventListener('reset', () => window.setTimeout(sync, 0));
        clearBtn.addEventListener('click', () => {
          input.value = '';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          input.focus();
        });
        sync();
      });

      // 5. Secret field reveal toggle (with form reset sync back to password)
      queryAllWithSelf(scope, '.kiln-secret').forEach((wrap) => {
        if (wrap.dataset.kilnSecretReady === 'true') return;
        wrap.dataset.kilnSecretReady = 'true';
        const input = wrap.querySelector('input');
        const toggle = wrap.querySelector('[data-kiln-secret-toggle]');
        if (!input || !toggle) return;
        const useEl = toggle.querySelector('use');

        const sync = () => {
          const hasContent = input.value !== '' || input.dataset.secretConfigured === 'true';
          toggle.hidden = !hasContent;
          wrap.classList.toggle('has-toggle', hasContent);
          const visible = input.type === 'text';
          const label = visible
            ? (toggle.dataset.hideLabel || t('hideSecret'))
            : (toggle.dataset.showLabel || t('showSecret'));
          toggle.setAttribute('aria-label', label);
          toggle.setAttribute('title', label);
          if (useEl) {
            const href = useEl.getAttribute('href') || `${resolveSpriteUrl()}#eye`;
            useEl.setAttribute('href', `${href.split('#')[0]}#${visible ? 'eye-off' : 'eye'}`);
          }
        };

        toggle.addEventListener('click', () => {
          if (!input.value) return;
          input.type = input.type === 'text' ? 'password' : 'text';
          sync();
        });
        input.addEventListener('input', () => {
          if (!input.value) input.type = 'password';
          sync();
        });
        input.form?.addEventListener('reset', () => {
          window.setTimeout(() => {
            input.type = 'password';
            sync();
          }, 0);
        });
        sync();
      });

      // 6. Segmented controls (with GPU-accelerated sliding pill indicator)
      queryAllWithSelf(scope, '[data-kiln-segmented]').forEach((group) => {
        if (group.dataset.kilnSegmentedReady === 'true') return resizeMounts.get(group)?.();
        group.dataset.kilnSegmentedReady = 'true';
        const items = [...group.querySelectorAll('.kiln-segmented__item')];
        if (!items.length) return;

        const thumb = document.createElement('span');
        thumb.className = 'kiln-segmented__thumb is-instant';
        thumb.setAttribute('aria-hidden', 'true');
        group.prepend(thumb);

        const syncThumb = (instant = false) => {
          const activeBtn = items.find((b) => b.classList.contains('is-active') || b.getAttribute('aria-pressed') === 'true');
          if (!activeBtn || activeBtn.offsetWidth === 0) return;
          group.classList.add('has-thumb');
          thumb.classList.toggle('is-instant', instant || reducedMotion());
          thumb.style.width = `${activeBtn.offsetWidth}px`;
          thumb.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
          if (instant) {
            void thumb.offsetWidth;
            thumb.classList.remove('is-instant');
          }
        };

        items.forEach((btn) => {
          btn.addEventListener('click', () => {
            items.forEach((other) => {
              const active = other === btn;
              other.classList.toggle('is-active', active);
              other.setAttribute('aria-pressed', String(active));
            });
            syncThumb(false);
            group.dispatchEvent(new CustomEvent('kiln:change', {
              bubbles: true,
              detail: { value: btn.dataset.value ?? btn.textContent?.trim() ?? '' },
            }));
          });
        });

        watchSize(group, () => syncThumb(true));
        syncThumb(true);
        window.requestAnimationFrame(() => syncThumb(true));
      });

      // 7. File Dropzones
      queryAllWithSelf(scope, '[data-kiln-dropzone]').forEach((zone) => {
        if (zone.dataset.kilnDropzoneReady === 'true') return;
        zone.dataset.kilnDropzoneReady = 'true';
        const input = zone.querySelector('input[type="file"]');
        const fileList = zone.querySelector('[data-kiln-dropzone-files]');
        if (!input) return;

        const renderFiles = () => {
          if (!fileList) return;
          fileList.replaceChildren();
          [...(input.files || [])].forEach((file) => {
            const tag = document.createElement('span');
            tag.className = 'kiln-tag kiln-tag--primary';
            const kb = Math.max(1, Math.round(file.size / 1024));
            tag.textContent = `${file.name} (${kb} KB)`;
            fileList.appendChild(tag);
          });
        };

        ['dragenter', 'dragover'].forEach((ev) => {
          zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('is-dragover'); });
        });
        ['dragleave', 'drop'].forEach((ev) => {
          zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('is-dragover'); });
        });
        zone.addEventListener('drop', (e) => {
          if (e.dataTransfer?.files?.length) {
            input.files = e.dataTransfer.files;
            input.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
        input.addEventListener('change', renderFiles);
      });

      // 8. Unsaved form guard
      queryAllWithSelf(scope, 'form[data-kiln-unsaved-guard]').forEach((form) => {
        if (formEntries.has(form)) return;
        const controller = new AbortController();
        const { signal } = controller;
        const entry = { form, controller, submitting: false, baseline: serializeForm(form), dirty: false };
        formEntries.set(form, entry);

        const sync = () => {
          const dirty = serializeForm(form) !== entry.baseline;
          const changed = dirty !== entry.dirty;
          entry.dirty = dirty;
          form.classList.toggle('is-dirty', dirty);
          form.dataset.dirty = dirty ? 'true' : 'false';
          if (changed) {
            form.dispatchEvent(new CustomEvent('kiln:dirty-change', { bubbles: true, detail: { dirty } }));
          }
          syncBeforeUnload();
        };

        form.addEventListener('input', sync, { signal });
        form.addEventListener('change', sync, { signal });
        form.addEventListener('reset', () => queueMicrotask(() => { if (!signal.aborted) sync(); }), { signal });
        form.addEventListener('kiln:form-clean', () => markClean(form), { signal });
        form.addEventListener('kiln:modal-discard', () => form.reset(), { signal });
        // A successful native navigation skips only the form being submitted.
        // Never clear the dirty baseline just because a submit event fired.
        form.addEventListener('submit', (event) => {
          if (event.defaultPrevented || (form.target && form.target !== '_self')) return;
          entry.submitting = true;
          queueMicrotask(() => { if (event.defaultPrevented) entry.submitting = false; });
          window.setTimeout(() => { entry.submitting = false; }, 0);
        }, { signal });
        sync();
      });
      // 9. AI-assisted input & textarea fields
      queryAllWithSelf(scope, '[data-kiln-ai-field]').forEach((field) => {
        if (field.dataset.kilnAiReady === 'true') return;
        field.dataset.kilnAiReady = 'true';
        const input = getAiFieldInput(field);

        field.querySelectorAll('[data-kiln-ai-trigger], [data-kiln-ai-action]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (field.classList.contains('is-loading') || btn.disabled) return;
            const action = btn.getAttribute('data-kiln-ai-action') || 'assist';
            field.dispatchEvent(new CustomEvent('kiln:ai-trigger', {
              bubbles: true,
              detail: {
                action,
                field,
                input,
                trigger: btn,
                value: input ? input.value : '',
              },
            }));
          });
        });

        const undoBtn = field.querySelector('[data-kiln-ai-undo]');
        if (undoBtn) {
          undoBtn.addEventListener('click', () => undoAiField(field));
        }
      });
    });

    return {
      markClean,
      isDirty,
      copy: copyText,
      aiField: {
        setLoading: setAiFieldLoading,
        applyResult: applyAiFieldResult,
        undo: undoAiField,
      },
      syncTables: () => document.querySelectorAll('.kiln-table-wrap').forEach(syncTableWrapOverflow),
    };
  })();
  /* === 09-patterns.js === */
  const localPreviews = new Map();
  registerCleanup((scope) => {
    for (const [picker, revoke] of localPreviews) {
      if (!picker.isConnected || scope?.contains(picker)) revoke();
    }
  });
  /* High-Frequency Admin Component Controllers:
     Sticky Save Bar, Tag Input, Repeater, Media Picker, Color Input, Char Meter, SERP Preview, Card Tabs & Lightbox */
  (() => {
    const saveBarAnims = new WeakMap();
    const patternCleanups = new Map();

    registerCleanup((scope) => {
      for (const [node, abort] of [...patternCleanups]) {
        if (!node.isConnected || (scope && scope.contains(node))) {
          abort();
          patternCleanups.delete(node);
        }
      }
    });

    function setSaveBarVisible(bar, show) {
      if (!bar) return;
      const prev = saveBarAnims.get(bar);
      if (prev) {
        prev.cancel();
        saveBarAnims.delete(bar);
      }
      if (show) {
        if (!bar.hidden) return;
        bar.hidden = false;
        if (reducedMotion() || typeof bar.animate !== 'function') return;
        const anim = bar.animate(
          [
            { opacity: 0, transform: 'translateY(14px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
        );
        saveBarAnims.set(bar, anim);
        anim.onfinish = () => saveBarAnims.delete(bar);
      } else {
        if (bar.hidden) return;
        if (reducedMotion() || typeof bar.animate !== 'function') {
          bar.hidden = true;
          return;
        }
        const anim = bar.animate(
          [
            { opacity: 1, transform: 'translateY(0)' },
            { opacity: 0, transform: 'translateY(10px)' },
          ],
          { duration: 160, easing: 'cubic-bezier(0.4, 0, 0.85, 0.15)' }
        );
        saveBarAnims.set(bar, anim);
        anim.onfinish = () => {
          bar.hidden = true;
          saveBarAnims.delete(bar);
        };
      }
    }

    function normalizeHex(raw) {
      const clean = String(raw || '').trim().replace(/^#/, '');
      if (/^[0-9a-fA-F]{3}$/.test(clean)) {
        return `#${clean.split('').map((c) => c + c).join('').toLowerCase()}`;
      }
      if (/^[0-9a-fA-F]{6}$/.test(clean)) {
        return `#${clean.toLowerCase()}`;
      }
      return null;
    }

    function hexToRgb(hex) {
      const norm = normalizeHex(hex);
      if (!norm) return null;
      return [
        parseInt(norm.slice(1, 3), 16),
        parseInt(norm.slice(3, 5), 16),
        parseInt(norm.slice(5, 7), 16),
      ];
    }

    function whiteContrastRatio(hex) {
      const rgb = hexToRgb(hex);
      if (!rgb) return 21;
      const lin = rgb.map((c) => {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      const lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
      return 1.05 / (lum + 0.05);
    }

    function rgbToHsl(r, g, b) {
      const rn = r / 255;
      const gn = g / 255;
      const bn = b / 255;
      const max = Math.max(rn, gn, bn);
      const min = Math.min(rn, gn, bn);
      const l = (max + min) / 2;
      if (max === min) return [0, 0, l];
      const d = max - min;
      const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      let h = 0;
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      return [h / 6, s, l];
    }

    function hslToHex(h, s, l) {
      const hue2rgb = (p, q, tVal) => {
        let tv = tVal;
        if (tv < 0) tv += 1;
        if (tv > 1) tv -= 1;
        if (tv < 1 / 6) return p + (q - p) * 6 * tv;
        if (tv < 1 / 2) return q;
        if (tv < 2 / 3) return p + (q - p) * (2 / 3 - tv) * 6;
        return p;
      };
      let r = l;
      let g = l;
      let b = l;
      if (s !== 0) {
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1 / 3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1 / 3);
      }
      const toHex = (v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    function darkenToWhiteAA(hex) {
      const rgb = hexToRgb(hex);
      if (!rgb) return '#3b5bdb';
      const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
      let lo = 0;
      let hi = l;
      for (let i = 0; i < 18; i += 1) {
        const mid = (lo + hi) / 2;
        if (whiteContrastRatio(hslToHex(h, s, mid)) >= 4.55) lo = mid;
        else hi = mid;
      }
      let candidate = hslToHex(h, s, lo);
      while (lo > 0.01 && whiteContrastRatio(candidate) < 4.5) {
        lo = Math.max(0, lo - 0.005);
        candidate = hslToHex(h, s, lo);
      }
      return candidate;
    }

    function insertNodeBefore(parent, node, ref) {
      if (!parent) return;
      if (typeof parent.insertBefore === 'function') {
        parent.insertBefore(node, ref || null);
        return;
      }
      const idx = ref && Array.isArray(parent.children) ? parent.children.indexOf(ref) : -1;
      node.parentNode = parent;
      node.isConnected = parent.isConnected;
      if (idx >= 0) parent.children.splice(idx, 0, node);
      else parent.appendChild(node);
    }

    registerModule((scope) => {
      // 1. Sticky Save Bar bound to form[data-kiln-unsaved-guard]
      queryAllWithSelf(scope, '[data-kiln-save-bar]').forEach((bar) => {
        if (bar.dataset.kilnSaveBarReady === 'true') return;
        bar.dataset.kilnSaveBarReady = 'true';
        const form = bar.closest('form[data-kiln-unsaved-guard]');
        if (!form) return;
        bar.hidden = form.dataset.dirty !== 'true';
        form.addEventListener('kiln:dirty-change', (e) => {
          setSaveBarVisible(bar, Boolean(e.detail?.dirty));
        });
      });

      // 2. Tag Input / Token Field (with in-place 3.2s undo slot on click removal)
      queryAllWithSelf(scope, '[data-kiln-tag-input]').forEach((wrap) => {
        if (wrap.dataset.kilnTagInputReady === 'true') return;
        wrap.dataset.kilnTagInputReady = 'true';
        const tagCtrl = new AbortController();
        const tagSig = { signal: tagCtrl.signal };
        const undoTimers = new Set();
        patternCleanups.set(wrap, () => {
          tagCtrl.abort();
          undoTimers.forEach((id) => window.clearTimeout(id));
          undoTimers.clear();
          wrap.querySelectorAll('[data-kiln-tag-undo]').forEach((el) => el.remove());
          delete wrap.dataset.kilnTagInputReady;
        });

        const list = wrap.querySelector('.kiln-tag-input__list') || wrap;
        const entry = wrap.querySelector('.kiln-tag-input__entry');
        const hiddenInput = wrap.querySelector('input[type="hidden"][data-kiln-tag-value]') || wrap.querySelector('input[type="hidden"]');
        if (!entry) return;

        const values = [];
        const undoEnabled = () => wrap.getAttribute('data-kiln-tag-undo') !== 'off';

        const syncHidden = (emit = true) => {
          if (hiddenInput) {
            hiddenInput.value = values.join(',');
            if (emit) {
              hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
              hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }
          if (emit) {
            wrap.dispatchEvent(new CustomEvent('kiln:tags-change', { bubbles: true, detail: { values: [...values] } }));
          }
        };

        const buildTagEl = (clean) => {
          const tag = document.createElement('span');
          tag.className = 'kiln-tag kiln-tag--primary';
          tag.dataset.tagVal = clean;
          const textSpan = document.createElement('span');
          textSpan.textContent = clean;
          const removeBtn = document.createElement('button');
          removeBtn.type = 'button';
          removeBtn.className = 'kiln-tag__remove';
          removeBtn.setAttribute('aria-label', getI18n(wrap).removeLabel);
          removeBtn.appendChild(createIconSvg('x', 'kiln-icon kiln-icon--sm', wrap));
          removeBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            removeTag(tag, undoEnabled());
          }, tagSig);
          tag.appendChild(textSpan);
          tag.appendChild(removeBtn);
          return tag;
        };

        const mountTag = (text, animate = true) => {
          const clean = text.trim();
          if (!clean || values.includes(clean)) return false;
          values.push(clean);
          const tag = buildTagEl(clean);
          if (list === wrap) insertNodeBefore(wrap, tag, entry);
          else list.appendChild(tag);
          if (animate && !reducedMotion() && typeof tag.animate === 'function') {
            tag.animate(
              [{ opacity: 0, transform: 'scale(0.86)' }, { opacity: 1, transform: 'scale(1)' }],
              { duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
            );
          }
          return true;
        };

        const collapseNode = (el) => {
          if (!el || !el.isConnected) return;
          if (reducedMotion() || typeof el.animate !== 'function') {
            el.remove();
            return;
          }
          const rect = el.getBoundingClientRect();
          el.style.overflow = 'hidden';
          const anim = el.animate(
            [
              { opacity: 1, transform: 'scale(1)', width: `${rect.width}px` },
              { opacity: 0, transform: 'scale(0.84)', width: '0px', paddingLeft: '0px', paddingRight: '0px', borderWidth: '0px' },
            ],
            { duration: 170, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
          );
          anim.onfinish = () => el.remove();
        };

        const removeTag = (tagEl, withUndo = false) => {
          const val = tagEl.dataset.tagVal;
          const idx = values.indexOf(val);
          const restoreIdx = idx >= 0 ? idx : values.length;
          if (idx >= 0) values.splice(idx, 1);
          syncHidden(true);

          if (!withUndo) {
            collapseNode(tagEl);
            return;
          }

          const rect = tagEl.getBoundingClientRect();
          const slotWidth = Math.max(58, Math.round(rect.width || tagEl.offsetWidth || 64));
          const i18n = getI18n(wrap);
          const undoBtn = document.createElement('button');
          undoBtn.type = 'button';
          undoBtn.className = 'kiln-tag-undo';
          undoBtn.setAttribute('data-kiln-tag-undo', '');
          undoBtn.setAttribute('aria-label', `${i18n.tagUndoLabel} ${val}`);
          undoBtn.style.width = `${slotWidth}px`;
          undoBtn.appendChild(createIconSvg('rotate-ccw', 'kiln-icon kiln-icon--sm', wrap));
          const labelSpan = document.createElement('span');
          labelSpan.textContent = i18n.tagUndoLabel;
          undoBtn.appendChild(labelSpan);

          insertNodeBefore(tagEl.parentNode || list, undoBtn, tagEl);
          tagEl.remove();

          const timerId = window.setTimeout(() => {
            undoTimers.delete(timerId);
            collapseNode(undoBtn);
          }, 3200);
          undoTimers.add(timerId);

          undoBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            window.clearTimeout(timerId);
            undoTimers.delete(timerId);
            if (!values.includes(val)) {
              const insertAt = Math.min(restoreIdx, values.length);
              values.splice(insertAt, 0, val);
              const restored = buildTagEl(val);
              insertNodeBefore(undoBtn.parentNode || list, restored, undoBtn);
              undoBtn.remove();
              if (!reducedMotion() && typeof restored.animate === 'function') {
                restored.animate(
                  [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'scale(1)' }],
                  { duration: 160, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
                );
              }
              syncHidden(true);
            } else {
              undoBtn.remove();
            }
          }, tagSig);
        };

        // Adopt any server-rendered tags first (zero hydration CLS), then hydrate missing values from hidden input
        list.querySelectorAll('.kiln-tag[data-tag-val]').forEach((tagEl) => {
          const clean = (tagEl.dataset.tagVal || tagEl.textContent || '').trim();
          if (!clean || values.includes(clean)) return;
          values.push(clean);
          tagEl.querySelector('.kiln-tag__remove')?.addEventListener('click', (ev) => {
            ev.stopPropagation();
            removeTag(tagEl, undoEnabled());
          }, tagSig);
        });
        const initial = (hiddenInput?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
        initial.forEach((v) => mountTag(v, false));
        syncHidden(false);

        const commitEntry = () => {
          const raw = entry.value.trim();
          if (!raw) return;
          let added = false;
          raw.split(/[,，\n]+/).forEach((part) => {
            if (mountTag(part, true)) added = true;
          });
          entry.value = '';
          if (added) syncHidden(true);
        };

        wrap.addEventListener('click', (e) => {
          if (e.target === wrap) entry.focus();
        }, tagSig);
        entry.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ',' || e.key === '，') {
            e.preventDefault();
            commitEntry();
          } else if (e.key === 'Backspace' && entry.value === '') {
            const tags = [...wrap.querySelectorAll('.kiln-tag[data-tag-val]')];
            const last = tags[tags.length - 1];
            if (last) removeTag(last, false);
          }
        }, tagSig);
        entry.addEventListener('blur', commitEntry, tagSig);
      });

      // 3. Repeater (Dynamic Rules / 301 Redirects / Glossary Rows)
      queryAllWithSelf(scope, '[data-kiln-repeater]').forEach((repeater) => {
        if (repeater.dataset.kilnRepeaterReady === 'true') return;
        const list = repeater.querySelector('.kiln-repeater__list');
        const tpl = repeater.querySelector('template[data-kiln-repeater-template]');
        const addBtn = repeater.querySelector('[data-kiln-repeater-add]');
        const countEl = repeater.querySelector('[data-kiln-repeater-count]');
        const minRows = Number(repeater.dataset.minRows || 0);
        if (!list || !tpl) return;
        repeater.dataset.kilnRepeaterReady = 'true';
        const repCtrl = new AbortController();
        const repSig = { signal: repCtrl.signal };
        patternCleanups.set(repeater, () => {
          repCtrl.abort();
          delete repeater.dataset.kilnRepeaterReady;
          repeater.querySelectorAll('[data-kiln-rm-bound]').forEach((b) => delete b.dataset.kilnRmBound);
        });

        let seq = list.querySelectorAll('.kiln-repeater__row').length;

        const syncRows = (emit = false) => {
          const rows = [...list.querySelectorAll('.kiln-repeater__row')];
          if (countEl) countEl.textContent = String(rows.length);
          rows.forEach((row) => {
            const rm = row.querySelector('[data-kiln-repeater-remove]');
            if (rm) rm.disabled = rows.length <= minRows;
          });
          if (emit) {
            repeater.dispatchEvent(new Event('change', { bubbles: true }));
            repeater.dispatchEvent(new CustomEvent('kiln:repeater-change', { bubbles: true, detail: { count: rows.length } }));
          }
        };

        const bindRemove = (row) => {
          const btn = row.querySelector('[data-kiln-repeater-remove]');
          if (!btn || btn.dataset.kilnRmBound === 'true') return;
          btn.dataset.kilnRmBound = 'true';
          btn.addEventListener('click', () => {
            const rows = list.querySelectorAll('.kiln-repeater__row');
            if (rows.length <= minRows) return;
            if (reducedMotion() || typeof row.animate !== 'function') {
              destroyScope(row);
              row.remove();
              syncRows(true);
              return;
            }
            const rect = row.getBoundingClientRect();
            row.style.overflow = 'hidden';
            const anim = row.animate(
              [
                { opacity: 1, height: `${rect.height}px`, transform: 'translateY(0)' },
                { opacity: 0, height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px', transform: 'translateY(-4px)' },
              ],
              { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
            );
            anim.onfinish = () => {
              destroyScope(row);
              row.remove();
              syncRows(true);
            };
          }, repSig);
        };

        list.querySelectorAll('.kiln-repeater__row').forEach(bindRemove);
        syncRows(false);

        addBtn?.addEventListener('click', () => {
          const idx = ++seq;
          const html = tpl.innerHTML.replace(/__INDEX__/g, String(idx));
          const holder = document.createElement('div');
          holder.innerHTML = html.trim();
          const row = holder.firstElementChild;
          if (!row) return;
          list.appendChild(row);
          initAll(row);
          bindRemove(row);
          syncRows(true);

          if (!reducedMotion() && typeof row.animate === 'function') {
            const rect = row.getBoundingClientRect();
            row.style.overflow = 'hidden';
            const anim = row.animate(
              [
                { opacity: 0, height: '0px', transform: 'translateY(-4px)' },
                { opacity: 1, height: `${rect.height}px`, transform: 'translateY(0)' },
              ],
              { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
            );
            anim.onfinish = () => { row.style.overflow = ''; };
          }
          row.querySelector('input, select, textarea')?.focus();
        }, repSig);
      });

      // 4. Media picker with host-provided selection, drag-drop, clipboard paste, lightbox zoom & size guard
      queryAllWithSelf(scope, '[data-kiln-media-picker]').forEach((picker) => {
        if (picker.dataset.kilnMediaReady === 'true') return;
        picker.dataset.kilnMediaReady = 'true';
        if (!picker.hasAttribute('tabindex')) picker.setAttribute('tabindex', '0');

        const thumb = picker.querySelector('.kiln-media-picker__thumb');
        const nameEl = picker.querySelector('.kiln-media-picker__name');
        const hintEl = picker.querySelector('.kiln-media-picker__hint');
        const pickBtn = picker.querySelector('[data-kiln-media-pick]');
        const clearBtn = picker.querySelector('[data-kiln-media-clear]');
        const idInput = picker.querySelector('[data-kiln-media-id]');
        const urlInput = picker.querySelector('[data-kiln-media-url]');
        const i18n = getI18n(picker);
        const emptyName = picker.dataset.kilnEmptyName || i18n.mediaEmptyName;
        const emptyHint = picker.dataset.kilnEmptyHint || hintEl?.textContent || i18n.mediaEmptyHint;
        const maxMb = Number(picker.dataset.kilnMaxMb || 0);

        let objectUrl = null;
        const cleanup = () => {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = null;
          localPreviews.delete(picker);
        };

        const applyMedia = ({ id = '', url = '', filename = '', meta = '' } = {}, emit = true) => {
          if (idInput) idInput.value = String(id || '');
          if (urlInput) urlInput.value = String(url || '');
          const hasMedia = Boolean(url);
          const curI18n = getI18n(picker);
          picker.classList.toggle('has-media', hasMedia);
          picker.classList.remove('is-error');

          if (thumb) {
            if (hasMedia) {
              const image = document.createElement('img');
              image.src = url;
              image.alt = '';
              thumb.replaceChildren(image);
            } else {
              thumb.replaceChildren(createIconSvg('image', 'kiln-icon kiln-icon--lg', picker));
            }
          }
          if (nameEl) nameEl.textContent = hasMedia ? (filename || url.split('/').pop() || curI18n.mediaSelectedName) : emptyName;
          if (hintEl) hintEl.textContent = hasMedia ? (meta || url) : emptyHint;
          if (pickBtn) pickBtn.textContent = hasMedia ? (picker.dataset.kilnReplaceLabel || curI18n.mediaReplaceLabel) : (picker.dataset.kilnPickLabel || curI18n.mediaPickLabel);
          if (clearBtn) clearBtn.hidden = !hasMedia;

          if (emit) {
            (urlInput || idInput || picker).dispatchEvent(new Event('change', { bubbles: true }));
            picker.dispatchEvent(new CustomEvent('kiln:media-change', { bubbles: true, detail: { id, url, filename } }));
          }
        };

        const handleLocalFile = (file) => {
          if (!file) return;
          if (!file.type || !file.type.startsWith('image/')) {
            picker.classList.add('is-error');
            toastEngine.show({ type: 'error', title: '仅支持图片格式（JPG / PNG / WebP / SVG）' }, picker);
            return;
          }
          if (maxMb > 0 && file.size > maxMb * 1024 * 1024) {
            picker.classList.add('is-error');
            toastEngine.show({ type: 'error', title: `图片体积超过 ${maxMb} MB 上限` }, picker);
            return;
          }
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = URL.createObjectURL(file);
          localPreviews.set(picker, cleanup);
          const kb = Math.max(1, Math.round(file.size / 1024));
          const fname = file.name || 'clipboard-image.png';
          const fallbackMeta = `${kb} KB · ${getI18n(picker).mediaLocalPreview}`;
          applyMedia({ id: 'local', url: objectUrl, filename: fname, meta: fallbackMeta });
          if (typeof Image === 'function') {
            const probe = new Image();
            probe.onload = () => {
              if (urlInput?.value === objectUrl && hintEl) {
                hintEl.textContent = `${probe.naturalWidth} × ${probe.naturalHeight} px · ${kb} KB`;
              }
            };
            probe.src = objectUrl;
          }
        };

        // Sync initial media state and clear button visibility
        const initHasMedia = Boolean(urlInput?.value || thumb?.querySelector('img'));
        picker.classList.toggle('has-media', initHasMedia);
        if (clearBtn) clearBtn.hidden = !initHasMedia;

        const triggerPick = () => {
          const ev = new CustomEvent('kiln:media-pick', { bubbles: true, cancelable: true, detail: { apply: applyMedia } });
          if (!picker.dispatchEvent(ev)) return;

          // Static / standalone browser fallback
          const fileInput = document.createElement('input');
          fileInput.type = 'file';
          fileInput.accept = 'image/*';
          fileInput.addEventListener('change', () => handleLocalFile(fileInput.files?.[0]));
          fileInput.click();
        };

        pickBtn?.addEventListener('click', triggerPick);

        thumb?.addEventListener('click', () => {
          const img = thumb.querySelector('img');
          const src = urlInput?.value || img?.getAttribute('src') || '';
          if (src) {
            lightboxApi.open([{ src, caption: nameEl?.textContent?.trim() || '' }], 0, thumb);
          } else {
            triggerPick();
          }
        });

        clearBtn?.addEventListener('click', () => {
          cleanup();
          applyMedia({ id: '', url: '' });
        });

        picker.addEventListener('dragover', (event) => {
          if (!event.dataTransfer) return;
          event.preventDefault();
          picker.classList.add('is-dragover');
        });
        picker.addEventListener('dragleave', () => picker.classList.remove('is-dragover'));
        picker.addEventListener('drop', (event) => {
          event.preventDefault();
          picker.classList.remove('is-dragover');
          const file = event.dataTransfer?.files?.[0];
          if (file) handleLocalFile(file);
        });
        picker.addEventListener('paste', (event) => {
          const item = [...(event.clipboardData?.items || [])].find((it) => it.type && it.type.startsWith('image/'));
          if (!item) return;
          event.preventDefault();
          handleLocalFile(item.getAsFile());
        });
      });

      // 4b. Sortable Gallery Grid ([data-kiln-gallery])
      queryAllWithSelf(scope, '[data-kiln-gallery]').forEach((grid) => {
        if (grid.dataset.kilnGalleryReady === 'true') return;
        grid.dataset.kilnGalleryReady = 'true';
        let draggingTile = null;

        const syncTiles = (emit = false) => {
          const tiles = [...grid.querySelectorAll(':scope > .kiln-gallery-tile')];
          tiles.forEach((tile, idx) => {
            tile.setAttribute('draggable', 'true');
            const badge = tile.querySelector('.kiln-gallery-tile__badge');
            const action = tile.querySelector('.kiln-gallery-tile__action');
            if (badge) badge.hidden = idx !== 0;
            if (action) action.hidden = idx === 0;
          });
          if (emit) {
            grid.dispatchEvent(new CustomEvent('kiln:gallery-change', { bubbles: true, detail: { count: tiles.length, tiles } }));
          }
        };

        grid.addEventListener('click', (event) => {
          const actionBtn = event.target.closest('.kiln-gallery-tile__action');
          if (!actionBtn || !grid.contains(actionBtn)) return;
          const tile = actionBtn.closest('.kiln-gallery-tile');
          const first = grid.querySelector(':scope > .kiln-gallery-tile');
          if (tile && first && tile !== first) {
            grid.insertBefore(tile, first);
            syncTiles(true);
          }
        });

        grid.addEventListener('dragstart', (event) => {
          const tile = event.target.closest('.kiln-gallery-tile');
          if (!tile || !grid.contains(tile)) return;
          draggingTile = tile;
          tile.classList.add('is-dragging');
          if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
        });
        grid.addEventListener('dragend', () => {
          draggingTile = null;
          grid.querySelectorAll('.kiln-gallery-tile').forEach((t) => t.classList.remove('is-dragging', 'is-drop-target'));
        });
        grid.addEventListener('dragover', (event) => {
          if (!draggingTile) return;
          const target = event.target.closest('.kiln-gallery-tile');
          if (!target || target === draggingTile || !grid.contains(target)) return;
          event.preventDefault();
          grid.querySelectorAll('.kiln-gallery-tile.is-drop-target').forEach((t) => { if (t !== target) t.classList.remove('is-drop-target'); });
          target.classList.add('is-drop-target');
        });
        grid.addEventListener('dragleave', (event) => {
          const target = event.target.closest('.kiln-gallery-tile');
          if (target) target.classList.remove('is-drop-target');
        });
        grid.addEventListener('drop', (event) => {
          if (!draggingTile) return;
          const target = event.target.closest('.kiln-gallery-tile');
          if (!target || target === draggingTile || !grid.contains(target)) return;
          event.preventDefault();
          const tiles = [...grid.querySelectorAll(':scope > .kiln-gallery-tile')];
          const fromIdx = tiles.indexOf(draggingTile);
          const toIdx = tiles.indexOf(target);
          if (fromIdx !== -1 && toIdx !== -1) {
            grid.insertBefore(draggingTile, fromIdx < toIdx ? target.nextSibling : target);
            syncTiles(true);
          }
          draggingTile.classList.remove('is-dragging');
          target.classList.remove('is-drop-target');
          draggingTile = null;
        });

        syncTiles(false);
      });

      // 5. Color Input (Native Swatch + Hex Input + Preset Dots + WCAG White-Text Contrast Guard)
      queryAllWithSelf(scope, '[data-kiln-color]').forEach((wrap) => {
        if (wrap.dataset.kilnColorReady === 'true') return;
        wrap.dataset.kilnColorReady = 'true';
        const colorCtrl = new AbortController();
        const colorSig = { signal: colorCtrl.signal };

        const native = wrap.querySelector('input[type="color"]');
        const hexInput = wrap.querySelector('.kiln-color__hex');
        const swatch = wrap.querySelector('.kiln-color__swatch');
        const presets = [...wrap.querySelectorAll('[data-kiln-color-preset]')];
        let currentHex = '#3b5bdb';
        let guardEl = null;
        let guardTextEl = null;

        patternCleanups.set(wrap, () => {
          colorCtrl.abort();
          guardEl?.remove();
          guardEl = null;
          guardTextEl = null;
          delete wrap.dataset.kilnColorReady;
        });

        const ensureGuardEl = () => {
          if (guardEl) return guardEl;
          const i18n = getI18n(wrap);
          guardEl = document.createElement('div');
          guardEl.className = 'kiln-color__guard';
          guardEl.hidden = true;
          guardEl.appendChild(createIconSvg('triangle-alert', 'kiln-icon kiln-icon--sm', wrap));
          guardTextEl = document.createElement('span');
          guardEl.appendChild(guardTextEl);
          const fixBtn = document.createElement('button');
          fixBtn.type = 'button';
          fixBtn.className = 'kiln-color__fix';
          fixBtn.textContent = i18n.colorContrastFix;
          fixBtn.addEventListener('click', () => {
            setColor(darkenToWhiteAA(currentHex), true);
          }, colorSig);
          guardEl.appendChild(fixBtn);
          wrap.appendChild(guardEl);
          return guardEl;
        };

        const syncContrastGuard = (hex) => {
          if (wrap.getAttribute('data-kiln-color-guard') === 'off') {
            if (guardEl) guardEl.hidden = true;
            return;
          }
          const ratio = whiteContrastRatio(hex);
          if (ratio < 4.5) {
            const el = ensureGuardEl();
            if (guardTextEl) guardTextEl.textContent = `${getI18n(wrap).colorContrastWarn} (${ratio.toFixed(1)}:1)`;
            el.hidden = false;
          } else if (guardEl) {
            guardEl.hidden = true;
          }
        };

        const setColor = (raw, emit = true) => {
          const hex = normalizeHex(raw);
          if (!hex) return;
          currentHex = hex;
          if (native && native.value.toLowerCase() !== hex) native.value = hex;
          if (hexInput && hexInput.value.toLowerCase() !== hex) hexInput.value = hex;
          if (swatch) swatch.style.setProperty('--kiln-swatch', hex);
          presets.forEach((btn) => {
            btn.classList.toggle('is-active', normalizeHex(btn.dataset.kilnColorPreset) === hex);
          });
          syncContrastGuard(hex);
          if (emit) {
            (hexInput || native)?.dispatchEvent(new Event('change', { bubbles: true }));
            wrap.dispatchEvent(new CustomEvent('kiln:color-change', { bubbles: true, detail: { value: hex } }));
          }
        };

        setColor(hexInput?.value || native?.value || '#3b5bdb', false);

        native?.addEventListener('input', () => setColor(native.value, true), colorSig);
        hexInput?.addEventListener('input', () => {
          const hex = normalizeHex(hexInput.value);
          if (hex) setColor(hex, true);
        }, colorSig);
        hexInput?.addEventListener('blur', () => {
          if (!normalizeHex(hexInput.value)) {
            hexInput.value = native?.value || '#3b5bdb';
          }
        }, colorSig);
        presets.forEach((btn) => {
          btn.addEventListener('click', () => setColor(btn.dataset.kilnColorPreset, true), colorSig);
        });
      });

      // 6. SEO Character Length Meter
      queryAllWithSelf(scope, '[data-kiln-meter-for]').forEach((meter) => {
        if (meter.dataset.kilnMeterReady === 'true') return;
        meter.dataset.kilnMeterReady = 'true';

        const target = document.getElementById(meter.dataset.kilnMeterFor || '');
        if (!target) return;

        const min = Number(meter.dataset.min || 20);
        const idealMax = Number(meter.dataset.idealMax || 60);
        const max = Number(meter.dataset.max || 70);
        const countEl = meter.querySelector('[data-kiln-meter-count]');
        const statusEl = meter.querySelector('[data-kiln-meter-status]');
        const fillEl = meter.querySelector('.kiln-meter__fill');

        const update = () => {
          const i18n = getI18n(meter);
          const len = (target.value || '').trim().length;
          const pct = Math.min(100, Math.round((len / max) * 100));
          let state = 'low';
          let label = i18n.meterLow;
          if (len > max) {
            state = 'over';
            label = i18n.meterOver;
          } else if (len > idealMax) {
            state = 'warn';
            label = i18n.meterWarn;
          } else if (len >= min) {
            state = 'good';
            label = i18n.meterGood;
          } else if (len === 0) {
            label = i18n.meterEmpty;
          }
          meter.dataset.state = state;
          if (countEl) countEl.textContent = `${len} / ${idealMax} ${i18n.meterCharsUnit}`;
          if (statusEl) statusEl.textContent = label;
          if (fillEl) fillEl.style.setProperty('--kiln-meter-pct', `${pct}%`);
        };

        target.addEventListener('input', update);
        update();
      });

      // 7. Live SEO SERP Preview Card
      queryAllWithSelf(scope, '[data-kiln-serp]').forEach((serp) => {
        if (serp.dataset.kilnSerpReady === 'true') return;
        serp.dataset.kilnSerpReady = 'true';

        const titleSrc = document.getElementById(serp.dataset.serpTitleFor || '');
        const slugSrc = document.getElementById(serp.dataset.serpSlugFor || '');
        const descSrc = document.getElementById(serp.dataset.serpDescFor || '');
        const titleOut = serp.querySelector('.kiln-serp__title');
        const urlOut = serp.querySelector('.kiln-serp__url');
        const descOut = serp.querySelector('.kiln-serp__desc');
        const baseUrl = serp.dataset.serpBaseUrl || 'https://example.com/';

        const sync = () => {
          const i18n = getI18n(serp);
          if (titleSrc && titleOut) {
            titleOut.textContent = titleSrc.value.trim() || serp.dataset.fallbackTitle || i18n.serpFallbackTitle;
          }
          if (slugSrc && urlOut) {
            const slug = slugSrc.value.trim().replace(/^\/+/, '');
            urlOut.textContent = `${baseUrl}${slug}`;
          }
          if (descSrc && descOut) {
            descOut.textContent = descSrc.value.trim() || serp.dataset.fallbackDesc || i18n.serpFallbackDesc;
          }
        };

        [titleSrc, slugSrc, descSrc].forEach((el) => el?.addEventListener('input', sync));
        sync();
      });

      // 8. Unified Card-Top Status Tabs ([data-kiln-card-tabs]) with GPU Sliding Pill Thumb
      queryAllWithSelf(scope, '[data-kiln-card-tabs]').forEach((group) => {
        const list = group.querySelector('.kiln-card__tabs-list');
        if (group.dataset.kilnCardTabsReady === 'true') return resizeMounts.get(list)?.();
        group.dataset.kilnCardTabsReady = 'true';
        const tabs = [...group.querySelectorAll('.kiln-card__tab')];
        if (!tabs.length) {
          delete group.dataset.kilnCardTabsReady;
          return;
        }

        const cardTabsCtrl = new AbortController();
        const cardTabsSig = { signal: cardTabsCtrl.signal };
        let thumb = null;
        if (list) {
          thumb = document.createElement('span');
          thumb.className = 'kiln-card__tabs-thumb is-instant';
          thumb.setAttribute('aria-hidden', 'true');
          list.appendChild(thumb);
        }

        patternCleanups.set(group, () => {
          cardTabsCtrl.abort();
          thumb?.remove();
          list?.classList.remove('has-thumb');
          delete group.dataset.kilnCardTabsReady;
        });

        const syncThumb = (instant = false) => {
          if (!thumb || !list) return;
          const activeBtn = tabs.find(
            (b) => b.classList.contains('is-active') || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true'
          );
          if (!activeBtn || (activeBtn.offsetWidth === 0 && activeBtn.offsetHeight === 0)) return;
          list.classList.add('has-thumb');
          thumb.classList.toggle('is-instant', instant || reducedMotion());
          thumb.style.width = `${activeBtn.offsetWidth}px`;
          thumb.style.height = `${activeBtn.offsetHeight}px`;
          thumb.style.transform = `translate(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px)`;
          if (instant) {
            void thumb.offsetWidth;
            thumb.classList.remove('is-instant');
          }
        };

        const selectTab = (btn, focus = false) => {
          if (!btn || btn.disabled) return;
          tabs.forEach((other) => {
            const active = other === btn;
            other.classList.toggle('is-active', active);
            other.setAttribute('aria-pressed', String(active));
            if (other.getAttribute('role') === 'tab') {
              other.setAttribute('aria-selected', String(active));
              other.setAttribute('tabindex', active ? '0' : '-1');
            }
          });
          syncThumb(false);
          if (focus) btn.focus();
          group.dispatchEvent(new CustomEvent('kiln:change', {
            bubbles: true,
            detail: { value: btn.dataset.value ?? btn.textContent?.trim() ?? '' },
          }));
        };

        tabs.forEach((btn) => {
          btn.addEventListener('click', () => selectTab(btn), cardTabsSig);
          btn.addEventListener('keydown', (event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            const enabled = tabs.filter((t) => !t.disabled);
            if (!enabled.length) return;
            event.preventDefault();
            const cur = enabled.indexOf(btn);
            const nextIdx =
              event.key === 'Home' ? 0
              : event.key === 'End' ? enabled.length - 1
              : event.key === 'ArrowRight' ? (cur + 1) % enabled.length
              : (cur - 1 + enabled.length) % enabled.length;
            selectTab(enabled[nextIdx], true);
          }, cardTabsSig);
        });

        if (list) watchSize(list, () => syncThumb(true));
        syncThumb(true);
        window.requestAnimationFrame(() => syncThumb(true));
      });

      // 10. Declarative Lightbox Triggers ([data-kiln-lightbox])
      queryAllWithSelf(scope, '[data-kiln-lightbox]').forEach((el) => {
        if (el.dataset.kilnLightboxReady === 'true') return;
        el.dataset.kilnLightboxReady = 'true';
        if (!el.matches('button, a, input')) {
          if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
          if (!el.hasAttribute('role') && !el.querySelector('button, a, input')) el.setAttribute('role', 'button');
          el.addEventListener('keydown', (event) => {
            if (event.target !== el || !['Enter', ' '].includes(event.key)) return;
            event.preventDefault();
            el.click();
          });
        }
        el.addEventListener('click', (event) => {
          const control = event.target.closest('button, a, input, [data-kiln-lightbox-ignore]');
          if (control && control !== el) return;
          event.preventDefault();
          const src = el.getAttribute('data-kiln-lightbox') || el.querySelector('img')?.getAttribute('src') || '';
          if (!src) return;
          const group = el.getAttribute('data-kiln-lightbox-group');
          if (group) {
            const nodes = [...(el.closest('.kiln-admin, .kiln-modal, .kiln-drawer') || document).querySelectorAll(`[data-kiln-lightbox-group="${CSS.escape(group)}"]`)];
            const items = nodes.map((n) => ({
              src: n.getAttribute('data-kiln-lightbox') || n.querySelector('img')?.getAttribute('src') || '',
              caption: n.getAttribute('data-kiln-lightbox-caption') || n.querySelector('img')?.getAttribute('alt') || '',
            })).filter((it) => it.src);
            const idx = Math.max(0, nodes.indexOf(el));
            lightboxApi.open(items, idx, el);
          } else {
            lightboxApi.open([{ src, caption: el.getAttribute('data-kiln-lightbox-caption') || el.querySelector('img')?.getAttribute('alt') || '' }], 0, el);
          }
        });
      });
    });
  })();

  /* Full-screen Image Lightbox (zero-dependency, keyboard prev/next/esc) */
  const lightboxApi = (() => {
    let root = null;
    let items = [];
    let index = 0;

    function ensureRoot() {
      if (root && root.isConnected) return root;
      root = document.createElement('div');
      root.className = 'kiln-lightbox';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-label', t('previewLabel'));
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-hidden', 'true');
      root.setAttribute('inert', '');
      root.innerHTML =
        `<button type="button" class="kiln-lightbox__close" data-lb-close aria-label="${t('closeDialog')}">${iconMarkup('x')}</button>` +
        `<button type="button" class="kiln-lightbox__nav kiln-lightbox__nav--prev" data-lb-prev aria-label="${t('previousImage')}" hidden>${iconMarkup('chevron-left')}</button>` +
        `<div class="kiln-lightbox__stage"><img class="kiln-lightbox__img" data-lb-img alt=""></div>` +
        `<button type="button" class="kiln-lightbox__nav kiln-lightbox__nav--next" data-lb-next aria-label="${t('nextImage')}" hidden>${iconMarkup('chevron-right')}</button>` +
        `<div class="kiln-lightbox__bar"><span class="kiln-lightbox__caption" data-lb-caption></span><span class="kiln-lightbox__counter" data-lb-counter></span></div>`;

      root.addEventListener('click', (event) => {
        if (event.target === root || event.target.closest('[data-lb-close]')) {
          close();
        } else if (event.target.closest('[data-lb-prev]')) {
          step(-1);
        } else if (event.target.closest('[data-lb-next]')) {
          step(1);
        }
      });

      root.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          step(-1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          step(1);
        }
      });

      root.addEventListener('kiln:modal-close', () => {
        items = [];
        root.querySelector('[data-lb-img]').removeAttribute('src');
      });
      getPortal().appendChild(root);
      return root;
    }

    function render() {
      if (!root || !items.length) return;
      const cur = items[index] || items[0];
      const img = root.querySelector('[data-lb-img]');
      const cap = root.querySelector('[data-lb-caption]');
      const cnt = root.querySelector('[data-lb-counter]');
      const prev = root.querySelector('[data-lb-prev]');
      const next = root.querySelector('[data-lb-next]');
      if (img) {
        img.src = cur.src;
        img.alt = cur.caption || '';
      }
      if (cap) cap.textContent = cur.caption || cur.src.split('/').pop().split('?')[0] || '';
      if (cnt) cnt.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '';
      if (prev) prev.hidden = items.length <= 1;
      if (next) next.hidden = items.length <= 1;
    }

    function step(delta) {
      if (items.length <= 1) return;
      index = (index + delta + items.length) % items.length;
      render();
    }

    function open(input, startIndex = 0, trigger = document.activeElement) {
      const list = (Array.isArray(input) ? input : [input])
        .map((it) => (typeof it === 'string' ? { src: it, caption: '' } : it))
        .filter((it) => it && it.src);
      if (!list.length) return;
      items = list;
      index = Math.max(0, Math.min(Number(startIndex) || 0, items.length - 1));
      const el = ensureRoot();
      render();
      const owner = feedbackRoot(sourceRoot(trigger));
      el.setAttribute('aria-label', t('previewLabel', owner));
      for (const [control, key] of [['close', 'closeDialog'], ['prev', 'previousImage'], ['next', 'nextImage']]) {
        el.querySelector('[data-lb-' + control + ']').setAttribute('aria-label', t(key, owner));
      }
      overlayEngine.modal.open(el, trigger, owner);
    }

    function close() {
      if (root && overlayEngine.modal.getActive() === root) overlayEngine.modal.close();
    }

    return { open, close };
  })();
  /* === 10-app.js === */
  /* The host owns URLs and aria-current. Keep one live navigation tree. */
  (() => {
    const apps = new Map();

    function mount(app) {
      const dock = app.querySelector('.kiln-app__dock');
      const sidebar = dock?.querySelector('.kiln-app__sidebar');
      const menu = app.querySelector('.kiln-app__menu');
      const drawer = app.querySelector('.kiln-app-drawer');
      const body = drawer?.querySelector('.kiln-drawer__body');
      const collapse = sidebar?.querySelector('.kiln-app__collapse');
      if (!sidebar || !menu || !body || !collapse) return;

      const events = new AbortController();
      const options = { signal: events.signal };
      const storageKey = app.dataset.kilnApp;
      function setCompact(compact) {
        app.toggleAttribute('data-compact', compact);
        collapse.setAttribute('aria-expanded', String(!compact));
        collapse.querySelectorAll('[data-kiln-expand]').forEach(label => { label.hidden = !compact; });
        collapse.querySelectorAll('[data-kiln-collapse]').forEach(label => { label.hidden = compact; });
      }
      let initial = app.hasAttribute('data-compact');
      if (storageKey) {
        try {
          const saved = localStorage.getItem(storageKey);
          if (saved !== null) initial = saved === 'compact';
        } catch { /* Storage is optional. */ }
      }
      setCompact(initial);
      collapse.addEventListener('click', () => {
        const compact = !app.hasAttribute('data-compact');
        setCompact(compact);
        if (storageKey) {
          try { localStorage.setItem(storageKey, compact ? 'compact' : 'full'); } catch { /* Session only. */ }
        }
      }, options);

      const { open, close, getActive } = overlayEngine.drawer;
      menu.addEventListener('click', () => open(drawer, menu), options);
      drawer.addEventListener('kiln:modal-open', () => menu.setAttribute('aria-expanded', 'true'), options);
      drawer.addEventListener('kiln:modal-close', () => menu.setAttribute('aria-expanded', 'false'), options);
      sidebar.addEventListener('click', event => {
        const link = event.target.closest('a[href]');
        if (link && (!link.target || link.target === '_self') && !link.hasAttribute('download') &&
            !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
            getActive() === drawer) close();
      }, options);

      function layout() {
        const mobile = getComputedStyle(menu).getPropertyValue('--kiln-app-mobile').trim() === '1';
        const parent = mobile ? body : dock;
        if (sidebar.parentNode === parent) return;
        const focused = sidebar.contains(document.activeElement) || document.activeElement === menu || getActive() === drawer;
        if (getActive() === drawer) close();
        app.toggleAttribute('data-mobile', mobile);
        parent.appendChild(sidebar);
        if (focused) {
          const target = mobile ? menu : sidebar.querySelector('[aria-current="page"]');
          target?.focus();
          if (!mobile && !sidebar.contains(document.activeElement)) collapse.focus();
        }
      }

      let current;
      function revealCurrent() {
        const link = sidebar.querySelector('a[aria-current="page"]');
        if (link === current) return;
        current = link;
        sidebar.querySelectorAll('details').forEach(group => {
          if (group.contains(link)) group.open = true;
        });
      }
      apps.set(app, { revealCurrent, destroy() {
        events.abort();
        app.removeAttribute('data-mobile');
        dock.appendChild(sidebar);
        menu.setAttribute('aria-expanded', 'false');
      } });
      revealCurrent();
      layout();
      watchSize(app, layout);
    }

    registerModule(scope => {
      function init(app) {
        if (apps.has(app)) apps.get(app).revealCurrent();
        else mount(app);
      }
      queryAllWithSelf(scope, '[data-kiln-app]').forEach(init);
    });

    registerCleanup(scope => {
      for (const [app, controller] of apps) {
        if (app.isConnected && !scope?.contains(app)) continue;
        controller.destroy();
        apps.delete(app);
      }
    });
  })();
  /* === 11-workbench.js === */
  /* Keep form controls mounted when switching preview modes. */
  (() => {
    const mounts = new Map();
    function mount(root) {
      if (mounts.has(root)) return;
      const edit = root.querySelector('[data-kiln-edit]');
      const preview = root.querySelector('[data-kiln-preview]');
      const button = root.querySelector('[data-kiln-preview-toggle]');
      if (!edit || !preview || !button) return;

      const controller = new AbortController();
      const options = { signal: controller.signal };
      const small = window.matchMedia('(max-width: 1120px)');
      let single, expanded;
      function sync() {
        const narrow = small.matches || root.clientWidth < 780;
        if (single !== narrow) {
          single = narrow;
          expanded = !single || preview.contains(document.activeElement);
        }
        const hideEdit = single && expanded;
        if ((hideEdit && edit.contains(document.activeElement)) ||
            (!expanded && preview.contains(document.activeElement))) button.focus({ preventScroll: true });
        edit.hidden = hideEdit;
        preview.hidden = !expanded;
        button.setAttribute('aria-expanded', String(expanded));
        const label = button.querySelector('[data-kiln-preview-label]') || button;
        label.textContent = expanded ? (single ? button.dataset.kilnEditLabel : button.dataset.kilnHideLabel) : button.dataset.kilnPreviewLabel;
      }
      button.addEventListener('click', () => {
        expanded = !expanded;
        sync();
        (expanded ? preview : edit).focus();
      }, options);
      root.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !single || !expanded || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        expanded = false;
        sync();
        button.focus();
      }, options);
      small.addEventListener('change', sync, options);
      mounts.set(root, controller);
      watchSize(root, sync);
      sync();
    }
    registerModule(scope => {
      queryAllWithSelf(scope, '[data-kiln-workbench]').forEach(mount);
    });
    registerCleanup(scope => {
      for (const [root, controller] of mounts) {
        if (root.isConnected && !scope?.contains(root)) continue;
        controller.abort();
        mounts.delete(root);
      }
    });
  })();
  /* === 12-date-range.js === */
  /* Declarative Date Range Picker ([data-kiln-date-range]) */
  (() => {
    let serial = 0;
    let openInst = null;
    let globalsBound = false;
    const instances = new Set();

    const mk = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (tag === 'button') el.type = 'button';
      if (text != null) el.textContent = text;
      return el;
    };

    function parseIso(raw) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw || '').trim());
      if (!m) return null;
      const y = +m[1], mo = +m[2] - 1, d = +m[3];
      const dt = new Date(y, mo, d);
      return dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d ? dt : null;
    }

    function fmtIso(dt) {
      if (!(dt instanceof Date) || Number.isNaN(dt.getTime())) return '';
      return `${String(dt.getFullYear()).padStart(4, '0')}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    }

    const normIso = (raw) => { const dt = parseIso(raw); return dt ? fmtIso(dt) : ''; };
    const addDays = (iso, n) => { const dt = parseIso(iso); if (!dt) return ''; dt.setDate(dt.getDate() + n); return fmtIso(dt); };
    const clamp = (iso, min, max) => (!iso ? '' : min && iso < min ? min : max && iso > max ? max : iso);

    function countDays(aIso, bIso) {
      const a = parseIso(aIso), b = parseIso(bIso);
      if (!a || !b) return 0;
      return Math.round(Math.abs(Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000) + 1;
    }

    const todayOf = (inst) => normIso(inst.wrap.getAttribute('data-today')) || fmtIso(new Date());

    function getPresets(inst) {
      const i18n = getI18n(inst.wrap);
      const today = clamp(todayOf(inst), inst.min, inst.max) || todayOf(inst);
      const dt = parseIso(today) || new Date();
      const mStart = fmtIso(new Date(dt.getFullYear(), dt.getMonth(), 1));
      return [
        ['today', i18n.dateRangePresetToday, today, today],
        ['7d', i18n.dateRangePreset7d, addDays(today, -6), today],
        ['30d', i18n.dateRangePreset30d, addDays(today, -29), today],
        ['month', i18n.dateRangePresetMonth, mStart, today],
      ].map(([key, label, s0, e0]) => {
        let s = clamp(s0, inst.min, inst.max), e = clamp(e0, inst.min, inst.max);
        if (s && e && s > e) [s, e] = [e, s];
        return { key, label, start: s, end: e };
      });
    }

    function place(inst) {
      if (!inst || inst.panel.hidden) return;
      positionFloating(inst.wrap, inst.panel, { align: inst.wrap.getAttribute('data-kiln-align') || 'start', gap: 6, edge: 12 });
    }

    function close(inst, restoreFocus = false, immediate = false) {
      if (!inst) return;
      inst.draft = '';
      inst.hover = '';
      hideFloatingPanel(inst.panel, immediate);
      inst.trigger.setAttribute('aria-expanded', 'false');
      if (openInst === inst) openInst = null;
      if (restoreFocus && inst.trigger.isConnected) inst.trigger.focus();
    }

    function teardown(inst) {
      if (openInst === inst) close(inst, false, true);
      inst.ctrl.abort();
      inst.saved.forEach(({ el, hidden, ah, ti }) => {
        el.hidden = hidden;
        if (ah == null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', ah);
        if (ti == null) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', ti);
      });
      inst.trigger.remove();
      inst.clearBtn.remove();
      inst.panel.remove();
      inst.wrap.classList.remove('has-value');
      delete inst.wrap.dataset.kilnDateRangeReady;
      instances.delete(inst);
    }

    function syncUi(inst) {
      const i18n = getI18n(inst.wrap);
      const disabled = Boolean(inst.wrap.hasAttribute('data-disabled') || inst.sIn?.disabled || inst.eIn?.disabled);
      const hasVal = Boolean(inst.start && inst.end);
      inst.trigger.disabled = disabled;
      inst.wrap.classList.toggle('has-value', hasVal);
      inst.valueEl.textContent = hasVal ? `${inst.start} ~ ${inst.end}` : (inst.wrap.getAttribute('data-placeholder') || i18n.dateRangePlaceholder);
      inst.badgeEl.textContent = hasVal ? `${countDays(inst.start, inst.end)} ${i18n.dateRangeDaysUnit}` : '';
      inst.badgeEl.hidden = !hasVal;
      inst.clearBtn.hidden = !hasVal || disabled;
      inst.clearBtn.setAttribute('aria-label', i18n.dateRangeClearLabel);
    }

    function syncGrid(inst) {
      const i18n = getI18n(inst.wrap);
      let rs = inst.start, re = inst.end;
      if (inst.draft) {
        rs = inst.hover && inst.hover < inst.draft ? inst.hover : inst.draft;
        re = inst.hover && inst.hover > inst.draft ? inst.hover : inst.draft;
      }
      const span = Boolean(rs && re && rs !== re);
      inst.days.forEach((btn) => {
        const d = btn.dataset.date || '';
        const isS = Boolean(rs && d === rs), isE = Boolean(re && d === re);
        btn.classList.toggle('is-range-start', isS);
        btn.classList.toggle('is-range-end', isE);
        btn.classList.toggle('is-in-range', Boolean(span && d > rs && d < re));
        btn.classList.toggle('has-span', span && (isS || isE));
        btn.setAttribute('aria-pressed', String(isS || isE));
      });
      const presets = getPresets(inst);
      inst.pBtns.forEach((btn, i) => {
        const p = presets[i];
        btn.classList.toggle('is-active', Boolean(!inst.draft && p && inst.start && inst.start === p.start && inst.end === p.end));
      });
      inst.hintEl.textContent = inst.draft
        ? (inst.hover ? `${rs} ~ ${re} · ${countDays(rs, re)} ${i18n.dateRangeDaysUnit}` : `${inst.draft} · ${i18n.dateRangePickEndHint}`)
        : (inst.start && inst.end ? `${inst.start} ~ ${inst.end} · ${countDays(inst.start, inst.end)} ${i18n.dateRangeDaysUnit}` : i18n.dateRangeEmptyHint);
    }

    function renderMonth(inst) {
      const i18n = getI18n(inst.wrap);
      inst.titleEl.textContent = `${inst.vy} 年 ${inst.vm + 1} 月`;
      if (!inst.weekdaysEl.children.length) {
        String(i18n.dateRangeWeekdays || '一,二,三,四,五,六,日').split(',').slice(0, 7).forEach((w) => {
          inst.weekdaysEl.appendChild(mk('span', '', w.trim()));
        });
      }
      const presets = getPresets(inst);
      if (!inst.pBtns.length) {
        presets.forEach((p) => {
          const b = mk('button', 'kiln-date-range__preset', p.label);
          b.dataset.preset = p.key;
          inst.presetsEl.appendChild(b);
          inst.pBtns.push(b);
        });
      } else {
        inst.pBtns.forEach((b, i) => { if (presets[i]) b.textContent = presets[i].label; });
      }
      while (inst.gridEl.children.length) inst.gridEl.children[inst.gridEl.children.length - 1].remove();
      inst.days = [];
      const offset = (new Date(inst.vy, inst.vm, 1).getDay() + 6) % 7;
      const today = todayOf(inst);
      for (let i = 0; i < 42; i += 1) {
        const dt = new Date(inst.vy, inst.vm, 1 - offset + i);
        const iso = fmtIso(dt);
        const b = mk('button', 'kiln-date-range__day', String(dt.getDate()));
        b.dataset.date = iso;
        b.setAttribute('aria-label', iso);
        if (dt.getMonth() !== inst.vm) b.classList.add('is-outside');
        if (iso === today) b.classList.add('is-today');
        if ((inst.min && iso < inst.min) || (inst.max && iso > inst.max)) b.disabled = true;
        inst.gridEl.appendChild(b);
        inst.days.push(b);
      }
      syncGrid(inst);
    }

    function commit(inst, nextS, nextE, emit = true) {
      let s = normIso(nextS), e = normIso(nextE);
      if (s && e && s > e) [s, e] = [e, s];
      s = clamp(s, inst.min, inst.max);
      e = clamp(e, inst.min, inst.max);
      if (!s || !e) s = e = '';
      inst.start = s;
      inst.end = e;
      inst.draft = '';
      inst.hover = '';
      if (inst.sIn) inst.sIn.value = s;
      if (inst.eIn) inst.eIn.value = e;
      syncUi(inst);
      if (!inst.panel.hidden) syncGrid(inst);
      if (emit) {
        [inst.sIn, inst.eIn].forEach((inp) => {
          if (!inp) return;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        });
        inst.wrap.dispatchEvent(new CustomEvent('kiln:date-range-change', {
          bubbles: true,
          detail: { start: s, end: e, days: s && e ? countDays(s, e) : 0 },
        }));
      }
    }

    function open(inst) {
      if (inst.trigger.disabled) return;
      if (openInst && openInst !== inst) close(openInst, false, true);
      closeAllFloating();
      getPortal(inst.wrap).appendChild(inst.panel);
      syncPortalTheme(inst.trigger);
      const dt = parseIso(inst.end || inst.start || todayOf(inst)) || new Date();
      inst.vy = dt.getFullYear();
      inst.vm = dt.getMonth();
      inst.draft = '';
      inst.hover = '';
      renderMonth(inst);
      openInst = inst;
      inst.trigger.setAttribute('aria-expanded', 'true');
      showFloatingPanel(inst.panel, () => place(inst));
      const target = inst.days.find((b) => b.dataset.date === (inst.start || todayOf(inst)) && !b.disabled) || inst.days.find((b) => !b.disabled && !b.classList.contains('is-outside')) || inst.days.find((b) => !b.disabled);
      window.requestAnimationFrame(() => target?.focus());
    }

    registerFloatingController({
      isOpen: () => Boolean(openInst && !openInst.panel.hidden),
      close: (restore) => { if (openInst) close(openInst, restore); },
    });

    registerCleanup((scope) => {
      for (const inst of [...instances]) {
        if (!inst.wrap.isConnected || (scope && scope.contains(inst.wrap))) teardown(inst);
      }
    });

    function bindGlobals() {
      if (globalsBound) return;
      globalsBound = true;
      document.addEventListener('pointerdown', (e) => {
        if (openInst && !openInst.wrap.contains(e.target) && !openInst.panel.contains(e.target)) close(openInst);
      });
      const repos = rafThrottle(() => { if (openInst) place(openInst); });
      window.addEventListener('resize', repos, { passive: true });
      document.addEventListener('scroll', repos, { capture: true, passive: true });
    }

    registerModule((scope) => {
      bindGlobals();
      queryAllWithSelf(scope, '[data-kiln-date-range]').forEach((wrap) => {
        if (wrap.dataset.kilnDateRangeReady === 'true') return;
        wrap.dataset.kilnDateRangeReady = 'true';
        const ctrl = new AbortController();
        const { signal } = ctrl;
        const inputs = [...wrap.querySelectorAll('input')];
        const sIn = wrap.querySelector('[data-kiln-date-start]') || inputs[0] || null;
        const eIn = wrap.querySelector('[data-kiln-date-end]') || inputs[1] || null;
        const saved = [sIn, eIn].filter(Boolean).map((el) => {
          const rec = { el, hidden: Boolean(el.hidden), ah: el.getAttribute('aria-hidden'), ti: el.getAttribute('tabindex') };
          if (el.getAttribute('type') !== 'hidden') {
            el.hidden = true;
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('tabindex', '-1');
          }
          return rec;
        });

        const id = `kiln-date-range-panel-${++serial}`;
        const i18n = getI18n(wrap);
        const label = wrap.getAttribute('aria-label');

        const trigger = mk('button', 'kiln-date-range__trigger');
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', id);
        if (label) trigger.setAttribute('aria-label', label);
        const valueEl = mk('span', 'kiln-date-range__value');
        const badgeEl = mk('span', 'kiln-date-range__badge');
        badgeEl.hidden = true;
        trigger.appendChild(createIconSvg('calendar', 'kiln-icon kiln-icon--sm', wrap));
        trigger.appendChild(valueEl);
        trigger.appendChild(badgeEl);

        const clearBtn = mk('button', 'kiln-date-range__clear');
        clearBtn.hidden = true;
        clearBtn.appendChild(createIconSvg('x', 'kiln-icon kiln-icon--sm', wrap));
        wrap.appendChild(trigger);
        wrap.appendChild(clearBtn);

        const panel = mk('div', 'kiln-date-range__panel');
        panel.id = id;
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'false');
        panel.setAttribute('aria-label', label || i18n.dateRangePlaceholder);
        panel.hidden = true;

        const presetsEl = mk('div', 'kiln-date-range__presets');
        const mainEl = mk('div', 'kiln-date-range__main');
        const headEl = mk('div', 'kiln-date-range__head');
        const prevBtn = mk('button', 'kiln-date-range__nav');
        prevBtn.setAttribute('aria-label', i18n.dateRangePrevMonth);
        prevBtn.appendChild(createIconSvg('chevron-left', 'kiln-icon kiln-icon--sm', wrap));
        const titleEl = mk('div', 'kiln-date-range__title');
        const nextBtn = mk('button', 'kiln-date-range__nav');
        nextBtn.setAttribute('aria-label', i18n.dateRangeNextMonth);
        nextBtn.appendChild(createIconSvg('chevron-right', 'kiln-icon kiln-icon--sm', wrap));
        headEl.appendChild(prevBtn);
        headEl.appendChild(titleEl);
        headEl.appendChild(nextBtn);

        const weekdaysEl = mk('div', 'kiln-date-range__weekdays');
        const gridEl = mk('div', 'kiln-date-range__grid');
        mainEl.appendChild(headEl);
        mainEl.appendChild(weekdaysEl);
        mainEl.appendChild(gridEl);

        const footEl = mk('div', 'kiln-date-range__foot');
        const hintEl = mk('span', 'kiln-date-range__hint');
        footEl.appendChild(hintEl);
        panel.appendChild(presetsEl);
        panel.appendChild(mainEl);
        panel.appendChild(footEl);
        getPortal(wrap).appendChild(panel);
        registerFloatingPanel(panel, trigger);

        const inst = {
          ctrl, wrap, sIn, eIn, saved, trigger, valueEl, badgeEl, clearBtn, panel,
          presetsEl, titleEl, weekdaysEl, gridEl, hintEl, pBtns: [], days: [],
          min: normIso(sIn?.getAttribute('min') || wrap.getAttribute('data-min')),
          max: normIso(eIn?.getAttribute('max') || wrap.getAttribute('data-max')),
          start: '', end: '', draft: '', hover: '', vy: 2026, vm: 0,
        };

        commit(inst, sIn?.value || '', eIn?.value || '', false);

        const wrappingLabel = wrap.closest('label');
        if (wrappingLabel) {
          wrappingLabel.addEventListener('click', (e) => {
            if (trigger.contains(e.target) || clearBtn.contains(e.target) || panel.contains(e.target)) return;
            e.preventDefault();
            trigger.focus();
            if (panel.hidden || !panel.classList.contains('is-open')) open(inst);
          }, { signal });
        }
        trigger.addEventListener('click', () => ((panel.hidden || !panel.classList.contains('is-open')) ? open(inst) : close(inst)));
        trigger.addEventListener('keydown', (e) => {
          if (['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(inst); }
          else if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopPropagation(); close(inst); }
        });
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          commit(inst, '', '', true);
          if (!panel.hidden) close(inst, true); else trigger.focus();
        });

        const stepMo = (d) => { const nx = new Date(inst.vy, inst.vm + d, 1); inst.vy = nx.getFullYear(); inst.vm = nx.getMonth(); renderMonth(inst); place(inst); };
        prevBtn.addEventListener('click', () => stepMo(-1));
        nextBtn.addEventListener('click', () => stepMo(1));

        presetsEl.addEventListener('click', (e) => {
          const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__preset') : null;
          const p = b && getPresets(inst).find((it) => it.key === b.dataset.preset);
          if (p?.start && p?.end) { commit(inst, p.start, p.end, true); close(inst, true); }
        });

        gridEl.addEventListener('mouseover', (e) => {
          if (!inst.draft) return;
          const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__day') : null;
          if (b && !b.disabled && b.dataset.date !== inst.hover) { inst.hover = b.dataset.date || ''; syncGrid(inst); }
        });

        gridEl.addEventListener('click', (e) => {
          const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__day') : null;
          const iso = b && !b.disabled ? b.dataset.date : '';
          if (!iso) return;
          if (!inst.draft) { inst.draft = iso; inst.hover = iso; syncGrid(inst); }
          else { commit(inst, inst.draft, iso, true); close(inst, true); }
        });

        panel.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(inst, true); return; }
          const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
          const cur = step && document.activeElement?.closest?.('.kiln-date-range__day');
          if (!cur || !panel.contains(cur)) return;
          e.preventDefault();
          const nextIso = clamp(addDays(cur.dataset.date || '', step), inst.min, inst.max);
          const dt = parseIso(nextIso);
          if (!dt) return;
          if (dt.getFullYear() !== inst.vy || dt.getMonth() !== inst.vm) { inst.vy = dt.getFullYear(); inst.vm = dt.getMonth(); renderMonth(inst); }
          const target = inst.days.find((b) => b.dataset.date === nextIso && !b.disabled);
          if (target) { if (inst.draft) { inst.hover = nextIso; syncGrid(inst); } target.focus(); }
        });

        const syncExt = () => commit(inst, sIn?.value || '', eIn?.value || '', false);
        sIn?.addEventListener('change', (e) => { if (e.isTrusted) syncExt(); }, { signal });
        eIn?.addEventListener('change', (e) => { if (e.isTrusted) syncExt(); }, { signal });
        (sIn?.form || eIn?.form || wrap.closest('form'))?.addEventListener('reset', () => {
          window.setTimeout(() => { if (!signal.aborted) syncExt(); }, 0);
        }, { signal });

        instances.add(inst);
      });
    });
  })();
  /* === 13-command.js === */
  /* Command Palette (⌘K / Ctrl+K quick jump & action switcher) */
  const commandApi = (() => {
    let active = null;
    let lastTrigger = null;
    let savedModalOpen = false;
    let globalsBound = false;

    function resolvePanel(target) {
      if (!target) {
        return document.querySelector('[data-kiln-command="default"]') || document.querySelector('[data-kiln-command]');
      }
      if (typeof target === 'string') {
        return document.getElementById(target) || document.querySelector(`[data-kiln-command="${escapeSelector(target)}"]`);
      }
      return target instanceof Element ? target : null;
    }

    function getItems(panel) {
      return [...panel.querySelectorAll('.kiln-command__item')];
    }

    function getVisibleItems(panel) {
      return getItems(panel).filter((item) => !item.hidden && !item.disabled && item.getAttribute('aria-disabled') !== 'true');
    }

    function setActiveItem(panel, target) {
      const visible = getVisibleItems(panel);
      visible.forEach((item) => {
        const on = item === target;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ block: 'nearest' });
      }
    }

    function filterPanel(panel) {
      const input = panel.querySelector('[data-kiln-command-input]');
      const query = (input?.value || '').trim().toLowerCase();
      const items = getItems(panel);
      let visibleCount = 0;

      items.forEach((item) => {
        const haystack = `${item.textContent || ''} ${item.dataset.keywords || ''}`.toLowerCase();
        const matched = !query || haystack.includes(query);
        item.hidden = !matched;
        if (matched) {
          visibleCount += 1;
        } else {
          item.classList.remove('is-active');
          item.setAttribute('aria-selected', 'false');
        }
      });

      panel.querySelectorAll('.kiln-command__group').forEach((group) => {
        const hasVisible = [...group.querySelectorAll('.kiln-command__item')].some((item) => !item.hidden);
        group.hidden = !hasVisible;
      });

      const empty = panel.querySelector('.kiln-command__empty');
      if (empty) empty.hidden = visibleCount > 0;

      const first = getVisibleItems(panel)[0] || null;
      setActiveItem(panel, first);
    }

    function moveActive(panel, delta, edge = null) {
      const visible = getVisibleItems(panel);
      if (!visible.length) return;
      if (edge === 'start') {
        setActiveItem(panel, visible[0]);
        return;
      }
      if (edge === 'end') {
        setActiveItem(panel, visible[visible.length - 1]);
        return;
      }
      const idx = visible.findIndex((item) => item.classList.contains('is-active'));
      const nextIdx = idx < 0 ? 0 : (idx + delta + visible.length) % visible.length;
      setActiveItem(panel, visible[nextIdx]);
    }

    function selectItem(panel, item) {
      if (!item || item.hidden || item.disabled || item.getAttribute('aria-disabled') === 'true') return;
      const value = item.dataset.value || (item.textContent || '').trim();
      const detail = { item, value };
      const ev = new CustomEvent('kiln:command-select', { bubbles: true, cancelable: true, detail });
      const allowed = panel.dispatchEvent(ev);
      if (!allowed) return;
      close(false);
      if (item.tagName === 'A' && item.getAttribute('href')) {
        item.click?.();
      }
    }

    function open(target, trigger = null) {
      const panel = resolvePanel(target);
      if (!panel) return false;
      if (active === panel) return true;
      if (active) close(false);

      const origin = trigger || document.activeElement;
      const owner = sourceRoot(origin) || sourceRoot(panel);
      const portal = getPortal(origin || panel);
      if (owner) overlayOwners.set(panel, owner);
      if (panel.parentNode !== portal) portal.appendChild(panel);
      syncPortalTheme(owner || panel, portal);

      active = panel;
      lastTrigger = origin instanceof HTMLElement ? origin : null;
      savedModalOpen = document.documentElement.classList.contains('kiln-modal-open');
      if (!savedModalOpen) {
        document.documentElement.classList.add('kiln-modal-open');
        document.body.classList.add('kiln-modal-open');
      }

      panel.hidden = false;
      panel.setAttribute('aria-hidden', 'false');
      const input = panel.querySelector('[data-kiln-command-input]');
      if (input) {
        input.value = '';
      }
      filterPanel(panel);
      if (input && typeof input.focus === 'function') {
        input.focus({ preventScroll: true });
      }
      return true;
    }

    function close(restoreFocus = true) {
      if (!active) return false;
      const panel = active;
      const trigger = lastTrigger;
      active = null;
      lastTrigger = null;

      panel.setAttribute('aria-hidden', 'true');
      panel.hidden = true;
      if (!savedModalOpen) {
        document.documentElement.classList.remove('kiln-modal-open');
        document.body.classList.remove('kiln-modal-open');
      }
      savedModalOpen = false;

      if (restoreFocus && trigger && trigger.isConnected && typeof trigger.focus === 'function') {
        trigger.focus({ preventScroll: true });
      }
      return true;
    }

    function toggle(target, trigger = null) {
      const panel = resolvePanel(target);
      if (!panel) return false;
      return active === panel ? close(true) : open(panel, trigger);
    }

    registerFloatingController({
      isOpen: () => Boolean(active),
      close: (restoreFocus) => close(restoreFocus),
    });

    registerCleanup((scope) => {
      if (!active) return;
      if (!active.isConnected || (scope && scope.contains(active))) {
        close(false);
      }
    });

    function bindGlobals() {
      if (globalsBound) return;
      globalsBound = true;

      document.addEventListener('keydown', (event) => {
        if (event.isComposing) return;
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
          const panel = resolvePanel(null);
          if (!panel) return;
          event.preventDefault();
          toggle(panel, document.activeElement);
          return;
        }
        if (!active) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close(true);
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          moveActive(active, 1);
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          moveActive(active, -1);
        } else if (event.key === 'Home') {
          event.preventDefault();
          moveActive(active, 0, 'start');
        } else if (event.key === 'End') {
          event.preventDefault();
          moveActive(active, 0, 'end');
        } else if (event.key === 'Enter') {
          const current = getVisibleItems(active).find((item) => item.classList.contains('is-active'));
          if (current) {
            event.preventDefault();
            selectItem(active, current);
          }
        }
      });

      document.addEventListener('input', (event) => {
        if (!active) return;
        const input = event.target instanceof Element ? event.target.closest('[data-kiln-command-input]') : null;
        if (input && active.contains(input)) filterPanel(active);
      });

      document.addEventListener('pointerover', (event) => {
        if (!active) return;
        const item = event.target instanceof Element ? event.target.closest('.kiln-command__item') : null;
        if (item && active.contains(item) && !item.hidden) {
          setActiveItem(active, item);
        }
      });

      document.addEventListener('click', (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const opener = target.closest('[data-kiln-command-open]');
        if (opener) {
          event.preventDefault();
          open(opener.getAttribute('data-kiln-command-open') || null, opener);
          return;
        }

        if (!active) return;

        if (target === active || target.closest('[data-kiln-command-close]')) {
          event.preventDefault();
          close(true);
          return;
        }

        const item = target.closest('.kiln-command__item');
        if (item && active.contains(item)) {
          if (item.tagName !== 'A') event.preventDefault();
          const value = item.dataset.value || (item.textContent || '').trim();
          const ev = new CustomEvent('kiln:command-select', { bubbles: true, cancelable: true, detail: { item, value } });
          if (!active.dispatchEvent(ev)) {
            event.preventDefault();
            return;
          }
          close(false);
        }
      });
    }

    registerModule(() => {
      bindGlobals();
      queryAllWithSelf(document, '[data-kiln-command]').forEach((panel) => {
        if (!panel.hasAttribute('aria-hidden')) panel.setAttribute('aria-hidden', 'true');
        if (panel.getAttribute('aria-hidden') !== 'false') panel.hidden = true;
      });
    });

    return { open, close, toggle };
  })();
  /* === 99-bootstrap.js === */
  /* Public API Exposure & Auto Bootstrap (with multi-plugin double-load guard) */
  const KilnUI = {
    __kilnLoaded: true,
    version: KILN_UI_VERSION,
    buildId: KILN_BUILD,
    configure(options = {}) {
      if (options.root) {
        const { root, spriteUrl, toastPosition, i18n } = options;
        const previous = rootConfigs.get(root) || config;
        const validPosition = toastPosition === 'top' || toastPosition === 'bottom-right';
        rootConfigs.set(root, {
          spriteUrl: typeof spriteUrl === 'string' && spriteUrl ? spriteUrl : previous.spriteUrl,
          toastPosition: validPosition ? toastPosition : previous.toastPosition,
          i18n: i18n && typeof i18n === 'object' ? { ...previous.i18n, ...i18n } : { ...previous.i18n },
        });
        if (validPosition) toastApi.syncPosition(root);
        syncPortalTheme(root);
        return KilnUI;
      }
      if (typeof options.spriteUrl === 'string' && options.spriteUrl) {
        config.spriteUrl = options.spriteUrl;
      }
      if (options.toastPosition === 'top' || options.toastPosition === 'bottom-right') {
        config.toastPosition = options.toastPosition;
        toastApi.syncPosition();
      }
      if (options.i18n && typeof options.i18n === 'object') {
        Object.assign(config.i18n, options.i18n);
      }
      syncPortalTheme();
      return KilnUI;
    },
    getI18n(root) {
      return { ...defaultI18n, ...getI18n(root) };
    },
    init: initAll,
    destroy: destroyScope,
    syncTheme: syncPortalTheme,
    toast: {
      show: toastApi.show,
      update: toastApi.update,
      dismiss: toastApi.dismiss,
      clear: toastApi.clear,
    },
    modal: overlayEngine.modal,
    drawer: overlayEngine.drawer,
    command: commandApi,
    confirm: overlayEngine.confirm,
    prompt: overlayEngine.prompt,
    lightbox: lightboxApi,
    copy: formsApi.copy,
    aiField: formsApi.aiField,
    forms: {
      markClean: formsApi.markClean,
      isDirty: formsApi.isDirty,
    },
  };

  window.KilnUI = KilnUI;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAll(document), { once: true });
  } else {
    initAll(document);
  }
})(window, document);
