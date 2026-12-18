/* Forms, Clipboard Copy, Secret Toggle, Search Clear, Segmented, Dropzone, Table Selection/Sort/Overflow & Cleanup */
const formsApi = (() => {
  const formEntries = new Map();
  let leaving = false;
  let beforeUnloadBound = false;
  let globalListenersBound = false;

  function serializeForm(form) {
    const params = new URLSearchParams(new FormData(form));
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
    const successMsg = options.successMessage || t('copySuccess');
    const errorMsg = options.errorMessage || t('copyError');
    const showToast = options.toast !== false;

    const done = (ok) => {
      if (showToast) {
        toastApi.show({
          id: 'kiln-copy-feedback',
          type: ok ? 'success' : 'error',
          title: ok ? successMsg : errorMsg,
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
    const overflows = wrap.clientWidth > 0 && wrap.scrollWidth > wrap.clientWidth + 1;
    if (overflows) wrap.setAttribute('tabindex', '0');
    else wrap.removeAttribute('tabindex');
    // Only reveal adjacent scroll hint when table genuinely overflows!
    const prev = wrap.previousElementSibling;
    if (prev && prev.classList.contains('kiln-table-scroll-hint')) {
      prev.classList.toggle('is-visible', overflows);
    }
  }

  registerCleanup((scope) => {
    for (const [form] of [...formEntries]) {
      if (!form.isConnected || (scope && scope.contains(form))) {
        formEntries.get(form).controller.abort();
        formEntries.delete(form);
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
          successMessage: copyBtn.dataset.copySuccess || t('copySuccess'),
          errorMessage: copyBtn.dataset.copyError || t('copyError'),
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
            rows.sort((a, b) => {
              const va = a.cells[colIdx]?.dataset.sortValue ?? a.cells[colIdx]?.textContent?.trim() ?? '';
              const vb = b.cells[colIdx]?.dataset.sortValue ?? b.cells[colIdx]?.textContent?.trim() ?? '';
              const na = Number(va.replace(/,/g, ''));
              const nb = Number(vb.replace(/,/g, ''));
              const cmp = !Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== ''
                ? na - nb
                : va.localeCompare(vb, 'zh-CN');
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
      const confirmed = await overlayEngine.confirm({
        title: t('unsavedLeaveTitle'),
        description: t('unsavedLeaveDesc'),
        body: t('unsavedLeaveBody'),
        confirmLabel: t('unsavedLeaveConfirm'),
        warning: true,
        danger: false,
      }, link.closest('[inert]') ? document.activeElement : link);
      if (!confirmed) return;
      leaving = true;
      syncBeforeUnload();
      window.location.assign(dest.href);
    });
  }

  registerModule((scope) => {
    bindGlobal();

    // 1. Progress bars
    scope.querySelectorAll('[data-kiln-progress], [data-progress-value]').forEach((el) => {
      const raw = el.dataset.kilnProgress ?? el.dataset.progressValue ?? '0';
      const val = Math.min(100, Math.max(0, Number(raw) || 0));
      el.style.setProperty('--kiln-progress', `${val}%`);
    });

    // 2. Table overflow tabindex & real-overflow scroll hint
    scope.querySelectorAll('.kiln-table-wrap').forEach(wrap => {
      syncTableWrapOverflow(wrap);
      watchSize(wrap, () => syncTableWrapOverflow(wrap));
      const table = wrap.querySelector('.kiln-table');
      if (table) watchSize(table, () => syncTableWrapOverflow(wrap));
    });

    // 3. Table select-all + bulk bar (skips hidden filtered rows & disabled checkboxes!)
    scope.querySelectorAll('[data-kiln-table-select]').forEach((container) => {
      if (container.dataset.kilnTableSelectReady === 'true') return;
      container.dataset.kilnTableSelectReady = 'true';
      const master = container.querySelector('[data-kiln-select-all]');
      const bulkBar = container.querySelector('[data-kiln-bulk-bar]');
      const countEl = container.querySelector('[data-kiln-bulk-count]');
      const clearBtn = container.querySelector('[data-kiln-bulk-clear]');

      const getVisibleChecks = () =>
        [...container.querySelectorAll('tbody input[type="checkbox"][data-kiln-row-check]')].filter(
          (c) => !c.disabled && !c.closest('tr[hidden]')
        );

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
        const next = master.checked;
        getVisibleChecks().forEach((c) => { c.checked = next; });
        syncSelection();
      });

      container.addEventListener('change', (event) => {
        if (event.target instanceof HTMLInputElement && event.target.matches('[data-kiln-row-check]')) {
          syncSelection();
        }
      });

      container.addEventListener('kiln:table-sync', syncSelection);

      clearBtn?.addEventListener('click', () => {
        container.querySelectorAll('tbody input[type="checkbox"][data-kiln-row-check]').forEach((c) => { c.checked = false; });
        syncSelection();
      });

      syncSelection();
    });

    // 4. Search input clear button (with form reset sync)
    scope.querySelectorAll('.kiln-search').forEach((wrap) => {
      if (wrap.dataset.kilnSearchReady === 'true') return;
      wrap.dataset.kilnSearchReady = 'true';
      const input = wrap.querySelector('input');
      const clearBtn = wrap.querySelector('.kiln-search__clear');
      if (!input || !clearBtn) return;
      const sync = () => { clearBtn.hidden = input.value.length === 0; };
      input.addEventListener('input', sync);
      input.form?.addEventListener('reset', () => window.setTimeout(sync, 0));
      clearBtn.addEventListener('click', () => {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.focus();
      });
      sync();
    });

    // 5. Secret field reveal toggle (with form reset sync back to password)
    scope.querySelectorAll('.kiln-secret').forEach((wrap) => {
      if (wrap.dataset.kilnSecretReady === 'true') return;
      wrap.dataset.kilnSecretReady = 'true';
      const input = wrap.querySelector('input');
      const toggle = wrap.querySelector('[data-kiln-secret-toggle]');
      if (!input || !toggle) return;
      const useEl = toggle.querySelector('use');

      const sync = () => {
        const hasContent = input.value !== '' || input.dataset.secretConfigured === 'true';
        toggle.hidden = !hasContent;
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
        if (!input.value) return;
        input.type = input.type === 'text' ? 'password' : 'text';
        sync();
      });
      input.addEventListener('input', () => {
        if (!input.value) input.type = 'password';
        sync();
      });
      input.form?.addEventListener('reset', () => {
        window.setTimeout(() => {
          input.type = 'password';
          sync();
        }, 0);
      });
      sync();
    });

    // 6. Segmented controls (with GPU-accelerated sliding pill indicator)
    scope.querySelectorAll('[data-kiln-segmented]').forEach((group) => {
      if (group.dataset.kilnSegmentedReady === 'true') return resizeMounts.get(group)?.();
      group.dataset.kilnSegmentedReady = 'true';
      const items = [...group.querySelectorAll('.kiln-segmented__item')];
      if (!items.length) return;

      const thumb = document.createElement('span');
      thumb.className = 'kiln-segmented__thumb is-instant';
      thumb.setAttribute('aria-hidden', 'true');
      group.prepend(thumb);

      const syncThumb = (instant = false) => {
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
        });
      });

      watchSize(group, () => syncThumb(true));
      syncThumb(true);
      window.requestAnimationFrame(() => syncThumb(true));
    });

    // 7. File Dropzones
    scope.querySelectorAll('[data-kiln-dropzone]').forEach((zone) => {
      if (zone.dataset.kilnDropzoneReady === 'true') return;
      zone.dataset.kilnDropzoneReady = 'true';
      const input = zone.querySelector('input[type="file"]');
      const fileList = zone.querySelector('[data-kiln-dropzone-files]');
      if (!input) return;

      const renderFiles = () => {
        if (!fileList) return;
        fileList.replaceChildren();
        [...(input.files || [])].forEach((file) => {
          const tag = document.createElement('span');
          tag.className = 'kiln-tag kiln-tag--primary';
          const kb = Math.max(1, Math.round(file.size / 1024));
          tag.textContent = `${file.name} (${kb} KB)`;
          fileList.appendChild(tag);
        });
      };

      ['dragenter', 'dragover'].forEach((ev) => {
        zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('is-dragover'); });
      });
      ['dragleave', 'drop'].forEach((ev) => {
        zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('is-dragover'); });
      });
      zone.addEventListener('drop', (e) => {
        if (e.dataTransfer?.files?.length) {
          input.files = e.dataTransfer.files;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
      input.addEventListener('change', renderFiles);
    });

    // 8. Unsaved form guard
    scope.querySelectorAll('form[data-kiln-unsaved-guard], form[data-unsaved-guard]').forEach((form) => {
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
      form.addEventListener('reset', () => queueMicrotask(() => { if (!signal.aborted) sync(); }), { signal });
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
  });

  return {
    markClean,
    isDirty,
    copy: copyText,
    syncTables: () => document.querySelectorAll('.kiln-table-wrap').forEach(syncTableWrapOverflow),
  };
})();
