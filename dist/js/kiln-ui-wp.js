/*! Kiln UI v2.3.0 | Web and WordPress Admin UI */
/* Load before the core, only on admin screens that render Kiln UI. */
(() => {
  if (window.KilnUIHost || window.KilnUI?.__kilnLoaded) return;
  const observers = new Map();
  let tracking = false;

  function trackBar() {
    const bar = document.getElementById('wpadminbar');
    if (!bar || tracking) return;
    tracking = true;
    let previous;
    const measure = () => {
      const { top, bottom } = bar.getBoundingClientRect();
      const height = top <= 0 && getComputedStyle(bar).visibility !== 'hidden' ? Math.max(0, bottom) : 0;
      if (height !== previous) document.body.style.setProperty('--kiln-wp-top', height + 'px');
      previous = height;
    };
    measure();
    if (typeof ResizeObserver === 'function') new ResizeObserver(measure).observe(bar);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
  }

  function watchHeader(header) {
    if (observers.has(header) || !header.closest('.wrap.kiln-admin:not(.kiln-admin--embedded)')) return;
    const relocate = () => {
      const shell = header.closest('.kiln-shell');
      if (!shell) return;
      for (const notice of header.querySelectorAll(':is(.notice, div.updated, div.error):not(.kiln-notice)')) {
        shell.insertBefore(notice, shell.firstElementChild);
      }
    };
    relocate();
    const observer = new MutationObserver(relocate);
    observer.observe(header, { childList: true, subtree: true });
    observers.set(header, observer);
  }

  window.KilnUIHost = {
    spriteUrl: window.KilnAdmin?.iconSpriteUrl,
    background: () => document.getElementById('wpwrap'),
    ownsOverlay: (target) => target.closest('.media-modal, .media-modal-backdrop'),
    mount(scope) {
      trackBar();
      if (scope.matches?.('.kiln-page-header, .kiln-app-header')) watchHeader(scope);
      scope.querySelectorAll('.kiln-page-header, .kiln-app-header').forEach(watchHeader);
    },
    destroy(scope) {
      for (const [header, observer] of observers) {
        if (header.isConnected && !scope?.contains(header)) continue;
        observer.disconnect();
        observers.delete(header);
      }
    },
  };

  document.addEventListener('kiln:media-pick', (event) => {
    const picker = event.target;
    const root = picker.closest('.kiln-admin, .kiln-portal');
    if (!root || event.defaultPrevented) return;
    event.preventDefault();
    const i18n = window.KilnUI?.getI18n?.(root) || {};
    if (typeof window.wp?.media !== 'function') {
      window.KilnUI.toast.show({ root, type: 'error', title: i18n.wpMediaUnavailable || '' });
      return;
    }
    const frame = window.wp.media({
      title: picker.dataset.kilnModalTitle || i18n.wpMediaModalTitle || '',
      button: { text: picker.dataset.kilnButtonText || i18n.wpMediaButtonText || '' },
      library: { type: picker.dataset.kilnMediaType || 'image' },
      multiple: false,
    });
    frame.on('select', () => {
      const file = frame.state().get('selection').first()?.toJSON();
      if (!file || !picker.isConnected) return;
      const meta = file.width && file.height ? file.width + ' × ' + file.height : file.url;
      event.detail.apply({ id: file.id, url: file.url, filename: file.filename || file.title, meta });
    });
    frame.once('close', () => {
      if (picker.isConnected) picker.querySelector('[data-kiln-media-pick]')?.focus({ preventScroll: true });
      // WP fires select after close in the same turn.
      queueMicrotask(() => {
        frame.detach();
        frame.dispose();
      });
    });
    frame.open();
  });
})();
