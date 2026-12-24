/* Command Palette (⌘K / Ctrl+K quick jump & action switcher) */
const commandApi = (() => {
  let active = null;
  let lastTrigger = null;
  let savedModalOpen = false;
  let globalsBound = false;

  function resolvePanel(target) {
    if (!target) {
      return document.querySelector('[data-kiln-command="default"]') || document.querySelector('[data-kiln-command]');
    }
    if (typeof target === 'string') {
      return document.getElementById(target) || document.querySelector(`[data-kiln-command="${escapeSelector(target)}"]`);
    }
    return target instanceof Element ? target : null;
  }

  function getItems(panel) {
    return [...panel.querySelectorAll('.kiln-command__item')];
  }

  function getVisibleItems(panel) {
    return getItems(panel).filter((item) => !item.hidden && !item.disabled && item.getAttribute('aria-disabled') !== 'true');
  }

  function setActiveItem(panel, target) {
    const visible = getVisibleItems(panel);
    visible.forEach((item) => {
      const on = item === target;
      item.classList.toggle('is-active', on);
      item.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'nearest' });
    }
  }

  function filterPanel(panel) {
    const input = panel.querySelector('[data-kiln-command-input]');
    const query = (input?.value || '').trim().toLowerCase();
    const items = getItems(panel);
    let visibleCount = 0;

    items.forEach((item) => {
      const haystack = `${item.textContent || ''} ${item.dataset.keywords || ''}`.toLowerCase();
      const matched = !query || haystack.includes(query);
      item.hidden = !matched;
      if (matched) {
        visibleCount += 1;
      } else {
        item.classList.remove('is-active');
        item.setAttribute('aria-selected', 'false');
      }
    });

    panel.querySelectorAll('.kiln-command__group').forEach((group) => {
      const hasVisible = [...group.querySelectorAll('.kiln-command__item')].some((item) => !item.hidden);
      group.hidden = !hasVisible;
    });

    const empty = panel.querySelector('.kiln-command__empty');
    if (empty) empty.hidden = visibleCount > 0;

    const first = getVisibleItems(panel)[0] || null;
    setActiveItem(panel, first);
  }

  function moveActive(panel, delta, edge = null) {
    const visible = getVisibleItems(panel);
    if (!visible.length) return;
    if (edge === 'start') {
      setActiveItem(panel, visible[0]);
      return;
    }
    if (edge === 'end') {
      setActiveItem(panel, visible[visible.length - 1]);
      return;
    }
    const idx = visible.findIndex((item) => item.classList.contains('is-active'));
    const nextIdx = idx < 0 ? 0 : (idx + delta + visible.length) % visible.length;
    setActiveItem(panel, visible[nextIdx]);
  }

  function selectItem(panel, item) {
    if (!item || item.hidden || item.disabled || item.getAttribute('aria-disabled') === 'true') return;
    const value = item.dataset.value || (item.textContent || '').trim();
    const detail = { item, value };
    const ev = new CustomEvent('kiln:command-select', { bubbles: true, cancelable: true, detail });
    const allowed = panel.dispatchEvent(ev);
    if (!allowed) return;
    close(false);
    if (item.tagName === 'A' && item.getAttribute('href')) {
      item.click?.();
    }
  }

  function open(target, trigger = null) {
    const panel = resolvePanel(target);
    if (!panel) return false;
    if (active === panel) return true;
    if (active) close(false);

    const origin = trigger || document.activeElement;
    const owner = sourceRoot(origin) || sourceRoot(panel);
    const portal = getPortal(origin || panel);
    if (owner) overlayOwners.set(panel, owner);
    if (panel.parentNode !== portal) portal.appendChild(panel);
    syncPortalTheme(owner || panel, portal);

    active = panel;
    lastTrigger = origin instanceof HTMLElement ? origin : null;
    savedModalOpen = document.documentElement.classList.contains('kiln-modal-open');
    if (!savedModalOpen) {
      document.documentElement.classList.add('kiln-modal-open');
      document.body.classList.add('kiln-modal-open');
    }

    panel.hidden = false;
    panel.setAttribute('aria-hidden', 'false');
    const input = panel.querySelector('[data-kiln-command-input]');
    if (input) {
      input.value = '';
    }
    filterPanel(panel);
    if (input && typeof input.focus === 'function') {
      input.focus({ preventScroll: true });
    }
    return true;
  }

  function close(restoreFocus = true) {
    if (!active) return false;
    const panel = active;
    const trigger = lastTrigger;
    active = null;
    lastTrigger = null;

    panel.setAttribute('aria-hidden', 'true');
    panel.hidden = true;
    if (!savedModalOpen) {
      document.documentElement.classList.remove('kiln-modal-open');
      document.body.classList.remove('kiln-modal-open');
    }
    savedModalOpen = false;

    if (restoreFocus && trigger && trigger.isConnected && typeof trigger.focus === 'function') {
      trigger.focus({ preventScroll: true });
    }
    return true;
  }

  function toggle(target, trigger = null) {
    const panel = resolvePanel(target);
    if (!panel) return false;
    return active === panel ? close(true) : open(panel, trigger);
  }

  registerFloatingController({
    isOpen: () => Boolean(active),
    close: (restoreFocus) => close(restoreFocus),
  });

  registerCleanup((scope) => {
    if (!active) return;
    if (!active.isConnected || (scope && scope.contains(active))) {
      close(false);
    }
  });

  function bindGlobals() {
    if (globalsBound) return;
    globalsBound = true;

    document.addEventListener('keydown', (event) => {
      if (event.isComposing) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        const panel = resolvePanel(null);
        if (!panel) return;
        event.preventDefault();
        toggle(panel, document.activeElement);
        return;
      }
      if (!active) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        moveActive(active, 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        moveActive(active, -1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        moveActive(active, 0, 'start');
      } else if (event.key === 'End') {
        event.preventDefault();
        moveActive(active, 0, 'end');
      } else if (event.key === 'Enter') {
        const current = getVisibleItems(active).find((item) => item.classList.contains('is-active'));
        if (current) {
          event.preventDefault();
          selectItem(active, current);
        }
      }
    });

    document.addEventListener('input', (event) => {
      if (!active) return;
      const input = event.target instanceof Element ? event.target.closest('[data-kiln-command-input]') : null;
      if (input && active.contains(input)) filterPanel(active);
    });

    document.addEventListener('pointerover', (event) => {
      if (!active) return;
      const item = event.target instanceof Element ? event.target.closest('.kiln-command__item') : null;
      if (item && active.contains(item) && !item.hidden) {
        setActiveItem(active, item);
      }
    });

    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const opener = target.closest('[data-kiln-command-open]');
      if (opener) {
        event.preventDefault();
        open(opener.getAttribute('data-kiln-command-open') || null, opener);
        return;
      }

      if (!active) return;

      if (target === active || target.closest('[data-kiln-command-close]')) {
        event.preventDefault();
        close(true);
        return;
      }

      const item = target.closest('.kiln-command__item');
      if (item && active.contains(item)) {
        if (item.tagName !== 'A') event.preventDefault();
        const value = item.dataset.value || (item.textContent || '').trim();
        const ev = new CustomEvent('kiln:command-select', { bubbles: true, cancelable: true, detail: { item, value } });
        if (!active.dispatchEvent(ev)) {
          event.preventDefault();
          return;
        }
        close(false);
      }
    });
  }

  registerModule(() => {
    bindGlobals();
    queryAllWithSelf(document, '[data-kiln-command]').forEach((panel) => {
      if (!panel.hasAttribute('aria-hidden')) panel.setAttribute('aria-hidden', 'true');
      if (panel.getAttribute('aria-hidden') !== 'false') panel.hidden = true;
    });
  });

  return { open, close, toggle };
})();
