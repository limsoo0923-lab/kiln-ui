/* Forms, Clipboard Copy, Secret Toggle, Search Clear, Segmented, Dropzone, Table Selection/Sort/Overflow & Cleanup */
const formsApi = (() => {
  const formEntries = new Map();
  const tableSelectCleanups = new Map();
  const controlCleanups = new Map();
  const segmentedSyncs = new WeakMap();
  const getNow = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
  const qsa = (el, sel) => [...(el?.querySelectorAll?.(sel) || [])];
  const resolveEl = (f) => (typeof f === 'string' ? document.querySelector(f) : f);
  const mk = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (tag === 'button') el.type = 'button';
    if (text != null) el.textContent = text;
    return el;
  };
  const fireInputChange = (el) => {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const mountCtrl = (el, key, extra) => {
    el.dataset[key] = 'true';
    const ctrl = new AbortController();
    controlCleanups.set(el, () => {
      ctrl.abort();
      extra?.();
      delete el.dataset[key];
    });
    return ctrl.signal;
  };
  const onResetSoon = (form, signal, fn) => form?.addEventListener('reset', () => window.setTimeout(() => { if (!signal.aborted) fn(); }, 0), { signal });
  let leaving = false;
  let beforeUnloadBound = false;
  let globalListenersBound = false;

  function serializeForm(form) {
    const params = new URLSearchParams();
    const fileSig = (f) => (f?.name ? `${f.name}:${f.size}:${f.lastModified}` : '');
    let usedFormData = false;
    if (typeof FormData === 'function') {
      try {
        for (const [k, v] of new FormData(form).entries()) {
          params.append(k, typeof File !== 'undefined' && v instanceof File ? fileSig(v) : String(v));
        }
        usedFormData = true;
      } catch { /* fallback for non-native form mocks */ }
    }
    const fields = form.elements ? Array.from(form.elements) : qsa(form, 'input, select, textarea');
    for (let i = 0; i < fields.length; i += 1) {
      const el = fields[i];
      if (!el || el.disabled || el.hasAttribute?.('disabled')) continue;
      const fieldName = el.name || el.getAttribute?.('name') || '';
      if (usedFormData && fieldName) continue;
      const tag = el.tagName;
      if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') continue;
      const type = (el.type || el.getAttribute?.('type') || '').toLowerCase();
      if (/^(?:button|submit|reset|image)$/.test(type)) continue;
      const key = fieldName || `__kiln_unnamed_${el.id || i}`;
      if (type === 'file') {
        params.append(key, Array.from(el.files || []).map(fileSig).join('|'));
      } else if (type === 'checkbox' || type === 'radio') {
        if (el.checked) params.append(key, el.value || 'on');
      } else if (tag === 'SELECT' && el.multiple) {
        for (const opt of Array.from(el.selectedOptions || [])) params.append(key, opt.value);
      } else {
        params.append(key, el.value ?? '');
      }
    }
    params.sort();
    return params.toString();
  }

  function hasUnsavedChanges() {
    if (leaving) return false;
    for (const entry of formEntries.values()) {
      if (entry.form.isConnected && entry.dirty && !entry.submitting) return true;
    }
    return false;
  }

  function onBeforeUnload(event) {
    if (!hasUnsavedChanges()) return;
    event.preventDefault();
    event.returnValue = '';
  }

  function syncBeforeUnload() {
    const shouldGuard = hasUnsavedChanges();
    if (shouldGuard && !beforeUnloadBound) {
      window.addEventListener('beforeunload', onBeforeUnload);
      beforeUnloadBound = true;
    } else if (!shouldGuard && beforeUnloadBound) {
      window.removeEventListener('beforeunload', onBeforeUnload);
      beforeUnloadBound = false;
    }
  }

  function markClean(form) {
    const entry = formEntries.get(form);
    if (!entry) return;
    const wasDirty = entry.dirty;
    entry.baseline = serializeForm(form);
    entry.dirty = false;
    form.classList.remove('is-dirty');
    form.dataset.dirty = 'false';
    if (wasDirty) {
      form.dispatchEvent(new CustomEvent('kiln:dirty-change', { bubbles: true, detail: { dirty: false } }));
    }
    syncBeforeUnload();
  }

  function isDirty(form) {
    return formEntries.get(form)?.dirty === true;
  }

  function copyText(text, options = {}) {
    const root = options?.root;
    const successMsg = options.successMessage || t('copySuccess', root);
    const errorMsg = options.errorMessage || t('copyError', root);
    const showToast = options.toast !== false;

    const done = (ok) => {
      if (showToast) {
        toastApi.show({
          id: 'kiln-copy-feedback',
          type: ok ? 'success' : 'error',
          title: ok ? successMsg : errorMsg,
          root,
        });
      }
      return ok;
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(fallbackCopy(text)));
    }
    return Promise.resolve(done(fallbackCopy(text)));
  }

  function fallbackCopy(text) {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    helper.remove();
    return ok;
  }

  function smoothRemove(el) {
    if (!el) return;
    const isTag = el.classList.contains('kiln-tag');
    smoothCollapse(el, { axis: isTag ? 'x' : 'y', duration: isTag ? 180 : 220 });
  }

  function syncTableWrapOverflow(wrap) {
    if (!(wrap instanceof HTMLElement) || wrap.clientWidth <= 0) return;
    const overflows = wrap.scrollWidth > wrap.clientWidth + 1;
    if (overflows) wrap.setAttribute('tabindex', '0');
    else wrap.removeAttribute('tabindex');
    const prev = wrap.previousElementSibling;
    if (prev?.classList.contains('kiln-table-scroll-hint')) {
      prev.classList.toggle('is-visible', overflows);
      prev.classList.toggle('is-hidden', !overflows);
    }
  }

  registerCleanup((scope) => {
    const sweep = (map, fn) => {
      for (const [el, val] of [...map]) {
        if (!el.isConnected || (scope && scope.contains(el))) { fn(val); map.delete(el); }
      }
    };
    sweep(formEntries, (entry) => entry.controller.abort());
    sweep(tableSelectCleanups, (fn) => fn());
    sweep(controlCleanups, (fn) => fn());
    syncBeforeUnload();
  });

  function bindGlobal() {
    if (globalListenersBound) return;
    globalListenersBound = true;

    document.addEventListener('click', async (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      // Dismissible notice (smooth fade)
      const dismissBtn = target.closest('[data-kiln-notice-dismiss]');
      if (dismissBtn) {
        const notice = dismissBtn.closest('.kiln-notice');
        if (notice) {
          notice.dispatchEvent(new CustomEvent('kiln:notice-dismiss', { bubbles: true }));
          if (notice.contains(document.activeElement)) {
            const focusSel = 'button:not(:disabled), [href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
            const parentOf = (n) => n?.parentElement || (n?.parentNode?.tagName ? n.parentNode : null);
            const isVisibleFocusable = (el) => {
              if (!el || el.disabled || el.hasAttribute?.('disabled') || el.getAttribute?.('tabindex') === '-1') return false;
              if (el.tagName === 'INPUT' && String(el.type || el.getAttribute?.('type') || '').toLowerCase() === 'hidden') return false;
              for (let cur = el; cur?.tagName; cur = parentOf(cur)) {
                if (cur.hidden || cur.hasAttribute?.('hidden') || cur.getAttribute?.('aria-hidden') === 'true') return false;
              }
              return true;
            };
            const findIn = (node) => (node?.matches?.(focusSel) && isVisibleFocusable(node) ? node : qsa(node, focusSel).find(isVisibleFocusable) || null);
            const parentEl = parentOf(notice);
            const sibs = [...(parentEl?.children || [])];
            const idx = sibs.indexOf(notice);
            const orderedSibs = idx >= 0 ? [...sibs.slice(idx + 1), ...sibs.slice(0, idx).reverse()] : [];
            let nextFocus = null;
            for (const sib of orderedSibs) {
              nextFocus = findIn(sib);
              if (nextFocus) break;
            }
            if (!nextFocus) {
              nextFocus = parentEl?.closest?.('[tabindex], .kiln-admin') || parentEl;
              if (nextFocus && !nextFocus.hasAttribute?.('tabindex')) nextFocus.setAttribute?.('tabindex', '-1');
            }
            nextFocus?.focus?.({ preventScroll: true });
          }
          smoothRemove(notice);
        }
        return;
      }

      // Removable tag (smooth fade)
      const tagRemove = target.closest('[data-kiln-tag-remove]');
      if (tagRemove) {
        const tag = tagRemove.closest('.kiln-tag');
        if (tag) {
          tag.dispatchEvent(new CustomEvent('kiln:tag-remove', { bubbles: true }));
          smoothRemove(tag);
        }
        return;
      }

      // Copy button (race-free icon cache & timer cleanup)
      const copyBtn = target.closest('[data-kiln-copy], [data-copy-value]');
      if (copyBtn) {
        event.preventDefault();
        const value = copyBtn.dataset.kilnCopy ?? copyBtn.dataset.copyValue ?? '';
        const ok = await copyText(value, {
          root: copyBtn,
          successMessage: copyBtn.dataset.copySuccess || t('copySuccess', copyBtn),
          errorMessage: copyBtn.dataset.copyError || t('copyError', copyBtn),
        });
        if (ok) {
          if (copyBtn._kilnCopyTimer) window.clearTimeout(copyBtn._kilnCopyTimer);
          copyBtn.classList.add('is-copied');
          const useEl = copyBtn.querySelector('use');
          if (useEl) {
            if (!copyBtn._origIcon) {
              const cur = useEl.getAttribute('href') || '';
              if (cur) copyBtn._origIcon = cur.replace(/#circle-check$/, '#copy');
            }
            if (copyBtn._origIcon) useEl.setAttribute('href', copyBtn._origIcon.replace(/#[^#]+$/, '#circle-check'));
          }
          copyBtn._kilnCopyTimer = window.setTimeout(() => {
            copyBtn._kilnCopyTimer = null;
            if (useEl && copyBtn._origIcon) useEl.setAttribute('href', copyBtn._origIcon);
            copyBtn.classList.remove('is-copied');
          }, 1600);
        }
        return;
      }

      // Sortable table column header
      const sortBtn = target.closest('.kiln-table__sort');
      if (sortBtn) {
        const th = sortBtn.closest('th');
        const table = sortBtn.closest('table');
        if (th && table) {
          const next = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
          qsa(table, 'th[aria-sort]').forEach((cell) => { if (cell !== th) cell.setAttribute('aria-sort', 'none'); });
          th.setAttribute('aria-sort', next);
          const colIdx = [...th.parentElement.children].indexOf(th);
          const key = sortBtn.dataset.sortKey || String(colIdx);
          if (table.hasAttribute('data-kiln-sort-client') && table.tBodies[0]) {
            const tbody = table.tBodies[0];
            const rows = [...tbody.rows];
            const sortLocale = getSortLocale(table);
            const isEmpty = (raw) => !raw || /^(?:-|—|–|--)$/.test(raw);
            const parseSortNum = (raw) => {
              const cleaned = raw.replace(/[,¥$€£￥%\s]/g, '');
              return isEmpty(cleaned) ? NaN : Number(cleaned);
            };
            rows.sort((a, b) => {
              const va = a.cells[colIdx]?.dataset.sortValue ?? a.cells[colIdx]?.textContent?.trim() ?? '';
              const vb = b.cells[colIdx]?.dataset.sortValue ?? b.cells[colIdx]?.textContent?.trim() ?? '';
              const ea = isEmpty(va), eb = isEmpty(vb);
              if (ea !== eb) return ea ? 1 : -1;
              if (ea && eb) return 0;
              const na = parseSortNum(va), nb = parseSortNum(vb);
              const aNum = !Number.isNaN(na), bNum = !Number.isNaN(nb);
              const cmp = aNum && bNum ? na - nb : aNum !== bNum ? (aNum ? -1 : 1) : va.localeCompare(vb, sortLocale);
              return next === 'ascending' ? cmp : -cmp;
            });
            rows.forEach((r) => tbody.appendChild(r));
          }
          table.dispatchEvent(new CustomEvent('kiln:sort', { bubbles: true, detail: { key, direction: next } }));
        }
        return;
      }

      // Unsaved link navigation guard
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (!hasUnsavedChanges()) return;
      const link = target.closest('a[href]');
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      if (!['http:', 'https:'].includes(link.protocol)) return;
      const dest = new URL(link.href);
      const curr = new URL(window.location.href);
      if (dest.hash && dest.origin === curr.origin && dest.pathname === curr.pathname && dest.search === curr.search) return;

      event.preventDefault();
      const msgRoot = [...formEntries.values()].find((entry) => entry.form.isConnected && entry.dirty && !entry.submitting)?.form || link;
      const confirmed = await overlayEngine.confirm({
        root: msgRoot,
        title: t('unsavedLeaveTitle', msgRoot),
        description: t('unsavedLeaveDesc', msgRoot),
        body: t('unsavedLeaveBody', msgRoot),
        confirmLabel: t('unsavedLeaveConfirm', msgRoot),
        warning: true,
        danger: false,
      }, link.closest('[inert]') ? document.activeElement : link);
      if (!confirmed) return;
      leaving = true;
      syncBeforeUnload();
      window.location.assign(dest.href);
    });
  }

  const aiUndoHistory = new WeakMap();
  const getAiFieldInput = (field) => field?.querySelector('input.kiln-input, textarea.kiln-textarea') || null;

  function setAiFieldLoading(field, loading, statusText) {
    const el = resolveEl(field);
    if (!el) return;
    const isBusy = Boolean(loading);
    el.classList.toggle('is-loading', isBusy);
    el.setAttribute('aria-busy', String(isBusy));
    const liveHint = el.closest('.kiln-field')?.querySelector('.kiln-hint[aria-live]');
    if (liveHint && typeof statusText === 'string') {
      if (isBusy && liveHint._origHint === undefined) liveHint._origHint = liveHint.textContent || '';
      liveHint.textContent = statusText;
    } else if (liveHint && !isBusy && liveHint._origHint !== undefined && statusText === undefined) {
      liveHint.textContent = liveHint._origHint;
      delete liveHint._origHint;
    }
    const input = getAiFieldInput(el);
    if (input) {
      if (isBusy) {
        if (input._prevRo === undefined) input._prevRo = input.readOnly;
        input.readOnly = true;
      } else if (input._prevRo !== undefined) {
        input.readOnly = input._prevRo;
        delete input._prevRo;
      }
    }
    const actionBtns = qsa(el, '[data-kiln-ai-trigger], [data-kiln-ai-action], [data-kiln-ai-undo]');
    if (isBusy && input && actionBtns.includes(document.activeElement)) input.focus({ preventScroll: true });
    actionBtns.forEach((btn) => { btn.disabled = isBusy; });
  }

  function applyAiFieldResult(field, nextValue) {
    const el = resolveEl(field);
    const input = getAiFieldInput(el);
    if (!el || !input) return;
    aiUndoHistory.set(el, input.value);
    input.value = String(nextValue ?? '');
    const undoBtn = el.querySelector('[data-kiln-ai-undo]');
    if (undoBtn) {
      undoBtn.hidden = false;
      el.classList.add('has-undo');
    }
    const flashTarget = el.querySelector(':scope > .kiln-textarea') ? el : input;
    flashTarget.classList.remove('kiln-ai-flash');
    void flashTarget.offsetWidth;
    flashTarget.classList.add('kiln-ai-flash');
    if (flashTarget._aiTimer) window.clearTimeout(flashTarget._aiTimer);
    flashTarget._aiTimer = window.setTimeout(() => {
      flashTarget.classList.remove('kiln-ai-flash');
      delete flashTarget._aiTimer;
    }, 1200);
    fireInputChange(input);
  }

  function undoAiField(field) {
    const el = resolveEl(field);
    const input = getAiFieldInput(el);
    if (!el || !input || !aiUndoHistory.has(el)) return;
    input.value = aiUndoHistory.get(el);
    aiUndoHistory.delete(el);
    const undoBtn = el.querySelector('[data-kiln-ai-undo]');
    if (undoBtn) undoBtn.hidden = true;
    el.classList.remove('has-undo');
    fireInputChange(input);
  }

  registerModule((scope) => {
    bindGlobal();

    // 1. Progress bars
    queryAllWithSelf(scope, '[data-kiln-progress], [data-progress-value]').forEach((el) => {
      const val = Math.min(100, Math.max(0, Number(el.dataset.kilnProgress ?? el.dataset.progressValue) || 0));
      el.style.setProperty('--kiln-progress', `${val}%`);
      if (!el.closest('.kiln-progress')?.classList.contains('kiln-progress--indeterminate')) {
        const track = el.closest('[role="progressbar"], .kiln-progress__track') || (el.classList.contains('kiln-progress') ? el : null);
        if (track) {
          for (const [k, v] of [['role', 'progressbar'], ['aria-valuemin', '0'], ['aria-valuemax', '100']]) {
            if (!track.hasAttribute(k)) track.setAttribute(k, v);
          }
          track.setAttribute('aria-valuenow', String(Math.round(val)));
        }
      }
    });

    // 1b. Clickable table rows (keyboard Enter / Space parity)
    queryAllWithSelf(scope, 'tr[data-kiln-row-click]').forEach((row) => {
      if (row.dataset.kilnRowClickReady === 'true') return;
      const addedTabIndex = !row.hasAttribute('tabindex');
      if (addedTabIndex) row.tabIndex = 0;
      const signal = mountCtrl(row, 'kilnRowClickReady', () => { if (addedTabIndex) row.removeAttribute('tabindex'); });
      row.addEventListener('keydown', (event) => {
        if (event.target !== row || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        row.click();
      }, { signal });
    });

    // 2. Table overflow tabindex & real-overflow scroll hint
    queryAllWithSelf(scope, '.kiln-table-wrap').forEach((wrap) => {
      syncTableWrapOverflow(wrap);
      watchSize(wrap, () => syncTableWrapOverflow(wrap));
      const table = wrap.querySelector('.kiln-table');
      if (table) watchSize(table, () => syncTableWrapOverflow(wrap));
    });

    // 3. Table select-all + bulk bar (memory tri-state cycle & first-column pointer drag-swipe)
    queryAllWithSelf(scope, '[data-kiln-table-select]').forEach((container) => {
      if (container.dataset.kilnTableSelectReady === 'true') return;
      container.dataset.kilnTableSelectReady = 'true';
      const selectCtrl = new AbortController();
      const { signal } = selectCtrl;
      let activeDragCtrl = null;
      tableSelectCleanups.set(container, () => {
        activeDragCtrl?.abort();
        activeDragCtrl = null;
        selectCtrl.abort();
        container.classList.remove('is-swiping-check');
        delete container.dataset.kilnTableSelectReady;
      });

      const master = container.querySelector('[data-kiln-select-all]');
      const bulkBar = container.querySelector('[data-kiln-bulk-bar]');
      const countEl = container.querySelector('[data-kiln-bulk-count]');
      const clearBtn = container.querySelector('[data-kiln-bulk-clear]');

      const getAllChecks = () => qsa(container, 'tbody input[type="checkbox"][data-kiln-row-check]');
      const getVisibleChecks = () => getAllChecks().filter((c) => !c.disabled && !c.closest('tr[hidden]'));

      let savedPartial = null;
      const rememberPartialIfAny = () => {
        const vis = getVisibleChecks();
        const chk = vis.filter((c) => c.checked);
        savedPartial = chk.length > 0 && chk.length < vis.length ? new Set(chk) : null;
      };

      let transition;
      const syncSelection = () => {
        const visibleChecks = getVisibleChecks();
        const checked = visibleChecks.filter((c) => c.checked);
        getAllChecks().forEach((c) => {
          c.closest('tr')?.classList.toggle('is-selected', !c.disabled && c.checked && !c.closest('tr[hidden]'));
        });
        if (master) {
          master.checked = visibleChecks.length > 0 && checked.length === visibleChecks.length;
          master.indeterminate = checked.length > 0 && checked.length < visibleChecks.length;
        }
        if (bulkBar) {
          const show = checked.length > 0;
          if (transition && transition.show !== show) {
            transition.animation.cancel();
            transition = null;
          }
          bulkBar.inert = !show;
          if (!transition && bulkBar.hidden === show) {
            bulkBar.hidden = false;
            if (reducedMotion() || typeof bulkBar.animate !== 'function') {
              bulkBar.hidden = !show;
            } else {
              const styles = getComputedStyle(bulkBar);
              const mkFrame = (full) => ({
                height: full ? `${bulkBar.offsetHeight}px` : '0px',
                paddingTop: full ? styles.paddingTop : '0px',
                paddingBottom: full ? styles.paddingBottom : '0px',
                opacity: full ? 1 : 0,
                overflow: 'hidden',
              });
              const animation = bulkBar.animate([mkFrame(!show), mkFrame(show)], {
                duration: show ? 200 : 170, easing: show ? 'ease-out' : 'ease-in',
              });
              transition = { animation, show };
              animation.onfinish = () => {
                if (transition?.animation !== animation) return;
                transition = null;
                bulkBar.hidden = !show;
              };
            }
          }
        }
        if (countEl) countEl.textContent = String(checked.length);
        container.dispatchEvent(new CustomEvent('kiln:selection-change', {
          bubbles: true,
          detail: { count: checked.length, values: checked.map((c) => c.value) },
        }));
      };

      master?.addEventListener('change', () => {
        const vis = getVisibleChecks();
        if (!vis.length) { syncSelection(); return; }
        const prevChecked = vis.filter((c) => c.checked);
        if (prevChecked.length > 0 && prevChecked.length < vis.length) {
          savedPartial = new Set(prevChecked);
          vis.forEach((c) => { c.checked = true; });
        } else if (prevChecked.length === vis.length) {
          vis.forEach((c) => { c.checked = false; });
        } else {
          const restorable = savedPartial ? vis.filter((c) => savedPartial.has(c)) : [];
          const useSaved = restorable.length > 0 && restorable.length < vis.length;
          vis.forEach((c) => { c.checked = useSaved ? savedPartial.has(c) : true; });
        }
        syncSelection();
      }, { signal });

      container.addEventListener('change', (event) => {
        if (event.target instanceof Element && event.target.matches('[data-kiln-row-check]')) {
          rememberPartialIfAny();
          syncSelection();
        }
      }, { signal });

      let suppressNextClick = false;
      container.addEventListener('click', (event) => {
        if (!suppressNextClick) return;
        suppressNextClick = false;
        event.preventDefault();
        event.stopPropagation();
      }, { capture: true, signal });

      container.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'touch' || (event.button != null && event.button !== 0)) return;
        const cell = event.target instanceof Element ? event.target.closest('tbody .is-check') : null;
        if (!cell || !container.contains(cell)) return;
        const startCheck = cell.querySelector('input[type="checkbox"][data-kiln-row-check]');
        if (!startCheck || startCheck.disabled || startCheck.closest('tr[hidden]')) return;
        const vis = getVisibleChecks();
        const startIdx = vis.indexOf(startCheck);
        if (startIdx < 0 || vis.length < 2) return;

        activeDragCtrl?.abort();
        const dragCtrl = new AbortController();
        activeDragCtrl = dragCtrl;
        const targetState = !startCheck.checked;
        let lastIdx = startIdx;
        let swiping = false;

        const resolveRowIndex = (ev) => {
          const tr = ev.target instanceof Element ? ev.target.closest('tbody tr') : null;
          if (tr && container.contains(tr)) {
            const idx = vis.indexOf(tr.querySelector('input[type="checkbox"][data-kiln-row-check]'));
            if (idx >= 0) return idx;
          }
          if (typeof ev.clientY === 'number') {
            for (let i = 0; i < vis.length; i += 1) {
              const r = vis[i].closest('tr')?.getBoundingClientRect?.();
              if (r && r.height > 0 && ev.clientY >= r.top && ev.clientY <= r.bottom) return i;
            }
          }
          return -1;
        };

        document.addEventListener('pointermove', (ev) => {
          const idx = resolveRowIndex(ev);
          if (idx < 0 || (!swiping && idx === startIdx)) return;
          let changed = false;
          if (!swiping) {
            swiping = true;
            container.classList.add('is-swiping-check');
            if (startCheck.checked !== targetState) { startCheck.checked = targetState; changed = true; }
          }
          for (let i = Math.min(lastIdx, idx), hi = Math.max(lastIdx, idx); i <= hi; i += 1) {
            if (vis[i].checked !== targetState) { vis[i].checked = targetState; changed = true; }
          }
          lastIdx = idx;
          if (changed) { rememberPartialIfAny(); syncSelection(); }
        }, { signal: dragCtrl.signal });

        const finishSwipe = () => {
          dragCtrl.abort();
          if (activeDragCtrl === dragCtrl) activeDragCtrl = null;
          if (!swiping) return;
          container.classList.remove('is-swiping-check');
          suppressNextClick = true;
          window.setTimeout(() => { suppressNextClick = false; }, 0);
          rememberPartialIfAny();
          syncSelection();
        };

        ['pointerup', 'pointercancel'].forEach((ev) => document.addEventListener(ev, finishSwipe, { signal: dragCtrl.signal }));
      }, { signal });

      container.addEventListener('kiln:table-sync', syncSelection, { signal });

      clearBtn?.addEventListener('click', () => {
        savedPartial = null;
        getAllChecks().forEach((c) => { c.checked = false; });
        syncSelection();
      }, { signal });

      rememberPartialIfAny();
      syncSelection();
    });

    // 4. Search input clear button (with form reset sync)
    queryAllWithSelf(scope, '.kiln-search').forEach((wrap) => {
      if (wrap.dataset.kilnSearchReady === 'true') return;
      wrap.dataset.kilnSearchReady = 'true';
      const input = wrap.querySelector('input');
      const clearBtn = wrap.querySelector('.kiln-search__clear');
      if (!input || !clearBtn) return;
      const signal = mountCtrl(wrap, 'kilnSearchReady');
      const sync = () => { clearBtn.hidden = input.value.length === 0; };
      input?.addEventListener('input', sync, { signal });
      onResetSoon(input.form, signal, sync);
      clearBtn.addEventListener('click', () => {
        input.value = '';
        fireInputChange(input);
        input.focus();
      }, { signal });
      sync();
    });

    // 5. Secret field reveal toggle (with form reset sync back to password)
    queryAllWithSelf(scope, '.kiln-secret').forEach((wrap) => {
      if (wrap.dataset.kilnSecretReady === 'true') return;
      wrap.dataset.kilnSecretReady = 'true';
      const input = wrap.querySelector('input');
      const toggle = wrap.querySelector('[data-kiln-secret-toggle]');
      if (!input || !toggle) return;
      const signal = mountCtrl(wrap, 'kilnSecretReady');
      const useEl = toggle.querySelector('use');

      const sync = () => {
        const hasContent = input.value !== '';
        toggle.hidden = !hasContent;
        toggle.disabled = Boolean(input.disabled);
        wrap.classList.toggle('has-toggle', hasContent);
        const visible = input.type === 'text';
        const label = toggle.dataset[visible ? 'hideLabel' : 'showLabel'] || t(visible ? 'hideSecret' : 'showSecret', wrap);
        toggle.setAttribute('aria-label', label);
        toggle.setAttribute('aria-pressed', String(visible));
        toggle.setAttribute('title', label);
        if (useEl) {
          const href = useEl.getAttribute('href') || `${resolveSpriteUrl()}#eye`;
          useEl.setAttribute('href', `${href.split('#')[0]}#${visible ? 'eye-off' : 'eye'}`);
        }
      };

      toggle?.addEventListener('click', () => {
        if (!input.value || input.disabled) return;
        input.type = input.type === 'text' ? 'password' : 'text';
        sync();
      }, { signal });
      input?.addEventListener('input', () => {
        if (!input.value) input.type = 'password';
        sync();
      }, { signal });
      onResetSoon(input.form, signal, () => { input.type = 'password'; sync(); });
      sync();
    });

    // 6. Segmented controls (with GPU-accelerated sliding pill indicator)
    queryAllWithSelf(scope, '[data-kiln-segmented]').forEach((group) => {
      if (group.dataset.kilnSegmentedReady === 'true') {
        resizeMounts.get(group)?.();
        segmentedSyncs.get(group)?.();
        return;
      }
      const thumb = mk('span', 'kiln-segmented__thumb is-instant');
      thumb.setAttribute('aria-hidden', 'true');
      group.prepend(thumb);

      const signal = mountCtrl(group, 'kilnSegmentedReady', () => {
        thumb.remove();
        group.classList.remove('has-thumb');
        segmentedSyncs.delete(group);
      });

      let animUntil = 0;
      const getItems = () => qsa(group, '.kiln-segmented__item');
      const getItemValue = (btn) => (btn ? (btn.dataset.value ?? btn.getAttribute?.('data-value') ?? btn.textContent?.trim() ?? '') : '');
      const getHiddenInput = () => group.querySelector('[data-kiln-segmented-value]');
      const setActiveBtn = (targetBtn) => {
        getItems().forEach((other) => {
          const active = other === targetBtn;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        });
      };

      const initItems = getItems();
      const initHidden = getHiddenInput();
      let initialActiveBtn = initItems.find(
        (b) => b.classList.contains('is-active') || b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-selected') === 'true'
      ) || null;
      if (!initialActiveBtn && initHidden?.value) {
        initialActiveBtn = initItems.find((b) => getItemValue(b) === initHidden.value) || null;
        if (initialActiveBtn) setActiveBtn(initialActiveBtn);
      }
      const initialActiveIdx = initialActiveBtn ? initItems.indexOf(initialActiveBtn) : -1;
      const initialValue = initialActiveBtn ? getItemValue(initialActiveBtn) : (initHidden?.value ?? '');
      if (initHidden && initialActiveBtn) initHidden.value = initialValue;

      const syncThumb = (instant = false) => {
        if (signal.aborted) return;
        const activeBtn = getItems().find((b) => b.classList.contains('is-active') || b.getAttribute('aria-pressed') === 'true');
        if (!activeBtn) { group.classList.remove('has-thumb'); return; }
        if (activeBtn.offsetWidth === 0) return;
        const useInstant = instant || !group.classList.contains('has-thumb') || reducedMotion();
        if (!useInstant) animUntil = getNow() + 260;
        group.classList.add('has-thumb');
        thumb.classList.toggle('is-instant', useInstant);
        thumb.style.width = `${activeBtn.offsetWidth}px`;
        thumb.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
        if (useInstant && !reducedMotion()) {
          void thumb.offsetWidth;
          thumb.classList.remove('is-instant');
        }
      };

      const syncSmart = () => syncThumb(!(group.classList.contains('has-thumb') && getNow() < animUntil));
      segmentedSyncs.set(group, syncSmart);

      const activateItem = (btn, moveFocus = false) => {
        if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
        setActiveBtn(btn);
        const nextVal = getItemValue(btn);
        const hidden = getHiddenInput();
        if (hidden) {
          hidden.value = nextVal;
          fireInputChange(hidden);
        }
        if (moveFocus) btn.focus({ preventScroll: true });
        syncThumb(false);
        group.dispatchEvent(new CustomEvent('kiln:change', { bubbles: true, detail: { value: nextVal } }));
      };

      const ownerForm = group.closest?.('form') || initHidden?.form || null;
      if (ownerForm) {
        let resetPending = false;
        const restoreInitial = () => {
          if (!resetPending || signal.aborted) return;
          resetPending = false;
          const curItems = getItems();
          const targetBtn =
            (initialActiveBtn && curItems.includes(initialActiveBtn) ? initialActiveBtn : null)
            || curItems.find((b) => getItemValue(b) === initialValue)
            || curItems[initialActiveIdx] || null;
          setActiveBtn(targetBtn);
          const hidden = getHiddenInput();
          if (hidden) hidden.value = targetBtn ? getItemValue(targetBtn) : initialValue;
          syncThumb(false);
          ownerForm.dispatchEvent(new CustomEvent('kiln:form-sync'));
        };
        ownerForm?.addEventListener('reset', (ev) => {
          if (ev.defaultPrevented) return;
          resetPending = true;
          queueMicrotask(restoreInitial);
          window.setTimeout(restoreInitial, 0);
        }, { signal });
      }

      group.addEventListener('click', (event) => {
        const btn = event.target?.closest?.('.kiln-segmented__item');
        if (!btn || !group.contains(btn) || (btn.closest('[data-kiln-segmented]') || group) !== group) return;
        activateItem(btn, false);
      }, { signal });

      group.addEventListener('keydown', (event) => {
        if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        const enabled = getItems().filter((b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true');
        const idx = enabled.indexOf(document.activeElement);
        if (!enabled.length || idx === -1) return;
        event.preventDefault();
        const nextIdx =
          event.key === 'Home' ? 0
          : event.key === 'End' ? enabled.length - 1
          : (event.key === 'ArrowRight' || event.key === 'ArrowDown') ? (idx + 1) % enabled.length
          : (idx - 1 + enabled.length) % enabled.length;
        activateItem(enabled[nextIdx], true);
      }, { signal });

      watchSize(group, syncSmart);
      syncThumb(true);
      window.requestAnimationFrame(() => { if (!signal.aborted) syncSmart(); });
    });

    // 7. File Dropzones
    queryAllWithSelf(scope, '[data-kiln-dropzone]').forEach((zone) => {
      if (zone.dataset.kilnDropzoneReady === 'true') return;
      zone.dataset.kilnDropzoneReady = 'true';
      const input = zone.querySelector('input[type="file"]');
      const fileList = zone.querySelector('[data-kiln-dropzone-files]');
      if (!input) return;
      const signal = mountCtrl(zone, 'kilnDropzoneReady', () => zone.classList.remove('is-dragover'));

      const renderFiles = () => {
        if (!fileList) return;
        fileList.replaceChildren();
        const files = [...(input.files || [])];
        files.forEach((file, idx) => {
          const tag = mk('span', 'kiln-tag kiln-tag--primary');
          tag.appendChild(mk('span', '', `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`));
          if (typeof DataTransfer === 'function') {
            const rmBtn = mk('button', 'kiln-tag__remove');
            rmBtn.setAttribute('aria-label', getI18n(zone).removeLabel);
            rmBtn.appendChild(createIconSvg('x', 'kiln-icon kiln-icon--sm', zone));
            rmBtn.disabled = Boolean(input.disabled);
            rmBtn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (input.disabled) return;
              const dt = new DataTransfer();
              files.forEach((f, i) => { if (i !== idx) dt.items.add(f); });
              input.files = dt.files;
              input.dispatchEvent(new Event('change', { bubbles: true }));
            }, { signal });
            tag.appendChild(rmBtn);
          }
          fileList.appendChild(tag);
        });
      };

      const matchesAccept = (file, acceptStr) => {
        if (!acceptStr?.trim()) return true;
        const rules = acceptStr.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
        if (!rules.length) return true;
        const name = (file.name || '').toLowerCase();
        const type = (file.type || '').toLowerCase();
        return rules.some((rule) => (rule.startsWith('.') ? name.endsWith(rule) : rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : type === rule));
      };

      ['dragenter', 'dragover'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); if (!input.disabled) zone.classList.add('is-dragover'); }, { signal }));
      ['dragleave', 'drop'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('is-dragover'); }, { signal }));
      zone.addEventListener('drop', (e) => {
        if (input.disabled) return;
        const dropped = [...(e.dataTransfer?.files || [])];
        if (!dropped.length) return;
        const accept = input.getAttribute('accept') || '';
        const allowed = dropped.filter((f) => matchesAccept(f, accept));
        if (!allowed.length) {
          const dict = getI18n(zone);
          const baseMsg = dict.dropzoneInvalidType || enI18n.dropzoneInvalidType;
          const hint = accept ? formatI18n(dict.dropzoneAllowedHint || enI18n.dropzoneAllowedHint, { accept }) : '';
          const title = hint ? (getSortLocale(zone) === 'zh-CN' ? `${baseMsg}（${hint}）` : `${baseMsg} (${hint})`) : baseMsg;
          toastApi.show({ type: 'error', title, root: zone });
          return;
        }
        const finalFiles = input.multiple ? allowed : [allowed[0]];
        if (typeof DataTransfer === 'function') {
          const dt = new DataTransfer();
          finalFiles.forEach((f) => dt.items.add(f));
          input.files = dt.files;
        } else if (finalFiles.length === dropped.length) {
          input.files = e.dataTransfer.files;
        }
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }, { signal });
      input?.addEventListener('change', renderFiles, { signal });
      onResetSoon(input.form, signal, renderFiles);
    });

    // 8. Unsaved form guard
    queryAllWithSelf(scope, 'form[data-kiln-unsaved-guard]').forEach((form) => {
      if (formEntries.has(form)) return;
      const controller = new AbortController();
      const { signal } = controller;
      const entry = { form, controller, submitting: false, baseline: serializeForm(form), dirty: false };
      formEntries.set(form, entry);

      const sync = () => {
        const dirty = serializeForm(form) !== entry.baseline;
        const changed = dirty !== entry.dirty;
        entry.dirty = dirty;
        form.classList.toggle('is-dirty', dirty);
        form.dataset.dirty = String(dirty);
        if (changed) form.dispatchEvent(new CustomEvent('kiln:dirty-change', { bubbles: true, detail: { dirty } }));
        syncBeforeUnload();
      };

      ['input', 'change'].forEach((ev) => form.addEventListener(ev, sync, { signal }));
      form.addEventListener('reset', () => {
        if (typeof queueMicrotask === 'function') queueMicrotask(() => { if (!signal.aborted) sync(); });
        window.setTimeout(() => { if (!signal.aborted) sync(); }, 0);
      }, { signal });
      form.addEventListener('kiln:form-sync', () => { if (!signal.aborted) sync(); }, { signal });
      form.addEventListener('kiln:form-clean', () => markClean(form), { signal });
      form.addEventListener('kiln:modal-discard', () => form.reset(), { signal });
      form.addEventListener('submit', (event) => {
        if (event.defaultPrevented || (form.target && form.target !== '_self')) return;
        entry.submitting = true;
        queueMicrotask(() => { if (event.defaultPrevented) entry.submitting = false; });
        window.setTimeout(() => { entry.submitting = false; }, 0);
      }, { signal });
      sync();
    });

    // 9. AI-assisted input & textarea fields
    queryAllWithSelf(scope, '[data-kiln-ai-field]').forEach((field) => {
      if (field.dataset.kilnAiReady === 'true') return;
      const input = getAiFieldInput(field);
      const signal = mountCtrl(field, 'kilnAiReady');

      qsa(field, '[data-kiln-ai-trigger], [data-kiln-ai-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (field.classList.contains('is-loading') || btn.disabled) return;
          field.dispatchEvent(new CustomEvent('kiln:ai-trigger', {
            bubbles: true,
            detail: { action: btn.getAttribute('data-kiln-ai-action') || 'assist', field, input, trigger: btn, value: input ? input.value : '' },
          }));
        }, { signal });
      });

      field.querySelector('[data-kiln-ai-undo]')?.addEventListener('click', () => undoAiField(field), { signal });
    });
  });

  return {
    markClean,
    isDirty,
    copy: copyText,
    aiField: {
      setLoading: setAiFieldLoading,
      applyResult: applyAiFieldResult,
      undo: undoAiField,
    },
    syncTables: () => document.querySelectorAll('.kiln-table-wrap').forEach(syncTableWrapOverflow),
  };
})();
