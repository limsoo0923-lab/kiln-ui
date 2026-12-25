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
    if (!sidebar || !menu || !body) return;

    const events = new AbortController();
    const options = { signal: events.signal };
    const storageKey = app.dataset.kilnApp;
    function setCompact(compact) {
      app.toggleAttribute('data-compact', compact);
      if (collapse) {
        collapse.setAttribute('aria-expanded', String(!compact));
        collapse.querySelectorAll('[data-kiln-expand]').forEach(label => { label.hidden = !compact; });
        collapse.querySelectorAll('[data-kiln-collapse]').forEach(label => { label.hidden = compact; });
      }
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
        setCompact(compact);
        if (storageKey) {
          try { localStorage.setItem(storageKey, compact ? 'compact' : 'full'); } catch { /* Session only. */ }
        }
      }, options);
    }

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
      if (app.clientWidth === 0) return;
      const mobile = getComputedStyle(menu).getPropertyValue('--kiln-app-mobile').trim() === '1';
      const parent = mobile ? body : dock;
      if (sidebar.parentNode === parent) {
        app.toggleAttribute('data-mobile', mobile);
        app.setAttribute('data-ready', '');
        return;
      }
      const focused = sidebar.contains(document.activeElement) || document.activeElement === menu || getActive() === drawer;
      if (getActive() === drawer) close();
      app.toggleAttribute('data-mobile', mobile);
      app.setAttribute('data-ready', '');
      parent.appendChild(sidebar);
      if (focused) {
        const target = mobile ? menu : sidebar.querySelector('[aria-current="page"]');
        target?.focus();
        if (!mobile && !sidebar.contains(document.activeElement)) collapse?.focus();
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
      app.removeAttribute('data-ready');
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
