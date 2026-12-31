/* Accessible Enhanced Select (Listbox & Combobox) with silky enter/exit & Portal Lifecycle Cleanup */
(() => {
  let serial = 0;
  let openInstance = null;
  let openCombo = null;
  let globalsBound = false;
  const allInstances = new Set();
  const OPT_SEL = '[role="option"]:not([aria-disabled="true"])';
  const mk = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (tag === 'button') el.type = 'button';
    if (text != null) el.textContent = text;
    return el;
  };

  function place(inst) {
    if (!inst || inst.menu.hidden) return;
    positionFloating(inst.trigger, inst.menu, { align: 'start', gap: 6, edge: 12, matchWidth: inst.isCombo ? true : 'min' });
  }

  function closeInst(inst, restoreFocus = false, immediate = false) {
    if (!inst) return;
    hideFloatingPanel(inst.menu, immediate);
    inst.trigger.setAttribute('aria-expanded', 'false');
    if (openInstance === inst) openInstance = null;
    if (openCombo === inst) openCombo = null;
    if (restoreFocus && inst.trigger.isConnected) inst.trigger.focus({ preventScroll: true });
  }

  function teardown(inst) {
    if (openInstance === inst || openCombo === inst) closeInst(inst, false, true);
    inst.controller.abort();
    inst.observer?.disconnect();
    const { select, wrapper, previous } = inst;
    delete select.dataset.kilnListboxReady;
    delete select.dataset.kilnComboboxReady;
    for (const [attr, value] of previous) {
      if (value == null) select.removeAttribute(attr);
      else select.setAttribute(attr, value);
    }
    if (select.parentNode === wrapper) wrapper.replaceWith(select);
    inst.menu.remove();
    allInstances.delete(inst);
  }

  function wrapSelect(select, cls) {
    const previous = ['aria-hidden', 'tabindex'].map((attr) => [attr, select.getAttribute(attr)]);
    const wrapper = mk('div', cls);
    select.parentNode?.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    select.setAttribute('aria-hidden', 'true');
    select.tabIndex = -1;
    return { previous, wrapper };
  }

  function syncMirroredAria(select, trigger) {
    if (select.getAttribute('aria-invalid') === 'true') trigger.setAttribute('aria-invalid', 'true');
    else trigger.removeAttribute('aria-invalid');
    const desc = select.getAttribute('aria-describedby');
    if (desc) trigger.setAttribute('aria-describedby', desc);
    else trigger.removeAttribute('aria-describedby');
  }

  function observeSelect(inst, syncFn, signal) {
    const { select } = inst;
    select.addEventListener('change', () => syncFn(inst), { signal });
    select.form?.addEventListener('reset', () => queueMicrotask(() => { if (!signal.aborted) syncFn(inst); }), { signal });
    inst.observer = new MutationObserver(() => syncFn(inst));
    inst.observer.observe(select, {
      attributes: true,
      attributeFilter: ['disabled', 'aria-invalid', 'aria-describedby', 'aria-label', 'aria-labelledby'],
      childList: true,
      subtree: true,
    });
    allInstances.add(inst);
    syncFn(inst);
  }

  function resolveLabels(select, wrapper, menuId) {
    const associated = [];
    if (select.labels?.length > 0) {
      associated.push(...select.labels);
    } else {
      if (select.id) associated.push(...document.querySelectorAll(`label[for="${escapeSelector(select.id)}"]`));
      const wrapping = select.closest('label');
      if (wrapping && !associated.includes(wrapping)) associated.push(wrapping);
    }
    const labelIds = [];
    associated.forEach((labelEl, idx) => {
      const target = labelEl.contains(wrapper) ? labelEl.querySelector('.kiln-label') : labelEl;
      if (target && (!labelEl.contains(wrapper) || !target.contains(wrapper))) {
        if (!target.id) target.id = `${menuId}-lbl-${idx}`;
        labelIds.push(target.id);
      }
    });
    return { labels: associated, labelId: labelIds.join(' ') };
  }

  function appendOptionNodes(hostEl, idPrefix, select, options, isSelectedFn, filterFn) {
    hostEl.replaceChildren();
    let count = 0;
    let currentGroup = null;
    let currentGroupLabel = '';
    options.forEach((option) => {
      const label = option.textContent.trim();
      if (filterFn && !filterFn(option, label)) return;
      count += 1;
      const optgroup = option.parentElement?.tagName === 'OPTGROUP' ? option.parentElement : null;
      const groupLabel = optgroup?.label?.trim() || '';
      if (groupLabel !== currentGroupLabel) {
        currentGroupLabel = groupLabel;
        currentGroup = null;
        if (groupLabel) {
          currentGroup = mk('div', 'kiln-listbox__group');
          currentGroup.setAttribute('role', 'group');
          const heading = mk('div', 'kiln-listbox__group-label', groupLabel);
          heading.id = `${idPrefix}-g-${++serial}`;
          currentGroup.setAttribute('aria-labelledby', heading.id);
          currentGroup.appendChild(heading);
          hostEl.appendChild(currentGroup);
        }
      }
      const item = mk('div', 'kiln-listbox__option');
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(isSelectedFn(option)));
      item.setAttribute('tabindex', '-1');
      if (option.disabled || optgroup?.disabled) item.setAttribute('aria-disabled', 'true');
      item.dataset.value = option.value;
      item.append(mk('span', '', label), createIconSvg('check', 'kiln-icon kiln-listbox__check', select));
      (currentGroup || hostEl).appendChild(item);
    });
    return count;
  }

  function syncListbox(inst) {
    const { select, trigger, valueEl, menu, labelId } = inst;
    const options = [...select.options];
    const selected = select.selectedOptions[0] || options[0];
    valueEl.textContent = selected?.textContent?.trim() || '';
    valueEl.classList.toggle('is-placeholder', Boolean(selected && selected.value === ''));
    trigger.disabled = select.disabled;
    syncMirroredAria(select, trigger);

    const explicitLabelledBy = select.getAttribute('aria-labelledby')?.trim() || labelId;
    if (explicitLabelledBy) {
      menu.setAttribute('aria-labelledby', explicitLabelledBy);
      trigger.setAttribute('aria-labelledby', `${explicitLabelledBy} ${valueEl.id}`);
    } else {
      menu.setAttribute('aria-label', select.getAttribute('aria-label')?.trim() || t('listboxDefaultLabel'));
    }

    appendOptionNodes(menu, menu.id, select, options, (opt) => opt === selected);
    if (!menu.hidden) place(inst);
  }

  function chooseListbox(inst, val) {
    const option = [...inst.select.options].find((o) => o.value === val);
    if (!option || option.disabled || option.parentElement?.disabled) return;
    inst.select.value = val;
    inst.select.dispatchEvent(new Event('change', { bubbles: true }));
    syncListbox(inst);
    closeInst(inst, true);
  }

  function openListbox(inst, focusDir = 0) {
    if (inst.select.disabled) return;
    if (openInstance && openInstance !== inst) closeInst(openInstance, false, true);
    closeAllFloating();
    syncPortalTheme(inst.trigger);
    syncListbox(inst);
    openInstance = inst;
    showFloatingPanel(inst.menu, () => place(inst));
    inst.trigger.setAttribute('aria-expanded', 'true');

    const options = [...inst.menu.querySelectorAll(OPT_SEL)];
    if (!options.length) return;
    const selectedIdx = options.findIndex((o) => o.getAttribute('aria-selected') === 'true');
    let nextIdx = selectedIdx < 0 ? (focusDir < 0 ? options.length - 1 : 0) : selectedIdx;
    if (focusDir > 0) nextIdx = Math.min(options.length - 1, nextIdx + 1);
    else if (focusDir < 0) nextIdx = Math.max(0, nextIdx - 1);
    window.requestAnimationFrame(() => options[nextIdx]?.focus({ preventScroll: true }));
  }

  function renderComboOptions(inst, query = '') {
    const q = query.trim().toLowerCase();
    const visibleCount = appendOptionNodes(
      inst.listEl,
      inst.listEl.id,
      inst.select,
      [...inst.select.options],
      (opt) => opt.selected,
      q ? (opt, label) => label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q) : null,
    );
    inst.emptyEl.hidden = visibleCount > 0;
    if (!inst.menu.hidden) place(inst);
  }

  function syncCombo(inst) {
    const { select, trigger, valuesEl, searchInput } = inst;
    const selected = [...select.selectedOptions];
    const i18n = getI18n(select);
    trigger.setAttribute('aria-disabled', String(select.disabled));
    trigger.tabIndex = select.disabled ? -1 : 0;
    syncMirroredAria(select, trigger);
    const ariaLbl = select.getAttribute('aria-label');
    if (ariaLbl) trigger.setAttribute('aria-label', ariaLbl);

    valuesEl.replaceChildren();
    if (!selected.length) {
      valuesEl.appendChild(mk('span', 'kiln-combobox__placeholder', select.dataset.placeholder || i18n.comboboxPlaceholder));
    } else if (!select.multiple) {
      valuesEl.appendChild(mk('span', 'kiln-listbox__value', selected[0].textContent.trim()));
    } else {
      selected.forEach((opt) => {
        const text = opt.textContent.trim();
        const chip = mk('span', 'kiln-combobox__chip');
        chip.appendChild(mk('span', '', text));
        if (!(select.disabled || opt.disabled || opt.parentElement?.disabled)) {
          const btn = mk('button', 'kiln-combobox__chip-remove');
          btn.setAttribute('aria-label', `${i18n.removeLabel} ${text}`);
          btn.appendChild(createIconSvg('x', 'kiln-icon', select));
          btn.addEventListener('click', (event) => {
            event.stopPropagation();
            if (select.disabled || opt.disabled || opt.parentElement?.disabled) return;
            const prevIdx = [...valuesEl.querySelectorAll('.kiln-combobox__chip-remove')].indexOf(btn);
            opt.selected = false;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            syncCombo(inst);
            const rem = valuesEl.querySelectorAll('.kiln-combobox__chip-remove');
            const nextFocus = rem[Math.min(prevIdx, rem.length - 1)] || trigger;
            if (nextFocus.isConnected) nextFocus.focus();
          });
          chip.appendChild(btn);
        }
        valuesEl.appendChild(chip);
      });
    }
    renderComboOptions(inst, searchInput.value);
  }

  function openComboMenu(inst) {
    if (inst.select.disabled) return;
    closeAllFloating();
    getPortal(inst.select).appendChild(inst.menu);
    inst.searchInput.value = '';
    syncCombo(inst);
    openCombo = inst;
    inst.trigger.setAttribute('aria-expanded', 'true');
    showFloatingPanel(inst.menu, () => place(inst));
    window.requestAnimationFrame(() => inst.searchInput.focus({ preventScroll: true }));
  }

  registerFloatingController({
    isOpen: () => Boolean(openInstance?.menu.classList.contains('is-open')),
    close: (restoreFocus) => { if (openInstance) closeInst(openInstance, restoreFocus); },
  });
  registerFloatingController({
    isOpen: () => Boolean(openCombo?.menu.classList.contains('is-open')),
    close: (restoreFocus) => { if (openCombo) closeInst(openCombo, restoreFocus); },
  });

  registerCleanup((scope) => {
    for (const inst of [...allInstances]) {
      if (!inst.select.isConnected || (scope && scope.contains(inst.select))) teardown(inst);
    }
  });

  function bindGlobals() {
    if (globalsBound) return;
    globalsBound = true;
    document.addEventListener('click', (event) => {
      if (openInstance && !openInstance.wrapper.contains(event.target) && !openInstance.menu.contains(event.target)) {
        closeInst(openInstance);
      }
    });
    document.addEventListener('pointerdown', (event) => {
      if (openCombo && !openCombo.wrapper.contains(event.target) && !openCombo.menu.contains(event.target)) {
        closeInst(openCombo);
      }
    });
    const reposition = rafThrottle(() => {
      for (const active of [openInstance, openCombo]) {
        if (!active) continue;
        if (!isAnchorInView(active.trigger)) closeInst(active);
        else place(active);
      }
    });
    window.addEventListener('resize', reposition, { passive: true });
    document.addEventListener('scroll', reposition, { capture: true, passive: true });
    const closeOnNav = () => {
      if (openInstance) closeInst(openInstance, false, true);
      if (openCombo) closeInst(openCombo, false, true);
    };
    window.addEventListener('hashchange', closeOnNav, { passive: true });
    window.addEventListener('popstate', closeOnNav, { passive: true });
  }

  registerModule((scope) => {
    bindGlobals();

    queryAllWithSelf(scope, 'select[data-kiln-listbox]').forEach((select) => {
      if (select.dataset.kilnListboxReady === 'true') return;
      select.dataset.kilnListboxReady = 'true';
      const controller = new AbortController();
      const { signal } = controller;
      const { previous, wrapper } = wrapSelect(select, `kiln-listbox${select.classList.contains('kiln-select--sm') ? ' kiln-listbox--sm' : ''}`);

      const menuId = `kiln-listbox-${++serial}`;
      const trigger = mk('button', 'kiln-listbox__trigger');
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', menuId);

      const valueEl = mk('span', 'kiln-listbox__value');
      valueEl.id = `${menuId}-val`;
      trigger.append(valueEl, createIconSvg('chevron-down', 'kiln-icon kiln-listbox__chevron', select));
      wrapper.appendChild(trigger);

      const menu = mk('div', 'kiln-listbox__menu');
      menu.id = menuId;
      menu.setAttribute('role', 'listbox');
      menu.hidden = true;
      getPortal(select).appendChild(menu);

      const labelInfo = resolveLabels(select, wrapper, menuId);
      labelInfo.labels.forEach((labelEl) => {
        labelEl.addEventListener('click', (event) => {
          if (wrapper.contains(event.target) || menu.contains(event.target)) return;
          if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select')) return;
          event.preventDefault();
          if (!trigger.disabled) trigger.focus({ preventScroll: true });
        }, { signal });
      });

      const inst = { isCombo: false, controller, previous, select, wrapper, trigger, menu, valueEl, labelId: labelInfo.labelId, observer: null };

      trigger.addEventListener('click', () => (menu.classList.contains('is-open') ? closeInst(inst) : openListbox(inst)));
      trigger.addEventListener('keydown', (event) => {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
          event.preventDefault();
          openListbox(inst, event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0);
        } else if (event.key === 'Escape' && menu.classList.contains('is-open')) {
          event.preventDefault();
          event.stopPropagation();
          closeInst(inst);
        }
      });

      menu.addEventListener('click', (event) => {
        const opt = event.target instanceof Element ? event.target.closest('[role="option"]') : null;
        if (opt && opt.getAttribute('aria-disabled') !== 'true') chooseListbox(inst, opt.dataset.value ?? '');
      });
      menu.addEventListener('keydown', (event) => {
        const options = [...menu.querySelectorAll(OPT_SEL)];
        const current = options.indexOf(document.activeElement);
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeInst(inst, true);
        } else if (event.key === 'Tab') {
          closeInst(inst, true);
        } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          if (!options.length) return;
          const next =
            event.key === 'Home' ? 0
            : event.key === 'End' ? options.length - 1
            : event.key === 'ArrowDown' ? (current < 0 ? 0 : Math.min(options.length - 1, current + 1))
            : (current < 0 ? options.length - 1 : Math.max(0, current - 1));
          options[next]?.focus();
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          const opt = document.activeElement?.closest?.('[role="option"]');
          if (opt && opt.getAttribute('aria-disabled') !== 'true') chooseListbox(inst, opt.dataset.value ?? '');
        }
      });

      observeSelect(inst, syncListbox, signal);
    });

    queryAllWithSelf(scope, 'select[data-kiln-combobox]').forEach((select) => {
      if (select.dataset.kilnComboboxReady === 'true') return;
      select.dataset.kilnComboboxReady = 'true';
      const controller = new AbortController();
      const { signal } = controller;
      const { previous, wrapper } = wrapSelect(select, 'kiln-combobox');

      const menuId = `kiln-combobox-menu-${++serial}`;
      const listId = `${menuId}-list`;
      const trigger = mk('div', 'kiln-combobox__trigger');
      trigger.setAttribute('role', 'combobox');
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', listId);
      trigger.tabIndex = 0;

      const valuesEl = mk('div', 'kiln-combobox__values');
      trigger.append(valuesEl, createIconSvg('chevron-down', 'kiln-icon kiln-listbox__chevron', select));
      wrapper.appendChild(trigger);

      const menu = mk('div', 'kiln-listbox__menu kiln-combobox__menu');
      menu.id = menuId;
      menu.hidden = true;

      const i18n = getI18n(select);
      const searchWrap = mk('div', 'kiln-combobox__search-wrap');
      const searchInput = mk('input', 'kiln-combobox__search');
      searchInput.type = 'search';
      const searchLabel = select.dataset.searchPlaceholder || i18n.comboboxSearchPlaceholder;
      searchInput.placeholder = searchLabel;
      searchInput.setAttribute('aria-label', searchLabel);
      searchInput.setAttribute('aria-controls', listId);
      searchInput.autocomplete = 'off';
      searchWrap.append(createIconSvg('search', 'kiln-icon', select), searchInput);

      const listEl = mk('div', 'kiln-combobox__list');
      listEl.id = listId;
      listEl.setAttribute('role', 'listbox');
      if (select.multiple) listEl.setAttribute('aria-multiselectable', 'true');

      const emptyEl = mk('div', 'kiln-combobox__empty', select.dataset.emptyText || i18n.comboboxEmptyText);
      emptyEl.hidden = true;

      menu.append(searchWrap, listEl, emptyEl);
      getPortal(select).appendChild(menu);

      const inst = { isCombo: true, controller, previous, select, wrapper, trigger, valuesEl, menu, searchInput, listEl, emptyEl, observer: null };

      const labelInfo = resolveLabels(select, wrapper, menuId);
      if (labelInfo.labelId) {
        trigger.setAttribute('aria-labelledby', labelInfo.labelId);
        listEl.setAttribute('aria-labelledby', labelInfo.labelId);
      }
      labelInfo.labels.forEach((labelEl) => {
        labelEl.addEventListener('click', (event) => {
          if (menu.contains(event.target)) return;
          if (event.target instanceof Element && event.target.closest('a, button, input, textarea')) return;
          event.preventDefault();
          if (!wrapper.contains(event.target) && !select.disabled) {
            trigger.focus({ preventScroll: true });
            if (!menu.classList.contains('is-open')) openComboMenu(inst);
          }
        }, { signal });
      });

      trigger.addEventListener('click', () => (menu.classList.contains('is-open') ? closeInst(inst) : openComboMenu(inst)));
      trigger.addEventListener('keydown', (event) => {
        if (event.target !== trigger) return;
        if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
          event.preventDefault();
          openComboMenu(inst);
        } else if (event.key === 'Escape' && menu.classList.contains('is-open')) {
          event.preventDefault();
          event.stopPropagation();
          closeInst(inst);
        }
      });

      searchInput.addEventListener('input', () => renderComboOptions(inst, searchInput.value));
      searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeInst(inst, true);
        } else if (event.key === 'Tab') {
          closeInst(inst, false);
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          listEl.querySelector(OPT_SEL)?.focus();
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          const rows = listEl.querySelectorAll(OPT_SEL);
          rows[rows.length - 1]?.focus();
        }
      });

      const toggleValue = (val) => {
        const opt = [...select.options].find((o) => o.value === val);
        if (!opt || opt.disabled || opt.parentElement?.disabled) return;
        if (select.multiple) opt.selected = !opt.selected;
        else { select.value = val; closeInst(inst, true); }
        select.dispatchEvent(new Event('change', { bubbles: true }));
        syncCombo(inst);
      };

      listEl.addEventListener('click', (event) => {
        const row = event.target instanceof Element ? event.target.closest('[role="option"]') : null;
        if (row && row.getAttribute('aria-disabled') !== 'true') toggleValue(row.dataset.value ?? '');
      });
      listEl.addEventListener('keydown', (event) => {
        const rows = [...listEl.querySelectorAll(OPT_SEL)];
        const idx = rows.indexOf(document.activeElement);
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeInst(inst, true);
        } else if (event.key === 'Tab') {
          closeInst(inst, true);
        } else if (event.key === 'Home') {
          event.preventDefault();
          rows[0]?.focus();
        } else if (event.key === 'End') {
          event.preventDefault();
          rows[rows.length - 1]?.focus();
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          rows[Math.min(rows.length - 1, idx + 1)]?.focus();
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          if (idx <= 0) searchInput.focus();
          else rows[idx - 1]?.focus();
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          const row = document.activeElement?.closest?.('[role="option"]');
          if (row) toggleValue(row.dataset.value ?? '');
        }
      });

      observeSelect(inst, syncCombo, signal);
    });
  });
})();
