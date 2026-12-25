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
