/* Kiln UI Documentation Router (View Transitions + WAAPI), Smooth Code Accordion & Interactive Demos */
document.addEventListener('DOMContentLoaded', () => {
  const shell = window.KilnDocsShell;
  const rawPages = [...document.querySelectorAll('article[data-doc-page]')];
  const pageBySlug = new Map(rawPages.map((p) => [p.dataset.docPage, p]));
  const navOrder = shell?.navGroups
    ? shell.navGroups.flatMap((g) => g.items.map((i) => i.slug).filter((s) => s && pageBySlug.has(s)))
    : [];
  const pages = [
    ...navOrder.map((s) => pageBySlug.get(s)),
    ...rawPages.filter((p) => !navOrder.includes(p.dataset.docPage)),
  ];
  const pagerPrev = document.getElementById('doc-pager-prev');
  const pagerNext = document.getElementById('doc-pager-next');
  const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

  let currentSlug = '';
  let activePageAnim = null;

  document.querySelectorAll('[data-doc-version]').forEach(node => {
    node.textContent = window.KilnUI?.version || '资源未加载';
  });

  function focusHeading(slug) {
    const heading = pageBySlug.get(slug)?.querySelector('h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  function commitPage(targetSlug, { pushHash = false } = {}) {
    pages.forEach((p) => {
      p.hidden = p.dataset.docPage !== targetSlug;
    });

    shell?.setActiveDoc(targetSlug);

    const idx = pages.findIndex((p) => p.dataset.docPage === targetSlug);
    if (pagerPrev) {
      const prev = pages[idx - 1];
      pagerPrev.hidden = !prev;
      if (prev) {
        pagerPrev.href = `#${prev.dataset.docPage}`;
        pagerPrev.innerHTML = `<kbd>←</kbd> ${prev.dataset.docTitle}`;
      }
    }
    if (pagerNext) {
      const next = pages[idx + 1];
      pagerNext.hidden = !next;
      if (next) {
        pagerNext.href = `#${next.dataset.docPage}`;
        pagerNext.innerHTML = `${next.dataset.docTitle} <kbd>→</kbd>`;
      }
    }

    if (pushHash && window.location.hash !== `#${targetSlug}`) {
      window.history.pushState(null, '', `#${targetSlug}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    // Sync Tabs ink bars & Segmented thumbs synchronously BEFORE paint so frame 0 never jumps
    window.dispatchEvent(new Event('resize'));
  }

  function activatePage(slug, { pushHash = false, animate = true } = {}) {
    const targetSlug = pages.some((p) => p.dataset.docPage === slug) ? slug : pages[0]?.dataset.docPage;
    if (!targetSlug) return;
    if (targetSlug === currentSlug) return;

    const isInitial = currentSlug === '';
    currentSlug = targetSlug;

    commitPage(targetSlug, { pushHash });

    if (document.activeElement instanceof HTMLElement && document.activeElement.closest('#docs-sidebar')) {
      document.activeElement.blur();
    }

    if (!animate || isInitial || reducedMotion()) return;

    const nextPage = pages.find((p) => p.dataset.docPage === targetSlug);
    if (nextPage && typeof nextPage.animate === 'function') {
      activePageAnim?.cancel();
      activePageAnim = nextPage.animate(
        [
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
      activePageAnim.onfinish = () => { activePageAnim = null; };
    }
  }

  shell?.setDocNavigator((slug) => {
    activatePage(slug, { pushHash: true });
    shell.setDrawerOpen(false);
    focusHeading(slug);
  });

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const slug = link.hash.slice(1);
    if (!pageBySlug.has(slug)) return;
    event.preventDefault();
    activatePage(slug, { pushHash: true });
    shell?.setDrawerOpen(false);
    focusHeading(slug);
  });

  [pagerPrev, pagerNext].forEach((btn) => {
    btn?.addEventListener('click', (e) => {
      e.preventDefault();
      const slug = (btn.getAttribute('href') || '').slice(1);
      activatePage(slug, { pushHash: true });
    });
  });

  // Keyboard navigation: Left/Right arrows (or [ / ]) switch to previous/next component page
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const isPrev = e.key === 'ArrowLeft' || e.key === '[';
    const isNext = e.key === 'ArrowRight' || e.key === ']';
    if (!isPrev && !isNext) return;
    if (window.KilnUI?.modal.getActive() || window.KilnUI?.drawer.getActive()) return;

    const activeEl = document.activeElement;
    if (activeEl instanceof Element) {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName) || activeEl.isContentEditable) return;
      if (activeEl.closest('[role="tablist"], [role="listbox"], [role="menu"], .kiln-segmented, .kiln-combobox, .kiln-tag-input')) return;
    }

    const idx = pages.findIndex((p) => p.dataset.docPage === currentSlug);
    const target = pages[idx + (isNext ? 1 : -1)];
    if (!target) return;
    e.preventDefault();
    activatePage(target.dataset.docPage, { pushHash: true });
  });

  // Inject breadcrumbs & per-component "Copy AI Prompt" button on every component doc page
  if (shell?.navGroups) {
    const slugToGroup = new Map();
    shell.navGroups.forEach((group) => {
      group.items.forEach((item) => {
        if (item.slug) slugToGroup.set(item.slug, group.label);
      });
    });

    pages.forEach((page) => {
      const slug = page.dataset.docPage || '';
      const title = page.dataset.docTitle || slug;
      const groupLabel = slugToGroup.get(slug);
      const head = page.querySelector('.kiln-doc-head');
      const headMain = head?.querySelector(':scope > div');
      if (headMain && groupLabel && slug !== 'overview' && !headMain.querySelector('.kiln-doc-crumb')) {
        const crumb = document.createElement('div');
        crumb.className = 'kiln-doc-crumb';
        crumb.innerHTML = `<span>${groupLabel}</span><span class="kiln-doc-crumb__sep">/</span><span>${title}</span>`;
        headMain.prepend(crumb);
      }

      if (head && !page.hasAttribute('data-doc-guide') && !page.querySelector('[data-doc-lab]') && !['overview', 'tokens', 'icons'].includes(slug) && !head.querySelector('[data-doc-ai-prompt]')) {
        const promptText = `使用 Kiln UI ${window.KilnUI?.version}（buildId ${window.KilnUI?.buildId}）的「${title}」（${groupLabel || '组件'} / #${slug}）组件实现此功能：请严格遵循 Kiln UI 仓库中的 docs/phase-4/start.md、docs/AI-DEVELOPMENT-GUIDE.md、docs/INTEGRATION.md 与 docs/SPEC.md，核对安装版本，不要手写覆盖样式。缺口按 docs/phase-4/feedback.md 登记并交付审计结果。`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kiln-btn kiln-btn--secondary kiln-btn--sm';
        btn.setAttribute('data-doc-ai-prompt', '');
        btn.innerHTML = `<svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#copy"></use></svg><span>复制 AI 提示词</span>`;
        btn.addEventListener('click', () => {
          window.KilnUI?.copy(promptText, { successMessage: `已复制「${title}」AI 提示词` });
        });
        const existingCluster = head.querySelector(':scope > .kiln-cluster');
        if (existingCluster) {
          existingCluster.appendChild(btn);
        } else {
          const extras = [...head.children].slice(1);
          if (extras.length) {
            const group = document.createElement('div');
            group.className = 'kiln-cluster';
            group.style.gap = '8px';
            extras.forEach((node) => group.appendChild(node));
            group.appendChild(btn);
            head.appendChild(group);
          } else {
            head.appendChild(btn);
          }
        }
      }
    });

    // Render Overview structured directory index from NAV_GROUPS (adopt SSR markup to prevent CLS)
    const dirGrid = document.getElementById('docs-directory-grid');
    if (dirGrid) {
      if (dirGrid.childElementCount > 0) {
        dirGrid.querySelectorAll('a.kiln-dir-link[href^="#"]').forEach((a) => {
          a.addEventListener('click', (e) => {
            e.preventDefault();
            activatePage((a.getAttribute('href') || '').slice(1), { pushHash: true });
          });
        });
      } else {
        shell.navGroups
          .map((g) => ({ ...g, items: g.items.filter((item) => item.slug && item.slug !== 'overview') }))
          .filter((g) => g.items.length)
          .forEach((group) => {
            const row = document.createElement('div');
            row.className = 'kiln-dir-row';
            const head = document.createElement('div');
            head.className = 'kiln-dir-row__cat';
            head.innerHTML = `<strong>${group.label}</strong><span>${group.items.length}</span>`;
            const links = document.createElement('div');
            links.className = 'kiln-dir-row__links';
            group.items.forEach((item) => {
              const a = document.createElement('a');
              a.className = 'kiln-dir-link';
              a.textContent = item.label;
              a.href = `#${item.slug}`;
              a.addEventListener('click', (e) => {
                e.preventDefault();
                activatePage(item.slug, { pushHash: true });
              });
              links.appendChild(a);
            });
            row.append(head, links);
            dirGrid.appendChild(row);
          });
      }
    }
  }

  // Render Icon Browser before first route commit so cold-loading #icons causes 0 CLS
  const iconGrid = document.getElementById('docs-icon-grid');
  if (iconGrid) {
    const symbols = [
      'arrow-left', 'arrow-right', 'arrow-up-right', 'chevron-down', 'chevron-up', 'chevron-left', 'chevron-right',
      'external-link', 'menu', 'check', 'circle-check', 'circle-alert', 'triangle-alert', 'info', 'shield-check',
      'plus', 'x', 'search', 'filter', 'sliders-horizontal', 'copy', 'eye', 'eye-off', 'pencil', 'trash-2',
      'refresh-cw', 'download', 'upload', 'more-horizontal', 'more-vertical', 'settings', 'inbox', 'file-text',
      'file-check', 'file-warning', 'folder', 'link', 'tag', 'book-open', 'bell', 'calendar', 'clock', 'key',
      'database', 'globe', 'user', 'code', 'image', 'languages',
    ];
    symbols.forEach((name) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kiln-icon-tile';
      btn.innerHTML = `<svg class="kiln-icon kiln-icon--lg" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#${name}"></use></svg><span>${name}</span>`;
      btn.addEventListener('click', () => {
        const snippet = `<svg class="kiln-icon" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#${name}"></use></svg>`;
        window.KilnUI?.copy(snippet, { successMessage: `已复制 ${name}` });
      });
      iconGrid.appendChild(btn);
    });
  }

  window.addEventListener('hashchange', () => {
    activatePage(window.location.hash.slice(1));
  });

  activatePage(window.location.hash.slice(1) || 'overview', { animate: false });
  document.documentElement.removeAttribute('data-doc-booting');

  // Theme accent live switcher (synced to .kiln-portal via KilnUI.syncTheme())
  const accentPresets = {
    indigo: {
      '--kiln-primary': '#3b5bdb',
      '--kiln-primary-hover': '#2f4cc4',
      '--kiln-primary-active': '#2640ab',
      '--kiln-primary-soft': 'rgba(59, 91, 219, 0.08)',
      '--kiln-primary-border': 'rgba(59, 91, 219, 0.24)',
      '--kiln-focus-color': '#2640ab',
      '--kiln-focus-ring': '0 0 0 3px rgba(59, 91, 219, 0.18)',
    },
    wpblue: {
      '--kiln-primary': '#2271b1',
      '--kiln-primary-hover': '#135e96',
      '--kiln-primary-active': '#0a4b78',
      '--kiln-primary-soft': 'rgba(34, 113, 177, 0.09)',
      '--kiln-primary-border': 'rgba(34, 113, 177, 0.26)',
      '--kiln-focus-color': '#135e96',
      '--kiln-focus-ring': '0 0 0 3px rgba(34, 113, 177, 0.18)',
    },
    teal: {
      '--kiln-primary': '#087b78',
      '--kiln-primary-hover': '#066360',
      '--kiln-primary-active': '#054e4c',
      '--kiln-primary-soft': 'rgba(8, 123, 120, 0.09)',
      '--kiln-primary-border': 'rgba(8, 123, 120, 0.26)',
      '--kiln-focus-color': '#066360',
      '--kiln-focus-ring': '0 0 0 3px rgba(8, 123, 120, 0.18)',
    },
    slate: {
      '--kiln-primary': '#1e293b',
      '--kiln-primary-hover': '#0f172a',
      '--kiln-primary-active': '#020617',
      '--kiln-primary-soft': 'rgba(30, 41, 59, 0.08)',
      '--kiln-primary-border': 'rgba(30, 41, 59, 0.22)',
      '--kiln-focus-color': '#0f172a',
      '--kiln-focus-ring': '0 0 0 3px rgba(30, 41, 59, 0.16)',
    },
  };

  document.querySelectorAll('[data-accent-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = accentPresets[btn.dataset.accentPreset];
      const root = document.querySelector('.kiln-admin');
      if (!preset || !root) return;
      Object.entries(preset).forEach(([k, v]) => root.style.setProperty(k, v));
      window.KilnUI?.syncTheme();
      const label = btn.textContent.trim() || btn.title || btn.dataset.accentPreset;
      document.querySelectorAll('[data-accent-preset]').forEach((b) => {
        const active = b.dataset.accentPreset === btn.dataset.accentPreset;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      window.KilnUI?.toast.show({ id: 'docs-theme', type: 'info', title: `主色已切换：${label}` });
    });
  });

  // Interactive App Header nav demo on #shell
  const demoAppNav = document.getElementById('demo-app-header-nav');
  if (demoAppNav) {
    const links = [...demoAppNav.querySelectorAll('.kiln-app-header__link')];
    links.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        links.forEach((l) => {
          const active = l === link;
          l.classList.toggle('is-active', active);
          if (active) l.setAttribute('aria-current', 'page');
          else l.removeAttribute('aria-current');
        });
      });
    });
  }

  // 1. Interactive Stepper Wizard (progresses through all-done state)
  const wizardSteps = [...document.querySelectorAll('#demo-wizard-stepper .kiln-stepper__step')];
  const wizardDesc = document.getElementById('demo-wizard-desc');
  const wizardPrev = document.getElementById('demo-stepper-prev');
  const wizardNext = document.getElementById('demo-stepper-next');
  if (wizardSteps.length && wizardPrev && wizardNext) {
    const stepTexts = [
      '第 1 步：输入远端 API 凭证并验证站点连通性。',
      '第 2 步：配置 WooCommerce 订单与自定义字段映射规则。',
      '第 3 步：确认首次增量同步计划并启动后台队列。',
      '初始化已完成：所有 3 个步骤均已校验通过。',
    ];
    let stepIdx = 1;
    const renderWizard = () => {
      wizardSteps.forEach((el, idx) => {
        const done = idx < stepIdx;
        const active = idx === stepIdx;
        el.classList.toggle('is-done', done);
        el.classList.toggle('is-active', active);
        const badge = el.querySelector('.kiln-stepper__badge');
        if (badge) {
          badge.innerHTML = done
            ? '<svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./dist/icons/kiln-ui.svg#check"></use></svg>'
            : String(idx + 1);
        }
      });
      if (wizardDesc) wizardDesc.textContent = stepTexts[stepIdx] || '';
      wizardPrev.disabled = stepIdx === 0;
      wizardNext.textContent = stepIdx >= wizardSteps.length ? '重新开始' : (stepIdx === wizardSteps.length - 1 ? '完成向导' : '下一步');
    };
    wizardPrev.addEventListener('click', () => {
      if (stepIdx > 0) { stepIdx -= 1; renderWizard(); }
    });
    wizardNext.addEventListener('click', () => {
      if (stepIdx < wizardSteps.length) {
        stepIdx += 1;
        renderWizard();
        if (stepIdx === wizardSteps.length) {
          window.KilnUI?.toast.show({ type: 'success', title: '初始化向导已完成' });
        }
      } else {
        stepIdx = 0;
        renderWizard();
      }
    });
    renderWizard();
  }

  // 1b. Interactive Page Shell Section Nav & Attached Button Group
  document.querySelectorAll('#demo-section-nav .kiln-section-nav__link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('#demo-section-nav .kiln-section-nav__link').forEach((item) => {
        const active = item === link;
        item.classList.toggle('is-active', active);
        if (active) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      });
    });
  });

  document.querySelectorAll('#demo-attached-group .kiln-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#demo-attached-group .kiln-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  // 2. Interactive Async Loading Button
  const asyncBtn = document.getElementById('demo-btn-async');
  if (asyncBtn) {
    asyncBtn.addEventListener('click', () => {
      if (asyncBtn.classList.contains('is-loading')) return;
      asyncBtn.classList.add('is-loading');
      asyncBtn.disabled = true;
      window.setTimeout(() => {
        asyncBtn.classList.remove('is-loading');
        asyncBtn.disabled = false;
        window.KilnUI?.toast.show({ type: 'success', title: '缓存已刷新' });
      }, 1100);
    });
  }

  // 3. Interactive Listbox Live Value Mirror
  const liveListbox = document.getElementById('demo-listbox-live');
  const liveListboxOut = document.getElementById('demo-listbox-output');
  if (liveListbox && liveListboxOut) {
    liveListbox.addEventListener('change', () => {
      const text = liveListbox.selectedOptions[0]?.textContent?.trim() || liveListbox.value;
      liveListboxOut.textContent = `当前策略：${text}`;
    });
  }

  // 4. Interactive Segmented View Switcher
  const viewSeg = document.getElementById('demo-segmented-view');
  const viewPanels = [...document.querySelectorAll('[data-seg-view]')];
  if (viewSeg && viewPanels.length) {
    viewSeg.addEventListener('kiln:change', (e) => {
      const val = e.detail.value;
      viewPanels.forEach((panel) => {
        const show = panel.dataset.segView === val;
        panel.hidden = !show;
        if (show && !reducedMotion() && typeof panel.animate === 'function') {
          panel.animate(
            [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }],
            { duration: 190, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          );
        }
      });
    });
  }

  // 5. Interactive Table Density & Real Pagination
  const demoDensity = document.getElementById('demo-density-toggle');
  const demoTable = document.getElementById('demo-table');
  if (demoDensity && demoTable) {
    demoDensity.addEventListener('click', () => {
      const compact = demoTable.dataset.density !== 'compact';
      demoTable.dataset.density = compact ? 'compact' : 'standard';
      demoDensity.setAttribute('aria-pressed', String(compact));
      demoDensity.textContent = compact ? '标准密度' : '紧凑密度';
    });
  }

  const demoPagination = document.getElementById('demo-table-pagination');
  const demoPageInfo = document.getElementById('demo-table-page-info');
  if (demoPagination && demoTable) {
    const pageData = {
      1: [
        { id: '101', title: '商品增量同步', sub: '#JOB-1042', cls: 'success', status: '已完成', ms: 142 },
        { id: '102', title: '媒体 WebP 转换', sub: '#JOB-1041', cls: 'warning', status: '重试中', ms: 1820 },
        { id: '103', title: '缓存瞬态清理', sub: '#JOB-1040', cls: 'info', status: '队列中', ms: 58 },
      ],
      2: [
        { id: '104', title: '多语言词条校验', sub: '#JOB-1039', cls: 'success', status: '已完成', ms: 214 },
        { id: '105', title: 'XML 站点地图重建', sub: '#JOB-1038', cls: 'success', status: '已完成', ms: 390 },
        { id: '106', title: '订单回调重试', sub: '#JOB-1037', cls: 'danger', status: '失败', ms: 3004 },
      ],
    };
    let currentPage = 1;
    const renderTablePage = (pageNum) => {
      currentPage = pageNum;
      const tbody = demoTable.querySelector('tbody');
      if (tbody && pageData[pageNum]) {
        tbody.innerHTML = pageData[pageNum].map((r) => `<tr>
          <td class="is-check"><input type="checkbox" class="kiln-checkbox" data-kiln-row-check value="${r.id}" aria-label="选择 ${r.id}"></td>
          <td><strong>${r.title}</strong><span class="kiln-table__cell-sub">${r.sub}</span></td>
          <td><span class="kiln-status kiln-status--${r.cls}">${r.status}</span></td>
          <td class="is-numeric" data-sort-value="${r.ms}">${r.ms.toLocaleString()}</td>
          <td class="is-actions"><button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-doc-job="${r.id}">详情</button></td>
        </tr>`).join('');
        demoTable.closest('[data-kiln-table-select]')?.dispatchEvent(new Event('kiln:table-sync'));
      }
      demoPagination.querySelectorAll('[data-page]').forEach((b) => {
        const active = Number(b.dataset.page) === pageNum;
        b.classList.toggle('is-active', active);
        if (active) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      });
      const prevBtn = demoPagination.querySelector('[data-page-dir="-1"]');
      const nextBtn = demoPagination.querySelector('[data-page-dir="1"]');
      if (prevBtn) prevBtn.disabled = pageNum <= 1;
      if (nextBtn) nextBtn.disabled = pageNum >= 2;
      if (demoPageInfo) demoPageInfo.textContent = `第 ${pageNum} / 2 页 · 共 6 条`;
    };
    const detail = document.getElementById('docs-job-detail');
    demoTable.addEventListener('click', event => {
      const trigger = event.target.closest('[data-doc-job]');
      if (!trigger) return;
      const record = pageData[currentPage].find(job => job.id === trigger.dataset.docJob);
      if (!record) return;
      detail.querySelector('h2').textContent = '任务详情 ' + record.sub;
      detail.querySelector('[data-doc-job-name]').textContent = record.title;
      detail.querySelector('[data-doc-job-status]').textContent = record.status;
      detail.querySelector('[data-doc-job-time]').textContent = record.ms.toLocaleString() + ' ms';
      window.KilnUI.drawer.open(detail.id, trigger);
    });
    renderTablePage(1);
    demoPagination.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      if (btn.dataset.page) renderTablePage(Number(btn.dataset.page));
      else if (btn.dataset.pageDir) renderTablePage(Math.min(2, Math.max(1, currentPage + Number(btn.dataset.pageDir))));
    });
  }

  // 5b. Real Recoverable Empty State Demo
  const emptyStateBox = document.getElementById('demo-empty-state');
  const emptyRestoredBox = document.getElementById('demo-empty-restored');
  document.getElementById('demo-empty-restore')?.addEventListener('click', () => {
    if (emptyStateBox && emptyRestoredBox) {
      emptyStateBox.hidden = true;
      emptyRestoredBox.hidden = false;
    }
  });
  document.getElementById('demo-empty-clear')?.addEventListener('click', () => {
    if (emptyStateBox && emptyRestoredBox) {
      emptyRestoredBox.hidden = true;
      emptyStateBox.hidden = false;
    }
  });

  // 6. Interactive Removable Tags Add / Reset
  const tagPool = document.getElementById('demo-tag-pool');
  const addTagBtn = document.getElementById('demo-tag-add');
  if (tagPool && addTagBtn) {
    const samples = ['woocommerce', 'cron-job', 'rest-api', 'multisite', 'cache-purge', 'webhook'];
    let tagCursor = 0;
    addTagBtn.addEventListener('click', () => {
      const label = samples[tagCursor % samples.length];
      tagCursor += 1;
      const span = document.createElement('span');
      span.className = 'kiln-tag kiln-tag--primary';
      span.innerHTML = `<span>${label}</span><button type="button" class="kiln-tag__remove" data-kiln-tag-remove aria-label="移除 ${label}"><svg class="kiln-icon kiln-icon--sm"><use href="./dist/icons/kiln-ui.svg#x"></use></svg></button>`;
      tagPool.appendChild(span);
      if (!reducedMotion() && typeof span.animate === 'function') {
        span.animate(
          [{ opacity: 0, transform: 'scale(0.86)' }, { opacity: 1, transform: 'scale(1)' }],
          { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
        );
      }
    });
  }

  // 7. Interactive Smooth Progress Controller
  const loadingExample = document.getElementById('loading-example');
  const region = loadingExample.querySelector('.kiln-loading-region');
  const records = region.querySelector('[data-load-content]');
  const skeleton = region.querySelector('[data-load-skeleton]');
  const overlay = region.querySelector('.kiln-loading-overlay');
  const status = loadingExample.querySelector('[data-load-status]');
  const failure = loadingExample.querySelector('[data-load-failure]');
  const retry = loadingExample.querySelector('[data-load-retry]');
  const loadButtons = [...loadingExample.querySelectorAll('[data-load-mode]')];
  let lastMode = 'first';

  async function previewLoad(mode, simulateError) {
    if (region.getAttribute('aria-busy') === 'true') return;
    lastMode = mode;
    const showSkeleton = mode === 'first' || records.hidden;
    region.setAttribute('aria-busy', 'true');
    loadButtons.forEach(button => { button.disabled = true; });
    failure.disabled = true;
    retry.hidden = true;
    records.hidden = showSkeleton;
    skeleton.hidden = !showSkeleton;
    overlay.hidden = showSkeleton;
    region.querySelector('.kiln-table-wrap').inert = !showSkeleton;
    status.textContent = showSkeleton ? '正在读取同步队列…' : '正在刷新记录…';
    // Only the gallery simulates latency. Host plugins await their own requests.
    await new Promise(resolve => window.setTimeout(resolve, 1600));
    skeleton.hidden = true;
    overlay.hidden = true;
    region.querySelector('.kiln-table-wrap').inert = false;
    records.hidden = simulateError && showSkeleton;
    region.setAttribute('aria-busy', 'false');
    loadButtons.forEach(button => { button.disabled = false; });
    failure.disabled = false;
    retry.hidden = !simulateError;
    if (simulateError) {
      status.textContent = showSkeleton ? '读取失败，请重试。' : '刷新失败，已保留上次结果。';
      failure.checked = false;
    } else {
      status.textContent = '已更新，共 3 个任务。';
    }
  }

  loadButtons.forEach(button => button.addEventListener('click', () => previewLoad(button.dataset.loadMode, failure.checked)));
  retry.addEventListener('click', () => previewLoad(lastMode, failure.checked));

  const liveProgWrap = document.getElementById('demo-live-progress');
  const liveProgBar = document.getElementById('demo-live-progress-bar');
  const liveProgText = document.getElementById('demo-live-progress-text');
  const liveProgStep = document.getElementById('demo-progress-step');
  const liveProgReset = document.getElementById('demo-progress-reset');
  if (liveProgWrap && liveProgBar && liveProgText) {
    let pct = 25;
    const syncProg = () => {
      liveProgBar.style.setProperty('--kiln-progress', `${pct}%`);
      liveProgBar.parentElement.setAttribute('aria-valuenow', String(pct));
      liveProgText.textContent = `${pct}%`;
      liveProgWrap.classList.toggle('kiln-progress--success', pct >= 100);
    };
    liveProgStep?.addEventListener('click', () => {
      pct = pct >= 100 ? 25 : Math.min(100, pct + 25);
      syncProg();
    });
    liveProgReset?.addEventListener('click', () => {
      pct = 0;
      syncProg();
    });
  }

  // 8. Interactive Notice Dismiss & Restore (tests silky WAAPI collapse!)
  const noticeStack = document.getElementById('demo-notice-stack');
  const noticeRestore = document.getElementById('demo-notice-restore');
  if (noticeStack && noticeRestore) {
    const initialNoticeHtml = noticeStack.innerHTML;
    noticeRestore.addEventListener('click', () => {
      noticeStack.innerHTML = initialNoticeHtml;
      window.KilnUI?.toast.show({ id: 'notice-reset', type: 'info', title: '已恢复示例横幅' });
    });
  }

  // 9. Toast Demos
  document.getElementById('demo-toast-pos')?.addEventListener('kiln:change', (e) => {
    window.KilnUI.configure({ toastPosition: e.detail.value });
    window.KilnUI.toast.show({ type: 'info', title: e.detail.value === 'bottom-right' ? '已切换至右下角' : '已切换至顶部居中' });
  });
  document.getElementById('demo-toast-success')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ type: 'success', title: '设置已保存', message: '缓存已自动刷新。' });
  });
  document.getElementById('demo-toast-short')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ type: 'success', title: '已复制到剪贴板' });
  });
  document.getElementById('demo-toast-warning')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ type: 'warning', title: '配额接近上限', message: '本月同步次数已使用 88%。' });
  });
  document.getElementById('demo-toast-error')?.addEventListener('click', () => {
    const { toast } = window.KilnUI;
    let retrying = false;
    toast.show({
      id: 'demo-connection', type: 'error', title: '连接超时',
      action: {
        label: '重试', dismiss: false,
        onClick(item) {
          if (retrying) return;
          retrying = true;
          toast.update(item.id, { type: 'loading', title: '正在重新连接…' });
          window.setTimeout(() => {
            if (item.element.classList.contains('is-visible') && item.type === 'loading') {
              toast.update(item.id, { type: 'success', title: '已恢复连接' });
            }
          }, 1200);
        },
      },
    });
  });
  document.getElementById('demo-toast-loading')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ id: 'demo-sync', type: 'loading', title: '正在同步数据…' });
    window.setTimeout(() => {
      window.KilnUI.toast.update('demo-sync', { type: 'success', title: '同步完成', message: '共更新 18 条记录。' });
    }, 1300);
  });
  document.getElementById('demo-toast-queue')?.addEventListener('click', () => {
    window.KilnUI.toast.show({ type: 'info', title: '步骤 1/2：已校验配置', duration: 1200 });
    window.KilnUI.toast.show({ type: 'success', title: '步骤 2/2：全部节点已上线', duration: 2400 });
  });

  // 10. Confirm, Modal & Drawer Demos
  document.getElementById('demo-confirm-normal')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '重建索引？',
      body: '将在后台队列执行，前台访问不受影响。',
      confirmLabel: '开始重建',
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'success', title: '已加入后台队列' });
  });

  document.getElementById('demo-confirm-multi')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '批量同步商品库存',
      description: '华东主仓 SKU',
      icon: 'refresh-cw',
      body: '确认批量同步待处理商品库存？\n\n系统会按当前真实进度继续处理，已锁定的活动库存不会覆盖，已完成的 SKU 不会重复同步。',
      confirmLabel: '开始同步',
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'success', title: '已启动库存同步任务' });
  });

  document.getElementById('demo-confirm-warning')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '覆盖当前配置？',
      description: '建议先导出备份',
      body: '导入的新配置文件将替换当前 12 条自定义映射规则。',
      confirmLabel: '确认覆盖',
      warning: true,
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'warning', title: '已覆盖配置' });
  });

  document.getElementById('demo-confirm-danger')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '清空所有日志？',
      description: '此操作不可撤销。',
      body: '将永久删除近 90 天的全部投递记录。',
      confirmLabel: '确认清空',
      danger: true,
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'success', title: '已清空日志' });
  });

  document.getElementById('demo-confirm-verify')?.addEventListener('click', async (event) => {
    const ok = await window.KilnUI.confirm({
      title: '永久重置插件数据？',
      description: '此操作不可撤销。',
      icon: 'trash-2',
      body: '将清空当前站点的全部同步配置与运行缓存：',
      details: ['Webhook 投递明细（1,284 条）', '失败重试队列中的 4 条待处理任务'],
      verification: { label: '请输入 DELETE 以确认', code: 'DELETE' },
      confirmLabel: '永久重置',
      danger: true,
    }, event.currentTarget);
    if (ok) window.KilnUI.toast.show({ type: 'success', title: '已重置插件数据' });
  });

  document.getElementById('demo-prompt-rename')?.addEventListener('click', async (event) => {
    const name = await window.KilnUI.prompt({
      title: '重命名商品分组',
      description: '仅修改分组名称，不会影响已关联的商品列表。',
      label: '新分组名称',
      placeholder: '例如：首页热销推荐',
      defaultValue: '春季上新',
      confirmLabel: '保存名称',
      validate: (value) => (value.trim().length < 2 ? '分组名称至少输入 2 个字符。' : true),
    }, event.currentTarget);
    if (name !== null) {
      window.KilnUI.toast.show({ type: 'success', title: '已重命名', message: `新名称：${name.trim()}` });
    }
  });

  document.getElementById('demo-guarded-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    window.KilnUI.forms.markClean(e.currentTarget);
    window.KilnUI.toast.show({ type: 'success', title: '已保存' });
  });

  const deliveryLog = document.getElementById('delivery-log');
  const deliverySearch = document.getElementById('delivery-search');
  const failedOnly = document.getElementById('delivery-failed');
  const deliveryRows = [...deliveryLog.querySelectorAll('tbody tr')];
  const deliveryTable = document.getElementById('delivery-results');
  const deliveryEmpty = document.getElementById('delivery-empty');
  const deliveryCount = document.getElementById('delivery-count');

  function filterDeliveries() {
    const query = deliverySearch.value.trim().toLowerCase();
    let visible = 0;
    for (const row of deliveryRows) {
      row.hidden = (failedOnly.checked && row.dataset.result !== 'failed') ||
        !row.textContent.toLowerCase().includes(query);
      if (!row.hidden) visible++;
    }
    deliveryTable.hidden = visible === 0;
    deliveryEmpty.hidden = visible > 0;
    deliveryCount.textContent = `显示 ${visible} / ${deliveryRows.length} 条`;
  }

  function resetDeliveries() {
    failedOnly.checked = false;
    deliverySearch.value = '';
    deliverySearch.dispatchEvent(new Event('input', { bubbles: true }));
  }

  deliverySearch.addEventListener('input', filterDeliveries);
  failedOnly.addEventListener('change', filterDeliveries);
  deliveryLog.addEventListener('kiln:modal-open', resetDeliveries);
  document.getElementById('delivery-reset').addEventListener('click', () => {
    resetDeliveries();
    deliverySearch.focus();
  });

  document.getElementById('demo-modal-save')?.addEventListener('click', () => {
    const form = document.getElementById('demo-modal-form');
    if (form) window.KilnUI.forms.markClean(form);
    window.KilnUI.modal.close();
    window.KilnUI.toast.show({ type: 'success', title: '订阅已保存' });
  });

  document.getElementById('demo-drawer-save')?.addEventListener('click', () => {
    window.KilnUI.drawer.close();
    window.KilnUI.toast.show({ type: 'success', title: '已触发重新执行' });
  });

  // 11. SEO SERP Device Switcher & Sticky Save Bar Demo Form
  document.getElementById('demo-serp-device')?.addEventListener('kiln:change', (e) => {
    const card = document.getElementById('demo-serp-card');
    if (card) card.dataset.device = e.detail.value;
  });

  document.getElementById('demo-savebar-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    window.KilnUI.forms.markClean(e.currentTarget);
    window.KilnUI.toast.show({ type: 'success', title: '商店配置已保存' });
  });

  // 12. Editor Bar Scroll State Toggle
  const editor = document.getElementById('demo-editor');
  editor.addEventListener('kiln:dirty-change', (e) => {
    editor.querySelector('.kiln-dirty-dot').hidden = !e.detail.dirty;
    editor.querySelector('[type="submit"]').disabled = !e.detail.dirty;
  });
  editor.addEventListener('submit', (e) => {
    e.preventDefault();
    window.KilnUI.forms.markClean(editor);
    window.KilnUI.toast.show({ type: 'success', title: '示例配置已保存' });
  });
  document.getElementById('demo-editor-bar-toggle')?.addEventListener('click', (e) => {
    const bar = document.getElementById('demo-editor-bar');
    if (!bar) return;
    const scrolled = bar.classList.toggle('is-scrolled');
    e.currentTarget.textContent = scrolled ? '恢复顶部透明态' : '切换滚动毛玻璃态';
  });

  // 13. Card-Top Status Tabs + Clickable Table Filter
  document.getElementById('demo-card-tabs')?.addEventListener('kiln:change', (e) => {
    const status = e.detail?.value || 'all';
    const table = document.getElementById('demo-clickable-table');
    if (!table) return;
    table.querySelectorAll('tbody tr').forEach((row) => {
      row.hidden = status !== 'all' && row.dataset.status !== status;
    });
  });

  // 14. Keep the cover and the lightbox in the same DOM order.
  const gallery = document.getElementById('demo-gallery-grid');
  const cover = gallery.querySelector('.kiln-gallery-tile__badge');
  const restore = gallery.querySelector('.kiln-gallery-add');
  const empty = document.getElementById('demo-gallery-empty');
  const removed = [];
  function syncGallery() {
    const tiles = gallery.querySelectorAll('.kiln-gallery-tile');
    gallery.hidden = !tiles.length;
    empty.hidden = !!tiles.length;
    restore.hidden = !removed.length;
    document.getElementById('demo-lightbox-btn').disabled = !tiles.length;
    if (tiles.length) tiles[0].prepend(cover);
    tiles.forEach((tile, index) => {
      tile.querySelector('.kiln-gallery-tile__action').hidden = index === 0;
    });
  }
  gallery.addEventListener('click', (e) => {
    const tile = e.target.closest('.kiln-gallery-tile');
    if (!tile) return;
    if (e.target.closest('.kiln-gallery-tile__del')) {
      removed.push(tile);
      tile.remove();
    } else if (e.target.closest('.kiln-gallery-tile__action')) {
      gallery.prepend(tile);
    } else return;
    syncGallery();
  });
  restore.addEventListener('click', () => {
    restore.before(removed.pop());
    syncGallery();
  });
  empty.addEventListener('click', () => {
    restore.before(...removed.splice(0));
    syncGallery();
  });
  document.getElementById('demo-lightbox-btn')?.addEventListener('click', () => {
    const tiles = [...document.querySelectorAll('#demo-gallery-grid [data-kiln-lightbox]')];
    const items = tiles.map((el) => ({
      src: el.getAttribute('data-kiln-lightbox') || el.querySelector('img')?.getAttribute('src') || '',
      caption: el.getAttribute('data-kiln-lightbox-caption') || el.querySelector('img')?.getAttribute('alt') || '',
    })).filter((it) => it.src);
    if (items.length) window.KilnUI.lightbox.open(items, 0);
  });

  // 15. Phone Preview Gallery Thumbnails & Live Field Sync
  document.querySelectorAll('[data-demo-phone-gallery]').forEach((gallery) => {
    const mainImg = gallery.querySelector('[data-gallery-main]');
    const tagEl = gallery.querySelector('.kiln-phone-gallery__tag');
    const thumbs = [...gallery.querySelectorAll('[data-gallery-thumb]')];
    thumbs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const img = btn.querySelector('img');
        if (mainImg && img) {
          mainImg.src = img.src;
          mainImg.alt = img.alt || '';
        }
        if (tagEl && btn.dataset.galleryThumb) {
          tagEl.textContent = btn.dataset.galleryThumb;
        }
        thumbs.forEach((t) => t.classList.toggle('is-active', t === btn));
      });
    });
  });

  const bindText = (inputId, targetId, format) => {
    const input = document.getElementById(inputId);
    const target = document.getElementById(targetId);
    if (!input || !target) return;
    input.addEventListener('input', () => {
      target.textContent = format ? format(input.value) : input.value;
    });
  };
  bindText('demo-preview-title-input', 'demo-preview-title');
  bindText('demo-preview-tag-input', 'demo-preview-tag');
  bindText('demo-preview-desc-input', 'demo-preview-desc');
  bindText('demo-preview-price-input', 'demo-preview-price', (v) => {
    const num = Number(v);
    return Number.isFinite(num) ? `$${num.toLocaleString('en-US')}` : '$0';
  });
});
