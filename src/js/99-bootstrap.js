/* Public API Exposure & Auto Bootstrap (with multi-plugin double-load guard) */
const KilnUI = {
  __kilnLoaded: true,
  version: KILN_UI_VERSION,
  configure(options = {}) {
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
  confirm: overlayEngine.confirm,
  prompt: overlayEngine.prompt,
  lightbox: lightboxApi,
  copy: formsApi.copy,
  forms: {
    markClean: formsApi.markClean,
    isDirty: formsApi.isDirty,
  },
};

window.KilnUI = KilnUI;

// Convenient backwards-compatible globals
window.KilnToast = KilnUI.toast;
window.KilnModal = KilnUI.modal;
window.KilnConfirm = KilnUI.confirm;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initAll(document), { once: true });
} else {
  initAll(document);
}
