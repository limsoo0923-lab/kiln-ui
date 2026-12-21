/* Accessible Tabs Controller with GPU Sliding Ink Bar & Directional Panel Cross-Fade */
(() => {
  const tabCleanups = new Map();

  registerCleanup((scope) => {
    for (const [group, cleanup] of [...tabCleanups]) {
      if (!group.isConnected || (scope && scope.contains(group))) {
        cleanup();
        tabCleanups.delete(group);
      }
    }
  });

  registerModule((scope) => {
    queryAllWithSelf(scope, '[data-kiln-tabs]').forEach((group) => {
      if (group.dataset.kilnTabsReady === 'true') return resizeMounts.get(group.querySelector('.kiln-tabs__list'))?.();
      group.dataset.kilnTabsReady = 'true';

      const controller = new AbortController();
      const { signal } = controller;

      const list = [...group.querySelectorAll('.kiln-tabs__list')].find((el) => el.closest('[data-kiln-tabs]') === group) || null;
      const tabs = [...group.querySelectorAll('[role="tab"][data-kiln-tab]')].filter((el) => el.closest('[data-kiln-tabs]') === group);
      const panels = [...group.querySelectorAll('[role="tabpanel"][data-kiln-panel]')].filter((el) => el.closest('[data-kiln-tabs]') === group);
      if (!tabs.length) {
        delete group.dataset.kilnTabsReady;
        return;
      }

      let ink = null;
      if (list) {
        ink = document.createElement('span');
        ink.className = 'kiln-tabs__ink is-instant';
        ink.setAttribute('aria-hidden', 'true');
        list.appendChild(ink);
      }

      tabCleanups.set(group, () => {
        controller.abort();
        ink?.remove();
        list?.classList.remove('has-ink');
        delete group.dataset.kilnTabsReady;
      });

      const isVertical = () => {
        if (!list) return false;
        if (typeof window.getComputedStyle === 'function') {
          const dir = window.getComputedStyle(list).flexDirection;
          if (dir) return dir.startsWith('column');
        }
        return group.classList.contains('kiln-tabs--vertical') || list.getAttribute('aria-orientation') === 'vertical';
      };

      let currentIndex = Math.max(0, tabs.findIndex((t) => t.classList.contains('is-active') || t.getAttribute('aria-selected') === 'true'));

      const syncInk = (instant = false) => {
        if (!ink || !list) return;
        const activeTab = tabs.find((t) => t.classList.contains('is-active') || t.getAttribute('aria-selected') === 'true');
        if (!activeTab || (activeTab.offsetWidth === 0 && activeTab.offsetHeight === 0)) return;
        const vertical = isVertical();
        list.classList.add('has-ink');
        ink.classList.toggle('is-instant', instant || reducedMotion());
        if (vertical) {
          ink.style.width = '';
          ink.style.height = `${activeTab.offsetHeight}px`;
          ink.style.transform = `translateY(${activeTab.offsetTop}px)`;
        } else {
          ink.style.height = '';
          ink.style.width = `${activeTab.offsetWidth}px`;
          ink.style.transform = `translateX(${activeTab.offsetLeft}px)`;
        }
        if (instant) {
          void ink.offsetWidth;
          ink.classList.remove('is-instant');
        }
      };

      const activate = (name, { focus = false, updateHash = false, animate = true } = {}) => {
        const nextIdx = tabs.findIndex((t) => t.dataset.kilnTab === name);
        const dir = nextIdx >= currentIndex ? 1 : -1;
        currentIndex = nextIdx >= 0 ? nextIdx : currentIndex;

        tabs.forEach((tab) => {
          const active = tab.dataset.kilnTab === name;
          tab.setAttribute('aria-selected', active ? 'true' : 'false');
          tab.setAttribute('tabindex', active ? '0' : '-1');
          tab.classList.toggle('is-active', active);
          if (active && focus) tab.focus();
        });

        const vertical = isVertical();
        panels.forEach((panel) => {
          const show = panel.dataset.kilnPanel === name;
          const wasHidden = panel.hidden;
          panel.hidden = !show;
          if (show && wasHidden && animate && !reducedMotion() && typeof panel.animate === 'function') {
            const fromTransform = vertical ? `translateY(${dir * 6}px)` : `translateX(${dir * 8}px)`;
            const toTransform = vertical ? 'translateY(0)' : 'translateX(0)';
            panel.animate(
              [
                { opacity: 0, transform: fromTransform },
                { opacity: 1, transform: toTransform },
              ],
              { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
            );
          }
        });

        syncInk(!animate);

        if (updateHash && group.hasAttribute('data-kiln-tabs-hash')) {
          try {
            window.history.replaceState(null, '', `#${encodeURIComponent(name)}`);
          } catch {
            // Ignore history restrictions in opaque origins.
          }
        }
        group.dispatchEvent(new CustomEvent('kiln:tab-change', { bubbles: true, detail: { tab: name } }));
      };

      tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          if (tab.disabled) return;
          activate(tab.dataset.kilnTab || '', { updateHash: true });
        }, { signal });

        tab.addEventListener('keydown', (event) => {
          const vertical = isVertical();
          const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft';
          const nextKey = vertical ? 'ArrowDown' : 'ArrowRight';
          if (![prevKey, nextKey, 'Home', 'End'].includes(event.key)) return;
          const enabledTabs = tabs.filter((el) => !el.disabled);
          if (!enabledTabs.length) return;
          event.preventDefault();
          const cur = enabledTabs.indexOf(tab);
          const nextIdx =
            event.key === 'Home' ? 0
            : event.key === 'End' ? enabledTabs.length - 1
            : event.key === nextKey ? (cur + 1) % enabledTabs.length
            : (cur - 1 + enabledTabs.length) % enabledTabs.length;
          activate(enabledTabs[nextIdx].dataset.kilnTab || '', { focus: true, updateHash: true });
        }, { signal });
      });

      if (list) watchSize(list, () => syncInk(true));

      if (group.hasAttribute('data-kiln-tabs-hash')) {
        const syncFromHash = (animate = false) => {
          if (!window.location.hash) return false;
          const hashName = decodeURIComponent(window.location.hash.slice(1));
          if (tabs.some((tab) => tab.dataset.kilnTab === hashName && !tab.disabled)) {
            activate(hashName, { animate });
            return true;
          }
          return false;
        };
        window.addEventListener('hashchange', () => {
          if (group.isConnected) syncFromHash(true);
        }, { signal });
        if (syncFromHash(false)) return;
      }
      syncInk(true);
      window.requestAnimationFrame(() => syncInk(true));
    });
  });
})();
