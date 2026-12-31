/* Accessible Tree View & Checkable Permission/Category Tree Controller */
(() => {
  const boundTrees = new Map();
  const runningAnims = new WeakMap();

  function directChildByClass(el, cls) {
    if (!el || !el.children) return null;
    for (let i = 0; i < el.children.length; i += 1) {
      const child = el.children[i];
      if (child.classList?.contains(cls)) return child;
    }
    return null;
  }

  function getDirectItems(container) {
    const out = [];
    if (!container || !container.children) return out;
    for (let i = 0; i < container.children.length; i += 1) {
      const child = container.children[i];
      if (child.classList?.contains('kiln-tree__item')) out.push(child);
    }
    return out;
  }

  function getRow(item) {
    return directChildByClass(item, 'kiln-tree__row');
  }

  function getGroup(item) {
    return directChildByClass(item, 'kiln-tree__group');
  }

  function isBranch(item) {
    return Boolean(getGroup(item));
  }

  function isDisabled(item) {
    return item?.getAttribute('aria-disabled') === 'true';
  }

  function isExpanded(item) {
    return item?.getAttribute('aria-expanded') === 'true' && !item.classList.contains('is-closing');
  }

  function getItemCheckbox(item) {
    const row = getRow(item);
    if (!row) return null;
    return row.querySelector('input[type="checkbox"].kiln-tree__check, input[type="checkbox"]');
  }

  function getItemValue(item) {
    const dataVal = item?.getAttribute('data-value');
    if (dataVal !== null && dataVal !== '') return dataVal;
    const cb = getItemCheckbox(item);
    if (cb) {
      const attrVal = cb.getAttribute('value');
      if (attrVal !== null && attrVal !== '') return attrVal;
      if (cb.value) return cb.value;
    }
    return '';
  }

  function collectAllItems(container, out = []) {
    for (const item of getDirectItems(container)) {
      out.push(item);
      const group = getGroup(item);
      if (group) collectAllItems(group, out);
    }
    return out;
  }

  function collectVisibleItems(container, out = []) {
    for (const item of getDirectItems(container)) {
      if (item.hidden) continue;
      out.push(item);
      const group = getGroup(item);
      if (group && isExpanded(item) && !group.hidden) {
        collectVisibleItems(group, out);
      }
    }
    return out;
  }

  function getParentItem(item, tree) {
    let cur = item?.parentNode;
    while (cur && cur !== tree) {
      if (cur.classList?.contains('kiln-tree__item')) return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  function getChildCheckboxes(group) {
    const out = [];
    for (const childItem of getDirectItems(group)) {
      const cb = getItemCheckbox(childItem);
      if (cb) {
        out.push(cb);
      } else {
        const sub = getGroup(childItem);
        if (sub) out.push(...getChildCheckboxes(sub));
      }
    }
    return out;
  }

  function getDescendantCheckboxes(group, out = []) {
    for (const childItem of getDirectItems(group)) {
      const cb = getItemCheckbox(childItem);
      if (cb) out.push(cb);
      const sub = getGroup(childItem);
      if (sub) getDescendantCheckboxes(sub, out);
    }
    return out;
  }

  function syncAriaChecked(item, cb) {
    if (!cb) return;
    if (cb.indeterminate) item.setAttribute('aria-checked', 'mixed');
    else item.setAttribute('aria-checked', cb.checked ? 'true' : 'false');
  }

  function shouldCascade(tree) {
    return tree.getAttribute('data-kiln-tree-cascade') !== 'false';
  }

  function syncBranchFromChildren(item, cascade) {
    const group = getGroup(item);
    if (group) {
      for (const child of getDirectItems(group)) {
        syncBranchFromChildren(child, cascade);
      }
    }
    const cb = getItemCheckbox(item);
    if (!cb) return;
    if (cascade && group) {
      const childCbs = getChildCheckboxes(group);
      if (childCbs.length > 0) {
        let checkedCount = 0;
        let indeterminateCount = 0;
        for (const c of childCbs) {
          if (c.indeterminate) indeterminateCount += 1;
          else if (c.checked) checkedCount += 1;
        }
        const allChecked = checkedCount === childCbs.length;
        const someChecked = checkedCount > 0 || indeterminateCount > 0;
        cb.checked = allChecked;
        cb.indeterminate = someChecked && !allChecked;
      }
    }
    syncAriaChecked(item, cb);
  }

  function syncTreeCheckStates(tree) {
    const cascade = shouldCascade(tree);
    for (const item of getDirectItems(tree)) {
      syncBranchFromChildren(item, cascade);
    }
  }

  function syncAncestorsFrom(item, tree) {
    const cascade = shouldCascade(tree);
    let cur = item;
    while (cur) {
      const cb = getItemCheckbox(cur);
      const group = getGroup(cur);
      if (cb) {
        if (cascade && group) {
          const childCbs = getChildCheckboxes(group);
          if (childCbs.length > 0) {
            let checkedCount = 0;
            let indeterminateCount = 0;
            for (const c of childCbs) {
              if (c.indeterminate) indeterminateCount += 1;
              else if (c.checked) checkedCount += 1;
            }
            const allChecked = checkedCount === childCbs.length;
            const someChecked = checkedCount > 0 || indeterminateCount > 0;
            cb.checked = allChecked;
            cb.indeterminate = someChecked && !allChecked;
          }
        }
        syncAriaChecked(cur, cb);
      }
      cur = getParentItem(cur, tree);
    }
  }

  function collectCheckedValues(tree) {
    const checkedValues = [];
    const leafValues = [];
    for (const item of collectAllItems(tree)) {
      const cb = getItemCheckbox(item);
      if (cb && cb.checked && !cb.indeterminate) {
        const val = getItemValue(item);
        checkedValues.push(val);
        const group = getGroup(item);
        if (!group || getDirectItems(group).length === 0) {
          leafValues.push(val);
        }
      }
    }
    return { checkedValues, leafValues };
  }

  function emitChange(tree, target) {
    const { checkedValues, leafValues } = collectCheckedValues(tree);
    tree.dispatchEvent(new CustomEvent('kiln:tree-change', {
      bubbles: true,
      detail: { checkedValues, leafValues, target },
    }));
  }

  function setRovingTabindex(tree, activeItem) {
    for (const item of collectAllItems(tree)) {
      item.setAttribute('tabindex', item === activeItem ? '0' : '-1');
    }
  }

  function focusItem(tree, item) {
    if (!item) return;
    setRovingTabindex(tree, item);
    item.focus?.();
  }

  function cancelGroupAnim(group) {
    const anim = runningAnims.get(group);
    if (anim) {
      anim.cancel();
      runningAnims.delete(group);
    }
  }

  function initTree(tree) {
    if (boundTrees.has(tree)) return;
    const ctrl = new AbortController();
    const sig = { signal: ctrl.signal };
    const trackedGroups = new Set();

    boundTrees.set(tree, {
      abort() {
        ctrl.abort();
        for (const g of trackedGroups) {
          cancelGroupAnim(g);
          g.style.overflow = '';
        }
        trackedGroups.clear();
      },
    });

    if (!tree.hasAttribute('role')) tree.setAttribute('role', 'tree');
    if (tree.hasAttribute('data-kiln-tree-checkable') && !tree.hasAttribute('aria-multiselectable')) {
      tree.setAttribute('aria-multiselectable', 'true');
    }
    const isSelectable = tree.hasAttribute('data-kiln-tree-selectable');

    // Normalize initial ARIA roles, expand/collapse visibility, and toggle tabindex
    const items = collectAllItems(tree);
    let initialSelected = null;
    for (const item of items) {
      if (!item.hasAttribute('role')) item.setAttribute('role', 'treeitem');
      const row = getRow(item);
      const toggle = row ? directChildByClass(row, 'kiln-tree__toggle') : null;
      if (toggle && !toggle.hasAttribute('tabindex')) {
        toggle.setAttribute('tabindex', '-1');
      }
      const group = getGroup(item);
      if (group) {
        if (!group.hasAttribute('role')) group.setAttribute('role', 'group');
        const expandedAttr = item.getAttribute('aria-expanded');
        if (expandedAttr === 'true') {
          group.hidden = false;
        } else if (expandedAttr === 'false') {
          group.hidden = true;
        } else {
          const open = !group.hidden;
          item.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
      }
      if (isSelectable) {
        const selected = item.classList.contains('is-selected') || item.getAttribute('aria-selected') === 'true';
        if (selected && !initialSelected) {
          initialSelected = item;
          item.classList.add('is-selected');
          item.setAttribute('aria-selected', 'true');
        } else {
          item.classList.remove('is-selected');
          item.setAttribute('aria-selected', 'false');
        }
      }
    }

    // Initial tri-state sync for checkable trees
    syncTreeCheckStates(tree);

    // Initialize roving tabindex on first visible active item
    const initialVisible = collectVisibleItems(tree);
    const activeInitial = (initialSelected && initialVisible.includes(initialSelected))
      ? initialSelected
      : (initialVisible.find((el) => el.getAttribute('tabindex') === '0') || initialVisible[0] || null);
    if (activeInitial) setRovingTabindex(tree, activeInitial);

    const setExpanded = (item, expand, { animate = true, emit = true } = {}) => {
      const group = getGroup(item);
      if (!group || isDisabled(item)) return false;
      const targetState = Boolean(expand);
      const currentlyExpanded = isExpanded(item);
      if (targetState === currentlyExpanded) return false;

      cancelGroupAnim(group);
      trackedGroups.add(group);
      item.setAttribute('aria-expanded', targetState ? 'true' : 'false');

      if (!animate || reducedMotion() || typeof group.animate !== 'function') {
        item.classList.remove('is-closing');
        group.hidden = !targetState;
      } else if (targetState) {
        item.classList.remove('is-closing');
        group.hidden = false;
        const fullHeight = group.getBoundingClientRect().height;
        if (fullHeight > 0) {
          group.style.overflow = 'hidden';
          const anim = group.animate(
            [
              { height: '0px', opacity: 0 },
              { height: `${fullHeight}px`, opacity: 1 },
            ],
            { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
          runningAnims.set(group, anim);
          const clean = () => {
            group.style.overflow = '';
            if (runningAnims.get(group) === anim) runningAnims.delete(group);
          };
          anim.onfinish = clean;
          anim.oncancel = clean;
        }
      } else {
        const startHeight = group.getBoundingClientRect().height;
        if (startHeight <= 0) {
          item.classList.remove('is-closing');
          group.hidden = true;
        } else {
          item.classList.add('is-closing');
          group.style.overflow = 'hidden';
          const anim = group.animate(
            [
              { height: `${startHeight}px`, opacity: 1 },
              { height: '0px', opacity: 0 },
            ],
            { duration: 170, easing: 'cubic-bezier(0.4, 0, 1, 1)' }
          );
          runningAnims.set(group, anim);
          anim.onfinish = () => {
            group.style.overflow = '';
            if (runningAnims.get(group) === anim) runningAnims.delete(group);
            group.hidden = true;
            item.classList.remove('is-closing');
          };
          anim.oncancel = () => {
            group.style.overflow = '';
            if (runningAnims.get(group) === anim) runningAnims.delete(group);
            item.classList.remove('is-closing');
          };
        }
      }

      // If collapsing hid the current roving tab stop, move tabindex="0" to the collapsed branch
      if (!targetState) {
        const activeInHidden = collectAllItems(group).some((el) => el.getAttribute('tabindex') === '0');
        if (activeInHidden) setRovingTabindex(tree, item);
      }

      if (emit) {
        tree.dispatchEvent(new CustomEvent('kiln:tree-toggle', {
          bubbles: true,
          detail: { item, value: getItemValue(item), expanded: targetState },
        }));
      }
      return true;
    };

    const selectItem = (item, { emit = true } = {}) => {
      if (!item || isDisabled(item)) return;
      for (const el of collectAllItems(tree)) {
        const active = el === item;
        el.classList.toggle('is-selected', active);
        el.setAttribute('aria-selected', active ? 'true' : 'false');
      }
      setRovingTabindex(tree, item);
      if (emit) {
        tree.dispatchEvent(new CustomEvent('kiln:tree-select', {
          bubbles: true,
          detail: { item, value: getItemValue(item) },
        }));
      }
    };

    const handleCheckboxChange = (cb, item) => {
      if (isDisabled(item)) return;
      cb.indeterminate = false;
      if (shouldCascade(tree)) {
        const group = getGroup(item);
        if (group) {
          for (const childCb of getDescendantCheckboxes(group)) {
            if (!childCb.disabled) {
              childCb.checked = cb.checked;
              childCb.indeterminate = false;
            }
          }
          // Re-sync sub-branches in case any disabled descendants remained fixed
          for (const child of getDirectItems(group)) {
            syncBranchFromChildren(child, true);
          }
        }
      }
      syncAncestorsFrom(item, tree);
      emitChange(tree, cb);
    };

    // Click delegation (toggle button, branch row, selectable node)
    tree.addEventListener('click', (event) => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return;
      const item = event.target.closest('.kiln-tree__item');
      if (!item || item.closest('[data-kiln-tree]') !== tree) return;
      const row = getRow(item);
      if (!row || !row.contains(event.target)) return;

      const toggle = event.target.closest('.kiln-tree__toggle');
      if (toggle && row.contains(toggle)) {
        if (isDisabled(item)) return;
        setRovingTabindex(tree, item);
        setExpanded(item, !isExpanded(item));
        return;
      }

      if (isDisabled(item)) return;

      // Never hijack checkbox, label, or arbitrary nested interactive controls
      const checkbox = getItemCheckbox(item);
      if (checkbox && (event.target === checkbox || event.target.closest('label')?.contains(checkbox))) {
        setRovingTabindex(tree, item);
        return;
      }

      const nodeTrigger = event.target.closest('.kiln-tree__node');
      if (nodeTrigger && row.contains(nodeTrigger)) {
        setRovingTabindex(tree, item);
        if (tree.hasAttribute('data-kiln-tree-selectable')) {
          selectItem(item);
        } else if (isBranch(item) && nodeTrigger.tagName !== 'A') {
          setExpanded(item, !isExpanded(item));
        }
        return;
      }

      const interactive = event.target.closest('a, button, input, select, textarea, label');
      if (interactive && row.contains(interactive)) return;

      setRovingTabindex(tree, item);
      if (tree.hasAttribute('data-kiln-tree-selectable')) {
        selectItem(item);
      } else if (isBranch(item)) {
        setExpanded(item, !isExpanded(item));
      }
    }, sig);

    // Checkbox change delegation (mouse click, label click, or Space toggle)
    tree.addEventListener('change', (event) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.tagName !== 'INPUT' || event.target.type !== 'checkbox') return;
      const item = event.target.closest('.kiln-tree__item');
      if (!item || item.closest('[data-kiln-tree]') !== tree) return;
      if (getItemCheckbox(item) !== event.target) return;
      handleCheckboxChange(event.target, item);
    }, sig);

    // Sync roving tabindex on focusin
    tree.addEventListener('focusin', (event) => {
      if (!(event.target instanceof Element)) return;
      const item = event.target.closest('.kiln-tree__item');
      if (!item || item.closest('[data-kiln-tree]') !== tree) return;
      setRovingTabindex(tree, item);
    }, sig);

    // WAI-ARIA Tree keyboard navigation
    tree.addEventListener('keydown', (event) => {
      if (!(event.target instanceof Element)) return;
      const tag = event.target.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && event.target.type !== 'checkbox')) {
        return;
      }
      const item = event.target.closest('.kiln-tree__item');
      if (!item || item.closest('[data-kiln-tree]') !== tree) return;

      const key = event.key;
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
        const visible = collectVisibleItems(tree);
        if (!visible.length) return;
        const idx = visible.indexOf(item);
        if (key === 'ArrowDown') {
          event.preventDefault();
          if (idx >= 0 && idx < visible.length - 1) focusItem(tree, visible[idx + 1]);
        } else if (key === 'ArrowUp') {
          event.preventDefault();
          if (idx > 0) focusItem(tree, visible[idx - 1]);
        } else if (key === 'Home') {
          event.preventDefault();
          focusItem(tree, visible[0]);
        } else if (key === 'End') {
          event.preventDefault();
          focusItem(tree, visible[visible.length - 1]);
        }
        return;
      }

      if (key === 'ArrowRight') {
        event.preventDefault();
        if (isBranch(item) && !isDisabled(item)) {
          if (!isExpanded(item)) {
            setExpanded(item, true);
          } else {
            const firstChild = getDirectItems(getGroup(item)).find((el) => !el.hidden);
            if (firstChild) focusItem(tree, firstChild);
          }
        }
        return;
      }

      if (key === 'ArrowLeft') {
        event.preventDefault();
        if (isBranch(item) && isExpanded(item) && !isDisabled(item)) {
          setExpanded(item, false);
        } else {
          const parent = getParentItem(item, tree);
          if (parent) focusItem(tree, parent);
        }
        return;
      }

      if (key === ' ' || key === 'Spacebar') {
        if (isDisabled(item)) return;
        const cb = getItemCheckbox(item);
        if (cb && event.target === cb) return;
        if (cb && !cb.disabled) {
          event.preventDefault();
          cb.checked = !cb.checked;
          cb.indeterminate = false;
          cb.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (tree.hasAttribute('data-kiln-tree-selectable')) {
          event.preventDefault();
          selectItem(item);
        }
        return;
      }

      if (key === 'Enter') {
        if (isDisabled(item)) return;
        if (event.target !== item) return;
        if (tree.hasAttribute('data-kiln-tree-selectable')) {
          event.preventDefault();
          selectItem(item);
        } else if (isBranch(item)) {
          event.preventDefault();
          setExpanded(item, !isExpanded(item));
        } else {
          const row = getRow(item);
          const node = row?.querySelector('a.kiln-tree__node, button.kiln-tree__node');
          if (node) {
            event.preventDefault();
            node.click?.();
          }
        }
      }
    }, sig);

    // Re-sync tri-state cleanly when enclosing form resets
    const form = tree.closest?.('form');
    if (form) {
      form.addEventListener('reset', (event) => {
        const syncReset = () => {
          if (ctrl.signal.aborted || event.defaultPrevented) return;
          let hasCheckbox = false;
          for (const item of collectAllItems(tree)) {
            const cb = getItemCheckbox(item);
            if (cb) {
              hasCheckbox = true;
              cb.indeterminate = false;
            }
          }
          if (hasCheckbox) {
            syncTreeCheckStates(tree);
            emitChange(tree, form);
          }
        };
        if (typeof queueMicrotask === 'function') queueMicrotask(syncReset);
        else window.setTimeout(syncReset, 0);
      }, sig);
    }
  }

  registerCleanup((scope) => {
    for (const [el, entry] of [...boundTrees.entries()]) {
      if (!el.isConnected || (scope && (el === scope || scope.contains?.(el)))) {
        entry.abort();
        boundTrees.delete(el);
      }
    }
  });

  registerModule((scope) => {
    queryAllWithSelf(scope, '[data-kiln-tree]').forEach(initTree);
  });
})();
