/*! Kiln UI v2.4.1 | Web and WordPress Admin UI */
(function (window, document) {
  'use strict';
  const KILN_BUILD = '2edc9ff373e65db22e831539118bf8cdb778fce15f8c576360bb65fff7065144';
  if (window.KilnUI?.__kilnLoaded) {
    if (window.KilnUI.buildId !== KILN_BUILD) console.error('[KilnUI] Conflicting build', document.currentScript?.src, window.KilnUI.version);
    return;
  }
  const KILN_UI_VERSION = "2.4.1";

  /* === 00-core.js === */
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
        exitingItem = immediate ? null : item;
      }
      if (immediate || reducedMotion()) {
        item.element.remove();
        if (exitingItem === item) exitingItem = null;
        exiting = false;
        showNext();
        return;
      }
      item.exitTimer = window.setTimeout(() => {
        item.element.remove();
        if (exitingItem === item) exitingItem = null;
        exiting = false;
        showNext();
      }, 190);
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

    let exitingItem = null;
    const dismissedIds = new Set();
    const markDismissed = (id) => {
      if (!id) return;
      dismissedIds.delete(id);
      dismissedIds.add(id);
      if (dismissedIds.size > 200) {
        const oldest = dismissedIds.values().next().value;
        dismissedIds.delete(oldest);
      }
    };
    function createItem(options) {
      const el = document.createElement('div');
      el.innerHTML = `<span class="kiln-toast__icon"></span><div class="kiln-toast__content"><strong class="kiln-toast__title"></strong><span class="kiln-toast__message"></span></div><button type="button" class="kiln-toast__action" hidden></button><button type="button" class="kiln-toast__close">${iconMarkup('x', 'kiln-icon kiln-icon--sm', options.root)}</button><span class="kiln-toast__progress" aria-hidden="true"></span>`;
      const closeBtn = el.querySelector('.kiln-toast__close');
      closeBtn.setAttribute('aria-label', t('closeNotification', options.root));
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
      closeBtn.addEventListener('click', () => {
        if (item.id) markDismissed(item.id);
        remove(item);
      });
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

    function normalizeToastOptions(options, extra = null) {
      if (typeof options === 'string') {
        const base = extra && typeof extra === 'object' && !Array.isArray(extra) ? extra : {};
        return { ...base, title: options };
      }
      if (!options || typeof options !== 'object' || Array.isArray(options)) return null;
      return { ...options };
    }

    function show(options = {}, extra = null) {
      const normalized = normalizeToastOptions(options, extra);
      if (!normalized || (!normalized.title && !normalized.message)) return null;
      options = { ...normalized, root: feedbackRoot(normalized.root) };
      if (options.id) dismissedIds.delete(options.id);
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

    function update(id, options = {}, extra = null) {
      const normalized = normalizeToastOptions(options, extra);
      if (!normalized) return null;
      options = normalized;
      if (id && dismissedIds.has(id)) return null;
      const item = active?.id === id ? active : queue.find((q) => q.id === id);
      if (!item) return show({ ...options, id });
      clearTimer(item);
      const commit = () => {
        applyState(item, options, active === item);
        scheduleDismiss(item);
      };
      if (active !== item || reducedMotion()) {
        commit();
        return item;
      }
      window.clearTimeout(item.transitionTimer);
      const nextType = normalizeType(options.type);
      item.type = nextType;
      item.duration = normalizeDuration(nextType, options.duration);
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
      if (exitingItem) {
        window.clearTimeout(exitingItem.exitTimer);
        exitingItem.element?.remove();
        exitingItem = null;
        exiting = false;
      }
      if (active) remove(active, true);
    }

    registerCleanup((scope) => {
      const stale = (item) => item?.root && (!item.root.isConnected || scope?.contains(item.root));
      for (let i = queue.length - 1; i >= 0; i--) {
        if (stale(queue[i])) queue.splice(i, 1);
      }
      if (stale(exitingItem)) {
        window.clearTimeout(exitingItem.exitTimer);
        exitingItem.element?.remove();
        exitingItem = null;
        exiting = false;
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
      backgroundInertState = true;
      acquireInert('modal', targets);
    }

    function restoreBackgroundInert() {
      if (!backgroundInertState) return;
      backgroundInertState = null;
      releaseInert('modal');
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
          <button type="button" class="kiln-modal__close kiln-confirm__close" data-kiln-modal-close data-confirm-close>${iconMarkup('x')}</button>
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
          <button type="button" class="kiln-modal__close kiln-confirm__close" data-kiln-modal-close data-prompt-close>${iconMarkup('x')}</button>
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
      if (typeof acquireScrollLock === 'function') {
        acquireScrollLock('modal');
        return;
      }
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
      if (typeof releaseScrollLock === 'function') {
        releaseScrollLock('modal');
        return;
      }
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
      } else if (portal.lastElementChild !== modal) {
        portal.appendChild(modal);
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
      lockScroll();
      modal.removeAttribute('inert');
      void modal.offsetWidth;
      modal.setAttribute('aria-hidden', 'false');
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
        root: modalToClose,
        title: t('unsavedModalTitle', modalToClose),
        body: t('unsavedModalBody', modalToClose),
        confirmLabel: t('unsavedModalConfirm', modalToClose),
        cancelLabel: t('unsavedModalCancel', modalToClose),
      }, returnFocus, { keepEditing: true }).then((confirmed) => {
        if (!confirmed || activeModal !== modalToClose || isBusy(modalToClose)) return;
        dirtyForms.forEach((form) => form.dispatchEvent(new CustomEvent('kiln:modal-discard')));
        close();
      });
    }

    function confirm(options = {}, trigger = null, { keepEditing = false } = {}) {
      if (pendingConfirm || pendingPrompt) return Promise.resolve(false);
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
        if (closeBtn) {
          closeBtn.hidden = keepEditing;
          closeBtn.setAttribute('aria-label', t('closeDialog', options.root));
        }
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
        const promptCloseBtn = modal.querySelector('[data-prompt-close]');
        if (promptCloseBtn) promptCloseBtn.setAttribute('aria-label', t('closeDialog', options.root));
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
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (hostAdapter.ownsOverlay?.(target)) return;
      if (target.closest('.kiln-listbox__menu, .kiln-combobox__menu, .kiln-dropdown__menu, .kiln-popover__panel, .kiln-popconfirm, .kiln-date-range__panel, .kiln-command__list')) return;
      if (!activeModal) {
        if (typeof hasScrollLock === 'function' && hasScrollLock() && !target.closest('[data-kiln-scrollable]')) {
          event.preventDefault();
        }
        return;
      }
      const scrollable = target.closest('.kiln-modal__body, .kiln-drawer__body, .kiln-phone__screen, [data-kiln-scrollable]');
      if (scrollable && activeModal.contains(scrollable)) return;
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
          if (closeTopFloating(true)) return;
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
        const inOpenFloat = document.activeElement instanceof Element
          && document.activeElement.closest('.kiln-popconfirm, .kiln-popover__panel, .kiln-dropdown__menu, .kiln-listbox__menu, .kiln-combobox__menu, .kiln-date-range__panel, .kiln-command');
        if (inOpenFloat) return;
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
        removed(modal) || removed(themeSource) || removed(origins.get(modal)));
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
      positionFloating(instance.trigger, instance.menu, { align: 'start', gap: 6, edge: 12, matchWidth: 'min' });
    }

    function close(instance, restoreFocus = false, immediate = false) {
      if (!instance) return;
      hideFloatingPanel(instance.menu, immediate);
      instance.trigger.setAttribute('aria-expanded', 'false');
      if (openInstance === instance) openInstance = null;
      if (restoreFocus && instance.trigger.isConnected) instance.trigger.focus({ preventScroll: true });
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
      valueEl.classList.toggle('is-placeholder', Boolean(selected && selected.value === ''));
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
      window.requestAnimationFrame(() => options[nextIdx]?.focus({ preventScroll: true }));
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
      const reposition = rafThrottle(() => {
        if (!openInstance) return;
        if (!isAnchorInView(openInstance.trigger)) close(openInstance);
        else place(openInstance);
      });
      window.addEventListener('resize', reposition, { passive: true });
      document.addEventListener('scroll', reposition, { capture: true, passive: true });
      const closeOnNav = () => { if (openInstance) close(openInstance, false, true); };
      window.addEventListener('hashchange', closeOnNav, { passive: true });
      window.addEventListener('popstate', closeOnNav, { passive: true });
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
            if (!trigger.disabled) trigger.focus({ preventScroll: true });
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
      if (restoreFocus && inst.trigger.isConnected) inst.trigger.focus({ preventScroll: true });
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
      let currentGroup = null;
      let currentGroupLabel = '';

      [...select.options].forEach((option) => {
        const label = option.textContent.trim();
        if (q && !label.toLowerCase().includes(q) && !option.value.toLowerCase().includes(q)) return;
        visibleCount += 1;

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
            heading.id = `${listEl.id}-g-${++comboSerial}`;
            heading.textContent = groupLabel;
            currentGroup.setAttribute('aria-labelledby', heading.id);
            currentGroup.appendChild(heading);
            listEl.appendChild(currentGroup);
          }
        }

        const row = document.createElement('div');
        row.className = 'kiln-listbox__option';
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', String(option.selected));
        row.setAttribute('tabindex', '-1');
        const isDisabled = Boolean(option.disabled || optgroup?.disabled);
        if (isDisabled) row.setAttribute('aria-disabled', 'true');
        row.dataset.value = option.value;
        const textSpan = document.createElement('span');
        textSpan.textContent = label;
        row.append(textSpan, createIconSvg('check', 'kiln-icon kiln-listbox__check', select));
        (currentGroup || listEl).appendChild(row);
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
      const inv = select.getAttribute('aria-invalid');
      if (inv === 'true') trigger.setAttribute('aria-invalid', 'true');
      else trigger.removeAttribute('aria-invalid');
      const descBy = select.getAttribute('aria-describedby');
      if (descBy) trigger.setAttribute('aria-describedby', descBy);
      else trigger.removeAttribute('aria-describedby');
      const ariaLbl = select.getAttribute('aria-label');
      if (ariaLbl) trigger.setAttribute('aria-label', ariaLbl);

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
          chip.appendChild(txt);
          const isOptDisabled = Boolean(select.disabled || opt.disabled || opt.parentElement?.disabled);
          if (!isOptDisabled) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'kiln-combobox__chip-remove';
            btn.setAttribute('aria-label', `${i18n.removeLabel} ${opt.textContent.trim()}`);
            btn.appendChild(createIconSvg('x', 'kiln-icon', select));
            btn.addEventListener('click', (event) => {
              event.stopPropagation();
              if (select.disabled || opt.disabled || opt.parentElement?.disabled) return;
              const prevIdx = [...valuesEl.querySelectorAll('.kiln-combobox__chip-remove')].indexOf(btn);
              opt.selected = false;
              select.dispatchEvent(new Event('change', { bubbles: true }));
              syncCombo(inst);
              const remainingBtns = valuesEl.querySelectorAll('.kiln-combobox__chip-remove');
              const nextFocus = remainingBtns[Math.min(prevIdx, remainingBtns.length - 1)] || trigger;
              if (nextFocus.isConnected) nextFocus.focus();
            });
            chip.appendChild(btn);
          }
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
      const reposition = rafThrottle(() => {
        if (!openCombo) return;
        if (!isAnchorInView(openCombo.trigger)) closeCombo(openCombo);
        else placeCombo(openCombo);
      });
      window.addEventListener('resize', reposition, { passive: true });
      document.addEventListener('scroll', reposition, { capture: true, passive: true });
      const closeOnNav = () => { if (openCombo) closeCombo(openCombo, false, true); };
      window.addEventListener('hashchange', closeOnNav, { passive: true });
      window.addEventListener('popstate', closeOnNav, { passive: true });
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
        const listId = `${menuId}-list`;
        const trigger = document.createElement('div');
        trigger.className = 'kiln-combobox__trigger';
        trigger.setAttribute('role', 'combobox');
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', listId);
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
        const searchLabel = select.dataset.searchPlaceholder || i18n.comboboxSearchPlaceholder;
        searchInput.placeholder = searchLabel;
        searchInput.setAttribute('aria-label', searchLabel);
        searchInput.setAttribute('aria-controls', listId);
        searchInput.autocomplete = 'off';
        searchWrap.append(createIconSvg('search', 'kiln-icon', select), searchInput);

        const listEl = document.createElement('div');
        listEl.id = listId;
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
              trigger.focus({ preventScroll: true });
              if (!menu.classList.contains('is-open')) openComboMenu(inst);
            }
          }, { signal });
        });

        trigger.addEventListener('click', () => {
          if (!menu.classList.contains('is-open')) openComboMenu(inst);
          else closeCombo(inst);
        });

        trigger.addEventListener('keydown', (event) => {
          if (event.target !== trigger) return;
          if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            openComboMenu(inst);
          } else if (event.key === 'Escape' && menu.classList.contains('is-open')) {
            event.preventDefault();
            event.stopPropagation();
            closeCombo(inst);
          }
        });

        searchInput.addEventListener('input', () => renderComboOptions(inst, searchInput.value));
        searchInput.addEventListener('keydown', (event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeCombo(inst, true);
          } else if (event.key === 'Tab') {
            closeCombo(inst, false);
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            listEl.querySelector('[role="option"]:not([aria-disabled="true"])')?.focus();
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            const rows = listEl.querySelectorAll('[role="option"]:not([aria-disabled="true"])');
            rows[rows.length - 1]?.focus();
          }
        });

        function toggleValue(val) {
          const opt = [...select.options].find((o) => o.value === val);
          if (!opt || opt.disabled || opt.parentElement?.disabled) return;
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
          } else if (event.key === 'Tab') {
            closeCombo(inst, true);
          } else if (event.key === 'Home') {
            event.preventDefault();
            rows[0]?.focus();
          } else if (event.key === 'End') {
            event.preventDefault();
            rows[rows.length - 1]?.focus();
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
        inst.observer.observe(select, {
          attributes: true,
          attributeFilter: ['disabled', 'aria-invalid', 'aria-describedby', 'aria-label', 'aria-labelledby'],
          childList: true,
          subtree: true,
        });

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
      if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
    }

    const panelOrigins = new Map();

    function openFloat(trigger, panel, type) {
      if (activeFloat && activeFloat.panel === panel) {
        closeActive(false);
        return;
      }
      closeAllFloating();
      const portal = getPortal(trigger);
      if (panel.parentElement !== portal) {
        if (!panelOrigins.has(panel) && panel.parentNode) {
          const anchor = document.createComment('kiln-float');
          panel.before(anchor);
          panelOrigins.set(panel, anchor);
        }
        portal.appendChild(panel);
      } else {
        syncPortalTheme(trigger);
      }
      const align = trigger.dataset.kilnAlign || 'start';
      showFloatingPanel(panel, () => {
        positionFloating(trigger, panel, { align, gap: 6, edge: 12 });
      });
      trigger.setAttribute('aria-expanded', 'true');
      activeFloat = { trigger, panel, type, align };
      if (type === 'popover') {
        const focusables = getPopoverFocusables(panel);
        if (focusables.length) {
          focusables[0].focus({ preventScroll: true });
        } else {
          if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
          panel.focus({ preventScroll: true });
        }
      }
    }

    function getMenuItems(panel) {
      return [...panel.querySelectorAll('[role="menuitem"]:not(:disabled):not([aria-disabled="true"]), .kiln-dropdown__item:not(:disabled):not([aria-disabled="true"])')]
        .filter((el) => !el.hidden && el.getClientRects().length > 0);
    }

    function getPopoverFocusables(panel) {
      const hasLayout = typeof panel.getClientRects === 'function' && panel.getClientRects().length > 0;
      return [...panel.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.hidden && !el.closest('[hidden]') && el.getAttribute('aria-hidden') !== 'true' && (!hasLayout || el.getClientRects().length > 0));
    }

    registerFloatingController({
      isOpen: () => activeFloat !== null,
      close: (restoreFocus) => closeActive(restoreFocus),
    });

    const entryControllers = new Map();
    registerCleanup((scope) => {
      for (const item of [...entries]) {
        if (!item.container.isConnected || (scope && scope.contains(item.container))) {
          if (activeFloat && activeFloat.panel === item.panel) closeActive(false, true);
          entryControllers.get(item.container)?.abort();
          entryControllers.delete(item.container);
          delete item.container.dataset.kilnDropdownReady;
          delete item.container.dataset.kilnPopoverReady;
          const anchor = panelOrigins.get(item.panel);
          if (item.container.isConnected && anchor?.parentNode) {
            item.panel.hidden = true;
            anchor.replaceWith(item.panel);
            panelOrigins.delete(item.panel);
          } else if (!item.container.isConnected) {
            anchor?.remove();
            panelOrigins.delete(item.panel);
            item.panel.remove();
          } else {
            item.panel.hidden = true;
          }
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
          if (activeFloat.type === 'dropdown' && target instanceof Element) {
            const item = target.closest('.kiln-dropdown__item, [role="menuitem"]');
            if (item && !item.disabled && item.getAttribute('aria-disabled') !== 'true') {
              closeActive(false);
            }
          }
          return;
        }
        closeActive(false);
      });

      document.addEventListener('focusin', (event) => {
        if (!activeFloat) return;
        const target = event.target instanceof Node ? event.target : null;
        if (!target) return;
        if (activeFloat.trigger.contains(target) || activeFloat.panel.contains(target)) return;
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
        if (event.key === 'Tab') {
          if (activeFloat.type === 'dropdown') {
            if (activeFloat.panel.contains(document.activeElement) && activeFloat.trigger.isConnected) {
              activeFloat.trigger.focus({ preventScroll: true });
            }
            closeActive(false);
            return;
          }
          if (activeFloat.type === 'popover') {
            const focusables = getPopoverFocusables(activeFloat.panel);
            if (!focusables.length) {
              if (event.shiftKey) {
                event.preventDefault();
                closeActive(true);
              } else {
                if (activeFloat.trigger.isConnected) activeFloat.trigger.focus({ preventScroll: true });
                closeActive(false);
              }
              return;
            }
            if (event.shiftKey && (document.activeElement === focusables[0] || document.activeElement === activeFloat.panel)) {
              event.preventDefault();
              closeActive(true);
            } else if (!event.shiftKey && document.activeElement === focusables[focusables.length - 1]) {
              if (activeFloat.trigger.isConnected) activeFloat.trigger.focus({ preventScroll: true });
              closeActive(false);
            }
            return;
          }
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
        if (!isAnchorInView(activeFloat.trigger)) {
          closeActive(false, true);
          return;
        }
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
        const controller = new AbortController();
        const { signal } = controller;
        entryControllers.set(container, controller);
        panel.hidden = true;
        trigger.setAttribute('aria-haspopup', 'menu');
        trigger.setAttribute('aria-expanded', 'false');
        connectTrigger(panel, trigger);
        entries.add({ container, trigger, panel });

        trigger.addEventListener('click', (event) => {
          event.preventDefault();
          openFloat(trigger, panel, 'dropdown');
        }, { signal });

        trigger.addEventListener('keydown', (event) => {
          if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            if (activeFloat?.panel !== panel) openFloat(trigger, panel, 'dropdown');
            const items = getMenuItems(panel);
            (event.key === 'ArrowUp' ? items[items.length - 1] : items[0])?.focus();
          }
        }, { signal });
      });

      queryAllWithSelf(scope, '[data-kiln-popover]').forEach((container) => {
        if (container.dataset.kilnPopoverReady === 'true') return;
        const trigger = container.querySelector('[data-kiln-popover-trigger]');
        const panel = container.querySelector('[data-kiln-popover-panel], .kiln-popover__panel');
        if (!trigger || !panel) return;
        container.dataset.kilnPopoverReady = 'true';
        const controller = new AbortController();
        const { signal } = controller;
        entryControllers.set(container, controller);
        panel.hidden = true;
        if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'dialog');
        if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog');
        trigger.setAttribute('aria-expanded', 'false');
        connectTrigger(panel, trigger);
        entries.add({ container, trigger, panel });

        trigger.addEventListener('click', (event) => {
          event.preventDefault();
          openFloat(trigger, panel, 'popover');
        }, { signal });

        panel.addEventListener('click', (event) => {
          if (event.target instanceof Element && event.target.closest('[data-kiln-popover-close]') && activeFloat?.panel === panel) {
            closeActive(true);
          }
        }, { signal });
      });
    });
  })();
  /* === 05-tabs.js === */
  /* Accessible Tabs & Section Nav Controller with GPU Sliding Ink Bar & Directional Panel Cross-Fade */
  (() => {
    const cleanups = new Map();
    const syncs = new WeakMap();
    const nowMs = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
    const ownEls = (root, sel, scopeSel) => [...root.querySelectorAll(sel)].filter((el) => (el.closest(scopeSel) || root) === root);
    const isTabSelected = (t) => t.classList.contains('is-active') || t.getAttribute('aria-selected') === 'true';

    function createInk(host) {
      if (!host) return null;
      const ink = document.createElement('span');
      ink.className = 'kiln-tabs__ink is-instant';
      ink.setAttribute('aria-hidden', 'true');
      host.appendChild(ink);
      return ink;
    }

    function applyInkGeometry(host, ink, activeEl, instant, vertical, setTop, state) {
      if (!ink || !host) return;
      if (!activeEl) {
        host.classList.remove('has-ink');
        ink.style.opacity = '0';
        return;
      }
      if (activeEl.offsetWidth === 0 && activeEl.offsetHeight === 0) return;
      const useInstant = instant || !host.classList.contains('has-ink') || reducedMotion();
      if (!useInstant) state.until = nowMs() + 260;
      host.classList.add('has-ink');
      ink.style.opacity = '';
      ink.classList.toggle('is-instant', useInstant);
      if (vertical) {
        ink.style.width = '';
        ink.style.height = `${activeEl.offsetHeight}px`;
        ink.style.transform = `translateY(${activeEl.offsetTop}px)`;
      } else {
        ink.style.height = '';
        ink.style.width = `${activeEl.offsetWidth}px`;
        if (setTop) ink.style.top = `${activeEl.offsetTop + activeEl.offsetHeight - 1}px`;
        ink.style.transform = `translateX(${activeEl.offsetLeft}px)`;
      }
      if (useInstant && !reducedMotion()) {
        void ink.offsetWidth;
        ink.classList.remove('is-instant');
      }
    }

    function mountInkWatcher(host, signal, state, syncFn) {
      const syncSmart = () => syncFn(!(Boolean(host?.classList.contains('has-ink')) && nowMs() < state.until));
      if (host) watchSize(host, syncSmart);
      syncFn(true);
      window.requestAnimationFrame(() => { if (!signal.aborted) syncSmart(); });
      return syncSmart;
    }

    registerCleanup((scope) => {
      for (const [node, cleanup] of [...cleanups]) {
        if (!node.isConnected || (scope && (scope === node || scope.contains(node)))) {
          cleanup();
          cleanups.delete(node);
        }
      }
    });

    registerModule((scope) => {
      queryAllWithSelf(scope, '[data-kiln-tabs]').forEach((group) => {
        const findList = () => ownEls(group, '.kiln-tabs__list, .kiln-canvas-tabs', '[data-kiln-tabs]')[0] || null;
        if (group.dataset.kilnTabsReady === 'true') {
          const existingList = findList();
          if (existingList) resizeMounts.get(existingList)?.();
          syncs.get(group)?.();
          return;
        }
        group.dataset.kilnTabsReady = 'true';

        const getTabs = () => ownEls(group, '[role="tab"][data-kiln-tab]', '[data-kiln-tabs]');
        const getPanels = () => ownEls(group, '[role="tabpanel"][data-kiln-panel]', '[data-kiln-tabs]');
        const tabs = getTabs();
        if (!tabs.length) {
          delete group.dataset.kilnTabsReady;
          return;
        }

        const controller = new AbortController();
        const { signal } = controller;
        const list = findList();
        const ink = createInk(list);
        const state = { until: 0 };

        cleanups.set(group, () => {
          controller.abort();
          ink?.remove();
          list?.classList.remove('has-ink');
          syncs.delete(group);
          delete group.dataset.kilnTabsReady;
        });

        const isVertical = () => {
          if (!list) return false;
          const dir = typeof window.getComputedStyle === 'function' ? window.getComputedStyle(list).flexDirection : '';
          if (dir) return dir.startsWith('column');
          return group.classList.contains('kiln-tabs--vertical') || list.getAttribute('aria-orientation') === 'vertical';
        };

        let currentIndex = Math.max(0, tabs.findIndex(isTabSelected));

        const syncInk = (instant = false) => {
          if (signal.aborted) return;
          const activeTab = getTabs().find(isTabSelected);
          if (activeTab) applyInkGeometry(list, ink, activeTab, instant, isVertical(), false, state);
        };

        const activate = (target, focus = false, updateHash = false, animate = true, emit = true) => {
          const curTabs = getTabs();
          const byNode = typeof target !== 'string';
          const name = byNode ? (target.dataset.kilnTab || '') : target;
          const nextIdx = byNode ? curTabs.indexOf(target) : curTabs.findIndex((t) => t.dataset.kilnTab === name);
          const dir = nextIdx >= currentIndex ? 1 : -1;
          if (nextIdx >= 0) currentIndex = nextIdx;

          curTabs.forEach((tab) => {
            const active = byNode ? tab === target : tab.dataset.kilnTab === name;
            tab.setAttribute('aria-selected', String(active));
            tab.tabIndex = active ? 0 : -1;
            tab.setAttribute('tabindex', active ? '0' : '-1');
            tab.classList.toggle('is-active', active);
            if (active && focus) tab.focus();
          });

          const vertical = isVertical();
          getPanels().forEach((panel) => {
            const show = panel.dataset.kilnPanel === name;
            const wasHidden = panel.hidden;
            panel.hidden = !show;
            if (show && wasHidden && animate && !reducedMotion() && typeof panel.animate === 'function') {
              const axis = vertical ? 'Y' : 'X';
              panel.animate(
                [{ opacity: 0, transform: `translate${axis}(${dir * (vertical ? 6 : 8)}px)` }, { opacity: 1, transform: `translate${axis}(0)` }],
                { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
              );
            }
          });

          if (!emit) return;
          syncInk(!animate);
          if (updateHash && group.hasAttribute('data-kiln-tabs-hash')) {
            try { window.history.replaceState(null, '', `#${encodeURIComponent(name)}`); } catch { /* opaque origin */ }
          }
          group.dispatchEvent(new CustomEvent('kiln:tab-change', { bubbles: true, detail: { tab: name } }));
        };

        const delegateRoot = list || group;
        delegateRoot.addEventListener('click', (event) => {
          const tab = event.target instanceof Element ? event.target.closest('[role="tab"][data-kiln-tab]') : null;
          if (!tab || (tab.closest('[data-kiln-tabs]') || group) !== group || tab.disabled) return;
          activate(tab.dataset.kilnTab || '', false, true);
        }, { signal });

        delegateRoot.addEventListener('keydown', (event) => {
          const tab = event.target instanceof Element ? event.target.closest('[role="tab"][data-kiln-tab]') : null;
          if (!tab || (tab.closest('[data-kiln-tabs]') || group) !== group) return;
          const vertical = isVertical();
          const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft';
          const nextKey = vertical ? 'ArrowDown' : 'ArrowRight';
          if (![prevKey, nextKey, 'Home', 'End'].includes(event.key)) return;
          const enabledTabs = getTabs().filter((el) => !el.disabled);
          if (!enabledTabs.length) return;
          event.preventDefault();
          const cur = enabledTabs.indexOf(tab);
          const nextIdx =
            event.key === 'Home' ? 0
            : event.key === 'End' ? enabledTabs.length - 1
            : event.key === nextKey ? (cur + 1) % enabledTabs.length
            : (cur - 1 + enabledTabs.length) % enabledTabs.length;
          activate(enabledTabs[nextIdx].dataset.kilnTab || '', true, true);
        }, { signal });

        if (group.hasAttribute('data-kiln-tabs-hash')) {
          const syncFromHash = (animate = false) => {
            if (!window.location.hash) return false;
            let hashName = '';
            try { hashName = decodeURIComponent(window.location.hash.slice(1)); } catch { return false; }
            if (getTabs().some((tab) => tab.dataset.kilnTab === hashName && !tab.disabled)) {
              activate(hashName, false, false, animate);
              return true;
            }
            return false;
          };
          window.addEventListener('hashchange', () => { if (group.isConnected) syncFromHash(true); }, { signal });
          if (syncFromHash(false)) {
            syncs.set(group, mountInkWatcher(list, signal, state, syncInk));
            return;
          }
        }

        const curTabs = getTabs();
        const initialActive = curTabs.find((tab) => tab.classList.contains('is-active') && !tab.disabled)
          || curTabs.find((tab) => tab.getAttribute('aria-selected') === 'true' && !tab.disabled)
          || curTabs.find((tab) => !tab.disabled);
        if (initialActive) activate(initialActive, false, false, false, false);
        syncs.set(group, mountInkWatcher(list, signal, state, syncInk));
      });

      // Progressive GPU sliding ink bar for .kiln-section-nav
      queryAllWithSelf(scope, '.kiln-section-nav').forEach((nav) => {
        if (nav.dataset.kilnSectionNavReady === 'true') {
          resizeMounts.get(nav)?.();
          syncs.get(nav)?.();
          return;
        }
        const getLinks = () => ownEls(nav, '.kiln-section-nav__link', '.kiln-section-nav');
        if (!getLinks().length) return;

        nav.dataset.kilnSectionNavReady = 'true';
        const controller = new AbortController();
        const { signal } = controller;
        const ink = createInk(nav);
        const state = { until: 0 };
        let lastActive = null;
        let observer = null;

        cleanups.set(nav, () => {
          controller.abort();
          observer?.disconnect();
          ink.remove();
          nav.classList.remove('has-ink');
          syncs.delete(nav);
          delete nav.dataset.kilnSectionNavReady;
        });

        const getActiveLink = () => {
          const links = getLinks();
          return links.find((el) => el.classList.contains('is-active'))
            || links.find((el) => ['page', 'true'].includes(el.getAttribute('aria-current')))
            || links.find((el) => el.getAttribute('aria-selected') === 'true')
            || null;
        };

        const syncInk = (instant = false) => {
          if (signal.aborted) return;
          lastActive = getActiveLink();
          applyInkGeometry(nav, ink, lastActive, instant, false, true, state);
        };

        nav.addEventListener('click', (event) => {
          if ((event.button && event.button !== 0) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          const link = event.target?.closest?.('.kiln-section-nav__link');
          if (!link || !nav.contains(link) || (link.closest('.kiln-section-nav') || nav) !== nav) return;
          if (link.disabled || link.getAttribute('aria-disabled') === 'true') return;
          if (getActiveLink() === link) { syncInk(false); return; }
          const href = link.getAttribute('href') || '';
          if (event.defaultPrevented || link.tagName === 'BUTTON' || !link.hasAttribute('href') || href.startsWith('#')) {
            const links = getLinks();
            const hadCurrent = links.some((el) => el.hasAttribute('aria-current'));
            links.forEach((item) => {
              const active = item === link;
              item.classList.toggle('is-active', active);
              if (hadCurrent) {
                if (active) item.setAttribute('aria-current', 'page');
                else item.removeAttribute('aria-current');
              }
              if (item.getAttribute('role') === 'tab') item.setAttribute('aria-selected', String(active));
            });
            syncInk(false);
          } else {
            queueMicrotask(() => { if (!signal.aborted && getActiveLink() !== lastActive) syncInk(false); });
          }
        }, { signal });

        if (typeof MutationObserver === 'function') {
          observer = new MutationObserver((records) => {
            if (signal.aborted) return;
            const relevant = !Array.isArray(records) || !records.length || records.some((m) =>
              m.type === 'childList'
                ? [...(m.addedNodes || []), ...(m.removedNodes || [])].some((n) => n !== ink)
                : (m.target !== ink && m.target !== nav)
            );
            if (relevant) syncInk(false);
          });
          observer.observe(nav, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-current', 'aria-selected'] });
        }

        const watcher = mountInkWatcher(nav, signal, state, syncInk);
        syncs.set(nav, () => (nav.classList.contains('has-ink') && getActiveLink() !== lastActive ? syncInk(false) : watcher()));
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
      const bt = styles.borderTopWidth;
      body.style.overflow = 'hidden';
      body.style.boxSizing = 'border-box';

      const anim = body.animate(
        [
          { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', opacity: 0 },
          { height: `${fullHeight}px`, paddingTop: pt, paddingBottom: pb, borderTopWidth: bt, opacity: 1 },
        ],
        { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
      runningAnims.set(details, anim);
      const clean = () => {
        body.style.overflow = '';
        body.style.boxSizing = '';
        runningAnims.delete(details);
      };
      anim.onfinish = clean;
      anim.oncancel = clean;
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
      const bt = styles.borderTopWidth;
      details.classList.add('is-closing');
      body.style.overflow = 'hidden';
      body.style.boxSizing = 'border-box';

      const anim = body.animate(
        [
          { height: `${startHeight}px`, paddingTop: pt, paddingBottom: pb, borderTopWidth: bt, opacity: 1 },
          { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', opacity: 0 },
        ],
        { duration: 180, easing: 'cubic-bezier(0.4, 0, 1, 1)' }
      );
      runningAnims.set(details, anim);
      anim.onfinish = () => {
        body.style.overflow = '';
        body.style.boxSizing = '';
        runningAnims.delete(details);
        details.open = false;
        details.classList.remove('is-closing');
      };
      anim.oncancel = () => {
        body.style.overflow = '';
        body.style.boxSizing = '';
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
        const interactive = event.target.closest('a, button, input, select, textarea, label');
        if (interactive && summary.contains(interactive)) return;
        const details = summary.parentElement;
        if (!(details instanceof HTMLDetailsElement)) return;
        event.preventDefault();

        if (details.open && !details.classList.contains('is-closing')) {
          closeDisclosure(details);
        } else {
          const group = details.closest('[data-kiln-disclosure-group]');
          if (group) {
            group.querySelectorAll('details.kiln-disclosure[open]').forEach((sibling) => {
              if (sibling !== details && !sibling.contains(details) && sibling.closest('[data-kiln-disclosure-group]') === group && sibling.parentElement === details.parentElement) {
                closeDisclosure(sibling);
              }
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
      const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const tr = activeTrigger.getBoundingClientRect();
      const tip = layer.getBoundingClientRect();
      let extraGap = 0;
      if (typeof window.getComputedStyle === 'function') {
        const raw = window.getComputedStyle(activeTrigger).getPropertyValue('--kiln-tooltip-offset');
        const parsed = parseFloat(raw);
        if (Number.isFinite(parsed) && parsed > 0) extraGap = parsed;
      }
      const gap = 8 + extraGap;
      const rawPlacement = (activeTrigger.getAttribute('data-kiln-tooltip-placement') || 'top').toLowerCase();
      const preferred = ['top', 'bottom', 'left', 'right'].includes(rawPlacement) ? rawPlacement : 'top';
      let resolved = preferred;
      let left;
      let top;

      if (preferred === 'right' || preferred === 'left') {
        const rightPos = tr.right + gap;
        const leftPos = tr.left - tip.width - gap;
        if (preferred === 'right') {
          if (rightPos + tip.width <= vw - gap || leftPos < gap) {
            resolved = 'right';
            left = rightPos;
          } else {
            resolved = 'left';
            left = leftPos;
          }
        } else if (leftPos >= gap || rightPos + tip.width > vw - gap) {
          resolved = 'left';
          left = leftPos;
        } else {
          resolved = 'right';
          left = rightPos;
        }
        const maxLeft = Math.max(gap, vw - tip.width - gap);
        const maxTop = Math.max(gap, vh - tip.height - gap);
        left = Math.max(gap, Math.min(maxLeft, left));
        top = Math.max(gap, Math.min(maxTop, tr.top + (tr.height - tip.height) / 2));
      } else {
        const maxLeft = Math.max(gap, vw - tip.width - gap);
        left = Math.max(gap, Math.min(maxLeft, tr.left + (tr.width - tip.width) / 2));
        const above = tr.top - tip.height - gap;
        const below = tr.bottom + gap;
        if (preferred === 'bottom') {
          if (below + tip.height <= vh - gap || above < gap) {
            resolved = 'bottom';
            top = below;
          } else {
            resolved = 'top';
            top = above;
          }
        } else if (above >= gap || below + tip.height > vh - gap) {
          resolved = 'top';
          top = above;
        } else {
          resolved = 'bottom';
          top = below;
        }
        top = Math.max(gap, Math.min(Math.max(gap, vh - tip.height - gap), top));
      }

      layer.setAttribute('data-placement', resolved);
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

      const reposition = rafThrottle(() => {
        if (!activeTrigger || !layer || layer.hidden) return;
        if (!isAnchorInView(activeTrigger)) {
          hide(true);
          return;
        }
        positionNow();
      });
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
        if (!trigger) return;
        let visible = true;
        try {
          visible = typeof trigger.matches === 'function' ? trigger.matches(':focus-visible') : true;
        } catch {
          visible = true;
        }
        if (visible) show(trigger, { glide: isWarm() });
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
    const controlCleanups = new Map();
    const segmentedSyncs = new WeakMap();
    const getNow = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
    const qsa = (el, sel) => [...(el?.querySelectorAll?.(sel) || [])];
    const resolveEl = (f) => (typeof f === 'string' ? document.querySelector(f) : f);
    const mk = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (tag === 'button') el.type = 'button';
      if (text != null) el.textContent = text;
      return el;
    };
    const fireInputChange = (el) => {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const mountCtrl = (el, key, extra) => {
      el.dataset[key] = 'true';
      const ctrl = new AbortController();
      controlCleanups.set(el, () => {
        ctrl.abort();
        extra?.();
        delete el.dataset[key];
      });
      return ctrl.signal;
    };
    const onResetSoon = (form, signal, fn) => form?.addEventListener('reset', () => window.setTimeout(() => { if (!signal.aborted) fn(); }, 0), { signal });
    let leaving = false;
    let beforeUnloadBound = false;
    let globalListenersBound = false;

    function serializeForm(form) {
      const params = new URLSearchParams();
      const fileSig = (f) => (f?.name ? `${f.name}:${f.size}:${f.lastModified}` : '');
      let usedFormData = false;
      if (typeof FormData === 'function') {
        try {
          for (const [k, v] of new FormData(form).entries()) {
            params.append(k, typeof File !== 'undefined' && v instanceof File ? fileSig(v) : String(v));
          }
          usedFormData = true;
        } catch { /* fallback for non-native form mocks */ }
      }
      const fields = form.elements ? Array.from(form.elements) : qsa(form, 'input, select, textarea');
      for (let i = 0; i < fields.length; i += 1) {
        const el = fields[i];
        if (!el || el.disabled || el.hasAttribute?.('disabled')) continue;
        const fieldName = el.name || el.getAttribute?.('name') || '';
        if (usedFormData && fieldName) continue;
        const tag = el.tagName;
        if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') continue;
        const type = (el.type || el.getAttribute?.('type') || '').toLowerCase();
        if (/^(?:button|submit|reset|image)$/.test(type)) continue;
        const key = fieldName || `__kiln_unnamed_${el.id || i}`;
        if (type === 'file') {
          params.append(key, Array.from(el.files || []).map(fileSig).join('|'));
        } else if (type === 'checkbox' || type === 'radio') {
          if (el.checked) params.append(key, el.value || 'on');
        } else if (tag === 'SELECT' && el.multiple) {
          for (const opt of Array.from(el.selectedOptions || [])) params.append(key, opt.value);
        } else {
          params.append(key, el.value ?? '');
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
      const root = options?.root;
      const successMsg = options.successMessage || t('copySuccess', root);
      const errorMsg = options.errorMessage || t('copyError', root);
      const showToast = options.toast !== false;

      const done = (ok) => {
        if (showToast) {
          toastApi.show({
            id: 'kiln-copy-feedback',
            type: ok ? 'success' : 'error',
            title: ok ? successMsg : errorMsg,
            root,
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
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      helper.remove();
      return ok;
    }

    function smoothRemove(el) {
      if (!el) return;
      const isTag = el.classList.contains('kiln-tag');
      smoothCollapse(el, { axis: isTag ? 'x' : 'y', duration: isTag ? 180 : 220 });
    }

    function syncTableWrapOverflow(wrap) {
      if (!(wrap instanceof HTMLElement) || wrap.clientWidth <= 0) return;
      const overflows = wrap.scrollWidth > wrap.clientWidth + 1;
      if (overflows) wrap.setAttribute('tabindex', '0');
      else wrap.removeAttribute('tabindex');
      const prev = wrap.previousElementSibling;
      if (prev?.classList.contains('kiln-table-scroll-hint')) {
        prev.classList.toggle('is-visible', overflows);
        prev.classList.toggle('is-hidden', !overflows);
      }
    }

    registerCleanup((scope) => {
      const sweep = (map, fn) => {
        for (const [el, val] of [...map]) {
          if (!el.isConnected || (scope && scope.contains(el))) { fn(val); map.delete(el); }
        }
      };
      sweep(formEntries, (entry) => entry.controller.abort());
      sweep(tableSelectCleanups, (fn) => fn());
      sweep(controlCleanups, (fn) => fn());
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
          const notice = dismissBtn.closest('.kiln-notice');
          if (notice) {
            notice.dispatchEvent(new CustomEvent('kiln:notice-dismiss', { bubbles: true }));
            if (notice.contains(document.activeElement)) {
              const focusSel = 'button:not(:disabled), [href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
              const parentOf = (n) => n?.parentElement || (n?.parentNode?.tagName ? n.parentNode : null);
              const isVisibleFocusable = (el) => {
                if (!el || el.disabled || el.hasAttribute?.('disabled') || el.getAttribute?.('tabindex') === '-1') return false;
                if (el.tagName === 'INPUT' && String(el.type || el.getAttribute?.('type') || '').toLowerCase() === 'hidden') return false;
                for (let cur = el; cur?.tagName; cur = parentOf(cur)) {
                  if (cur.hidden || cur.hasAttribute?.('hidden') || cur.getAttribute?.('aria-hidden') === 'true') return false;
                }
                return true;
              };
              const findIn = (node) => (node?.matches?.(focusSel) && isVisibleFocusable(node) ? node : qsa(node, focusSel).find(isVisibleFocusable) || null);
              const parentEl = parentOf(notice);
              const sibs = [...(parentEl?.children || [])];
              const idx = sibs.indexOf(notice);
              const orderedSibs = idx >= 0 ? [...sibs.slice(idx + 1), ...sibs.slice(0, idx).reverse()] : [];
              let nextFocus = null;
              for (const sib of orderedSibs) {
                nextFocus = findIn(sib);
                if (nextFocus) break;
              }
              if (!nextFocus) {
                nextFocus = parentEl?.closest?.('[tabindex], .kiln-admin') || parentEl;
                if (nextFocus && !nextFocus.hasAttribute?.('tabindex')) nextFocus.setAttribute?.('tabindex', '-1');
              }
              nextFocus?.focus?.({ preventScroll: true });
            }
            smoothRemove(notice);
          }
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
            root: copyBtn,
            successMessage: copyBtn.dataset.copySuccess || t('copySuccess', copyBtn),
            errorMessage: copyBtn.dataset.copyError || t('copyError', copyBtn),
          });
          if (ok) {
            if (copyBtn._kilnCopyTimer) window.clearTimeout(copyBtn._kilnCopyTimer);
            copyBtn.classList.add('is-copied');
            const useEl = copyBtn.querySelector('use');
            if (useEl) {
              if (!copyBtn._origIcon) {
                const cur = useEl.getAttribute('href') || '';
                if (cur) copyBtn._origIcon = cur.replace(/#circle-check$/, '#copy');
              }
              if (copyBtn._origIcon) useEl.setAttribute('href', copyBtn._origIcon.replace(/#[^#]+$/, '#circle-check'));
            }
            copyBtn._kilnCopyTimer = window.setTimeout(() => {
              copyBtn._kilnCopyTimer = null;
              if (useEl && copyBtn._origIcon) useEl.setAttribute('href', copyBtn._origIcon);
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
            const next = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
            qsa(table, 'th[aria-sort]').forEach((cell) => { if (cell !== th) cell.setAttribute('aria-sort', 'none'); });
            th.setAttribute('aria-sort', next);
            const colIdx = [...th.parentElement.children].indexOf(th);
            const key = sortBtn.dataset.sortKey || String(colIdx);
            if (table.hasAttribute('data-kiln-sort-client') && table.tBodies[0]) {
              const tbody = table.tBodies[0];
              const rows = [...tbody.rows];
              const sortLocale = getSortLocale(table);
              const isEmpty = (raw) => !raw || /^(?:-|—|–|--)$/.test(raw);
              const parseSortNum = (raw) => {
                const cleaned = raw.replace(/[,¥$€£￥%\s]/g, '');
                return isEmpty(cleaned) ? NaN : Number(cleaned);
              };
              rows.sort((a, b) => {
                const va = a.cells[colIdx]?.dataset.sortValue ?? a.cells[colIdx]?.textContent?.trim() ?? '';
                const vb = b.cells[colIdx]?.dataset.sortValue ?? b.cells[colIdx]?.textContent?.trim() ?? '';
                const ea = isEmpty(va), eb = isEmpty(vb);
                if (ea !== eb) return ea ? 1 : -1;
                if (ea && eb) return 0;
                const na = parseSortNum(va), nb = parseSortNum(vb);
                const aNum = !Number.isNaN(na), bNum = !Number.isNaN(nb);
                const cmp = aNum && bNum ? na - nb : aNum !== bNum ? (aNum ? -1 : 1) : va.localeCompare(vb, sortLocale);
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
        const msgRoot = [...formEntries.values()].find((entry) => entry.form.isConnected && entry.dirty && !entry.submitting)?.form || link;
        const confirmed = await overlayEngine.confirm({
          root: msgRoot,
          title: t('unsavedLeaveTitle', msgRoot),
          description: t('unsavedLeaveDesc', msgRoot),
          body: t('unsavedLeaveBody', msgRoot),
          confirmLabel: t('unsavedLeaveConfirm', msgRoot),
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
    const getAiFieldInput = (field) => field?.querySelector('input.kiln-input, textarea.kiln-textarea') || null;

    function setAiFieldLoading(field, loading, statusText) {
      const el = resolveEl(field);
      if (!el) return;
      const isBusy = Boolean(loading);
      el.classList.toggle('is-loading', isBusy);
      el.setAttribute('aria-busy', String(isBusy));
      const liveHint = el.closest('.kiln-field')?.querySelector('.kiln-hint[aria-live]');
      if (liveHint && typeof statusText === 'string') {
        if (isBusy && liveHint._origHint === undefined) liveHint._origHint = liveHint.textContent || '';
        liveHint.textContent = statusText;
      } else if (liveHint && !isBusy && liveHint._origHint !== undefined && statusText === undefined) {
        liveHint.textContent = liveHint._origHint;
        delete liveHint._origHint;
      }
      const input = getAiFieldInput(el);
      if (input) {
        if (isBusy) {
          if (input._prevRo === undefined) input._prevRo = input.readOnly;
          input.readOnly = true;
        } else if (input._prevRo !== undefined) {
          input.readOnly = input._prevRo;
          delete input._prevRo;
        }
      }
      const actionBtns = qsa(el, '[data-kiln-ai-trigger], [data-kiln-ai-action], [data-kiln-ai-undo]');
      if (isBusy && input && actionBtns.includes(document.activeElement)) input.focus({ preventScroll: true });
      actionBtns.forEach((btn) => { btn.disabled = isBusy; });
    }

    function applyAiFieldResult(field, nextValue) {
      const el = resolveEl(field);
      const input = getAiFieldInput(el);
      if (!el || !input) return;
      aiUndoHistory.set(el, input.value);
      input.value = String(nextValue ?? '');
      const undoBtn = el.querySelector('[data-kiln-ai-undo]');
      if (undoBtn) {
        undoBtn.hidden = false;
        el.classList.add('has-undo');
      }
      const flashTarget = el.querySelector(':scope > .kiln-textarea') ? el : input;
      flashTarget.classList.remove('kiln-ai-flash');
      void flashTarget.offsetWidth;
      flashTarget.classList.add('kiln-ai-flash');
      if (flashTarget._aiTimer) window.clearTimeout(flashTarget._aiTimer);
      flashTarget._aiTimer = window.setTimeout(() => {
        flashTarget.classList.remove('kiln-ai-flash');
        delete flashTarget._aiTimer;
      }, 1200);
      fireInputChange(input);
    }

    function undoAiField(field) {
      const el = resolveEl(field);
      const input = getAiFieldInput(el);
      if (!el || !input || !aiUndoHistory.has(el)) return;
      input.value = aiUndoHistory.get(el);
      aiUndoHistory.delete(el);
      const undoBtn = el.querySelector('[data-kiln-ai-undo]');
      if (undoBtn) undoBtn.hidden = true;
      el.classList.remove('has-undo');
      fireInputChange(input);
    }

    registerModule((scope) => {
      bindGlobal();

      // 1. Progress bars
      queryAllWithSelf(scope, '[data-kiln-progress], [data-progress-value]').forEach((el) => {
        const val = Math.min(100, Math.max(0, Number(el.dataset.kilnProgress ?? el.dataset.progressValue) || 0));
        el.style.setProperty('--kiln-progress', `${val}%`);
        if (!el.closest('.kiln-progress')?.classList.contains('kiln-progress--indeterminate')) {
          const track = el.closest('[role="progressbar"], .kiln-progress__track') || (el.classList.contains('kiln-progress') ? el : null);
          if (track) {
            for (const [k, v] of [['role', 'progressbar'], ['aria-valuemin', '0'], ['aria-valuemax', '100']]) {
              if (!track.hasAttribute(k)) track.setAttribute(k, v);
            }
            track.setAttribute('aria-valuenow', String(Math.round(val)));
          }
        }
      });

      // 1b. Clickable table rows (keyboard Enter / Space parity)
      queryAllWithSelf(scope, 'tr[data-kiln-row-click]').forEach((row) => {
        if (row.dataset.kilnRowClickReady === 'true') return;
        const addedTabIndex = !row.hasAttribute('tabindex');
        if (addedTabIndex) row.tabIndex = 0;
        const signal = mountCtrl(row, 'kilnRowClickReady', () => { if (addedTabIndex) row.removeAttribute('tabindex'); });
        row.addEventListener('keydown', (event) => {
          if (event.target !== row || (event.key !== 'Enter' && event.key !== ' ')) return;
          event.preventDefault();
          row.click();
        }, { signal });
      });

      // 2. Table overflow tabindex & real-overflow scroll hint
      queryAllWithSelf(scope, '.kiln-table-wrap').forEach((wrap) => {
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

        const getAllChecks = () => qsa(container, 'tbody input[type="checkbox"][data-kiln-row-check]');
        const getVisibleChecks = () => getAllChecks().filter((c) => !c.disabled && !c.closest('tr[hidden]'));

        let savedPartial = null;
        const rememberPartialIfAny = () => {
          const vis = getVisibleChecks();
          const chk = vis.filter((c) => c.checked);
          savedPartial = chk.length > 0 && chk.length < vis.length ? new Set(chk) : null;
        };

        let transition;
        const syncSelection = () => {
          const visibleChecks = getVisibleChecks();
          const checked = visibleChecks.filter((c) => c.checked);
          getAllChecks().forEach((c) => {
            c.closest('tr')?.classList.toggle('is-selected', !c.disabled && c.checked && !c.closest('tr[hidden]'));
          });
          if (master) {
            master.checked = visibleChecks.length > 0 && checked.length === visibleChecks.length;
            master.indeterminate = checked.length > 0 && checked.length < visibleChecks.length;
          }
          if (bulkBar) {
            const show = checked.length > 0;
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
                const mkFrame = (full) => ({
                  height: full ? `${bulkBar.offsetHeight}px` : '0px',
                  paddingTop: full ? styles.paddingTop : '0px',
                  paddingBottom: full ? styles.paddingBottom : '0px',
                  opacity: full ? 1 : 0,
                  overflow: 'hidden',
                });
                const animation = bulkBar.animate([mkFrame(!show), mkFrame(show)], {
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
          if (!vis.length) { syncSelection(); return; }
          const prevChecked = vis.filter((c) => c.checked);
          if (prevChecked.length > 0 && prevChecked.length < vis.length) {
            savedPartial = new Set(prevChecked);
            vis.forEach((c) => { c.checked = true; });
          } else if (prevChecked.length === vis.length) {
            vis.forEach((c) => { c.checked = false; });
          } else {
            const restorable = savedPartial ? vis.filter((c) => savedPartial.has(c)) : [];
            const useSaved = restorable.length > 0 && restorable.length < vis.length;
            vis.forEach((c) => { c.checked = useSaved ? savedPartial.has(c) : true; });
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
          if (event.pointerType === 'touch' || (event.button != null && event.button !== 0)) return;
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
              const idx = vis.indexOf(tr.querySelector('input[type="checkbox"][data-kiln-row-check]'));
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
            if (idx < 0 || (!swiping && idx === startIdx)) return;
            let changed = false;
            if (!swiping) {
              swiping = true;
              container.classList.add('is-swiping-check');
              if (startCheck.checked !== targetState) { startCheck.checked = targetState; changed = true; }
            }
            for (let i = Math.min(lastIdx, idx), hi = Math.max(lastIdx, idx); i <= hi; i += 1) {
              if (vis[i].checked !== targetState) { vis[i].checked = targetState; changed = true; }
            }
            lastIdx = idx;
            if (changed) { rememberPartialIfAny(); syncSelection(); }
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

          ['pointerup', 'pointercancel'].forEach((ev) => document.addEventListener(ev, finishSwipe, { signal: dragCtrl.signal }));
        }, { signal });

        container.addEventListener('kiln:table-sync', syncSelection, { signal });

        clearBtn?.addEventListener('click', () => {
          savedPartial = null;
          getAllChecks().forEach((c) => { c.checked = false; });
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
        const signal = mountCtrl(wrap, 'kilnSearchReady');
        const sync = () => { clearBtn.hidden = input.value.length === 0; };
        input?.addEventListener('input', sync, { signal });
        onResetSoon(input.form, signal, sync);
        clearBtn.addEventListener('click', () => {
          input.value = '';
          fireInputChange(input);
          input.focus();
        }, { signal });
        sync();
      });

      // 5. Secret field reveal toggle (with form reset sync back to password)
      queryAllWithSelf(scope, '.kiln-secret').forEach((wrap) => {
        if (wrap.dataset.kilnSecretReady === 'true') return;
        wrap.dataset.kilnSecretReady = 'true';
        const input = wrap.querySelector('input');
        const toggle = wrap.querySelector('[data-kiln-secret-toggle]');
        if (!input || !toggle) return;
        const signal = mountCtrl(wrap, 'kilnSecretReady');
        const useEl = toggle.querySelector('use');

        const sync = () => {
          const hasContent = input.value !== '';
          toggle.hidden = !hasContent;
          toggle.disabled = Boolean(input.disabled);
          wrap.classList.toggle('has-toggle', hasContent);
          const visible = input.type === 'text';
          const label = toggle.dataset[visible ? 'hideLabel' : 'showLabel'] || t(visible ? 'hideSecret' : 'showSecret', wrap);
          toggle.setAttribute('aria-label', label);
          toggle.setAttribute('aria-pressed', String(visible));
          toggle.setAttribute('title', label);
          if (useEl) {
            const href = useEl.getAttribute('href') || `${resolveSpriteUrl()}#eye`;
            useEl.setAttribute('href', `${href.split('#')[0]}#${visible ? 'eye-off' : 'eye'}`);
          }
        };

        toggle?.addEventListener('click', () => {
          if (!input.value || input.disabled) return;
          input.type = input.type === 'text' ? 'password' : 'text';
          sync();
        }, { signal });
        input?.addEventListener('input', () => {
          if (!input.value) input.type = 'password';
          sync();
        }, { signal });
        onResetSoon(input.form, signal, () => { input.type = 'password'; sync(); });
        sync();
      });

      // 6. Segmented controls (with GPU-accelerated sliding pill indicator)
      queryAllWithSelf(scope, '[data-kiln-segmented]').forEach((group) => {
        if (group.dataset.kilnSegmentedReady === 'true') {
          resizeMounts.get(group)?.();
          segmentedSyncs.get(group)?.();
          return;
        }
        const thumb = mk('span', 'kiln-segmented__thumb is-instant');
        thumb.setAttribute('aria-hidden', 'true');
        group.prepend(thumb);

        const signal = mountCtrl(group, 'kilnSegmentedReady', () => {
          thumb.remove();
          group.classList.remove('has-thumb');
          segmentedSyncs.delete(group);
        });

        let animUntil = 0;
        const getItems = () => qsa(group, '.kiln-segmented__item');
        const getItemValue = (btn) => (btn ? (btn.dataset.value ?? btn.getAttribute?.('data-value') ?? btn.textContent?.trim() ?? '') : '');
        const getHiddenInput = () => group.querySelector('[data-kiln-segmented-value]');
        const setActiveBtn = (targetBtn) => {
          getItems().forEach((other) => {
            const active = other === targetBtn;
            other.classList.toggle('is-active', active);
            other.setAttribute('aria-pressed', String(active));
          });
        };

        const initItems = getItems();
        const initHidden = getHiddenInput();
        let initialActiveBtn = initItems.find(
          (b) => b.classList.contains('is-active') || b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-selected') === 'true'
        ) || null;
        if (!initialActiveBtn && initHidden?.value) {
          initialActiveBtn = initItems.find((b) => getItemValue(b) === initHidden.value) || null;
          if (initialActiveBtn) setActiveBtn(initialActiveBtn);
        }
        const initialActiveIdx = initialActiveBtn ? initItems.indexOf(initialActiveBtn) : -1;
        const initialValue = initialActiveBtn ? getItemValue(initialActiveBtn) : (initHidden?.value ?? '');
        if (initHidden && initialActiveBtn) initHidden.value = initialValue;

        const syncThumb = (instant = false) => {
          if (signal.aborted) return;
          const activeBtn = getItems().find((b) => b.classList.contains('is-active') || b.getAttribute('aria-pressed') === 'true');
          if (!activeBtn) { group.classList.remove('has-thumb'); return; }
          if (activeBtn.offsetWidth === 0) return;
          const useInstant = instant || !group.classList.contains('has-thumb') || reducedMotion();
          if (!useInstant) animUntil = getNow() + 260;
          group.classList.add('has-thumb');
          thumb.classList.toggle('is-instant', useInstant);
          thumb.style.width = `${activeBtn.offsetWidth}px`;
          thumb.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
          if (useInstant && !reducedMotion()) {
            void thumb.offsetWidth;
            thumb.classList.remove('is-instant');
          }
        };

        const syncSmart = () => syncThumb(!(group.classList.contains('has-thumb') && getNow() < animUntil));
        segmentedSyncs.set(group, syncSmart);

        const activateItem = (btn, moveFocus = false) => {
          if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
          setActiveBtn(btn);
          const nextVal = getItemValue(btn);
          const hidden = getHiddenInput();
          if (hidden) {
            hidden.value = nextVal;
            fireInputChange(hidden);
          }
          if (moveFocus) btn.focus({ preventScroll: true });
          syncThumb(false);
          group.dispatchEvent(new CustomEvent('kiln:change', { bubbles: true, detail: { value: nextVal } }));
        };

        const ownerForm = group.closest?.('form') || initHidden?.form || null;
        if (ownerForm) {
          let resetPending = false;
          const restoreInitial = () => {
            if (!resetPending || signal.aborted) return;
            resetPending = false;
            const curItems = getItems();
            const targetBtn =
              (initialActiveBtn && curItems.includes(initialActiveBtn) ? initialActiveBtn : null)
              || curItems.find((b) => getItemValue(b) === initialValue)
              || curItems[initialActiveIdx] || null;
            setActiveBtn(targetBtn);
            const hidden = getHiddenInput();
            if (hidden) hidden.value = targetBtn ? getItemValue(targetBtn) : initialValue;
            syncThumb(false);
            ownerForm.dispatchEvent(new CustomEvent('kiln:form-sync'));
          };
          ownerForm?.addEventListener('reset', (ev) => {
            if (ev.defaultPrevented) return;
            resetPending = true;
            queueMicrotask(restoreInitial);
            window.setTimeout(restoreInitial, 0);
          }, { signal });
        }

        group.addEventListener('click', (event) => {
          const btn = event.target?.closest?.('.kiln-segmented__item');
          if (!btn || !group.contains(btn) || (btn.closest('[data-kiln-segmented]') || group) !== group) return;
          activateItem(btn, false);
        }, { signal });

        group.addEventListener('keydown', (event) => {
          if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
          const enabled = getItems().filter((b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true');
          const idx = enabled.indexOf(document.activeElement);
          if (!enabled.length || idx === -1) return;
          event.preventDefault();
          const nextIdx =
            event.key === 'Home' ? 0
            : event.key === 'End' ? enabled.length - 1
            : (event.key === 'ArrowRight' || event.key === 'ArrowDown') ? (idx + 1) % enabled.length
            : (idx - 1 + enabled.length) % enabled.length;
          activateItem(enabled[nextIdx], true);
        }, { signal });

        watchSize(group, syncSmart);
        syncThumb(true);
        window.requestAnimationFrame(() => { if (!signal.aborted) syncSmart(); });
      });

      // 7. File Dropzones
      queryAllWithSelf(scope, '[data-kiln-dropzone]').forEach((zone) => {
        if (zone.dataset.kilnDropzoneReady === 'true') return;
        zone.dataset.kilnDropzoneReady = 'true';
        const input = zone.querySelector('input[type="file"]');
        const fileList = zone.querySelector('[data-kiln-dropzone-files]');
        if (!input) return;
        const signal = mountCtrl(zone, 'kilnDropzoneReady', () => zone.classList.remove('is-dragover'));

        const renderFiles = () => {
          if (!fileList) return;
          fileList.replaceChildren();
          const files = [...(input.files || [])];
          files.forEach((file, idx) => {
            const tag = mk('span', 'kiln-tag kiln-tag--primary');
            tag.appendChild(mk('span', '', `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`));
            if (typeof DataTransfer === 'function') {
              const rmBtn = mk('button', 'kiln-tag__remove');
              rmBtn.setAttribute('aria-label', getI18n(zone).removeLabel);
              rmBtn.appendChild(createIconSvg('x', 'kiln-icon kiln-icon--sm', zone));
              rmBtn.disabled = Boolean(input.disabled);
              rmBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (input.disabled) return;
                const dt = new DataTransfer();
                files.forEach((f, i) => { if (i !== idx) dt.items.add(f); });
                input.files = dt.files;
                input.dispatchEvent(new Event('change', { bubbles: true }));
              }, { signal });
              tag.appendChild(rmBtn);
            }
            fileList.appendChild(tag);
          });
        };

        const matchesAccept = (file, acceptStr) => {
          if (!acceptStr?.trim()) return true;
          const rules = acceptStr.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
          if (!rules.length) return true;
          const name = (file.name || '').toLowerCase();
          const type = (file.type || '').toLowerCase();
          return rules.some((rule) => (rule.startsWith('.') ? name.endsWith(rule) : rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : type === rule));
        };

        ['dragenter', 'dragover'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); if (!input.disabled) zone.classList.add('is-dragover'); }, { signal }));
        ['dragleave', 'drop'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('is-dragover'); }, { signal }));
        zone.addEventListener('drop', (e) => {
          if (input.disabled) return;
          const dropped = [...(e.dataTransfer?.files || [])];
          if (!dropped.length) return;
          const accept = input.getAttribute('accept') || '';
          const allowed = dropped.filter((f) => matchesAccept(f, accept));
          if (!allowed.length) {
            const dict = getI18n(zone);
            const baseMsg = dict.dropzoneInvalidType || enI18n.dropzoneInvalidType;
            const hint = accept ? formatI18n(dict.dropzoneAllowedHint || enI18n.dropzoneAllowedHint, { accept }) : '';
            const title = hint ? (getSortLocale(zone) === 'zh-CN' ? `${baseMsg}（${hint}）` : `${baseMsg} (${hint})`) : baseMsg;
            toastApi.show({ type: 'error', title, root: zone });
            return;
          }
          const finalFiles = input.multiple ? allowed : [allowed[0]];
          if (typeof DataTransfer === 'function') {
            const dt = new DataTransfer();
            finalFiles.forEach((f) => dt.items.add(f));
            input.files = dt.files;
          } else if (finalFiles.length === dropped.length) {
            input.files = e.dataTransfer.files;
          }
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }, { signal });
        input?.addEventListener('change', renderFiles, { signal });
        onResetSoon(input.form, signal, renderFiles);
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
          form.dataset.dirty = String(dirty);
          if (changed) form.dispatchEvent(new CustomEvent('kiln:dirty-change', { bubbles: true, detail: { dirty } }));
          syncBeforeUnload();
        };

        ['input', 'change'].forEach((ev) => form.addEventListener(ev, sync, { signal }));
        form.addEventListener('reset', () => {
          if (typeof queueMicrotask === 'function') queueMicrotask(() => { if (!signal.aborted) sync(); });
          window.setTimeout(() => { if (!signal.aborted) sync(); }, 0);
        }, { signal });
        form.addEventListener('kiln:form-sync', () => { if (!signal.aborted) sync(); }, { signal });
        form.addEventListener('kiln:form-clean', () => markClean(form), { signal });
        form.addEventListener('kiln:modal-discard', () => form.reset(), { signal });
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
        const input = getAiFieldInput(field);
        const signal = mountCtrl(field, 'kilnAiReady');

        qsa(field, '[data-kiln-ai-trigger], [data-kiln-ai-action]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (field.classList.contains('is-loading') || btn.disabled) return;
            field.dispatchEvent(new CustomEvent('kiln:ai-trigger', {
              bubbles: true,
              detail: { action: btn.getAttribute('data-kiln-ai-action') || 'assist', field, input, trigger: btn, value: input ? input.value : '' },
            }));
          }, { signal });
        });

        field.querySelector('[data-kiln-ai-undo]')?.addEventListener('click', () => undoAiField(field), { signal });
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
    const cardTabsSyncs = new WeakMap();
    const nowMs = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
    const emitCustom = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
    const fire = (el, type) => el?.dispatchEvent(new Event(type, { bubbles: true }));
    const qsa = (el, sel) => [...(el?.querySelectorAll?.(sel) || [])];
    const iconSm = (name, root) => createIconSvg(name, 'kiln-icon kiln-icon--sm', root);
    const mk = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (tag === 'button') el.type = 'button';
      if (text != null) el.textContent = text;
      return el;
    };
    const mountPattern = (el, key, extra) => {
      el.dataset[key] = 'true';
      const ctrl = new AbortController();
      patternCleanups.set(el, () => {
        ctrl.abort();
        extra?.();
        delete el.dataset[key];
      });
      return { signal: ctrl.signal };
    };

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
      saveBarAnims.get(bar)?.cancel();
      saveBarAnims.delete(bar);
      if (bar.hidden !== show) return;
      if (show) bar.hidden = false;
      if (reducedMotion() || typeof bar.animate !== 'function') {
        bar.hidden = !show;
        return;
      }
      const anim = bar.animate(
        show
          ? [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }]
          : [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(10px)' }],
        show
          ? { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          : { duration: 160, easing: 'cubic-bezier(0.4, 0, 0.85, 0.15)' }
      );
      saveBarAnims.set(bar, anim);
      anim.onfinish = () => {
        if (!show) bar.hidden = true;
        saveBarAnims.delete(bar);
      };
    }

    function normalizeHex(raw) {
      const c = String(raw || '').trim().replace(/^#/, '').toLowerCase();
      return /^[0-9a-f]{3}$/.test(c) ? `#${c[0]}${c[0]}${c[1]}${c[1]}${c[2]}${c[2]}` : /^[0-9a-f]{6}$/.test(c) ? `#${c}` : null;
    }

    function hexToRgb(hex) {
      const norm = normalizeHex(hex);
      return norm ? [1, 3, 5].map((i) => parseInt(norm.slice(i, i + 2), 16)) : null;
    }

    function whiteContrastRatio(hex) {
      const rgb = hexToRgb(hex);
      if (!rgb) return 21;
      const lin = rgb.map((c) => {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 1.05 / (0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2] + 0.05);
    }

    function darkenToWhiteAA(hex) {
      const rgb = hexToRgb(hex);
      if (!rgb) return '#3b5bdb';
      const scaleHex = (k) => `#${rgb.map((c) => Math.max(0, Math.min(255, Math.round(c * k))).toString(16).padStart(2, '0')).join('')}`;
      let lo = 0, hi = 1;
      for (let i = 0; i < 18; i += 1) {
        const mid = (lo + hi) / 2;
        if (whiteContrastRatio(scaleHex(mid)) >= 4.55) lo = mid;
        else hi = mid;
      }
      while (lo > 0.01 && whiteContrastRatio(scaleHex(lo)) < 4.5) lo = Math.max(0, lo - 0.005);
      return scaleHex(lo);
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
        const sig = mountPattern(bar, 'kilnSaveBarReady');
        bar.hidden = form.dataset.dirty !== 'true';
        form.addEventListener('kiln:dirty-change', (e) => setSaveBarVisible(bar, Boolean(e.detail?.dirty)), sig);
      });

      // 2. Tag Input / Token Field (with in-place 3.2s undo slot on click removal)
      queryAllWithSelf(scope, '[data-kiln-tag-input]').forEach((wrap) => {
        if (wrap.dataset.kilnTagInputReady === 'true') return;
        const undoTimers = new Set();
        const clearUndoTimers = () => { undoTimers.forEach((id) => window.clearTimeout(id)); undoTimers.clear(); };
        const popIn = (el, dur = 180) => {
          if (!reducedMotion() && typeof el.animate === 'function') {
            el.animate([{ opacity: 0, transform: 'scale(0.88)' }, { opacity: 1, transform: 'scale(1)' }], { duration: dur, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
          }
        };
        const tagSig = mountPattern(wrap, 'kilnTagInputReady', () => {
          clearUndoTimers();
          qsa(wrap, '[data-kiln-tag-undo]').forEach((el) => el.remove());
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
            if (emit) { fire(hiddenInput, 'input'); fire(hiddenInput, 'change'); }
          }
          if (emit) emitCustom(wrap, 'kiln:tags-change', { values: [...values] });
        };

        const buildTagEl = (clean) => {
          const tag = mk('span', 'kiln-tag kiln-tag--primary');
          tag.dataset.tagVal = clean;
          const removeBtn = mk('button', 'kiln-tag__remove');
          removeBtn.disabled = Boolean(entry.disabled);
          removeBtn.setAttribute('aria-label', getI18n(wrap).removeLabel);
          removeBtn.appendChild(iconSm('x', wrap));
          removeBtn?.addEventListener('click', (ev) => { ev.stopPropagation(); removeTag(tag, undoEnabled()); }, tagSig);
          tag.appendChild(mk('span', '', clean));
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
          if (animate) popIn(tag, 180);
          return true;
        };

        const collapseNode = (el) => { if (el?.isConnected) smoothCollapse(el, { axis: 'x', duration: 180 }); };

        const removeTag = (tagEl, withUndo = false) => {
          if (entry.disabled || entry.readOnly) return;
          const val = tagEl.dataset.tagVal;
          const idx = values.indexOf(val);
          const restoreIdx = idx >= 0 ? idx : values.length;
          if (idx >= 0) values.splice(idx, 1);
          syncHidden(true);
          if (!withUndo) { collapseNode(tagEl); return; }

          const slotWidth = Math.max(58, Math.round(tagEl.getBoundingClientRect().width || tagEl.offsetWidth || 64));
          const i18n = getI18n(wrap);
          const undoBtn = mk('button', 'kiln-tag-undo');
          undoBtn.setAttribute('data-kiln-tag-undo', '');
          undoBtn.setAttribute('aria-label', `${i18n.tagUndoLabel} ${val}`);
          undoBtn.style.width = `${slotWidth}px`;
          undoBtn.appendChild(iconSm('rotate-ccw', wrap));
          undoBtn.appendChild(mk('span', '', i18n.tagUndoLabel));

          insertNodeBefore(tagEl.parentNode || list, undoBtn, tagEl);
          tagEl.remove();

          const timerId = window.setTimeout(() => { undoTimers.delete(timerId); collapseNode(undoBtn); }, 3200);
          undoTimers.add(timerId);

          undoBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            window.clearTimeout(timerId);
            undoTimers.delete(timerId);
            if (!values.includes(val)) {
              values.splice(Math.min(restoreIdx, values.length), 0, val);
              const restored = buildTagEl(val);
              insertNodeBefore(undoBtn.parentNode || list, restored, undoBtn);
              undoBtn.remove();
              popIn(restored, 160);
              syncHidden(true);
            } else {
              undoBtn.remove();
            }
          }, tagSig);
        };

        // Adopt any server-rendered tags first (zero hydration CLS), then hydrate missing values from hidden input
        qsa(list, '.kiln-tag[data-tag-val]').forEach((tagEl) => {
          const clean = (tagEl.dataset.tagVal || tagEl.textContent || '').trim();
          if (!clean || values.includes(clean)) return;
          values.push(clean);
          const rmBtn = tagEl.querySelector('.kiln-tag__remove');
          if (rmBtn) {
            rmBtn.disabled = Boolean(entry.disabled || entry.readOnly);
            const customLabel = (rmBtn.dataset?.removeLabel || rmBtn.getAttribute('data-remove-label') || '').trim();
            const curAria = (rmBtn.getAttribute('aria-label') || '').trim();
            if (customLabel || !curAria || curAria === enI18n.removeLabel || curAria === defaultI18n.removeLabel) {
              rmBtn.setAttribute('aria-label', customLabel || getI18n(wrap).removeLabel);
            }
            rmBtn.addEventListener('click', (ev) => { ev.stopPropagation(); removeTag(tagEl, undoEnabled()); }, tagSig);
          }
        });
        (hiddenInput?.value || '').split(',').map((s) => s.trim()).filter(Boolean).forEach((v) => mountTag(v, false));
        const initialValues = [...values];
        syncHidden(false);

        (wrap.closest?.('form'))?.addEventListener('reset', () => {
          queueMicrotask(() => {
            if (tagSig.signal.aborted) return;
            clearUndoTimers();
            qsa(list, '.kiln-tag[data-tag-val], .kiln-tag-undo').forEach((el) => el.remove());
            values.length = 0;
            initialValues.forEach((v) => mountTag(v, false));
            entry.value = '';
            syncHidden(false);
          });
        }, tagSig);

        const commitEntry = () => {
          if (entry.disabled || entry.readOnly) return;
          const raw = entry.value.trim();
          if (!raw) return;
          let added = false;
          raw.split(/[,，\n]+/).forEach((part) => { if (mountTag(part, true)) added = true; });
          entry.value = '';
          if (added) syncHidden(true);
        };

        wrap.addEventListener('click', (e) => { if (e.target === wrap) entry.focus(); }, tagSig);
        entry.addEventListener('keydown', (e) => {
          if (entry.disabled || entry.readOnly || e.isComposing || e.keyCode === 229) return;
          if (e.key === 'Enter' || e.key === ',' || e.key === '，') {
            e.preventDefault();
            commitEntry();
          } else if (e.key === 'Backspace' && entry.value === '') {
            const tags = qsa(wrap, '.kiln-tag[data-tag-val]');
            if (tags.length) removeTag(tags[tags.length - 1], false);
          }
        }, tagSig);
        entry.addEventListener('blur', commitEntry, tagSig);
      });

      // 3. Repeater (Dynamic Rules / 301 Redirects / Glossary Rows)
      function snapshotDeclarativeNode(node, replaceIdx = '') {
        if (!node) return null;
        if (node.nodeType === 3) return document.createTextNode?.(node.nodeValue || '') || null;
        if ((node.nodeType && node.nodeType !== 1) || !node.tagName) return null;
        if (node.classList?.contains('kiln-listbox') || node.classList?.contains('kiln-combobox')) {
          const inner = [...(node.children || [])].find((c) => c.tagName === 'SELECT') || node.querySelector?.('select');
          if (inner) return snapshotDeclarativeNode(inner, replaceIdx);
        }
        if (
          node.hasAttribute?.('data-kiln-tag-undo') ||
          ['segmented__thumb', 'tabs__ink', 'card__tabs-thumb', 'date-picker__trigger', 'date-picker__clear', 'date-range__trigger', 'date-range__clear']
            .some((s) => node.classList?.contains('kiln-' + s))
        ) return null;

        const tag = node.tagName;
        const clone = node.namespaceURI === 'http://www.w3.org/2000/svg' && document.createElementNS
          ? document.createElementNS('http://www.w3.org/2000/svg', tag.toLowerCase())
          : document.createElement(tag.toLowerCase());
        const stripHydrated =
          (tag === 'SELECT' && (node.hasAttribute?.('data-kiln-listbox') || node.hasAttribute?.('data-kiln-combobox'))) ||
          (tag === 'INPUT' && (node.type || node.getAttribute?.('type') || '').toLowerCase() !== 'hidden' && Boolean(node.closest?.('[data-kiln-date-picker], [data-kiln-date-range]')));

        const copyAttr = (k, v) => {
          if (k && !/^(?:data-kiln-(?:.*-ready|rm-bound)|data-removing|class)$/i.test(k) && !(stripHydrated && /^(?:aria-hidden|tabindex|hidden)$/.test(k))) {
            clone.setAttribute(k, replaceIdx && typeof v === 'string' && v.includes('__INDEX__') ? v.replace(/__INDEX__/g, replaceIdx) : v);
          }
        };
        const attrs = typeof node.attributes?.entries === 'function' && typeof node.attributes?.get === 'function'
          ? node.attributes.entries()
          : (node.attributes?.[Symbol.iterator] ? node.attributes : []);
        for (const a of attrs) {
          if (Array.isArray(a)) copyAttr(a[0], a[1]);
          else copyAttr(a.name, a.value);
        }

        const rawCls = (typeof node.className === 'string' ? node.className : (node.getAttribute?.('class') || node.className?.baseVal)) || '';
        if (rawCls) {
          const cls = rawCls.split(/\s+/).filter((c) => c && !/^(?:has-thumb|has-ink|is-removing|is-dirty)$/.test(c)).join(' ');
          if (cls) {
            clone.setAttribute('class', cls);
            if (typeof clone.className === 'string') {
              try { clone.className = cls; } catch { /* readonly className getter */ }
            }
          } else {
            clone.removeAttribute?.('class');
          }
        }
        if (!stripHydrated && (node.hidden || node.hasAttribute?.('hidden'))) clone.hidden = true;
        if (node.disabled || node.hasAttribute?.('disabled')) clone.disabled = true;
        if (typeof node._text === 'string' && node._text) clone._text = node._text;

        for (const child of node.childNodes || node.children || []) {
          if (child?.parentNode && child.parentNode !== node) continue;
          const c = snapshotDeclarativeNode(child, replaceIdx);
          if (c) clone.appendChild(c);
        }

        if (tag === 'INPUT' || tag === 'TEXTAREA') {
          const val = node.value ?? node.getAttribute?.('value') ?? '';
          clone.value = clone.defaultValue = val;
          if (tag === 'INPUT') clone.checked = clone.defaultChecked = Boolean(node.checked || node.hasAttribute?.('checked'));
        } else if (tag === 'OPTION') {
          const sel = node.selected !== undefined ? Boolean(node.selected) : Boolean(node.hasAttribute?.('selected'));
          clone.selected = clone.defaultSelected = sel;
          if (sel) clone.setAttribute('selected', ''); else clone.removeAttribute('selected');
        } else if (tag === 'SELECT' && node.value !== undefined) {
          clone.value = node.value;
        }
        return clone;
      }

      queryAllWithSelf(scope, '[data-kiln-repeater]').forEach((repeater) => {
        if (repeater.dataset.kilnRepeaterReady === 'true') return;
        const list = repeater.querySelector('.kiln-repeater__list');
        const tpl = repeater.querySelector('template[data-kiln-repeater-template]');
        const addBtn = repeater.querySelector('[data-kiln-repeater-add]');
        const countEl = repeater.querySelector('[data-kiln-repeater-count]');
        if (!list || !tpl) return;
        const getMinRows = () => Math.max(0, Number(repeater.dataset.minRows || 0) || 0);
        const getMaxRows = () => {
          const raw = Number(repeater.dataset.maxRows);
          return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : Infinity;
        };
        const repSig = mountPattern(repeater, 'kilnRepeaterReady', () => {
          qsa(repeater, '[data-kiln-rm-bound]').forEach((b) => delete b.dataset.kilnRmBound);
        });

        const getActiveRows = () => qsa(list, '.kiln-repeater__row:not([data-removing="true"])');
        const initialRowSnapshots = qsa(list, '.kiln-repeater__row').map((r) => snapshotDeclarativeNode(r)).filter(Boolean);
        let seq = initialRowSnapshots.length;

        const syncRows = (emit = false) => {
          const rows = getActiveRows();
          const minRows = getMinRows();
          if (countEl) countEl.textContent = String(rows.length);
          rows.forEach((row) => {
            const rm = row.querySelector('[data-kiln-repeater-remove]');
            if (rm) rm.disabled = rows.length <= minRows;
          });
          if (addBtn) addBtn.disabled = repeater.hasAttribute('data-disabled') || rows.length >= getMaxRows();
          if (emit) {
            fire(repeater, 'change');
            emitCustom(repeater, 'kiln:repeater-change', { count: rows.length });
          }
        };

        const bindRemove = (row) => {
          const btn = row.querySelector('[data-kiln-repeater-remove]');
          if (!btn || btn.dataset.kilnRmBound === 'true') return;
          btn.dataset.kilnRmBound = 'true';
          btn.addEventListener('click', () => {
            if (row.dataset.removing === 'true') return;
            const activeRows = getActiveRows();
            if (activeRows.length <= getMinRows()) return;
            const idx = activeRows.indexOf(row);
            row.dataset.removing = 'true';
            btn.disabled = true;
            syncRows(false);
            smoothCollapse(row, {
              axis: 'y',
              duration: 220,
              onComplete: () => {
                destroyScope(row);
                row.remove();
                syncRows(true);
                const remaining = getActiveRows();
                const nextRow = remaining[Math.min(idx, remaining.length - 1)] || null;
                (nextRow?.querySelector('[data-kiln-repeater-remove]:not(:disabled), input:not(:disabled), select:not(:disabled), button:not(:disabled)') || addBtn)
                  ?.focus?.({ preventScroll: true });
              },
            });
          }, repSig);
        };

        qsa(list, '.kiln-repeater__row').forEach(bindRemove);
        syncRows(false);

        const ownerForm = repeater.closest?.('form') || null;
        if (ownerForm) {
          let resetPending = false;
          const restoreInitialRows = () => {
            if (!resetPending || repSig.signal.aborted) return;
            resetPending = false;
            qsa(list, '.kiln-repeater__row').forEach((row) => { destroyScope(row); row.remove(); });
            seq = initialRowSnapshots.length;
            initialRowSnapshots.forEach((snap) => {
              const freshRow = snapshotDeclarativeNode(snap);
              if (!freshRow) return;
              list.appendChild(freshRow);
              initAll(freshRow);
              bindRemove(freshRow);
            });
            syncRows(false);
            ownerForm.dispatchEvent(new CustomEvent('kiln:form-sync'));
          };
          ownerForm?.addEventListener('reset', (ev) => {
            if (ev.defaultPrevented) return;
            resetPending = true;
            queueMicrotask(restoreInitialRows);
            window.setTimeout(restoreInitialRows, 0);
          }, repSig);
        }

        addBtn?.addEventListener('click', () => {
          if (addBtn.disabled || getActiveRows().length >= getMaxRows()) return;
          const idx = String(++seq);
          let row = null;
          if (typeof tpl.innerHTML === 'string' && tpl.innerHTML.trim()) {
            const holder = mk('div');
            holder.innerHTML = tpl.innerHTML.replace(/__INDEX__/g, idx).trim();
            row = holder.firstElementChild || holder.children?.[0] || null;
          } else {
            const tplChild = tpl.content?.firstElementChild || tpl.firstElementChild || tpl.children?.[0] || null;
            if (tplChild) row = snapshotDeclarativeNode(tplChild, idx);
          }
          if (!row) return;
          list.appendChild(row);
          initAll(row);
          bindRemove(row);
          syncRows(true);

          if (!reducedMotion() && typeof row.animate === 'function') {
            row.style.overflow = 'hidden';
            const anim = row.animate(
              [
                { opacity: 0, height: '0px', transform: 'translate3d(0, -4px, 0)' },
                { opacity: 1, height: `${row.getBoundingClientRect().height}px`, transform: 'translate3d(0, 0, 0)' },
              ],
              { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
            );
            const clean = () => { row.style.overflow = ''; };
            anim.onfinish = anim.oncancel = clean;
          }
          row.querySelector('input, select, textarea')?.focus?.({ preventScroll: true });
        }, repSig);
      });

      // 4. Media picker with host-provided selection, drag-drop, clipboard paste, lightbox zoom & size guard
      queryAllWithSelf(scope, '[data-kiln-media-picker]').forEach((picker) => {
        if (picker.dataset.kilnMediaReady === 'true') return;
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
        const mediaSig = mountPattern(picker, 'kilnMediaReady', cleanup);

        const applyMedia = ({ id = '', url = '', filename = '', meta = '' } = {}, emit = true) => {
          if (objectUrl && url !== objectUrl) cleanup();
          if (idInput) idInput.value = String(id || '');
          if (urlInput) urlInput.value = String(url || '');
          const hasMedia = Boolean(url);
          const curI18n = getI18n(picker);
          picker.classList.toggle('has-media', hasMedia);
          picker.classList.remove('is-error');

          if (thumb) {
            if (hasMedia) {
              const image = mk('img');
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
            fire(urlInput || idInput || picker, 'change');
            emitCustom(picker, 'kiln:media-change', { id, url, filename });
          }
        };

        const getImgSrc = () => urlInput?.value || thumb?.querySelector('img')?.getAttribute('src') || '';
        const handleLocalFile = (file) => {
          if (!file) return;
          if (!file.type?.startsWith('image/')) {
            picker.classList.add('is-error');
            toastApi.show({ type: 'error', title: getI18n(picker).mediaInvalidType, root: picker });
            return;
          }
          if (maxMb > 0 && file.size > maxMb * 1024 * 1024) {
            picker.classList.add('is-error');
            toastApi.show({ type: 'error', title: formatI18n(getI18n(picker).mediaTooLarge, { max: maxMb }), root: picker });
            return;
          }
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = URL.createObjectURL(file);
          localPreviews.set(picker, cleanup);
          const kb = Math.max(1, Math.round(file.size / 1024));
          applyMedia({ id: 'local', url: objectUrl, filename: file.name || 'clipboard-image.png', meta: `${kb} KB · ${getI18n(picker).mediaLocalPreview}` });
          if (typeof Image === 'function') {
            const probe = new Image();
            probe.onload = () => {
              if (getImgSrc() === objectUrl && hintEl) hintEl.textContent = `${probe.naturalWidth} × ${probe.naturalHeight} px · ${kb} KB`;
            };
            probe.src = objectUrl;
          }
        };

        const initHasMedia = Boolean(getImgSrc());
        picker.classList.toggle('has-media', initHasMedia);
        if (clearBtn) clearBtn.hidden = !initHasMedia;

        const triggerPick = () => {
          if (!picker.dispatchEvent(new CustomEvent('kiln:media-pick', { bubbles: true, cancelable: true, detail: { apply: applyMedia } }))) return;
          const fileInput = mk('input');
          fileInput.type = 'file';
          fileInput.accept = 'image/*';
          fileInput.addEventListener('change', () => handleLocalFile(fileInput.files?.[0]));
          fileInput.click();
        };

        pickBtn?.addEventListener('click', triggerPick, mediaSig);
        thumb?.addEventListener('click', () => {
          const src = getImgSrc();
          if (src) lightboxApi.open([{ src, caption: nameEl?.textContent?.trim() || '' }], 0, thumb);
          else triggerPick();
        }, mediaSig);

        const initialMedia = { id: idInput?.value || '', url: urlInput?.value || '', filename: nameEl?.textContent?.trim() || '', meta: hintEl?.textContent?.trim() || '' };
        (picker.closest?.('form'))?.addEventListener('reset', () => {
          queueMicrotask(() => {
            if (mediaSig.signal.aborted) return;
            cleanup();
            applyMedia(initialMedia, false);
          });
        }, mediaSig);

        clearBtn?.addEventListener('click', () => { cleanup(); applyMedia({ id: '', url: '' }); }, mediaSig);
        picker.addEventListener('dragover', (event) => { if (event.dataTransfer) { event.preventDefault(); picker.classList.add('is-dragover'); } }, mediaSig);
        picker.addEventListener('dragleave', () => picker.classList.remove('is-dragover'), mediaSig);
        picker.addEventListener('drop', (event) => {
          event.preventDefault();
          picker.classList.remove('is-dragover');
          const file = event.dataTransfer?.files?.[0];
          if (file) handleLocalFile(file);
        }, mediaSig);
        picker.addEventListener('paste', (event) => {
          const item = [...(event.clipboardData?.items || [])].find((it) => it.type?.startsWith('image/'));
          if (item) { event.preventDefault(); handleLocalFile(item.getAsFile()); }
        }, mediaSig);
      });

      // 4b. Sortable Gallery Grid ([data-kiln-gallery])
      queryAllWithSelf(scope, '[data-kiln-gallery]').forEach((grid) => {
        if (grid.dataset.kilnGalleryReady === 'true') return;
        const tilesOf = (extra = '') => qsa(grid, `.kiln-gallery-tile${extra}`);
        const ownTile = (ev) => {
          const t = ev.target.closest('.kiln-gallery-tile');
          return t && grid.contains(t) ? t : null;
        };
        const gallerySig = mountPattern(grid, 'kilnGalleryReady', () => {
          tilesOf().forEach((t) => {
            t.classList.remove('is-active', 'is-dragging', 'is-drop-target');
            delete t.dataset.kilnTouchJustRevealed;
          });
        });
        let draggingTile = null;

        const syncTiles = (emit = false) => {
          const tiles = qsa(grid, ':scope > .kiln-gallery-tile');
          tiles.forEach((tile, idx) => {
            tile.setAttribute('draggable', 'true');
            const badge = tile.querySelector('.kiln-gallery-tile__badge');
            const action = tile.querySelector('.kiln-gallery-tile__action');
            if (badge) badge.hidden = idx !== 0;
            if (action) action.hidden = idx === 0;
          });
          if (emit) emitCustom(grid, 'kiln:gallery-change', { count: tiles.length, tiles });
        };

        grid.addEventListener('pointerdown', (event) => {
          if (event.pointerType !== 'touch') return;
          const tile = ownTile(event);
          if (!tile || event.target.closest('.kiln-gallery-tile__del, .kiln-gallery-tile__action')) return;
          const ctrlEl = tile.querySelector('.kiln-gallery-tile__del, .kiln-gallery-tile__action:not([hidden])');
          if (ctrlEl && typeof window.getComputedStyle === 'function' && window.getComputedStyle(ctrlEl).opacity === '0' && !tile.classList.contains('is-active')) {
            tilesOf('.is-active').forEach((t) => t.classList.remove('is-active'));
            tile.classList.add('is-active');
            tile.dataset.kilnTouchJustRevealed = 'true';
            window.setTimeout(() => { delete tile.dataset.kilnTouchJustRevealed; }, 350);
          }
        }, gallerySig);

        document.addEventListener('pointerdown', (event) => {
          if (grid.isConnected && !grid.contains(event.target)) tilesOf('.is-active').forEach((t) => t.classList.remove('is-active'));
        }, gallerySig);

        grid.addEventListener('click', (event) => {
          const revealedTile = event.target.closest('.kiln-gallery-tile[data-kiln-touch-just-revealed="true"]');
          if (revealedTile && !event.target.closest('.kiln-gallery-tile__del, .kiln-gallery-tile__action')) {
            event.preventDefault();
            event.stopImmediatePropagation();
            delete revealedTile.dataset.kilnTouchJustRevealed;
            return;
          }
          const actionBtn = event.target.closest('.kiln-gallery-tile__action');
          if (!actionBtn || !grid.contains(actionBtn)) return;
          const tile = actionBtn.closest('.kiln-gallery-tile');
          const first = grid.querySelector(':scope > .kiln-gallery-tile');
          if (tile && first && tile !== first) { grid.insertBefore(tile, first); syncTiles(true); }
        }, gallerySig);

        grid.addEventListener('dragstart', (event) => {
          const tile = ownTile(event);
          if (!tile) return;
          draggingTile = tile;
          tile.classList.add('is-dragging');
          if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
        }, gallerySig);
        grid.addEventListener('dragend', () => {
          draggingTile = null;
          tilesOf().forEach((t) => t.classList.remove('is-dragging', 'is-drop-target'));
        }, gallerySig);
        grid.addEventListener('dragover', (event) => {
          const target = draggingTile && ownTile(event);
          if (!target || target === draggingTile) return;
          event.preventDefault();
          tilesOf('.is-drop-target').forEach((t) => { if (t !== target) t.classList.remove('is-drop-target'); });
          target.classList.add('is-drop-target');
        }, gallerySig);
        grid.addEventListener('dragleave', (event) => { ownTile(event)?.classList.remove('is-drop-target'); }, gallerySig);
        grid.addEventListener('drop', (event) => {
          const target = draggingTile && ownTile(event);
          if (!target || target === draggingTile) return;
          event.preventDefault();
          const tiles = qsa(grid, ':scope > .kiln-gallery-tile');
          const fromIdx = tiles.indexOf(draggingTile), toIdx = tiles.indexOf(target);
          if (fromIdx !== -1 && toIdx !== -1) {
            grid.insertBefore(draggingTile, fromIdx < toIdx ? target.nextSibling : target);
            syncTiles(true);
          }
          draggingTile.classList.remove('is-dragging');
          target.classList.remove('is-drop-target');
          draggingTile = null;
        }, gallerySig);

        syncTiles(false);
      });

      // 5. Color Input (Native Swatch + Hex Input + Preset Dots + WCAG White-Text Contrast Guard)
      queryAllWithSelf(scope, '[data-kiln-color]').forEach((wrap) => {
        if (wrap.dataset.kilnColorReady === 'true') return;
        const native = wrap.querySelector('input[type="color"]');
        const hexInput = wrap.querySelector('.kiln-color__hex');
        const swatch = wrap.querySelector('.kiln-color__swatch');
        const presets = qsa(wrap, '[data-kiln-color-preset]');
        let currentHex = '#3b5bdb';
        let guardEl = null;
        let guardTextEl = null;

        const colorSig = mountPattern(wrap, 'kilnColorReady', () => {
          guardEl?.remove();
          guardEl = guardTextEl = null;
        });

        const isColorDisabled = () => Boolean(hexInput?.disabled || native?.disabled);
        const syncDisabled = () => {
          const dis = isColorDisabled();
          presets.forEach((btn) => { btn.disabled = dis; });
          const fixBtn = guardEl?.querySelector('.kiln-color__fix');
          if (fixBtn) fixBtn.disabled = dis;
        };

        const ensureGuardEl = () => {
          if (guardEl) return guardEl;
          guardEl = mk('div', 'kiln-color__guard');
          guardEl.hidden = true;
          guardEl.appendChild(iconSm('triangle-alert', wrap));
          guardTextEl = mk('span');
          guardEl.appendChild(guardTextEl);
          const fixBtn = mk('button', 'kiln-color__fix', getI18n(wrap).colorContrastFix);
          fixBtn.disabled = isColorDisabled();
          fixBtn.addEventListener('click', () => { if (!isColorDisabled()) setColor(darkenToWhiteAA(currentHex), true); }, colorSig);
          guardEl.appendChild(fixBtn);
          wrap.appendChild(guardEl);
          return guardEl;
        };

        const syncContrastGuard = (hex) => {
          if (wrap.getAttribute('data-kiln-color-guard') === 'off') { if (guardEl) guardEl.hidden = true; return; }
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
          [native, hexInput].forEach((inp) => { if (inp && inp.value.toLowerCase() !== hex) inp.value = hex; });
          if (swatch) swatch.style.setProperty('--kiln-swatch', hex);
          presets.forEach((btn) => btn.classList.toggle('is-active', normalizeHex(btn.dataset.kilnColorPreset) === hex));
          syncContrastGuard(hex);
          if (emit) {
            fire(hexInput || native, 'change');
            emitCustom(wrap, 'kiln:color-change', { value: hex });
          }
        };

        const initialColor = normalizeHex(hexInput?.value || native?.value || '#3b5bdb') || '#3b5bdb';
        setColor(initialColor, false);
        syncDisabled();

        (wrap.closest?.('form'))?.addEventListener('reset', () => {
          queueMicrotask(() => { if (!colorSig.signal.aborted) setColor(hexInput?.value || native?.value || initialColor, false); });
        }, colorSig);

        native?.addEventListener('input', () => { if (!isColorDisabled()) setColor(native.value, true); }, colorSig);
        hexInput?.addEventListener('input', () => {
          if (isColorDisabled()) return;
          const raw = hexInput.value.trim();
          if (/^#?[0-9a-fA-F]{6}$/.test(raw)) setColor(raw, true);
        }, colorSig);
        hexInput?.addEventListener('blur', () => {
          if (isColorDisabled()) return;
          const hex = normalizeHex(hexInput.value);
          if (hex) setColor(hex, true);
          else hexInput.value = native?.value || '#3b5bdb';
        }, colorSig);
        presets.forEach((btn) => btn.addEventListener('click', () => { if (!isColorDisabled()) setColor(btn.dataset.kilnColorPreset, true); }, colorSig));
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
          const [state, label] =
            len > max ? ['over', i18n.meterOver]
            : len > idealMax ? ['warn', i18n.meterWarn]
            : len >= min ? ['good', i18n.meterGood]
            : ['low', len === 0 ? i18n.meterEmpty : i18n.meterLow];
          meter.dataset.state = state;
          if (countEl) countEl.textContent = `${len} / ${idealMax} ${i18n.meterCharsUnit}`;
          if (statusEl) statusEl.textContent = label;
          if (fillEl) fillEl.style.setProperty('--kiln-meter-pct', `${Math.min(100, Math.round((len / max) * 100))}%`);
        };

        const sig = mountPattern(meter, 'kilnMeterReady');
        target.addEventListener('input', update, sig);
        target.form?.addEventListener('reset', () => window.setTimeout(() => { if (!sig.signal.aborted) update(); }, 0), sig);
        update();
      });

      // 7. Live SEO SERP Preview Card
      queryAllWithSelf(scope, '[data-kiln-serp]').forEach((serp) => {
        if (serp.dataset.kilnSerpReady === 'true') return;
        const titleSrc = document.getElementById(serp.dataset.serpTitleFor || '');
        const slugSrc = document.getElementById(serp.dataset.serpSlugFor || '');
        const descSrc = document.getElementById(serp.dataset.serpDescFor || '');
        const titleOut = serp.querySelector('.kiln-serp__title');
        const urlOut = serp.querySelector('.kiln-serp__url');
        const descOut = serp.querySelector('.kiln-serp__desc');
        const baseUrl = serp.dataset.serpBaseUrl || 'https://example.com/';

        const sync = () => {
          const i18n = getI18n(serp);
          if (titleSrc && titleOut) titleOut.textContent = titleSrc.value.trim() || serp.dataset.fallbackTitle || i18n.serpFallbackTitle;
          if (slugSrc && urlOut) urlOut.textContent = `${baseUrl}${slugSrc.value.trim().replace(/^\/+/, '')}`;
          if (descSrc && descOut) descOut.textContent = descSrc.value.trim() || serp.dataset.fallbackDesc || i18n.serpFallbackDesc;
        };

        const sig = mountPattern(serp, 'kilnSerpReady');
        [titleSrc, slugSrc, descSrc].forEach((el) => el?.addEventListener('input', sync, sig));
        (titleSrc?.form || slugSrc?.form || descSrc?.form)?.addEventListener('reset', () => window.setTimeout(() => { if (!sig.signal.aborted) sync(); }, 0), sig);
        sync();
      });

      // 8. Unified Card-Top Status Tabs ([data-kiln-card-tabs]) with GPU Sliding Pill Thumb
      queryAllWithSelf(scope, '[data-kiln-card-tabs]').forEach((group) => {
        const list = group.querySelector('.kiln-card__tabs-list');
        if (group.dataset.kilnCardTabsReady === 'true') {
          if (list) resizeMounts.get(list)?.();
          cardTabsSyncs.get(group)?.();
          return;
        }
        const getTabs = () => qsa(group, '.kiln-card__tab');
        if (!getTabs().length) return;

        let thumb = null;
        let animUntil = 0;
        if (list) {
          thumb = mk('span', 'kiln-card__tabs-thumb is-instant');
          thumb.setAttribute('aria-hidden', 'true');
          list.appendChild(thumb);
        }

        const cardTabsSig = mountPattern(group, 'kilnCardTabsReady', () => {
          thumb?.remove();
          list?.classList.remove('has-thumb');
          cardTabsSyncs.delete(group);
        });

        const syncThumb = (instant = false) => {
          if (!thumb || !list || cardTabsSig.signal.aborted) return;
          const activeBtn = getTabs().find(
            (b) => b.classList.contains('is-active') || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true'
          );
          if (!activeBtn || (activeBtn.offsetWidth === 0 && activeBtn.offsetHeight === 0)) return;
          const useInstant = instant || !list.classList.contains('has-thumb') || reducedMotion();
          if (!useInstant) animUntil = nowMs() + 260;
          list.classList.add('has-thumb');
          thumb.classList.toggle('is-instant', useInstant);
          thumb.style.width = `${activeBtn.offsetWidth}px`;
          thumb.style.height = `${activeBtn.offsetHeight}px`;
          thumb.style.transform = `translate(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px)`;
          if (useInstant && !reducedMotion()) {
            void thumb.offsetWidth;
            thumb.classList.remove('is-instant');
          }
        };

        const syncSmart = () => syncThumb(!(Boolean(list?.classList.contains('has-thumb')) && nowMs() < animUntil));
        cardTabsSyncs.set(group, syncSmart);

        const selectTab = (btn, focus = false) => {
          if (!btn || btn.disabled) return;
          getTabs().forEach((other) => {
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
          emitCustom(group, 'kiln:change', { value: btn.dataset.value ?? btn.textContent?.trim() ?? '' });
        };

        group.addEventListener('click', (event) => {
          const btn = event.target?.closest?.('.kiln-card__tab');
          if (btn && group.contains(btn)) selectTab(btn);
        }, cardTabsSig);
        group.addEventListener('keydown', (event) => {
          const btn = event.target?.closest?.('.kiln-card__tab');
          if (!btn || !group.contains(btn) || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          const enabled = getTabs().filter((t) => !t.disabled);
          const cur = enabled.indexOf(btn);
          if (!enabled.length || cur < 0) return;
          event.preventDefault();
          const nextIdx =
            event.key === 'Home' ? 0
            : event.key === 'End' ? enabled.length - 1
            : event.key === 'ArrowRight' ? (cur + 1) % enabled.length
            : (cur - 1 + enabled.length) % enabled.length;
          selectTab(enabled[nextIdx], true);
        }, cardTabsSig);

        if (list) watchSize(list, syncSmart);
        syncThumb(true);
        window.requestAnimationFrame(() => { if (!cardTabsSig.signal.aborted) syncSmart(); });
      });

      // 10. Declarative Lightbox Triggers ([data-kiln-lightbox])
      queryAllWithSelf(scope, '[data-kiln-lightbox]').forEach((el) => {
        if (el.dataset.kilnLightboxReady === 'true') return;
        let addedTabIndex = false, addedRole = false;
        const lbSig = mountPattern(el, 'kilnLightboxReady', () => {
          if (addedTabIndex) el.removeAttribute('tabindex');
          if (addedRole) el.removeAttribute('role');
        });
        if (!el.matches('button, a, input')) {
          if (!el.hasAttribute('tabindex')) { el.tabIndex = 0; addedTabIndex = true; }
          if (!el.hasAttribute('role') && !el.querySelector('button, a, input')) { el.setAttribute('role', 'button'); addedRole = true; }
          el?.addEventListener('keydown', (event) => {
            if (event.target === el && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); el.click(); }
          }, lbSig);
        }
        el?.addEventListener('click', (event) => {
          if (el.classList.contains('is-error')) return;
          const control = event.target.closest('button, a, input, [data-kiln-lightbox-ignore]');
          if (control && control !== el) return;
          event.preventDefault();
          const readItem = (n) => ({
            src: n.getAttribute('data-kiln-lightbox') || n.querySelector('img')?.getAttribute('src') || '',
            caption: n.getAttribute('data-kiln-lightbox-caption') || n.querySelector('img')?.getAttribute('alt') || '',
          });
          const own = readItem(el);
          if (!own.src) return;
          const group = el.getAttribute('data-kiln-lightbox-group');
          if (group) {
            const nodes = qsa(el.closest('.kiln-admin, .kiln-modal, .kiln-drawer') || document, `[data-kiln-lightbox-group="${CSS.escape(group)}"]`).filter((n) => !n.classList.contains('is-error'));
            lightboxApi.open(nodes.map(readItem).filter((it) => it.src), Math.max(0, nodes.indexOf(el)), el);
          } else {
            lightboxApi.open([own], 0, el);
          }
        }, lbSig);
      });

      // 11. Avatar broken-image fallback (.kiln-avatar[data-kiln-fallback] img)
      queryAllWithSelf(scope, '.kiln-avatar[data-kiln-fallback]').forEach((avatar) => {
        if (avatar.dataset.kilnFallbackReady === 'true') return;
        const img = avatar.querySelector('img');
        if (!img) return;
        const sig = mountPattern(avatar, 'kilnFallbackReady');
        const applyFallback = () => {
          const text = (avatar.getAttribute('data-kiln-fallback') || '').trim();
          if (!text) return;
          img.hidden = true;
          if (!avatar.querySelector('[data-kiln-avatar-text]')) {
            const span = mk('span', '', text);
            span.setAttribute('data-kiln-avatar-text', 'true');
            avatar.appendChild(span);
          }
        };
        const clearFallback = () => {
          if (img.naturalWidth > 0) {
            img.hidden = false;
            avatar.querySelector('[data-kiln-avatar-text]')?.remove();
          }
        };
        if (img.complete && img.naturalWidth === 0) applyFallback();
        img.addEventListener('error', applyFallback, sig);
        img.addEventListener('load', clearFallback, sig);
      });

      // 12. Image broken-image fallback (.kiln-image img)
      queryAllWithSelf(scope, '.kiln-image').forEach((frame) => {
        if (frame.dataset.kilnImageReady === 'true') return;
        const img = frame.querySelector('img');
        if (!img) return;
        const sig = mountPattern(frame, 'kilnImageReady');
        const markError = () => frame.classList.add('is-error');
        if (img.complete && img.naturalWidth === 0) markError();
        img.addEventListener('error', markError, sig);
        img.addEventListener('load', () => frame.classList.remove('is-error'), sig);
      });
    });
  })();

  /* Full-screen Image Lightbox (zero-dependency, prev/next/zoom/rotate/esc) */
  const lightboxApi = (() => {
    let root = null;
    let items = [];
    let index = 0;
    let scale = 1;
    let rotate = 0;
    const lb = (k) => root?.querySelector(`[data-lb-${k}]`);
    const resetTransform = () => { scale = 1; rotate = 0; applyTransform(); };
    const zoomBy = (delta) => { scale = Math.max(0.5, Math.min(4, Math.round((scale + delta) * 100) / 100)); applyTransform(); };
    const rotateStep = () => { rotate = (rotate - 90) % 360; applyTransform(); };
    const LB_CONTROLS = [
      ['close', 'closeDialog', () => close()],
      ['prev', 'previousImage', () => step(-1)],
      ['next', 'nextImage', () => step(1)],
      ['zoom-in', 'zoomIn', () => zoomBy(0.25)],
      ['zoom-out', 'zoomOut', () => zoomBy(-0.25)],
      ['rotate', 'rotateLeft', rotateStep],
      ['reset', 'resetZoom', resetTransform],
    ];

    function applyTransform() {
      if (!root) return;
      const img = lb('img');
      const label = lb('scale');
      if (img) {
        img.style.transform = `scale(${scale}) rotate(${rotate}deg)`;
        img.classList.toggle('is-zoomed', scale > 1);
      }
      if (label) label.textContent = `${Math.round(scale * 100)}%`;
    }

    function ensureRoot() {
      if (root && root.isConnected) return root;
      const lbBtn = (cls, attr, key, icon, extra = '') =>
        `<button type="button" class="kiln-lightbox__${cls}" data-lb-${attr} aria-label="${t(key)}"${extra}>${iconMarkup(icon)}</button>`;
      root = document.createElement('div');
      root.className = 'kiln-lightbox';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-label', t('previewLabel'));
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-hidden', 'true');
      root.setAttribute('inert', '');
      root.innerHTML =
        lbBtn('close', 'close', 'closeDialog', 'x') +
        lbBtn('nav kiln-lightbox__nav--prev', 'prev', 'previousImage', 'chevron-left', ' hidden') +
        '<div class="kiln-lightbox__stage"><img class="kiln-lightbox__img" data-lb-img alt=""></div>' +
        lbBtn('nav kiln-lightbox__nav--next', 'next', 'nextImage', 'chevron-right', ' hidden') +
        '<div class="kiln-lightbox__bar"><span class="kiln-lightbox__caption" data-lb-caption></span><span class="kiln-lightbox__counter" data-lb-counter></span><div class="kiln-lightbox__tools">' +
        lbBtn('tool', 'zoom-out', 'zoomOut', 'minus') +
        '<span class="kiln-lightbox__scale" data-lb-scale>100%</span>' +
        lbBtn('tool', 'zoom-in', 'zoomIn', 'plus') +
        lbBtn('tool', 'rotate', 'rotateLeft', 'rotate-ccw') +
        lbBtn('tool', 'reset', 'resetZoom', 'refresh-cw') +
        '</div></div>';

      root.addEventListener('click', (event) => {
        if (event.target === root) { close(); return; }
        for (const [ctl, , fn] of LB_CONTROLS) {
          if (event.target.closest(`[data-lb-${ctl}]`)) { fn(); return; }
        }
      });

      lb('img')?.addEventListener('dblclick', () => { scale = scale > 1 ? 1 : 2; applyTransform(); });
      root.addEventListener('wheel', (event) => {
        if (root.getAttribute('aria-hidden') !== 'false') return;
        event.preventDefault();
        zoomBy(event.deltaY < 0 ? 0.25 : -0.25);
      }, { passive: false });

      const keyActions = {
        ArrowLeft: () => step(-1),
        ArrowRight: () => step(1),
        '+': () => zoomBy(0.25),
        '=': () => zoomBy(0.25),
        '-': () => zoomBy(-0.25),
        r: rotateStep,
        R: rotateStep,
        '0': resetTransform,
      };
      root.addEventListener('keydown', (event) => {
        const fn = keyActions[event.key];
        if (fn) { event.preventDefault(); fn(); }
      });

      root.addEventListener('kiln:modal-close', () => {
        items = [];
        resetTransform();
        lb('img').removeAttribute('src');
      });
      getPortal().appendChild(root);
      return root;
    }

    function render() {
      if (!root || !items.length) return;
      const cur = items[index] || items[0];
      const img = lb('img'), cap = lb('caption'), cnt = lb('counter'), prev = lb('prev'), next = lb('next');
      if (img) { img.src = cur.src; img.alt = cur.caption || ''; }
      if (cap) cap.textContent = cur.caption || cur.src.split('/').pop().split('?')[0] || '';
      if (cnt) cnt.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '';
      if (prev) prev.hidden = items.length <= 1;
      if (next) next.hidden = items.length <= 1;
      resetTransform();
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
      for (const [control, key] of LB_CONTROLS) lb(control).setAttribute('aria-label', t(key, owner));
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
    const FLYOUT_INTENT_DELAY = 70;
    const FLYOUT_HIDE_DELAY = 260;
    const FLYOUT_EXIT_MS = 140;

    if (typeof registerFloatingController === 'function') {
      registerFloatingController({
        isOpen: () => {
          for (const ctrl of apps.values()) {
            if (ctrl.isFlyoutOpen?.()) return true;
          }
          return false;
        },
        close: (restoreFocus) => {
          for (const ctrl of apps.values()) {
            if (ctrl.isFlyoutOpen?.()) ctrl.closeFlyout?.(restoreFocus);
          }
        },
      });
    }

    function stripIds(node) {
      if (!node) return;
      node.removeAttribute?.('id');
      if (node.querySelectorAll) {
        node.querySelectorAll('[id]').forEach(el => el.removeAttribute?.('id'));
      }
    }

    function mount(app) {
      const dock = app.querySelector('.kiln-app__dock');
      const sidebar = dock?.querySelector('.kiln-app__sidebar');
      const menu = app.querySelector('.kiln-app__menu');
      const drawer = app.querySelector('.kiln-app-drawer');
      const body = drawer?.querySelector('.kiln-drawer__body');
      const collapse = sidebar?.querySelector('.kiln-app__collapse');
      if (!sidebar || !menu || !body) return;

      const events = new AbortController();
      const options = { signal: events.signal };
      const storageKey = app.dataset.kilnApp;
      const managedTips = new Set();

      let flyout = null;
      let activeSummary = null;
      let pendingSummary = null;
      let flyoutOpenedBy = null;
      let intentTimer = 0;
      let hideTimer = 0;
      let exitTimer = 0;
      const proxyOrigins = new WeakMap();

      function clearSummaryAria() {
        sidebar.querySelectorAll?.('summary.kiln-app__item').forEach(el => {
          el.removeAttribute?.('aria-expanded');
          el.removeAttribute?.('data-flyout-open');
        });
      }

      function isCompactDesktop() {
        return app.hasAttribute('data-compact') && !app.hasAttribute('data-mobile');
      }

      function getGroupItems(summary) {
        if (!summary) return [];
        const tag = String(summary.tagName || '').toLowerCase();
        if (tag && tag !== 'summary') return [];
        const group = summary.parentElement || summary.closest?.('details');
        if (!group) return [];
        if (tag !== 'summary' && !summary.classList?.contains('kiln-app__item')) return [];
        const container = group.querySelector?.('.kiln-app__children');
        if (!container) return [];
        const list = container.querySelectorAll?.('.kiln-app__item');
        return list ? Array.from(list) : [];
      }

      function resolveSummaryFromNode(node) {
        if (!node) return null;
        const summary = node.closest?.('summary.kiln-app__item');
        if (!summary || !sidebar.contains(summary)) return null;
        return getGroupItems(summary).length > 0 ? summary : null;
      }

      function clearTimer(id) {
        if (id && typeof clearTimeout === 'function') clearTimeout(id);
        return 0;
      }

      function clearManagedTips() {
        managedTips.forEach(el => {
          el.removeAttribute?.('data-kiln-tooltip');
          el.removeAttribute?.('data-kiln-tooltip-placement');
        });
        managedTips.clear();
      }

      function readLabel(el) {
        return (el?.getAttribute?.('aria-label') || el?.textContent || '').replace(/\s+/g, ' ').trim();
      }

      function syncTooltips(compact) {
        clearManagedTips();
        if (!compact || app.hasAttribute('data-mobile')) return;
        sidebar.querySelectorAll?.('.kiln-app__item').forEach(el => {
          if (el.hasAttribute?.('data-kiln-tooltip')) return;
          if (getGroupItems(el).length > 0) return;
          if (!el.querySelector?.('.kiln-icon:not(.kiln-app__caret), svg:not(.kiln-app__caret)')) return;
          const text = readLabel(el);
          if (!text) return;
          el.setAttribute?.('data-kiln-tooltip', text);
          el.setAttribute?.('data-kiln-tooltip-placement', 'right');
          managedTips.add(el);
        });
        if (collapse && !collapse.hasAttribute?.('data-kiln-tooltip') && collapse.querySelector?.('.kiln-icon, svg')) {
          const expandEl = collapse.querySelector?.('[data-kiln-expand]');
          const text = (expandEl?.textContent || collapse.getAttribute?.('aria-label') || '').replace(/\s+/g, ' ').trim();
          if (text) {
            collapse.setAttribute?.('data-kiln-tooltip', text);
            collapse.setAttribute?.('data-kiln-tooltip-placement', 'right');
            managedTips.add(collapse);
          }
        }
      }

      function ensureFlyout() {
        if (typeof document.createElement !== 'function') return null;
        const portal = typeof getPortal === 'function' ? getPortal(app) : document.body;
        if (!portal?.appendChild) return null;
        if (flyout && flyout.isConnected) {
          if (!portal.contains?.(flyout)) portal.appendChild(flyout);
          if (typeof syncPortalTheme === 'function') syncPortalTheme(app);
          return flyout;
        }
        flyout = document.createElement('div');
        flyout.className = 'kiln-app-flyout';
        flyout.setAttribute('role', 'menu');
        flyout.hidden = true;
        flyout.addEventListener?.('mouseenter', () => {
          hideTimer = clearTimer(hideTimer);
          exitTimer = clearTimer(exitTimer);
          if (activeSummary && flyout && !flyout.hidden) flyout.classList?.add('is-visible');
        }, options);
        flyout.addEventListener?.('mouseleave', event => {
          if (event?.relatedTarget && (flyout?.contains?.(event.relatedTarget) || activeSummary?.contains?.(event.relatedTarget))) {
            return;
          }
          scheduleHideFlyout();
        }, options);
        flyout.addEventListener?.('click', event => {
          const proxy = event.target?.closest?.('.kiln-app-flyout__item') ||
            (proxyOrigins.has(event.target) ? event.target : null);
          if (!proxy || !proxyOrigins.has(proxy)) return;
          const orig = proxyOrigins.get(proxy);
          const isLink = String(proxy.tagName || '').toLowerCase() === 'a';
          if (proxy.disabled || proxy.getAttribute?.('aria-disabled') === 'true') {
            event.preventDefault();
            return;
          }
          if (isLink && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button === 1)) {
            closeFlyout(false);
            return;
          }
          event.preventDefault();
          closeFlyout(false);
          orig?.click?.();
        }, options);
        flyout.addEventListener?.('keydown', event => {
          const items = Array.from(flyout.querySelectorAll?.('.kiln-app-flyout__item:not([disabled]):not([aria-disabled="true"])') || []);
          if (!items.length) return;
          const idx = items.indexOf(document.activeElement);
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            items[(idx + 1 + items.length) % items.length]?.focus?.();
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            items[(idx - 1 + items.length) % items.length]?.focus?.();
          } else if (event.key === 'Escape' || event.key === 'ArrowLeft') {
            event.preventDefault();
            event.stopPropagation?.();
            closeFlyout(true);
          }
        }, options);
        portal.appendChild(flyout);
        if (typeof syncPortalTheme === 'function') syncPortalTheme(app);
        return flyout;
      }

      function positionFlyout() {
        if (!flyout || flyout.hidden || !activeSummary) return;
        if (typeof window === 'undefined') return;
        const vw = window.innerWidth || document.documentElement?.clientWidth || 1280;
        const vh = window.innerHeight || document.documentElement?.clientHeight || 800;
        const dr = dock.getBoundingClientRect?.() || activeSummary.getBoundingClientRect?.();
        const ar = activeSummary.getBoundingClientRect?.();
        const fr = flyout.getBoundingClientRect?.();
        if (!dr || !ar || !fr) return;
        const gap = 8;
        let placement = 'right';
        let left = dr.right + gap;
        if (left + fr.width > vw - gap && dr.left - fr.width - gap >= gap) {
          placement = 'left';
          left = dr.left - fr.width - gap;
        }
        left = Math.max(gap, Math.min(Math.max(gap, vw - fr.width - gap), left));
        const top = Math.max(gap, Math.min(Math.max(gap, vh - fr.height - gap), ar.top - 4));
        flyout.setAttribute('data-placement', placement);
        flyout.style.left = `${Math.round(left)}px`;
        flyout.style.top = `${Math.round(top)}px`;
      }

      function buildFlyoutContent(summary, items) {
        flyout.innerHTML = '';
        const head = document.createElement('div');
        head.className = 'kiln-app-flyout__head';
        head.textContent = readLabel(summary);
        const list = document.createElement('div');
        list.className = 'kiln-app-flyout__list';

        items.forEach(orig => {
          const isLink = String(orig.tagName || '').toLowerCase() === 'a';
          const proxy = document.createElement(isLink ? 'a' : 'button');
          proxy.className = 'kiln-app-flyout__item';
          proxy.setAttribute('role', 'menuitem');
          if (isLink) {
            ['href', 'target', 'rel', 'download'].forEach(attr => {
              const val = orig.getAttribute?.(attr);
              if (val !== null && val !== undefined) proxy.setAttribute(attr, val);
            });
          } else {
            proxy.setAttribute('type', 'button');
          }
          const currentAttr = orig.getAttribute?.('aria-current');
          if (currentAttr) proxy.setAttribute('aria-current', currentAttr);
          const disabledAttr = orig.getAttribute?.('aria-disabled');
          if (disabledAttr) proxy.setAttribute('aria-disabled', disabledAttr);
          if (orig.disabled) proxy.disabled = true;

          if (orig.childNodes?.length) {
            Array.from(orig.childNodes).forEach(child => {
              if (child.classList?.contains?.('kiln-app__caret')) return;
              const clone = child.cloneNode?.(true);
              if (!clone) return;
              if (clone.nodeType === 1) stripIds(clone);
              proxy.appendChild?.(clone);
            });
          } else {
            proxy.textContent = readLabel(orig);
          }

          proxyOrigins.set(proxy, orig);
          list.appendChild?.(proxy);
        });

        flyout.appendChild?.(head);
        flyout.appendChild?.(list);
      }

      function openFlyout(summary, { focus = false, glide = false, via = 'click' } = {}) {
        if (!isCompactDesktop()) return;
        const items = getGroupItems(summary);
        if (!items.length) return;
        if (!activeSummary && typeof closeAllFloating === 'function') closeAllFloating();
        const el = ensureFlyout();
        if (!el) return;
        intentTimer = clearTimer(intentTimer);
        hideTimer = clearTimer(hideTimer);
        exitTimer = clearTimer(exitTimer);
        pendingSummary = null;

        if (activeSummary && activeSummary !== summary) {
          activeSummary.removeAttribute?.('data-flyout-open');
          activeSummary.setAttribute?.('aria-expanded', 'false');
        }
        const canGlide = glide && !el.hidden && activeSummary && activeSummary !== summary &&
          !(typeof reducedMotion === 'function' && reducedMotion());

        activeSummary = summary;
        flyoutOpenedBy = via;
        summary.setAttribute?.('data-flyout-open', '');
        summary.setAttribute?.('aria-expanded', 'true');
        buildFlyoutContent(summary, items);

        if (canGlide) {
          el.classList?.add('is-gliding', 'is-visible');
          el.hidden = false;
          positionFlyout();
        } else {
          el.classList?.remove('is-gliding', 'is-visible');
          el.hidden = false;
          positionFlyout();
          if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(() => {
              if (activeSummary === summary && el && !el.hidden) el.classList?.add('is-visible');
            });
          } else {
            el.classList?.add('is-visible');
          }
        }

        if (focus) {
          const target = el.querySelector?.('.kiln-app-flyout__item[aria-current="page"]') ||
            el.querySelector?.('.kiln-app-flyout__item:not([disabled]):not([aria-disabled="true"])');
          target?.focus?.();
        }
      }

      function closeFlyout(restoreFocus = false, immediate = false) {
        intentTimer = clearTimer(intentTimer);
        hideTimer = clearTimer(hideTimer);
        exitTimer = clearTimer(exitTimer);
        pendingSummary = null;
        const prev = activeSummary;
        activeSummary = null;
        flyoutOpenedBy = null;
        if (prev) {
          prev.removeAttribute?.('data-flyout-open');
          if (isCompactDesktop()) prev.setAttribute?.('aria-expanded', 'false');
          else prev.removeAttribute?.('aria-expanded');
        }
        if (flyout) {
          flyout.classList?.remove('is-visible', 'is-gliding');
          if (immediate || (typeof reducedMotion === 'function' && reducedMotion())) {
            flyout.hidden = true;
          } else if (typeof setTimeout === 'function') {
            exitTimer = setTimeout(() => {
              exitTimer = 0;
              if (!activeSummary && flyout) flyout.hidden = true;
            }, FLYOUT_EXIT_MS);
          } else {
            flyout.hidden = true;
          }
        }
        if (restoreFocus && prev) prev.focus?.();
      }

      function scheduleShowFlyout(summary) {
        if (!isCompactDesktop()) return;
        hideTimer = clearTimer(hideTimer);
        if (activeSummary === summary) return;
        if (activeSummary && flyout && !flyout.hidden) {
          openFlyout(summary, { glide: true, via: 'hover' });
          return;
        }
        intentTimer = clearTimer(intentTimer);
        pendingSummary = summary;
        if (typeof setTimeout === 'function') {
          intentTimer = setTimeout(() => {
            intentTimer = 0;
            if (pendingSummary === summary && summary.isConnected !== false) {
              openFlyout(summary, { glide: false, via: 'hover' });
            }
          }, FLYOUT_INTENT_DELAY);
        } else {
          openFlyout(summary, { glide: false, via: 'hover' });
        }
      }

      function scheduleHideFlyout(delay = FLYOUT_HIDE_DELAY) {
        intentTimer = clearTimer(intentTimer);
        pendingSummary = null;
        hideTimer = clearTimer(hideTimer);
        if (typeof setTimeout === 'function') {
          hideTimer = setTimeout(() => {
            hideTimer = 0;
            try {
              if (flyout?.matches?.(':hover') || activeSummary?.matches?.(':hover')) return;
            } catch { /* Ignore in minimal DOM mocks. */ }
            closeFlyout(false);
          }, delay);
        } else {
          closeFlyout(false);
        }
      }

      function setCompact(compact) {
        closeFlyout(false, true);
        app.toggleAttribute('data-compact', compact);
        if (!compact) clearSummaryAria();
        if (collapse) {
          collapse.setAttribute('aria-expanded', String(!compact));
          collapse.querySelectorAll('[data-kiln-expand]').forEach(label => { label.hidden = !compact; });
          collapse.querySelectorAll('[data-kiln-collapse]').forEach(label => { label.hidden = compact; });
        }
        syncTooltips(compact);
      }
      let initial = app.hasAttribute('data-compact');
      if (storageKey) {
        try {
          const saved = localStorage.getItem(storageKey);
          if (saved !== null) initial = saved === 'compact';
        } catch { /* Storage is optional. */ }
      }
      if (collapse) {
        setCompact(initial);
        collapse.addEventListener('click', () => {
          const compact = !app.hasAttribute('data-compact');
          app.setAttribute('data-animated', '');
          if (typeof closeAllFloating === 'function') closeAllFloating();
          setCompact(compact);
          if (storageKey) {
            try { localStorage.setItem(storageKey, compact ? 'compact' : 'full'); } catch { /* Session only. */ }
          }
        }, options);
      } else if (initial) {
        setCompact(true);
      }

      const { open, close, getActive } = overlayEngine.drawer;
      menu.addEventListener('click', () => open(drawer, menu), options);
      drawer.addEventListener('kiln:modal-open', () => menu.setAttribute('aria-expanded', 'true'), options);
      drawer.addEventListener('kiln:modal-close', () => menu.setAttribute('aria-expanded', 'false'), options);

      sidebar.addEventListener('mouseenter', event => {
        if (!isCompactDesktop()) return;
        const target = event.target;
        if (target?.matches?.('summary.kiln-app__item') && getGroupItems(target).length > 0) {
          if (typeof window !== 'undefined' && window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
          if (activeSummary === target) {
            hideTimer = clearTimer(hideTimer);
            exitTimer = clearTimer(exitTimer);
            if (flyout && !flyout.hidden) flyout.classList?.add('is-visible');
            return;
          }
          scheduleShowFlyout(target);
          return;
        }
        if (activeSummary && target !== activeSummary && target?.matches?.('.kiln-app__item, .kiln-app__collapse')) {
          scheduleHideFlyout(140);
        }
      }, { signal: events.signal, capture: true });

      sidebar.addEventListener('mouseleave', event => {
        if (!isCompactDesktop()) return;
        const target = event.target;
        if (pendingSummary && target === pendingSummary) {
          intentTimer = clearTimer(intentTimer);
          pendingSummary = null;
        }
        if (activeSummary && target === activeSummary) {
          if (event.relatedTarget && (activeSummary.contains?.(event.relatedTarget) || flyout?.contains?.(event.relatedTarget))) {
            return;
          }
          scheduleHideFlyout();
        }
      }, { signal: events.signal, capture: true });

      sidebar.addEventListener('click', event => {
        if (isCompactDesktop()) {
          const summary = resolveSummaryFromNode(event.target);
          if (summary) {
            event.preventDefault();
            if (activeSummary === summary) {
              if (flyoutOpenedBy === 'hover') {
                flyoutOpenedBy = 'click';
                hideTimer = clearTimer(hideTimer);
                exitTimer = clearTimer(exitTimer);
                if (flyout && !flyout.hidden) flyout.classList?.add('is-visible');
              } else {
                closeFlyout(false);
              }
            } else {
              openFlyout(summary, { focus: event.detail === 0, via: 'click' });
            }
            return;
          }
        }
        const link = event.target.closest('a[href]');
        if (link && (!link.target || link.target === '_self') && !link.hasAttribute('download') &&
            !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
            getActive() === drawer) close();
      }, options);

      sidebar.addEventListener('keydown', event => {
        if (!isCompactDesktop()) return;
        const summary = resolveSummaryFromNode(event.target);
        if (!summary) return;
        if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openFlyout(summary, { focus: true });
        } else if (event.key === 'Escape' && activeSummary === summary) {
          event.preventDefault();
          event.stopPropagation?.();
          closeFlyout(true);
        }
      }, options);

      document.addEventListener?.('scroll', event => {
        if (!activeSummary) return;
        if (flyout && (event.target === flyout || flyout.contains?.(event.target))) return;
        closeFlyout(false, true);
      }, { signal: events.signal, capture: true, passive: true });

      document.addEventListener?.('click', event => {
        if (!activeSummary) return;
        if (activeSummary.contains?.(event.target) || flyout?.contains?.(event.target)) return;
        closeFlyout(false);
      }, options);

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        const onViewportChange = () => { if (activeSummary) closeFlyout(false, true); };
        window.addEventListener('resize', onViewportChange, { signal: events.signal, passive: true });
      }

      function layout() {
        if (app.clientWidth === 0) return;
        const mobile = getComputedStyle(menu).getPropertyValue('--kiln-app-mobile').trim() === '1';
        const parent = mobile ? body : dock;
        if (sidebar.parentNode === parent) {
          app.toggleAttribute('data-mobile', mobile);
          app.setAttribute('data-ready', '');
          if (mobile) {
            closeFlyout(false, true);
            clearSummaryAria();
          }
          syncTooltips(app.hasAttribute('data-compact'));
          return;
        }
        const focused = sidebar.contains(document.activeElement) || document.activeElement === menu || getActive() === drawer;
        if (getActive() === drawer) close();
        closeFlyout(false, true);
        if (mobile) clearSummaryAria();
        app.toggleAttribute('data-mobile', mobile);
        app.setAttribute('data-ready', '');
        parent.appendChild(sidebar);
        syncTooltips(app.hasAttribute('data-compact'));
        if (focused) {
          const target = mobile ? menu : sidebar.querySelector('[aria-current="page"]');
          target?.focus();
          if (!mobile && !sidebar.contains(document.activeElement)) collapse?.focus();
        }
      }

      let current;
      function revealCurrent() {
        const link = sidebar.querySelector('a[aria-current="page"]');
        if (link !== current) {
          current = link;
          sidebar.querySelectorAll('details').forEach(group => {
            if (group.contains(link)) group.open = true;
          });
        }
        syncTooltips(app.hasAttribute('data-compact'));
      }
      apps.set(app, {
        revealCurrent,
        isFlyoutOpen: () => Boolean(activeSummary && flyout && !flyout.hidden),
        closeFlyout: (restoreFocus) => closeFlyout(restoreFocus, true),
        destroy() {
          events.abort();
          closeFlyout(false, true);
          clearSummaryAria();
          flyout?.remove?.();
          flyout = null;
          clearManagedTips();
          app.removeAttribute('data-mobile');
          app.removeAttribute('data-ready');
          app.removeAttribute('data-animated');
          dock.appendChild(sidebar);
          menu.setAttribute('aria-expanded', 'false');
        },
      });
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
        if (root.clientWidth === 0) return;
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
        const nextText = expanded
          ? (single ? button.dataset.kilnEditLabel : button.dataset.kilnHideLabel)
          : button.dataset.kilnPreviewLabel;
        if (nextText) label.textContent = nextText;
        root.setAttribute?.('data-ready', '');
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
        root.removeAttribute?.('data-ready');
        mounts.delete(root);
      }
    });
  })();
  /* === 12-date-range.js === */
  /* Declarative Date Range Picker ([data-kiln-date-range]) & Single Date / DateTime Picker ([data-kiln-date-picker]) */
  (() => {
    let serial = 0;
    let openInst = null;
    let globalsBound = false;
    const instances = new Set();
    const instByWrap = new WeakMap();

    const mk = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (tag === 'button') el.type = 'button';
      if (text != null) el.textContent = text;
      return el;
    };
    const setAttr = (el, k, v) => el?.setAttribute(k, v);
    const getAttr = (el, k) => el?.getAttribute(k);
    const clearChildren = (el) => { while (el.children.length) el.children[el.children.length - 1].remove(); };
    const iconSm = (name, wrap) => createIconSvg(name, 'kiln-icon kiln-icon--sm', wrap);
    const wd = (dt) => (dt.getDay() + 6) % 7;
    const outOfBounds = (d, min, max) => Boolean((min && d < min) || (max && d > max));
    const fireField = (inp) => {
      if (!inp) return;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    };

    /* Shared Calendar & Date/Time Engine */
    const pad2 = (n) => String(n).padStart(2, '0');

    function parseIso(raw) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw || '').trim());
      if (!m) return null;
      const y = +m[1], mo = +m[2] - 1, d = +m[3];
      const dt = new Date(y, mo, d);
      return dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d ? dt : null;
    }

    function fmtIso(dt) {
      if (!(dt instanceof Date) || Number.isNaN(dt.getTime())) return '';
      return `${String(dt.getFullYear()).padStart(4, '0')}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
    }

    const normIso = (raw) => { const dt = parseIso(raw); return dt ? fmtIso(dt) : ''; };

    function addDays(iso, n) {
      const dt = parseIso(iso);
      if (!dt) return '';
      dt.setDate(dt.getDate() + n);
      return fmtIso(dt);
    }

    function addMonths(iso, delta) {
      const dt = parseIso(iso);
      if (!dt) return '';
      const day = dt.getDate();
      const first = new Date(dt.getFullYear(), dt.getMonth() + delta, 1);
      first.setDate(Math.min(day, new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()));
      return fmtIso(first);
    }

    const clamp = (val, min, max) => (!val || (min && max && min > max) ? val : min && val < min ? min : max && val > max ? max : val);

    function countDays(aIso, bIso) {
      const a = parseIso(aIso), b = parseIso(bIso);
      if (!a || !b) return 0;
      return Math.round(Math.abs(Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000) + 1;
    }

    function parseDateTime(raw) {
      const m = /^(\d{4}-\d{2}-\d{2})(?:[T\s](\d{2}):(\d{2})(?::\d{2})?)?$/.exec(String(raw || '').trim());
      if (!m) return null;
      const date = normIso(m[1]);
      if (!date) return null;
      if (m[2] == null) return { date, hour: 0, minute: 0, time: '00:00', hasTimePart: false };
      const hour = +m[2], minute = +m[3];
      if (hour > 23 || minute > 59) return null;
      return { date, hour, minute, time: `${pad2(hour)}:${pad2(minute)}`, hasTimePart: true };
    }

    function normPickerVal(raw, hasTime) {
      if (!hasTime) {
        const s = String(raw || '').trim();
        return normIso(s.length >= 10 ? s.slice(0, 10) : s);
      }
      const p = parseDateTime(raw);
      return p ? `${p.date}T${p.time}` : '';
    }

    function todayOf(wrap) {
      return parseDateTime(getAttr(wrap, 'data-now'))?.date || normIso(getAttr(wrap, 'data-today')) || fmtIso(new Date());
    }

    function nowOf(wrap) {
      const p = parseDateTime(getAttr(wrap, 'data-now'));
      if (p?.hasTimePart) return `${p.date}T${p.time}`;
      const dt = new Date();
      return `${todayOf(wrap)}T${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
    }

    function emitCommitted(inst, inputs, evName, detail) {
      inst.emitting = true;
      try {
        inputs.forEach(fireField);
        inst.wrap.dispatchEvent(new CustomEvent(evName, { bubbles: true, detail }));
      } finally { inst.emitting = false; }
    }

    function placePanel(inst) {
      if (!inst || inst.panel.hidden) return;
      if ((window.innerWidth || document.documentElement.clientWidth || 1280) <= 600) {
        inst.panel.dataset.placement = 'sheet';
        inst.panel.style.left = '';
        inst.panel.style.top = '';
        inst.panel.style.maxHeight = '';
        return;
      }
      positionFloating(inst.wrap, inst.panel, {
        align: getAttr(inst.wrap, 'data-kiln-align') || 'start',
        gap: 6,
        edge: 12,
      });
    }

    function hideInputs(els) {
      return els.filter(Boolean).map((el) => {
        const rec = { el, hidden: Boolean(el.hidden), ah: getAttr(el, 'aria-hidden'), ti: getAttr(el, 'tabindex') };
        if (getAttr(el, 'type') !== 'hidden') {
          el.hidden = true;
          setAttr(el, 'aria-hidden', 'true');
          setAttr(el, 'tabindex', '-1');
        }
        return rec;
      });
    }

    function restoreInputs(saved) {
      saved.forEach(({ el, hidden, ah, ti }) => {
        el.hidden = hidden;
        if (ah == null) el.removeAttribute('aria-hidden'); else setAttr(el, 'aria-hidden', ah);
        if (ti == null) el.removeAttribute('tabindex'); else setAttr(el, 'tabindex', ti);
      });
    }

    function syncPresetBtns(inst, cls, presets, isActive) {
      if (inst.presetsEl && !inst.pBtns.length) {
        presets.forEach((p) => {
          const b = mk('button', cls, p.label);
          b.dataset.preset = p.key;
          inst.presetsEl.appendChild(b);
          inst.pBtns.push(b);
        });
      }
      inst.pBtns.forEach((b, i) => {
        const p = presets[i];
        if (!p) return;
        b.textContent = p.label;
        if ('disabled' in p) b.disabled = p.disabled;
        b.classList.toggle('is-active', Boolean(isActive(p)));
      });
    }

    function renderCalendarGrid(inst, dayClass, minDate, maxDate) {
      const i18n = getI18n(inst.wrap);
      const months = String(i18n.dateRangeMonths || defaultI18n.dateRangeMonths).split(',');
      const mNum = inst.vm + 1;
      inst.titleEl.textContent = formatI18n(i18n.dateRangeMonthTitle || defaultI18n.dateRangeMonthTitle, {
        year: inst.vy, month: mNum, month2: pad2(mNum), monthName: (months[inst.vm] || String(mNum)).trim(),
      });
      setAttr(inst.prevBtn, 'aria-label', i18n.dateRangePrevMonth);
      setAttr(inst.nextBtn, 'aria-label', i18n.dateRangeNextMonth);

      const wdKey = String(i18n.dateRangeWeekdays || defaultI18n.dateRangeWeekdays);
      if (inst.weekdaysKey !== wdKey || inst.weekdaysEl.children.length !== 7) {
        inst.weekdaysKey = wdKey;
        clearChildren(inst.weekdaysEl);
        wdKey.split(',').slice(0, 7).forEach((w) => inst.weekdaysEl.appendChild(mk('span', '', w.trim())));
      }

      clearChildren(inst.gridEl);
      inst.days = [];
      const offset = wd(new Date(inst.vy, inst.vm, 1));
      const today = todayOf(inst.wrap);
      for (let i = 0; i < 42; i += 1) {
        const dt = new Date(inst.vy, inst.vm, 1 - offset + i);
        const iso = fmtIso(dt);
        const b = mk('button', dayClass, String(dt.getDate()));
        b.dataset.date = iso;
        setAttr(b, 'aria-label', iso);
        if (dt.getMonth() !== inst.vm) b.classList.add('is-outside');
        if (iso === today) { b.classList.add('is-today'); setAttr(b, 'aria-current', 'date'); }
        if (outOfBounds(iso, minDate, maxDate)) b.disabled = true;
        b.tabIndex = -1;
        setAttr(b, 'tabindex', '-1');
        inst.gridEl.appendChild(b);
        inst.days.push(b);
      }
      syncRovingDay(inst);
    }

    function syncRovingDay(inst, preferredIso) {
      if (!inst?.days?.length) return null;
      const findDay = (iso, inMonthOnly = false) =>
        iso ? inst.days.find((b) => b.dataset.date === iso && !b.disabled && (!inMonthOnly || !b.classList.contains('is-outside'))) : null;
      const activeDay = inst.days.includes(document.activeElement) && !document.activeElement.disabled ? document.activeElement : null;
      const selIso = inst.getAnchorDate?.() || '';
      const today = todayOf(inst.wrap);
      const anchor =
        findDay(preferredIso) ||
        activeDay ||
        findDay(inst.rovingDate, true) ||
        findDay(selIso, true) ||
        findDay(selIso) ||
        findDay(today, true) ||
        findDay(today) ||
        inst.days.find((b) => !b.disabled && !b.classList.contains('is-outside')) ||
        inst.days.find((b) => !b.disabled) ||
        null;
      inst.rovingDate = anchor ? (anchor.dataset.date || '') : '';
      inst.days.forEach((b) => {
        const val = b === anchor ? 0 : -1;
        b.tabIndex = val;
        setAttr(b, 'tabindex', String(val));
      });
      return anchor;
    }

    function createCalendarShell(wrap, prefix, hasBadge, hasPresets, panelMod, defaultLabel) {
      const id = `${prefix}-panel-${++serial}`;
      const i18n = getI18n(wrap);
      const label = getAttr(wrap, 'aria-label');
      const labelledBy = getAttr(wrap, 'aria-labelledby');

      const trigger = mk('button', `${prefix}__trigger`);
      setAttr(trigger, 'aria-haspopup', 'dialog');
      setAttr(trigger, 'aria-expanded', 'false');
      setAttr(trigger, 'aria-controls', id);
      if (label) setAttr(trigger, 'aria-label', label);
      if (labelledBy) setAttr(trigger, 'aria-labelledby', labelledBy);

      const valueEl = mk('span', `${prefix}__value`);
      trigger.appendChild(iconSm('calendar', wrap));
      trigger.appendChild(valueEl);
      let badgeEl = null;
      if (hasBadge) {
        badgeEl = mk('span', `${prefix}__badge`);
        badgeEl.hidden = true;
        trigger.appendChild(badgeEl);
      }

      const clearBtn = mk('button', `${prefix}__clear`);
      clearBtn.hidden = true;
      clearBtn.appendChild(iconSm('x', wrap));
      wrap.appendChild(trigger);
      wrap.appendChild(clearBtn);

      const panel = mk('div', panelMod ? `${prefix}__panel ${panelMod}` : `${prefix}__panel`);
      panel.id = id;
      setAttr(panel, 'role', 'dialog');
      setAttr(panel, 'aria-modal', 'false');
      setAttr(panel, 'aria-label', label || defaultLabel);
      panel.hidden = true;

      let presetsEl = null;
      if (hasPresets) {
        presetsEl = mk('div', `${prefix}__presets`);
        panel.appendChild(presetsEl);
      }

      const mainEl = mk('div', `${prefix}__main`);
      const headEl = mk('div', `${prefix}__head`);
      const mkNav = (lbl, ic) => {
        const b = mk('button', `${prefix}__nav`);
        setAttr(b, 'aria-label', lbl);
        b.appendChild(iconSm(ic, wrap));
        return b;
      };
      const prevBtn = mkNav(i18n.dateRangePrevMonth, 'chevron-left');
      const titleEl = mk('div', `${prefix}__title`);
      const nextBtn = mkNav(i18n.dateRangeNextMonth, 'chevron-right');
      headEl.appendChild(prevBtn);
      headEl.appendChild(titleEl);
      headEl.appendChild(nextBtn);

      const weekdaysEl = mk('div', `${prefix}__weekdays`);
      const gridEl = mk('div', `${prefix}__grid`);
      mainEl.appendChild(headEl);
      mainEl.appendChild(weekdaysEl);
      mainEl.appendChild(gridEl);

      const footEl = mk('div', `${prefix}__foot`);
      panel.appendChild(mainEl);
      panel.appendChild(footEl);
      getPortal(wrap).appendChild(panel);
      registerFloatingPanel(panel, trigger);

      return { trigger, valueEl, badgeEl, clearBtn, panel, presetsEl, mainEl, prevBtn, nextBtn, titleEl, weekdaysEl, gridEl, footEl };
    }

    function bindShellLifecycle(inst, readyKey, daySelector, onOpenSeed, onClear, getBounds, onActivateDate, onBeforeClose, onFocusDate) {
      const { wrap, trigger, clearBtn, panel, prevBtn, nextBtn, ctrl } = inst;
      const { signal } = ctrl;

      inst.close = (restoreFocus = false, immediate = false) => {
        onBeforeClose?.();
        hideFloatingPanel(panel, immediate);
        setAttr(trigger, 'aria-expanded', 'false');
        if (openInst === inst) openInst = null;
        if (restoreFocus && trigger.isConnected) trigger.focus();
      };

      inst.open = () => {
        inst.syncUi();
        if (trigger.disabled) return;
        if (openInst && openInst !== inst) openInst.close(false, true);
        closeAllFloating();
        getPortal(wrap).appendChild(panel);
        syncPortalTheme(trigger);
        const { viewDate, focusDate } = onOpenSeed();
        const dt = parseIso(viewDate) || new Date();
        inst.vy = dt.getFullYear();
        inst.vm = dt.getMonth();
        inst.rovingDate = focusDate || '';
        inst.render();
        openInst = inst;
        setAttr(trigger, 'aria-expanded', 'true');
        showFloatingPanel(panel, () => placePanel(inst));
        const target = syncRovingDay(inst, focusDate);
        window.requestAnimationFrame(() => target?.focus());
      };

      inst.teardown = () => {
        if (openInst === inst) inst.close(false, true);
        ctrl.abort();
        restoreInputs(inst.saved);
        trigger.remove();
        clearBtn.remove();
        panel.remove();
        wrap.classList.remove('has-value');
        delete wrap.dataset[readyKey];
        instByWrap.delete(wrap);
        instances.delete(inst);
      };

      wrap.closest('label')?.addEventListener('click', (e) => {
        if (trigger.contains(e.target) || clearBtn.contains(e.target) || panel.contains(e.target)) return;
        e.preventDefault();
        trigger.focus();
        if (panel.hidden || !panel.classList.contains('is-open')) inst.open();
      }, { signal });

      trigger.addEventListener('click', () => ((panel.hidden || !panel.classList.contains('is-open')) ? inst.open() : inst.close()));
      trigger.addEventListener('keydown', (e) => {
        if (['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); inst.open(); }
        else if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopPropagation(); inst.close(); }
      });
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onClear();
        if (!panel.hidden) inst.close(true); else trigger.focus();
      });

      const stepMo = (d) => {
        const nx = new Date(inst.vy, inst.vm + d, 1);
        inst.vy = nx.getFullYear();
        inst.vm = nx.getMonth();
        inst.rovingDate = '';
        inst.render();
        placePanel(inst);
      };
      prevBtn.addEventListener('click', () => stepMo(-1));
      nextBtn.addEventListener('click', () => stepMo(1));

      inst.gridEl.addEventListener('focusin', (e) => {
        const b = e.target instanceof Element ? e.target.closest(daySelector) : null;
        if (b && !b.disabled && inst.gridEl.contains(b)) syncRovingDay(inst, b.dataset.date || '');
      });
      inst.gridEl.addEventListener('click', (e) => {
        const b = e.target instanceof Element ? e.target.closest(daySelector) : null;
        if (b && !b.disabled) onActivateDate(b.dataset.date || '');
      });

      panel.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); inst.close(true); return; }
        const cur = document.activeElement?.closest?.(daySelector);
        if (!cur || !panel.contains(cur)) return;
        if ((e.key === 'Enter' || e.key === ' ') && !cur.disabled) {
          e.preventDefault();
          onActivateDate(cur.dataset.date || '');
          return;
        }
        const curIso = cur.dataset.date || '';
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        let nextIso = '';
        if (step) nextIso = addDays(curIso, step);
        else if (e.key === 'PageUp') nextIso = addMonths(curIso, e.shiftKey ? -12 : -1);
        else if (e.key === 'PageDown') nextIso = addMonths(curIso, e.shiftKey ? 12 : 1);
        else if (e.key === 'Home') { const dt = parseIso(curIso); if (dt) nextIso = addDays(curIso, -wd(dt)); }
        else if (e.key === 'End') { const dt = parseIso(curIso); if (dt) nextIso = addDays(curIso, 6 - wd(dt)); }
        else return;

        e.preventDefault();
        const { minDate, maxDate } = getBounds();
        nextIso = clamp(nextIso, minDate, maxDate);
        const dt = parseIso(nextIso);
        if (!dt) return;
        inst.rovingDate = nextIso;
        if (dt.getFullYear() !== inst.vy || dt.getMonth() !== inst.vm) {
          inst.vy = dt.getFullYear();
          inst.vm = dt.getMonth();
          inst.render();
          placePanel(inst);
        }
        const target = inst.days.find((b) => b.dataset.date === nextIso && !b.disabled);
        if (target) {
          target.focus();
          syncRovingDay(inst, nextIso);
          onFocusDate?.(nextIso);
        }
      });

      instByWrap.set(wrap, inst);
      instances.add(inst);
    }

    function reuseReady(wrap, key) {
      if (wrap.dataset[key] !== 'true') {
        wrap.dataset[key] = 'true';
        return false;
      }
      const existing = instByWrap.get(wrap);
      if (existing) { existing.syncUi(); if (!existing.panel.hidden) existing.render(); }
      return true;
    }

    registerFloatingController({
      isOpen: () => Boolean(openInst && !openInst.panel.hidden),
      close: (restore) => { if (openInst) openInst.close(restore); },
    });

    registerCleanup((scope) => {
      for (const inst of [...instances]) {
        if (!inst.wrap.isConnected || (scope && scope.contains(inst.wrap))) inst.teardown();
      }
    });

    function bindGlobals() {
      if (globalsBound) return;
      globalsBound = true;
      document.addEventListener('pointerdown', (e) => {
        if (openInst && !openInst.wrap.contains(e.target) && !openInst.panel.contains(e.target)) openInst.close();
      });
      const repos = rafThrottle(() => {
        if (!openInst) return;
        if (openInst.panel.dataset.placement !== 'sheet' && !isAnchorInView(openInst.trigger)) { openInst.close(false, true); return; }
        placePanel(openInst);
      });
      window.addEventListener('resize', repos, { passive: true });
      document.addEventListener('scroll', repos, { capture: true, passive: true });
      ['hashchange', 'popstate'].forEach((ev) => window.addEventListener(ev, () => openInst?.close(false, true)));
    }

    /* 1. Date Range Picker ([data-kiln-date-range]) */
    function mountDateRange(wrap) {
      if (reuseReady(wrap, 'kilnDateRangeReady')) return;
      const ctrl = new AbortController();
      const { signal } = ctrl;
      const inputs = [...wrap.querySelectorAll('input')];
      const sIn = wrap.querySelector('[data-kiln-date-start]') || inputs[0] || null;
      const eIn = wrap.querySelector('[data-kiln-date-end]') || inputs[1] || null;
      const saved = hideInputs([sIn, eIn]);
      const shell = createCalendarShell(wrap, 'kiln-date-range', true, true, '', getI18n(wrap).dateRangePlaceholder);
      const hintEl = mk('span', 'kiln-date-range__hint');
      shell.footEl.appendChild(hintEl);

      const inst = {
        ...shell, ctrl, wrap, sIn, eIn, saved, hintEl, pBtns: [], days: [], weekdaysKey: '',
        min: normIso(getAttr(sIn, 'min') || getAttr(wrap, 'data-min')),
        max: normIso(getAttr(eIn, 'max') || getAttr(wrap, 'data-max')),
        start: '', end: '', draft: '', hover: '', rovingDate: '', vy: 2026, vm: 0, emitting: false,
        getAnchorDate: () => inst.draft || inst.start || inst.end,
      };

      const getPresets = () => {
        const i18n = getI18n(wrap);
        const today = clamp(todayOf(wrap), inst.min, inst.max) || todayOf(wrap);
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
      };

      inst.syncUi = () => {
        const i18n = getI18n(wrap);
        const disabled = Boolean(wrap.hasAttribute('data-disabled') || sIn?.disabled || eIn?.disabled);
        const hasVal = Boolean(inst.start && inst.end);
        inst.trigger.disabled = disabled;
        wrap.classList.toggle('has-value', hasVal);
        inst.valueEl.textContent = hasVal ? `${inst.start} ~ ${inst.end}` : (getAttr(wrap, 'data-placeholder') || i18n.dateRangePlaceholder);
        inst.badgeEl.textContent = hasVal ? `${countDays(inst.start, inst.end)} ${i18n.dateRangeDaysUnit}` : '';
        inst.badgeEl.hidden = !hasVal;
        inst.clearBtn.hidden = !hasVal || disabled;
        setAttr(inst.clearBtn, 'aria-label', i18n.dateRangeClearLabel);
      };

      const syncGrid = () => {
        const i18n = getI18n(wrap);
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
          setAttr(btn, 'aria-pressed', String(isS || isE));
        });
        syncPresetBtns(inst, 'kiln-date-range__preset', getPresets(), (p) => !inst.draft && inst.start && inst.start === p.start && inst.end === p.end);
        const fmtSpan = (a, b) => `${a} ~ ${b} · ${countDays(a, b)} ${i18n.dateRangeDaysUnit}`;
        hintEl.textContent = inst.draft
          ? (inst.hover ? fmtSpan(rs, re) : `${inst.draft} · ${i18n.dateRangePickEndHint}`)
          : (inst.start && inst.end ? fmtSpan(inst.start, inst.end) : i18n.dateRangeEmptyHint);
        syncRovingDay(inst);
      };

      inst.render = () => {
        syncPresetBtns(inst, 'kiln-date-range__preset', getPresets(), () => false);
        renderCalendarGrid(inst, 'kiln-date-range__day', inst.min, inst.max);
        syncGrid();
      };

      const commit = (nextS, nextE, emit = true) => {
        let s = normIso(nextS), e = normIso(nextE);
        if (s && e && s > e) [s, e] = [e, s];
        s = clamp(s, inst.min, inst.max);
        e = clamp(e, inst.min, inst.max);
        if (!s || !e) s = e = '';
        inst.start = s; inst.end = e; inst.draft = ''; inst.hover = '';
        if (sIn) sIn.value = s;
        if (eIn) eIn.value = e;
        inst.syncUi();
        if (!inst.panel.hidden) syncGrid();
        if (emit) emitCommitted(inst, [sIn, eIn], 'kiln:date-range-change', { start: s, end: e, days: s && e ? countDays(s, e) : 0 });
      };

      const pickDay = (iso) => {
        if (!iso) return;
        inst.rovingDate = iso;
        if (!inst.draft) { inst.draft = iso; inst.hover = iso; syncGrid(); }
        else { commit(inst.draft, iso, true); inst.close(true); }
      };

      bindShellLifecycle(
        inst,
        'kilnDateRangeReady',
        '.kiln-date-range__day',
        () => { inst.draft = ''; inst.hover = ''; return { viewDate: inst.end || inst.start || todayOf(wrap), focusDate: inst.start || todayOf(wrap) }; },
        () => commit('', '', true),
        () => ({ minDate: inst.min, maxDate: inst.max }),
        pickDay,
        () => { inst.draft = ''; inst.hover = ''; },
        (nextIso) => { if (inst.draft) { inst.hover = nextIso; syncGrid(); } },
      );

      const initialStart = sIn?.value || '';
      const initialEnd = eIn?.value || '';
      commit(initialStart, initialEnd, false);

      inst.presetsEl?.addEventListener('click', (e) => {
        const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__preset') : null;
        const p = b && getPresets().find((it) => it.key === b.dataset.preset);
        if (p?.start && p?.end) { commit(p.start, p.end, true); inst.close(true); }
      });
      inst.gridEl.addEventListener('mouseover', (e) => {
        if (!inst.draft) return;
        const b = e.target instanceof Element ? e.target.closest('.kiln-date-range__day') : null;
        if (b && !b.disabled && b.dataset.date !== inst.hover) { inst.hover = b.dataset.date || ''; syncGrid(); }
      });

      const syncExt = () => { if (!inst.emitting) commit(sIn?.value || '', eIn?.value || '', false); };
      sIn?.addEventListener('change', syncExt, { signal });
      eIn?.addEventListener('change', syncExt, { signal });
      (sIn?.form || eIn?.form || wrap.closest('form'))?.addEventListener('reset', () => {
        queueMicrotask(() => {
          if (signal.aborted) return;
          commit(
            sIn && getAttr(sIn, 'type') !== 'hidden' ? (sIn.value || '') : initialStart,
            eIn && getAttr(eIn, 'type') !== 'hidden' ? (eIn.value || '') : initialEnd,
            false,
          );
        });
      }, { signal });
    }

    /* 2. Single Date & DateTime Picker ([data-kiln-date-picker]) */
    const SINGLE_PRESETS = new Set(['yesterday', 'today', 'tomorrow', 'next7', 'next30', 'now']);

    function mountDatePicker(wrap) {
      if (reuseReady(wrap, 'kilnDatePickerReady')) return;
      const ctrl = new AbortController();
      const { signal } = ctrl;
      const input = wrap.querySelector('input') || null;
      const saved = hideInputs([input]);
      const hasTime = wrap.hasAttribute('data-kiln-time') && String(getAttr(wrap, 'data-kiln-time')).trim().toLowerCase() !== 'false';
      const rawStep = parseInt(getAttr(wrap, 'data-kiln-minute-step') || '1', 10);
      const minuteStep = Number.isFinite(rawStep) && rawStep >= 1 ? Math.min(30, rawStep) : 1;
      const rawPresets = wrap.hasAttribute('data-kiln-presets') ? String(getAttr(wrap, 'data-kiln-presets') || '').trim().toLowerCase() : 'false';
      const presetKeys = rawPresets === 'false' || rawPresets === 'none'
        ? []
        : (!rawPresets || rawPresets === 'true' ? ['yesterday', 'today', 'tomorrow'] : [...new Set(rawPresets.split(',').map((s) => s.trim()).filter((k) => SINGLE_PRESETS.has(k)))]);

      const i18nInit = getI18n(wrap);
      const shell = createCalendarShell(
        wrap,
        'kiln-date-picker',
        false,
        presetKeys.length > 0,
        presetKeys.length > 0 ? 'kiln-date-picker__panel--presets' : '',
        hasTime ? i18nInit.datePickerTimePlaceholder : i18nInit.datePickerPlaceholder,
      );

      let hourSel = null, minSel = null, timeLabelText = null;
      if (hasTime) {
        const mkTimeSel = (part) => { const s = mk('select', 'kiln-date-picker__time-select'); setAttr(s, 'data-part', part); return s; };
        const timeEl = mk('div', 'kiln-date-picker__time');
        const timeLabelEl = mk('span', 'kiln-date-picker__time-label');
        timeLabelEl.appendChild(iconSm('clock', wrap));
        timeLabelText = mk('span', '', i18nInit.datePickerTimeLabel);
        timeLabelEl.appendChild(timeLabelText);
        const controlsEl = mk('div', 'kiln-date-picker__time-controls');
        hourSel = mkTimeSel('hour');
        const sepEl = mk('span', 'kiln-date-picker__time-sep', ':');
        setAttr(sepEl, 'aria-hidden', 'true');
        minSel = mkTimeSel('minute');
        controlsEl.appendChild(hourSel);
        controlsEl.appendChild(sepEl);
        controlsEl.appendChild(minSel);
        timeEl.appendChild(timeLabelEl);
        timeEl.appendChild(controlsEl);
        shell.mainEl.appendChild(timeEl);
      }

      const quickBtn = mk('button', 'kiln-date-picker__action', hasTime ? i18nInit.datePickerNow : i18nInit.datePickerToday);
      setAttr(quickBtn, 'data-action', hasTime ? 'now' : 'today');
      shell.footEl.appendChild(quickBtn);

      let confirmBtn = null, footClearBtn = null;
      if (hasTime) {
        confirmBtn = mk('button', 'kiln-date-picker__confirm', i18nInit.datePickerConfirm);
        setAttr(confirmBtn, 'data-action', 'confirm');
        shell.footEl.appendChild(confirmBtn);
      } else {
        footClearBtn = mk('button', 'kiln-date-picker__action', i18nInit.datePickerClear);
        setAttr(footClearBtn, 'data-action', 'clear');
        footClearBtn.hidden = true;
        shell.footEl.appendChild(footClearBtn);
      }

      const inst = {
        ...shell, ctrl, wrap, input, saved, hasTime, minuteStep, presetKeys,
        hourSel, minSel, timeLabelText, quickBtn, confirmBtn, footClearBtn,
        pBtns: [], days: [], weekdaysKey: '', minOptionsSig: '',
        value: '', date: '', time: '', draftDate: '', draftHour: '00', draftMinute: '00', rovingDate: '',
        vy: 2026, vm: 0, emitting: false,
        getAnchorDate: () => (hasTime ? (inst.draftDate || inst.date) : inst.date),
      };

      const isClearable = () => String(getAttr(wrap, 'data-kiln-clearable') || '').trim().toLowerCase() !== 'false';

      const getBounds = () => {
        const rMin = getAttr(input, 'min') || getAttr(wrap, 'data-min') || '';
        const rMax = getAttr(input, 'max') || getAttr(wrap, 'data-max') || '';
        if (!hasTime) {
          const minDate = normPickerVal(rMin, false), maxDate = normPickerVal(rMax, false);
          return { minDate, maxDate, minVal: minDate, maxVal: maxDate };
        }
        const pMin = parseDateTime(rMin), pMax = parseDateTime(rMax);
        return {
          minDate: pMin ? pMin.date : '', maxDate: pMax ? pMax.date : '',
          minVal: pMin ? `${pMin.date}T${pMin.hasTimePart ? pMin.time : '00:00'}` : '',
          maxVal: pMax ? `${pMax.date}T${pMax.hasTimePart ? pMax.time : '23:59'}` : '',
        };
      };

      const getPresets = (bounds) => {
        const i18n = getI18n(wrap);
        const today = todayOf(wrap);
        const defs = {
          yesterday: ['datePickerPresetYesterday', -1],
          today: ['datePickerToday', 0],
          tomorrow: ['datePickerPresetTomorrow', 1],
          next7: ['datePickerPresetNext7', 7],
          next30: ['datePickerPresetNext30', 30],
          now: ['datePickerNow', 0, true],
        };
        return presetKeys.map((key) => {
          const [i18nKey, offset, isNow = false] = defs[key];
          const date = offset ? addDays(today, offset) : today;
          return { key, label: i18n[i18nKey], date, isNow, disabled: outOfBounds(date, bounds.minDate, bounds.maxDate) };
        });
      };

      const syncTimeSelects = () => {
        if (!hasTime) return;
        const addOpt = (sel, n) => { const v = pad2(n); const o = mk('option', '', v); o.value = v; sel.appendChild(o); };
        if (!hourSel.children.length) for (let h = 0; h < 24; h += 1) addOpt(hourSel, h);
        const mins = [];
        for (let m = 0; m < 60; m += minuteStep) mins.push(m);
        const curM = +inst.draftMinute;
        if (!Number.isNaN(curM) && curM >= 0 && curM <= 59 && !mins.includes(curM)) { mins.push(curM); mins.sort((a, b) => a - b); }
        const sig = mins.join(',');
        if (inst.minOptionsSig !== sig) {
          inst.minOptionsSig = sig;
          clearChildren(minSel);
          mins.forEach((m) => addOpt(minSel, m));
        }
        hourSel.value = inst.draftHour;
        minSel.value = inst.draftMinute;
      };

      const clampDraft = () => {
        if (!hasTime || !inst.draftDate) return;
        const b = getBounds();
        const p = parseDateTime(clamp(`${inst.draftDate}T${inst.draftHour}:${inst.draftMinute}`, b.minVal, b.maxVal));
        if (p) { inst.draftDate = p.date; inst.draftHour = pad2(p.hour); inst.draftMinute = pad2(p.minute); }
      };

      inst.syncUi = () => {
        const i18n = getI18n(wrap);
        const disabled = Boolean(wrap.hasAttribute('data-disabled') || input?.disabled);
        const hasVal = Boolean(inst.value);
        const placeholder = getAttr(wrap, 'data-kiln-placeholder') || getAttr(wrap, 'data-placeholder') || (hasTime ? i18n.datePickerTimePlaceholder : i18n.datePickerPlaceholder);
        inst.trigger.disabled = disabled;
        wrap.classList.toggle('has-value', hasVal);
        inst.valueEl.textContent = hasVal ? (hasTime ? `${inst.date} ${inst.time}` : inst.date) : placeholder;
        inst.clearBtn.hidden = !hasVal || disabled || !isClearable();
        setAttr(inst.clearBtn, 'aria-label', i18n.datePickerClearLabel);
        if (!getAttr(wrap, 'aria-label')) setAttr(inst.panel, 'aria-label', placeholder);
      };

      const syncGrid = () => {
        const i18n = getI18n(wrap);
        const bounds = getBounds();
        const activeDate = hasTime ? inst.draftDate : inst.date;
        inst.days.forEach((btn) => {
          const isSel = Boolean(activeDate && btn.dataset.date === activeDate);
          btn.classList.toggle('is-selected', isSel);
          setAttr(btn, 'aria-pressed', String(isSel));
        });
        if (inst.pBtns.length) {
          syncPresetBtns(inst, 'kiln-date-picker__preset', getPresets(bounds), (p) => activeDate && !p.isNow && activeDate === p.date);
        }
        const today = todayOf(wrap);
        quickBtn.textContent = hasTime ? i18n.datePickerNow : i18n.datePickerToday;
        quickBtn.disabled = outOfBounds(today, bounds.minDate, bounds.maxDate);
        if (hasTime) {
          timeLabelText.textContent = i18n.datePickerTimeLabel;
          setAttr(hourSel, 'aria-label', i18n.datePickerHourLabel);
          setAttr(minSel, 'aria-label', i18n.datePickerMinuteLabel);
          confirmBtn.textContent = i18n.datePickerConfirm;
          syncTimeSelects();
        } else if (footClearBtn) {
          footClearBtn.textContent = i18n.datePickerClear;
          footClearBtn.hidden = !inst.value || !isClearable();
        }
        syncRovingDay(inst);
      };

      inst.render = () => {
        const bounds = getBounds();
        if (inst.presetsEl) syncPresetBtns(inst, 'kiln-date-picker__preset', getPresets(bounds), () => false);
        renderCalendarGrid(inst, 'kiln-date-picker__day', bounds.minDate, bounds.maxDate);
        syncGrid();
      };

      const commit = (rawVal, emit = true) => {
        const b = getBounds();
        let val = normPickerVal(rawVal, hasTime);
        if (val) val = clamp(val, b.minVal, b.maxVal);
        if (!val) { inst.value = inst.date = inst.time = ''; }
        else if (hasTime) {
          const p = parseDateTime(val);
          inst.date = p ? p.date : '';
          inst.time = p ? p.time : '';
          inst.value = p ? `${p.date}T${p.time}` : '';
        } else { inst.value = inst.date = val; inst.time = ''; }
        if (input) input.value = inst.value;
        inst.syncUi();
        if (!inst.panel.hidden) {
          inst.draftDate = inst.date;
          if (hasTime && inst.time) [inst.draftHour, inst.draftMinute] = inst.time.split(':');
          syncGrid();
        }
        if (emit) emitCommitted(inst, [input], 'kiln:date-change', { value: inst.value, date: inst.date, time: inst.time });
      };

      const pickDay = (iso) => {
        if (!iso) return;
        inst.rovingDate = iso;
        if (!hasTime) { commit(iso, true); inst.close(true); }
        else { inst.draftDate = iso; clampDraft(); syncGrid(); }
      };

      const clampedToday = (b = getBounds()) => clamp(todayOf(wrap), b.minDate, b.maxDate) || todayOf(wrap);

      bindShellLifecycle(
        inst,
        'kilnDatePickerReady',
        '.kiln-date-picker__day',
        () => {
          inst.draftDate = inst.date;
          if (hasTime) [inst.draftHour, inst.draftMinute] = inst.time ? inst.time.split(':') : ['00', '00'];
          return { viewDate: inst.date || clampedToday(), focusDate: inst.date || todayOf(wrap) };
        },
        () => commit('', true),
        getBounds,
        pickDay,
      );

      const initialDefault = input && 'defaultValue' in input ? input.defaultValue : null;
      commit(input?.value || getAttr(input, 'value') || getAttr(wrap, 'data-value') || '', false);
      const initialVal = inst.value;

      inst.presetsEl?.addEventListener('click', (e) => {
        const b = e.target instanceof Element ? e.target.closest('.kiln-date-picker__preset') : null;
        if (!b || b.disabled) return;
        const p = getPresets(getBounds()).find((it) => it.key === b.dataset.preset);
        if (!p || p.disabled) return;
        if (p.isNow && hasTime) { commit(nowOf(wrap), true); inst.close(true); }
        else if (!hasTime) { commit(p.date, true); inst.close(true); }
        else {
          inst.draftDate = p.date;
          clampDraft();
          const dt = parseIso(inst.draftDate);
          if (dt) { inst.vy = dt.getFullYear(); inst.vm = dt.getMonth(); }
          inst.render();
          placePanel(inst);
        }
      });

      if (hasTime) {
        const onTimeChange = () => {
          const h = parseInt(hourSel.value, 10), m = parseInt(minSel.value, 10);
          if (Number.isFinite(h) && h >= 0 && h <= 23) inst.draftHour = pad2(h);
          if (Number.isFinite(m) && m >= 0 && m <= 59) inst.draftMinute = pad2(m);
          if (!inst.draftDate) inst.draftDate = clampedToday();
          clampDraft();
          syncGrid();
        };
        hourSel.addEventListener('change', onTimeChange);
        minSel.addEventListener('change', onTimeChange);
        confirmBtn.addEventListener('click', () => {
          const d = inst.draftDate || clampedToday();
          if (!d) return;
          commit(`${d}T${inst.draftHour}:${inst.draftMinute}`, true);
          inst.close(true);
        });
      }

      quickBtn.addEventListener('click', () => {
        if (quickBtn.disabled) return;
        commit(hasTime ? nowOf(wrap) : todayOf(wrap), true);
        inst.close(true);
      });
      footClearBtn?.addEventListener('click', () => { commit('', true); inst.close(true); });

      input?.addEventListener('change', () => { if (!inst.emitting) commit(input.value || '', false); }, { signal });
      (input?.form || wrap.closest('form'))?.addEventListener('reset', () => {
        queueMicrotask(() => {
          if (signal.aborted) return;
          const nextRaw = input && 'defaultValue' in input && (input.defaultValue !== '' || initialDefault !== '' || getAttr(input, 'type') !== 'hidden')
            ? input.defaultValue
            : initialVal;
          commit(nextRaw, false);
        });
      }, { signal });
    }

    registerModule((scope) => {
      bindGlobals();
      queryAllWithSelf(scope, '[data-kiln-date-range]').forEach(mountDateRange);
      queryAllWithSelf(scope, '[data-kiln-date-picker]').forEach(mountDatePicker);
    });
  })();
  /* === 13-command.js === */
  /* Command Palette (⌘K / Ctrl+K quick jump & action switcher) */
  const commandApi = (() => {
    let active = null;
    let lastTrigger = null;
    let globalsBound = false;
    const origins = new Map();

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

    let closeTimer = null;
    let closingPanel = null;

    function cancelPendingClose() {
      if (closeTimer != null) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
      if (closingPanel) {
        closingPanel.hidden = true;
        closingPanel = null;
      }
    }

    function open(target, trigger = null) {
      const panel = resolvePanel(target);
      if (!panel) return false;
      if (active === panel) return true;
      if (active) close(false, true);
      if (closingPanel === panel) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
        closingPanel = null;
      } else {
        cancelPendingClose();
      }

      const origin = trigger || document.activeElement;
      const owner = sourceRoot(origin) || sourceRoot(panel);
      const portal = getPortal(origin || panel);
      if (owner) overlayOwners.set(panel, owner);
      if (!portal.contains(panel)) {
        if (panel.parentNode) {
          const anchor = document.createComment('kiln-command');
          panel.before(anchor);
          origins.set(panel, anchor);
        }
        portal.appendChild(panel);
      }
      syncPortalTheme(owner || panel, portal);

      active = panel;
      lastTrigger = origin instanceof HTMLElement ? origin : null;
      const bgTargets = [...document.querySelectorAll('.kiln-admin')].filter((n) => !n.contains(portal) && !portal.contains(n));
      acquireInert('command', bgTargets);
      acquireScrollLock('command');

      panel.setAttribute('aria-hidden', 'true');
      panel.hidden = false;
      void panel.offsetWidth;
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

    function close(restoreFocus = true, immediate = false) {
      if (!active) return false;
      const panel = active;
      const trigger = lastTrigger;
      active = null;
      lastTrigger = null;

      panel.setAttribute('aria-hidden', 'true');
      releaseInert('command');
      releaseScrollLock('command');

      const dialog = panel.querySelector('.kiln-command__panel');
      const measure = typeof getTransitionMs === 'function' ? getTransitionMs : () => 0;
      const exitMs = immediate ? 0 : Math.max(measure(panel), dialog ? measure(dialog) : 0);
      if (exitMs > 0) {
        closingPanel = panel;
        closeTimer = window.setTimeout(() => {
          closeTimer = null;
          if (closingPanel === panel) {
            closingPanel = null;
            panel.hidden = true;
          }
        }, exitMs + 20);
      } else {
        panel.hidden = true;
      }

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
      const removed = (node) => node && (!node.isConnected || scope?.contains(node));
      if (active && (removed(active) || removed(overlayOwners.get(active)) || removed(origins.get(active)))) {
        close(false, true);
      }
      if (closingPanel && (removed(closingPanel) || removed(overlayOwners.get(closingPanel)) || removed(origins.get(closingPanel)))) {
        cancelPendingClose();
      }
      for (const [panel, anchor] of origins) {
        if (!removed(anchor)) continue;
        if (anchor.parentNode) anchor.replaceWith(panel);
        else panel.remove();
        origins.delete(panel);
        overlayOwners.delete(panel);
      }
    });

    function bindGlobals() {
      if (globalsBound) return;
      globalsBound = true;

      document.addEventListener('keydown', (event) => {
        if (event.isComposing) return;
        if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
          const tgt = event.target instanceof Element ? event.target : null;
          if (!active && tgt && (tgt.matches('input, textarea, select') || tgt.isContentEditable)) return;
          if (!active && overlayEngine.modal.getActive()) return;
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
        } else if (event.key === 'Tab') {
          const focusables = [...active.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')]
            .filter((el) => !el.hidden && el.getAttribute('aria-disabled') !== 'true' && el.getClientRects?.().length > 0);
          if (!focusables.length) {
            event.preventDefault();
            return;
          }
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (!active.contains(document.activeElement)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          } else if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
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
        if (item && active.contains(item) && !item.hidden && !item.disabled && item.getAttribute('aria-disabled') !== 'true') {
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
          if (item.disabled || item.getAttribute('aria-disabled') === 'true') {
            event.preventDefault();
            return;
          }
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
  /* === 14-loading.js === */
  /* Fullscreen & Brand Splash Loading Screen API */
  const loadingApi = (() => {
    let active = null;
    const containedEntries = new Map();

    function isElementNode(node) {
      return Boolean(node && (node.nodeType === 1 || (typeof Element !== 'undefined' && node instanceof Element)));
    }

    function resolveOptions(input, baseState = null) {
      const opts = typeof input === 'string' ? { text: input } : (input && typeof input === 'object' ? input : {});
      const container = 'container' in opts
        ? (isElementNode(opts.container) ? opts.container : null)
        : (baseState?.container || null);
      const source = opts.root
        || (container ? sourceRoot(container) : null)
        || baseState?.source
        || feedbackRoot(null);
      const rootCfg = sourceConfig(source);
      const brand = rootCfg.brand || config.brand || null;

      let rawLogo = baseState ? baseState.rawLogo : undefined;
      if ('logo' in opts) {
        rawLogo = opts.logo === false ? '' : (typeof opts.logo === 'string' ? opts.logo.trim() : '');
      } else if (rawLogo === undefined) {
        rawLogo = brand?.logo || '';
      }
      const logo = isSafeMediaUrl(rawLogo) ? rawLogo.trim() : '';

      const card = 'card' in opts
        ? Boolean(opts.card)
        : (baseState ? baseState.card : Boolean(brand?.card));

      const alt = 'alt' in opts
        ? String(opts.alt ?? '')
        : ('name' in opts
          ? String(opts.name ?? '')
          : (baseState ? baseState.alt : String(brand?.name ?? '')));

      const bar = 'bar' in opts
        ? opts.bar !== false
        : (baseState ? baseState.bar : true);

      const backdrop = 'backdrop' in opts
        ? Boolean(opts.backdrop)
        : (baseState ? baseState.backdrop : false);

      const text = 'text' in opts
        ? (typeof opts.text === 'string' ? opts.text : '')
        : (baseState ? baseState.text : t('loadingDefaultText', source));

      const hint = 'hint' in opts
        ? (typeof opts.hint === 'string' ? opts.hint : '')
        : (baseState ? baseState.hint : '');

      return { source, container, rawLogo, logo, card, alt, bar, backdrop, text, hint };
    }

    function renderInner(screen, state) {
      const inner = document.createElement('div');
      inner.className = 'kiln-loading-screen__inner';

      const copy = document.createElement('div');
      copy.className = 'kiln-loading-screen__copy';

      if (state.logo) {
        const brandWrap = document.createElement('div');
        brandWrap.className = state.card
          ? 'kiln-loading-screen__brand kiln-loading-screen__brand--card'
          : 'kiln-loading-screen__brand';

        const img = document.createElement('img');
        img.setAttribute('src', state.logo);
        img.setAttribute('alt', state.alt || '');
        img.addEventListener('error', () => {
          if (!brandWrap.isConnected) return;
          const spinner = document.createElement('span');
          spinner.className = 'kiln-spinner kiln-spinner--lg';
          spinner.setAttribute('aria-hidden', 'true');
          brandWrap.replaceWith(spinner);
          inner.querySelector('.kiln-loading-screen__bar')?.remove();
        }, { once: true });
        brandWrap.appendChild(img);
        inner.appendChild(brandWrap);

        if (state.bar) {
          const barEl = document.createElement('span');
          barEl.className = 'kiln-loading-screen__bar';
          barEl.setAttribute('aria-hidden', 'true');
          inner.appendChild(barEl);
        }
      } else {
        const spinner = document.createElement('span');
        spinner.className = 'kiln-spinner kiln-spinner--lg';
        spinner.setAttribute('aria-hidden', 'true');
        inner.appendChild(spinner);
      }

      const displayText = state.text.trim() || t('loadingDefaultText', state.source);
      const textEl = document.createElement('p');
      textEl.className = 'kiln-loading-screen__text';
      textEl.textContent = displayText;
      copy.appendChild(textEl);

      if (state.hint && state.hint.trim()) {
        const hintEl = document.createElement('p');
        hintEl.className = 'kiln-loading-screen__hint';
        hintEl.textContent = state.hint.trim();
        copy.appendChild(hintEl);
      }

      inner.appendChild(copy);
      screen.replaceChildren(inner);
    }

    function applyScreenClasses(screen, state) {
      const classes = ['kiln-loading-screen'];
      if (state.container) classes.push('kiln-loading-screen--contained');
      if (state.backdrop) classes.push('kiln-loading-screen--backdrop');
      screen.className = classes.join(' ');
    }

    function cancelTimers(entry) {
      if (!entry) return;
      if (entry.exitTimer != null) {
        window.clearTimeout(entry.exitTimer);
        entry.exitTimer = null;
      }
      if (entry.enterRaf1 != null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(entry.enterRaf1);
        entry.enterRaf1 = null;
      }
      if (entry.enterRaf2 != null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(entry.enterRaf2);
        entry.enterRaf2 = null;
      }
    }

    function teardown(entry) {
      if (!entry) return;
      cancelTimers(entry);
      entry.screen?.remove();
      entry.host?.remove();
      if (entry.savedPosition !== undefined && entry.container) {
        entry.container.style.position = entry.savedPosition;
        entry.savedPosition = undefined;
      }
      if (entry.hasInert) {
        entry.hasInert = false;
        releaseInert('loading');
      }
      if (entry.lockedScroll) {
        entry.lockedScroll = false;
        releaseScrollLock('loading');
      }
    }

    function show(options = {}) {
      const opts = typeof options === 'string' ? { text: options } : (options && typeof options === 'object' ? options : {});
      const targetContainer = isElementNode(opts.container) ? opts.container : null;
      const existing = targetContainer ? containedEntries.get(targetContainer) : active;

      if (existing && existing.screen?.isConnected) {
        cancelTimers(existing);
        existing.leaving = false;
        const nextState = resolveOptions(opts);
        existing.state = nextState;
        existing.source = nextState.source;
        applyScreenClasses(existing.screen, nextState);
        if (existing.host) syncPortalTheme(nextState.source, existing.host);
        renderInner(existing.screen, nextState);
        return existing.screen;
      }

      if (existing) {
        if (targetContainer) containedEntries.delete(targetContainer);
        else active = null;
        teardown(existing);
      }

      const state = resolveOptions(opts);
      const screen = document.createElement('div');
      applyScreenClasses(screen, state);
      screen.setAttribute('role', 'status');
      screen.setAttribute('aria-live', 'polite');
      renderInner(screen, state);

      const entry = {
        screen,
        host: null,
        container: state.container,
        source: state.source,
        state,
        leaving: false,
        lockedScroll: false,
        hasInert: false,
        savedPosition: undefined,
        exitTimer: null,
        enterRaf1: null,
        enterRaf2: null,
      };

      if (state.container) {
        const computedPos = typeof window.getComputedStyle === 'function'
          ? (window.getComputedStyle(state.container).position || '')
          : '';
        if (computedPos === 'static') {
          entry.savedPosition = state.container.style.position || '';
          state.container.style.position = 'relative';
        }
        state.container.appendChild(screen);
        containedEntries.set(state.container, entry);
      } else {
        const host = document.createElement('div');
        host.className = 'kiln-portal';
        host.setAttribute('data-kiln-portal', '');
        host.appendChild(screen);
        document.body.appendChild(host);
        entry.host = host;
        syncPortalTheme(state.source, host);
        const bgTargets = [
          ...document.querySelectorAll('.kiln-admin'),
          ...document.querySelectorAll('[data-kiln-portal] > [data-kiln-modal]'),
        ].filter((n) => n !== host && !n.contains(host) && !host.contains(n));
        acquireInert('loading', bgTargets);
        entry.hasInert = true;
        acquireScrollLock('loading');
        entry.lockedScroll = true;
        active = entry;
      }

      if (!reducedMotion() && typeof window.requestAnimationFrame === 'function') {
        screen.classList.add('is-entering');
        entry.enterRaf1 = window.requestAnimationFrame(() => {
          entry.enterRaf1 = null;
          entry.enterRaf2 = window.requestAnimationFrame(() => {
            entry.enterRaf2 = null;
            if (!entry.leaving && screen.isConnected) {
              screen.classList.remove('is-entering');
            }
          });
        });
      }

      return screen;
    }

    function update(options = {}) {
      const opts = typeof options === 'string' ? { text: options } : (options && typeof options === 'object' ? options : {});
      const targetContainer = isElementNode(opts.container) ? opts.container : null;
      const entry = targetContainer ? containedEntries.get(targetContainer) : active;
      if (!entry || entry.leaving || !entry.screen?.isConnected) return false;
      const nextState = resolveOptions({ ...opts, container: entry.container }, entry.state);
      entry.state = nextState;
      entry.source = nextState.source;
      const keepEntering = entry.screen.classList.contains('is-entering');
      const keepLeaving = entry.screen.classList.contains('is-leaving');
      applyScreenClasses(entry.screen, nextState);
      if (keepEntering) entry.screen.classList.add('is-entering');
      if (keepLeaving) entry.screen.classList.add('is-leaving');
      if (entry.host) syncPortalTheme(nextState.source, entry.host);
      renderInner(entry.screen, nextState);
      return true;
    }

    function hideEntry(entry, immediate = false) {
      if (!entry) return;
      cancelTimers(entry);
      const clearRef = () => {
        if (entry.container) {
          if (containedEntries.get(entry.container) === entry) containedEntries.delete(entry.container);
        } else if (active === entry) {
          active = null;
        }
      };
      if (immediate || reducedMotion()) {
        clearRef();
        teardown(entry);
        return;
      }
      entry.leaving = true;
      entry.screen.classList.remove('is-entering');
      entry.screen.classList.add('is-leaving');
      entry.exitTimer = window.setTimeout(() => {
        clearRef();
        teardown(entry);
      }, 210);
    }

    function hide(immediateOrContainer = false, maybeImmediate = false) {
      if (isElementNode(immediateOrContainer)) {
        const entry = containedEntries.get(immediateOrContainer);
        if (entry) hideEntry(entry, Boolean(maybeImmediate));
        return;
      }
      const immediate = Boolean(immediateOrContainer);
      if (active) hideEntry(active, immediate);
    }

    function isVisible(container = null) {
      const entry = isElementNode(container) ? containedEntries.get(container) : active;
      return Boolean(entry && !entry.leaving && entry.screen?.isConnected);
    }

    registerCleanup((scope) => {
      const shouldRemove = (entry) => {
        if (!entry) return false;
        if (scope === null) {
          return !entry.screen?.isConnected
            || (entry.container && !entry.container.isConnected)
            || (entry.source && !entry.source.isConnected);
        }
        return scope === entry.source
          || scope === entry.container
          || (entry.source && scope.contains?.(entry.source))
          || (entry.container && scope.contains?.(entry.container));
      };
      if (active && shouldRemove(active)) hideEntry(active, true);
      for (const entry of [...containedEntries.values()]) {
        if (shouldRemove(entry)) hideEntry(entry, true);
      }
    });

    return { show, update, hide, isVisible };
  })();
  /* === 15-popconfirm.js === */
  /* Lightweight Popconfirm (anchored inline confirmation reusing floating portal & coordinator) */
  const popconfirmApi = (() => {
    let panel = null;
    let active = null;
    let bound = false;

    function ensurePanel(trigger = null) {
      const portal = getPortal(trigger);
      if (panel && panel.isConnected) {
        if (!portal.contains(panel)) portal.appendChild(panel);
        else syncPortalTheme(trigger);
        return panel;
      }
      panel = document.createElement('div');
      panel.className = 'kiln-popconfirm';
      panel.setAttribute('role', 'alertdialog');
      panel.setAttribute('aria-modal', 'false');
      panel.hidden = true;
      portal.appendChild(panel);
      return panel;
    }

    function placePanel(trigger, el, preferred = 'top') {
      if (!trigger || !el || el.hidden) return;
      const vw = window.innerWidth || 1280;
      if (vw <= 600) {
        el.dataset.placement = 'sheet';
        el.style.left = '';
        el.style.top = '';
        return;
      }
      const gap = 8;
      const vh = window.innerHeight || 720;
      const tr = trigger.getBoundingClientRect();
      const pr = el.getBoundingClientRect();

      let placement = preferred === 'bottom' ? 'bottom' : 'top';
      let top = placement === 'top' ? tr.top - pr.height - gap : tr.bottom + gap;
      if (placement === 'top' && top < gap && tr.bottom + gap + pr.height <= vh - gap) {
        placement = 'bottom';
        top = tr.bottom + gap;
      } else if (placement === 'bottom' && top + pr.height > vh - gap && tr.top - gap - pr.height >= gap) {
        placement = 'top';
        top = tr.top - pr.height - gap;
      }
      top = Math.max(gap, Math.min(vh - pr.height - gap, top));
      const left = Math.max(gap, Math.min(vw - pr.width - gap, tr.left + tr.width - pr.width));
      el.dataset.placement = placement;
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
    }

    function settle(result, { restoreFocus = true, immediate = false } = {}) {
      if (!active) return;
      const current = active;
      active = null;
      if (panel) hideFloatingPanel(panel, immediate);
      if (restoreFocus && current.trigger?.isConnected && typeof current.trigger.focus === 'function') {
        try { current.trigger.focus({ preventScroll: true }); } catch {}
      }
      current.resolve(Boolean(result));
    }

    function renderPanel(el, opts, trigger) {
      const head = document.createElement('div');
      head.className = 'kiln-popconfirm__head';

      const iconWrap = document.createElement('span');
      iconWrap.className = opts.danger
        ? 'kiln-popconfirm__icon kiln-popconfirm__icon--danger'
        : 'kiln-popconfirm__icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.appendChild(createIconSvg('triangle-alert', 'kiln-icon', trigger));
      head.appendChild(iconWrap);

      const copy = document.createElement('div');
      copy.className = 'kiln-popconfirm__copy';

      const title = document.createElement('p');
      title.className = 'kiln-popconfirm__title';
      title.textContent = opts.title || t('confirmDefaultTitle', trigger);
      copy.appendChild(title);

      if (opts.description) {
        const desc = document.createElement('p');
        desc.className = 'kiln-popconfirm__desc';
        desc.textContent = opts.description;
        copy.appendChild(desc);
      }
      head.appendChild(copy);

      const actions = document.createElement('div');
      actions.className = 'kiln-popconfirm__actions';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'kiln-btn kiln-btn--secondary kiln-btn--sm';
      cancelBtn.textContent = opts.cancelLabel || t('cancelLabel', trigger);
      cancelBtn.addEventListener('click', () => settle(false, { restoreFocus: true }));

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = opts.danger
        ? 'kiln-btn kiln-btn--danger-solid kiln-btn--sm'
        : 'kiln-btn kiln-btn--primary kiln-btn--sm';
      confirmBtn.textContent = opts.confirmLabel || t('confirmLabel', trigger);
      confirmBtn.addEventListener('click', () => settle(true, { restoreFocus: true }));

      actions.append(cancelBtn, confirmBtn);
      el.replaceChildren(head, actions);
      return cancelBtn;
    }

    function open(trigger, options = {}) {
      if (!trigger) return Promise.resolve(false);
      if (active) {
        const sameTrigger = active.trigger === trigger;
        settle(false, { restoreFocus: false, immediate: true });
        if (sameTrigger) return Promise.resolve(false);
      }
      const opts = typeof options === 'string'
        ? { title: options }
        : (options && typeof options === 'object' ? options : {});
      const el = ensurePanel(trigger);
      registerFloatingPanel(el, trigger);
      const cancelBtn = renderPanel(el, opts, trigger);
      el.setAttribute('aria-label', opts.title || t('confirmDefaultTitle', trigger));

      return new Promise((resolve) => {
        active = { trigger, opts, resolve };
        showFloatingPanel(el, () => placePanel(trigger, el, opts.placement));
        if (typeof cancelBtn.focus === 'function') {
          try { cancelBtn.focus({ preventScroll: true }); } catch {}
        }
      });
    }

    function bindGlobal() {
      if (bound) return;
      bound = true;

      const reposition = rafThrottle(() => {
        if (!active || !panel || panel.hidden) return;
        if (panel.dataset.placement !== 'sheet' && !isAnchorInView(active.trigger)) {
          settle(false, { restoreFocus: false, immediate: true });
          return;
        }
        placePanel(active.trigger, panel, active.opts.placement);
      });
      window.addEventListener('resize', reposition, { passive: true });
      document.addEventListener('scroll', reposition, { capture: true, passive: true });

      document.addEventListener('click', (event) => {
        const target = event.target && typeof event.target.closest === 'function' ? event.target : null;
        if (!target) return;

        const trigger = target.closest('[data-kiln-popconfirm]');
        if (trigger) {
          event.preventDefault();
          if (active && active.trigger === trigger) {
            settle(false, { restoreFocus: false, immediate: true });
            return;
          }
          const opts = {
            title: trigger.getAttribute('data-kiln-popconfirm') || t('confirmDefaultTitle', trigger),
            description: trigger.getAttribute('data-kiln-popconfirm-desc') || '',
            confirmLabel: trigger.getAttribute('data-kiln-popconfirm-confirm') || t('confirmLabel', trigger),
            cancelLabel: trigger.getAttribute('data-kiln-popconfirm-cancel') || t('cancelLabel', trigger),
            danger: trigger.hasAttribute('data-kiln-popconfirm-danger'),
          };
          open(trigger, opts).then((confirmed) => {
            if (!trigger.isConnected) return;
            const evName = confirmed ? 'kiln:popconfirm-confirm' : 'kiln:popconfirm-cancel';
            trigger.dispatchEvent(new CustomEvent(evName, { bubbles: true, detail: { trigger } }));
          });
          return;
        }

        if (active && panel && !panel.hidden && !panel.contains(target) && !active.trigger.contains?.(target)) {
          settle(false, { restoreFocus: false });
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && active && panel && !panel.hidden && !event.defaultPrevented) {
          event.preventDefault();
          settle(false, { restoreFocus: true });
        }
      });
    }

    registerFloatingController({
      isOpen: () => Boolean(active && panel && !panel.hidden),
      close: (restoreFocus = true) => settle(false, { restoreFocus }),
    });

    registerModule(() => bindGlobal());

    registerCleanup((scope) => {
      if (!active) {
        if (!scope && panel && !panel.isConnected) panel = null;
        return;
      }
      if (!scope && !active.trigger?.isConnected) {
        settle(false, { restoreFocus: false, immediate: true });
        return;
      }
      if (scope && (scope === active.trigger || scope.contains?.(active.trigger))) {
        settle(false, { restoreFocus: false, immediate: true });
      }
    });

    return open;
  })();
  /* === 16-input-controls.js === */
  /* Enhanced Input Controls: InputNumber Stepper & Range Slider */
  (() => {
    const boundNumbers = new Map();
    const boundSliders = new Map();
    const boundOtps = new Map();

    function precisionOf(numStr) {
      const raw = String(numStr || '').trim().toLowerCase();
      if (!raw) return 0;
      const expIdx = raw.indexOf('e');
      let mantissa = raw;
      let exp = 0;
      if (expIdx !== -1) {
        mantissa = raw.slice(0, expIdx);
        exp = parseInt(raw.slice(expIdx + 1), 10) || 0;
      }
      const dotIdx = mantissa.indexOf('.');
      const frac = dotIdx === -1 ? 0 : mantissa.length - dotIdx - 1;
      return Math.max(0, frac - exp);
    }

    function parseBound(raw) {
      if (raw === null || raw === undefined || raw === '') return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : null;
    }

    function roundTo(val, decimals) {
      if (decimals <= 0) return String(Math.round(val));
      const factor = 10 ** decimals;
      return String(Math.round((val + Number.EPSILON) * factor) / factor);
    }

    function initNumber(root) {
      if (boundNumbers.has(root)) return;
      const input = root.querySelector('.kiln-number__input, input[type="number"]');
      const decBtn = root.querySelector('[data-kiln-number-dec]');
      const incBtn = root.querySelector('[data-kiln-number-inc]');
      if (!input) return;
      const ctrl = new AbortController();
      const sig = { signal: ctrl.signal };
      boundNumbers.set(root, ctrl);

      const syncButtons = () => {
        const disabled = Boolean(input.disabled || input.readOnly);
        const min = parseBound(input.getAttribute('min'));
        const max = parseBound(input.getAttribute('max'));
        const val = parseBound(input.value);
        if (decBtn) decBtn.disabled = disabled || (min !== null && val !== null && val <= min);
        if (incBtn) incBtn.disabled = disabled || (max !== null && val !== null && val >= max);
      };

      const stepBy = (dir) => {
        if (input.disabled || input.readOnly) return;
        const stepRaw = input.getAttribute('step');
        const step = stepRaw && stepRaw !== 'any' && Number.isFinite(Number(stepRaw)) && Number(stepRaw) > 0
          ? Number(stepRaw)
          : 1;
        const min = parseBound(input.getAttribute('min'));
        const max = parseBound(input.getAttribute('max'));
        const cur = parseBound(input.value);
        const decimals = Math.max(precisionOf(stepRaw), precisionOf(input.value));
        let next = cur === null ? (min !== null ? min : 0) : cur + dir * step;
        if (min !== null && next < min) next = min;
        if (max !== null && next > max) next = max;
        input.value = roundTo(next, decimals);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        syncButtons();
      };

      const clampOnBlur = () => {
        const min = parseBound(input.getAttribute('min'));
        const max = parseBound(input.getAttribute('max'));
        const val = parseBound(input.value);
        if (val === null) {
          syncButtons();
          return;
        }
        let clamped = val;
        if (min !== null && clamped < min) clamped = min;
        if (max !== null && clamped > max) clamped = max;
        if (clamped !== val) {
          input.value = String(clamped);
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
        syncButtons();
      };

      decBtn?.addEventListener('click', () => stepBy(-1), sig);
      incBtn?.addEventListener('click', () => stepBy(1), sig);
      input.addEventListener('input', syncButtons, sig);
      input.addEventListener('change', syncButtons, sig);
      input.addEventListener('blur', clampOnBlur, sig);
      input.form?.addEventListener('reset', () => {
        window.setTimeout(() => { if (!ctrl.signal.aborted) syncButtons(); }, 0);
      }, sig);
      syncButtons();
    }

    function initSlider(root) {
      if (boundSliders.has(root)) return;
      const input = root.querySelector('.kiln-slider__input, input[type="range"]');
      if (!input) return;
      const ctrl = new AbortController();
      const sig = { signal: ctrl.signal };
      boundSliders.set(root, ctrl);

      const output = root.querySelector('[data-kiln-slider-value]');
      const suffix = root.getAttribute('data-kiln-slider-suffix') || '';

      const syncSlider = () => {
        const min = parseBound(input.getAttribute('min')) ?? 0;
        const max = parseBound(input.getAttribute('max')) ?? 100;
        const val = parseBound(input.value) ?? min;
        const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
        input.style.setProperty('--kiln-slider-pct', `${pct}%`);
        if (output) output.textContent = `${val}${suffix}`;
      };

      input.addEventListener('input', syncSlider, sig);
      input.addEventListener('change', syncSlider, sig);
      input.form?.addEventListener('reset', () => {
        window.setTimeout(() => { if (!ctrl.signal.aborted) syncSlider(); }, 0);
      }, sig);
      syncSlider();
    }

    function initOtp(root) {
      if (boundOtps.has(root)) return;
      const cells = Array.from(root.querySelectorAll('.kiln-otp__cell'));
      if (!cells.length) return;
      const ctrl = new AbortController();
      const sig = { signal: ctrl.signal };
      boundOtps.set(root, ctrl);

      const mode = root.getAttribute('data-kiln-otp-mode') === 'alphanumeric' ? 'alphanumeric' : 'numeric';
      const hidden = root.querySelector('input[type="hidden"][data-kiln-otp-value], [data-kiln-otp-value]');

      const sanitize = (raw) => {
        const text = String(raw || '');
        return mode === 'numeric'
          ? text.replace(/\D+/g, '')
          : text.replace(/[^a-zA-Z0-9]+/g, '').toUpperCase();
      };

      const getValue = () => cells.map((cell) => sanitize(cell.value).slice(0, 1)).join('');

      const syncHidden = (value, emitInput = true) => {
        if (!hidden) return;
        hidden.value = value;
        if (emitInput) {
          hidden.dispatchEvent(new Event('input', { bubbles: true }));
          hidden.dispatchEvent(new Event('change', { bubbles: true }));
        }
      };

      const emitChange = (emitHidden = true) => {
        const value = getValue();
        const complete = value.length === cells.length;
        syncHidden(value, emitHidden);
        root.dispatchEvent(new CustomEvent('kiln:otp-change', {
          bubbles: true,
          detail: { value, complete },
        }));
        return { value, complete };
      };

      const emitComplete = (value) => {
        root.dispatchEvent(new CustomEvent('kiln:otp-complete', {
          bubbles: true,
          detail: { value, complete: true },
        }));
      };

      const clearState = () => {
        root.classList.remove('is-invalid', 'is-valid', 'is-shaking');
      };

      const fillFrom = (raw, startIndex = 0, { triggerComplete = true, moveFocus = true } = {}) => {
        const clean = sanitize(raw);
        if (!clean) return;
        const start = clean.length >= cells.length ? 0 : startIndex;
        for (let i = 0; i < clean.length && start + i < cells.length; i += 1) {
          const target = cells[start + i];
          if (target.disabled || target.readOnly) continue;
          target.value = clean[i];
        }
        clearState();
        const { value, complete } = emitChange(true);
        if (moveFocus) {
          const nextIdx = complete
            ? cells.length - 1
            : Math.min(start + clean.length, cells.length - 1);
          cells[nextIdx]?.focus?.();
        }
        if (complete && triggerComplete) emitComplete(value);
      };

      // Sync initial value if server pre-filled cells or hidden field
      const initialFromCells = getValue();
      if (initialFromCells) {
        syncHidden(initialFromCells, false);
      } else if (hidden?.value) {
        const cleanInit = sanitize(hidden.value).slice(0, cells.length);
        cells.forEach((cell, i) => {
          const ch = cleanInit[i] || '';
          cell.value = ch;
          cell.defaultValue = ch;
        });
        syncHidden(cleanInit, false);
      }

      let composing = false;
      const handleCellInput = (cell, index) => {
        if (cell.disabled || cell.readOnly) return;
        const clean = sanitize(cell.value);
        if (clean.length > 1) {
          fillFrom(clean, index, { triggerComplete: true, moveFocus: true });
          return;
        }
        cell.value = clean;
        clearState();
        const { value, complete } = emitChange(true);
        if (clean && index < cells.length - 1) {
          cells[index + 1]?.focus?.();
        }
        if (clean && complete) {
          emitComplete(value);
        }
      };

      cells.forEach((cell, index) => {
        cell.addEventListener('focus', () => cell.select?.(), sig);
        cell.addEventListener('compositionstart', () => { composing = true; }, sig);
        cell.addEventListener('compositionend', () => {
          composing = false;
          handleCellInput(cell, index);
        }, sig);
        cell.addEventListener('input', (e) => {
          if (composing || e?.isComposing) return;
          handleCellInput(cell, index);
        }, sig);

        cell.addEventListener('keydown', (e) => {
          if (cell.disabled || cell.readOnly || composing || e.isComposing) return;
          if (e.key === 'Backspace') {
            clearState();
            if (cell.value) {
              cell.value = '';
              emitChange(true);
              e.preventDefault();
            } else if (index > 0) {
              const prev = cells[index - 1];
              if (!prev.disabled && !prev.readOnly) {
                prev.value = '';
                prev.focus?.();
                emitChange(true);
              }
              e.preventDefault();
            }
          } else if (e.key === 'ArrowLeft' && index > 0) {
            e.preventDefault();
            cells[index - 1]?.focus?.();
          } else if (e.key === 'ArrowRight' && index < cells.length - 1) {
            e.preventDefault();
            cells[index + 1]?.focus?.();
          } else if (e.key === 'Home') {
            e.preventDefault();
            cells[0]?.focus?.();
          } else if (e.key === 'End') {
            e.preventDefault();
            cells[cells.length - 1]?.focus?.();
          }
        }, sig);

        cell.addEventListener('paste', (e) => {
          if (cell.disabled || cell.readOnly) return;
          e.preventDefault?.();
          const raw = e.clipboardData?.getData?.('text') || '';
          fillFrom(raw, index, { triggerComplete: true, moveFocus: true });
        }, sig);
      });

      root.addEventListener('animationend', () => {
        root.classList.remove('is-shaking');
      }, sig);

      const form = root.closest?.('form');
      if (form) {
        form.addEventListener('reset', () => {
          const syncReset = () => {
            if (ctrl.signal.aborted) return;
            clearState();
            const resetVal = getValue();
            syncHidden(resetVal, false);
            root.dispatchEvent(new CustomEvent('kiln:otp-change', {
              bubbles: true,
              detail: { value: resetVal, complete: resetVal.length === cells.length },
            }));
          };
          if (typeof queueMicrotask === 'function') queueMicrotask(syncReset);
          else setTimeout(syncReset, 0);
        }, sig);
      }
    }

    registerCleanup((scope) => {
      [boundNumbers, boundSliders, boundOtps].forEach((map) => {
        for (const [el, ctrl] of [...map.entries()]) {
          if (!el.isConnected || (scope && scope.contains?.(el))) {
            ctrl.abort();
            map.delete(el);
          }
        }
      });
    });

    registerModule((scope) => {
      queryAllWithSelf(scope, '[data-kiln-number]').forEach(initNumber);
      queryAllWithSelf(scope, '[data-kiln-slider]').forEach(initSlider);
      queryAllWithSelf(scope, '[data-kiln-otp]').forEach(initOtp);
    });
  })();
  /* === 16b-tree.js === */
  /* Accessible Tree View & Checkable Permission/Category Tree Controller */
  (() => {
    const boundTrees = new Map();
    const runningAnims = new WeakMap();

    function directChildByClass(el, cls) {
      if (!el || !el.children) return null;
      for (let i = 0; i < el.children.length; i += 1) {
        const child = el.children[i];
        if (child.classList?.contains(cls)) return child;
      }
      return null;
    }

    function getDirectItems(container) {
      const out = [];
      if (!container || !container.children) return out;
      for (let i = 0; i < container.children.length; i += 1) {
        const child = container.children[i];
        if (child.classList?.contains('kiln-tree__item')) out.push(child);
      }
      return out;
    }

    function getRow(item) {
      return directChildByClass(item, 'kiln-tree__row');
    }

    function getGroup(item) {
      return directChildByClass(item, 'kiln-tree__group');
    }

    function isBranch(item) {
      return Boolean(getGroup(item));
    }

    function isDisabled(item) {
      return item?.getAttribute('aria-disabled') === 'true';
    }

    function isExpanded(item) {
      return item?.getAttribute('aria-expanded') === 'true' && !item.classList.contains('is-closing');
    }

    function getItemCheckbox(item) {
      const row = getRow(item);
      if (!row) return null;
      return row.querySelector('input[type="checkbox"].kiln-tree__check, input[type="checkbox"]');
    }

    function getItemValue(item) {
      const dataVal = item?.getAttribute('data-value');
      if (dataVal !== null && dataVal !== '') return dataVal;
      const cb = getItemCheckbox(item);
      if (cb) {
        const attrVal = cb.getAttribute('value');
        if (attrVal !== null && attrVal !== '') return attrVal;
        if (cb.value) return cb.value;
      }
      return '';
    }

    function collectAllItems(container, out = []) {
      for (const item of getDirectItems(container)) {
        out.push(item);
        const group = getGroup(item);
        if (group) collectAllItems(group, out);
      }
      return out;
    }

    function collectVisibleItems(container, out = []) {
      for (const item of getDirectItems(container)) {
        if (item.hidden) continue;
        out.push(item);
        const group = getGroup(item);
        if (group && isExpanded(item) && !group.hidden) {
          collectVisibleItems(group, out);
        }
      }
      return out;
    }

    function getParentItem(item, tree) {
      let cur = item?.parentNode;
      while (cur && cur !== tree) {
        if (cur.classList?.contains('kiln-tree__item')) return cur;
        cur = cur.parentNode;
      }
      return null;
    }

    function getChildCheckboxes(group) {
      const out = [];
      for (const childItem of getDirectItems(group)) {
        const cb = getItemCheckbox(childItem);
        if (cb) {
          out.push(cb);
        } else {
          const sub = getGroup(childItem);
          if (sub) out.push(...getChildCheckboxes(sub));
        }
      }
      return out;
    }

    function getDescendantCheckboxes(group, out = []) {
      for (const childItem of getDirectItems(group)) {
        const cb = getItemCheckbox(childItem);
        if (cb) out.push(cb);
        const sub = getGroup(childItem);
        if (sub) getDescendantCheckboxes(sub, out);
      }
      return out;
    }

    function syncAriaChecked(item, cb) {
      if (!cb) return;
      if (cb.indeterminate) item.setAttribute('aria-checked', 'mixed');
      else item.setAttribute('aria-checked', cb.checked ? 'true' : 'false');
    }

    function shouldCascade(tree) {
      return tree.getAttribute('data-kiln-tree-cascade') !== 'false';
    }

    function syncBranchFromChildren(item, cascade) {
      const group = getGroup(item);
      if (group) {
        for (const child of getDirectItems(group)) {
          syncBranchFromChildren(child, cascade);
        }
      }
      const cb = getItemCheckbox(item);
      if (!cb) return;
      if (cascade && group) {
        const childCbs = getChildCheckboxes(group);
        if (childCbs.length > 0) {
          let checkedCount = 0;
          let indeterminateCount = 0;
          for (const c of childCbs) {
            if (c.indeterminate) indeterminateCount += 1;
            else if (c.checked) checkedCount += 1;
          }
          const allChecked = checkedCount === childCbs.length;
          const someChecked = checkedCount > 0 || indeterminateCount > 0;
          cb.checked = allChecked;
          cb.indeterminate = someChecked && !allChecked;
        }
      }
      syncAriaChecked(item, cb);
    }

    function syncTreeCheckStates(tree) {
      const cascade = shouldCascade(tree);
      for (const item of getDirectItems(tree)) {
        syncBranchFromChildren(item, cascade);
      }
    }

    function syncAncestorsFrom(item, tree) {
      const cascade = shouldCascade(tree);
      let cur = item;
      while (cur) {
        const cb = getItemCheckbox(cur);
        const group = getGroup(cur);
        if (cb) {
          if (cascade && group) {
            const childCbs = getChildCheckboxes(group);
            if (childCbs.length > 0) {
              let checkedCount = 0;
              let indeterminateCount = 0;
              for (const c of childCbs) {
                if (c.indeterminate) indeterminateCount += 1;
                else if (c.checked) checkedCount += 1;
              }
              const allChecked = checkedCount === childCbs.length;
              const someChecked = checkedCount > 0 || indeterminateCount > 0;
              cb.checked = allChecked;
              cb.indeterminate = someChecked && !allChecked;
            }
          }
          syncAriaChecked(cur, cb);
        }
        cur = getParentItem(cur, tree);
      }
    }

    function collectCheckedValues(tree) {
      const checkedValues = [];
      const leafValues = [];
      for (const item of collectAllItems(tree)) {
        const cb = getItemCheckbox(item);
        if (cb && cb.checked && !cb.indeterminate) {
          const val = getItemValue(item);
          checkedValues.push(val);
          const group = getGroup(item);
          if (!group || getDirectItems(group).length === 0) {
            leafValues.push(val);
          }
        }
      }
      return { checkedValues, leafValues };
    }

    function emitChange(tree, target) {
      const { checkedValues, leafValues } = collectCheckedValues(tree);
      tree.dispatchEvent(new CustomEvent('kiln:tree-change', {
        bubbles: true,
        detail: { checkedValues, leafValues, target },
      }));
    }

    function setRovingTabindex(tree, activeItem) {
      for (const item of collectAllItems(tree)) {
        item.setAttribute('tabindex', item === activeItem ? '0' : '-1');
      }
    }

    function focusItem(tree, item) {
      if (!item) return;
      setRovingTabindex(tree, item);
      item.focus?.();
    }

    function cancelGroupAnim(group) {
      const anim = runningAnims.get(group);
      if (anim) {
        anim.cancel();
        runningAnims.delete(group);
      }
    }

    function initTree(tree) {
      if (boundTrees.has(tree)) return;
      const ctrl = new AbortController();
      const sig = { signal: ctrl.signal };
      const trackedGroups = new Set();

      boundTrees.set(tree, {
        abort() {
          ctrl.abort();
          for (const g of trackedGroups) {
            cancelGroupAnim(g);
            g.style.overflow = '';
          }
          trackedGroups.clear();
        },
      });

      if (!tree.hasAttribute('role')) tree.setAttribute('role', 'tree');
      if (tree.hasAttribute('data-kiln-tree-checkable') && !tree.hasAttribute('aria-multiselectable')) {
        tree.setAttribute('aria-multiselectable', 'true');
      }
      const isSelectable = tree.hasAttribute('data-kiln-tree-selectable');

      // Normalize initial ARIA roles, expand/collapse visibility, and toggle tabindex
      const items = collectAllItems(tree);
      let initialSelected = null;
      for (const item of items) {
        if (!item.hasAttribute('role')) item.setAttribute('role', 'treeitem');
        const row = getRow(item);
        const toggle = row ? directChildByClass(row, 'kiln-tree__toggle') : null;
        if (toggle && !toggle.hasAttribute('tabindex')) {
          toggle.setAttribute('tabindex', '-1');
        }
        const group = getGroup(item);
        if (group) {
          if (!group.hasAttribute('role')) group.setAttribute('role', 'group');
          const expandedAttr = item.getAttribute('aria-expanded');
          if (expandedAttr === 'true') {
            group.hidden = false;
          } else if (expandedAttr === 'false') {
            group.hidden = true;
          } else {
            const open = !group.hidden;
            item.setAttribute('aria-expanded', open ? 'true' : 'false');
          }
        }
        if (isSelectable) {
          const selected = item.classList.contains('is-selected') || item.getAttribute('aria-selected') === 'true';
          if (selected && !initialSelected) {
            initialSelected = item;
            item.classList.add('is-selected');
            item.setAttribute('aria-selected', 'true');
          } else {
            item.classList.remove('is-selected');
            item.setAttribute('aria-selected', 'false');
          }
        }
      }

      // Initial tri-state sync for checkable trees
      syncTreeCheckStates(tree);

      // Initialize roving tabindex on first visible active item
      const initialVisible = collectVisibleItems(tree);
      const activeInitial = (initialSelected && initialVisible.includes(initialSelected))
        ? initialSelected
        : (initialVisible.find((el) => el.getAttribute('tabindex') === '0') || initialVisible[0] || null);
      if (activeInitial) setRovingTabindex(tree, activeInitial);

      const setExpanded = (item, expand, { animate = true, emit = true } = {}) => {
        const group = getGroup(item);
        if (!group || isDisabled(item)) return false;
        const targetState = Boolean(expand);
        const currentlyExpanded = isExpanded(item);
        if (targetState === currentlyExpanded) return false;

        cancelGroupAnim(group);
        trackedGroups.add(group);
        item.setAttribute('aria-expanded', targetState ? 'true' : 'false');

        if (!animate || reducedMotion() || typeof group.animate !== 'function') {
          item.classList.remove('is-closing');
          group.hidden = !targetState;
        } else if (targetState) {
          item.classList.remove('is-closing');
          group.hidden = false;
          const fullHeight = group.getBoundingClientRect().height;
          if (fullHeight > 0) {
            group.style.overflow = 'hidden';
            const anim = group.animate(
              [
                { height: '0px', opacity: 0 },
                { height: `${fullHeight}px`, opacity: 1 },
              ],
              { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
            );
            runningAnims.set(group, anim);
            const clean = () => {
              group.style.overflow = '';
              if (runningAnims.get(group) === anim) runningAnims.delete(group);
            };
            anim.onfinish = clean;
            anim.oncancel = clean;
          }
        } else {
          const startHeight = group.getBoundingClientRect().height;
          if (startHeight <= 0) {
            item.classList.remove('is-closing');
            group.hidden = true;
          } else {
            item.classList.add('is-closing');
            group.style.overflow = 'hidden';
            const anim = group.animate(
              [
                { height: `${startHeight}px`, opacity: 1 },
                { height: '0px', opacity: 0 },
              ],
              { duration: 170, easing: 'cubic-bezier(0.4, 0, 1, 1)' }
            );
            runningAnims.set(group, anim);
            anim.onfinish = () => {
              group.style.overflow = '';
              if (runningAnims.get(group) === anim) runningAnims.delete(group);
              group.hidden = true;
              item.classList.remove('is-closing');
            };
            anim.oncancel = () => {
              group.style.overflow = '';
              if (runningAnims.get(group) === anim) runningAnims.delete(group);
              item.classList.remove('is-closing');
            };
          }
        }

        // If collapsing hid the current roving tab stop, move tabindex="0" to the collapsed branch
        if (!targetState) {
          const activeInHidden = collectAllItems(group).some((el) => el.getAttribute('tabindex') === '0');
          if (activeInHidden) setRovingTabindex(tree, item);
        }

        if (emit) {
          tree.dispatchEvent(new CustomEvent('kiln:tree-toggle', {
            bubbles: true,
            detail: { item, value: getItemValue(item), expanded: targetState },
          }));
        }
        return true;
      };

      const selectItem = (item, { emit = true } = {}) => {
        if (!item || isDisabled(item)) return;
        for (const el of collectAllItems(tree)) {
          const active = el === item;
          el.classList.toggle('is-selected', active);
          el.setAttribute('aria-selected', active ? 'true' : 'false');
        }
        setRovingTabindex(tree, item);
        if (emit) {
          tree.dispatchEvent(new CustomEvent('kiln:tree-select', {
            bubbles: true,
            detail: { item, value: getItemValue(item) },
          }));
        }
      };

      const handleCheckboxChange = (cb, item) => {
        if (isDisabled(item)) return;
        cb.indeterminate = false;
        if (shouldCascade(tree)) {
          const group = getGroup(item);
          if (group) {
            for (const childCb of getDescendantCheckboxes(group)) {
              if (!childCb.disabled) {
                childCb.checked = cb.checked;
                childCb.indeterminate = false;
              }
            }
            // Re-sync sub-branches in case any disabled descendants remained fixed
            for (const child of getDirectItems(group)) {
              syncBranchFromChildren(child, true);
            }
          }
        }
        syncAncestorsFrom(item, tree);
        emitChange(tree, cb);
      };

      // Click delegation (toggle button, branch row, selectable node)
      tree.addEventListener('click', (event) => {
        if (event.defaultPrevented || !(event.target instanceof Element)) return;
        const item = event.target.closest('.kiln-tree__item');
        if (!item || item.closest('[data-kiln-tree]') !== tree) return;
        const row = getRow(item);
        if (!row || !row.contains(event.target)) return;

        const toggle = event.target.closest('.kiln-tree__toggle');
        if (toggle && row.contains(toggle)) {
          if (isDisabled(item)) return;
          setRovingTabindex(tree, item);
          setExpanded(item, !isExpanded(item));
          return;
        }

        if (isDisabled(item)) return;

        // Never hijack checkbox, label, or arbitrary nested interactive controls
        const checkbox = getItemCheckbox(item);
        if (checkbox && (event.target === checkbox || event.target.closest('label')?.contains(checkbox))) {
          setRovingTabindex(tree, item);
          return;
        }

        const nodeTrigger = event.target.closest('.kiln-tree__node');
        if (nodeTrigger && row.contains(nodeTrigger)) {
          setRovingTabindex(tree, item);
          if (tree.hasAttribute('data-kiln-tree-selectable')) {
            selectItem(item);
          } else if (isBranch(item) && nodeTrigger.tagName !== 'A') {
            setExpanded(item, !isExpanded(item));
          }
          return;
        }

        const interactive = event.target.closest('a, button, input, select, textarea, label');
        if (interactive && row.contains(interactive)) return;

        setRovingTabindex(tree, item);
        if (tree.hasAttribute('data-kiln-tree-selectable')) {
          selectItem(item);
        } else if (isBranch(item)) {
          setExpanded(item, !isExpanded(item));
        }
      }, sig);

      // Checkbox change delegation (mouse click, label click, or Space toggle)
      tree.addEventListener('change', (event) => {
        if (!(event.target instanceof Element)) return;
        if (event.target.tagName !== 'INPUT' || event.target.type !== 'checkbox') return;
        const item = event.target.closest('.kiln-tree__item');
        if (!item || item.closest('[data-kiln-tree]') !== tree) return;
        if (getItemCheckbox(item) !== event.target) return;
        handleCheckboxChange(event.target, item);
      }, sig);

      // Sync roving tabindex on focusin
      tree.addEventListener('focusin', (event) => {
        if (!(event.target instanceof Element)) return;
        const item = event.target.closest('.kiln-tree__item');
        if (!item || item.closest('[data-kiln-tree]') !== tree) return;
        setRovingTabindex(tree, item);
      }, sig);

      // WAI-ARIA Tree keyboard navigation
      tree.addEventListener('keydown', (event) => {
        if (!(event.target instanceof Element)) return;
        const tag = event.target.tagName;
        if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && event.target.type !== 'checkbox')) {
          return;
        }
        const item = event.target.closest('.kiln-tree__item');
        if (!item || item.closest('[data-kiln-tree]') !== tree) return;

        const key = event.key;
        if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
          const visible = collectVisibleItems(tree);
          if (!visible.length) return;
          const idx = visible.indexOf(item);
          if (key === 'ArrowDown') {
            event.preventDefault();
            if (idx >= 0 && idx < visible.length - 1) focusItem(tree, visible[idx + 1]);
          } else if (key === 'ArrowUp') {
            event.preventDefault();
            if (idx > 0) focusItem(tree, visible[idx - 1]);
          } else if (key === 'Home') {
            event.preventDefault();
            focusItem(tree, visible[0]);
          } else if (key === 'End') {
            event.preventDefault();
            focusItem(tree, visible[visible.length - 1]);
          }
          return;
        }

        if (key === 'ArrowRight') {
          event.preventDefault();
          if (isBranch(item) && !isDisabled(item)) {
            if (!isExpanded(item)) {
              setExpanded(item, true);
            } else {
              const firstChild = getDirectItems(getGroup(item)).find((el) => !el.hidden);
              if (firstChild) focusItem(tree, firstChild);
            }
          }
          return;
        }

        if (key === 'ArrowLeft') {
          event.preventDefault();
          if (isBranch(item) && isExpanded(item) && !isDisabled(item)) {
            setExpanded(item, false);
          } else {
            const parent = getParentItem(item, tree);
            if (parent) focusItem(tree, parent);
          }
          return;
        }

        if (key === ' ' || key === 'Spacebar') {
          if (isDisabled(item)) return;
          const cb = getItemCheckbox(item);
          if (cb && event.target === cb) return;
          if (cb && !cb.disabled) {
            event.preventDefault();
            cb.checked = !cb.checked;
            cb.indeterminate = false;
            cb.dispatchEvent(new Event('change', { bubbles: true }));
          } else if (tree.hasAttribute('data-kiln-tree-selectable')) {
            event.preventDefault();
            selectItem(item);
          }
          return;
        }

        if (key === 'Enter') {
          if (isDisabled(item)) return;
          if (event.target !== item) return;
          if (tree.hasAttribute('data-kiln-tree-selectable')) {
            event.preventDefault();
            selectItem(item);
          } else if (isBranch(item)) {
            event.preventDefault();
            setExpanded(item, !isExpanded(item));
          } else {
            const row = getRow(item);
            const node = row?.querySelector('a.kiln-tree__node, button.kiln-tree__node');
            if (node) {
              event.preventDefault();
              node.click?.();
            }
          }
        }
      }, sig);

      // Re-sync tri-state cleanly when enclosing form resets
      const form = tree.closest?.('form');
      if (form) {
        form.addEventListener('reset', (event) => {
          const syncReset = () => {
            if (ctrl.signal.aborted || event.defaultPrevented) return;
            let hasCheckbox = false;
            for (const item of collectAllItems(tree)) {
              const cb = getItemCheckbox(item);
              if (cb) {
                hasCheckbox = true;
                cb.indeterminate = false;
              }
            }
            if (hasCheckbox) {
              syncTreeCheckStates(tree);
              emitChange(tree, form);
            }
          };
          if (typeof queueMicrotask === 'function') queueMicrotask(syncReset);
          else window.setTimeout(syncReset, 0);
        }, sig);
      }
    }

    registerCleanup((scope) => {
      for (const [el, entry] of [...boundTrees.entries()]) {
        if (!el.isConnected || (scope && (el === scope || scope.contains?.(el)))) {
          entry.abort();
          boundTrees.delete(el);
        }
      }
    });

    registerModule((scope) => {
      queryAllWithSelf(scope, '[data-kiln-tree]').forEach(initTree);
    });
  })();
  /* === 17-ai-stage.js === */
  /* OKLab WebGL2 AI Build Stage API (with CSS fallback & lifecycle cleanup) */
  const aiStageApi = (() => {
    const activeStages = new Map();

    const AURORA_RAW = [
      [255, 201, 21],
      [126, 196, 255],
      [180, 40, 230],
      [235, 100, 160],
      [255, 176, 122],
      [154, 160, 255],
      [127, 217, 238],
    ];

    const BRAND_FALLBACK_RAW = [
      [59, 91, 219],
      [72, 118, 224],
      [34, 139, 230],
      [92, 134, 235],
      [56, 168, 232],
      [66, 99, 214],
      [138, 174, 240],
    ];

    const VS_SRC = '#version 300 es\n' +
      'in vec2 a_pos;\n' +
      'void main(){gl_Position=vec4(a_pos,0.0,1.0);}';

    const FS_SRC = '#version 300 es\n' +
      'precision highp float;\n' +
      'uniform vec2 uSize;\n' +
      'uniform float uTime;\n' +
      'uniform int uMode;\n' +
      'uniform int uLight;\n' +
      'uniform float uFin;\n' +
      'uniform vec3 uPal[7];\n' +
      'uniform vec3 uAhead;\n' +
      'uniform vec3 uBehind;\n' +
      'out vec4 outColor;\n' +
      'const float PI = 3.14159265;\n' +
      'float hash21(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}\n' +
      'float vnoise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash21(i),hash21(i+vec2(1.0,0.0)),f.x),mix(hash21(i+vec2(0.0,1.0)),hash21(i+vec2(1.0,1.0)),f.x),f.y);}\n' +
      'float fbm(vec2 p){float v=0.0,a=0.54;mat2 rot=mat2(0.8,0.6,-0.6,0.8);for(int i=0;i<4;i++){v+=a*vnoise(p);p=rot*p*2.02+vec2(1.9,7.4);a*=0.48;}return v;}\n' +
      'float dither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))))-0.5;}\n' +
      'vec3 paletteAt(float u){float x=fract(u)*7.0;int i=min(int(x),6);int j=(i+1==7)?0:(i+1);float m=fract(x);m=m*m*(3.0-2.0*m);return mix(uPal[i],uPal[j],m);}\n' +
      'vec3 oklabToSRGB(vec3 c){float l=c.x+0.3963377774*c.y+0.2158037573*c.z;float m=c.x-0.1055613458*c.y-0.0638541728*c.z;float s=c.x-0.0894841775*c.y-1.2914855480*c.z;l=l*l*l;m=m*m*m;s=s*s*s;vec3 lin=clamp(vec3(4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.7034186147*m+1.7076147010*s),0.0,1.0);return mix(12.92*lin,1.055*pow(lin,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),lin));}\n' +
      'float irregularRim(float theta,float time){\n' +
      '  float t=0.08;\n' +
      '  float c0[8]=float[8](0.2,0.95,1.85,2.75,3.6,4.35,5.15,5.9);\n' +
      '  float sp[8]=float[8](0.19,-0.27,0.31,-0.15,0.23,-0.34,0.17,-0.22);\n' +
      '  float wd[8]=float[8](0.58,0.32,0.76,0.36,0.64,0.29,0.72,0.44);\n' +
      '  float wt[8]=float[8](1.35,0.78,1.65,0.65,1.25,0.92,1.50,0.85);\n' +
      '  for(int i=0;i<8;i++){float pos=mod(c0[i]+time*sp[i],2.0*PI);float d=theta-pos;d-=2.0*PI*floor(d/(2.0*PI)+0.5);float k=d/wd[i];t+=wt[i]*exp(-k*k);}\n' +
      '  return clamp(t*0.58,0.08,2.6);\n' +
      '}\n' +
      'float waveField(vec2 p,float radius,float time){\n' +
      '  float ox=uSize.x*(0.5+0.16*sin(time*0.43)+0.07*cos(time*0.79));\n' +
      '  float oy=uSize.y*(1.08+0.05*sin(time*0.37));\n' +
      '  vec2 raw=p-vec2(ox,oy);\n' +
      '  float squash=0.76+0.12*sin(time*0.31);\n' +
      '  vec2 v=vec2(raw.x*squash,raw.y);\n' +
      '  float l=length(v);float a=atan(v.y,v.x);\n' +
      '  float bend=0.48*sin(2.0*a+time*0.95)+0.32*sin(3.0*a-time*1.38+1.4)+0.20*cos(5.0*a+time*0.72);\n' +
      '  float warp=(fbm(p*0.0046+vec2(time*0.15,-time*0.21))-0.5)*76.0;\n' +
      '  return (l-radius)+28.0*bend+warp;\n' +
      '}\n' +
      'void main(){\n' +
      '  if(uMode==0){outColor=vec4(0.0);return;}\n' +
      '  vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);\n' +
      '  vec2 c=p-uSize*0.5;\n' +
      '  float dx=max(uSize.x*0.5-abs(c.x),0.0);\n' +
      '  float dy=max(uSize.y*0.5-abs(c.y),0.0);\n' +
      '  float inset=min(dx,dy);\n' +
      '  float theta=mod(atan(c.y/max(uSize.y,1.0),c.x/max(uSize.x,1.0))+2.0*PI,2.0*PI);\n' +
      '  float maxR=length(uSize)*1.14;\n' +
      '  float turb=fbm(p*0.0052+vec2(-uTime*0.14,uTime*0.16));\n' +
      '  float cloud=fbm(p*0.0028+vec2(uTime*0.08,-uTime*0.06));\n' +
      '  float radius=0.0;float bandStrength=0.0;float rimStrength=0.0;\n' +
      '  if(uMode==1){\n' +
      '    float cyc=fract(uTime*0.26);\n' +
      '    radius=pow(cyc,0.86)*maxR;\n' +
      '    bandStrength=0.64*sin(cyc*PI);\n' +
      '    rimStrength=0.72;\n' +
      '  }else{\n' +
      '    float f=clamp(uFin,0.0,1.0);\n' +
      '    if(f<0.18){float s=sin((f/0.18)*PI);radius=-22.0*s;bandStrength=0.45*s;rimStrength=0.80+0.12*s;}\n' +
      '    else{float k=(f-0.18)/0.82;radius=pow(k,0.78)*maxR*1.22;bandStrength=1.02*sin(k*PI);rimStrength=0.85*(1.0-smoothstep(0.35,1.0,k));}\n' +
      '  }\n' +
      '  float d=waveField(p,radius,uTime);\n' +
      '  float lead=92.0+58.0*turb;float tail=175.0+150.0*turb;float bandA=0.0;\n' +
      '  if(d<lead){\n' +
      '    if(d>=0.0){float k=1.0-d/lead;bandA=k*k*k*(k*(k*6.0-15.0)+10.0);}\n' +
      '    else{bandA=pow(1.0-clamp(-d/tail,0.0,1.0),2.15);}\n' +
      '    bandA*=bandStrength*mix(0.46,1.02,exp(-inset/150.0));\n' +
      '  }\n' +
      '  float thick=irregularRim(theta,uTime);\n' +
      '  float spreadX=(uSize.x*0.14+36.0)*(0.75+0.45*thick);\n' +
      '  float spreadY=(uSize.y*0.24+32.0)*(0.75+0.45*thick);\n' +
      '  float edgeX=exp(-pow(dx/spreadX,2.0));\n' +
      '  float edgeY=exp(-pow(dy/spreadY,2.0));\n' +
      '  float rimA=(1.0-(1.0-edgeX)*(1.0-edgeY))*rimStrength*(0.55+0.45*turb);\n' +
      '  float ambientA=(0.18+0.14*cloud)*rimStrength;\n' +
      '  float sparkA=0.0;\n' +
      '  for(int L=0;L<3;L++){\n' +
      '    float cell=L==0?26.0:(L==1?42.0:58.0);\n' +
      '    vec2 sp=p+vec2(sin(uTime*0.22+float(L)*2.1)*12.0,-uTime*(9.0+float(L)*5.0));\n' +
      '    vec2 gid=floor(sp/cell);vec2 gv=fract(sp/cell)-0.5;\n' +
      '    float r1=hash21(gid+float(L)*31.7);float r2=hash21(gid*1.43+11.3);\n' +
      '    vec2 off=(vec2(r1,r2)-0.5)*0.78;\n' +
      '    float tw=pow(0.5+0.5*sin(uTime*(1.8+r1*4.0)+r2*55.0),2.4);\n' +
      '    float radDot=L==0?0.062:(L==1?0.048:0.038);\n' +
      '    float m=step(0.76,r1)*smoothstep(radDot,0.008,length(gv-off));\n' +
      '    sparkA+=m*tw*clamp(bandA*0.95+rimA*0.65,0.0,1.0);\n' +
      '  }\n' +
      '  float a=1.0-(1.0-bandA)*(1.0-rimA)*(1.0-ambientA);\n' +
      '  float total=clamp(a+sparkA*0.55,0.0,1.0);\n' +
      '  if(total<=0.001){outColor=vec4(0.0);return;}\n' +
      '  vec2 uv=c/max(uSize,vec2(1.0));\n' +
      '  float flow=0.48+uv.x*0.56-uv.y*0.36+turb*0.46+cloud*0.32+uTime*0.10+d*0.0010;\n' +
      '  vec3 lab=paletteAt(flow);\n' +
      '  lab=mix(lab,uAhead,0.48*exp(-pow((d-28.0)/54.0,2.0)));\n' +
      '  lab=mix(lab,uBehind,0.48*exp(-pow((d+86.0)/82.0,2.0)));\n' +
      '  lab.yz*=1.12;\n' +
      '  if(uLight==1){\n' +
      '    lab.x=clamp(mix(lab.x,0.90,0.44),0.72,0.96);\n' +
      '    lab.yz*=0.76;\n' +
      '    lab=mix(lab,vec3(0.99,0.0,0.0),0.40*exp(-pow((d+6.0)/28.0,2.0)));\n' +
      '    vec3 rimLab=paletteAt(0.18+uv.x*0.48+uv.y*0.34+turb*0.30+uTime*0.10+cloud*0.18);\n' +
      '    rimLab.x=clamp(mix(rimLab.x,0.88,0.40),0.68,0.95);\n' +
      '    rimLab.yz*=0.80;\n' +
      '    lab=mix(lab,rimLab,rimA/(rimA+bandA+ambientA+1e-4));\n' +
      '    vec3 rgb=oklabToSRGB(lab);\n' +
      '    float n=dither(gl_FragCoord.xy)*2.0/255.0;\n' +
      '    float over=clamp(total*0.64+n,0.0,0.74);\n' +
      '    outColor=vec4(clamp(rgb+n,0.0,1.0)*over,over);\n' +
      '  }else{\n' +
      '    lab=mix(lab,vec3(0.985,0.0,0.0),0.56*exp(-pow((d+6.0)/28.0,2.0)));\n' +
      '    vec3 rimLab=paletteAt(0.18+uv.x*0.48+uv.y*0.34+turb*0.30+uTime*0.10+cloud*0.18);\n' +
      '    rimLab.yz*=1.04;\n' +
      '    lab=mix(lab,rimLab,rimA/(rimA+bandA+ambientA+1e-4));\n' +
      '    vec3 rgb=oklabToSRGB(lab);\n' +
      '    rgb=mix(rgb,vec3(1.0),clamp(sparkA*0.85,0.0,0.95));\n' +
      '    float n=dither(gl_FragCoord.xy)*2.0/255.0;\n' +
      '    float over=clamp(total*0.86+n,0.0,0.92);\n' +
      '    outColor=vec4(clamp(rgb+n,0.0,1.0)*over,over);\n' +
      '  }\n' +
      '}';

    function isElementNode(node) {
      return Boolean(node && (node.nodeType === 1 || (typeof Element !== 'undefined' && node instanceof Element)));
    }

    function nowMs() {
      if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
        return performance.now();
      }
      return Date.now();
    }

    function srgbToOklab(r, g, b) {
      const toLin = (c) => {
        const n = c / 255;
        return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
      };
      const lr = toLin(r);
      const lg = toLin(g);
      const lb = toLin(b);
      const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
      const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
      const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
      return [
        0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
      ];
    }

    function parseRgbColor(value) {
      const str = String(value || '').trim();
      if (!str) return null;
      const hex = str.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
      if (hex) {
        const raw = hex[1].length === 3
          ? hex[1].split('').map((ch) => ch + ch).join('')
          : hex[1];
        return [
          parseInt(raw.slice(0, 2), 16),
          parseInt(raw.slice(2, 4), 16),
          parseInt(raw.slice(4, 6), 16),
        ];
      }
      const rgb = str.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
      if (rgb) {
        return [
          Math.min(255, Math.max(0, Number(rgb[1]))),
          Math.min(255, Math.max(0, Number(rgb[2]))),
          Math.min(255, Math.max(0, Number(rgb[3]))),
        ];
      }
      return null;
    }

    function toLabArray(raw) {
      return new Float32Array(raw.reduce((acc, c) => acc.concat(srgbToOklab(c[0], c[1], c[2])), []));
    }

    function rotateLab(lab, angleRad, lShift, cScale) {
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);
      return [
        Math.min(0.95, Math.max(0.32, lab[0] + lShift)),
        (lab[1] * cos - lab[2] * sin) * cScale,
        (lab[1] * sin + lab[2] * cos) * cScale,
      ];
    }

    function parseCssColorFallback(str) {
      if (!str || typeof document === 'undefined') return null;
      try {
        const c = document.createElement('canvas');
        if (typeof c.getContext !== 'function') return null;
        c.width = 1;
        c.height = 1;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = 'rgba(0, 0, 0, 0)';
        ctx.fillStyle = str;
        ctx.fillRect(0, 0, 1, 1);
        const data = ctx.getImageData?.(0, 0, 1, 1)?.data;
        if (!data || data[3] === 0) return null;
        return [data[0], data[1], data[2]];
      } catch {
        return null;
      }
    }

    function resolvePalette(mode, container, source) {
      if (mode !== 'brand') {
        return {
          pal: toLabArray(AURORA_RAW),
          ahead: new Float32Array(srgbToOklab(255, 122, 182)),
          behind: new Float32Array(srgbToOklab(90, 190, 255)),
        };
      }
      let primaryRgb = null;
      if (typeof window.getComputedStyle === 'function') {
        const raw = (container && window.getComputedStyle(container).getPropertyValue('--kiln-primary')?.trim())
          || (source && window.getComputedStyle(source).getPropertyValue('--kiln-primary')?.trim())
          || '';
        primaryRgb = parseRgbColor(raw) || parseCssColorFallback(raw);
      }
      if (!primaryRgb) {
        return {
          pal: toLabArray(BRAND_FALLBACK_RAW),
          ahead: new Float32Array(srgbToOklab(56, 168, 232)),
          behind: new Float32Array(srgbToOklab(66, 99, 214)),
        };
      }
      const base = srgbToOklab(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
      const stops = [
        rotateLab(base, -0.36, 0.04, 1.04),
        rotateLab(base, -0.14, 0.08, 1.08),
        rotateLab(base, 0.24, 0.14, 1.12),
        rotateLab(base, 0.08, 0.18, 0.92),
        rotateLab(base, 0.42, 0.16, 1.06),
        rotateLab(base, -0.22, 0.02, 1.1),
        rotateLab(base, 0.18, 0.22, 0.78),
      ];
      return {
        pal: new Float32Array(stops.reduce((acc, c) => acc.concat(c), [])),
        ahead: new Float32Array(rotateLab(base, 0.34, 0.18, 1.1)),
        behind: new Float32Array(rotateLab(base, -0.28, 0.06, 1.08)),
      };
    }

    function createWebGLProgram(canvas, paletteData, isLight) {
      if (!canvas || typeof canvas.getContext !== 'function') return null;
      let gl = null;
      try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true });
      } catch {
        return null;
      }
      if (!gl || gl.isContextLost?.()) return null;

      const releaseGl = () => {
        try {
          if (!gl.isContextLost?.()) gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
        } catch {
          // ignore context-loss release errors
        }
      };

      try {
        const compile = (type, src) => {
          const shader = gl.createShader(type);
          if (!shader) return null;
          gl.shaderSource(shader, src);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            gl.deleteShader(shader);
            return null;
          }
          return shader;
        };

        const vs = compile(gl.VERTEX_SHADER, VS_SRC);
        const fs = compile(gl.FRAGMENT_SHADER, FS_SRC);
        const prog = vs && fs ? gl.createProgram() : null;
        if (!vs || !fs || !prog) {
          if (vs) gl.deleteShader(vs);
          if (fs) gl.deleteShader(fs);
          releaseGl();
          return null;
        }

        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);

        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl.deleteProgram(prog);
          releaseGl();
          return null;
        }

        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'a_pos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        const uSize = gl.getUniformLocation(prog, 'uSize');
        const uTime = gl.getUniformLocation(prog, 'uTime');
        const uMode = gl.getUniformLocation(prog, 'uMode');
        const uLight = gl.getUniformLocation(prog, 'uLight');
        const uFin = gl.getUniformLocation(prog, 'uFin');
        const uPal = gl.getUniformLocation(prog, 'uPal');
        const uAhead = gl.getUniformLocation(prog, 'uAhead');
        const uBehind = gl.getUniformLocation(prog, 'uBehind');

        gl.uniform3fv(uPal, paletteData.pal);
        gl.uniform3fv(uAhead, paletteData.ahead);
        gl.uniform3fv(uBehind, paletteData.behind);
        gl.uniform1i(uLight, isLight ? 1 : 0);

        return { gl, prog, buf, uSize, uTime, uMode, uFin, uPal, uAhead, uBehind };
      } catch {
        releaseGl();
        return null;
      }
    }

    function appendFallbackLayer(overlay) {
      const fb = document.createElement('div');
      fb.className = 'kiln-ai-stage__fallback';
      fb.setAttribute('aria-hidden', 'true');
      overlay.appendChild(fb);
    }

    function mount(container, options = {}) {
      if (!isElementNode(container)) return null;
      const prev = activeStages.get(container);
      if (prev) prev.destroy();

      const opts = options && typeof options === 'object' ? options : {};
      const source = opts.root || sourceRoot(container) || feedbackRoot(null);
      const isLight = opts.theme !== 'dark';
      const isReduced = reducedMotion();
      const showElapsed = opts.elapsed !== false;

      const initialStep = typeof opts.step === 'string' && opts.step.trim()
        ? opts.step.trim()
        : (Array.isArray(opts.steps) && opts.steps.length ? String(opts.steps[0]) : t('aiStageDefaultStep', source));
      const initialTitle = typeof opts.title === 'string' && opts.title.trim()
        ? opts.title.trim()
        : t('aiStageDefaultTitle', source);
      const stopText = typeof opts.stopLabel === 'string' && opts.stopLabel.trim()
        ? opts.stopLabel.trim()
        : t('aiStageStopLabel', source);

      const overlay = document.createElement('div');
      const stageClasses = ['kiln-ai-stage', isLight ? 'kiln-ai-stage--light' : 'kiln-ai-stage--dark'];
      if (opts.palette === 'brand') stageClasses.push('is-brand');
      if (isReduced) stageClasses.push('kiln-ai-stage--static');
      overlay.className = stageClasses.join(' ');

      let glState = null;
      let useFallback = Boolean(opts.forceFallback || isReduced);
      let canvas = null;

      if (!useFallback) {
        canvas = document.createElement('canvas');
        canvas.className = 'kiln-ai-stage__canvas';
        canvas.setAttribute('aria-hidden', 'true');
        const paletteData = resolvePalette(opts.palette, container, source);
        glState = createWebGLProgram(canvas, paletteData, isLight);
        if (glState) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault?.();
            fallbackToCss();
          }, { once: true });
          overlay.appendChild(canvas);
        } else {
          useFallback = true;
          canvas = null;
        }
      }

      if (useFallback) {
        appendFallbackLayer(overlay);
      }

      const copy = document.createElement('div');
      copy.className = 'kiln-ai-stage__copy';

      const pill = document.createElement('div');
      pill.className = 'kiln-ai-stage__pill';
      const dot = document.createElement('span');
      dot.className = 'kiln-ai-stage__dot';
      dot.setAttribute('aria-hidden', 'true');
      const stepEl = document.createElement('span');
      stepEl.setAttribute('role', 'status');
      stepEl.setAttribute('aria-live', 'polite');
      stepEl.textContent = initialStep;
      pill.append(dot, stepEl);

      const titleEl = document.createElement('div');
      titleEl.className = 'kiln-ai-stage__title';
      titleEl.textContent = initialTitle;
      copy.append(pill, titleEl);

      let metaEl = null;
      if (showElapsed) {
        metaEl = document.createElement('p');
        metaEl.className = 'kiln-ai-stage__meta';
        metaEl.setAttribute('aria-live', 'off');
        metaEl.textContent = formatI18n(t('aiStageElapsed', source), { seconds: 0 });
        copy.appendChild(metaEl);
      }

      let stopBtn = null;
      if (typeof opts.onStop === 'function') {
        stopBtn = document.createElement('button');
        stopBtn.type = 'button';
        stopBtn.className = 'kiln-ai-stage__stop';
        const icon = document.createElement('span');
        icon.className = 'kiln-ai-stage__stop-icon';
        icon.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.textContent = stopText;
        stopBtn.append(icon, label);
        copy.appendChild(stopBtn);
      }

      overlay.appendChild(copy);

      let savedPosition;
      const computedPos = typeof window.getComputedStyle === 'function'
        ? (window.getComputedStyle(container).position || '')
        : '';
      if (computedPos === 'static') {
        savedPosition = container.style.position || '';
        container.style.position = 'relative';
      }
      const inertSiblings = [];
      Array.from(container.children || []).forEach((child) => {
        if (child && child.nodeType === 1 && typeof child.setAttribute === 'function') {
          inertSiblings.push([child, child.hasAttribute?.('inert') || false]);
          child.setAttribute('inert', '');
        }
      });
      container.appendChild(overlay);

      let maxPillW = 0;
      function lockPillWidth() {
        if (typeof pill.getBoundingClientRect !== 'function') return;
        const w = Math.ceil(pill.getBoundingClientRect().width);
        if (w > maxPillW) {
          maxPillW = w;
          pill.style.minWidth = `${maxPillW}px`;
        }
      }
      lockPillWidth();

      let destroyed = false;
      let state = 'running';
      let stopFired = false;
      let elapsedTimer = null;
      let exitTimer = null;
      let rafId = 0;
      let resizeObserver = null;
      let onMidReveal = null;
      let switched = false;
      let finStart = 0;
      let simTime = 0;
      let lastTime = nowMs();

      function fallbackToCss() {
        if (destroyed) return;
        if (rafId && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        resizeObserver?.disconnect?.();
        resizeObserver = null;
        glState = null;
        useFallback = true;
        if (canvas) {
          canvas.width = 0;
          canvas.height = 0;
          canvas.remove();
          canvas = null;
        }
        if (!overlay.querySelector('.kiln-ai-stage__fallback')) appendFallbackLayer(overlay);
        if (state === 'finishing') {
          if (!switched) {
            switched = true;
            overlay.classList.add('is-revealing');
            if (typeof onMidReveal === 'function') onMidReveal();
          }
          if (exitTimer == null) {
            overlay.classList.add('is-leaving');
            exitTimer = window.setTimeout(destroy, 420);
          }
        }
      }

      function resize() {
        if (!glState || destroyed || !canvas) return;
        if (glState.gl.isContextLost?.()) {
          fallbackToCss();
          return;
        }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = overlay.clientWidth || 720;
        const h = overlay.clientHeight || 420;
        canvas.width = Math.max(1, Math.floor(w * dpr));
        canvas.height = Math.max(1, Math.floor(h * dpr));
        try {
          glState.gl.viewport(0, 0, canvas.width, canvas.height);
          glState.gl.uniform2f(glState.uSize, canvas.width, canvas.height);
        } catch {
          fallbackToCss();
        }
      }

      if (glState) {
        resize();
        if (typeof ResizeObserver === 'function') {
          resizeObserver = new ResizeObserver(resize);
          resizeObserver.observe(overlay);
        }
      }

      if (metaEl && typeof window.setInterval === 'function') {
        const startedAt = nowMs();
        elapsedTimer = window.setInterval(() => {
          if (destroyed || !metaEl) return;
          const seconds = Math.floor((nowMs() - startedAt) / 1000);
          metaEl.textContent = formatI18n(t('aiStageElapsed', source), { seconds });
        }, 500);
      }

      function destroy() {
        if (destroyed) return;
        destroyed = true;
        state = 'destroyed';
        if (elapsedTimer != null && typeof window.clearInterval === 'function') {
          window.clearInterval(elapsedTimer);
          elapsedTimer = null;
        }
        if (exitTimer != null) {
          window.clearTimeout(exitTimer);
          exitTimer = null;
        }
        if (rafId && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        resizeObserver?.disconnect?.();
        resizeObserver = null;
        if (glState) {
          try {
            if (glState.buf) glState.gl.deleteBuffer?.(glState.buf);
            if (glState.prog) glState.gl.deleteProgram?.(glState.prog);
            if (!glState.gl.isContextLost?.()) {
              glState.gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
            }
          } catch {
            // ignore context-lost cleanup errors
          }
          glState = null;
        }
        if (canvas) {
          canvas.width = 0;
          canvas.height = 0;
        }
        overlay.remove();
        inertSiblings.forEach(([node, hadInert]) => {
          if (!hadInert) node.removeAttribute?.('inert');
        });
        if (savedPosition !== undefined) {
          container.style.position = savedPosition;
          savedPosition = undefined;
        }
        if (activeStages.get(container) === entry) {
          activeStages.delete(container);
        }
      }

      function tick(now) {
        if (destroyed) return;
        const cur = typeof now === 'number' ? now : nowMs();
        const dt = Math.min(Math.max(0, (cur - lastTime) / 1000), 0.05);
        lastTime = cur;
        simTime += dt;

        let finP = 0;
        if (state === 'finishing') {
          finP = Math.min((cur - finStart) / 960, 1);
          if (finP < 0.2) {
            overlay.classList.add('is-preparing');
          }
          if (!switched && finP >= 0.44) {
            switched = true;
            overlay.classList.add('is-revealing');
            if (typeof onMidReveal === 'function') onMidReveal();
          }
          if (finP >= 1) {
            destroy();
            return;
          }
        }

        if (glState) {
          if (glState.gl.isContextLost?.()) {
            fallbackToCss();
            return;
          }
          try {
            glState.gl.clearColor(0, 0, 0, 0);
            glState.gl.clear(glState.gl.COLOR_BUFFER_BIT);
            glState.gl.uniform1f(glState.uTime, simTime);
            glState.gl.uniform1i(glState.uMode, state === 'running' ? 1 : 2);
            glState.gl.uniform1f(glState.uFin, finP);
            glState.gl.drawArrays(glState.gl.TRIANGLES, 0, 6);
          } catch {
            fallbackToCss();
            return;
          }
        }

        if (typeof window.requestAnimationFrame === 'function') {
          rafId = window.requestAnimationFrame(tick);
        }
      }

      if (glState && typeof window.requestAnimationFrame === 'function') {
        rafId = window.requestAnimationFrame(tick);
      }

      const ctrl = {
        element: overlay,
        get isFallback() {
          return useFallback;
        },
        setTitle(text) {
          if (!destroyed) titleEl.textContent = String(text ?? '');
        },
        setStep(text) {
          if (!destroyed) {
            stepEl.textContent = String(text ?? '');
            lockPillWidth();
          }
        },
        reveal(cb) {
          if (destroyed || state !== 'running') return;
          state = 'finishing';
          if (stopBtn) stopBtn.disabled = true;
          if (elapsedTimer != null && typeof window.clearInterval === 'function') {
            window.clearInterval(elapsedTimer);
            elapsedTimer = null;
          }
          if (exitTimer != null) {
            window.clearTimeout(exitTimer);
            exitTimer = null;
          }
          if (!glState || typeof window.requestAnimationFrame !== 'function') {
            if (typeof cb === 'function') cb();
            if (isReduced) {
              destroy();
              return;
            }
            overlay.classList.add('is-leaving');
            exitTimer = window.setTimeout(destroy, 420);
            return;
          }
          onMidReveal = typeof cb === 'function' ? cb : null;
          finStart = nowMs();
          switched = false;
        },
        stop() {
          if (destroyed || state !== 'running') return;
          state = 'stopping';
          if (stopBtn) stopBtn.disabled = true;
          if (elapsedTimer != null && typeof window.clearInterval === 'function') {
            window.clearInterval(elapsedTimer);
            elapsedTimer = null;
          }
          if (rafId && typeof window.cancelAnimationFrame === 'function') {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
          if (exitTimer != null) {
            window.clearTimeout(exitTimer);
            exitTimer = null;
          }
          if (isReduced) {
            destroy();
            return;
          }
          overlay.classList.add('is-leaving');
          exitTimer = window.setTimeout(destroy, 320);
        },
        destroy,
      };

      if (stopBtn) {
        stopBtn.addEventListener('click', () => {
          if (destroyed || state !== 'running' || stopFired) return;
          stopFired = true;
          ctrl.stop();
          opts.onStop();
        });
      }

      const refreshPalette = () => {
        if (destroyed || !glState || opts.palette !== 'brand') return;
        try {
          const nextPal = resolvePalette('brand', container, source);
          glState.gl.useProgram?.(glState.prog);
          glState.gl.uniform3fv?.(glState.uPal, nextPal.pal);
          glState.gl.uniform3fv?.(glState.uAhead, nextPal.ahead);
          glState.gl.uniform3fv?.(glState.uBehind, nextPal.behind);
        } catch {
          // ignore GL context teardown errors
        }
      };

      const entry = { container, source, destroy, refreshPalette };
      activeStages.set(container, entry);
      return ctrl;
    }

    registerCleanup((scope) => {
      if (!activeStages.size) return;
      [...activeStages.values()].forEach((entry) => {
        if (scope === null) {
          if (!entry.container?.isConnected || (entry.source && !entry.source.isConnected)) {
            entry.destroy();
          }
          return;
        }
        if (
          scope === entry.container
          || scope === entry.source
          || scope.contains?.(entry.container)
          || (entry.source && scope.contains?.(entry.source))
        ) {
          entry.destroy();
        }
      });
    });

    return {
      mount,
      syncTheme() {
        activeStages.forEach((entry) => entry.refreshPalette?.());
      },
    };
  })();
  /* === 18-ai-stream.js === */
  /* Lightweight AI Streaming Text Renderer (smooth SSE buffer + minimal markdown + cursor state) */
  const aiStreamApi = (() => {
    const activeStreams = new Map();

    function isElementNode(node) {
      return Boolean(node && (node.nodeType === 1 || (typeof Element !== 'undefined' && node instanceof Element)));
    }

    function nowMs() {
      if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
        return performance.now();
      }
      return Date.now();
    }

    function isPrefixHold(str) {
      if (!str) return false;
      return str === '#' || str === '##' || str === '###' || str === '-' || str === '•' || str === '`' || str === '``';
    }

    function flattenReveals(node) {
      if (!node || !node.childNodes) return;
      const kids = [...node.childNodes];
      for (let i = 0; i < kids.length; i += 1) {
        const child = kids[i];
        if (child.nodeType === 1) {
          if (child.tagName === 'SPAN' && child.classList?.contains('kiln-ai-reveal')) {
            const textNode = document.createTextNode(child.textContent || '');
            node.insertBefore(textNode, child);
            child.remove();
          } else {
            flattenReveals(child);
          }
        }
      }
      if (typeof node.normalize === 'function') {
        node.normalize();
      }
    }

    function aiStream(container, options = {}) {
      if (!isElementNode(container)) return null;
      const prev = activeStreams.get(container);
      if (prev) prev.destroy();

      const opts = options && typeof options === 'object' ? options : {};
      const baseSpeed = typeof opts.speed === 'number' && opts.speed > 0 ? opts.speed : 36;
      const cursorMode = opts.cursor === 'bar' ? 'bar' : (opts.cursor === false ? false : 'dot');
      const onComplete = typeof opts.onComplete === 'function' ? opts.onComplete : null;

      container.classList.add('kiln-ai-stream');

      let pending = '';
      let active = false;
      let ended = false;
      let completed = false;
      let destroyed = false;
      let inThinking = false;
      let atLineStart = true;
      let currentBlock = null;
      let currentList = null;
      let inBold = false;
      let boldEl = null;
      let inCode = false;
      let codeEl = null;
      let inFence = false;
      let fenceCodeEl = null;
      let rafId = 0;
      let doneTimer = null;
      let lastTime = nowMs();
      let budget = 0;

      let cursorEl = null;
      if (cursorMode) {
        cursorEl = document.createElement('span');
        cursorEl.className = cursorMode === 'dot' ? 'kiln-ai-cursor kiln-ai-cursor--dot' : 'kiln-ai-cursor';
        cursorEl.setAttribute('aria-hidden', 'true');
      }

      function cancelLoops() {
        if (rafId && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (doneTimer != null) {
          window.clearTimeout(doneTimer);
          doneTimer = null;
        }
      }

      function ensureCursor() {
        if (!cursorEl) return;
        const target = (inCode && codeEl) ? codeEl : ((inBold && boldEl) ? boldEl : currentBlock);
        if (!target) return;
        if (cursorEl.parentNode !== target || target.lastChild !== cursorEl) {
          if (cursorEl.parentNode && cursorEl.parentNode !== target) {
            cursorEl.remove();
          }
          target.appendChild(cursorEl);
        }
      }

      function startBlock(tag) {
        if (tag === 'li') {
          if (!currentList) {
            currentList = document.createElement('ul');
            container.appendChild(currentList);
          }
          const li = document.createElement('li');
          currentList.appendChild(li);
          currentBlock = li;
        } else {
          currentList = null;
          const el = document.createElement(tag);
          container.appendChild(el);
          currentBlock = el;
        }
        inBold = false;
        boldEl = null;
        inCode = false;
        codeEl = null;
        ensureCursor();
      }

      function appendText(text, animate) {
        if (!text) return;
        if (!currentBlock) startBlock('p');
        const target = (inCode && codeEl) ? codeEl : ((inBold && boldEl) ? boldEl : currentBlock);
        const node = animate && !reducedMotion()
          ? (() => {
              const span = document.createElement('span');
              span.className = 'kiln-ai-reveal';
              span.textContent = text;
              return span;
            })()
          : document.createTextNode(text);
        if (cursorEl && cursorEl.parentNode === target) {
          target.insertBefore(node, cursorEl);
        } else {
          target.appendChild(node);
          ensureCursor();
        }
      }

      function finishOutput(immediate = false) {
        if (completed || destroyed) return;
        completed = true;
        active = false;
        cancelLoops();

        const finalizeDom = () => {
          if (destroyed) return;
          cursorEl?.remove();
          flattenReveals(container);
          if (onComplete) onComplete();
        };

        if (!immediate && cursorEl && cursorEl.parentNode && !reducedMotion() && typeof window.setTimeout === 'function') {
          cursorEl.classList.remove('is-streaming');
          cursorEl.classList.add('is-done');
          doneTimer = window.setTimeout(() => {
            doneTimer = null;
            finalizeDom();
          }, 220);
        } else {
          finalizeDom();
        }
      }

      function consumeChunk(maxChars, forceFlush) {
        let emitted = 0;
        const animate = !forceFlush;

        while (pending.length > 0 && (forceFlush || emitted < maxChars)) {
          if (pending[0] === '\r') {
            pending = pending.slice(1);
            continue;
          }
          if (pending[0] === '\n') {
            pending = pending.slice(1);
            if (inFence && fenceCodeEl) {
              fenceCodeEl.appendChild(document.createTextNode('\n'));
            } else {
              currentBlock = null;
              inBold = false;
              boldEl = null;
              inCode = false;
              codeEl = null;
            }
            atLineStart = true;
            continue;
          }

          if (atLineStart) {
            if (!forceFlush && !ended && (isPrefixHold(pending) || (pending.startsWith('```') && !pending.includes('\n')))) {
              break;
            }
            if (pending.startsWith('```')) {
              const nl = pending.indexOf('\n');
              if (nl === -1) {
                if (!forceFlush && !ended) break;
                pending = '';
              } else {
                pending = pending.slice(nl + 1);
              }
              if (!inFence) {
                inFence = true;
                currentList = null;
                inBold = false;
                boldEl = null;
                inCode = false;
                codeEl = null;
                const pre = document.createElement('pre');
                fenceCodeEl = document.createElement('code');
                pre.appendChild(fenceCodeEl);
                currentBlock = pre;
                container.appendChild(pre);
                ensureCursor();
              } else {
                inFence = false;
                fenceCodeEl = null;
                currentBlock = null;
              }
              atLineStart = true;
              continue;
            }
            if (inFence && fenceCodeEl) {
              atLineStart = false;
            } else {
              if (pending.startsWith('### ')) {
                pending = pending.slice(4);
                startBlock('h4');
                atLineStart = false;
                continue;
              }
              if (pending.startsWith('- ') || pending.startsWith('• ')) {
                pending = pending.slice(2);
                startBlock('li');
                atLineStart = false;
                continue;
              }
              startBlock('p');
              atLineStart = false;
            }
          }

          if (inFence && fenceCodeEl) {
            const nlIdx = pending.indexOf('\n');
            const crIdx = pending.indexOf('\r');
            let limit = pending.length;
            if (nlIdx >= 0) limit = Math.min(limit, nlIdx);
            if (crIdx >= 0) limit = Math.min(limit, crIdx);
            const take = forceFlush ? limit : Math.min(limit, Math.max(1, maxChars - emitted));
            const slice = pending.slice(0, take);
            pending = pending.slice(take);
            fenceCodeEl.appendChild(document.createTextNode(slice));
            emitted += slice.length;
            continue;
          }

          if (pending[0] === '`') {
            pending = pending.slice(1);
            if (!currentBlock) startBlock('p');
            if (!inCode) {
              inCode = true;
              codeEl = document.createElement('code');
              const host = (inBold && boldEl) ? boldEl : currentBlock;
              if (cursorEl && cursorEl.parentNode === host) {
                host.insertBefore(codeEl, cursorEl);
              } else {
                host.appendChild(codeEl);
              }
            } else {
              if (codeEl && !(codeEl.textContent || '')) {
                codeEl.remove();
              }
              inCode = false;
              codeEl = null;
            }
            ensureCursor();
            continue;
          }

          if (!inCode && pending[0] === '*') {
            if (pending.length === 1 && !forceFlush && !ended) {
              break;
            }
            if (pending.startsWith('**')) {
              pending = pending.slice(2);
              if (!currentBlock) startBlock('p');
              if (!inBold) {
                inBold = true;
                boldEl = document.createElement('strong');
                if (cursorEl && cursorEl.parentNode === currentBlock) {
                  currentBlock.insertBefore(boldEl, cursorEl);
                } else {
                  currentBlock.appendChild(boldEl);
                }
              } else {
                if (boldEl && !(boldEl.textContent || '')) {
                  boldEl.remove();
                }
                inBold = false;
                boldEl = null;
              }
              ensureCursor();
              continue;
            }
            pending = pending.slice(1);
            appendText('*', animate);
            emitted += 1;
            continue;
          }

          if (forceFlush) {
            let take = 1;
            while (take < pending.length && pending[take] !== '\n' && pending[take] !== '\r' && pending[take] !== '`' && (inCode || pending[take] !== '*')) {
              take += 1;
            }
            const slice = pending.slice(0, take);
            pending = pending.slice(take);
            appendText(slice, false);
            emitted += slice.length;
          } else {
            const remain = Math.max(1, maxChars - emitted);
            let take = Math.min(remain, pending.length >= 60 ? 2 : 1, pending.length);
            for (let i = 0; i < take; i += 1) {
              const ch = pending[i];
              if (ch === '\n' || ch === '\r' || ch === '`' || (!inCode && ch === '*')) {
                take = i;
                break;
              }
            }
            if (take <= 0) {
              const ch = pending[0];
              pending = pending.slice(1);
              appendText(ch, animate);
              emitted += 1;
              continue;
            }
            const slice = pending.slice(0, take);
            pending = pending.slice(take);
            appendText(slice, animate);
            emitted += slice.length;
          }
        }

        if (cursorEl) {
          cursorEl.classList.toggle('is-streaming', emitted > 0);
        }
        return emitted;
      }

      function scheduleLoop() {
        if (destroyed || completed || rafId) return;
        if (reducedMotion() || typeof window.requestAnimationFrame !== 'function') {
          consumeChunk(Infinity, ended);
          if (ended && pending.length === 0) finishOutput();
          return;
        }
        lastTime = nowMs();
        rafId = window.requestAnimationFrame(tick);
      }

      function tick(now) {
        rafId = 0;
        if (destroyed || completed) return;
        const cur = typeof now === 'number' ? now : nowMs();
        const dt = Math.min(Math.max(0.008, (cur - lastTime) / 1000), 0.06);
        lastTime = cur;

        if (pending.length > 0) {
          const rate = Math.min(75, baseSpeed + Math.max(0, pending.length - 40) * 0.8);
          budget += rate * dt;
          const count = Math.floor(budget);
          if (count > 0) {
            const emitted = consumeChunk(count, false);
            budget -= emitted;
            if (emitted === 0) budget = 0;
          }
        } else if (cursorEl) {
          cursorEl.classList.remove('is-streaming');
        }

        const waitingPrefix = !ended && (
          (atLineStart && (isPrefixHold(pending) || (pending.startsWith('```') && !pending.includes('\n'))))
          || (!inCode && !inFence && pending === '*')
        );
        if (pending.length > 0 && !waitingPrefix) {
          rafId = window.requestAnimationFrame(tick);
        } else if (ended && pending.length === 0) {
          finishOutput();
        }
      }

      function clear() {
        if (destroyed) return;
        cancelLoops();
        pending = '';
        active = false;
        ended = false;
        completed = false;
        inThinking = false;
        inFence = false;
        fenceCodeEl = null;
        atLineStart = true;
        currentBlock = null;
        currentList = null;
        inBold = false;
        boldEl = null;
        inCode = false;
        codeEl = null;
        budget = 0;
        if (cursorEl) {
          cursorEl.classList.remove('is-streaming', 'is-done');
        }
        container.replaceChildren();
      }

      function thinking(text) {
        if (destroyed) return ctrl;
        clear();
        active = true;
        inThinking = true;
        const row = document.createElement('p');
        const shimmer = document.createElement('span');
        shimmer.className = 'kiln-ai-shimmer';
        shimmer.textContent = typeof text === 'string' && text.trim() ? text.trim() : t('aiStageDefaultStep', sourceRoot(container));
        row.appendChild(shimmer);
        container.appendChild(row);
        return ctrl;
      }

      function push(chunk) {
        if (destroyed || chunk == null) return ctrl;
        const str = String(chunk);
        if (!str) return ctrl;
        if (inThinking) {
          container.replaceChildren();
          inThinking = false;
          currentBlock = null;
          currentList = null;
          atLineStart = true;
          inBold = false;
          boldEl = null;
          inCode = false;
          codeEl = null;
        }
        if (completed) {
          cancelLoops();
          completed = false;
          ended = false;
          cursorEl?.classList.remove('is-done');
        }
        active = true;
        pending += str;
        scheduleLoop();
        return ctrl;
      }

      function end() {
        if (destroyed) return ctrl;
        ended = true;
        if (inThinking && !pending) {
          container.replaceChildren();
          inThinking = false;
        }
        if (pending.length === 0) {
          finishOutput();
        } else {
          scheduleLoop();
        }
        return ctrl;
      }

      function flush() {
        if (destroyed) return ctrl;
        cancelLoops();
        ended = true;
        if (inThinking && !pending) {
          container.replaceChildren();
          inThinking = false;
        }
        consumeChunk(Infinity, true);
        pending = '';
        finishOutput(true);
        return ctrl;
      }

      function destroy() {
        if (destroyed) return;
        destroyed = true;
        active = false;
        cancelLoops();
        cursorEl?.remove();
        flattenReveals(container);
        if (activeStreams.get(container) === entry) {
          activeStreams.delete(container);
        }
      }

      const ctrl = {
        element: container,
        thinking,
        push,
        end,
        flush,
        clear,
        destroy,
        isStreaming: () => Boolean(active && !completed && !destroyed),
      };

      const entry = { container, source: sourceRoot(container), destroy };
      activeStreams.set(container, entry);

      if (typeof opts.thinking === 'string' && opts.thinking.trim()) {
        thinking(opts.thinking);
      }

      return ctrl;
    }

    registerCleanup((scope) => {
      if (!activeStreams.size) return;
      [...activeStreams.values()].forEach((entry) => {
        if (scope === null) {
          if (!entry.container?.isConnected || (entry.source && !entry.source.isConnected)) {
            entry.destroy();
          }
          return;
        }
        if (
          scope === entry.container
          || scope === entry.source
          || scope.contains?.(entry.container)
          || (entry.source && scope.contains?.(entry.source))
        ) {
          entry.destroy();
        }
      });
    });

    return aiStream;
  })();
  /* === 19-watermark.js === */
  /* Watermark (Canvas tile with SVG fallback + MutationObserver tamper guard) */
  const watermarkApi = (() => {
    const escSvg = (str) => String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    function makeTile(opts) {
      const text = String(opts.text || '').trim();
      const sub = String(opts.sub || '').trim();
      const gap = Math.max(80, Math.min(480, Number(opts.gap) || 180));
      const opacity = Math.max(0.02, Math.min(0.6, Number(opts.opacity) || 0.11));
      const rotate = Number.isFinite(Number(opts.rotate)) ? Number(opts.rotate) : -22;
      const color = opts.color || '#17212b';
      const tileW = gap;
      const tileH = Math.round(gap * 0.72);
      const fontFamily = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';

      if (typeof document !== 'undefined') {
        try {
          const canvas = document.createElement('canvas');
          const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
          if (ctx) {
            const dpr = Math.min(2, Number(window.devicePixelRatio) || 1);
            canvas.width = Math.round(tileW * dpr);
            canvas.height = Math.round(tileH * dpr);
            ctx.scale(dpr, dpr);
            ctx.translate(tileW / 2, tileH / 2);
            ctx.rotate((rotate * Math.PI) / 180);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.globalAlpha = opacity;
            ctx.fillStyle = color;
            ctx.font = `500 13px ${fontFamily}`;
            ctx.fillText(text, 0, sub ? -8 : 0);
            if (sub) {
              ctx.globalAlpha = opacity * 0.85;
              ctx.font = `400 11px ${fontFamily}`;
              ctx.fillText(sub, 0, 10);
            }
            if (typeof canvas.toDataURL === 'function') {
              return { url: canvas.toDataURL('image/png'), width: tileW, height: tileH };
            }
          }
        } catch {
          // fallback to SVG tile below
        }
      }

      const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${tileW}" height="${tileH}" viewBox="0 0 ${tileW} ${tileH}">` +
        `<g transform="translate(${tileW / 2},${tileH / 2}) rotate(${rotate})" text-anchor="middle" fill="${escSvg(color)}" fill-opacity="${opacity}" font-family="sans-serif">` +
        `<text y="${sub ? -4 : 4}" font-size="13" font-weight="500">${escSvg(text)}</text>` +
        (sub ? `<text y="14" font-size="11" fill-opacity="${(opacity * 0.85).toFixed(3)}">${escSvg(sub)}</text>` : '') +
        `</g></svg>`;
      return { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, width: tileW, height: tileH };
    }

    function mount(target, options = {}) {
      const host = typeof target === 'string' ? document.querySelector(target) : target;
      if (!host) return { update() {}, destroy() {} };

      let opts = {
        text: options.text || '',
        sub: options.sub || '',
        opacity: options.opacity ?? 0.11,
        gap: options.gap ?? 180,
        rotate: options.rotate ?? -22,
        color: options.color || '#17212b',
      };

      const computedPos = (typeof window.getComputedStyle === 'function' ? window.getComputedStyle(host)?.position : '') || 'static';
      const addedHostClass = computedPos === 'static' && !host.classList.contains('kiln-watermark-host');
      if (addedHostClass) host.classList.add('kiln-watermark-host');

      let layer = null;
      let destroyed = false;
      let syncing = false;
      let observer = null;

      function buildLayer() {
        const tile = makeTile(opts);
        const el = document.createElement('div');
        el.className = 'kiln-watermark-layer';
        el.setAttribute('aria-hidden', 'true');
        el.style.backgroundImage = `url("${tile.url}")`;
        el.style.backgroundSize = `${tile.width}px ${tile.height}px`;
        return el;
      }

      function applyLayer() {
        if (destroyed || syncing) return;
        syncing = true;
        try {
          if (layer && layer.isConnected && layer.parentNode === host) {
            layer.remove();
          }
          if (opts.text) {
            layer = buildLayer();
            host.appendChild(layer);
          } else {
            layer = null;
          }
        } finally {
          syncing = false;
        }
      }

      function startObserver() {
        if (destroyed || typeof MutationObserver !== 'function') return;
        observer?.disconnect();
        observer = new MutationObserver((mutations) => {
          if (destroyed || syncing || !opts.text) return;
          const tampered = mutations.some((m) => {
            if (m.type === 'childList') {
              return !layer || !layer.isConnected || layer.parentNode !== host;
            }
            if (m.type === 'attributes' && m.target === layer) {
              return true;
            }
            return false;
          });
          if (tampered) applyLayer();
        });
        observer.observe(host, { childList: true, attributes: true, subtree: true, attributeFilter: ['style', 'class', 'hidden'] });
      }

      applyLayer();
      startObserver();

      return {
        update(next = {}) {
          if (destroyed) return;
          opts = { ...opts, ...next };
          applyLayer();
        },
        destroy() {
          if (destroyed) return;
          destroyed = true;
          observer?.disconnect();
          observer = null;
          if (layer && layer.parentNode) layer.remove();
          layer = null;
          if (addedHostClass) host.classList.remove('kiln-watermark-host');
        },
      };
    }

    const mounted = new Map();

    registerModule((scope) => {
      queryAllWithSelf(scope, '[data-kiln-watermark]').forEach((el) => {
        if (el.dataset.kilnWatermarkReady === 'true') return;
        el.dataset.kilnWatermarkReady = 'true';
        const handle = mount(el, {
          text: el.getAttribute('data-kiln-watermark') || '',
          sub: el.getAttribute('data-kiln-watermark-sub') || '',
          opacity: el.getAttribute('data-kiln-watermark-opacity') || undefined,
          gap: el.getAttribute('data-kiln-watermark-gap') || undefined,
        });
        mounted.set(el, handle);
      });
    });

    registerCleanup((scope) => {
      for (const [el, handle] of mounted) {
        if (!scope || scope === document || el === scope || (typeof scope.contains === 'function' && scope.contains(el))) {
          handle.destroy();
          mounted.delete(el);
          delete el.dataset.kilnWatermarkReady;
        }
      }
    });

    return { mount };
  })();
  /* === 20-countup.js === */
  /* Opt-in Numeric Count-Up Animation (data-kiln-countup & KilnUI.countUp) */
  const countUpApi = (() => {
    const NUM_RE = /^(.*?)([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(.*)$/;
    const activeFrames = new Map();
    const activeFinishers = new Map();
    const pendingObservers = new Map();
    const readyElements = new Set();

    const prefersReducedMotion = () =>
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches === true;

    function parseNumber(text) {
      const raw = String(text ?? '').trim();
      const match = raw.match(NUM_RE);
      if (!match) return null;
      const prefix = match[1];
      const numStr = match[2];
      const suffix = match[3];
      const dotIdx = numStr.indexOf('.');
      const decimals = dotIdx === -1 ? 0 : numStr.length - dotIdx - 1;
      const useCommas = numStr.includes(',');
      const num = Number(numStr.replace(/,/g, ''));
      if (!Number.isFinite(num)) return null;
      return { raw, prefix, suffix, num, decimals, useCommas };
    }

    function formatNumber(val, spec) {
      const fixed = val.toFixed(spec.decimals);
      const [intPart, fracPart] = fixed.split('.');
      let formattedInt = intPart;
      if (spec.useCommas) {
        const sign = intPart.startsWith('-') ? '-' : '';
        const digits = sign ? intPart.slice(1) : intPart;
        formattedInt = sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      }
      return `${spec.prefix}${fracPart !== undefined ? `${formattedInt}.${fracPart}` : formattedInt}${spec.suffix}`;
    }

    function cancelElement(el) {
      const rafId = activeFrames.get(el);
      if (rafId !== undefined) {
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
        activeFrames.delete(el);
      }
      activeFinishers.delete(el);
    }

    function disconnectObserver(el) {
      const obs = pendingObservers.get(el);
      if (obs) {
        obs.disconnect();
        pendingObservers.delete(el);
      }
    }

    function countUp(target, nextText, opts = {}) {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el) return null;

      cancelElement(el);
      disconnectObserver(el);

      const hasNext = nextText !== undefined && nextText !== null;
      const finalRaw = hasNext ? String(nextText).trim() : String(el.textContent ?? '').trim();
      const toSpec = parseNumber(finalRaw);

      if (!toSpec || prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
        el.textContent = finalRaw;
        return { finish() {}, cancel() {} };
      }

      const fromParsed = !hasNext ? null : parseNumber(el.textContent);
      const fromVal = typeof opts.from === 'number' && Number.isFinite(opts.from)
        ? opts.from
        : (fromParsed ? fromParsed.num : 0);

      if (fromVal === toSpec.num) {
        el.textContent = toSpec.raw;
        return { finish() {}, cancel() {} };
      }

      const attrMs = Number(el.getAttribute?.('data-kiln-countup'));
      const rawMs = typeof opts.duration === 'number' && Number.isFinite(opts.duration)
        ? opts.duration
        : (Number.isFinite(attrMs) && attrMs > 0 ? attrMs : 520);
      const duration = Math.max(120, Math.min(2000, rawMs));

      const startTime = typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
      let done = false;

      const finish = () => {
        if (done) return;
        done = true;
        cancelElement(el);
        el.textContent = toSpec.raw;
      };

      const cancel = () => {
        if (done) return;
        done = true;
        cancelElement(el);
      };

      const tick = (now) => {
        if (done) return;
        const curNow = typeof now === 'number' && Number.isFinite(now)
          ? now
          : (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
        const elapsed = Math.max(0, curNow - startTime);
        const t = Math.min(1, elapsed / duration);
        if (t >= 1) {
          finish();
          return;
        }
        const eased = 1 - Math.pow(1 - t, 3);
        const current = fromVal + (toSpec.num - fromVal) * eased;
        el.textContent = formatNumber(current, toSpec);
        const nextId = requestAnimationFrame(tick);
        activeFrames.set(el, nextId);
      };

      const firstId = requestAnimationFrame(tick);
      activeFrames.set(el, firstId);
      activeFinishers.set(el, finish);

      return { finish, cancel };
    }

    registerModule((scope) => {
      queryAllWithSelf(scope, '[data-kiln-countup]').forEach((el) => {
        if (el.dataset.kilnCountupReady === 'true') return;
        el.dataset.kilnCountupReady = 'true';
        readyElements.add(el);

        if (prefersReducedMotion()) return;

        if (typeof IntersectionObserver === 'function') {
          const obs = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              disconnectObserver(el);
              countUp(el);
            }
          }, { threshold: 0.1 });
          pendingObservers.set(el, obs);
          obs.observe(el);
        } else {
          countUp(el);
        }
      });
    });

    registerCleanup((scope) => {
      const matches = (el) =>
        !el.isConnected || !scope || scope === document || el === scope || (typeof scope.contains === 'function' && scope.contains(el));

      for (const [el, finish] of [...activeFinishers.entries()]) {
        if (matches(el)) finish();
      }
      for (const el of [...activeFrames.keys()]) {
        if (matches(el)) cancelElement(el);
      }
      for (const el of [...pendingObservers.keys()]) {
        if (matches(el)) disconnectObserver(el);
      }
      for (const el of [...readyElements]) {
        if (matches(el)) {
          if (el.dataset) delete el.dataset.kilnCountupReady;
          readyElements.delete(el);
        }
      }
    });

    return countUp;
  })();
  /* === 99-bootstrap.js === */
  /* Public API Exposure & Auto Bootstrap (with multi-plugin double-load guard) */
  const _aiStage = typeof aiStageApi !== 'undefined' ? aiStageApi : undefined;
  const _aiStream = typeof aiStreamApi !== 'undefined' ? aiStreamApi : undefined;
  const _watermark = typeof watermarkApi !== 'undefined' ? watermarkApi : undefined;
  const _countUp = typeof countUpApi !== 'undefined' ? countUpApi : undefined;

  const KilnUI = {
    __kilnLoaded: true,
    version: KILN_UI_VERSION,
    buildId: KILN_BUILD,
    configure(options = {}) {
      if (options.root) {
        const { root, spriteUrl, toastPosition, locale, i18n } = options;
        const targetRoot = sourceRoot(root) || root;
        const previous = rootConfigs.get(targetRoot) || config;
        const validPosition = toastPosition === 'top' || toastPosition === 'bottom-right';
        const preset = resolveLocalePreset(locale);
        const baseI18n = preset ? { ...preset } : { ...previous.i18n };
        rootConfigs.set(targetRoot, {
          spriteUrl: typeof spriteUrl === 'string' && spriteUrl ? spriteUrl : previous.spriteUrl,
          toastPosition: validPosition ? toastPosition : previous.toastPosition,
          brand: 'brand' in options ? normalizeBrand(options.brand) : (previous.brand ?? null),
          i18n: i18n && typeof i18n === 'object' ? { ...baseI18n, ...i18n } : baseI18n,
        });
        if (validPosition) toastApi.syncPosition(targetRoot);
        syncPortalTheme(targetRoot);
        return KilnUI;
      }
      if (typeof options.spriteUrl === 'string' && options.spriteUrl) {
        config.spriteUrl = options.spriteUrl;
      }
      if (options.toastPosition === 'top' || options.toastPosition === 'bottom-right') {
        config.toastPosition = options.toastPosition;
        toastApi.syncPosition();
      }
      if ('brand' in options) {
        config.brand = normalizeBrand(options.brand);
      }
      const preset = resolveLocalePreset(options.locale);
      if (preset) {
        config.i18n = { ...preset };
      }
      if (options.i18n && typeof options.i18n === 'object') {
        Object.assign(config.i18n, options.i18n);
      }
      syncPortalTheme();
      return KilnUI;
    },
    getI18n(root) {
      return { ...enI18n, ...getI18n(root) };
    },
    init: initAll,
    destroy: destroyScope,
    syncTheme(source) {
      syncPortalTheme(source);
      _aiStage?.syncTheme?.();
    },
    toast: {
      show: toastApi.show,
      update: toastApi.update,
      dismiss: toastApi.dismiss,
      clear: toastApi.clear,
    },
    modal: overlayEngine.modal,
    drawer: overlayEngine.drawer,
    command: commandApi,
    loading: loadingApi,
    popconfirm: popconfirmApi,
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

  if (_aiStage) KilnUI.aiStage = _aiStage;
  if (_aiStream) KilnUI.aiStream = _aiStream;
  if (_watermark) KilnUI.watermark = _watermark;
  if (_countUp) KilnUI.countUp = _countUp;

  window.KilnUI = KilnUI;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAll(document), { once: true });
  } else {
    initAll(document);
  }
})(window, document);
