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
