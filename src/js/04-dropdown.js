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
