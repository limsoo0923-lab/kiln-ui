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
      label.textContent = expanded ? (single ? button.dataset.editLabel : button.dataset.hideLabel) : button.dataset.previewLabel;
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
    if (scope.matches?.('[data-kiln-workbench]')) mount(scope);
    scope.querySelectorAll('[data-kiln-workbench]').forEach(mount);
  });
  registerCleanup(scope => {
    for (const [root, controller] of mounts) {
      if (root.isConnected && !scope?.contains(root)) continue;
      controller.abort();
      mounts.delete(root);
    }
  });
})();
