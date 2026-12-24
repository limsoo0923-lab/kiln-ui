/* Accessible Enhanced Select (Listbox) with silky enter/exit & Portal Lifecycle Cleanup */
(() => {
  let serial = 0;
  let openInstance = null;
  let globalListenersBound = false;
  const instances = new Set();

  function place(instance) {
    if (!instance || instance.menu.hidden) return;
    positionFloating(instance.trigger, instance.menu, { align: 'start', gap: 6, edge: 12, matchWidth: true });
  }

  function close(instance, restoreFocus = false, immediate = false) {
    if (!instance) return;
    hideFloatingPanel(instance.menu, immediate);
    instance.trigger.setAttribute('aria-expanded', 'false');
    if (openInstance === instance) openInstance = null;
    if (restoreFocus && instance.trigger.isConnected) instance.trigger.focus();
  }

  function restoreSelect(instance) {
    instance.controller.abort();
    instance.observer?.disconnect();
    const { select, wrapper, previous } = instance;
    delete select.dataset.kilnListboxReady;
    delete select.dataset.kilnComboboxReady;
    for (const [attr, value] of previous) {
      if (value == null) select.removeAttribute(attr);
      else select.setAttribute(attr, value);
    }
    if (select.parentNode === wrapper) wrapper.replaceWith(select);
  }

  function teardownInstance(instance) {
    if (openInstance === instance) close(instance, false, true);
    restoreSelect(instance);
    instance.menu.remove();
    instances.delete(instance);
  }

  function resolveLabels(select, wrapper, menuId) {
    const associated = [];
    if (select.labels && select.labels.length > 0) {
      associated.push(...select.labels);
    } else {
      if (select.id) {
        associated.push(...document.querySelectorAll(`label[for="${escapeSelector(select.id)}"]`));
      }
      const wrapping = select.closest('label');
      if (wrapping && !associated.includes(wrapping)) associated.push(wrapping);
    }

    const labelIds = [];
    associated.forEach((labelEl, idx) => {
      if (labelEl.contains(wrapper)) {
        const heading = labelEl.querySelector('.kiln-label');
        if (heading && !heading.contains(wrapper)) {
          if (!heading.id) heading.id = `${menuId}-lbl-${idx}`;
          labelIds.push(heading.id);
        }
      } else {
        if (!labelEl.id) labelEl.id = `${menuId}-lbl-${idx}`;
        labelIds.push(labelEl.id);
      }
    });

    return { labels: associated, labelId: labelIds.join(' ') };
  }

  function sync(instance) {
    const { select, trigger, valueEl, menu, labelId } = instance;
    const options = [...select.options];
    const selected = select.selectedOptions[0] || options[0];
    valueEl.textContent = selected?.textContent?.trim() || '';
    trigger.disabled = select.disabled;
    if (select.getAttribute('aria-invalid') === 'true') trigger.setAttribute('aria-invalid', 'true');
    else trigger.removeAttribute('aria-invalid');
    const description = select.getAttribute('aria-describedby');
    if (description) trigger.setAttribute('aria-describedby', description);
    else trigger.removeAttribute('aria-describedby');

    const explicitLabelledBy = select.getAttribute('aria-labelledby')?.trim() || labelId;
    if (explicitLabelledBy) {
      menu.setAttribute('aria-labelledby', explicitLabelledBy);
      trigger.setAttribute('aria-labelledby', `${explicitLabelledBy} ${valueEl.id}`);
    } else {
      const explicitLabel = select.getAttribute('aria-label')?.trim() || t('listboxDefaultLabel');
      menu.setAttribute('aria-label', explicitLabel);
    }

    menu.replaceChildren();
    let currentGroup = null;
    let currentGroupLabel = '';

    options.forEach((option) => {
      const optgroup = option.parentElement?.tagName === 'OPTGROUP' ? option.parentElement : null;
      const groupLabel = optgroup?.label?.trim() || '';
      if (groupLabel !== currentGroupLabel) {
        currentGroupLabel = groupLabel;
        currentGroup = null;
        if (groupLabel) {
          currentGroup = document.createElement('div');
          currentGroup.className = 'kiln-listbox__group';
          currentGroup.setAttribute('role', 'group');
          const heading = document.createElement('div');
          heading.className = 'kiln-listbox__group-label';
          heading.id = `${menu.id}-g-${++serial}`;
          heading.textContent = groupLabel;
          currentGroup.setAttribute('aria-labelledby', heading.id);
          currentGroup.appendChild(heading);
          menu.appendChild(currentGroup);
        }
      }

      const item = document.createElement('div');
      item.className = 'kiln-listbox__option';
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(option === selected));
      item.setAttribute('tabindex', '-1');
      if (option.disabled || optgroup?.disabled) item.setAttribute('aria-disabled', 'true');
      item.dataset.value = option.value;

      const labelSpan = document.createElement('span');
      labelSpan.textContent = option.textContent.trim();
      item.append(labelSpan, createIconSvg('check', 'kiln-icon kiln-listbox__check', select));
      (currentGroup || menu).appendChild(item);
    });

    if (!menu.hidden) place(instance);
  }

  function choose(instance, val) {
    const option = [...instance.select.options].find((o) => o.value === val);
    if (!option || option.disabled || option.parentElement?.disabled) return;
    instance.select.value = val;
    instance.select.dispatchEvent(new Event('change', { bubbles: true }));
    sync(instance);
    close(instance, true);
  }

  function open(instance, focusDir = 0) {
    if (instance.select.disabled) return;
    if (openInstance && openInstance !== instance) close(openInstance, false, true);
    closeAllFloating();
    syncPortalTheme(instance.trigger);
    sync(instance);
    openInstance = instance;
    showFloatingPanel(instance.menu, () => place(instance));
    instance.trigger.setAttribute('aria-expanded', 'true');

    const options = [...instance.menu.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
    if (!options.length) return;
    const selectedIdx = options.findIndex((o) => o.getAttribute('aria-selected') === 'true');
    let nextIdx = selectedIdx < 0 ? (focusDir < 0 ? options.length - 1 : 0) : selectedIdx;
    if (focusDir > 0) nextIdx = Math.min(options.length - 1, nextIdx + 1);
    else if (focusDir < 0) nextIdx = Math.max(0, nextIdx - 1);
    window.requestAnimationFrame(() => options[nextIdx]?.focus());
  }

  registerFloatingController({
    isOpen: () => Boolean(openInstance && openInstance.menu.classList.contains('is-open')),
    close: (restoreFocus) => { if (openInstance) close(openInstance, restoreFocus); },
  });

  registerCleanup((scope) => {
    for (const inst of [...instances]) {
      if (!inst.select.isConnected || (scope && scope.contains(inst.select))) {
        teardownInstance(inst);
      }
    }
  });

  function bindGlobal() {
    if (globalListenersBound) return;
    globalListenersBound = true;
    document.addEventListener('click', (event) => {
      if (openInstance && !openInstance.wrapper.contains(event.target) && !openInstance.menu.contains(event.target)) {
        close(openInstance);
      }
    });
    const reposition = rafThrottle(() => { if (openInstance) place(openInstance); });
    window.addEventListener('resize', reposition, { passive: true });
    document.addEventListener('scroll', reposition, { capture: true, passive: true });
  }

  registerModule((scope) => {
    bindGlobal();
    queryAllWithSelf(scope, 'select[data-kiln-listbox]').forEach((select) => {
      if (select.dataset.kilnListboxReady === 'true') return;
      select.dataset.kilnListboxReady = 'true';
      const controller = new AbortController();
      const { signal } = controller;
      const previous = ['aria-hidden', 'tabindex'].map((attr) => [attr, select.getAttribute(attr)]);

      const wrapper = document.createElement('div');
      wrapper.className = `kiln-listbox${select.classList.contains('kiln-select--sm') ? ' kiln-listbox--sm' : ''}`;
      select.parentNode?.insertBefore(wrapper, select);
      wrapper.appendChild(select);
      select.setAttribute('aria-hidden', 'true');
      select.tabIndex = -1;

      const menuId = `kiln-listbox-${++serial}`;
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'kiln-listbox__trigger';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', menuId);

      const valueEl = document.createElement('span');
      valueEl.id = `${menuId}-val`;
      valueEl.className = 'kiln-listbox__value';
      trigger.append(valueEl, createIconSvg('chevron-down', 'kiln-icon kiln-listbox__chevron', select));
      wrapper.appendChild(trigger);

      const menu = document.createElement('div');
      menu.id = menuId;
      menu.className = 'kiln-listbox__menu';
      menu.setAttribute('role', 'listbox');
      menu.hidden = true;
      getPortal(select).appendChild(menu);

      const labelInfo = resolveLabels(select, wrapper, menuId);
      labelInfo.labels.forEach((labelEl) => {
        labelEl.addEventListener('click', (event) => {
          if (wrapper.contains(event.target) || menu.contains(event.target)) return;
          if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select')) return;
          event.preventDefault();
          if (!trigger.disabled) trigger.focus();
        }, { signal });
      });

      const instance = { controller, previous, select, wrapper, trigger, menu, valueEl, labelId: labelInfo.labelId, observer: null };

      trigger.addEventListener('click', () => {
        if (!menu.classList.contains('is-open')) open(instance);
        else close(instance);
      });

      trigger.addEventListener('keydown', (event) => {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
          event.preventDefault();
          open(instance, event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0);
        } else if (event.key === 'Escape' && menu.classList.contains('is-open')) {
          event.preventDefault();
          event.stopPropagation();
          close(instance);
        }
      });

      menu.addEventListener('click', (event) => {
        const opt = event.target instanceof Element ? event.target.closest('[role="option"]') : null;
        if (opt && opt.getAttribute('aria-disabled') !== 'true') choose(instance, opt.dataset.value ?? '');
      });

      menu.addEventListener('keydown', (event) => {
        const options = [...menu.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
        const current = options.indexOf(document.activeElement);
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close(instance, true);
        } else if (event.key === 'Tab') {
          close(instance, true);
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
          if (opt && opt.getAttribute('aria-disabled') !== 'true') choose(instance, opt.dataset.value ?? '');
        }
      });

      select.addEventListener('change', () => sync(instance), { signal });
      select.form?.addEventListener('reset', () => queueMicrotask(() => { if (!signal.aborted) sync(instance); }), { signal });

      instance.observer = new MutationObserver(() => sync(instance));
      instance.observer.observe(select, {
        attributes: true,
        attributeFilter: ['disabled', 'aria-invalid', 'aria-describedby', 'aria-label', 'aria-labelledby'],
        childList: true,
        subtree: true,
      });

      instances.add(instance);
      sync(instance);
    });
  });

  /* Searchable Single / Multi-Select Combobox (select[data-kiln-combobox]) */
  let comboSerial = 0;
  let openCombo = null;
  let comboGlobalBound = false;
  const comboInstances = new Set();

  function placeCombo(inst) {
    if (!inst || inst.menu.hidden) return;
    positionFloating(inst.trigger, inst.menu, { align: 'start', gap: 6, edge: 12, matchWidth: true });
  }

  function closeCombo(inst, restoreFocus = false, immediate = false) {
    if (!inst) return;
    hideFloatingPanel(inst.menu, immediate);
    inst.trigger.setAttribute('aria-expanded', 'false');
    if (openCombo === inst) openCombo = null;
    if (restoreFocus && inst.trigger.isConnected) inst.trigger.focus();
  }

  function teardownCombo(inst) {
    if (openCombo === inst) closeCombo(inst, false, true);
    restoreSelect(inst);
    inst.menu.remove();
    comboInstances.delete(inst);
  }

  function renderComboOptions(inst, query = '') {
    const q = query.trim().toLowerCase();
    const { select, listEl, emptyEl } = inst;
    listEl.replaceChildren();
    let visibleCount = 0;

    [...select.options].forEach((option) => {
      const label = option.textContent.trim();
      if (q && !label.toLowerCase().includes(q) && !option.value.toLowerCase().includes(q)) return;
      visibleCount += 1;
      const row = document.createElement('div');
      row.className = 'kiln-listbox__option';
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(option.selected));
      row.setAttribute('tabindex', '-1');
      if (option.disabled) row.setAttribute('aria-disabled', 'true');
      row.dataset.value = option.value;
      const textSpan = document.createElement('span');
      textSpan.textContent = label;
      row.append(textSpan, createIconSvg('check', 'kiln-icon kiln-listbox__check', select));
      listEl.appendChild(row);
    });

    emptyEl.hidden = visibleCount > 0;
    if (!inst.menu.hidden) placeCombo(inst);
  }

  function syncCombo(inst) {
    const { select, trigger, valuesEl, searchInput } = inst;
    const isMulti = select.multiple;
    const selected = [...select.selectedOptions];
    const i18n = getI18n(select);
    const placeholder = select.dataset.placeholder || i18n.comboboxPlaceholder;
    trigger.setAttribute('aria-disabled', String(select.disabled));
    trigger.tabIndex = select.disabled ? -1 : 0;

    valuesEl.replaceChildren();
    if (!selected.length) {
      const ph = document.createElement('span');
      ph.className = 'kiln-combobox__placeholder';
      ph.textContent = placeholder;
      valuesEl.appendChild(ph);
    } else if (!isMulti) {
      const valSpan = document.createElement('span');
      valSpan.className = 'kiln-listbox__value';
      valSpan.textContent = selected[0].textContent.trim();
      valuesEl.appendChild(valSpan);
    } else {
      selected.forEach((opt) => {
        const chip = document.createElement('span');
        chip.className = 'kiln-combobox__chip';
        const txt = document.createElement('span');
        txt.textContent = opt.textContent.trim();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kiln-combobox__chip-remove';
        btn.setAttribute('aria-label', `${i18n.removeLabel} ${opt.textContent.trim()}`);
        btn.appendChild(createIconSvg('x', 'kiln-icon', select));
        btn.addEventListener('click', (event) => {
          event.stopPropagation();
          if (select.disabled) return;
          opt.selected = false;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          syncCombo(inst);
        });
        chip.append(txt, btn);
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
    showFloatingPanel(inst.menu, () => placeCombo(inst));
    window.requestAnimationFrame(() => inst.searchInput.focus({ preventScroll: true }));
  }

  registerFloatingController({
    isOpen: () => Boolean(openCombo && openCombo.menu.classList.contains('is-open')),
    close: (restoreFocus) => { if (openCombo) closeCombo(openCombo, restoreFocus); },
  });

  registerCleanup((scope) => {
    for (const inst of [...comboInstances]) {
      if (!inst.select.isConnected || (scope && scope.contains(inst.select))) {
        teardownCombo(inst);
      }
    }
  });

  function bindComboGlobals() {
    if (comboGlobalBound) return;
    comboGlobalBound = true;
    document.addEventListener('pointerdown', (event) => {
      if (!openCombo) return;
      if (openCombo.wrapper.contains(event.target) || openCombo.menu.contains(event.target)) return;
      closeCombo(openCombo);
    });
    const reposition = rafThrottle(() => { if (openCombo) placeCombo(openCombo); });
    window.addEventListener('resize', reposition, { passive: true });
    window.addEventListener('scroll', reposition, { capture: true, passive: true });
  }

  registerModule((scope) => {
    bindComboGlobals();
    queryAllWithSelf(scope, 'select[data-kiln-combobox]').forEach((select) => {
      if (select.dataset.kilnComboboxReady === 'true') return;
      select.dataset.kilnComboboxReady = 'true';
      const controller = new AbortController();
      const { signal } = controller;
      const previous = ['aria-hidden', 'tabindex'].map((attr) => [attr, select.getAttribute(attr)]);

      const wrapper = document.createElement('div');
      wrapper.className = 'kiln-combobox';
      select.parentNode.insertBefore(wrapper, select);
      wrapper.appendChild(select);
      select.tabIndex = -1;
      select.setAttribute('aria-hidden', 'true');

      const menuId = `kiln-combobox-menu-${++comboSerial}`;
      const trigger = document.createElement('div');
      trigger.className = 'kiln-combobox__trigger';
      trigger.setAttribute('role', 'combobox');
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', menuId);
      trigger.tabIndex = 0;

      const valuesEl = document.createElement('div');
      valuesEl.className = 'kiln-combobox__values';
      const chevron = createIconSvg('chevron-down', 'kiln-icon kiln-listbox__chevron', select);
      trigger.append(valuesEl, chevron);
      wrapper.appendChild(trigger);

      const menu = document.createElement('div');
      menu.className = 'kiln-listbox__menu kiln-combobox__menu';
      menu.id = menuId;
      menu.hidden = true;

      const searchWrap = document.createElement('div');
      searchWrap.className = 'kiln-combobox__search-wrap';
      const i18n = getI18n(select);
      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'kiln-combobox__search';
      searchInput.placeholder = select.dataset.searchPlaceholder || i18n.comboboxSearchPlaceholder;
      searchInput.autocomplete = 'off';
      searchWrap.append(createIconSvg('search', 'kiln-icon', select), searchInput);

      const listEl = document.createElement('div');
      listEl.className = 'kiln-combobox__list';
      listEl.setAttribute('role', 'listbox');
      if (select.multiple) listEl.setAttribute('aria-multiselectable', 'true');

      const emptyEl = document.createElement('div');
      emptyEl.className = 'kiln-combobox__empty';
      emptyEl.textContent = select.dataset.emptyText || i18n.comboboxEmptyText;
      emptyEl.hidden = true;

      menu.append(searchWrap, listEl, emptyEl);
      getPortal(select).appendChild(menu);

      const inst = { controller, previous, select, wrapper, trigger, valuesEl, menu, searchInput, listEl, emptyEl, observer: null };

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
            trigger.focus();
            if (!menu.classList.contains('is-open')) openComboMenu(inst);
          }
        }, { signal });
      });

      trigger.addEventListener('click', () => {
        if (!menu.classList.contains('is-open')) openComboMenu(inst);
        else closeCombo(inst);
      });

      trigger.addEventListener('keydown', (event) => {
        if (['Enter', ' ', 'ArrowDown'].includes(event.key)) {
          event.preventDefault();
          openComboMenu(inst);
        }
      });

      searchInput.addEventListener('input', () => renderComboOptions(inst, searchInput.value));
      searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeCombo(inst, true);
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          listEl.querySelector('[role="option"]:not([aria-disabled="true"])')?.focus();
        }
      });

      function toggleValue(val) {
        const opt = [...select.options].find((o) => o.value === val);
        if (!opt || opt.disabled) return;
        if (select.multiple) {
          opt.selected = !opt.selected;
        } else {
          select.value = val;
          closeCombo(inst, true);
        }
        select.dispatchEvent(new Event('change', { bubbles: true }));
        syncCombo(inst);
      }

      listEl.addEventListener('click', (event) => {
        const row = event.target instanceof Element ? event.target.closest('[role="option"]') : null;
        if (row && row.getAttribute('aria-disabled') !== 'true') toggleValue(row.dataset.value ?? '');
      });

      listEl.addEventListener('keydown', (event) => {
        const rows = [...listEl.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
        const idx = rows.indexOf(document.activeElement);
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeCombo(inst, true);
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

      select.addEventListener('change', () => syncCombo(inst), { signal });
      select.form?.addEventListener('reset', () => queueMicrotask(() => { if (!signal.aborted) syncCombo(inst); }), { signal });

      inst.observer = new MutationObserver(() => syncCombo(inst));
      inst.observer.observe(select, { attributes: true, attributeFilter: ['disabled'], childList: true, subtree: true });

      comboInstances.add(inst);
      syncCombo(inst);
    });
  });
})();
