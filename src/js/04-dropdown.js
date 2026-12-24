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
    if (restoreFocus && trigger.isConnected) trigger.focus();
  }

  function openFloat(trigger, panel, type) {
    if (activeFloat && activeFloat.panel === panel) {
      closeActive(false);
      return;
    }
    closeAllFloating();
    if (!getPortal(trigger).contains(panel)) {
      getPortal(trigger).appendChild(panel);
    } else {
      syncPortalTheme(trigger);
    }
    const align = trigger.dataset.kilnAlign || (type === 'popover' ? 'center' : 'start');
    showFloatingPanel(panel, () => {
      positionFloating(trigger, panel, { align, gap: 6, edge: 12 });
    });
    trigger.setAttribute('aria-expanded', 'true');
    activeFloat = { trigger, panel, type, align };
  }

  function getMenuItems(panel) {
    return [...panel.querySelectorAll('[role="menuitem"]:not(:disabled):not([aria-disabled="true"]), .kiln-dropdown__item:not(:disabled):not([aria-disabled="true"])')]
      .filter((el) => !el.hidden && el.getClientRects().length > 0);
  }

  registerFloatingController({
    isOpen: () => activeFloat !== null,
    close: (restoreFocus) => closeActive(restoreFocus),
  });

  registerCleanup((scope) => {
    for (const item of [...entries]) {
      if (!item.container.isConnected || (scope && scope.contains(item.container))) {
        if (activeFloat && activeFloat.panel === item.panel) closeActive(false, true);
        item.panel.remove();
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
        if (activeFloat.type === 'dropdown' && target instanceof Element && target.closest('.kiln-dropdown__item, [role="menuitem"]')) {
          closeActive(false);
        }
        return;
      }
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
      panel.hidden = true;
      trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-expanded', 'false');
      connectTrigger(panel, trigger);
      entries.add({ container, trigger, panel });

      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        openFloat(trigger, panel, 'dropdown');
      });

      trigger.addEventListener('keydown', (event) => {
        if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
          event.preventDefault();
          if (!panel.classList.contains('is-open')) openFloat(trigger, panel, 'dropdown');
          const items = getMenuItems(panel);
          (event.key === 'ArrowUp' ? items[items.length - 1] : items[0])?.focus();
        }
      });
    });

    queryAllWithSelf(scope, '[data-kiln-popover]').forEach((container) => {
      if (container.dataset.kilnPopoverReady === 'true') return;
      const trigger = container.querySelector('[data-kiln-popover-trigger]');
      const panel = container.querySelector('[data-kiln-popover-panel], .kiln-popover__panel');
      if (!trigger || !panel) return;
      container.dataset.kilnPopoverReady = 'true';
      panel.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      connectTrigger(panel, trigger);
      entries.add({ container, trigger, panel });

      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        openFloat(trigger, panel, 'popover');
      });

      panel.querySelectorAll('[data-kiln-popover-close]').forEach((btn) => {
        btn.addEventListener('click', () => closeActive(true));
      });
    });
  });
})();
