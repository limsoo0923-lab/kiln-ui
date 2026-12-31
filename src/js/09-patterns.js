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
  const cardTabsSyncs = new WeakMap();
  const nowMs = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
  const emitCustom = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
  const fire = (el, type) => el?.dispatchEvent(new Event(type, { bubbles: true }));
  const qsa = (el, sel) => [...(el?.querySelectorAll?.(sel) || [])];
  const iconSm = (name, root) => createIconSvg(name, 'kiln-icon kiln-icon--sm', root);
  const mk = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (tag === 'button') el.type = 'button';
    if (text != null) el.textContent = text;
    return el;
  };
  const mountPattern = (el, key, extra) => {
    el.dataset[key] = 'true';
    const ctrl = new AbortController();
    patternCleanups.set(el, () => {
      ctrl.abort();
      extra?.();
      delete el.dataset[key];
    });
    return { signal: ctrl.signal };
  };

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
    saveBarAnims.get(bar)?.cancel();
    saveBarAnims.delete(bar);
    if (bar.hidden !== show) return;
    if (show) bar.hidden = false;
    if (reducedMotion() || typeof bar.animate !== 'function') {
      bar.hidden = !show;
      return;
    }
    const anim = bar.animate(
      show
        ? [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }]
        : [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(10px)' }],
      show
        ? { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
        : { duration: 160, easing: 'cubic-bezier(0.4, 0, 0.85, 0.15)' }
    );
    saveBarAnims.set(bar, anim);
    anim.onfinish = () => {
      if (!show) bar.hidden = true;
      saveBarAnims.delete(bar);
    };
  }

  function normalizeHex(raw) {
    const c = String(raw || '').trim().replace(/^#/, '').toLowerCase();
    return /^[0-9a-f]{3}$/.test(c) ? `#${c[0]}${c[0]}${c[1]}${c[1]}${c[2]}${c[2]}` : /^[0-9a-f]{6}$/.test(c) ? `#${c}` : null;
  }

  function hexToRgb(hex) {
    const norm = normalizeHex(hex);
    return norm ? [1, 3, 5].map((i) => parseInt(norm.slice(i, i + 2), 16)) : null;
  }

  function whiteContrastRatio(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 21;
    const lin = rgb.map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 1.05 / (0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2] + 0.05);
  }

  function darkenToWhiteAA(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return '#3b5bdb';
    const scaleHex = (k) => `#${rgb.map((c) => Math.max(0, Math.min(255, Math.round(c * k))).toString(16).padStart(2, '0')).join('')}`;
    let lo = 0, hi = 1;
    for (let i = 0; i < 18; i += 1) {
      const mid = (lo + hi) / 2;
      if (whiteContrastRatio(scaleHex(mid)) >= 4.55) lo = mid;
      else hi = mid;
    }
    while (lo > 0.01 && whiteContrastRatio(scaleHex(lo)) < 4.5) lo = Math.max(0, lo - 0.005);
    return scaleHex(lo);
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
      const sig = mountPattern(bar, 'kilnSaveBarReady');
      bar.hidden = form.dataset.dirty !== 'true';
      form.addEventListener('kiln:dirty-change', (e) => setSaveBarVisible(bar, Boolean(e.detail?.dirty)), sig);
    });

    // 2. Tag Input / Token Field (with in-place 3.2s undo slot on click removal)
    queryAllWithSelf(scope, '[data-kiln-tag-input]').forEach((wrap) => {
      if (wrap.dataset.kilnTagInputReady === 'true') return;
      const undoTimers = new Set();
      const clearUndoTimers = () => { undoTimers.forEach((id) => window.clearTimeout(id)); undoTimers.clear(); };
      const popIn = (el, dur = 180) => {
        if (!reducedMotion() && typeof el.animate === 'function') {
          el.animate([{ opacity: 0, transform: 'scale(0.88)' }, { opacity: 1, transform: 'scale(1)' }], { duration: dur, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        }
      };
      const tagSig = mountPattern(wrap, 'kilnTagInputReady', () => {
        clearUndoTimers();
        qsa(wrap, '[data-kiln-tag-undo]').forEach((el) => el.remove());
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
          if (emit) { fire(hiddenInput, 'input'); fire(hiddenInput, 'change'); }
        }
        if (emit) emitCustom(wrap, 'kiln:tags-change', { values: [...values] });
      };

      const buildTagEl = (clean) => {
        const tag = mk('span', 'kiln-tag kiln-tag--primary');
        tag.dataset.tagVal = clean;
        const removeBtn = mk('button', 'kiln-tag__remove');
        removeBtn.disabled = Boolean(entry.disabled);
        removeBtn.setAttribute('aria-label', getI18n(wrap).removeLabel);
        removeBtn.appendChild(iconSm('x', wrap));
        removeBtn?.addEventListener('click', (ev) => { ev.stopPropagation(); removeTag(tag, undoEnabled()); }, tagSig);
        tag.appendChild(mk('span', '', clean));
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
        if (animate) popIn(tag, 180);
        return true;
      };

      const collapseNode = (el) => { if (el?.isConnected) smoothCollapse(el, { axis: 'x', duration: 180 }); };

      const removeTag = (tagEl, withUndo = false) => {
        if (entry.disabled || entry.readOnly) return;
        const val = tagEl.dataset.tagVal;
        const idx = values.indexOf(val);
        const restoreIdx = idx >= 0 ? idx : values.length;
        if (idx >= 0) values.splice(idx, 1);
        syncHidden(true);
        if (!withUndo) { collapseNode(tagEl); return; }

        const slotWidth = Math.max(58, Math.round(tagEl.getBoundingClientRect().width || tagEl.offsetWidth || 64));
        const i18n = getI18n(wrap);
        const undoBtn = mk('button', 'kiln-tag-undo');
        undoBtn.setAttribute('data-kiln-tag-undo', '');
        undoBtn.setAttribute('aria-label', `${i18n.tagUndoLabel} ${val}`);
        undoBtn.style.width = `${slotWidth}px`;
        undoBtn.appendChild(iconSm('rotate-ccw', wrap));
        undoBtn.appendChild(mk('span', '', i18n.tagUndoLabel));

        insertNodeBefore(tagEl.parentNode || list, undoBtn, tagEl);
        tagEl.remove();

        const timerId = window.setTimeout(() => { undoTimers.delete(timerId); collapseNode(undoBtn); }, 3200);
        undoTimers.add(timerId);

        undoBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          window.clearTimeout(timerId);
          undoTimers.delete(timerId);
          if (!values.includes(val)) {
            values.splice(Math.min(restoreIdx, values.length), 0, val);
            const restored = buildTagEl(val);
            insertNodeBefore(undoBtn.parentNode || list, restored, undoBtn);
            undoBtn.remove();
            popIn(restored, 160);
            syncHidden(true);
          } else {
            undoBtn.remove();
          }
        }, tagSig);
      };

      // Adopt any server-rendered tags first (zero hydration CLS), then hydrate missing values from hidden input
      qsa(list, '.kiln-tag[data-tag-val]').forEach((tagEl) => {
        const clean = (tagEl.dataset.tagVal || tagEl.textContent || '').trim();
        if (!clean || values.includes(clean)) return;
        values.push(clean);
        const rmBtn = tagEl.querySelector('.kiln-tag__remove');
        if (rmBtn) {
          rmBtn.disabled = Boolean(entry.disabled || entry.readOnly);
          const customLabel = (rmBtn.dataset?.removeLabel || rmBtn.getAttribute('data-remove-label') || '').trim();
          const curAria = (rmBtn.getAttribute('aria-label') || '').trim();
          if (customLabel || !curAria || curAria === enI18n.removeLabel || curAria === defaultI18n.removeLabel) {
            rmBtn.setAttribute('aria-label', customLabel || getI18n(wrap).removeLabel);
          }
          rmBtn.addEventListener('click', (ev) => { ev.stopPropagation(); removeTag(tagEl, undoEnabled()); }, tagSig);
        }
      });
      (hiddenInput?.value || '').split(',').map((s) => s.trim()).filter(Boolean).forEach((v) => mountTag(v, false));
      const initialValues = [...values];
      syncHidden(false);

      (wrap.closest?.('form'))?.addEventListener('reset', () => {
        queueMicrotask(() => {
          if (tagSig.signal.aborted) return;
          clearUndoTimers();
          qsa(list, '.kiln-tag[data-tag-val], .kiln-tag-undo').forEach((el) => el.remove());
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
        raw.split(/[,，\n]+/).forEach((part) => { if (mountTag(part, true)) added = true; });
        entry.value = '';
        if (added) syncHidden(true);
      };

      wrap.addEventListener('click', (e) => { if (e.target === wrap) entry.focus(); }, tagSig);
      entry.addEventListener('keydown', (e) => {
        if (entry.disabled || entry.readOnly || e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter' || e.key === ',' || e.key === '，') {
          e.preventDefault();
          commitEntry();
        } else if (e.key === 'Backspace' && entry.value === '') {
          const tags = qsa(wrap, '.kiln-tag[data-tag-val]');
          if (tags.length) removeTag(tags[tags.length - 1], false);
        }
      }, tagSig);
      entry.addEventListener('blur', commitEntry, tagSig);
    });

    // 3. Repeater (Dynamic Rules / 301 Redirects / Glossary Rows)
    function snapshotDeclarativeNode(node, replaceIdx = '') {
      if (!node) return null;
      if (node.nodeType === 3) return document.createTextNode?.(node.nodeValue || '') || null;
      if ((node.nodeType && node.nodeType !== 1) || !node.tagName) return null;
      if (node.classList?.contains('kiln-listbox') || node.classList?.contains('kiln-combobox')) {
        const inner = [...(node.children || [])].find((c) => c.tagName === 'SELECT') || node.querySelector?.('select');
        if (inner) return snapshotDeclarativeNode(inner, replaceIdx);
      }
      if (
        node.hasAttribute?.('data-kiln-tag-undo') ||
        ['segmented__thumb', 'tabs__ink', 'card__tabs-thumb', 'date-picker__trigger', 'date-picker__clear', 'date-range__trigger', 'date-range__clear']
          .some((s) => node.classList?.contains('kiln-' + s))
      ) return null;

      const tag = node.tagName;
      const clone = node.namespaceURI === 'http://www.w3.org/2000/svg' && document.createElementNS
        ? document.createElementNS('http://www.w3.org/2000/svg', tag.toLowerCase())
        : document.createElement(tag.toLowerCase());
      const stripHydrated =
        (tag === 'SELECT' && (node.hasAttribute?.('data-kiln-listbox') || node.hasAttribute?.('data-kiln-combobox'))) ||
        (tag === 'INPUT' && (node.type || node.getAttribute?.('type') || '').toLowerCase() !== 'hidden' && Boolean(node.closest?.('[data-kiln-date-picker], [data-kiln-date-range]')));

      const copyAttr = (k, v) => {
        if (k && !/^(?:data-kiln-(?:.*-ready|rm-bound)|data-removing|class)$/i.test(k) && !(stripHydrated && /^(?:aria-hidden|tabindex|hidden)$/.test(k))) {
          clone.setAttribute(k, replaceIdx && typeof v === 'string' && v.includes('__INDEX__') ? v.replace(/__INDEX__/g, replaceIdx) : v);
        }
      };
      const attrs = typeof node.attributes?.entries === 'function' && typeof node.attributes?.get === 'function'
        ? node.attributes.entries()
        : (node.attributes?.[Symbol.iterator] ? node.attributes : []);
      for (const a of attrs) {
        if (Array.isArray(a)) copyAttr(a[0], a[1]);
        else copyAttr(a.name, a.value);
      }

      const rawCls = (typeof node.className === 'string' ? node.className : (node.getAttribute?.('class') || node.className?.baseVal)) || '';
      if (rawCls) {
        const cls = rawCls.split(/\s+/).filter((c) => c && !/^(?:has-thumb|has-ink|is-removing|is-dirty)$/.test(c)).join(' ');
        if (cls) {
          clone.setAttribute('class', cls);
          if (typeof clone.className === 'string') {
            try { clone.className = cls; } catch { /* readonly className getter */ }
          }
        } else {
          clone.removeAttribute?.('class');
        }
      }
      if (!stripHydrated && (node.hidden || node.hasAttribute?.('hidden'))) clone.hidden = true;
      if (node.disabled || node.hasAttribute?.('disabled')) clone.disabled = true;
      if (typeof node._text === 'string' && node._text) clone._text = node._text;

      for (const child of node.childNodes || node.children || []) {
        if (child?.parentNode && child.parentNode !== node) continue;
        const c = snapshotDeclarativeNode(child, replaceIdx);
        if (c) clone.appendChild(c);
      }

      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        const val = node.value ?? node.getAttribute?.('value') ?? '';
        clone.value = clone.defaultValue = val;
        if (tag === 'INPUT') clone.checked = clone.defaultChecked = Boolean(node.checked || node.hasAttribute?.('checked'));
      } else if (tag === 'OPTION') {
        const sel = node.selected !== undefined ? Boolean(node.selected) : Boolean(node.hasAttribute?.('selected'));
        clone.selected = clone.defaultSelected = sel;
        if (sel) clone.setAttribute('selected', ''); else clone.removeAttribute('selected');
      } else if (tag === 'SELECT' && node.value !== undefined) {
        clone.value = node.value;
      }
      return clone;
    }

    queryAllWithSelf(scope, '[data-kiln-repeater]').forEach((repeater) => {
      if (repeater.dataset.kilnRepeaterReady === 'true') return;
      const list = repeater.querySelector('.kiln-repeater__list');
      const tpl = repeater.querySelector('template[data-kiln-repeater-template]');
      const addBtn = repeater.querySelector('[data-kiln-repeater-add]');
      const countEl = repeater.querySelector('[data-kiln-repeater-count]');
      if (!list || !tpl) return;
      const getMinRows = () => Math.max(0, Number(repeater.dataset.minRows || 0) || 0);
      const getMaxRows = () => {
        const raw = Number(repeater.dataset.maxRows);
        return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : Infinity;
      };
      const repSig = mountPattern(repeater, 'kilnRepeaterReady', () => {
        qsa(repeater, '[data-kiln-rm-bound]').forEach((b) => delete b.dataset.kilnRmBound);
      });

      const getActiveRows = () => qsa(list, '.kiln-repeater__row:not([data-removing="true"])');
      const initialRowSnapshots = qsa(list, '.kiln-repeater__row').map((r) => snapshotDeclarativeNode(r)).filter(Boolean);
      let seq = initialRowSnapshots.length;

      const syncRows = (emit = false) => {
        const rows = getActiveRows();
        const minRows = getMinRows();
        if (countEl) countEl.textContent = String(rows.length);
        rows.forEach((row) => {
          const rm = row.querySelector('[data-kiln-repeater-remove]');
          if (rm) rm.disabled = rows.length <= minRows;
        });
        if (addBtn) addBtn.disabled = repeater.hasAttribute('data-disabled') || rows.length >= getMaxRows();
        if (emit) {
          fire(repeater, 'change');
          emitCustom(repeater, 'kiln:repeater-change', { count: rows.length });
        }
      };

      const bindRemove = (row) => {
        const btn = row.querySelector('[data-kiln-repeater-remove]');
        if (!btn || btn.dataset.kilnRmBound === 'true') return;
        btn.dataset.kilnRmBound = 'true';
        btn.addEventListener('click', () => {
          if (row.dataset.removing === 'true') return;
          const activeRows = getActiveRows();
          if (activeRows.length <= getMinRows()) return;
          const idx = activeRows.indexOf(row);
          row.dataset.removing = 'true';
          btn.disabled = true;
          syncRows(false);
          smoothCollapse(row, {
            axis: 'y',
            duration: 220,
            onComplete: () => {
              destroyScope(row);
              row.remove();
              syncRows(true);
              const remaining = getActiveRows();
              const nextRow = remaining[Math.min(idx, remaining.length - 1)] || null;
              (nextRow?.querySelector('[data-kiln-repeater-remove]:not(:disabled), input:not(:disabled), select:not(:disabled), button:not(:disabled)') || addBtn)
                ?.focus?.({ preventScroll: true });
            },
          });
        }, repSig);
      };

      qsa(list, '.kiln-repeater__row').forEach(bindRemove);
      syncRows(false);

      const ownerForm = repeater.closest?.('form') || null;
      if (ownerForm) {
        let resetPending = false;
        const restoreInitialRows = () => {
          if (!resetPending || repSig.signal.aborted) return;
          resetPending = false;
          qsa(list, '.kiln-repeater__row').forEach((row) => { destroyScope(row); row.remove(); });
          seq = initialRowSnapshots.length;
          initialRowSnapshots.forEach((snap) => {
            const freshRow = snapshotDeclarativeNode(snap);
            if (!freshRow) return;
            list.appendChild(freshRow);
            initAll(freshRow);
            bindRemove(freshRow);
          });
          syncRows(false);
          ownerForm.dispatchEvent(new CustomEvent('kiln:form-sync'));
        };
        ownerForm?.addEventListener('reset', (ev) => {
          if (ev.defaultPrevented) return;
          resetPending = true;
          queueMicrotask(restoreInitialRows);
          window.setTimeout(restoreInitialRows, 0);
        }, repSig);
      }

      addBtn?.addEventListener('click', () => {
        if (addBtn.disabled || getActiveRows().length >= getMaxRows()) return;
        const idx = String(++seq);
        let row = null;
        if (typeof tpl.innerHTML === 'string' && tpl.innerHTML.trim()) {
          const holder = mk('div');
          holder.innerHTML = tpl.innerHTML.replace(/__INDEX__/g, idx).trim();
          row = holder.firstElementChild || holder.children?.[0] || null;
        } else {
          const tplChild = tpl.content?.firstElementChild || tpl.firstElementChild || tpl.children?.[0] || null;
          if (tplChild) row = snapshotDeclarativeNode(tplChild, idx);
        }
        if (!row) return;
        list.appendChild(row);
        initAll(row);
        bindRemove(row);
        syncRows(true);

        if (!reducedMotion() && typeof row.animate === 'function') {
          row.style.overflow = 'hidden';
          const anim = row.animate(
            [
              { opacity: 0, height: '0px', transform: 'translate3d(0, -4px, 0)' },
              { opacity: 1, height: `${row.getBoundingClientRect().height}px`, transform: 'translate3d(0, 0, 0)' },
            ],
            { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
          const clean = () => { row.style.overflow = ''; };
          anim.onfinish = anim.oncancel = clean;
        }
        row.querySelector('input, select, textarea')?.focus?.({ preventScroll: true });
      }, repSig);
    });

    // 4. Media picker with host-provided selection, drag-drop, clipboard paste, lightbox zoom & size guard
    queryAllWithSelf(scope, '[data-kiln-media-picker]').forEach((picker) => {
      if (picker.dataset.kilnMediaReady === 'true') return;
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
      const cleanup = () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = null;
        localPreviews.delete(picker);
      };
      const mediaSig = mountPattern(picker, 'kilnMediaReady', cleanup);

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
            const image = mk('img');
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
          fire(urlInput || idInput || picker, 'change');
          emitCustom(picker, 'kiln:media-change', { id, url, filename });
        }
      };

      const getImgSrc = () => urlInput?.value || thumb?.querySelector('img')?.getAttribute('src') || '';
      const handleLocalFile = (file) => {
        if (!file) return;
        if (!file.type?.startsWith('image/')) {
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
        applyMedia({ id: 'local', url: objectUrl, filename: file.name || 'clipboard-image.png', meta: `${kb} KB · ${getI18n(picker).mediaLocalPreview}` });
        if (typeof Image === 'function') {
          const probe = new Image();
          probe.onload = () => {
            if (getImgSrc() === objectUrl && hintEl) hintEl.textContent = `${probe.naturalWidth} × ${probe.naturalHeight} px · ${kb} KB`;
          };
          probe.src = objectUrl;
        }
      };

      const initHasMedia = Boolean(getImgSrc());
      picker.classList.toggle('has-media', initHasMedia);
      if (clearBtn) clearBtn.hidden = !initHasMedia;

      const triggerPick = () => {
        if (!picker.dispatchEvent(new CustomEvent('kiln:media-pick', { bubbles: true, cancelable: true, detail: { apply: applyMedia } }))) return;
        const fileInput = mk('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.addEventListener('change', () => handleLocalFile(fileInput.files?.[0]));
        fileInput.click();
      };

      pickBtn?.addEventListener('click', triggerPick, mediaSig);
      thumb?.addEventListener('click', () => {
        const src = getImgSrc();
        if (src) lightboxApi.open([{ src, caption: nameEl?.textContent?.trim() || '' }], 0, thumb);
        else triggerPick();
      }, mediaSig);

      const initialMedia = { id: idInput?.value || '', url: urlInput?.value || '', filename: nameEl?.textContent?.trim() || '', meta: hintEl?.textContent?.trim() || '' };
      (picker.closest?.('form'))?.addEventListener('reset', () => {
        queueMicrotask(() => {
          if (mediaSig.signal.aborted) return;
          cleanup();
          applyMedia(initialMedia, false);
        });
      }, mediaSig);

      clearBtn?.addEventListener('click', () => { cleanup(); applyMedia({ id: '', url: '' }); }, mediaSig);
      picker.addEventListener('dragover', (event) => { if (event.dataTransfer) { event.preventDefault(); picker.classList.add('is-dragover'); } }, mediaSig);
      picker.addEventListener('dragleave', () => picker.classList.remove('is-dragover'), mediaSig);
      picker.addEventListener('drop', (event) => {
        event.preventDefault();
        picker.classList.remove('is-dragover');
        const file = event.dataTransfer?.files?.[0];
        if (file) handleLocalFile(file);
      }, mediaSig);
      picker.addEventListener('paste', (event) => {
        const item = [...(event.clipboardData?.items || [])].find((it) => it.type?.startsWith('image/'));
        if (item) { event.preventDefault(); handleLocalFile(item.getAsFile()); }
      }, mediaSig);
    });

    // 4b. Sortable Gallery Grid ([data-kiln-gallery])
    queryAllWithSelf(scope, '[data-kiln-gallery]').forEach((grid) => {
      if (grid.dataset.kilnGalleryReady === 'true') return;
      const tilesOf = (extra = '') => qsa(grid, `.kiln-gallery-tile${extra}`);
      const ownTile = (ev) => {
        const t = ev.target.closest('.kiln-gallery-tile');
        return t && grid.contains(t) ? t : null;
      };
      const gallerySig = mountPattern(grid, 'kilnGalleryReady', () => {
        tilesOf().forEach((t) => {
          t.classList.remove('is-active', 'is-dragging', 'is-drop-target');
          delete t.dataset.kilnTouchJustRevealed;
        });
      });
      let draggingTile = null;
      let justDraggedTile = false;

      const syncTiles = (emit = false) => {
        const tiles = qsa(grid, ':scope > .kiln-gallery-tile');
        tiles.forEach((tile, idx) => {
          tile.setAttribute('draggable', 'true');
          const badge = tile.querySelector('.kiln-gallery-tile__badge');
          const action = tile.querySelector('.kiln-gallery-tile__action');
          if (badge) badge.hidden = idx !== 0;
          if (action) action.hidden = idx === 0;
        });
        if (emit) emitCustom(grid, 'kiln:gallery-change', { count: tiles.length, tiles });
      };

      grid.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'touch') return;
        const tile = ownTile(event);
        if (!tile || event.target.closest('.kiln-gallery-tile__del, .kiln-gallery-tile__action')) return;
        const ctrlEl = tile.querySelector('.kiln-gallery-tile__del, .kiln-gallery-tile__action:not([hidden])');
        if (ctrlEl && typeof window.getComputedStyle === 'function' && window.getComputedStyle(ctrlEl).opacity === '0' && !tile.classList.contains('is-active')) {
          tilesOf('.is-active').forEach((t) => t.classList.remove('is-active'));
          tile.classList.add('is-active');
          tile.dataset.kilnTouchJustRevealed = 'true';
          window.setTimeout(() => { delete tile.dataset.kilnTouchJustRevealed; }, 350);
        }
      }, gallerySig);

      document.addEventListener('pointerdown', (event) => {
        if (grid.isConnected && !grid.contains(event.target)) tilesOf('.is-active').forEach((t) => t.classList.remove('is-active'));
      }, gallerySig);

      grid.addEventListener('click', (event) => {
        const revealedTile = event.target.closest('.kiln-gallery-tile[data-kiln-touch-just-revealed="true"]');
        if (revealedTile && !event.target.closest('.kiln-gallery-tile__del, .kiln-gallery-tile__action')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          delete revealedTile.dataset.kilnTouchJustRevealed;
          return;
        }
        const actionBtn = event.target.closest('.kiln-gallery-tile__action');
        if (actionBtn && grid.contains(actionBtn)) {
          const tile = actionBtn.closest('.kiln-gallery-tile');
          const first = grid.querySelector(':scope > .kiln-gallery-tile');
          if (tile && first && tile !== first) { grid.insertBefore(tile, first); syncTiles(true); }
          return;
        }
        if (justDraggedTile || event.defaultPrevented) return;
        const tile = ownTile(event);
        if (!tile || tile.classList.contains('is-error') || event.target.closest('button, a, input, [data-kiln-lightbox-ignore], [data-kiln-lightbox]')) return;
        const liveTiles = qsa(grid, ':scope > .kiln-gallery-tile').filter((t) => !t.classList.contains('is-error'));
        const items = liveTiles.map((t) => {
          const im = t.querySelector('img');
          return { src: im?.getAttribute('src') || '', caption: t.getAttribute('data-kiln-lightbox-caption') || im?.getAttribute('alt') || '' };
        }).filter((it) => it.src);
        if (items.length) lightboxApi.open(items, Math.max(0, liveTiles.indexOf(tile)), tile);
      }, gallerySig);

      grid.addEventListener('dragstart', (event) => {
        const tile = ownTile(event);
        if (!tile) return;
        draggingTile = tile;
        justDraggedTile = true;
        tile.classList.add('is-dragging');
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      }, gallerySig);
      grid.addEventListener('dragend', () => {
        draggingTile = null;
        window.setTimeout(() => { justDraggedTile = false; }, 0);
        tilesOf().forEach((t) => t.classList.remove('is-dragging', 'is-drop-target'));
      }, gallerySig);
      grid.addEventListener('dragover', (event) => {
        const target = draggingTile && ownTile(event);
        if (!target || target === draggingTile) return;
        event.preventDefault();
        tilesOf('.is-drop-target').forEach((t) => { if (t !== target) t.classList.remove('is-drop-target'); });
        target.classList.add('is-drop-target');
      }, gallerySig);
      grid.addEventListener('dragleave', (event) => { ownTile(event)?.classList.remove('is-drop-target'); }, gallerySig);
      grid.addEventListener('drop', (event) => {
        const target = draggingTile && ownTile(event);
        if (!target || target === draggingTile) return;
        event.preventDefault();
        const tiles = qsa(grid, ':scope > .kiln-gallery-tile');
        const fromIdx = tiles.indexOf(draggingTile), toIdx = tiles.indexOf(target);
        if (fromIdx !== -1 && toIdx !== -1) {
          grid.insertBefore(draggingTile, fromIdx < toIdx ? target.nextSibling : target);
          syncTiles(true);
        }
        draggingTile.classList.remove('is-dragging');
        target.classList.remove('is-drop-target');
        draggingTile = null;
      }, gallerySig);

      syncTiles(false);
    });

    // 5. Color Input (Native Swatch + Hex Input + Preset Dots + WCAG White-Text Contrast Guard)
    queryAllWithSelf(scope, '[data-kiln-color]').forEach((wrap) => {
      if (wrap.dataset.kilnColorReady === 'true') return;
      const native = wrap.querySelector('input[type="color"]');
      const hexInput = wrap.querySelector('.kiln-color__hex');
      const swatch = wrap.querySelector('.kiln-color__swatch');
      const presets = qsa(wrap, '[data-kiln-color-preset]');
      let currentHex = '#3b5bdb';
      let guardEl = null;
      let guardTextEl = null;

      const colorSig = mountPattern(wrap, 'kilnColorReady', () => {
        guardEl?.remove();
        guardEl = guardTextEl = null;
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
        guardEl = mk('div', 'kiln-color__guard');
        guardEl.hidden = true;
        guardEl.appendChild(iconSm('triangle-alert', wrap));
        guardTextEl = mk('span');
        guardEl.appendChild(guardTextEl);
        const fixBtn = mk('button', 'kiln-color__fix', getI18n(wrap).colorContrastFix);
        fixBtn.disabled = isColorDisabled();
        fixBtn.addEventListener('click', () => { if (!isColorDisabled()) setColor(darkenToWhiteAA(currentHex), true); }, colorSig);
        guardEl.appendChild(fixBtn);
        wrap.appendChild(guardEl);
        return guardEl;
      };

      const syncContrastGuard = (hex) => {
        if (wrap.getAttribute('data-kiln-color-guard') === 'off') { if (guardEl) guardEl.hidden = true; return; }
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
        [native, hexInput].forEach((inp) => { if (inp && inp.value.toLowerCase() !== hex) inp.value = hex; });
        if (swatch) swatch.style.setProperty('--kiln-swatch', hex);
        presets.forEach((btn) => btn.classList.toggle('is-active', normalizeHex(btn.dataset.kilnColorPreset) === hex));
        syncContrastGuard(hex);
        if (emit) {
          fire(hexInput || native, 'change');
          emitCustom(wrap, 'kiln:color-change', { value: hex });
        }
      };

      const initialColor = normalizeHex(hexInput?.value || native?.value || '#3b5bdb') || '#3b5bdb';
      setColor(initialColor, false);
      syncDisabled();

      (wrap.closest?.('form'))?.addEventListener('reset', () => {
        queueMicrotask(() => { if (!colorSig.signal.aborted) setColor(hexInput?.value || native?.value || initialColor, false); });
      }, colorSig);

      native?.addEventListener('input', () => { if (!isColorDisabled()) setColor(native.value, true); }, colorSig);
      hexInput?.addEventListener('input', () => {
        if (isColorDisabled()) return;
        const raw = hexInput.value.trim();
        if (/^#?[0-9a-fA-F]{6}$/.test(raw)) setColor(raw, true);
      }, colorSig);
      hexInput?.addEventListener('blur', () => {
        if (isColorDisabled()) return;
        const hex = normalizeHex(hexInput.value);
        if (hex) setColor(hex, true);
        else hexInput.value = native?.value || '#3b5bdb';
      }, colorSig);
      presets.forEach((btn) => btn.addEventListener('click', () => { if (!isColorDisabled()) setColor(btn.dataset.kilnColorPreset, true); }, colorSig));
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
        const [state, label] =
          len > max ? ['over', i18n.meterOver]
          : len > idealMax ? ['warn', i18n.meterWarn]
          : len >= min ? ['good', i18n.meterGood]
          : ['low', len === 0 ? i18n.meterEmpty : i18n.meterLow];
        meter.dataset.state = state;
        if (countEl) countEl.textContent = `${len} / ${idealMax} ${i18n.meterCharsUnit}`;
        if (statusEl) statusEl.textContent = label;
        if (fillEl) fillEl.style.setProperty('--kiln-meter-pct', `${Math.min(100, Math.round((len / max) * 100))}%`);
      };

      const sig = mountPattern(meter, 'kilnMeterReady');
      target.addEventListener('input', update, sig);
      target.form?.addEventListener('reset', () => window.setTimeout(() => { if (!sig.signal.aborted) update(); }, 0), sig);
      update();
    });

    // 7. Live SEO SERP Preview Card
    queryAllWithSelf(scope, '[data-kiln-serp]').forEach((serp) => {
      if (serp.dataset.kilnSerpReady === 'true') return;
      const titleSrc = document.getElementById(serp.dataset.serpTitleFor || '');
      const slugSrc = document.getElementById(serp.dataset.serpSlugFor || '');
      const descSrc = document.getElementById(serp.dataset.serpDescFor || '');
      const titleOut = serp.querySelector('.kiln-serp__title');
      const urlOut = serp.querySelector('.kiln-serp__url');
      const descOut = serp.querySelector('.kiln-serp__desc');
      const baseUrl = serp.dataset.serpBaseUrl || 'https://example.com/';

      const sync = () => {
        const i18n = getI18n(serp);
        if (titleSrc && titleOut) titleOut.textContent = titleSrc.value.trim() || serp.dataset.fallbackTitle || i18n.serpFallbackTitle;
        if (slugSrc && urlOut) urlOut.textContent = `${baseUrl}${slugSrc.value.trim().replace(/^\/+/, '')}`;
        if (descSrc && descOut) descOut.textContent = descSrc.value.trim() || serp.dataset.fallbackDesc || i18n.serpFallbackDesc;
      };

      const sig = mountPattern(serp, 'kilnSerpReady');
      [titleSrc, slugSrc, descSrc].forEach((el) => el?.addEventListener('input', sync, sig));
      (titleSrc?.form || slugSrc?.form || descSrc?.form)?.addEventListener('reset', () => window.setTimeout(() => { if (!sig.signal.aborted) sync(); }, 0), sig);
      sync();
    });

    // 8. Unified Card-Top Status Tabs ([data-kiln-card-tabs]) with GPU Sliding Pill Thumb
    queryAllWithSelf(scope, '[data-kiln-card-tabs]').forEach((group) => {
      const list = group.querySelector('.kiln-card__tabs-list');
      if (group.dataset.kilnCardTabsReady === 'true') {
        if (list) resizeMounts.get(list)?.();
        cardTabsSyncs.get(group)?.();
        return;
      }
      const getTabs = () => qsa(group, '.kiln-card__tab');
      if (!getTabs().length) return;

      let thumb = null;
      let animUntil = 0;
      if (list) {
        thumb = mk('span', 'kiln-card__tabs-thumb is-instant');
        thumb.setAttribute('aria-hidden', 'true');
        list.appendChild(thumb);
      }

      const cardTabsSig = mountPattern(group, 'kilnCardTabsReady', () => {
        thumb?.remove();
        list?.classList.remove('has-thumb');
        cardTabsSyncs.delete(group);
      });

      const syncThumb = (instant = false) => {
        if (!thumb || !list || cardTabsSig.signal.aborted) return;
        const activeBtn = getTabs().find(
          (b) => b.classList.contains('is-active') || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true'
        );
        if (!activeBtn || (activeBtn.offsetWidth === 0 && activeBtn.offsetHeight === 0)) return;
        const useInstant = instant || !list.classList.contains('has-thumb') || reducedMotion();
        if (!useInstant) animUntil = nowMs() + 260;
        list.classList.add('has-thumb');
        thumb.classList.toggle('is-instant', useInstant);
        thumb.style.width = `${activeBtn.offsetWidth}px`;
        thumb.style.height = `${activeBtn.offsetHeight}px`;
        thumb.style.transform = `translate(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px)`;
        if (useInstant && !reducedMotion()) {
          void thumb.offsetWidth;
          thumb.classList.remove('is-instant');
        }
      };

      const syncSmart = () => syncThumb(!(Boolean(list?.classList.contains('has-thumb')) && nowMs() < animUntil));
      cardTabsSyncs.set(group, syncSmart);

      const selectTab = (btn, focus = false) => {
        if (!btn || btn.disabled) return;
        getTabs().forEach((other) => {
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
        emitCustom(group, 'kiln:change', { value: btn.dataset.value ?? btn.textContent?.trim() ?? '' });
      };

      group.addEventListener('click', (event) => {
        const btn = event.target?.closest?.('.kiln-card__tab');
        if (btn && group.contains(btn)) selectTab(btn);
      }, cardTabsSig);
      group.addEventListener('keydown', (event) => {
        const btn = event.target?.closest?.('.kiln-card__tab');
        if (!btn || !group.contains(btn) || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        const enabled = getTabs().filter((t) => !t.disabled);
        const cur = enabled.indexOf(btn);
        if (!enabled.length || cur < 0) return;
        event.preventDefault();
        const nextIdx =
          event.key === 'Home' ? 0
          : event.key === 'End' ? enabled.length - 1
          : event.key === 'ArrowRight' ? (cur + 1) % enabled.length
          : (cur - 1 + enabled.length) % enabled.length;
        selectTab(enabled[nextIdx], true);
      }, cardTabsSig);

      if (list) watchSize(list, syncSmart);
      syncThumb(true);
      window.requestAnimationFrame(() => { if (!cardTabsSig.signal.aborted) syncSmart(); });
    });

    // 10. Declarative Lightbox Triggers ([data-kiln-lightbox])
    queryAllWithSelf(scope, '[data-kiln-lightbox]').forEach((el) => {
      if (el.dataset.kilnLightboxReady === 'true') return;
      let addedTabIndex = false, addedRole = false;
      const lbSig = mountPattern(el, 'kilnLightboxReady', () => {
        if (addedTabIndex) el.removeAttribute('tabindex');
        if (addedRole) el.removeAttribute('role');
      });
      if (!el.matches('button, a, input')) {
        if (!el.hasAttribute('tabindex')) { el.tabIndex = 0; addedTabIndex = true; }
        if (!el.hasAttribute('role') && !el.querySelector('button, a, input')) { el.setAttribute('role', 'button'); addedRole = true; }
        el?.addEventListener('keydown', (event) => {
          if (event.target === el && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); el.click(); }
        }, lbSig);
      }
      el?.addEventListener('click', (event) => {
        if (el.classList.contains('is-error')) return;
        const control = event.target.closest('button, a, input, [data-kiln-lightbox-ignore]');
        if (control && control !== el) return;
        event.preventDefault();
        const readItem = (n) => ({
          src: n.getAttribute('data-kiln-lightbox') || n.querySelector('img')?.getAttribute('src') || '',
          caption: n.getAttribute('data-kiln-lightbox-caption') || n.querySelector('img')?.getAttribute('alt') || '',
        });
        const own = readItem(el);
        if (!own.src) return;
        const group = el.getAttribute('data-kiln-lightbox-group');
        if (group) {
          const nodes = qsa(el.closest('.kiln-admin, .kiln-modal, .kiln-drawer') || document, `[data-kiln-lightbox-group="${CSS.escape(group)}"]`).filter((n) => !n.classList.contains('is-error'));
          lightboxApi.open(nodes.map(readItem).filter((it) => it.src), Math.max(0, nodes.indexOf(el)), el);
        } else {
          lightboxApi.open([own], 0, el);
        }
      }, lbSig);
    });

    // 11. Avatar broken-image fallback (.kiln-avatar[data-kiln-fallback] img)
    queryAllWithSelf(scope, '.kiln-avatar[data-kiln-fallback]').forEach((avatar) => {
      if (avatar.dataset.kilnFallbackReady === 'true') return;
      const img = avatar.querySelector('img');
      if (!img) return;
      const sig = mountPattern(avatar, 'kilnFallbackReady');
      const applyFallback = () => {
        const text = (avatar.getAttribute('data-kiln-fallback') || '').trim();
        if (!text) return;
        img.hidden = true;
        if (!avatar.querySelector('[data-kiln-avatar-text]')) {
          const span = mk('span', '', text);
          span.setAttribute('data-kiln-avatar-text', 'true');
          avatar.appendChild(span);
        }
      };
      const clearFallback = () => {
        if (img.naturalWidth > 0) {
          img.hidden = false;
          avatar.querySelector('[data-kiln-avatar-text]')?.remove();
        }
      };
      if (img.complete && img.naturalWidth === 0) applyFallback();
      img.addEventListener('error', applyFallback, sig);
      img.addEventListener('load', clearFallback, sig);
    });

    // 12. Image broken-image fallback (.kiln-image img)
    queryAllWithSelf(scope, '.kiln-image').forEach((frame) => {
      if (frame.dataset.kilnImageReady === 'true') return;
      const img = frame.querySelector('img');
      if (!img) return;
      const sig = mountPattern(frame, 'kilnImageReady');
      const markError = () => frame.classList.add('is-error');
      if (img.complete && img.naturalWidth === 0) markError();
      img.addEventListener('error', markError, sig);
      img.addEventListener('load', () => frame.classList.remove('is-error'), sig);
    });
  });
})();

