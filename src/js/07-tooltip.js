/* Floating Tooltip Controller — hover intent delay, warm gliding & synchronous focus accessibility */
(() => {
  const INTENT_DELAY = 180;
  const WARM_WINDOW = 360;

  let layer = null;
  let activeTrigger = null;
  let pendingTrigger = null;
  let originalDescribedBy = null;
  let intentTimer = 0;
  let hideTimer = 0;
  let warmUntil = 0;
  let bound = false;

  function clearIntent() {
    if (intentTimer) {
      window.clearTimeout(intentTimer);
      intentTimer = 0;
    }
    pendingTrigger = null;
  }

  function isWarm() {
    return Boolean((activeTrigger && layer && !layer.hidden) || Date.now() < warmUntil);
  }

  function releaseActiveTrigger() {
    if (!activeTrigger) return;
    if (originalDescribedBy === null) activeTrigger.removeAttribute('aria-describedby');
    else activeTrigger.setAttribute('aria-describedby', originalDescribedBy);
    originalDescribedBy = null;
    activeTrigger = null;
  }

  function getLayer(trigger = null) {
    const portal = getPortal(trigger);
    if (layer && layer.isConnected) {
      if (!portal.contains(layer)) portal.appendChild(layer);
      else syncPortalTheme(trigger);
      return layer;
    }
    layer = document.createElement('div');
    layer.id = 'kiln-tooltip-layer';
    layer.className = 'kiln-tooltip';
    layer.setAttribute('role', 'tooltip');
    layer.hidden = true;
    portal.appendChild(layer);
    return layer;
  }

  function positionNow() {
    if (!activeTrigger || !layer || layer.hidden) return;
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const tr = activeTrigger.getBoundingClientRect();
    const tip = layer.getBoundingClientRect();
    let extraGap = 0;
    if (typeof window.getComputedStyle === 'function') {
      const raw = window.getComputedStyle(activeTrigger).getPropertyValue('--kiln-tooltip-offset');
      const parsed = parseFloat(raw);
      if (Number.isFinite(parsed) && parsed > 0) extraGap = parsed;
    }
    const gap = 8 + extraGap;
    const rawPlacement = (activeTrigger.getAttribute('data-kiln-tooltip-placement') || 'top').toLowerCase();
    const preferred = ['top', 'bottom', 'left', 'right'].includes(rawPlacement) ? rawPlacement : 'top';
    let resolved = preferred;
    let left;
    let top;

    if (preferred === 'right' || preferred === 'left') {
      const rightPos = tr.right + gap;
      const leftPos = tr.left - tip.width - gap;
      if (preferred === 'right') {
        if (rightPos + tip.width <= vw - gap || leftPos < gap) {
          resolved = 'right';
          left = rightPos;
        } else {
          resolved = 'left';
          left = leftPos;
        }
      } else if (leftPos >= gap || rightPos + tip.width > vw - gap) {
        resolved = 'left';
        left = leftPos;
      } else {
        resolved = 'right';
        left = rightPos;
      }
      const maxLeft = Math.max(gap, vw - tip.width - gap);
      const maxTop = Math.max(gap, vh - tip.height - gap);
      left = Math.max(gap, Math.min(maxLeft, left));
      top = Math.max(gap, Math.min(maxTop, tr.top + (tr.height - tip.height) / 2));
    } else {
      const maxLeft = Math.max(gap, vw - tip.width - gap);
      left = Math.max(gap, Math.min(maxLeft, tr.left + (tr.width - tip.width) / 2));
      const above = tr.top - tip.height - gap;
      const below = tr.bottom + gap;
      if (preferred === 'bottom') {
        if (below + tip.height <= vh - gap || above < gap) {
          resolved = 'bottom';
          top = below;
        } else {
          resolved = 'top';
          top = above;
        }
      } else if (above >= gap || below + tip.height > vh - gap) {
        resolved = 'top';
        top = above;
      } else {
        resolved = 'bottom';
        top = below;
      }
      top = Math.max(gap, Math.min(Math.max(gap, vh - tip.height - gap), top));
    }

    layer.setAttribute('data-placement', resolved);
    layer.style.left = `${Math.round(left)}px`;
    layer.style.top = `${Math.round(top)}px`;
  }

  function hide(immediate = false) {
    clearIntent();
    window.clearTimeout(hideTimer);
    hideTimer = 0;
    const wasVisible = Boolean(activeTrigger && layer && !layer.hidden);
    releaseActiveTrigger();
    if (immediate) warmUntil = 0;
    else if (wasVisible) warmUntil = Date.now() + WARM_WINDOW;
    if (!layer) return;
    layer.classList.remove('is-visible', 'is-gliding');
    if (immediate || reducedMotion()) {
      layer.hidden = true;
      return;
    }
    hideTimer = window.setTimeout(() => {
      hideTimer = 0;
      if (!activeTrigger && layer) layer.hidden = true;
    }, 140);
  }

  function show(trigger, { glide = false } = {}) {
    const text = trigger?.getAttribute('data-kiln-tooltip') || '';
    if (!text) return;
    clearIntent();
    window.clearTimeout(hideTimer);
    hideTimer = 0;
    const tip = getLayer(trigger);
    const canGlide = glide && !reducedMotion() && !tip.hidden && activeTrigger !== trigger;

    if (activeTrigger !== trigger) {
      releaseActiveTrigger();
      activeTrigger = trigger;
      originalDescribedBy = trigger.getAttribute('aria-describedby');
      const ids = originalDescribedBy ? originalDescribedBy.split(/\s+/).filter(Boolean) : [];
      if (!ids.includes(tip.id)) ids.push(tip.id);
      trigger.setAttribute('aria-describedby', ids.join(' '));
    }

    tip.textContent = text;
    if (canGlide) {
      tip.classList.add('is-gliding', 'is-visible');
      tip.hidden = false;
      positionNow();
      return;
    }

    tip.classList.remove('is-gliding', 'is-visible');
    tip.hidden = false;
    // Measure & position synchronously BEFORE fading in so it NEVER flashes at (0, 0).
    positionNow();
    window.requestAnimationFrame(() => {
      if (activeTrigger === trigger && !tip.hidden) tip.classList.add('is-visible');
    });
  }

  function scheduleHoverShow(trigger) {
    const text = trigger?.getAttribute('data-kiln-tooltip') || '';
    if (!text) return;
    if (activeTrigger === trigger) {
      window.clearTimeout(hideTimer);
      hideTimer = 0;
      return;
    }
    if (isWarm()) {
      show(trigger, { glide: true });
      return;
    }
    clearIntent();
    pendingTrigger = trigger;
    intentTimer = window.setTimeout(() => {
      intentTimer = 0;
      if (pendingTrigger === trigger && trigger.isConnected) {
        pendingTrigger = null;
        show(trigger, { glide: false });
      }
    }, INTENT_DELAY);
  }

  function resolveTrigger(node) {
    if (!(node instanceof Element)) return null;
    return node.closest('[data-kiln-tooltip]');
  }

  registerFloatingController({
    isOpen: () => Boolean(activeTrigger && layer && !layer.hidden),
    close: () => hide(true),
  });

  registerCleanup((scope) => {
    if (pendingTrigger && (!pendingTrigger.isConnected || (scope && scope.contains(pendingTrigger)))) {
      clearIntent();
    }
    if (activeTrigger && (!activeTrigger.isConnected || (scope && scope.contains(activeTrigger)))) {
      hide(true);
    }
    if (!scope && layer && !layer.isConnected) {
      layer = null;
    }
  });

  function bindGlobal() {
    if (bound) return;
    bound = true;

    const reposition = rafThrottle(() => {
      if (!activeTrigger || !layer || layer.hidden) return;
      if (!isAnchorInView(activeTrigger)) {
        hide(true);
        return;
      }
      positionNow();
    });
    window.addEventListener('resize', reposition, { passive: true });
    document.addEventListener('scroll', reposition, { capture: true, passive: true });

    document.addEventListener('mouseenter', (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.matches('[data-kiln-tooltip]')) return;
      if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
      scheduleHoverShow(event.target);
    }, true);

    document.addEventListener('mouseleave', (event) => {
      if (pendingTrigger && event.target === pendingTrigger) {
        clearIntent();
        return;
      }
      if (activeTrigger && event.target === activeTrigger) hide();
    }, true);

    document.addEventListener('focusin', (event) => {
      const trigger = resolveTrigger(event.target);
      if (!trigger) return;
      let visible = true;
      try {
        visible = typeof trigger.matches === 'function' ? trigger.matches(':focus-visible') : true;
      } catch {
        visible = true;
      }
      if (visible) show(trigger, { glide: isWarm() });
    });

    document.addEventListener('focusout', () => {
      if (activeTrigger) hide();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && activeTrigger && !event.defaultPrevented) {
        event.preventDefault();
        event.stopPropagation();
        hide(true);
      }
    });
  }

  registerModule(() => {
    bindGlobal();
  });
})();
