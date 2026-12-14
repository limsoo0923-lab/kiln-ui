/* WordPress Localization & SEO High-Frequency Component Controllers:
   Sticky Save Bar, Tag Input, Repeater, WP Media Picker, Color Input, Char Meter & SERP Preview */
(() => {
  const saveBarAnims = new WeakMap();

  function setSaveBarVisible(bar, show) {
    if (!bar) return;
    const prev = saveBarAnims.get(bar);
    if (prev) {
      prev.cancel();
      saveBarAnims.delete(bar);
    }
    if (show) {
      if (!bar.hidden) return;
      bar.hidden = false;
      if (reducedMotion() || typeof bar.animate !== 'function') return;
      const anim = bar.animate(
        [
          { opacity: 0, transform: 'translateY(14px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
      saveBarAnims.set(bar, anim);
      anim.onfinish = () => saveBarAnims.delete(bar);
    } else {
      if (bar.hidden) return;
      if (reducedMotion() || typeof bar.animate !== 'function') {
        bar.hidden = true;
        return;
      }
      const anim = bar.animate(
        [
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(10px)' },
        ],
        { duration: 160, easing: 'cubic-bezier(0.4, 0, 0.85, 0.15)' }
      );
      saveBarAnims.set(bar, anim);
      anim.onfinish = () => {
        bar.hidden = true;
        saveBarAnims.delete(bar);
      };
    }
  }

  function normalizeHex(raw) {
    const clean = String(raw || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(clean)) {
      return `#${clean.split('').map((c) => c + c).join('').toLowerCase()}`;
    }
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      return `#${clean.toLowerCase()}`;
    }
    return null;
  }

  registerModule((scope) => {
    // 1. Sticky Save Bar bound to form[data-kiln-unsaved-guard]
    scope.querySelectorAll('[data-kiln-save-bar]').forEach((bar) => {
      if (bar.dataset.kilnSaveBarReady === 'true') return;
      bar.dataset.kilnSaveBarReady = 'true';
      const form = bar.closest('form[data-kiln-unsaved-guard], form[data-unsaved-guard]');
      if (!form) return;
      bar.hidden = form.dataset.dirty !== 'true';
      form.addEventListener('kiln:dirty-change', (e) => {
        setSaveBarVisible(bar, Boolean(e.detail?.dirty));
      });
    });

    // 2. Tag Input / Token Field
    scope.querySelectorAll('[data-kiln-tag-input]').forEach((wrap) => {
      if (wrap.dataset.kilnTagInputReady === 'true') return;
      wrap.dataset.kilnTagInputReady = 'true';

      const list = wrap.querySelector('.kiln-tag-input__list') || wrap;
      const entry = wrap.querySelector('.kiln-tag-input__entry');
      const hiddenInput = wrap.querySelector('input[type="hidden"][data-kiln-tag-value]') || wrap.querySelector('input[type="hidden"]');
      if (!entry) return;

      const values = [];

      const syncHidden = (emit = true) => {
        if (hiddenInput) {
          hiddenInput.value = values.join(',');
          if (emit) {
            hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
            hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        if (emit) {
          wrap.dispatchEvent(new CustomEvent('kiln:tags-change', { bubbles: true, detail: { values: [...values] } }));
        }
      };

      const mountTag = (text, animate = true) => {
        const clean = text.trim();
        if (!clean || values.includes(clean)) return false;
        values.push(clean);
        const tag = document.createElement('span');
        tag.className = 'kiln-tag kiln-tag--primary';
        tag.dataset.tagVal = clean;
        tag.innerHTML = `<span></span><button type="button" class="kiln-tag__remove" aria-label="移除">${iconMarkup('x', 'kiln-icon kiln-icon--sm')}</button>`;
        tag.querySelector('span').textContent = clean;
        tag.querySelector('.kiln-tag__remove').addEventListener('click', (ev) => {
          ev.stopPropagation();
          removeTag(tag);
        });
        if (list === wrap) wrap.insertBefore(tag, entry);
        else list.appendChild(tag);
        if (animate && !reducedMotion() && typeof tag.animate === 'function') {
          tag.animate(
            [{ opacity: 0, transform: 'scale(0.86)' }, { opacity: 1, transform: 'scale(1)' }],
            { duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          );
        }
        return true;
      };

      const removeTag = (tagEl) => {
        const val = tagEl.dataset.tagVal;
        const idx = values.indexOf(val);
        if (idx >= 0) values.splice(idx, 1);
        syncHidden(true);
        if (reducedMotion() || typeof tagEl.animate !== 'function') {
          tagEl.remove();
          return;
        }
        const rect = tagEl.getBoundingClientRect();
        tagEl.style.overflow = 'hidden';
        const anim = tagEl.animate(
          [
            { opacity: 1, transform: 'scale(1)', width: `${rect.width}px` },
            { opacity: 0, transform: 'scale(0.84)', width: '0px', paddingLeft: '0px', paddingRight: '0px', borderWidth: '0px' },
          ],
          { duration: 170, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
        );
        anim.onfinish = () => tagEl.remove();
      };

      // Adopt any server-rendered tags first (zero hydration CLS), then hydrate missing values from hidden input
      list.querySelectorAll('.kiln-tag[data-tag-val]').forEach((tagEl) => {
        const clean = (tagEl.dataset.tagVal || tagEl.textContent || '').trim();
        if (!clean || values.includes(clean)) return;
        values.push(clean);
        tagEl.querySelector('.kiln-tag__remove')?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          removeTag(tagEl);
        });
      });
      const initial = (hiddenInput?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
      initial.forEach((v) => mountTag(v, false));
      syncHidden(false);

      const commitEntry = () => {
        const raw = entry.value.trim();
        if (!raw) return;
        let added = false;
        raw.split(/[,，\n]+/).forEach((part) => {
          if (mountTag(part, true)) added = true;
        });
        entry.value = '';
        if (added) syncHidden(true);
      };

      wrap.addEventListener('click', (e) => {
        if (e.target === wrap) entry.focus();
      });
      entry.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',' || e.key === '，') {
          e.preventDefault();
          commitEntry();
        } else if (e.key === 'Backspace' && entry.value === '') {
          const tags = [...wrap.querySelectorAll('.kiln-tag[data-tag-val]')];
          const last = tags[tags.length - 1];
          if (last) removeTag(last);
        }
      });
      entry.addEventListener('blur', commitEntry);
    });

    // 3. Repeater (Dynamic Rules / 301 Redirects / Glossary Rows)
    scope.querySelectorAll('[data-kiln-repeater]').forEach((repeater) => {
      if (repeater.dataset.kilnRepeaterReady === 'true') return;
      repeater.dataset.kilnRepeaterReady = 'true';

      const list = repeater.querySelector('.kiln-repeater__list');
      const tpl = repeater.querySelector('template[data-kiln-repeater-template]');
      const addBtn = repeater.querySelector('[data-kiln-repeater-add]');
      const countEl = repeater.querySelector('[data-kiln-repeater-count]');
      const minRows = Number(repeater.dataset.minRows || 0);
      if (!list || !tpl) return;

      let seq = list.querySelectorAll('.kiln-repeater__row').length;

      const syncRows = (emit = false) => {
        const rows = [...list.querySelectorAll('.kiln-repeater__row')];
        if (countEl) countEl.textContent = String(rows.length);
        rows.forEach((row) => {
          const rm = row.querySelector('[data-kiln-repeater-remove]');
          if (rm) rm.disabled = rows.length <= minRows;
        });
        if (emit) {
          repeater.dispatchEvent(new Event('change', { bubbles: true }));
          repeater.dispatchEvent(new CustomEvent('kiln:repeater-change', { bubbles: true, detail: { count: rows.length } }));
        }
      };

      const bindRemove = (row) => {
        const btn = row.querySelector('[data-kiln-repeater-remove]');
        if (!btn || btn.dataset.kilnRmBound === 'true') return;
        btn.dataset.kilnRmBound = 'true';
        btn.addEventListener('click', () => {
          const rows = list.querySelectorAll('.kiln-repeater__row');
          if (rows.length <= minRows) return;
          if (reducedMotion() || typeof row.animate !== 'function') {
            destroyScope(row);
            row.remove();
            syncRows(true);
            return;
          }
          const rect = row.getBoundingClientRect();
          row.style.overflow = 'hidden';
          const anim = row.animate(
            [
              { opacity: 1, height: `${rect.height}px`, transform: 'translateY(0)' },
              { opacity: 0, height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px', transform: 'translateY(-4px)' },
            ],
            { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
          );
          anim.onfinish = () => {
            destroyScope(row);
            row.remove();
            syncRows(true);
          };
        });
      };

      list.querySelectorAll('.kiln-repeater__row').forEach(bindRemove);
      syncRows(false);

      addBtn?.addEventListener('click', () => {
        const idx = ++seq;
        const html = tpl.innerHTML.replace(/__INDEX__/g, String(idx));
        const holder = document.createElement('div');
        holder.innerHTML = html.trim();
        const row = holder.firstElementChild;
        if (!row) return;
        list.appendChild(row);
        initAll(row);
        bindRemove(row);
        syncRows(true);

        if (!reducedMotion() && typeof row.animate === 'function') {
          const rect = row.getBoundingClientRect();
          row.style.overflow = 'hidden';
          const anim = row.animate(
            [
              { opacity: 0, height: '0px', transform: 'translateY(-4px)' },
              { opacity: 1, height: `${rect.height}px`, transform: 'translateY(0)' },
            ],
            { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          );
          anim.onfinish = () => { row.style.overflow = ''; };
        }
        row.querySelector('input, select, textarea')?.focus();
      });
    });

    // 4. WordPress Media Picker Slot (native wp.media() + static file fallback)
    scope.querySelectorAll('[data-kiln-media-picker]').forEach((picker) => {
      if (picker.dataset.kilnMediaReady === 'true') return;
      picker.dataset.kilnMediaReady = 'true';

      const thumb = picker.querySelector('.kiln-media-picker__thumb');
      const nameEl = picker.querySelector('.kiln-media-picker__name');
      const hintEl = picker.querySelector('.kiln-media-picker__hint');
      const pickBtn = picker.querySelector('[data-kiln-media-pick]');
      const clearBtn = picker.querySelector('[data-kiln-media-clear]');
      const idInput = picker.querySelector('[data-kiln-media-id]');
      const urlInput = picker.querySelector('[data-kiln-media-url]');
      const emptyName = picker.dataset.emptyName || '未选择图片';
      const emptyHint = picker.dataset.emptyHint || hintEl?.textContent || '推荐 JPG / PNG / WebP';

      let wpFrame = null;
      let objectUrl = null;

      const applyMedia = ({ id = '', url = '', filename = '', meta = '' } = {}, emit = true) => {
        if (idInput) idInput.value = String(id || '');
        if (urlInput) urlInput.value = String(url || '');
        const hasMedia = Boolean(url);

        if (thumb) {
          thumb.innerHTML = hasMedia
            ? `<img src="${url}" alt="">`
            : iconMarkup('image', 'kiln-icon kiln-icon--lg');
        }
        if (nameEl) nameEl.textContent = hasMedia ? (filename || url.split('/').pop() || '已选择图片') : emptyName;
        if (hintEl) hintEl.textContent = hasMedia ? (meta || url) : emptyHint;
        if (pickBtn) pickBtn.textContent = hasMedia ? (picker.dataset.replaceLabel || '更换图片') : (picker.dataset.pickLabel || '选择图片');
        if (clearBtn) clearBtn.hidden = !hasMedia;

        if (emit) {
          (urlInput || idInput || picker).dispatchEvent(new Event('change', { bubbles: true }));
          picker.dispatchEvent(new CustomEvent('kiln:media-change', { bubbles: true, detail: { id, url, filename } }));
        }
      };

      // Sync initial clear button visibility
      if (clearBtn) clearBtn.hidden = !(urlInput?.value || thumb?.querySelector('img'));

      pickBtn?.addEventListener('click', () => {
        const ev = new CustomEvent('kiln:media-pick', { bubbles: true, cancelable: true, detail: { apply: applyMedia } });
        if (!picker.dispatchEvent(ev)) return;

        // Live WordPress Admin wp.media() integration
        if (window.wp && typeof window.wp.media === 'function') {
          if (!wpFrame) {
            wpFrame = window.wp.media({
              title: picker.dataset.modalTitle || '选择媒体文件',
              button: { text: picker.dataset.buttonText || '使用所选图片' },
              library: { type: picker.dataset.mediaType || 'image' },
              multiple: false,
            });
            wpFrame.on('select', () => {
              const att = wpFrame.state().get('selection').first()?.toJSON();
              if (!att) return;
              const dims = att.width && att.height ? `${att.width} × ${att.height}` : '';
              applyMedia({ id: att.id, url: att.url, filename: att.filename || att.title, meta: dims || att.url });
            });
          }
          wpFrame.open();
          return;
        }

        // Static / standalone browser fallback
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.addEventListener('change', () => {
          const file = fileInput.files?.[0];
          if (!file) return;
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = URL.createObjectURL(file);
          const kb = Math.max(1, Math.round(file.size / 1024));
          applyMedia({ id: 'local', url: objectUrl, filename: file.name, meta: `${kb} KB · 本地预览` });
        });
        fileInput.click();
      });

      clearBtn?.addEventListener('click', () => {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
          objectUrl = null;
        }
        applyMedia({ id: '', url: '' });
      });
    });

    // 5. Color Input (Native Swatch + Hex Input + Preset Dots)
    scope.querySelectorAll('[data-kiln-color]').forEach((wrap) => {
      if (wrap.dataset.kilnColorReady === 'true') return;
      wrap.dataset.kilnColorReady = 'true';

      const native = wrap.querySelector('input[type="color"]');
      const hexInput = wrap.querySelector('.kiln-color__hex');
      const swatch = wrap.querySelector('.kiln-color__swatch');
      const presets = [...wrap.querySelectorAll('[data-kiln-color-preset]')];

      const setColor = (raw, emit = true) => {
        const hex = normalizeHex(raw);
        if (!hex) return;
        if (native && native.value.toLowerCase() !== hex) native.value = hex;
        if (hexInput && hexInput.value.toLowerCase() !== hex) hexInput.value = hex;
        if (swatch) swatch.style.setProperty('--kiln-swatch', hex);
        presets.forEach((btn) => {
          btn.classList.toggle('is-active', normalizeHex(btn.dataset.kilnColorPreset) === hex);
        });
        if (emit) {
          (hexInput || native)?.dispatchEvent(new Event('change', { bubbles: true }));
          wrap.dispatchEvent(new CustomEvent('kiln:color-change', { bubbles: true, detail: { value: hex } }));
        }
      };

      setColor(hexInput?.value || native?.value || '#3b5bdb', false);

      native?.addEventListener('input', () => setColor(native.value, true));
      hexInput?.addEventListener('input', () => {
        const hex = normalizeHex(hexInput.value);
        if (hex) setColor(hex, true);
      });
      hexInput?.addEventListener('blur', () => {
        if (!normalizeHex(hexInput.value)) {
          hexInput.value = native?.value || '#3b5bdb';
        }
      });
      presets.forEach((btn) => {
        btn.addEventListener('click', () => setColor(btn.dataset.kilnColorPreset, true));
      });
    });

    // 6. SEO Character Length Meter
    scope.querySelectorAll('[data-kiln-meter-for]').forEach((meter) => {
      if (meter.dataset.kilnMeterReady === 'true') return;
      meter.dataset.kilnMeterReady = 'true';

      const target = document.getElementById(meter.dataset.kilnMeterFor || '');
      if (!target) return;

      const min = Number(meter.dataset.min || 20);
      const idealMax = Number(meter.dataset.idealMax || 60);
      const max = Number(meter.dataset.max || 70);
      const countEl = meter.querySelector('[data-kiln-meter-count]');
      const statusEl = meter.querySelector('[data-kiln-meter-status]');
      const fillEl = meter.querySelector('.kiln-meter__fill');

      const update = () => {
        const len = (target.value || '').trim().length;
        const pct = Math.min(100, Math.round((len / max) * 100));
        let state = 'low';
        let label = '偏短';
        if (len > max) {
          state = 'over';
          label = '超出上限，可能被截断';
        } else if (len > idealMax) {
          state = 'warn';
          label = '接近上限';
        } else if (len >= min) {
          state = 'good';
          label = '长度理想';
        } else if (len === 0) {
          label = '未填写';
        }
        meter.dataset.state = state;
        if (countEl) countEl.textContent = `${len} / ${idealMax} 字符`;
        if (statusEl) statusEl.textContent = label;
        if (fillEl) fillEl.style.setProperty('--kiln-meter-pct', `${pct}%`);
      };

      target.addEventListener('input', update);
      update();
    });

    // 7. Live SEO SERP Preview Card
    scope.querySelectorAll('[data-kiln-serp]').forEach((serp) => {
      if (serp.dataset.kilnSerpReady === 'true') return;
      serp.dataset.kilnSerpReady = 'true';

      const titleSrc = document.getElementById(serp.dataset.serpTitleFor || '');
      const slugSrc = document.getElementById(serp.dataset.serpSlugFor || '');
      const descSrc = document.getElementById(serp.dataset.serpDescFor || '');
      const titleOut = serp.querySelector('.kiln-serp__title');
      const urlOut = serp.querySelector('.kiln-serp__url');
      const descOut = serp.querySelector('.kiln-serp__desc');
      const baseUrl = serp.dataset.serpBaseUrl || 'https://example.com/';

      const sync = () => {
        if (titleSrc && titleOut) {
          titleOut.textContent = titleSrc.value.trim() || serp.dataset.fallbackTitle || '未填写 SEO 标题';
        }
        if (slugSrc && urlOut) {
          const slug = slugSrc.value.trim().replace(/^\/+/, '');
          urlOut.textContent = `${baseUrl}${slug}`;
        }
        if (descSrc && descOut) {
          descOut.textContent = descSrc.value.trim() || serp.dataset.fallbackDesc || '请输入 Meta Description 以预览搜索结果摘要…';
        }
      };

      [titleSrc, slugSrc, descSrc].forEach((el) => el?.addEventListener('input', sync));
      sync();
    });

    // 8. Unified Card-Top Status Tabs ([data-kiln-card-tabs])
    scope.querySelectorAll('[data-kiln-card-tabs]').forEach((group) => {
      if (group.dataset.kilnCardTabsReady === 'true') return;
      group.dataset.kilnCardTabsReady = 'true';
      const tabs = [...group.querySelectorAll('.kiln-card__tab')];
      if (!tabs.length) return;

      const selectTab = (btn, focus = false) => {
        if (!btn || btn.disabled) return;
        tabs.forEach((other) => {
          const active = other === btn;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
          if (other.getAttribute('role') === 'tab') {
            other.setAttribute('aria-selected', String(active));
            other.setAttribute('tabindex', active ? '0' : '-1');
          }
        });
        if (focus) btn.focus();
        group.dispatchEvent(new CustomEvent('kiln:change', {
          bubbles: true,
          detail: { value: btn.dataset.value ?? btn.textContent?.trim() ?? '' },
        }));
      };

      tabs.forEach((btn) => {
        btn.addEventListener('click', () => selectTab(btn));
        btn.addEventListener('keydown', (event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          const enabled = tabs.filter((t) => !t.disabled);
          if (!enabled.length) return;
          event.preventDefault();
          const cur = enabled.indexOf(btn);
          const nextIdx =
            event.key === 'Home' ? 0
            : event.key === 'End' ? enabled.length - 1
            : event.key === 'ArrowRight' ? (cur + 1) % enabled.length
            : (cur - 1 + enabled.length) % enabled.length;
          selectTab(enabled[nextIdx], true);
        });
      });
    });

    // 9. Relocate WordPress core .notice banners injected inside .kiln-page-header by WP common.js
    const relocateWpNotices = (header) => {
      if (!header || !header.isConnected) return;
      const notices = [...header.querySelectorAll('.notice:not(.kiln-notice), div.updated:not(.kiln-notice), div.error:not(.kiln-notice)')];
      if (!notices.length) return;
      const shell = header.closest('.kiln-shell') || header.parentElement;
      if (!shell) return;
      notices.forEach((notice) => {
        if (shell.contains(header)) {
          shell.insertBefore(notice, shell.firstElementChild);
        }
      });
    };

    scope.querySelectorAll('.kiln-page-header, .kiln-app-header').forEach((header) => {
      relocateWpNotices(header);
      if (header.dataset.kilnNoticeGuardReady === 'true' || typeof MutationObserver !== 'function') return;
      header.dataset.kilnNoticeGuardReady = 'true';
      const observer = new MutationObserver(() => relocateWpNotices(header));
      observer.observe(header, { childList: true, subtree: true });
    });

    // 10. Declarative Lightbox Triggers ([data-kiln-lightbox])
    scope.querySelectorAll('[data-kiln-lightbox]').forEach((el) => {
      if (el.dataset.kilnLightboxReady === 'true') return;
      el.dataset.kilnLightboxReady = 'true';
      el.addEventListener('click', (event) => {
        if (event.target.closest('button, a, input, [data-kiln-lightbox-ignore]')) return;
        const src = el.getAttribute('data-kiln-lightbox') || el.querySelector('img')?.getAttribute('src') || '';
        if (!src) return;
        const group = el.getAttribute('data-kiln-lightbox-group');
        if (group) {
          const nodes = [...document.querySelectorAll(`[data-kiln-lightbox-group="${CSS.escape(group)}"]`)];
          const items = nodes.map((n) => ({
            src: n.getAttribute('data-kiln-lightbox') || n.querySelector('img')?.getAttribute('src') || '',
            caption: n.getAttribute('data-kiln-lightbox-caption') || n.querySelector('img')?.getAttribute('alt') || '',
          })).filter((it) => it.src);
          const idx = Math.max(0, nodes.indexOf(el));
          lightboxApi.open(items, idx);
        } else {
          lightboxApi.open([{ src, caption: el.getAttribute('data-kiln-lightbox-caption') || el.querySelector('img')?.getAttribute('alt') || '' }], 0);
        }
      });
    });
  });
})();

/* Full-screen Image Lightbox (zero-dependency, keyboard prev/next/esc) */
const lightboxApi = (() => {
  let root = null;
  let items = [];
  let index = 0;

  function ensureRoot() {
    if (root && root.isConnected) return root;
    root = document.createElement('div');
    root.className = 'kiln-lightbox';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('inert', '');
    root.innerHTML =
      `<button type="button" class="kiln-lightbox__close" data-lb-close aria-label="Close">${iconMarkup('x')}</button>` +
      `<button type="button" class="kiln-lightbox__nav kiln-lightbox__nav--prev" data-lb-prev aria-label="Previous" hidden>${iconMarkup('chevron-left')}</button>` +
      `<div class="kiln-lightbox__stage"><img class="kiln-lightbox__img" data-lb-img alt=""></div>` +
      `<button type="button" class="kiln-lightbox__nav kiln-lightbox__nav--next" data-lb-next aria-label="Next" hidden>${iconMarkup('chevron-right')}</button>` +
      `<div class="kiln-lightbox__bar"><span class="kiln-lightbox__caption" data-lb-caption></span><span class="kiln-lightbox__counter" data-lb-counter></span></div>`;

    root.addEventListener('click', (event) => {
      if (event.target === root || event.target.closest('[data-lb-close]')) {
        close();
      } else if (event.target.closest('[data-lb-prev]')) {
        step(-1);
      } else if (event.target.closest('[data-lb-next]')) {
        step(1);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (!root || root.getAttribute('aria-hidden') !== 'false') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        step(1);
      }
    });

    getPortal().appendChild(root);
    return root;
  }

  function render() {
    if (!root || !items.length) return;
    const cur = items[index] || items[0];
    const img = root.querySelector('[data-lb-img]');
    const cap = root.querySelector('[data-lb-caption]');
    const cnt = root.querySelector('[data-lb-counter]');
    const prev = root.querySelector('[data-lb-prev]');
    const next = root.querySelector('[data-lb-next]');
    if (img) {
      img.src = cur.src;
      img.alt = cur.caption || '';
    }
    if (cap) cap.textContent = cur.caption || cur.src.split('/').pop().split('?')[0] || '';
    if (cnt) cnt.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '';
    if (prev) prev.hidden = items.length <= 1;
    if (next) next.hidden = items.length <= 1;
  }

  function step(delta) {
    if (items.length <= 1) return;
    index = (index + delta + items.length) % items.length;
    render();
  }

  function open(input, startIndex = 0) {
    const list = (Array.isArray(input) ? input : [input])
      .map((it) => (typeof it === 'string' ? { src: it, caption: '' } : it))
      .filter((it) => it && it.src);
    if (!list.length) return;
    items = list;
    index = Math.max(0, Math.min(Number(startIndex) || 0, items.length - 1));
    const el = ensureRoot();
    render();
    el.removeAttribute('inert');
    void el.offsetWidth;
    el.setAttribute('aria-hidden', 'false');
    el.querySelector('[data-lb-close]')?.focus({ preventScroll: true });
  }

  function close() {
    if (!root) return;
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('inert', '');
  }

  return { open, close };
})();
