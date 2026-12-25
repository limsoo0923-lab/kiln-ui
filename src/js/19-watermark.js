/* Watermark (Canvas tile with SVG fallback + MutationObserver tamper guard) */
const watermarkApi = (() => {
  const escSvg = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  function makeTile(opts) {
    const text = String(opts.text || '').trim();
    const sub = String(opts.sub || '').trim();
    const gap = Math.max(80, Math.min(480, Number(opts.gap) || 180));
    const opacity = Math.max(0.02, Math.min(0.6, Number(opts.opacity) || 0.11));
    const rotate = Number.isFinite(Number(opts.rotate)) ? Number(opts.rotate) : -22;
    const color = opts.color || '#17212b';
    const tileW = gap;
    const tileH = Math.round(gap * 0.72);
    const fontFamily = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';

    if (typeof document !== 'undefined') {
      try {
        const canvas = document.createElement('canvas');
        const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
        if (ctx) {
          const dpr = Math.min(2, Number(window.devicePixelRatio) || 1);
          canvas.width = Math.round(tileW * dpr);
          canvas.height = Math.round(tileH * dpr);
          ctx.scale(dpr, dpr);
          ctx.translate(tileW / 2, tileH / 2);
          ctx.rotate((rotate * Math.PI) / 180);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.globalAlpha = opacity;
          ctx.fillStyle = color;
          ctx.font = `500 13px ${fontFamily}`;
          ctx.fillText(text, 0, sub ? -8 : 0);
          if (sub) {
            ctx.globalAlpha = opacity * 0.85;
            ctx.font = `400 11px ${fontFamily}`;
            ctx.fillText(sub, 0, 10);
          }
          if (typeof canvas.toDataURL === 'function') {
            return { url: canvas.toDataURL('image/png'), width: tileW, height: tileH };
          }
        }
      } catch {
        // fallback to SVG tile below
      }
    }

    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${tileW}" height="${tileH}" viewBox="0 0 ${tileW} ${tileH}">` +
      `<g transform="translate(${tileW / 2},${tileH / 2}) rotate(${rotate})" text-anchor="middle" fill="${escSvg(color)}" fill-opacity="${opacity}" font-family="sans-serif">` +
      `<text y="${sub ? -4 : 4}" font-size="13" font-weight="500">${escSvg(text)}</text>` +
      (sub ? `<text y="14" font-size="11" fill-opacity="${(opacity * 0.85).toFixed(3)}">${escSvg(sub)}</text>` : '') +
      `</g></svg>`;
    return { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, width: tileW, height: tileH };
  }

  function mount(target, options = {}) {
    const host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) return { update() {}, destroy() {} };

    let opts = {
      text: options.text || '',
      sub: options.sub || '',
      opacity: options.opacity ?? 0.11,
      gap: options.gap ?? 180,
      rotate: options.rotate ?? -22,
      color: options.color || '#17212b',
    };

    const computedPos = (typeof window.getComputedStyle === 'function' ? window.getComputedStyle(host)?.position : '') || 'static';
    const addedHostClass = computedPos === 'static' && !host.classList.contains('kiln-watermark-host');
    if (addedHostClass) host.classList.add('kiln-watermark-host');

    let layer = null;
    let destroyed = false;
    let syncing = false;
    let observer = null;

    function buildLayer() {
      const tile = makeTile(opts);
      const el = document.createElement('div');
      el.className = 'kiln-watermark-layer';
      el.setAttribute('aria-hidden', 'true');
      el.style.backgroundImage = `url("${tile.url}")`;
      el.style.backgroundSize = `${tile.width}px ${tile.height}px`;
      return el;
    }

    function applyLayer() {
      if (destroyed || syncing) return;
      syncing = true;
      try {
        if (layer && layer.isConnected && layer.parentNode === host) {
          layer.remove();
        }
        if (opts.text) {
          layer = buildLayer();
          host.appendChild(layer);
        } else {
          layer = null;
        }
      } finally {
        syncing = false;
      }
    }

    function startObserver() {
      if (destroyed || typeof MutationObserver !== 'function') return;
      observer?.disconnect();
      observer = new MutationObserver((mutations) => {
        if (destroyed || syncing || !opts.text) return;
        const tampered = mutations.some((m) => {
          if (m.type === 'childList') {
            return !layer || !layer.isConnected || layer.parentNode !== host;
          }
          if (m.type === 'attributes' && m.target === layer) {
            return true;
          }
          return false;
        });
        if (tampered) applyLayer();
      });
      observer.observe(host, { childList: true, attributes: true, subtree: true, attributeFilter: ['style', 'class', 'hidden'] });
    }

    applyLayer();
    startObserver();

    return {
      update(next = {}) {
        if (destroyed) return;
        opts = { ...opts, ...next };
        applyLayer();
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        observer?.disconnect();
        observer = null;
        if (layer && layer.parentNode) layer.remove();
        layer = null;
        if (addedHostClass) host.classList.remove('kiln-watermark-host');
      },
    };
  }

  const mounted = new Map();

  registerModule((scope) => {
    queryAllWithSelf(scope, '[data-kiln-watermark]').forEach((el) => {
      if (el.dataset.kilnWatermarkReady === 'true') return;
      el.dataset.kilnWatermarkReady = 'true';
      const handle = mount(el, {
        text: el.getAttribute('data-kiln-watermark') || '',
        sub: el.getAttribute('data-kiln-watermark-sub') || '',
        opacity: el.getAttribute('data-kiln-watermark-opacity') || undefined,
        gap: el.getAttribute('data-kiln-watermark-gap') || undefined,
      });
      mounted.set(el, handle);
    });
  });

  registerCleanup((scope) => {
    for (const [el, handle] of mounted) {
      if (!scope || scope === document || el === scope || (typeof scope.contains === 'function' && scope.contains(el))) {
        handle.destroy();
        mounted.delete(el);
        delete el.dataset.kilnWatermarkReady;
      }
    }
  });

  return { mount };
})();