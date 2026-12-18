/* True 1:1 WordPress Admin Shell (#wpadminbar + 160px/36px #adminmenu with Hover Flyouts) */
(() => {
  const isTemplate = Boolean(document.body.dataset.wpTemplate);
  const currentTemplate = document.body.dataset.wpTemplate || '';
  const rootPrefix = isTemplate ? '../../' : './';
  const iconBase = `${rootPrefix}dist/icons/kiln-ui.svg`;
  const docsIndex = `${rootPrefix}index.html`;
  const tplBase = isTemplate ? './' : './docs/templates/';

  const NAV_GROUPS = [
    {
      id: 'start',
      label: '起步',
      icon: 'book-open',
      items: [
        { slug: 'overview', label: '概览与接入' },
        { slug: 'web', label: '普通 Web 接入', keywords: 'app shell 普通后台 移动导航 安装 日志设置' },
        { slug: 'wordpress', label: 'WordPress 接入', keywords: 'wp 插件 接入 安装 元框 enqueue adapter' },
        { slug: 'choose', label: '按任务选组件', keywords: '日期范围 date range 未保存 保存失败 选型' },
        { slug: 'demos', label: '后台 Demo', keywords: '订单管理 批量归档 筛选 失败恢复 重试 分页 自适应 表格 工作台 登录 系统状态 独立编辑 预览' },
        { slug: 'ai', label: '交给 AI', keywords: '缺口 审计 私有样式 离线接入包 prompt' },
        { slug: 'tokens', label: 'Design Tokens' },
        { slug: 'icons', label: 'Icons 图标' },
      ],
    },
    {
      id: 'general',
      label: '通用与导航',
      icon: 'sliders-horizontal',
      sepBefore: true,
      items: [
        { slug: 'button', label: 'Button 按钮', keywords: 'kiln-btn kiln-btn--danger-ghost 危险幽灵 危险轻按钮 danger ghost' },
        { slug: 'dropdown', label: 'Dropdown 下拉' },
        { slug: 'shell', label: 'Page Shell 页头', keywords: '编辑页 吸顶 页签 未保存 editor bar canvas tabs dirty dot' },
        { slug: 'tabs', label: 'Tabs 标签页' },
        { slug: 'stepper', label: 'Stepper 步骤条' },
        { slug: 'disclosure', label: 'Disclosure 折叠区' },
      ],
    },
    {
      id: 'forms',
      label: '表单录入',
      icon: 'file-text',
      items: [
        { slug: 'input', label: 'Input 输入框' },
        { slug: 'secret-copy', label: 'Secret & Copy' },
        { slug: 'listbox', label: 'Listbox 单选下拉', keywords: '选择器 单选 kiln-select' },
        { slug: 'combobox', label: 'Combobox 搜索多选', keywords: '选择器 搜索多选' },
        { slug: 'choice', label: 'Switch & Choice' },
        { slug: 'segmented', label: 'Segmented 分段' },
        { slug: 'tag-input', label: 'Tag Input 标签' },
        { slug: 'repeater', label: 'Repeater 规则行' },
        { slug: 'media-color', label: 'Media & Color', keywords: '图片 相册 主图 灯箱 gallery lightbox' },
        { slug: 'dropzone', label: 'Dropzone 上传' },
      ],
    },
    {
      id: 'data',
      label: '数据展示',
      icon: 'database',
      items: [
        { slug: 'card', label: 'Card & KV 卡片' },
        { slug: 'stat', label: 'Stat 指标卡' },
        { slug: 'table', label: 'Table 数据表格', keywords: 'kiln-table kiln-table--fixed 固定列宽 自适应' },
        { slug: 'badge', label: 'Badge & Status' },
        { slug: 'timeline', label: 'Timeline & Empty' },
        { slug: 'diff-log', label: 'Diff & Log 对比日志' },
      ],
    },
    {
      id: 'feedback',
      label: '反馈与浮层',
      icon: 'bell',
      items: [
        { slug: 'notice', label: 'Notice 横幅' },
        { slug: 'toast', label: 'Toast 轻提示', keywords: '重试 操作按钮 action retry' },
        { slug: 'progress', label: 'Progress & Batch' },
        { slug: 'modal', label: 'Modal 弹窗与确认', keywords: '实时预览 手机 工作台 确认框 KilnUI.confirm' },
        { slug: 'drawer', label: 'Drawer 抽屉', keywords: '实时预览 手机 舞台 侧滑 中号抽屉 540px kiln-drawer--md kiln-drawer--sm kiln-drawer--lg' },
        { slug: 'popover', label: 'Popover & Tooltip' },
      ],
    },
    {
      id: 'patterns',
      label: '业务模式与模板',
      icon: 'globe',
      sepBefore: true,
      items: [
        { slug: 'seo-savebar', label: 'SERP & 吸底保存', keywords: '未保存 保存失败 草稿 表单保护' },
        { template: 'dashboard', label: '概览页模板', href: `${tplBase}dashboard.html` },
        { template: 'list', label: '列表管理页模板', href: `${tplBase}list-page.html` },
        { template: 'settings', label: '设置表单页模板', href: `${tplBase}settings-page.html` },
        { template: 'detail', label: '详情抽屉页模板', href: `${tplBase}detail-drawer.html` },
      ],
    },
  ];

  const FOLD_KEY = 'kiln_wp_menu_folded';
  let isFolded = false;
  try {
    isFolded = window.sessionStorage.getItem(FOLD_KEY) === '1';
  } catch {
    isFolded = false;
  }

  document.body.classList.add('kiln-wp-shell', 'kiln-docs-shell');
  if (isTemplate) document.body.classList.add('wp-sim');

  const allFlatItems = NAV_GROUPS.flatMap((group) =>
    group.items.map((item) => ({
      groupLabel: group.label,
      label: item.label,
      slug: item.slug || '',
      template: item.template || '',
      href: item.template ? item.href : (isTemplate ? `${docsIndex}#${item.slug}` : `#${item.slug}`),
      hay: `${group.label} ${item.label} ${item.slug || ''} ${item.template || ''} ${item.keywords || ''}`.toLowerCase(),
    }))
  );

  // 1. Unified Clean Light Docs Header (shared across index.html & all 4 templates)
  const topbar = document.createElement('header');
  topbar.className = 'wp-sim__bar';
  topbar.innerHTML = `
    <div class="wp-sim__bar-left">
      <button type="button" class="kiln-docs__mobile-btn" id="docs-menu-toggle" aria-expanded="false" aria-controls="docs-sidebar">
        <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#menu"></use></svg>
        <span>菜单</span>
      </button>
      <a class="wp-sim__brand" href="${isTemplate ? `${docsIndex}#overview` : '#overview'}" ${isTemplate ? '' : 'data-doc-link="overview"'} title="返回 Kiln UI 概览">
        <span class="wp-sim__wp-logo">K</span>
        <strong>Kiln UI</strong>
        <span class="wp-sim__ver"></span>
      </a>
    </div>
    <div class="wp-sim__bar-right">
      <div class="wp-sim__search" id="wp-bar-search-box">
        <svg class="kiln-icon kiln-icon--sm wp-sim__search-icon" aria-hidden="true"><use href="${iconBase}#search"></use></svg>
        <input class="wp-sim__search-input" id="docs-nav-search" type="search" placeholder="搜索任务或类名 (/)" aria-label="搜索任务、组件或模板" aria-expanded="false" aria-controls="wp-bar-search-results" autocomplete="off">
        <button type="button" class="wp-sim__search-clear" id="docs-nav-clear" aria-label="清空" hidden>
          <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#x"></use></svg>
        </button>
        <div class="wp-sim__search-results" id="wp-bar-search-results" hidden></div>
      </div>
      <div class="kiln-docs__swatches" aria-label="切换主题主色">
        <button type="button" class="kiln-docs__swatch is-active" data-accent-preset="indigo" title="靛蓝" aria-pressed="true" style="--sw:#3b5bdb"></button>
        <button type="button" class="kiln-docs__swatch" data-accent-preset="wpblue" title="WP 蓝" aria-pressed="false" style="--sw:#2271b1"></button>
        <button type="button" class="kiln-docs__swatch" data-accent-preset="teal" title="墨青" aria-pressed="false" style="--sw:#087b78"></button>
        <button type="button" class="kiln-docs__swatch" data-accent-preset="slate" title="石墨" aria-pressed="false" style="--sw:#1e293b"></button>
      </div>
    </div>`;

  topbar.querySelector('.wp-sim__ver').textContent = window.KilnUI?.version || '资源未加载';

  // 2. Authentic WordPress #adminmenuback + #adminmenu (160px / 36px folded, hover flyouts, no carets)
  const menuBack = document.createElement('div');
  menuBack.className = 'kiln-wp-menuback';
  menuBack.setAttribute('aria-hidden', 'true');

  const sidebar = document.createElement('aside');
  sidebar.className = 'kiln-docs__sidebar';
  sidebar.id = 'docs-sidebar';
  sidebar.setAttribute('aria-label', '文档导航');

  const groupsHtml = NAV_GROUPS.map((group) => {
    const sep = group.sepBefore ? '<li class="kiln-wp-sep" aria-hidden="true"></li>' : '';
    const isGroupActive = isTemplate && group.id === 'templates';
    const firstItem = group.items[0];
    const parentHref = firstItem.template
      ? firstItem.href
      : (isTemplate ? `${docsIndex}#${firstItem.slug}` : `#${firstItem.slug}`);
    const parentDataAttr = firstItem.template
      ? `data-template-link="${firstItem.template}"`
      : `data-doc-link="${firstItem.slug}"`;

    const linksHtml = group.items.map((item) => {
      if (item.template) {
        const active = isTemplate && currentTemplate === item.template;
        return `<li><a class="kiln-docs__nav-link${active ? ' is-active' : ''}" href="${item.href}" data-template-link="${item.template}"${active ? ' aria-current="page"' : ''}>${item.label}</a></li>`;
      }
      const href = isTemplate ? `${docsIndex}#${item.slug}` : `#${item.slug}`;
      return `<li><a class="kiln-docs__nav-link" href="${href}" data-doc-link="${item.slug}">${item.label}</a></li>`;
    }).join('');

    return `${sep}
      <li class="kiln-wp-group${isGroupActive ? ' is-active' : ''}" data-wp-group="${group.id}">
        <a class="kiln-wp-parent" href="${parentHref}" ${parentDataAttr}>
          <span class="kiln-wp-parent__icon" aria-hidden="true">
            <svg class="kiln-icon"><use href="${iconBase}#${group.icon}"></use></svg>
          </span>
          <span class="kiln-wp-parent__name">${group.label}</span>
        </a>
        <ul class="kiln-wp-sub">
          <li class="kiln-wp-sub__head" aria-hidden="true">${group.label}</li>
          ${linksHtml}
        </ul>
      </li>`;
  }).join('');

  sidebar.innerHTML = `
    <ul class="kiln-wp-menu" role="list">
      ${groupsHtml}
      <li class="kiln-wp-sep" aria-hidden="true"></li>
      <li class="kiln-wp-collapse-item">
        <button type="button" class="kiln-wp-collapse" id="wp-collapse-menu" aria-expanded="${isFolded ? 'false' : 'true'}">
          <span class="kiln-wp-collapse__icon" aria-hidden="true">
            <svg class="kiln-icon"><use href="${iconBase}#chevron-left"></use></svg>
          </span>
          <span class="kiln-wp-collapse__label">收起菜单</span>
        </button>
      </li>
    </ul>`;

  // 3. Mobile Backdrop Scrim & Pure Canvas Restore Button
  const backdrop = document.createElement('div');
  backdrop.className = 'kiln-docs__backdrop';
  backdrop.id = 'docs-backdrop';
  backdrop.hidden = true;

  const restoreBtn = document.createElement('button');
  restoreBtn.type = 'button';
  restoreBtn.className = 'wp-sim__restore-btn';
  restoreBtn.textContent = '显示 WP 后台壳';

  const tplMain = isTemplate ? document.querySelector('main.kiln-admin') : null;
  if (tplMain) tplMain.classList.add('wp-sim__content');

  document.body.prepend(backdrop);
  document.body.prepend(sidebar);
  document.body.prepend(menuBack);
  document.body.prepend(topbar);
  document.body.appendChild(restoreBtn);

  const groups = [...sidebar.querySelectorAll('.kiln-wp-group')];
  const menuBtn = topbar.querySelector('#docs-menu-toggle');
  const shellToggleBtn = topbar.querySelector('#wp-sim-toggle');
  const collapseBtn = sidebar.querySelector('#wp-collapse-menu');
  const navSearch = topbar.querySelector('#docs-nav-search');
  const navClear = topbar.querySelector('#docs-nav-clear');
  const searchResults = topbar.querySelector('#wp-bar-search-results');
  const searchBox = topbar.querySelector('#wp-bar-search-box');

  function setDrawerOpen(open) {
    sidebar.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    backdrop.classList.toggle('is-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
  }

  menuBtn?.addEventListener('click', () => {
    setDrawerOpen(!sidebar.classList.contains('is-open'));
  });
  backdrop.addEventListener('click', () => setDrawerOpen(false));

  // Classic WordPress Folded Mode (160px <-> 36px icon rail)
  let foldAnimTimer = 0;
  collapseBtn?.addEventListener('click', () => {
    isFolded = !isFolded;
    window.clearTimeout(foldAnimTimer);
    document.body.classList.add('is-wp-animating');
    document.body.classList.toggle('is-wp-folded', isFolded);
    foldAnimTimer = window.setTimeout(() => {
      document.body.classList.remove('is-wp-animating');
    }, 260);
    collapseBtn.setAttribute('aria-expanded', String(!isFolded));
    try {
      window.sessionStorage.setItem(FOLD_KEY, isFolded ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event('resize'));
  });

  // Hide / Restore WP Shell
  const toggleShell = () => {
    const hidden = document.body.classList.toggle('is-shell-hidden');
    if (hidden) setDrawerOpen(false);
  };
  shellToggleBtn?.addEventListener('click', toggleShell);
  restoreBtn.addEventListener('click', toggleShell);

  // Admin Bar Quick Search (with dropdown results, "/" shortcut, Enter jump)
  let onNavigateDoc = null;
  let selectedSearch = -1;
  function closeSearchResults() {
    searchResults.hidden = true;
    navSearch.setAttribute('aria-expanded', 'false');
  }

  function renderSearchResults() {
    const query = navSearch.value.trim().toLowerCase().replace(/^\./, '');
    navClear.hidden = !query;
    selectedSearch = -1;
    if (!query) {
      searchResults.replaceChildren();
      closeSearchResults();
      return;
    }
    const matches = allFlatItems.filter(item => item.hay.includes(query))
      .sort((a, b) => Number(b.hay.split(' ').includes(query)) - Number(a.hay.split(' ').includes(query)))
      .slice(0, 10);
    searchResults.innerHTML = matches.length ? matches.map(item => `
      <a class="wp-sim__search-item" href="${item.href}" ${item.slug ? `data-search-doc="${item.slug}"` : ''}>
        <span>${item.label}</span><span class="wp-sim__search-cat">${item.groupLabel}</span>
      </a>`).join('') : `<div class="wp-sim__search-empty">没有匹配。试试「抽屉」「表格」或 <a href="${docsIndex}#choose">按任务选组件</a>。</div>`;
    searchResults.hidden = false;
    navSearch.setAttribute('aria-expanded', 'true');
  }

  searchResults.addEventListener('click', event => {
    const match = event.target.closest('a[data-search-doc]');
    if (!match || isTemplate || !onNavigateDoc) return;
    event.preventDefault();
    closeSearchResults();
    onNavigateDoc(match.dataset.searchDoc);
  });
  navSearch.addEventListener('input', renderSearchResults);
  navSearch.addEventListener('focus', renderSearchResults);
  navSearch.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && !searchResults.hidden) {
      event.stopPropagation();
      closeSearchResults();
      return;
    }
    if (!navSearch.value.trim() || searchResults.hidden) return;
    const results = [...searchResults.querySelectorAll('.wp-sim__search-item')];
    if (!results.length) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      results[Math.max(0, selectedSearch)].click();
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      if (selectedSearch < 0) selectedSearch = event.key === 'ArrowDown' ? 0 : results.length - 1;
      else selectedSearch = (selectedSearch + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
      results.forEach((link, index) => link.classList.toggle('is-highlighted', index === selectedSearch));
      results[selectedSearch].scrollIntoView({ block: 'nearest' });
    }
  });
  navClear.addEventListener('click', () => {
    navSearch.value = '';
    renderSearchResults();
    navSearch.focus();
  });

  document.addEventListener('click', (e) => {
    if (searchBox && !searchBox.contains(e.target)) {
      closeSearchResults();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar.classList.contains('is-open')) {
      setDrawerOpen(false);
    }
    if (
      e.key === '/' && !e.isComposing && !window.KilnUI?.modal.getActive() && !window.KilnUI?.drawer.getActive() &&
      !e.metaKey && !e.ctrlKey && !e.altKey &&
      document.activeElement &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) &&
      !document.activeElement.isContentEditable
    ) {
      e.preventDefault();
      navSearch?.focus();
    }
  });

  // Live theme accent switcher on template pages too (index.html binds its own swatches in docs.js)
  if (isTemplate) {
    const presets = {
      indigo: { '--kiln-primary': '#3b5bdb', '--kiln-primary-hover': '#2f4cc4', '--kiln-primary-active': '#2640ab', '--kiln-primary-soft': 'rgba(59, 91, 219, 0.08)', '--kiln-primary-border': 'rgba(59, 91, 219, 0.24)', '--kiln-focus-color': '#2640ab', '--kiln-focus-ring': '0 0 0 3px rgba(59, 91, 219, 0.18)' },
      wpblue: { '--kiln-primary': '#2271b1', '--kiln-primary-hover': '#135e96', '--kiln-primary-active': '#0a4b78', '--kiln-primary-soft': 'rgba(34, 113, 177, 0.09)', '--kiln-primary-border': 'rgba(34, 113, 177, 0.26)', '--kiln-focus-color': '#135e96', '--kiln-focus-ring': '0 0 0 3px rgba(34, 113, 177, 0.18)' },
      teal: { '--kiln-primary': '#087b78', '--kiln-primary-hover': '#066360', '--kiln-primary-active': '#054e4c', '--kiln-primary-soft': 'rgba(8, 123, 120, 0.09)', '--kiln-primary-border': 'rgba(8, 123, 120, 0.26)', '--kiln-focus-color': '#066360', '--kiln-focus-ring': '0 0 0 3px rgba(8, 123, 120, 0.18)' },
      slate: { '--kiln-primary': '#1e293b', '--kiln-primary-hover': '#0f172a', '--kiln-primary-active': '#020617', '--kiln-primary-soft': 'rgba(30, 41, 59, 0.08)', '--kiln-primary-border': 'rgba(30, 41, 59, 0.22)', '--kiln-focus-color': '#0f172a', '--kiln-focus-ring': '0 0 0 3px rgba(30, 41, 59, 0.16)' },
    };
    topbar.querySelectorAll('[data-accent-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = presets[btn.dataset.accentPreset];
        const root = document.querySelector('.kiln-admin');
        if (!preset || !root) return;
        Object.entries(preset).forEach(([k, v]) => root.style.setProperty(k, v));
        window.KilnUI?.syncTheme();
        topbar.querySelectorAll('[data-accent-preset]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      });
    });
  }

  // Expose shell hooks for docs.js SPA router on index.html
  window.KilnDocsShell = {
    isTemplate,
    navGroups: NAV_GROUPS,
    sidebar,
    topbar,
    groups,
    setDrawerOpen,
    setDocNavigator(fn) {
      onNavigateDoc = fn;
    },
    setActiveDoc(slug) {
      const navLinks = [...sidebar.querySelectorAll('.kiln-docs__nav-link[data-doc-link]')];
      let activeGroup = null;
      navLinks.forEach((link) => {
        const active = link.dataset.docLink === slug;
        link.classList.toggle('is-active', active);
        if (active) {
          link.setAttribute('aria-current', 'page');
          activeGroup = link.closest('.kiln-wp-group');
        } else {
          link.removeAttribute('aria-current');
        }
      });

      groups.forEach((group) => {
        group.classList.toggle('is-active', group === activeGroup);
      });
    },
  };
})();
