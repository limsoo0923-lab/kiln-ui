const localPreviews = new Map();
registerCleanup((scope) => {
  for (const [picker, revoke] of localPreviews) {
    if (!picker.isConnected || scope?.contains(picker)) revoke();
  }
});
/* High-Frequency Admin Component Controllers:
   Sticky Save Bar, Tag Input, Repeater, Media Picker, Color Input, Char Meter, SERP Preview, Card Tabs & Lightbox */
(() => {
  const saveBarAnims = new WeakMap();
  const patternCleanups = new Map();

  registerCleanup((scope) => {
    for (const [node, abort] of [...patternCleanups]) {
      if (!node.isConnected || (scope && scope.contains(node))) {
        abort();
        patternCleanups.delete(node);
      }
    }
  });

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

  function hexToRgb(hex) {
    const norm = normalizeHex(hex);
    if (!norm) return null;
    return [
      parseInt(norm.slice(1, 3), 16),
      parseInt(norm.slice(3, 5), 16),
      parseInt(norm.slice(5, 7), 16),
    ];
  }

  function whiteContrastRatio(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 21;
    const lin = rgb.map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    const lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    return 1.05 / (lum + 0.05);
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = 0;
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    return [h / 6, s, l];
  }

  function hslToHex(h, s, l) {
    const hue2rgb = (p, q, tVal) => {
      let tv = tVal;
      if (tv < 0) tv += 1;
      if (tv > 1) tv -= 1;
      if (tv < 1 / 6) return p + (q - p) * 6 * tv;
      if (tv < 1 / 2) return q;
      if (tv < 2 / 3) return p + (q - p) * (2 / 3 - tv) * 6;
      return p;
    };
    let r = l;
    let g = l;
    let b = l;
    if (s !== 0) {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    const toHex = (v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function darkenToWhiteAA(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return '#3b5bdb';
    const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    let lo = 0;
    let hi = l;
    for (let i = 0; i < 18; i += 1) {
      const mid = (lo + hi) / 2;
      if (whiteContrastRatio(hslToHex(h, s, mid)) >= 4.55) lo = mid;
      else hi = mid;
    }
    let candidate = hslToHex(h, s, lo);
    while (lo > 0.01 && whiteContrastRatio(candidate) < 4.5) {
      lo = Math.max(0, lo - 0.005);
      candidate = hslToHex(h, s, lo);
    }
    return candidate;
  }

  function insertNodeBefore(parent, node, ref) {
    if (!parent) return;
    if (typeof parent.insertBefore === 'function') {
      parent.insertBefore(node, ref || null);
      return;
    }
    const idx = ref && Array.isArray(parent.children) ? parent.children.indexOf(ref) : -1;
    node.parentNode = parent;
    node.isConnected = parent.isConnected;
    if (idx >= 0) parent.children.splice(idx, 0, node);
    else parent.appendChild(node);
  }

  registerModule((scope) => {
    // 1. Sticky Save Bar bound to form[data-kiln-unsaved-guard]
    queryAllWithSelf(scope, '[data-kiln-save-bar]').forEach((bar) => {
      if (bar.dataset.kilnSaveBarReady === 'true') return;
      bar.dataset.kilnSaveBarReady = 'true';
      const form = bar.closest('form[data-kiln-unsaved-guard]');
      if (!form) return;
      const barCtrl = new AbortController();
      patternCleanups.set(bar, () => {
        barCtrl.abort();
        delete bar.dataset.kilnSaveBarReady;
      });
      bar.hidden = form.dataset.dirty !== 'true';
      form.addEventListener('kiln:dirty-change', (e) => {
        setSaveBarVisible(bar, Boolean(e.detail?.dirty));
      }, { signal: barCtrl.signal });
    });

    // 2. Tag Input / Token Field (with in-place 3.2s undo slot on click removal)
    queryAllWithSelf(scope, '[data-kiln-tag-input]').forEach((wrap) => {
      if (wrap.dataset.kilnTagInputReady === 'true') return;
      wrap.dataset.kilnTagInputReady = 'true';
      const tagCtrl = new AbortController();
      const tagSig = { signal: tagCtrl.signal };
      const undoTimers = new Set();
      patternCleanups.set(wrap, () => {
        tagCtrl.abort();
        undoTimers.forEach((id) => window.clearTimeout(id));
        undoTimers.clear();
        wrap.querySelectorAll('[data-kiln-tag-undo]').forEach((el) => el.remove());
        delete wrap.dataset.kilnTagInputReady;
      });

      const list = wrap.querySelector('.kiln-tag-input__list') || wrap;
      const entry = wrap.querySelector('.kiln-tag-input__entry');
      const hiddenInput = wrap.querySelector('input[type="hidden"][data-kiln-tag-value]') || wrap.querySelector('input[type="hidden"]');
      if (!entry) return;

      const values = [];
      const undoEnabled = () => wrap.getAttribute('data-kiln-tag-undo') !== 'off';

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

      const buildTagEl = (clean) => {
        const tag = document.createElement('span');
        tag.className = 'kiln-tag kiln-tag--primary';
        tag.dataset.tagVal = clean;
        const textSpan = document.createElement('span');
        textSpan.textContent = clean;
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'kiln-tag__remove';
        removeBtn.disabled = Boolean(entry.disabled);
        removeBtn.setAttribute('aria-label', getI18n(wrap).removeLabel);
        removeBtn.appendChild(createIconSvg('x', 'kiln-icon kiln-icon--sm', wrap));
        removeBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          removeTag(tag, undoEnabled());
        }, tagSig);
        tag.appendChild(textSpan);
        tag.appendChild(removeBtn);
        return tag;
      };

      const mountTag = (text, animate = true) => {
        const clean = text.trim();
        if (!clean || values.includes(clean)) return false;
        values.push(clean);
        const tag = buildTagEl(clean);
        if (list === wrap) insertNodeBefore(wrap, tag, entry);
        else list.appendChild(tag);
        if (animate && !reducedMotion() && typeof tag.animate === 'function') {
          tag.animate(
            [{ opacity: 0, transform: 'scale(0.86)' }, { opacity: 1, transform: 'scale(1)' }],
            { duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          );
        }
        return true;
      };

      const collapseNode = (el) => {
        if (!el || !el.isConnected) return;
        smoothCollapse(el, { axis: 'x', duration: 180 });
      };

      const removeTag = (tagEl, withUndo = false) => {
        if (entry.disabled || entry.readOnly) return;
        const val = tagEl.dataset.tagVal;
        const idx = values.indexOf(val);
        const restoreIdx = idx >= 0 ? idx : values.length;
        if (idx >= 0) values.splice(idx, 1);
        syncHidden(true);

        if (!withUndo) {
          collapseNode(tagEl);
          return;
        }

        const rect = tagEl.getBoundingClientRect();
        const slotWidth = Math.max(58, Math.round(rect.width || tagEl.offsetWidth || 64));
        const i18n = getI18n(wrap);
        const undoBtn = document.createElement('button');
        undoBtn.type = 'button';
        undoBtn.className = 'kiln-tag-undo';
        undoBtn.setAttribute('data-kiln-tag-undo', '');
        undoBtn.setAttribute('aria-label', `${i18n.tagUndoLabel} ${val}`);
        undoBtn.style.width = `${slotWidth}px`;
        undoBtn.appendChild(createIconSvg('rotate-ccw', 'kiln-icon kiln-icon--sm', wrap));
        const labelSpan = document.createElement('span');
        labelSpan.textContent = i18n.tagUndoLabel;
        undoBtn.appendChild(labelSpan);

        insertNodeBefore(tagEl.parentNode || list, undoBtn, tagEl);
        tagEl.remove();

        const timerId = window.setTimeout(() => {
          undoTimers.delete(timerId);
          collapseNode(undoBtn);
        }, 3200);
        undoTimers.add(timerId);

        undoBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          window.clearTimeout(timerId);
          undoTimers.delete(timerId);
          if (!values.includes(val)) {
            const insertAt = Math.min(restoreIdx, values.length);
            values.splice(insertAt, 0, val);
            const restored = buildTagEl(val);
            insertNodeBefore(undoBtn.parentNode || list, restored, undoBtn);
            undoBtn.remove();
            if (!reducedMotion() && typeof restored.animate === 'function') {
              restored.animate(
                [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'scale(1)' }],
                { duration: 160, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
              );
            }
            syncHidden(true);
          } else {
            undoBtn.remove();
          }
        }, tagSig);
      };

      // Adopt any server-rendered tags first (zero hydration CLS), then hydrate missing values from hidden input
      list.querySelectorAll('.kiln-tag[data-tag-val]').forEach((tagEl) => {
        const clean = (tagEl.dataset.tagVal || tagEl.textContent || '').trim();
        if (!clean || values.includes(clean)) return;
        values.push(clean);
        const rmBtn = tagEl.querySelector('.kiln-tag__remove');
        if (rmBtn) {
          rmBtn.disabled = Boolean(entry.disabled || entry.readOnly);
          rmBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            removeTag(tagEl, undoEnabled());
          }, tagSig);
        }
      });
      const initial = (hiddenInput?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
      initial.forEach((v) => mountTag(v, false));
      const initialValues = [...values];
      syncHidden(false);

      wrap.closest?.('form')?.addEventListener('reset', () => {
        queueMicrotask(() => {
          if (tagCtrl.signal.aborted) return;
          undoTimers.forEach((id) => window.clearTimeout(id));
          undoTimers.clear();
          list.querySelectorAll('.kiln-tag[data-tag-val], .kiln-tag-undo').forEach((el) => el.remove());
          values.length = 0;
          initialValues.forEach((v) => mountTag(v, false));
          entry.value = '';
          syncHidden(false);
        });
      }, tagSig);

      const commitEntry = () => {
        if (entry.disabled || entry.readOnly) return;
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
      }, tagSig);
      entry.addEventListener('keydown', (e) => {
        if (entry.disabled || entry.readOnly || e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter' || e.key === ',' || e.key === '，') {
          e.preventDefault();
          commitEntry();
        } else if (e.key === 'Backspace' && entry.value === '') {
          const tags = [...wrap.querySelectorAll('.kiln-tag[data-tag-val]')];
          const last = tags[tags.length - 1];
          if (last) removeTag(last, false);
        }
      }, tagSig);
      entry.addEventListener('blur', commitEntry, tagSig);
    });

    // 3. Repeater (Dynamic Rules / 301 Redirects / Glossary Rows)
    queryAllWithSelf(scope, '[data-kiln-repeater]').forEach((repeater) => {
      if (repeater.dataset.kilnRepeaterReady === 'true') return;
      const list = repeater.querySelector('.kiln-repeater__list');
      const tpl = repeater.querySelector('template[data-kiln-repeater-template]');
      const addBtn = repeater.querySelector('[data-kiln-repeater-add]');
      const countEl = repeater.querySelector('[data-kiln-repeater-count]');
      const minRows = Number(repeater.dataset.minRows || 0);
      if (!list || !tpl) return;
      repeater.dataset.kilnRepeaterReady = 'true';
      const repCtrl = new AbortController();
      const repSig = { signal: repCtrl.signal };
      patternCleanups.set(repeater, () => {
        repCtrl.abort();
        delete repeater.dataset.kilnRepeaterReady;
        repeater.querySelectorAll('[data-kiln-rm-bound]').forEach((b) => delete b.dataset.kilnRmBound);
      });

      let seq = list.querySelectorAll('.kiln-repeater__row').length;

      const syncRows = (emit = false) => {
        const rows = [...list.querySelectorAll('.kiln-repeater__row:not([data-removing="true"])')];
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
          if (row.dataset.removing === 'true') return;
          const activeRows = [...list.querySelectorAll('.kiln-repeater__row:not([data-removing="true"])')];
          if (activeRows.length <= minRows) return;
          const idx = activeRows.indexOf(row);
          row.dataset.removing = 'true';
          btn.disabled = true;
          syncRows(false);
          const finishRemove = () => {
            destroyScope(row);
            row.remove();
            syncRows(true);
            const remaining = [...list.querySelectorAll('.kiln-repeater__row:not([data-removing="true"])')];
            const nextRow = remaining[Math.min(idx, remaining.length - 1)] || null;
            const focusTarget = nextRow?.querySelector('[data-kiln-repeater-remove]:not(:disabled), input:not(:disabled), select:not(:disabled), button:not(:disabled)') || addBtn;
            focusTarget?.focus?.({ preventScroll: true });
          };
          smoothCollapse(row, { axis: 'y', duration: 220, onComplete: finishRemove });
        }, repSig);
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
          const cs = window.getComputedStyle(row);
          const pcs = window.getComputedStyle(list);
          const rowGap = /^(?:inline-)?(?:flex|grid)$/.test(pcs.display || '') ? (parseFloat(pcs.rowGap) || 0) : 0;
          const hasPrev = Boolean(row.previousElementSibling);
          const mt = parseFloat(cs.marginTop) || 0;
          const rect = row.getBoundingClientRect();
          row.style.overflow = 'hidden';
          row.style.boxSizing = 'border-box';
          const anim = row.animate(
            [
              {
                opacity: 0,
                height: '0px',
                minHeight: '0px',
                paddingTop: '0px',
                paddingBottom: '0px',
                borderTopWidth: '0px',
                borderBottomWidth: '0px',
                marginTop: hasPrev && rowGap > 0 ? `${mt - rowGap}px` : `${mt}px`,
                transform: 'translate3d(0, -4px, 0)',
              },
              {
                opacity: 1,
                height: `${rect.height}px`,
                minHeight: '0px',
                paddingTop: cs.paddingTop,
                paddingBottom: cs.paddingBottom,
                borderTopWidth: cs.borderTopWidth,
                borderBottomWidth: cs.borderBottomWidth,
                marginTop: `${mt}px`,
                transform: 'translate3d(0, 0, 0)',
              },
            ],
            { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
          const clean = () => {
            row.style.overflow = '';
            row.style.boxSizing = '';
          };
          anim.onfinish = clean;
          anim.oncancel = clean;
        }
        row.querySelector('input, select, textarea')?.focus?.({ preventScroll: true });
      }, repSig);
    });

    // 4. Media picker with host-provided selection, drag-drop, clipboard paste, lightbox zoom & size guard
    queryAllWithSelf(scope, '[data-kiln-media-picker]').forEach((picker) => {
      if (picker.dataset.kilnMediaReady === 'true') return;
      picker.dataset.kilnMediaReady = 'true';
      if (!picker.hasAttribute('tabindex')) picker.setAttribute('tabindex', '0');

      const thumb = picker.querySelector('.kiln-media-picker__thumb');
      const nameEl = picker.querySelector('.kiln-media-picker__name');
      const hintEl = picker.querySelector('.kiln-media-picker__hint');
      const pickBtn = picker.querySelector('[data-kiln-media-pick]');
      const clearBtn = picker.querySelector('[data-kiln-media-clear]');
      const idInput = picker.querySelector('[data-kiln-media-id]');
      const urlInput = picker.querySelector('[data-kiln-media-url]');
      const i18n = getI18n(picker);
      const emptyName = picker.dataset.kilnEmptyName || i18n.mediaEmptyName;
      const emptyHint = picker.dataset.kilnEmptyHint || hintEl?.textContent || i18n.mediaEmptyHint;
      const maxMb = Number(picker.dataset.kilnMaxMb || 0);

      let objectUrl = null;
      const mediaCtrl = new AbortController();
      const mediaSig = { signal: mediaCtrl.signal };
      const cleanup = () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = null;
        localPreviews.delete(picker);
      };
      patternCleanups.set(picker, () => {
        mediaCtrl.abort();
        cleanup();
        delete picker.dataset.kilnMediaReady;
      });

      const applyMedia = ({ id = '', url = '', filename = '', meta = '' } = {}, emit = true) => {
        if (objectUrl && url !== objectUrl) cleanup();
        if (idInput) idInput.value = String(id || '');
        if (urlInput) urlInput.value = String(url || '');
        const hasMedia = Boolean(url);
        const curI18n = getI18n(picker);
        picker.classList.toggle('has-media', hasMedia);
        picker.classList.remove('is-error');

        if (thumb) {
          if (hasMedia) {
            const image = document.createElement('img');
            image.src = url;
            image.alt = '';
            thumb.replaceChildren(image);
          } else {
            thumb.replaceChildren(createIconSvg('image', 'kiln-icon kiln-icon--lg', picker));
          }
        }
        if (nameEl) nameEl.textContent = hasMedia ? (filename || url.split('/').pop() || curI18n.mediaSelectedName) : emptyName;
        if (hintEl) hintEl.textContent = hasMedia ? (meta || url) : emptyHint;
        if (pickBtn) pickBtn.textContent = hasMedia ? (picker.dataset.kilnReplaceLabel || curI18n.mediaReplaceLabel) : (picker.dataset.kilnPickLabel || curI18n.mediaPickLabel);
        if (clearBtn) clearBtn.hidden = !hasMedia;

        if (emit) {
          (urlInput || idInput || picker).dispatchEvent(new Event('change', { bubbles: true }));
          picker.dispatchEvent(new CustomEvent('kiln:media-change', { bubbles: true, detail: { id, url, filename } }));
        }
      };

      const handleLocalFile = (file) => {
        if (!file) return;
        if (!file.type || !file.type.startsWith('image/')) {
          picker.classList.add('is-error');
          toastApi.show({ type: 'error', title: getI18n(picker).mediaInvalidType, root: picker });
          return;
        }
        if (maxMb > 0 && file.size > maxMb * 1024 * 1024) {
          picker.classList.add('is-error');
          toastApi.show({ type: 'error', title: formatI18n(getI18n(picker).mediaTooLarge, { max: maxMb }), root: picker });
          return;
        }
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = URL.createObjectURL(file);
        localPreviews.set(picker, cleanup);
        const kb = Math.max(1, Math.round(file.size / 1024));
        const fname = file.name || 'clipboard-image.png';
        const fallbackMeta = `${kb} KB · ${getI18n(picker).mediaLocalPreview}`;
        applyMedia({ id: 'local', url: objectUrl, filename: fname, meta: fallbackMeta });
        if (typeof Image === 'function') {
          const probe = new Image();
          probe.onload = () => {
            const currentUrl = urlInput ? urlInput.value : (thumb?.querySelector('img')?.getAttribute('src') || '');
            if (currentUrl === objectUrl && hintEl) {
              hintEl.textContent = `${probe.naturalWidth} × ${probe.naturalHeight} px · ${kb} KB`;
            }
          };
          probe.src = objectUrl;
        }
      };

      // Sync initial media state and clear button visibility
      const initHasMedia = Boolean(urlInput?.value || thumb?.querySelector('img'));
      picker.classList.toggle('has-media', initHasMedia);
      if (clearBtn) clearBtn.hidden = !initHasMedia;

      const triggerPick = () => {
        const ev = new CustomEvent('kiln:media-pick', { bubbles: true, cancelable: true, detail: { apply: applyMedia } });
        if (!picker.dispatchEvent(ev)) return;

        // Static / standalone browser fallback
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.addEventListener('change', () => handleLocalFile(fileInput.files?.[0]));
        fileInput.click();
      };

      pickBtn?.addEventListener('click', triggerPick, mediaSig);

      thumb?.addEventListener('click', () => {
        const img = thumb.querySelector('img');
        const src = urlInput?.value || img?.getAttribute('src') || '';
        if (src) {
          lightboxApi.open([{ src, caption: nameEl?.textContent?.trim() || '' }], 0, thumb);
        } else {
          triggerPick();
        }
      }, mediaSig);

      const initialMedia = {
        id: idInput?.value || '',
        url: urlInput?.value || '',
        filename: nameEl?.textContent?.trim() || '',
        meta: hintEl?.textContent?.trim() || '',
      };
      picker.closest?.('form')?.addEventListener('reset', () => {
        queueMicrotask(() => {
          if (mediaCtrl.signal.aborted) return;
          cleanup();
          applyMedia(initialMedia, false);
        });
      }, mediaSig);

      clearBtn?.addEventListener('click', () => {
        cleanup();
        applyMedia({ id: '', url: '' });
      }, mediaSig);

      picker.addEventListener('dragover', (event) => {
        if (!event.dataTransfer) return;
        event.preventDefault();
        picker.classList.add('is-dragover');
      }, mediaSig);
      picker.addEventListener('dragleave', () => picker.classList.remove('is-dragover'), mediaSig);
      picker.addEventListener('drop', (event) => {
        event.preventDefault();
        picker.classList.remove('is-dragover');
        const file = event.dataTransfer?.files?.[0];
        if (file) handleLocalFile(file);
      }, mediaSig);
      picker.addEventListener('paste', (event) => {
        const item = [...(event.clipboardData?.items || [])].find((it) => it.type && it.type.startsWith('image/'));
        if (!item) return;
        event.preventDefault();
        handleLocalFile(item.getAsFile());
      }, mediaSig);
    });

    // 4b. Sortable Gallery Grid ([data-kiln-gallery])
    queryAllWithSelf(scope, '[data-kiln-gallery]').forEach((grid) => {
      if (grid.dataset.kilnGalleryReady === 'true') return;
      grid.dataset.kilnGalleryReady = 'true';
      let draggingTile = null;

      const syncTiles = (emit = false) => {
        const tiles = [...grid.querySelectorAll(':scope > .kiln-gallery-tile')];
        tiles.forEach((tile, idx) => {
          tile.setAttribute('draggable', 'true');
          const badge = tile.querySelector('.kiln-gallery-tile__badge');
          const action = tile.querySelector('.kiln-gallery-tile__action');
          if (badge) badge.hidden = idx !== 0;
          if (action) action.hidden = idx === 0;
        });
        if (emit) {
          grid.dispatchEvent(new CustomEvent('kiln:gallery-change', { bubbles: true, detail: { count: tiles.length, tiles } }));
        }
      };

      grid.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'touch') return;
        const tile = event.target.closest('.kiln-gallery-tile');
        if (!tile || !grid.contains(tile)) return;
        if (event.target.closest('.kiln-gallery-tile__del, .kiln-gallery-tile__action')) return;
        const ctrlEl = tile.querySelector('.kiln-gallery-tile__del, .kiln-gallery-tile__action:not([hidden])');
        if (ctrlEl && typeof window.getComputedStyle === 'function' && window.getComputedStyle(ctrlEl).opacity === '0' && !tile.classList.contains('is-active')) {
          grid.querySelectorAll('.kiln-gallery-tile.is-active').forEach((t) => t.classList.remove('is-active'));
          tile.classList.add('is-active');
          tile.dataset.kilnTouchJustRevealed = 'true';
          window.setTimeout(() => { delete tile.dataset.kilnTouchJustRevealed; }, 350);
        }
      });

      document.addEventListener('pointerdown', (event) => {
        if (!grid.isConnected) return;
        if (!grid.contains(event.target)) {
          grid.querySelectorAll('.kiln-gallery-tile.is-active').forEach((t) => t.classList.remove('is-active'));
        }
      });

      grid.addEventListener('click', (event) => {
        const revealedTile = event.target.closest('.kiln-gallery-tile[data-kiln-touch-just-revealed="true"]');
        if (revealedTile && !event.target.closest('.kiln-gallery-tile__del, .kiln-gallery-tile__action')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          delete revealedTile.dataset.kilnTouchJustRevealed;
          return;
        }
        const actionBtn = event.target.closest('.kiln-gallery-tile__action');
        if (!actionBtn || !grid.contains(actionBtn)) return;
        const tile = actionBtn.closest('.kiln-gallery-tile');
        const first = grid.querySelector(':scope > .kiln-gallery-tile');
        if (tile && first && tile !== first) {
          grid.insertBefore(tile, first);
          syncTiles(true);
        }
      });

      grid.addEventListener('dragstart', (event) => {
        const tile = event.target.closest('.kiln-gallery-tile');
        if (!tile || !grid.contains(tile)) return;
        draggingTile = tile;
        tile.classList.add('is-dragging');
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      });
      grid.addEventListener('dragend', () => {
        draggingTile = null;
        grid.querySelectorAll('.kiln-gallery-tile').forEach((t) => t.classList.remove('is-dragging', 'is-drop-target'));
      });
      grid.addEventListener('dragover', (event) => {
        if (!draggingTile) return;
        const target = event.target.closest('.kiln-gallery-tile');
        if (!target || target === draggingTile || !grid.contains(target)) return;
        event.preventDefault();
        grid.querySelectorAll('.kiln-gallery-tile.is-drop-target').forEach((t) => { if (t !== target) t.classList.remove('is-drop-target'); });
        target.classList.add('is-drop-target');
      });
      grid.addEventListener('dragleave', (event) => {
        const target = event.target.closest('.kiln-gallery-tile');
        if (target) target.classList.remove('is-drop-target');
      });
      grid.addEventListener('drop', (event) => {
        if (!draggingTile) return;
        const target = event.target.closest('.kiln-gallery-tile');
        if (!target || target === draggingTile || !grid.contains(target)) return;
        event.preventDefault();
        const tiles = [...grid.querySelectorAll(':scope > .kiln-gallery-tile')];
        const fromIdx = tiles.indexOf(draggingTile);
        const toIdx = tiles.indexOf(target);
        if (fromIdx !== -1 && toIdx !== -1) {
          grid.insertBefore(draggingTile, fromIdx < toIdx ? target.nextSibling : target);
          syncTiles(true);
        }
        draggingTile.classList.remove('is-dragging');
        target.classList.remove('is-drop-target');
        draggingTile = null;
      });

      syncTiles(false);
    });

    // 5. Color Input (Native Swatch + Hex Input + Preset Dots + WCAG White-Text Contrast Guard)
    queryAllWithSelf(scope, '[data-kiln-color]').forEach((wrap) => {
      if (wrap.dataset.kilnColorReady === 'true') return;
      wrap.dataset.kilnColorReady = 'true';
      const colorCtrl = new AbortController();
      const colorSig = { signal: colorCtrl.signal };

      const native = wrap.querySelector('input[type="color"]');
      const hexInput = wrap.querySelector('.kiln-color__hex');
      const swatch = wrap.querySelector('.kiln-color__swatch');
      const presets = [...wrap.querySelectorAll('[data-kiln-color-preset]')];
      let currentHex = '#3b5bdb';
      let guardEl = null;
      let guardTextEl = null;

      patternCleanups.set(wrap, () => {
        colorCtrl.abort();
        guardEl?.remove();
        guardEl = null;
        guardTextEl = null;
        delete wrap.dataset.kilnColorReady;
      });

      const isColorDisabled = () => Boolean(hexInput?.disabled || native?.disabled);
      const syncDisabled = () => {
        const dis = isColorDisabled();
        presets.forEach((btn) => { btn.disabled = dis; });
        const fixBtn = guardEl?.querySelector('.kiln-color__fix');
        if (fixBtn) fixBtn.disabled = dis;
      };

      const ensureGuardEl = () => {
        if (guardEl) return guardEl;
        const i18n = getI18n(wrap);
        guardEl = document.createElement('div');
        guardEl.className = 'kiln-color__guard';
        guardEl.hidden = true;
        guardEl.appendChild(createIconSvg('triangle-alert', 'kiln-icon kiln-icon--sm', wrap));
        guardTextEl = document.createElement('span');
        guardEl.appendChild(guardTextEl);
        const fixBtn = document.createElement('button');
        fixBtn.type = 'button';
        fixBtn.className = 'kiln-color__fix';
        fixBtn.textContent = i18n.colorContrastFix;
        fixBtn.disabled = isColorDisabled();
        fixBtn.addEventListener('click', () => {
          if (isColorDisabled()) return;
          setColor(darkenToWhiteAA(currentHex), true);
        }, colorSig);
        guardEl.appendChild(fixBtn);
        wrap.appendChild(guardEl);
        return guardEl;
      };

      const syncContrastGuard = (hex) => {
        if (wrap.getAttribute('data-kiln-color-guard') === 'off') {
          if (guardEl) guardEl.hidden = true;
          return;
        }
        const ratio = whiteContrastRatio(hex);
        if (ratio < 4.5) {
          const el = ensureGuardEl();
          if (guardTextEl) guardTextEl.textContent = `${getI18n(wrap).colorContrastWarn} (${ratio.toFixed(1)}:1)`;
          el.hidden = false;
        } else if (guardEl) {
          guardEl.hidden = true;
        }
      };

      const setColor = (raw, emit = true) => {
        const hex = normalizeHex(raw);
        if (!hex) return;
        currentHex = hex;
        if (native && native.value.toLowerCase() !== hex) native.value = hex;
        if (hexInput && hexInput.value.toLowerCase() !== hex) hexInput.value = hex;
        if (swatch) swatch.style.setProperty('--kiln-swatch', hex);
        presets.forEach((btn) => {
          btn.classList.toggle('is-active', normalizeHex(btn.dataset.kilnColorPreset) === hex);
        });
        syncContrastGuard(hex);
        if (emit) {
          (hexInput || native)?.dispatchEvent(new Event('change', { bubbles: true }));
          wrap.dispatchEvent(new CustomEvent('kiln:color-change', { bubbles: true, detail: { value: hex } }));
        }
      };

      const initialColor = normalizeHex(hexInput?.value || native?.value || '#3b5bdb') || '#3b5bdb';
      setColor(initialColor, false);
      syncDisabled();

      wrap.closest?.('form')?.addEventListener('reset', () => {
        queueMicrotask(() => {
          if (colorCtrl.signal.aborted) return;
          setColor(hexInput?.value || native?.value || initialColor, false);
        });
      }, colorSig);

      native?.addEventListener('input', () => { if (!isColorDisabled()) setColor(native.value, true); }, colorSig);
      hexInput?.addEventListener('input', () => {
        if (isColorDisabled()) return;
        const raw = hexInput.value.trim();
        if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
          const hex = normalizeHex(raw);
          if (hex) setColor(hex, true);
        }
      }, colorSig);
      hexInput?.addEventListener('blur', () => {
        if (isColorDisabled()) return;
        const hex = normalizeHex(hexInput.value);
        if (hex) setColor(hex, true);
        else hexInput.value = native?.value || '#3b5bdb';
      }, colorSig);
      presets.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isColorDisabled()) return;
          setColor(btn.dataset.kilnColorPreset, true);
        }, colorSig);
      });
    });

    // 6. SEO Character Length Meter
    queryAllWithSelf(scope, '[data-kiln-meter-for]').forEach((meter) => {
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
        const i18n = getI18n(meter);
        const len = (target.value || '').trim().length;
        const pct = Math.min(100, Math.round((len / max) * 100));
        let state = 'low';
        let label = i18n.meterLow;
        if (len > max) {
          state = 'over';
          label = i18n.meterOver;
        } else if (len > idealMax) {
          state = 'warn';
          label = i18n.meterWarn;
        } else if (len >= min) {
          state = 'good';
          label = i18n.meterGood;
        } else if (len === 0) {
          label = i18n.meterEmpty;
        }
        meter.dataset.state = state;
        if (countEl) countEl.textContent = `${len} / ${idealMax} ${i18n.meterCharsUnit}`;
        if (statusEl) statusEl.textContent = label;
        if (fillEl) fillEl.style.setProperty('--kiln-meter-pct', `${pct}%`);
      };

      const meterCtrl = new AbortController();
      patternCleanups.set(meter, () => {
        meterCtrl.abort();
        delete meter.dataset.kilnMeterReady;
      });
      target.addEventListener('input', update, { signal: meterCtrl.signal });
      target.form?.addEventListener('reset', () => window.setTimeout(() => { if (!meterCtrl.signal.aborted) update(); }, 0), { signal: meterCtrl.signal });
      update();
    });

    // 7. Live SEO SERP Preview Card
    queryAllWithSelf(scope, '[data-kiln-serp]').forEach((serp) => {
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
        const i18n = getI18n(serp);
        if (titleSrc && titleOut) {
          titleOut.textContent = titleSrc.value.trim() || serp.dataset.fallbackTitle || i18n.serpFallbackTitle;
        }
        if (slugSrc && urlOut) {
          const slug = slugSrc.value.trim().replace(/^\/+/, '');
          urlOut.textContent = `${baseUrl}${slug}`;
        }
        if (descSrc && descOut) {
          descOut.textContent = descSrc.value.trim() || serp.dataset.fallbackDesc || i18n.serpFallbackDesc;
        }
      };

      const serpCtrl = new AbortController();
      patternCleanups.set(serp, () => {
        serpCtrl.abort();
        delete serp.dataset.kilnSerpReady;
      });
      [titleSrc, slugSrc, descSrc].forEach((el) => el?.addEventListener('input', sync, { signal: serpCtrl.signal }));
      (titleSrc?.form || slugSrc?.form || descSrc?.form)?.addEventListener('reset', () => window.setTimeout(() => { if (!serpCtrl.signal.aborted) sync(); }, 0), { signal: serpCtrl.signal });
      sync();
    });

    // 8. Unified Card-Top Status Tabs ([data-kiln-card-tabs]) with GPU Sliding Pill Thumb
    queryAllWithSelf(scope, '[data-kiln-card-tabs]').forEach((group) => {
      const list = group.querySelector('.kiln-card__tabs-list');
      if (group.dataset.kilnCardTabsReady === 'true') return resizeMounts.get(list)?.();
      group.dataset.kilnCardTabsReady = 'true';
      const tabs = [...group.querySelectorAll('.kiln-card__tab')];
      if (!tabs.length) {
        delete group.dataset.kilnCardTabsReady;
        return;
      }

      const cardTabsCtrl = new AbortController();
      const cardTabsSig = { signal: cardTabsCtrl.signal };
      let thumb = null;
      if (list) {
        thumb = document.createElement('span');
        thumb.className = 'kiln-card__tabs-thumb is-instant';
        thumb.setAttribute('aria-hidden', 'true');
        list.appendChild(thumb);
      }

      patternCleanups.set(group, () => {
        cardTabsCtrl.abort();
        thumb?.remove();
        list?.classList.remove('has-thumb');
        delete group.dataset.kilnCardTabsReady;
      });

      const syncThumb = (instant = false) => {
        if (!thumb || !list) return;
        const activeBtn = tabs.find(
          (b) => b.classList.contains('is-active') || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true'
        );
        if (!activeBtn || (activeBtn.offsetWidth === 0 && activeBtn.offsetHeight === 0)) return;
        list.classList.add('has-thumb');
        thumb.classList.toggle('is-instant', instant || reducedMotion());
        thumb.style.width = `${activeBtn.offsetWidth}px`;
        thumb.style.height = `${activeBtn.offsetHeight}px`;
        thumb.style.transform = `translate(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px)`;
        if (instant) {
          void thumb.offsetWidth;
          thumb.classList.remove('is-instant');
        }
      };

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
        syncThumb(false);
        if (focus) btn.focus();
        group.dispatchEvent(new CustomEvent('kiln:change', {
          bubbles: true,
          detail: { value: btn.dataset.value ?? btn.textContent?.trim() ?? '' },
        }));
      };

      tabs.forEach((btn) => {
        btn.addEventListener('click', () => selectTab(btn), cardTabsSig);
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
        }, cardTabsSig);
      });

      if (list) watchSize(list, () => syncThumb(true));
      syncThumb(true);
      window.requestAnimationFrame(() => syncThumb(true));
    });

    // 10. Declarative Lightbox Triggers ([data-kiln-lightbox])
    queryAllWithSelf(scope, '[data-kiln-lightbox]').forEach((el) => {
      if (el.dataset.kilnLightboxReady === 'true') return;
      el.dataset.kilnLightboxReady = 'true';
      if (!el.matches('button, a, input')) {
        if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
        if (!el.hasAttribute('role') && !el.querySelector('button, a, input')) el.setAttribute('role', 'button');
        el.addEventListener('keydown', (event) => {
          if (event.target !== el || !['Enter', ' '].includes(event.key)) return;
          event.preventDefault();
          el.click();
        });
      }
      el.addEventListener('click', (event) => {
        if (el.classList.contains('is-error')) return;
        const control = event.target.closest('button, a, input, [data-kiln-lightbox-ignore]');
        if (control && control !== el) return;
        event.preventDefault();
        const src = el.getAttribute('data-kiln-lightbox') || el.querySelector('img')?.getAttribute('src') || '';
        if (!src) return;
        const group = el.getAttribute('data-kiln-lightbox-group');
        if (group) {
          const nodes = [...(el.closest('.kiln-admin, .kiln-modal, .kiln-drawer') || document).querySelectorAll(`[data-kiln-lightbox-group="${CSS.escape(group)}"]`)].filter((n) => !n.classList.contains('is-error'));
          const items = nodes.map((n) => ({
            src: n.getAttribute('data-kiln-lightbox') || n.querySelector('img')?.getAttribute('src') || '',
            caption: n.getAttribute('data-kiln-lightbox-caption') || n.querySelector('img')?.getAttribute('alt') || '',
          })).filter((it) => it.src);
          const idx = Math.max(0, nodes.indexOf(el));
          lightboxApi.open(items, idx, el);
        } else {
          lightboxApi.open([{ src, caption: el.getAttribute('data-kiln-lightbox-caption') || el.querySelector('img')?.getAttribute('alt') || '' }], 0, el);
        }
      });
    });

    // 11. Avatar broken-image fallback (.kiln-avatar[data-kiln-fallback] img)
    queryAllWithSelf(scope, '.kiln-avatar[data-kiln-fallback]').forEach((avatar) => {
      if (avatar.dataset.kilnFallbackReady === 'true') return;
      const img = avatar.querySelector('img');
      if (!img) return;
      avatar.dataset.kilnFallbackReady = 'true';
      const applyFallback = () => {
        const text = (avatar.getAttribute('data-kiln-fallback') || '').trim();
        if (!text) return;
        img.hidden = true;
        if (!avatar.querySelector('[data-kiln-avatar-text]')) {
          const span = document.createElement('span');
          span.setAttribute('data-kiln-avatar-text', 'true');
          span.textContent = text;
          avatar.appendChild(span);
        }
      };
      if (img.complete && img.naturalWidth === 0) applyFallback();
      img.addEventListener('error', applyFallback, { once: true });
    });

    // 12. Image broken-image fallback (.kiln-image img)
    queryAllWithSelf(scope, '.kiln-image').forEach((frame) => {
      if (frame.dataset.kilnImageReady === 'true') return;
      const img = frame.querySelector('img');
      if (!img) return;
      frame.dataset.kilnImageReady = 'true';
      const markError = () => frame.classList.add('is-error');
      const clearError = () => frame.classList.remove('is-error');
      if (img.complete && img.naturalWidth === 0) markError();
      img.addEventListener('error', markError);
      img.addEventListener('load', clearError);
    });
  });
})();

