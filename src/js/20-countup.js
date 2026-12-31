/* Opt-in Numeric Count-Up Animation (data-kiln-countup & KilnUI.countUp) */
const countUpApi = (() => {
  const NUM_RE = /^(.*?)([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(.*)$/;
  const activeFrames = new Map();
  const activeFinishers = new Map();
  const pendingObservers = new Map();
  const readyElements = new Set();

  const prefersReducedMotion = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches === true;

  function parseNumber(text) {
    const raw = String(text ?? '').trim();
    const match = raw.match(NUM_RE);
    if (!match) return null;
    const prefix = match[1];
    const numStr = match[2];
    const suffix = match[3];
    const dotIdx = numStr.indexOf('.');
    const decimals = dotIdx === -1 ? 0 : numStr.length - dotIdx - 1;
    const useCommas = numStr.includes(',');
    const num = Number(numStr.replace(/,/g, ''));
    if (!Number.isFinite(num)) return null;
    return { raw, prefix, suffix, num, decimals, useCommas };
  }

  function formatNumber(val, spec) {
    const fixed = val.toFixed(spec.decimals);
    const [intPart, fracPart] = fixed.split('.');
    let formattedInt = intPart;
    if (spec.useCommas) {
      const sign = intPart.startsWith('-') ? '-' : '';
      const digits = sign ? intPart.slice(1) : intPart;
      formattedInt = sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    return `${spec.prefix}${fracPart !== undefined ? `${formattedInt}.${fracPart}` : formattedInt}${spec.suffix}`;
  }

  function cancelElement(el) {
    const rafId = activeFrames.get(el);
    if (rafId !== undefined) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      activeFrames.delete(el);
    }
    activeFinishers.delete(el);
  }

  function disconnectObserver(el) {
    const obs = pendingObservers.get(el);
    if (obs) {
      obs.disconnect();
      pendingObservers.delete(el);
    }
  }

  function countUp(target, nextText, opts = {}) {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return null;

    cancelElement(el);
    disconnectObserver(el);

    const hasNext = nextText !== undefined && nextText !== null;
    const finalRaw = hasNext ? String(nextText).trim() : String(el.textContent ?? '').trim();
    const toSpec = parseNumber(finalRaw);

    if (!toSpec || prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      el.textContent = finalRaw;
      return { finish() {}, cancel() {} };
    }

    const fromParsed = !hasNext ? null : parseNumber(el.textContent);
    const fromVal = typeof opts.from === 'number' && Number.isFinite(opts.from)
      ? opts.from
      : (fromParsed ? fromParsed.num : 0);

    if (fromVal === toSpec.num) {
      el.textContent = toSpec.raw;
      return { finish() {}, cancel() {} };
    }

    const attrMs = Number(el.getAttribute?.('data-kiln-countup'));
    const rawMs = typeof opts.duration === 'number' && Number.isFinite(opts.duration)
      ? opts.duration
      : (Number.isFinite(attrMs) && attrMs > 0 ? attrMs : 520);
    const duration = Math.max(120, Math.min(2000, rawMs));

    const startTime = typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      cancelElement(el);
      el.textContent = toSpec.raw;
    };

    const cancel = () => {
      if (done) return;
      done = true;
      cancelElement(el);
    };

    const tick = (now) => {
      if (done) return;
      const curNow = typeof now === 'number' && Number.isFinite(now)
        ? now
        : (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
      const elapsed = Math.max(0, curNow - startTime);
      const t = Math.min(1, elapsed / duration);
      if (t >= 1) {
        finish();
        return;
      }
      const eased = 1 - Math.pow(1 - t, 3);
      const current = fromVal + (toSpec.num - fromVal) * eased;
      el.textContent = formatNumber(current, toSpec);
      const nextId = requestAnimationFrame(tick);
      activeFrames.set(el, nextId);
    };

    const firstId = requestAnimationFrame(tick);
    activeFrames.set(el, firstId);
    activeFinishers.set(el, finish);

    return { finish, cancel };
  }

  registerModule((scope) => {
    queryAllWithSelf(scope, '[data-kiln-countup]').forEach((el) => {
      if (el.dataset.kilnCountupReady === 'true') return;
      el.dataset.kilnCountupReady = 'true';
      readyElements.add(el);

      if (prefersReducedMotion()) return;

      if (typeof IntersectionObserver === 'function') {
        const obs = new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            disconnectObserver(el);
            countUp(el);
          }
        }, { threshold: 0.1 });
        pendingObservers.set(el, obs);
        obs.observe(el);
      } else {
        countUp(el);
      }
    });
  });

  registerCleanup((scope) => {
    const matches = (el) =>
      !el.isConnected || !scope || scope === document || el === scope || (typeof scope.contains === 'function' && scope.contains(el));

    for (const [el, finish] of [...activeFinishers.entries()]) {
      if (matches(el)) finish();
    }
    for (const el of [...activeFrames.keys()]) {
      if (matches(el)) cancelElement(el);
    }
    for (const el of [...pendingObservers.keys()]) {
      if (matches(el)) disconnectObserver(el);
    }
    for (const el of [...readyElements]) {
      if (matches(el)) {
        if (el.dataset) delete el.dataset.kilnCountupReady;
        readyElements.delete(el);
      }
    }
  });

  return countUp;
})();
