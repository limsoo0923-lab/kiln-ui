/* Fullscreen & Brand Splash Loading Screen API */
const loadingApi = (() => {
  let active = null;
  const containedEntries = new Map();

  function isElementNode(node) {
    return Boolean(node && (node.nodeType === 1 || (typeof Element !== 'undefined' && node instanceof Element)));
  }

  function resolveOptions(input, baseState = null) {
    const opts = typeof input === 'string' ? { text: input } : (input && typeof input === 'object' ? input : {});
    const container = 'container' in opts
      ? (isElementNode(opts.container) ? opts.container : null)
      : (baseState?.container || null);
    const source = opts.root
      || (container ? sourceRoot(container) : null)
      || baseState?.source
      || feedbackRoot(null);
    const rootCfg = sourceConfig(source);
    const brand = rootCfg.brand || config.brand || null;

    let rawLogo = baseState ? baseState.rawLogo : undefined;
    if ('logo' in opts) {
      rawLogo = opts.logo === false ? '' : (typeof opts.logo === 'string' ? opts.logo.trim() : '');
    } else if (rawLogo === undefined) {
      rawLogo = brand?.logo || '';
    }
    const logo = isSafeMediaUrl(rawLogo) ? rawLogo.trim() : '';

    const card = 'card' in opts
      ? Boolean(opts.card)
      : (baseState ? baseState.card : Boolean(brand?.card));

    const alt = 'alt' in opts
      ? String(opts.alt ?? '')
      : ('name' in opts
        ? String(opts.name ?? '')
        : (baseState ? baseState.alt : String(brand?.name ?? '')));

    const bar = 'bar' in opts
      ? opts.bar !== false
      : (baseState ? baseState.bar : true);

    const backdrop = 'backdrop' in opts
      ? Boolean(opts.backdrop)
      : (baseState ? baseState.backdrop : false);

    const text = 'text' in opts
      ? (typeof opts.text === 'string' ? opts.text : '')
      : (baseState ? baseState.text : t('loadingDefaultText', source));

    const hint = 'hint' in opts
      ? (typeof opts.hint === 'string' ? opts.hint : '')
      : (baseState ? baseState.hint : '');

    return { source, container, rawLogo, logo, card, alt, bar, backdrop, text, hint };
  }

  function renderInner(screen, state) {
    const inner = document.createElement('div');
    inner.className = 'kiln-loading-screen__inner';

    const copy = document.createElement('div');
    copy.className = 'kiln-loading-screen__copy';

    if (state.logo) {
      const brandWrap = document.createElement('div');
      brandWrap.className = state.card
        ? 'kiln-loading-screen__brand kiln-loading-screen__brand--card'
        : 'kiln-loading-screen__brand';

      const img = document.createElement('img');
      img.setAttribute('src', state.logo);
      img.setAttribute('alt', state.alt || '');
      img.addEventListener('error', () => {
        if (!brandWrap.isConnected) return;
        const spinner = document.createElement('span');
        spinner.className = 'kiln-spinner kiln-spinner--lg';
        spinner.setAttribute('aria-hidden', 'true');
        brandWrap.replaceWith(spinner);
        inner.querySelector('.kiln-loading-screen__bar')?.remove();
      }, { once: true });
      brandWrap.appendChild(img);
      inner.appendChild(brandWrap);

      if (state.bar) {
        const barEl = document.createElement('span');
        barEl.className = 'kiln-loading-screen__bar';
        barEl.setAttribute('aria-hidden', 'true');
        inner.appendChild(barEl);
      }
    } else {
      const spinner = document.createElement('span');
      spinner.className = 'kiln-spinner kiln-spinner--lg';
      spinner.setAttribute('aria-hidden', 'true');
      inner.appendChild(spinner);
    }

    const displayText = state.text.trim() || t('loadingDefaultText', state.source);
    const textEl = document.createElement('p');
    textEl.className = 'kiln-loading-screen__text';
    textEl.textContent = displayText;
    copy.appendChild(textEl);

    if (state.hint && state.hint.trim()) {
      const hintEl = document.createElement('p');
      hintEl.className = 'kiln-loading-screen__hint';
      hintEl.textContent = state.hint.trim();
      copy.appendChild(hintEl);
    }

    inner.appendChild(copy);
    screen.replaceChildren(inner);
  }

  function applyScreenClasses(screen, state) {
    const classes = ['kiln-loading-screen'];
    if (state.container) classes.push('kiln-loading-screen--contained');
    if (state.backdrop) classes.push('kiln-loading-screen--backdrop');
    screen.className = classes.join(' ');
  }

  function cancelTimers(entry) {
    if (!entry) return;
    if (entry.exitTimer != null) {
      window.clearTimeout(entry.exitTimer);
      entry.exitTimer = null;
    }
    if (entry.enterRaf1 != null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(entry.enterRaf1);
      entry.enterRaf1 = null;
    }
    if (entry.enterRaf2 != null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(entry.enterRaf2);
      entry.enterRaf2 = null;
    }
  }

  function teardown(entry) {
    if (!entry) return;
    cancelTimers(entry);
    entry.screen?.remove();
    entry.host?.remove();
    if (entry.savedPosition !== undefined && entry.container) {
      entry.container.style.position = entry.savedPosition;
      entry.savedPosition = undefined;
    }
    if (entry.hasInert) {
      entry.hasInert = false;
      releaseInert('loading');
    }
    if (entry.lockedScroll) {
      entry.lockedScroll = false;
      releaseScrollLock('loading');
    }
  }

  function show(options = {}) {
    const opts = typeof options === 'string' ? { text: options } : (options && typeof options === 'object' ? options : {});
    const targetContainer = isElementNode(opts.container) ? opts.container : null;
    const existing = targetContainer ? containedEntries.get(targetContainer) : active;

    if (existing && existing.screen?.isConnected) {
      cancelTimers(existing);
      existing.leaving = false;
      const nextState = resolveOptions(opts);
      existing.state = nextState;
      existing.source = nextState.source;
      applyScreenClasses(existing.screen, nextState);
      if (existing.host) syncPortalTheme(nextState.source, existing.host);
      renderInner(existing.screen, nextState);
      return existing.screen;
    }

    if (existing) {
      if (targetContainer) containedEntries.delete(targetContainer);
      else active = null;
      teardown(existing);
    }

    const state = resolveOptions(opts);
    const screen = document.createElement('div');
    applyScreenClasses(screen, state);
    screen.setAttribute('role', 'status');
    screen.setAttribute('aria-live', 'polite');
    renderInner(screen, state);

    const entry = {
      screen,
      host: null,
      container: state.container,
      source: state.source,
      state,
      leaving: false,
      lockedScroll: false,
      hasInert: false,
      savedPosition: undefined,
      exitTimer: null,
      enterRaf1: null,
      enterRaf2: null,
    };

    if (state.container) {
      const computedPos = typeof window.getComputedStyle === 'function'
        ? (window.getComputedStyle(state.container).position || '')
        : '';
      if (computedPos === 'static') {
        entry.savedPosition = state.container.style.position || '';
        state.container.style.position = 'relative';
      }
      state.container.appendChild(screen);
      containedEntries.set(state.container, entry);
    } else {
      const host = document.createElement('div');
      host.className = 'kiln-portal';
      host.setAttribute('data-kiln-portal', '');
      host.appendChild(screen);
      document.body.appendChild(host);
      entry.host = host;
      syncPortalTheme(state.source, host);
      const bgTargets = [
        ...document.querySelectorAll('.kiln-admin'),
        ...document.querySelectorAll('[data-kiln-portal] > [data-kiln-modal]'),
      ].filter((n) => n !== host && !n.contains(host) && !host.contains(n));
      acquireInert('loading', bgTargets);
      entry.hasInert = true;
      acquireScrollLock('loading');
      entry.lockedScroll = true;
      active = entry;
    }

    if (!reducedMotion() && typeof window.requestAnimationFrame === 'function') {
      screen.classList.add('is-entering');
      entry.enterRaf1 = window.requestAnimationFrame(() => {
        entry.enterRaf1 = null;
        entry.enterRaf2 = window.requestAnimationFrame(() => {
          entry.enterRaf2 = null;
          if (!entry.leaving && screen.isConnected) {
            screen.classList.remove('is-entering');
          }
        });
      });
    }

    return screen;
  }

  function update(options = {}) {
    const opts = typeof options === 'string' ? { text: options } : (options && typeof options === 'object' ? options : {});
    const targetContainer = isElementNode(opts.container) ? opts.container : null;
    const entry = targetContainer ? containedEntries.get(targetContainer) : active;
    if (!entry || entry.leaving || !entry.screen?.isConnected) return false;
    const nextState = resolveOptions({ ...opts, container: entry.container }, entry.state);
    entry.state = nextState;
    entry.source = nextState.source;
    const keepEntering = entry.screen.classList.contains('is-entering');
    const keepLeaving = entry.screen.classList.contains('is-leaving');
    applyScreenClasses(entry.screen, nextState);
    if (keepEntering) entry.screen.classList.add('is-entering');
    if (keepLeaving) entry.screen.classList.add('is-leaving');
    if (entry.host) syncPortalTheme(nextState.source, entry.host);
    renderInner(entry.screen, nextState);
    return true;
  }

  function hideEntry(entry, immediate = false) {
    if (!entry) return;
    cancelTimers(entry);
    const clearRef = () => {
      if (entry.container) {
        if (containedEntries.get(entry.container) === entry) containedEntries.delete(entry.container);
      } else if (active === entry) {
        active = null;
      }
    };
    if (immediate || reducedMotion()) {
      clearRef();
      teardown(entry);
      return;
    }
    entry.leaving = true;
    entry.screen.classList.remove('is-entering');
    entry.screen.classList.add('is-leaving');
    entry.exitTimer = window.setTimeout(() => {
      clearRef();
      teardown(entry);
    }, 210);
  }

  function hide(immediateOrContainer = false, maybeImmediate = false) {
    if (isElementNode(immediateOrContainer)) {
      const entry = containedEntries.get(immediateOrContainer);
      if (entry) hideEntry(entry, Boolean(maybeImmediate));
      return;
    }
    const immediate = Boolean(immediateOrContainer);
    if (active) hideEntry(active, immediate);
  }

  function isVisible(container = null) {
    const entry = isElementNode(container) ? containedEntries.get(container) : active;
    return Boolean(entry && !entry.leaving && entry.screen?.isConnected);
  }

  registerCleanup((scope) => {
    const shouldRemove = (entry) => {
      if (!entry) return false;
      if (scope === null) {
        return !entry.screen?.isConnected
          || (entry.container && !entry.container.isConnected)
          || (entry.source && !entry.source.isConnected);
      }
      return scope === entry.source
        || scope === entry.container
        || (entry.source && scope.contains?.(entry.source))
        || (entry.container && scope.contains?.(entry.container));
    };
    if (active && shouldRemove(active)) hideEntry(active, true);
    for (const entry of [...containedEntries.values()]) {
      if (shouldRemove(entry)) hideEntry(entry, true);
    }
  });

  return { show, update, hide, isVisible };
})();
