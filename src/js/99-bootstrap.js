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