/* Full-screen Image Lightbox (zero-dependency, prev/next/zoom/rotate/esc) */
const lightboxApi = (() => {
  let root = null;
  let items = [];
  let index = 0;
  let scale = 1;
  let rotate = 0;
  const MIN_SCALE = 0.5;
  const MAX_SCALE = 4;

  function applyTransform() {
    if (!root) return;
    const img = root.querySelector('[data-lb-img]');
    const label = root.querySelector('[data-lb-scale]');
    if (img) {
      img.style.transform = `scale(${scale}) rotate(${rotate}deg)`;
      img.classList.toggle('is-zoomed', scale > 1);
    }
    if (label) label.textContent = `${Math.round(scale * 100)}%`;
  }

  function resetTransform() {
    scale = 1;
    rotate = 0;
    applyTransform();
  }

  function zoomBy(delta) {
    scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Math.round((scale + delta) * 100) / 100));
    applyTransform();
  }

  function rotateStep() {
    rotate = (rotate - 90) % 360;
    applyTransform();
  }

  function ensureRoot() {
    if (root && root.isConnected) return root;
    root = document.createElement('div');
    root.className = 'kiln-lightbox';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', t('previewLabel'));
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('inert', '');
    root.innerHTML =
      `<button type="button" class="kiln-lightbox__close" data-lb-close aria-label="${t('closeDialog')}">${iconMarkup('x')}</button>` +
      `<button type="button" class="kiln-lightbox__nav kiln-lightbox__nav--prev" data-lb-prev aria-label="${t('previousImage')}" hidden>${iconMarkup('chevron-left')}</button>` +
      `<div class="kiln-lightbox__stage"><img class="kiln-lightbox__img" data-lb-img alt=""></div>` +
      `<button type="button" class="kiln-lightbox__nav kiln-lightbox__nav--next" data-lb-next aria-label="${t('nextImage')}" hidden>${iconMarkup('chevron-right')}</button>` +
      `<div class="kiln-lightbox__bar">` +
        `<span class="kiln-lightbox__caption" data-lb-caption></span>` +
        `<span class="kiln-lightbox__counter" data-lb-counter></span>` +
        `<div class="kiln-lightbox__tools">` +
          `<button type="button" class="kiln-lightbox__tool" data-lb-zoom-out aria-label="${t('zoomOut')}">${iconMarkup('minus')}</button>` +
          `<span class="kiln-lightbox__scale" data-lb-scale>100%</span>` +
          `<button type="button" class="kiln-lightbox__tool" data-lb-zoom-in aria-label="${t('zoomIn')}">${iconMarkup('plus')}</button>` +
          `<button type="button" class="kiln-lightbox__tool" data-lb-rotate aria-label="${t('rotateLeft')}">${iconMarkup('rotate-ccw')}</button>` +
          `<button type="button" class="kiln-lightbox__tool" data-lb-reset aria-label="${t('resetZoom')}">${iconMarkup('refresh-cw')}</button>` +
        `</div>` +
      `</div>`;

    root.addEventListener('click', (event) => {
      if (event.target === root || event.target.closest('[data-lb-close]')) {
        close();
      } else if (event.target.closest('[data-lb-prev]')) {
        step(-1);
      } else if (event.target.closest('[data-lb-next]')) {
        step(1);
      } else if (event.target.closest('[data-lb-zoom-in]')) {
        zoomBy(0.25);
      } else if (event.target.closest('[data-lb-zoom-out]')) {
        zoomBy(-0.25);
      } else if (event.target.closest('[data-lb-rotate]')) {
        rotateStep();
      } else if (event.target.closest('[data-lb-reset]')) {
        resetTransform();
      }
    });

    root.querySelector('[data-lb-img]')?.addEventListener('dblclick', () => {
      scale = scale > 1 ? 1 : 2;
      applyTransform();
    });

    root.addEventListener('wheel', (event) => {
      if (root.getAttribute('aria-hidden') !== 'false') return;
      event.preventDefault();
      zoomBy(event.deltaY < 0 ? 0.25 : -0.25);
    }, { passive: false });

    root.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        step(1);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        zoomBy(0.25);
      } else if (event.key === '-') {
        event.preventDefault();
        zoomBy(-0.25);
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        rotateStep();
      } else if (event.key === '0') {
        event.preventDefault();
        resetTransform();
      }
    });

    root.addEventListener('kiln:modal-close', () => {
      items = [];
      resetTransform();
      root.querySelector('[data-lb-img]').removeAttribute('src');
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
    resetTransform();
  }

  function step(delta) {
    if (items.length <= 1) return;
    index = (index + delta + items.length) % items.length;
    render();
  }

  function open(input, startIndex = 0, trigger = document.activeElement) {
    const list = (Array.isArray(input) ? input : [input])
      .map((it) => (typeof it === 'string' ? { src: it, caption: '' } : it))
      .filter((it) => it && it.src);
    if (!list.length) return;
    items = list;
    index = Math.max(0, Math.min(Number(startIndex) || 0, items.length - 1));
    const el = ensureRoot();
    render();
    const owner = feedbackRoot(sourceRoot(trigger));
    el.setAttribute('aria-label', t('previewLabel', owner));
    for (const [control, key] of [
      ['close', 'closeDialog'],
      ['prev', 'previousImage'],
      ['next', 'nextImage'],
      ['zoom-in', 'zoomIn'],
      ['zoom-out', 'zoomOut'],
      ['rotate', 'rotateLeft'],
      ['reset', 'resetZoom'],
    ]) {
      el.querySelector('[data-lb-' + control + ']').setAttribute('aria-label', t(key, owner));
    }
    overlayEngine.modal.open(el, trigger, owner);
  }

  function close() {
    if (root && overlayEngine.modal.getActive() === root) overlayEngine.modal.close();
  }

  return { open, close };
})();
