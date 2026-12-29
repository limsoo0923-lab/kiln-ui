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
