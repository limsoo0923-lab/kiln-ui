/* Floating Tooltip Controller — zero (0,0) first-frame flash & smooth fade-out */
(() => {
  let layer = null;
  let activeTrigger = null;
  let originalDescribedBy = null;
  let hideTimer = 0;
  let bound = false;

  function getLayer() {
    if (layer && layer.isConnected) return layer;
    layer = document.createElement('div');
    layer.id = 'kiln-tooltip-layer';
    layer.className = 'kiln-portal kiln-tooltip';
    layer.setAttribute('role', 'tooltip');
    layer.hidden = true;
    document.body.appendChild(layer);
    return layer;
  }

  function positionNow() {
    if (!activeTrigger || !layer || layer.hidden) return;
    const tr = activeTrigger.getBoundingClientRect();
    const tip = layer.getBoundingClientRect();
    const gap = 8;
    const left = Math.max(gap, Math.min(window.innerWidth - tip.width - gap, tr.left + (tr.width - tip.width) / 2));
    const above = tr.top - tip.height - gap;
    const top = above >= gap ? above : tr.bottom + gap;
    layer.style.left = `${Math.round(left)}px`;
    layer.style.top = `${Math.round(top)}px`;
  }

  function hide(immediate = false) {
    window.clearTimeout(hideTimer);
    if (activeTrigger) {
      if (originalDescribedBy === null) activeTrigger.removeAttribute('aria-describedby');
      else activeTrigger.setAttribute('aria-describedby', originalDescribedBy);
      originalDescribedBy = null;
      activeTrigger = null;
    }
    if (!layer) return;
    layer.classList.remove('is-visible');
    if (immediate || reducedMotion()) {
      layer.hidden = true;
      return;
    }
    hideTimer = window.setTimeout(() => {
      if (!activeTrigger && layer) layer.hidden = true;
    }, 140);
  }

  function show(trigger) {
    const text = trigger?.getAttribute('data-kiln-tooltip') || trigger?.getAttribute('data-tooltip') || '';
    if (!text) return;
    window.clearTimeout(hideTimer);
    const tip = getLayer();
    if (activeTrigger !== trigger) {
      hide(true);
      activeTrigger = trigger;
      originalDescribedBy = trigger.getAttribute('aria-describedby');
      const ids = originalDescribedBy ? originalDescribedBy.split(/\s+/).filter(Boolean) : [];
      if (!ids.includes(tip.id)) ids.push(tip.id);
      trigger.setAttribute('aria-describedby', ids.join(' '));
    }
    tip.textContent = text;
    tip.classList.remove('is-visible');
    tip.hidden = false;
    // Measure & position synchronously BEFORE fading in so it NEVER flashes at (0, 0).
    positionNow();
    window.requestAnimationFrame(() => {
      if (activeTrigger === trigger && !tip.hidden) tip.classList.add('is-visible');
    });
  }

  function resolveTrigger(node) {
    if (!(node instanceof Element)) return null;
    return node.closest('[data-kiln-tooltip], [data-tooltip]');
  }

  function bindGlobal() {
    if (bound) return;
    bound = true;

    window.addEventListener('resize', positionNow);
    document.addEventListener('scroll', positionNow, { capture: true, passive: true });

    document.addEventListener('mouseenter', (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.matches('[data-kiln-tooltip], [data-tooltip]')) return;
      if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
      show(event.target);
    }, true);

    document.addEventListener('mouseleave', (event) => {
      if (activeTrigger && event.target === activeTrigger) hide();
    }, true);

    document.addEventListener('focusin', (event) => {
      const trigger = resolveTrigger(event.target);
      if (trigger) show(trigger);
    });

    document.addEventListener('focusout', () => {
      if (activeTrigger) hide();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && activeTrigger) hide();
    });
  }

  registerModule(() => {
    bindGlobal();
  });
})();