/* Full-screen Image Lightbox (zero-dependency, prev/next/zoom/pan/rotate/esc) */
const lightboxApi = (() => {
  let root = null;
  let items = [];
  let index = 0;
  let scale = 1;
  let rotate = 0;
  let panX = 0;
  let panY = 0;
  let panCtrl = null;
  let suppressClick = false;
  const lb = (k) => root?.querySelector(`[data-lb-${k}]`);
  const syncSvgFallbackSize = () => {
    const img = lb('img');
    if (!img) return;
    const hadFallback = img.dataset.lbSvgFit === '1';
    if (hadFallback) {
      img.style.width = '';
      img.style.height = '';
      delete img.dataset.lbSvgFit;
    }
    if (!img.isConnected || typeof window.getComputedStyle !== 'function') return;
    const src = img.getAttribute('src') || img.src || '';
    if (!src) return;
    const collapsed = img.offsetWidth < 4 || img.offsetHeight < 4;
    if (!collapsed && !hadFallback) return;
    if (!collapsed) return;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const quarter = Math.abs(rotate) % 180 === 90;
    const maxW = Math.max(160, quarter ? vh - 144 : Math.min(vw * 0.9, vw - 112));
    const maxH = Math.max(160, quarter ? Math.min(vw * 0.9, vw - 112) : vh - 144);
    const ratio = img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
    let w = Math.min(maxW, Math.max(240, Math.min(720, maxW, maxH * ratio)));
    let h = w / ratio;
    if (h > maxH) { h = maxH; w = h * ratio; }
    img.style.width = `${Math.round(w)}px`;
    img.style.height = `${Math.round(h)}px`;
    img.dataset.lbSvgFit = '1';
  };
  const resetTransform = () => {
    panCtrl?.abort();
    panCtrl = null;
    scale = 1;
    rotate = 0;
    panX = 0;
    panY = 0;
    lb('img')?.classList.remove('is-dragging');
    applyTransform();
  };
  const zoomBy = (delta) => {
    scale = Math.max(0.5, Math.min(4, Math.round((scale + delta) * 100) / 100));
    if (scale <= 1) { panX = 0; panY = 0; }
    applyTransform();
  };
  const rotateStep = () => {
    rotate = (rotate - 90) % 360;
    panX = 0;
    panY = 0;
    applyTransform();
    if (lb('img')?.dataset.lbSvgFit === '1') syncSvgFallbackSize();
  };
  const LB_CONTROLS = [
    ['close', 'closeDialog', () => close()],
    ['prev', 'previousImage', () => step(-1)],
    ['next', 'nextImage', () => step(1)],
    ['zoom-in', 'zoomIn', () => zoomBy(0.25)],
    ['zoom-out', 'zoomOut', () => zoomBy(-0.25)],
    ['rotate', 'rotateLeft', rotateStep],
    ['reset', 'resetZoom', resetTransform],
  ];

  function applyTransform() {
    if (!root) return;
    const img = lb('img');
    const label = lb('scale');
    const quarter = Math.abs(rotate) % 180 === 90;
    if (img) {
      const panPrefix = panX || panY ? `translate3d(${Math.round(panX)}px, ${Math.round(panY)}px, 0) ` : '';
      img.style.transform = `${panPrefix}scale(${scale}) rotate(${rotate}deg)`;
      img.classList.toggle('is-zoomed', scale > 1);
      if (quarter) img.setAttribute('data-lb-quarter', 'true');
      else img.removeAttribute('data-lb-quarter');
    }
    if (label) label.textContent = `${Math.round(scale * 100)}%`;
    const zOut = lb('zoom-out'), zIn = lb('zoom-in'), rst = lb('reset');
    if (zOut) zOut.disabled = scale <= 0.5;
    if (zIn) zIn.disabled = scale >= 4;
    if (rst) rst.disabled = scale === 1 && rotate === 0 && !panX && !panY;
  }

  function ensureRoot() {
    if (root && root.isConnected) return root;
    const lbBtn = (cls, attr, key, icon, extra = '') =>
      `<button type="button" class="kiln-lightbox__${cls}" data-lb-${attr} aria-label="${t(key)}"${extra}>${iconMarkup(icon)}</button>`;
    root = document.createElement('div');
    root.className = 'kiln-lightbox';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', t('previewLabel'));
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('inert', '');
    root.innerHTML =
      lbBtn('close', 'close', 'closeDialog', 'x') +
      lbBtn('nav kiln-lightbox__nav--prev', 'prev', 'previousImage', 'chevron-left', ' hidden') +
      '<div class="kiln-lightbox__stage"><img class="kiln-lightbox__img" data-lb-img draggable="false" alt=""></div>' +
      lbBtn('nav kiln-lightbox__nav--next', 'next', 'nextImage', 'chevron-right', ' hidden') +
      '<div class="kiln-lightbox__bar"><span class="kiln-lightbox__caption" data-lb-caption></span><span class="kiln-lightbox__counter" data-lb-counter></span><div class="kiln-lightbox__tools">' +
      lbBtn('tool', 'zoom-out', 'zoomOut', 'minus') +
      '<span class="kiln-lightbox__scale" data-lb-scale>100%</span>' +
      lbBtn('tool', 'zoom-in', 'zoomIn', 'plus') +
      lbBtn('tool', 'rotate', 'rotateLeft', 'rotate-ccw') +
      lbBtn('tool', 'reset', 'resetZoom', 'refresh-cw') +
      '</div></div>';

    let backdropPressed = false;
    const isBackdropTarget = (t) => t === root || Boolean(t?.classList?.contains('kiln-lightbox__stage'));
    root.addEventListener('pointerdown', (event) => {
      backdropPressed = isBackdropTarget(event.target);
    });

    root.addEventListener('click', (event) => {
      if (suppressClick) { suppressClick = false; backdropPressed = false; return; }
      const onBackdrop = isBackdropTarget(event.target) && (event.detail === 0 || backdropPressed);
      backdropPressed = false;
      if (onBackdrop) { close(); return; }
      for (const [ctl, , fn] of LB_CONTROLS) {
        if (event.target.closest?.(`[data-lb-${ctl}]`)) { fn(); return; }
      }
    });

    const imgEl = lb('img');
    imgEl?.addEventListener('load', syncSvgFallbackSize);
    imgEl?.addEventListener('pointerdown', (event) => {
      if (scale <= 1 || (event.button != null && event.button !== 0)) return;
      event.preventDefault();
      panCtrl?.abort();
      const ctrl = new AbortController();
      panCtrl = ctrl;
      const startX = event.clientX, startY = event.clientY, baseX = panX, baseY = panY;
      let moved = false;
      window.addEventListener('pointermove', (ev) => {
        const dx = ev.clientX - startX, dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) >= 5) {
          moved = true;
          imgEl.classList.add('is-dragging');
        }
        if (moved) {
          panX = baseX + dx;
          panY = baseY + dy;
          applyTransform();
        }
      }, { signal: ctrl.signal });
      const endPan = () => {
        ctrl.abort();
        if (panCtrl === ctrl) panCtrl = null;
        imgEl.classList.remove('is-dragging');
        if (moved) {
          suppressClick = true;
          window.setTimeout(() => { suppressClick = false; }, 0);
        }
      };
      window.addEventListener('pointerup', endPan, { signal: ctrl.signal });
      window.addEventListener('pointercancel', endPan, { signal: ctrl.signal });
    });
    imgEl?.addEventListener('click', (event) => {
      event.stopPropagation();
      if (suppressClick) { suppressClick = false; return; }
      scale = scale > 1 ? 1 : 2;
      panX = 0;
      panY = 0;
      applyTransform();
    });

    root.addEventListener('wheel', (event) => {
      if (root.getAttribute('aria-hidden') !== 'false') return;
      event.preventDefault();
      zoomBy(event.deltaY < 0 ? 0.25 : -0.25);
    }, { passive: false });

    const keyActions = {
      ArrowLeft: () => step(-1),
      ArrowRight: () => step(1),
      '+': () => zoomBy(0.25),
      '=': () => zoomBy(0.25),
      '-': () => zoomBy(-0.25),
      r: rotateStep,
      R: rotateStep,
      '0': resetTransform,
    };
    root.addEventListener('keydown', (event) => {
      const fn = keyActions[event.key];
      if (fn) { event.preventDefault(); fn(); }
    });

    root.addEventListener('kiln:modal-close', () => {
      items = [];
      resetTransform();
      if (imgEl) {
        imgEl.style.width = '';
        imgEl.style.height = '';
        delete imgEl.dataset.lbSvgFit;
        imgEl.removeAttribute('src');
      }
    });
    getPortal().appendChild(root);
    return root;
  }

  function render() {
    if (!root || !items.length) return;
    const cur = items[index] || items[0];
    const img = lb('img'), cap = lb('caption'), cnt = lb('counter'), prev = lb('prev'), next = lb('next');
    if (img) {
      img.style.width = '';
      img.style.height = '';
      delete img.dataset.lbSvgFit;
      img.src = cur.src;
      img.alt = cur.caption || '';
    }
    if (cap) cap.textContent = cur.caption || cur.src.split('/').pop().split('?')[0] || '';
    if (cnt) cnt.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '';
    if (prev) prev.hidden = items.length <= 1;
    if (next) next.hidden = items.length <= 1;
    resetTransform();
    syncSvgFallbackSize();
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
    for (const [control, key] of LB_CONTROLS) lb(control).setAttribute('aria-label', t(key, owner));
    overlayEngine.modal.open(el, trigger, owner);
    window.requestAnimationFrame(syncSvgFallbackSize);
  }

  function close() {
    if (root && overlayEngine.modal.getActive() === root) overlayEngine.modal.close();
  }

  return { open, close };
})();
