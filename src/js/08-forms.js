/* Forms, Clipboard Copy, Secret Toggle, Search Clear, Segmented, Dropzone, Table Selection/Sort/Overflow & Cleanup */
const formsApi = (() => {
  const formEntries = new Map();
  const tableSelectCleanups = new Map();
  const controlCleanups = new Map();
  let leaving = false;
  let beforeUnloadBound = false;
  let globalListenersBound = false;

  function serializeForm(form) {
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(form).entries()) {
      if (typeof File !== 'undefined' && v instanceof File) {
        params.append(k, v.name ? `${v.name}:${v.size}:${v.lastModified}` : '');
      } else {
        params.append(k, String(v));
      }
    }
    const unnamed = form.elements ? Array.from(form.elements) : [];
    for (let i = 0; i < unnamed.length; i += 1) {
      const el = unnamed[i];
      if (!el || el.disabled || el.name) continue;
      const tag = el.tagName;
      if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') continue;
      const type = (el.type || '').toLowerCase();
      if (type === 'button' || type === 'submit' || type === 'reset' || type === 'image') continue;
      const key = `__kiln_unnamed_${el.id || i}`;
      if (type === 'file') {
        const files = el.files ? Array.from(el.files) : [];
        params.append(key, files.map((f) => `${f.name}:${f.size}:${f.lastModified}`).join('|'));
      } else if (type === 'checkbox' || type === 'radio') {
        if (el.checked) params.append(key, el.value || 'on');
      } else if (tag === 'SELECT' && el.multiple) {
        for (const opt of Array.from(el.selectedOptions)) params.append(key, opt.value);
      } else {
        params.append(key, el.value);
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
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    helper.remove();
    return ok;
  }

  function smoothRemove(el) {
    if (!el) return;
    if (reducedMotion() || typeof el.animate !== 'function') {
      el.remove();
      return;
    }
    el.classList.add('is-removing');
    const isTag = el.classList.contains('kiln-tag');
    if (isTag) {
      const rect = el.getBoundingClientRect();
      el.style.overflow = 'hidden';
      const anim = el.animate(
        [
          { opacity: 1, transform: 'scale(1)', width: `${rect.width}px` },
          { opacity: 0, transform: 'scale(0.84)', width: '0px', paddingLeft: '0px', paddingRight: '0px', marginLeft: '0px', marginRight: '0px', borderWidth: '0px' },
        ],
        { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
      );
      anim.onfinish = () => el.remove();
      return;
    }
    const styles = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    el.style.overflow = 'hidden';
    const anim = el.animate(
      [
        {
          opacity: 1,
          height: `${rect.height}px`,
          paddingTop: styles.paddingTop,
          paddingBottom: styles.paddingBottom,
          marginTop: styles.marginTop,
          marginBottom: styles.marginBottom,
          transform: 'translateY(0)',
        },
        {
          opacity: 0,
          height: '0px',
          paddingTop: '0px',
          paddingBottom: '0px',
          marginTop: '0px',
          marginBottom: '0px',
          borderTopWidth: '0px',
          borderBottomWidth: '0px',
          transform: 'translateY(-4px)',
        },
      ],
      { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => el.remove();
  }

  function syncTableWrapOverflow(wrap) {
    if (!(wrap instanceof HTMLElement)) return;
    if (wrap.clientWidth <= 0) return;
    const overflows = wrap.scrollWidth > wrap.clientWidth + 1;
    if (overflows) wrap.setAttribute('tabindex', '0');
    else wrap.removeAttribute('tabindex');
    // Only reveal adjacent scroll hint when table genuinely overflows!
    const prev = wrap.previousElementSibling;
    if (prev && prev.classList.contains('kiln-table-scroll-hint')) {
      prev.classList.toggle('is-visible', overflows);
      prev.classList.toggle('is-hidden', !overflows);
    }
  }

  registerCleanup((scope) => {
    for (const [form] of [...formEntries]) {
      if (!form.isConnected || (scope && scope.contains(form))) {
        formEntries.get(form).controller.abort();
        formEntries.delete(form);
      }
    }
    for (const [container, cleanup] of [...tableSelectCleanups]) {
      if (!container.isConnected || (scope && scope.contains(container))) {
        cleanup();
        tableSelectCleanups.delete(container);
      }
    }
    for (const [el, cleanup] of [...controlCleanups]) {
      if (!el.isConnected || (scope && scope.contains(el))) {
        cleanup();
        controlCleanups.delete(el);
      }
    }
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
        smoothRemove(dismissBtn.closest('.kiln-notice'));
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
          if (copyBtn._kilnCopyTimer) {
            window.clearTimeout(copyBtn._kilnCopyTimer);
            copyBtn._kilnCopyTimer = null;
          }
          copyBtn.classList.add('is-copied');
          const useEl = copyBtn.querySelector('use');
          if (useEl) {
            if (!copyBtn.dataset.kilnOrigIcon) {
              const cur = useEl.getAttribute('href') || '';
              if (cur) copyBtn.dataset.kilnOrigIcon = cur.replace(/#circle-check$/, '#copy');
            }
            const orig = copyBtn.dataset.kilnOrigIcon || '';
            if (orig) useEl.setAttribute('href', orig.replace(/#[^#]+$/, '#circle-check'));
          }
          copyBtn._kilnCopyTimer = window.setTimeout(() => {
            copyBtn._kilnCopyTimer = null;
            if (useEl && copyBtn.dataset.kilnOrigIcon) {
              useEl.setAttribute('href', copyBtn.dataset.kilnOrigIcon);
            }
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
          const current = th.getAttribute('aria-sort');
          const next = current === 'ascending' ? 'descending' : 'ascending';
          table.querySelectorAll('th[aria-sort]').forEach((cell) => {
            if (cell !== th) cell.setAttribute('aria-sort', 'none');
          });
          th.setAttribute('aria-sort', next);
          const colIdx = [...th.parentElement.children].indexOf(th);
          const key = sortBtn.dataset.sortKey || String(colIdx);
          if (table.hasAttribute('data-kiln-sort-client') && table.tBodies[0]) {
            const tbody = table.tBodies[0];
            const rows = [...tbody.rows];
            const sortLocale = getSortLocale(table);
            const parseSortNum = (raw) => {
              const cleaned = raw.replace(/[,¥$€£￥%\s]/g, '');
              if (cleaned === '' || cleaned === '-' || cleaned === '—' || cleaned === '–' || cleaned === '--') return NaN;
              return Number(cleaned);
            };
            const isEmpty = (raw) => raw === '' || raw === '-' || raw === '—' || raw === '–' || raw === '--';
            rows.sort((a, b) => {
              const va = a.cells[colIdx]?.dataset.sortValue ?? a.cells[colIdx]?.textContent?.trim() ?? '';
              const vb = b.cells[colIdx]?.dataset.sortValue ?? b.cells[colIdx]?.textContent?.trim() ?? '';
              const ea = isEmpty(va);
              const eb = isEmpty(vb);
              if (ea !== eb) return ea ? 1 : -1;
              if (ea && eb) return 0;
              const na = parseSortNum(va);
              const nb = parseSortNum(vb);
              const aNum = !Number.isNaN(na);
              const bNum = !Number.isNaN(nb);
              let cmp;
              if (aNum && bNum) cmp = na - nb;
              else if (aNum !== bNum) cmp = aNum ? -1 : 1;
              else cmp = va.localeCompare(vb, sortLocale);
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
      const firstDirtyForm = [...formEntries.values()].find((entry) => entry.form.isConnected && entry.dirty && !entry.submitting)?.form;
      const msgRoot = firstDirtyForm || link;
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

  function getAiFieldInput(field) {
    return field ? field.querySelector('input.kiln-input, textarea.kiln-textarea') : null;
  }

  function setAiFieldLoading(field, loading) {
    const el = typeof field === 'string' ? document.querySelector(field) : field;
    if (!el) return;
    const isBusy = Boolean(loading);
    el.classList.toggle('is-loading', isBusy);
    el.setAttribute('aria-busy', isBusy ? 'true' : 'false');
    const input = getAiFieldInput(el);
    if (input) {
      if (isBusy) {
        if (!input.hasAttribute('data-kiln-ai-prev-ro')) {
          input.setAttribute('data-kiln-ai-prev-ro', input.readOnly ? '1' : '0');
        }
        input.readOnly = true;
      } else {
        const prevRo = input.getAttribute('data-kiln-ai-prev-ro');
        if (prevRo !== null) {
          input.readOnly = prevRo === '1';
          input.removeAttribute('data-kiln-ai-prev-ro');
        }
      }
    }
    el.querySelectorAll('[data-kiln-ai-trigger], [data-kiln-ai-action], [data-kiln-ai-undo]').forEach((btn) => {
      btn.disabled = isBusy;
    });
  }

  function applyAiFieldResult(field, nextValue) {
    const el = typeof field === 'string' ? document.querySelector(field) : field;
    if (!el) return;
    const input = getAiFieldInput(el);
    if (!input) return;
    const prevValue = input.value;
    aiUndoHistory.set(el, prevValue);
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
    const clearTimer = Number(flashTarget.dataset.kilnAiFlashTimer || 0);
    if (clearTimer) window.clearTimeout(clearTimer);
    flashTarget.dataset.kilnAiFlashTimer = String(window.setTimeout(() => {
      flashTarget.classList.remove('kiln-ai-flash');
      delete flashTarget.dataset.kilnAiFlashTimer;
    }, 1200));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function undoAiField(field) {
    const el = typeof field === 'string' ? document.querySelector(field) : field;
    if (!el || !aiUndoHistory.has(el)) return;
    const input = getAiFieldInput(el);
    if (!input) return;
    input.value = aiUndoHistory.get(el);
    aiUndoHistory.delete(el);
    const undoBtn = el.querySelector('[data-kiln-ai-undo]');
    if (undoBtn) undoBtn.hidden = true;
    el.classList.remove('has-undo');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  registerModule((scope) => {
    bindGlobal();

    // 1. Progress bars
    queryAllWithSelf(scope, '[data-kiln-progress], [data-progress-value]').forEach((el) => {
      const raw = el.dataset.kilnProgress ?? el.dataset.progressValue ?? '0';
      const val = Math.min(100, Math.max(0, Number(raw) || 0));
      el.style.setProperty('--kiln-progress', `${val}%`);
    });

    // 2. Table overflow tabindex & real-overflow scroll hint
    queryAllWithSelf(scope, '.kiln-table-wrap').forEach(wrap => {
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

      const getVisibleChecks = () =>
        [...container.querySelectorAll('tbody input[type="checkbox"][data-kiln-row-check]')].filter(
          (c) => !c.disabled && !c.closest('tr[hidden]')
        );

      let savedPartial = null;
      const rememberPartialIfAny = () => {
        const vis = getVisibleChecks();
        const chk = vis.filter((c) => c.checked);
        if (chk.length > 0 && chk.length < vis.length) {
          savedPartial = new Set(chk);
        } else {
          savedPartial = null;
        }
      };

      let transition;
      const syncSelection = () => {
        const visibleChecks = getVisibleChecks();
        const checked = visibleChecks.filter((c) => c.checked);
        container.querySelectorAll('tbody input[type="checkbox"][data-kiln-row-check]').forEach((c) => {
          c.closest('tr')?.classList.toggle('is-selected', !c.disabled && c.checked && !c.closest('tr[hidden]'));
        });
        if (master) {
          master.checked = visibleChecks.length > 0 && checked.length === visibleChecks.length;
          master.indeterminate = checked.length > 0 && checked.length < visibleChecks.length;
        }
        if (bulkBar) {
          const show = checked.length > 0;
          // A re-selection must invalidate the pending hide, even if the bar is still visible.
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
              const full = { height: `${bulkBar.offsetHeight}px`, paddingTop: styles.paddingTop, paddingBottom: styles.paddingBottom, opacity: 1, overflow: 'hidden' };
              const empty = { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0, overflow: 'hidden' };
              const animation = bulkBar.animate(show ? [empty, full] : [full, empty], {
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
        if (!vis.length) {
          syncSelection();
          return;
        }
        const prevChecked = vis.filter((c) => c.checked);
        if (prevChecked.length > 0 && prevChecked.length < vis.length) {
          savedPartial = new Set(prevChecked);
          vis.forEach((c) => { c.checked = true; });
        } else if (prevChecked.length === vis.length) {
          vis.forEach((c) => { c.checked = false; });
        } else {
          const restorable = savedPartial ? vis.filter((c) => savedPartial.has(c)) : [];
          if (restorable.length > 0 && restorable.length < vis.length) {
            vis.forEach((c) => { c.checked = savedPartial.has(c); });
          } else {
            vis.forEach((c) => { c.checked = true; });
          }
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
            const chk = tr.querySelector('input[type="checkbox"][data-kiln-row-check]');
            const idx = vis.indexOf(chk);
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
          if (idx < 0) return;
          if (!swiping && idx === startIdx) return;
          let changed = false;
          if (!swiping) {
            swiping = true;
            container.classList.add('is-swiping-check');
            if (startCheck.checked !== targetState) {
              startCheck.checked = targetState;
              changed = true;
            }
          }
          const lo = Math.min(lastIdx, idx);
          const hi = Math.max(lastIdx, idx);
          for (let i = lo; i <= hi; i += 1) {
            if (vis[i].checked !== targetState) {
              vis[i].checked = targetState;
              changed = true;
            }
          }
          lastIdx = idx;
          if (changed) {
            rememberPartialIfAny();
            syncSelection();
          }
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

        document.addEventListener('pointerup', finishSwipe, { signal: dragCtrl.signal });
        document.addEventListener('pointercancel', finishSwipe, { signal: dragCtrl.signal });
      }, { signal });

      container.addEventListener('kiln:table-sync', syncSelection, { signal });

      clearBtn?.addEventListener('click', () => {
        savedPartial = null;
        container.querySelectorAll('tbody input[type="checkbox"][data-kiln-row-check]').forEach((c) => { c.checked = false; });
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
      const ctrl = new AbortController();
      const { signal } = ctrl;
      controlCleanups.set(wrap, () => {
        ctrl.abort();
        delete wrap.dataset.kilnSearchReady;
      });
      const sync = () => { clearBtn.hidden = input.value.length === 0; };
      input.addEventListener('input', sync, { signal });
      input.form?.addEventListener('reset', () => window.setTimeout(() => { if (!signal.aborted) sync(); }, 0), { signal });
      clearBtn.addEventListener('click', () => {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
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
      const ctrl = new AbortController();
      const { signal } = ctrl;
      controlCleanups.set(wrap, () => {
        ctrl.abort();
        delete wrap.dataset.kilnSecretReady;
      });
      const useEl = toggle.querySelector('use');

      const sync = () => {
        const hasContent = input.value !== '';
        toggle.hidden = !hasContent;
        toggle.disabled = Boolean(input.disabled);
        wrap.classList.toggle('has-toggle', hasContent);
        const visible = input.type === 'text';
        const label = visible
          ? (toggle.dataset.hideLabel || t('hideSecret'))
          : (toggle.dataset.showLabel || t('showSecret'));
        toggle.setAttribute('aria-label', label);
        toggle.setAttribute('title', label);
        if (useEl) {
          const href = useEl.getAttribute('href') || `${resolveSpriteUrl()}#eye`;
          useEl.setAttribute('href', `${href.split('#')[0]}#${visible ? 'eye-off' : 'eye'}`);
        }
      };

      toggle.addEventListener('click', () => {
        if (!input.value || input.disabled) return;
        input.type = input.type === 'text' ? 'password' : 'text';
        sync();
      }, { signal });
      input.addEventListener('input', () => {
        if (!input.value) input.type = 'password';
        sync();
      }, { signal });
      input.form?.addEventListener('reset', () => {
        window.setTimeout(() => {
          if (signal.aborted) return;
          input.type = 'password';
          sync();
        }, 0);
      }, { signal });
      sync();
    });

    // 6. Segmented controls (with GPU-accelerated sliding pill indicator)
    queryAllWithSelf(scope, '[data-kiln-segmented]').forEach((group) => {
      if (group.dataset.kilnSegmentedReady === 'true') return resizeMounts.get(group)?.();
      group.dataset.kilnSegmentedReady = 'true';
      const items = [...group.querySelectorAll('.kiln-segmented__item')];
      if (!items.length) return;
      const ctrl = new AbortController();
      const { signal } = ctrl;

      const thumb = document.createElement('span');
      thumb.className = 'kiln-segmented__thumb is-instant';
      thumb.setAttribute('aria-hidden', 'true');
      group.prepend(thumb);

      controlCleanups.set(group, () => {
        ctrl.abort();
        thumb.remove();
        group.classList.remove('has-thumb');
        delete group.dataset.kilnSegmentedReady;
      });

      const syncThumb = (instant = false) => {
        if (signal.aborted) return;
        const activeBtn = items.find((b) => b.classList.contains('is-active') || b.getAttribute('aria-pressed') === 'true');
        if (!activeBtn || activeBtn.offsetWidth === 0) return;
        group.classList.add('has-thumb');
        thumb.classList.toggle('is-instant', instant || reducedMotion());
        thumb.style.width = `${activeBtn.offsetWidth}px`;
        thumb.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
        if (instant) {
          void thumb.offsetWidth;
          thumb.classList.remove('is-instant');
        }
      };

      items.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
          items.forEach((other) => {
            const active = other === btn;
            other.classList.toggle('is-active', active);
            other.setAttribute('aria-pressed', String(active));
          });
          syncThumb(false);
          group.dispatchEvent(new CustomEvent('kiln:change', {
            bubbles: true,
            detail: { value: btn.dataset.value ?? btn.textContent?.trim() ?? '' },
          }));
        }, { signal });
      });

      watchSize(group, () => syncThumb(true));
      syncThumb(true);
      window.requestAnimationFrame(() => syncThumb(true));
    });

    // 7. File Dropzones
    queryAllWithSelf(scope, '[data-kiln-dropzone]').forEach((zone) => {
      if (zone.dataset.kilnDropzoneReady === 'true') return;
      zone.dataset.kilnDropzoneReady = 'true';
      const input = zone.querySelector('input[type="file"]');
      const fileList = zone.querySelector('[data-kiln-dropzone-files]');
      if (!input) return;
      const ctrl = new AbortController();
      const { signal } = ctrl;
      controlCleanups.set(zone, () => {
        ctrl.abort();
        zone.classList.remove('is-dragover');
        delete zone.dataset.kilnDropzoneReady;
      });

      const renderFiles = () => {
        if (!fileList) return;
        fileList.replaceChildren();
        const files = [...(input.files || [])];
        files.forEach((file, idx) => {
          const tag = document.createElement('span');
          tag.className = 'kiln-tag kiln-tag--primary';
          const kb = Math.max(1, Math.round(file.size / 1024));
          const text = document.createElement('span');
          text.textContent = `${file.name} (${kb} KB)`;
          tag.appendChild(text);
          if (typeof DataTransfer === 'function') {
            const rmBtn = document.createElement('button');
            rmBtn.type = 'button';
            rmBtn.className = 'kiln-tag__remove';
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
        if (!acceptStr || !acceptStr.trim()) return true;
        const rules = acceptStr.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
        if (!rules.length) return true;
        const name = (file.name || '').toLowerCase();
        const type = (file.type || '').toLowerCase();
        return rules.some((rule) => {
          if (rule.startsWith('.')) return name.endsWith(rule);
          if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
          return type === rule;
        });
      };

      ['dragenter', 'dragover'].forEach((ev) => {
        zone.addEventListener(ev, (e) => {
          e.preventDefault();
          if (input.disabled) return;
          zone.classList.add('is-dragover');
        }, { signal });
      });
      ['dragleave', 'drop'].forEach((ev) => {
        zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('is-dragover'); }, { signal });
      });
      zone.addEventListener('drop', (e) => {
        if (input.disabled) return;
        const dropped = [...(e.dataTransfer?.files || [])];
        if (!dropped.length) return;
        const accept = input.getAttribute('accept') || '';
        const allowed = dropped.filter((f) => matchesAccept(f, accept));
        if (!allowed.length) {
          const dict = getI18n(zone);
          const baseMsg = dict.dropzoneInvalidType || enI18n.dropzoneInvalidType;
          const hint = accept
            ? formatI18n(dict.dropzoneAllowedHint || enI18n.dropzoneAllowedHint, { accept })
            : '';
          const isZh = getSortLocale(zone) === 'zh-CN';
          const title = hint ? (isZh ? `${baseMsg}（${hint}）` : `${baseMsg} (${hint})`) : baseMsg;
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
      input.addEventListener('change', renderFiles, { signal });
      input.form?.addEventListener('reset', () => {
        window.setTimeout(() => { if (!signal.aborted) renderFiles(); }, 0);
      }, { signal });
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
        form.dataset.dirty = dirty ? 'true' : 'false';
        if (changed) {
          form.dispatchEvent(new CustomEvent('kiln:dirty-change', { bubbles: true, detail: { dirty } }));
        }
        syncBeforeUnload();
      };

      form.addEventListener('input', sync, { signal });
      form.addEventListener('change', sync, { signal });
      form.addEventListener('reset', () => window.setTimeout(() => { if (!signal.aborted) sync(); }, 0), { signal });
      form.addEventListener('kiln:form-clean', () => markClean(form), { signal });
      form.addEventListener('kiln:modal-discard', () => form.reset(), { signal });
      // A successful native navigation skips only the form being submitted.
      // Never clear the dirty baseline just because a submit event fired.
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
      field.dataset.kilnAiReady = 'true';
      const input = getAiFieldInput(field);
      const ctrl = new AbortController();
      const { signal } = ctrl;
      controlCleanups.set(field, () => {
        ctrl.abort();
        delete field.dataset.kilnAiReady;
      });

      field.querySelectorAll('[data-kiln-ai-trigger], [data-kiln-ai-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (field.classList.contains('is-loading') || btn.disabled) return;
          const action = btn.getAttribute('data-kiln-ai-action') || 'assist';
          field.dispatchEvent(new CustomEvent('kiln:ai-trigger', {
            bubbles: true,
            detail: {
              action,
              field,
              input,
              trigger: btn,
              value: input ? input.value : '',
            },
          }));
        }, { signal });
      });

      const undoBtn = field.querySelector('[data-kiln-ai-undo]');
      if (undoBtn) {
        undoBtn.addEventListener('click', () => undoAiField(field), { signal });
      }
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
