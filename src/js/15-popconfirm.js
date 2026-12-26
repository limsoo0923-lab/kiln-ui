/* Lightweight Popconfirm (anchored inline confirmation reusing floating portal & coordinator) */
const popconfirmApi = (() => {
  let panel = null;
  let active = null;
  let bound = false;

  function ensurePanel(trigger = null) {
    const portal = getPortal(trigger);
    if (panel && panel.isConnected) {
      if (!portal.contains(panel)) portal.appendChild(panel);
      else syncPortalTheme(trigger);
      return panel;
    }
    panel = document.createElement('div');
    panel.className = 'kiln-popconfirm';
    panel.setAttribute('role', 'alertdialog');
    panel.setAttribute('aria-modal', 'false');
    panel.hidden = true;
    portal.appendChild(panel);
    return panel;
  }

  function placePanel(trigger, el, preferred = 'top') {
    if (!trigger || !el || el.hidden) return;
    const vw = window.innerWidth || 1280;
    if (vw <= 600) {
      el.dataset.placement = 'sheet';
      el.style.left = '';
      el.style.top = '';
      return;
    }
    const gap = 8;
    const vh = window.innerHeight || 720;
    const tr = trigger.getBoundingClientRect();
    const pr = el.getBoundingClientRect();

    let placement = preferred === 'bottom' ? 'bottom' : 'top';
    let top = placement === 'top' ? tr.top - pr.height - gap : tr.bottom + gap;
    if (placement === 'top' && top < gap && tr.bottom + gap + pr.height <= vh - gap) {
      placement = 'bottom';
      top = tr.bottom + gap;
    } else if (placement === 'bottom' && top + pr.height > vh - gap && tr.top - gap - pr.height >= gap) {
      placement = 'top';
      top = tr.top - pr.height - gap;
    }
    top = Math.max(gap, Math.min(vh - pr.height - gap, top));
    const left = Math.max(gap, Math.min(vw - pr.width - gap, tr.left + tr.width - pr.width));
    el.dataset.placement = placement;
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  }

  function settle(result, { restoreFocus = true, immediate = false } = {}) {
    if (!active) return;
    const current = active;
    active = null;
    if (panel) hideFloatingPanel(panel, immediate);
    if (restoreFocus && current.trigger?.isConnected && typeof current.trigger.focus === 'function') {
      try { current.trigger.focus({ preventScroll: true }); } catch {}
    }
    current.resolve(Boolean(result));
  }

  function renderPanel(el, opts, trigger) {
    const head = document.createElement('div');
    head.className = 'kiln-popconfirm__head';

    const iconWrap = document.createElement('span');
    iconWrap.className = opts.danger
      ? 'kiln-popconfirm__icon kiln-popconfirm__icon--danger'
      : 'kiln-popconfirm__icon';
    iconWrap.setAttribute('aria-hidden', 'true');
    iconWrap.appendChild(createIconSvg('triangle-alert', 'kiln-icon', trigger));
    head.appendChild(iconWrap);

    const copy = document.createElement('div');
    copy.className = 'kiln-popconfirm__copy';

    const title = document.createElement('p');
    title.className = 'kiln-popconfirm__title';
    title.textContent = opts.title || t('confirmDefaultTitle', trigger);
    copy.appendChild(title);

    if (opts.description) {
      const desc = document.createElement('p');
      desc.className = 'kiln-popconfirm__desc';
      desc.textContent = opts.description;
      copy.appendChild(desc);
    }
    head.appendChild(copy);

    const actions = document.createElement('div');
    actions.className = 'kiln-popconfirm__actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'kiln-btn kiln-btn--secondary kiln-btn--sm';
    cancelBtn.textContent = opts.cancelLabel || t('cancelLabel', trigger);
    cancelBtn.addEventListener('click', () => settle(false, { restoreFocus: true }));

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = opts.danger
      ? 'kiln-btn kiln-btn--danger-solid kiln-btn--sm'
      : 'kiln-btn kiln-btn--primary kiln-btn--sm';
    confirmBtn.textContent = opts.confirmLabel || t('confirmLabel', trigger);
    confirmBtn.addEventListener('click', () => settle(true, { restoreFocus: true }));

    actions.append(cancelBtn, confirmBtn);
    el.replaceChildren(head, actions);
    return cancelBtn;
  }

  function open(trigger, options = {}) {
    if (!trigger) return Promise.resolve(false);
    if (active) {
      const sameTrigger = active.trigger === trigger;
      settle(false, { restoreFocus: false, immediate: true });
      if (sameTrigger) return Promise.resolve(false);
    }
    const opts = typeof options === 'string'
      ? { title: options }
      : (options && typeof options === 'object' ? options : {});
    const el = ensurePanel(trigger);
    registerFloatingPanel(el, trigger);
    const cancelBtn = renderPanel(el, opts, trigger);
    el.setAttribute('aria-label', opts.title || t('confirmDefaultTitle', trigger));

    return new Promise((resolve) => {
      active = { trigger, opts, resolve };
      showFloatingPanel(el, () => placePanel(trigger, el, opts.placement));
      if (typeof cancelBtn.focus === 'function') {
        try { cancelBtn.focus({ preventScroll: true }); } catch {}
      }
    });
  }

  function bindGlobal() {
    if (bound) return;
    bound = true;

    const reposition = rafThrottle(() => {
      if (!active || !panel || panel.hidden) return;
      if (panel.dataset.placement !== 'sheet' && !isAnchorInView(active.trigger)) {
        settle(false, { restoreFocus: false, immediate: true });
        return;
      }
      placePanel(active.trigger, panel, active.opts.placement);
    });
    window.addEventListener('resize', reposition, { passive: true });
    document.addEventListener('scroll', reposition, { capture: true, passive: true });

    document.addEventListener('click', (event) => {
      const target = event.target && typeof event.target.closest === 'function' ? event.target : null;
      if (!target) return;

      const trigger = target.closest('[data-kiln-popconfirm]');
      if (trigger) {
        event.preventDefault();
        if (active && active.trigger === trigger) {
          settle(false, { restoreFocus: false, immediate: true });
          return;
        }
        const opts = {
          title: trigger.getAttribute('data-kiln-popconfirm') || t('confirmDefaultTitle', trigger),
          description: trigger.getAttribute('data-kiln-popconfirm-desc') || '',
          confirmLabel: trigger.getAttribute('data-kiln-popconfirm-confirm') || t('confirmLabel', trigger),
          cancelLabel: trigger.getAttribute('data-kiln-popconfirm-cancel') || t('cancelLabel', trigger),
          danger: trigger.hasAttribute('data-kiln-popconfirm-danger'),
        };
        open(trigger, opts).then((confirmed) => {
          if (!trigger.isConnected) return;
          const evName = confirmed ? 'kiln:popconfirm-confirm' : 'kiln:popconfirm-cancel';
          trigger.dispatchEvent(new CustomEvent(evName, { bubbles: true, detail: { trigger } }));
        });
        return;
      }

      if (active && panel && !panel.hidden && !panel.contains(target) && !active.trigger.contains?.(target)) {
        settle(false, { restoreFocus: false });
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && active && panel && !panel.hidden && !event.defaultPrevented) {
        event.preventDefault();
        settle(false, { restoreFocus: true });
      }
    });
  }

  registerFloatingController({
    isOpen: () => Boolean(active && panel && !panel.hidden),
    close: (restoreFocus = true) => settle(false, { restoreFocus }),
  });

  registerModule(() => bindGlobal());

  registerCleanup((scope) => {
    if (!active) {
      if (!scope && panel && !panel.isConnected) panel = null;
      return;
    }
    if (!scope && !active.trigger?.isConnected) {
      settle(false, { restoreFocus: false, immediate: true });
      return;
    }
    if (scope && (scope === active.trigger || scope.contains?.(active.trigger))) {
      settle(false, { restoreFocus: false, immediate: true });
    }
  });

  return open;
})();
