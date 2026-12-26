/* Option A: Dark Ink Floating Toast Notification System */
const toastApi = (() => {
  const queue = [];
  let active = null;
  let exiting = false;
  let serial = 0;
  let region = null;

  const solidIcons = {
    success: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm4.2 8.2-4.8 4.8a1 1 0 0 1-1.4 0l-2.2-2.2a1 1 0 1 1 1.4-1.4l1.5 1.5 4.1-4.1a1 1 0 1 1 1.4 1.4Z"/></svg>',
    warning: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9a1 1 0 0 1 1 1v3.5a1 1 0 1 1-2 0V10a1 1 0 0 1 1-1Zm0 8.5a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 14a1 1 0 1 1-2 0v-1a1 1 0 1 1 2 0Zm0-4a1 1 0 1 1-2 0V8a1 1 0 1 1 2 0Z"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 14a1 1 0 1 1-2 0v-4a1 1 0 1 1 2 0Zm-1-6.5a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z"/></svg>',
    loading: '<svg class="kiln-toast__spinner" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.16" stroke-width="2.2"/><path d="M12 3a9 9 0 0 1 8.485 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M20.485 9a9 9 0 0 1-.82 7.5" stroke="currentColor" stroke-opacity="0.35" stroke-width="2.2" stroke-linecap="round"/></svg>',
  };

  function applyPosition(root = null) {
    if (!region) return;
    region.dataset.position = sourceConfig(active?.root || root).toastPosition === 'bottom-right' ? 'bottom-right' : 'top';
  }

  function getRegion() {
    if (region && region.isConnected) {
      applyPosition();
      return region;
    }
    region = document.createElement('div');
    region.className = 'kiln-portal kiln-toast-region';
    region.setAttribute('aria-label', t('toastRegionLabel'));
    applyPosition();
    document.body.appendChild(region);
    return region;
  }

  function normalizeType(type) {
    return ['success', 'error', 'warning', 'info', 'loading'].includes(type) ? type : 'info';
  }

  function normalizeDuration(type, duration) {
    if (type === 'loading') return 0;
    if (typeof duration === 'number') return duration;
    return type === 'success' || type === 'info' ? 2800 : 5200;
  }

  function clearTimer(item) {
    if (!item) return;
    window.clearTimeout(item.timer);
    item.timer = null;
    item.timerStartedAt = 0;
  }

  function pauseTimer(item) {
    if (!item || item.paused || item.exiting || item.duration <= 0) return;
    if (item.timer) {
      const elapsed = item.timerStartedAt ? Math.max(0, Date.now() - item.timerStartedAt) : 0;
      const base = item.remaining ?? item.duration;
      item.remaining = Math.max(0, base - elapsed);
      clearTimer(item);
    }
    item.paused = true;
    item.element?.classList.add('is-paused');
  }

  function scheduleDismiss(item) {
    clearTimer(item);
    if (!item || item !== active || item.exiting || item.duration <= 0) return;
    if (item.hovered || item.focused) {
      item.paused = true;
      item.element?.classList.add('is-paused');
      return;
    }
    item.paused = false;
    item.element?.classList.remove('is-paused');
    const delay = Math.min(item.duration, Math.max(400, item.remaining ?? item.duration));
    item.timerStartedAt = Date.now();
    item.timer = window.setTimeout(() => remove(item), delay);
  }

  function resumeTimer(item) {
    if (!item || item !== active || item.exiting || item.duration <= 0) return;
    if (item.hovered || item.focused) return;
    item.paused = false;
    scheduleDismiss(item);
  }

  function showNext() {
    if (active || exiting || !queue.length) return;
    active = queue.shift();
    active.exiting = false;
    const target = getRegion();
    syncPortalTheme(active.root, target);
    target.setAttribute('aria-label', t('toastRegionLabel', active.root));
    target.appendChild(active.element);
    void active.element.offsetWidth;
    window.requestAnimationFrame(() => {
      if (active?.element && !active.exiting) active.element.classList.add('is-visible');
    });
    scheduleDismiss(active);
  }

  function remove(item, immediate = false) {
    if (!item?.element) return;
    clearTimer(item);
    window.clearTimeout(item.transitionTimer);
    window.clearTimeout(item.exitTimer);
    item.exiting = true;
    item.element.classList.remove('is-visible');
    if (active === item) {
      active = null;
      exiting = !immediate;
      exitingItem = immediate ? null : item;
    }
    if (immediate || reducedMotion()) {
      item.element.remove();
      if (exitingItem === item) exitingItem = null;
      exiting = false;
      showNext();
      return;
    }
    item.exitTimer = window.setTimeout(() => {
      item.element.remove();
      if (exitingItem === item) exitingItem = null;
      exiting = false;
      showNext();
    }, 180);
  }

  function applyState(item, options, visible = false) {
    const type = normalizeType(options.type);
    const hasMessage = Boolean(options.message);
    item.type = type;
    item.duration = normalizeDuration(type, options.duration);
    item.remaining = item.duration;
    item.element.className = `kiln-toast kiln-toast--${type}${hasMessage ? '' : ' is-single'}${visible ? ' is-visible' : ''}${item.paused ? ' is-paused' : ''}`;
    item.element.setAttribute('role', type === 'error' ? 'alert' : 'status');
    item.element.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
    item.element.setAttribute('aria-atomic', 'true');
    item.element.querySelector('.kiln-toast__icon').innerHTML = solidIcons[type] || '';
    const titleEl = item.element.querySelector('.kiln-toast__title');
    const msgEl = item.element.querySelector('.kiln-toast__message');
    const actionEl = item.element.querySelector('.kiln-toast__action');
    const progEl = item.element.querySelector('.kiln-toast__progress');
    titleEl.textContent = options.title || '';
    msgEl.textContent = options.message || '';
    msgEl.hidden = !hasMessage;
    item.action = options.action && typeof options.action === 'object' && options.action.label ? options.action : null;
    if (actionEl) {
      if (item.action) {
        actionEl.textContent = String(item.action.label);
        actionEl.hidden = false;
      } else {
        actionEl.textContent = '';
        actionEl.hidden = true;
      }
    }
    if (progEl) {
      const showProgress = type === 'loading' || item.duration > 0;
      progEl.hidden = !showProgress;
      progEl.style.animation = 'none';
      if (item.duration > 0) {
        progEl.style.setProperty('--kiln-toast-duration', `${item.duration}ms`);
      } else {
        progEl.style.removeProperty('--kiln-toast-duration');
      }
      if (showProgress) {
        void progEl.offsetWidth;
        progEl.style.removeProperty('animation');
      }
    }
  }

  let exitingItem = null;
  const dismissedIds = new Set();
  const markDismissed = (id) => {
    if (!id) return;
    dismissedIds.delete(id);
    dismissedIds.add(id);
    if (dismissedIds.size > 200) {
      const oldest = dismissedIds.values().next().value;
      dismissedIds.delete(oldest);
    }
  };
  function createItem(options) {
    const el = document.createElement('div');
    el.innerHTML = `<span class="kiln-toast__icon"></span><div class="kiln-toast__content"><strong class="kiln-toast__title"></strong><span class="kiln-toast__message"></span></div><button type="button" class="kiln-toast__action" hidden></button><button type="button" class="kiln-toast__close">${iconMarkup('x', 'kiln-icon kiln-icon--sm', options.root)}</button><span class="kiln-toast__progress" aria-hidden="true"></span>`;
    const closeBtn = el.querySelector('.kiln-toast__close');
    closeBtn.setAttribute('aria-label', t('closeNotification', options.root));
    const item = {
      root: options.root,
      id: options.id || `kiln-toast-${++serial}`,
      type: normalizeType(options.type),
      duration: 0,
      remaining: 0,
      timer: null,
      timerStartedAt: 0,
      transitionTimer: null,
      exitTimer: null,
      hovered: false,
      focused: false,
      paused: false,
      exiting: false,
      action: null,
      element: el,
    };
    applyState(item, options, false);
    el.querySelector('.kiln-toast__action').addEventListener('click', () => {
      const act = item.action;
      if (!act) return;
      if (typeof act.onClick === 'function') act.onClick(item);
      if (act.dismiss !== false) remove(item);
    });
    closeBtn.addEventListener('click', () => {
      if (item.id) markDismissed(item.id);
      remove(item);
    });
    el.addEventListener('pointerenter', () => { item.hovered = true; pauseTimer(item); });
    el.addEventListener('pointerleave', () => { item.hovered = false; resumeTimer(item); });
    el.addEventListener('focusin', () => { item.focused = true; pauseTimer(item); });
    el.addEventListener('focusout', (event) => {
      if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) return;
      item.focused = false;
      resumeTimer(item);
    });
    return item;
  }

  function normalizeToastOptions(options, extra = null) {
    if (typeof options === 'string') {
      const base = extra && typeof extra === 'object' && !Array.isArray(extra) ? extra : {};
      return { ...base, title: options };
    }
    if (!options || typeof options !== 'object' || Array.isArray(options)) return null;
    return { ...options };
  }

  function show(options = {}, extra = null) {
    const normalized = normalizeToastOptions(options, extra);
    if (!normalized || (!normalized.title && !normalized.message)) return null;
    options = { ...normalized, root: feedbackRoot(normalized.root) };
    if (options.id) dismissedIds.delete(options.id);
    if (options.id && active?.id === options.id) {
      return update(options.id, options);
    }
    const nextType = normalizeType(options.type);
    const preemptLoading = Boolean(active && active.type === 'loading' && active.duration === 0 && nextType !== 'loading');
    const duplicate = queue.find((item) => item.id === options.id);
    if (duplicate) {
      applyState(duplicate, options, false);
      if (preemptLoading) {
        queue.splice(queue.indexOf(duplicate), 1);
        queue.unshift(duplicate);
        remove(active, true);
      }
      return duplicate;
    }
    const item = createItem(options);
    if (preemptLoading) {
      queue.unshift(item);
      remove(active, true);
    } else {
      queue.push(item);
      showNext();
    }
    return item;
  }

  function update(id, options = {}, extra = null) {
    const normalized = normalizeToastOptions(options, extra);
    if (!normalized) return null;
    options = normalized;
    if (id && dismissedIds.has(id)) return null;
    const item = active?.id === id ? active : queue.find((q) => q.id === id);
    if (!item) return show({ ...options, id });
    clearTimer(item);
    const commit = () => {
      applyState(item, options, active === item);
      scheduleDismiss(item);
    };
    if (active !== item || reducedMotion()) {
      commit();
      return item;
    }
    window.clearTimeout(item.transitionTimer);
    const nextType = normalizeType(options.type);
    item.type = nextType;
    item.duration = normalizeDuration(nextType, options.duration);
    item.element.classList.add('is-updating');
    item.transitionTimer = window.setTimeout(() => {
      commit();
      window.requestAnimationFrame(() => item.element.classList.remove('is-updating'));
    }, 110);
    return item;
  }

  function dismiss(id) {
    if (!id) {
      if (active) remove(active);
      return;
    }
    const item = active?.id === id ? active : queue.find((q) => q.id === id);
    if (item === active) remove(item);
    else if (item) queue.splice(queue.indexOf(item), 1);
  }

  function clear() {
    queue.length = 0;
    if (exitingItem) {
      window.clearTimeout(exitingItem.exitTimer);
      exitingItem.element?.remove();
      exitingItem = null;
      exiting = false;
    }
    if (active) remove(active, true);
  }

  registerCleanup((scope) => {
    const stale = (item) => item?.root && (!item.root.isConnected || scope?.contains(item.root));
    for (let i = queue.length - 1; i >= 0; i--) {
      if (stale(queue[i])) queue.splice(i, 1);
    }
    if (stale(exitingItem)) {
      window.clearTimeout(exitingItem.exitTimer);
      exitingItem.element?.remove();
      exitingItem = null;
      exiting = false;
    }
    if (stale(active)) remove(active, true);
  });

  registerModule((scope) => {
    queryAllWithSelf(scope, '[data-kiln-toast-on-load]').forEach((marker) => {
      const type = marker.dataset.kilnToastOnLoad || 'info';
      show({
        root: sourceRoot(marker),
        type,
        title: marker.dataset.toastTitle || marker.textContent?.trim() || '',
        message: marker.dataset.toastMessage || '',
      });
      marker.remove();
    });
  });

  return { show, update, dismiss, clear, syncPosition: applyPosition };
})();
