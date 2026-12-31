/* Accessible Tabs & Section Nav Controller with GPU Sliding Ink Bar & Directional Panel Cross-Fade */
(() => {
  const cleanups = new Map();
  const syncs = new WeakMap();
  const nowMs = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
  const ownEls = (root, sel, scopeSel) => [...root.querySelectorAll(sel)].filter((el) => (el.closest(scopeSel) || root) === root);
  const isTabSelected = (t) => t.classList.contains('is-active') || t.getAttribute('aria-selected') === 'true';

  function createInk(host) {
    if (!host) return null;
    const ink = document.createElement('span');
    ink.className = 'kiln-tabs__ink is-instant';
    ink.setAttribute('aria-hidden', 'true');
    host.appendChild(ink);
    return ink;
  }

  function applyInkGeometry(host, ink, activeEl, instant, vertical, setTop, state) {
    if (!ink || !host) return;
    if (!activeEl) {
      host.classList.remove('has-ink');
      ink.style.opacity = '0';
      return;
    }
    if (activeEl.offsetWidth === 0 && activeEl.offsetHeight === 0) return;
    const useInstant = instant || !host.classList.contains('has-ink') || reducedMotion();
    if (!useInstant) state.until = nowMs() + 260;
    host.classList.add('has-ink');
    ink.style.opacity = '';
    ink.classList.toggle('is-instant', useInstant);
    if (vertical) {
      ink.style.width = '';
      ink.style.height = `${activeEl.offsetHeight}px`;
      ink.style.transform = `translateY(${activeEl.offsetTop}px)`;
    } else {
      ink.style.height = '';
      ink.style.width = `${activeEl.offsetWidth}px`;
      if (setTop) ink.style.top = `${activeEl.offsetTop + activeEl.offsetHeight - 1}px`;
      ink.style.transform = `translateX(${activeEl.offsetLeft}px)`;
    }
    if (useInstant && !reducedMotion()) {
      void ink.offsetWidth;
      ink.classList.remove('is-instant');
    }
  }

  function mountInkWatcher(host, signal, state, syncFn) {
    const syncSmart = () => syncFn(!(Boolean(host?.classList.contains('has-ink')) && nowMs() < state.until));
    if (host) watchSize(host, syncSmart);
    syncFn(true);
    window.requestAnimationFrame(() => { if (!signal.aborted) syncSmart(); });
    return syncSmart;
  }

  registerCleanup((scope) => {
    for (const [node, cleanup] of [...cleanups]) {
      if (!node.isConnected || (scope && (scope === node || scope.contains(node)))) {
        cleanup();
        cleanups.delete(node);
      }
    }
  });

  registerModule((scope) => {
    queryAllWithSelf(scope, '[data-kiln-tabs]').forEach((group) => {
      const findList = () => ownEls(group, '.kiln-tabs__list, .kiln-canvas-tabs', '[data-kiln-tabs]')[0] || null;
      if (group.dataset.kilnTabsReady === 'true') {
        const existingList = findList();
        if (existingList) resizeMounts.get(existingList)?.();
        syncs.get(group)?.();
        return;
      }
      group.dataset.kilnTabsReady = 'true';

      const getTabs = () => ownEls(group, '[role="tab"][data-kiln-tab]', '[data-kiln-tabs]');
      const getPanels = () => ownEls(group, '[role="tabpanel"][data-kiln-panel]', '[data-kiln-tabs]');
      const tabs = getTabs();
      if (!tabs.length) {
        delete group.dataset.kilnTabsReady;
        return;
      }

      const controller = new AbortController();
      const { signal } = controller;
      const list = findList();
      const ink = createInk(list);
      const state = { until: 0 };

      cleanups.set(group, () => {
        controller.abort();
        ink?.remove();
        list?.classList.remove('has-ink');
        syncs.delete(group);
        delete group.dataset.kilnTabsReady;
      });

      const isVertical = () => {
        if (!list) return false;
        const dir = typeof window.getComputedStyle === 'function' ? window.getComputedStyle(list).flexDirection : '';
        if (dir) return dir.startsWith('column');
        return group.classList.contains('kiln-tabs--vertical') || list.getAttribute('aria-orientation') === 'vertical';
      };

      let currentIndex = Math.max(0, tabs.findIndex(isTabSelected));

      const syncInk = (instant = false) => {
        if (signal.aborted) return;
        const activeTab = getTabs().find(isTabSelected);
        if (activeTab) applyInkGeometry(list, ink, activeTab, instant, isVertical(), false, state);
      };

      const activate = (target, focus = false, updateHash = false, animate = true, emit = true) => {
        const curTabs = getTabs();
        const byNode = typeof target !== 'string';
        const name = byNode ? (target.dataset.kilnTab || '') : target;
        const nextIdx = byNode ? curTabs.indexOf(target) : curTabs.findIndex((t) => t.dataset.kilnTab === name);
        const dir = nextIdx >= currentIndex ? 1 : -1;
        if (nextIdx >= 0) currentIndex = nextIdx;

        curTabs.forEach((tab) => {
          const active = byNode ? tab === target : tab.dataset.kilnTab === name;
          tab.setAttribute('aria-selected', String(active));
          tab.tabIndex = active ? 0 : -1;
          tab.setAttribute('tabindex', active ? '0' : '-1');
          tab.classList.toggle('is-active', active);
          if (active && focus) tab.focus();
        });

        const vertical = isVertical();
        getPanels().forEach((panel) => {
          const show = panel.dataset.kilnPanel === name;
          const wasHidden = panel.hidden;
          panel.hidden = !show;
          if (show && wasHidden && animate && !reducedMotion() && typeof panel.animate === 'function') {
            const axis = vertical ? 'Y' : 'X';
            panel.animate(
              [{ opacity: 0, transform: `translate${axis}(${dir * (vertical ? 6 : 8)}px)` }, { opacity: 1, transform: `translate${axis}(0)` }],
              { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
            );
          }
        });

        if (!emit) return;
        syncInk(!animate);
        if (updateHash && group.hasAttribute('data-kiln-tabs-hash')) {
          try { window.history.replaceState(null, '', `#${encodeURIComponent(name)}`); } catch { /* opaque origin */ }
        }
        group.dispatchEvent(new CustomEvent('kiln:tab-change', { bubbles: true, detail: { tab: name } }));
      };

      const delegateRoot = list || group;
      delegateRoot.addEventListener('click', (event) => {
        const tab = event.target instanceof Element ? event.target.closest('[role="tab"][data-kiln-tab]') : null;
        if (!tab || (tab.closest('[data-kiln-tabs]') || group) !== group || tab.disabled) return;
        activate(tab.dataset.kilnTab || '', false, true);
      }, { signal });

      delegateRoot.addEventListener('keydown', (event) => {
        const tab = event.target instanceof Element ? event.target.closest('[role="tab"][data-kiln-tab]') : null;
        if (!tab || (tab.closest('[data-kiln-tabs]') || group) !== group) return;
        const vertical = isVertical();
        const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft';
        const nextKey = vertical ? 'ArrowDown' : 'ArrowRight';
        if (![prevKey, nextKey, 'Home', 'End'].includes(event.key)) return;
        const enabledTabs = getTabs().filter((el) => !el.disabled);
        if (!enabledTabs.length) return;
        event.preventDefault();
        const cur = enabledTabs.indexOf(tab);
        const nextIdx =
          event.key === 'Home' ? 0
          : event.key === 'End' ? enabledTabs.length - 1
          : event.key === nextKey ? (cur + 1) % enabledTabs.length
          : (cur - 1 + enabledTabs.length) % enabledTabs.length;
        activate(enabledTabs[nextIdx].dataset.kilnTab || '', true, true);
      }, { signal });

      if (group.hasAttribute('data-kiln-tabs-hash')) {
        const syncFromHash = (animate = false) => {
          if (!window.location.hash) return false;
          let hashName = '';
          try { hashName = decodeURIComponent(window.location.hash.slice(1)); } catch { return false; }
          if (getTabs().some((tab) => tab.dataset.kilnTab === hashName && !tab.disabled)) {
            activate(hashName, false, false, animate);
            return true;
          }
          return false;
        };
        window.addEventListener('hashchange', () => { if (group.isConnected) syncFromHash(true); }, { signal });
        if (syncFromHash(false)) {
          syncs.set(group, mountInkWatcher(list, signal, state, syncInk));
          return;
        }
      }

      const curTabs = getTabs();
      const initialActive = curTabs.find((tab) => tab.classList.contains('is-active') && !tab.disabled)
        || curTabs.find((tab) => tab.getAttribute('aria-selected') === 'true' && !tab.disabled)
        || curTabs.find((tab) => !tab.disabled);
      if (initialActive) activate(initialActive, false, false, false, false);
      syncs.set(group, mountInkWatcher(list, signal, state, syncInk));
    });

    // Progressive GPU sliding ink bar for .kiln-section-nav
    queryAllWithSelf(scope, '.kiln-section-nav').forEach((nav) => {
      if (nav.dataset.kilnSectionNavReady === 'true') {
        resizeMounts.get(nav)?.();
        syncs.get(nav)?.();
        return;
      }
      const getLinks = () => ownEls(nav, '.kiln-section-nav__link', '.kiln-section-nav');
      if (!getLinks().length) return;

      nav.dataset.kilnSectionNavReady = 'true';
      const controller = new AbortController();
      const { signal } = controller;
      const ink = createInk(nav);
      const state = { until: 0 };
      let lastActive = null;
      let observer = null;

      cleanups.set(nav, () => {
        controller.abort();
        observer?.disconnect();
        ink.remove();
        nav.classList.remove('has-ink');
        syncs.delete(nav);
        delete nav.dataset.kilnSectionNavReady;
      });

      const getActiveLink = () => {
        const links = getLinks();
        return links.find((el) => el.classList.contains('is-active'))
          || links.find((el) => ['page', 'true'].includes(el.getAttribute('aria-current')))
          || links.find((el) => el.getAttribute('aria-selected') === 'true')
          || null;
      };

      const syncInk = (instant = false) => {
        if (signal.aborted) return;
        lastActive = getActiveLink();
        applyInkGeometry(nav, ink, lastActive, instant, false, true, state);
      };

      nav.addEventListener('click', (event) => {
        if ((event.button && event.button !== 0) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target?.closest?.('.kiln-section-nav__link');
        if (!link || !nav.contains(link) || (link.closest('.kiln-section-nav') || nav) !== nav) return;
        if (link.disabled || link.getAttribute('aria-disabled') === 'true') return;
        if (getActiveLink() === link) { syncInk(false); return; }
        const href = link.getAttribute('href') || '';
        if (event.defaultPrevented || link.tagName === 'BUTTON' || !link.hasAttribute('href') || href.startsWith('#')) {
          const links = getLinks();
          const hadCurrent = links.some((el) => el.hasAttribute('aria-current'));
          links.forEach((item) => {
            const active = item === link;
            item.classList.toggle('is-active', active);
            if (hadCurrent) {
              if (active) item.setAttribute('aria-current', 'page');
              else item.removeAttribute('aria-current');
            }
            if (item.getAttribute('role') === 'tab') item.setAttribute('aria-selected', String(active));
          });
          syncInk(false);
        } else {
          queueMicrotask(() => { if (!signal.aborted && getActiveLink() !== lastActive) syncInk(false); });
        }
      }, { signal });

      if (typeof MutationObserver === 'function') {
        observer = new MutationObserver((records) => {
          if (signal.aborted) return;
          const relevant = !Array.isArray(records) || !records.length || records.some((m) =>
            m.type === 'childList'
              ? [...(m.addedNodes || []), ...(m.removedNodes || [])].some((n) => n !== ink)
              : (m.target !== ink && m.target !== nav)
          );
          if (relevant) syncInk(false);
        });
        observer.observe(nav, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-current', 'aria-selected'] });
      }

      const watcher = mountInkWatcher(nav, signal, state, syncInk);
      syncs.set(nav, () => (nav.classList.contains('has-ink') && getActiveLink() !== lastActive ? syncInk(false) : watcher()));
    });
  });
})();
