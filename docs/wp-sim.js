/* Kiln UI Unified Shell: Modern Light Docs Shell (index.html) + Complete 12-Page E-Commerce Store Admin Shell (docs/templates/*.html) */
(() => {
  const isTemplate = Boolean(document.body.dataset.wpTemplate);
  const currentTemplate = document.body.dataset.wpTemplate || '';
  const rootPrefix = isTemplate ? '../../' : './';
  const iconBase = `${rootPrefix}dist/icons/kiln-ui.svg`;
  const docsIndex = `${rootPrefix}index.html`;
  const tplBase = isTemplate ? './' : './docs/templates/';

  const DOCS_NAV_GROUPS = [
    {
      id: 'start',
      label: '起步',
      icon: 'book-open',
      items: [
        { slug: 'overview', label: '概览', keywords: 'overview home ai AGENTS prompt 一键接入' },
        { slug: 'choose', label: '场景选型', keywords: 'choose 日期范围 date range 未保存 保存失败 选型' },
        { slug: 'tokens', label: '设计变量', keywords: 'design tokens 主色 字号 圆角' },
        { slug: 'icons', label: '图标库', keywords: 'icons lucide svg 图标 搜索 复制' },
      ],
    },
    {
      id: 'general',
      label: '通用与导航',
      icon: 'sliders-horizontal',
      sepBefore: true,
      items: [
        { slug: 'button', label: '按钮', en: 'Button', keywords: 'button kiln-btn kiln-btn--danger-ghost 危险幽灵 危险轻按钮 danger ghost' },
        { slug: 'dropdown', label: '下拉菜单', en: 'Dropdown', keywords: 'dropdown menu' },
        { slug: 'shell', label: '应用壳与页头', en: 'App Shell', keywords: 'app shell header entry 登录 异常页 403 404 侧边栏 编辑页 吸顶 页签 未保存 editor bar canvas tabs dirty dot' },
        { slug: 'workbench', label: '编辑工作台', en: 'Workbench', keywords: 'workbench kiln-workbench phone 手机预览 双栏 并排 实时预览 1120px 1121px' },
        { slug: 'tabs', label: '标签页', en: 'Tabs', keywords: 'tabs vertical pills' },
        { slug: 'stepper', label: '步骤条', en: 'Stepper', keywords: 'stepper wizard' },
        { slug: 'disclosure', label: '折叠面板', en: 'Disclosure', keywords: 'disclosure accordion details' },
      ],
    },
    {
      id: 'forms',
      label: '表单录入',
      icon: 'file-text',
      items: [
        { slug: 'input', label: '输入框', en: 'Input', keywords: 'input textarea search field ai field 润色 翻译 sparkles' },
        { slug: 'date-range', label: '区间日历', en: 'Date Range', keywords: 'date range calendar 日期区间 日历 快捷预设 起止时间' },
        { slug: 'secret-copy', label: '密钥与复制', en: 'Secret', keywords: 'secret copy password token' },
        { slug: 'listbox', label: '单选下拉', en: 'Listbox', keywords: 'listbox select 选择器 单选 kiln-select' },
        { slug: 'combobox', label: '搜索多选', en: 'Combobox', keywords: 'combobox multi select 选择器 搜索多选' },
        { slug: 'choice', label: '开关与选框', en: 'Choice', keywords: 'switch choice checkbox radio' },
        { slug: 'segmented', label: '分段切换', en: 'Segmented', keywords: 'segmented control' },
        { slug: 'tag-input', label: '标签输入', en: 'Tag Input', keywords: 'tag input chips' },
        { slug: 'repeater', label: '动态规则行', en: 'Repeater', keywords: 'repeater rows' },
        { slug: 'media-color', label: '媒体与取色', en: 'Media & Color', keywords: 'media color picker 图片 相册 主图 灯箱 gallery lightbox' },
        { slug: 'dropzone', label: '文件上传', en: 'Dropzone', keywords: 'dropzone upload file' },
        { slug: 'seo-savebar', label: '保存栏与搜索预览', en: 'SaveBar', keywords: 'save bar serp 未保存 保存失败 草稿 表单保护 seo' },
      ],
    },
    {
      id: 'data',
      label: '数据展示',
      icon: 'database',
      items: [
        { slug: 'card', label: '卡片与键值表', en: 'Card & KV', keywords: 'card kv summary grid card-list meta-list 待办 卡片列表' },
        { slug: 'stat', label: '指标卡', en: 'Stat', keywords: 'stat metric kpi' },
        { slug: 'table', label: '数据表格', en: 'Table', keywords: 'table kiln-table kiln-table--fixed 固定列宽 自适应 adaptive compare' },
        { slug: 'badge', label: '徽章与状态', en: 'Badge', keywords: 'badge status avatar chip' },
        { slug: 'timeline', label: '时间线与空态', en: 'Timeline', keywords: 'timeline empty state' },
        { slug: 'diff-log', label: '对比与日志', en: 'Diff & Log', keywords: 'diff log viewer code block 代码块' },
      ],
    },
    {
      id: 'feedback',
      label: '反馈与浮层',
      icon: 'bell',
      items: [
        { slug: 'notice', label: '内联横幅', en: 'Notice', keywords: 'notice alert banner' },
        { slug: 'toast', label: '轻提示', en: 'Toast', keywords: 'toast 重试 操作按钮 action retry' },
        { slug: 'progress', label: '加载与进度', en: 'Progress', keywords: 'progress loading skeleton spinner' },
        { slug: 'modal', label: '弹窗与确认', en: 'Modal', keywords: 'modal confirm prompt 实时预览 手机 工作台 确认框 KilnUI.confirm' },
        { slug: 'drawer', label: '侧滑抽屉', en: 'Drawer', keywords: 'drawer 实时预览 手机 舞台 侧滑 中号抽屉 540px kiln-drawer--md kiln-drawer--sm kiln-drawer--lg' },
        { slug: 'popover', label: '气泡与提示', en: 'Popover', keywords: 'popover tooltip' },
        { slug: 'command', label: '命令面板', en: 'Command', keywords: 'command palette ⌘k ctrl+k 快捷搜索 全局跳转' },
      ],
    },
  ];

  const ADMIN_SUITE_GROUPS = [
    {
      id: 'overview',
      label: '经营概览',
      icon: 'layout-dashboard',
      items: [
        { template: 'dashboard', label: '店铺经营概览', href: `${tplBase}dashboard.html`, keywords: '首页 营收 gmv 热销 待办 概览 dashboard' },
      ],
    },
    {
      id: 'catalog',
      label: '商品与库存',
      icon: 'shopping-bag',
      sepBefore: true,
      items: [
        { template: 'products', label: '商品管理', href: `${tplBase}products.html`, badgeKey: 'lowStockCount', keywords: '商品 sku 上架 下架 价格 库存 products' },
        { template: 'workbench', label: '发布 / 编辑商品', href: `${tplBase}workbench.html`, keywords: '发布 新建 多规格 相册 手机预览 商品编辑' },
        { template: 'categories', label: '分类与库存盘点', href: `${tplBase}categories.html`, keywords: '类目 分类 补货 入库 盘点 库存预警' },
      ],
    },
    {
      id: 'orders',
      label: '订单与售后',
      icon: 'package',
      sepBefore: true,
      items: [
        { template: 'list', label: '订单管理', href: `${tplBase}list-page.html`, badgeKey: 'unshippedCount', keywords: '订单 发货 改价 物流 代客下单 orders' },
        { template: 'detail', label: '订单详情与物流', href: `${tplBase}detail-drawer.html`, keywords: '订单详情 包裹 轨迹 收货地址 备注' },
        { template: 'refunds', label: '售后退款维权', href: `${tplBase}refunds.html`, badgeKey: 'pendingRefundCount', keywords: '退款 退货 售后 维权 审批 refunds' },
      ],
    },
    {
      id: 'crm',
      label: '客户与营销',
      icon: 'users',
      sepBefore: true,
      items: [
        { template: 'compare', label: '客户与会员等级', href: `${tplBase}compare.html`, keywords: '会员 客户 vip 黑金 积分 等级 权益 customers' },
        { template: 'marketing', label: '优惠券与促销', href: `${tplBase}marketing.html`, keywords: '优惠券 满减 折扣码 活动 公告 marketing' },
      ],
    },
    {
      id: 'finance',
      label: '财务与资金',
      icon: 'wallet',
      sepBefore: true,
      items: [
        { template: 'finance', label: '资金对账与提现', href: `${tplBase}finance.html`, keywords: '财务 余额 提现 对账 流水 收入 结算 finance' },
      ],
    },
    {
      id: 'settings',
      label: '店铺设置',
      icon: 'settings',
      sepBefore: true,
      items: [
        { template: 'settings', label: '店铺与支付物流', href: `${tplBase}settings-page.html`, keywords: '设置 店铺名 支付 微信 支付宝 运费模板 包邮' },
        { template: 'entry', label: '员工权限与登录', href: `${tplBase}entry-states.html`, keywords: '员工 店长 客服 权限 登录 打烊 维护 staff' },
      ],
    },
  ];

  const NAV_GROUPS = isTemplate ? ADMIN_SUITE_GROUPS : DOCS_NAV_GROUPS;

  const FOLD_KEY = 'kiln_wp_menu_folded';
  const HOST_KEY = 'kiln_suite_host';
  const ACCENT_KEY = 'kiln_accent_preset';

  let isFolded = false;
  let hostMode = 'modern';
  let savedAccent = 'indigo';
  try {
    isFolded = window.sessionStorage.getItem(FOLD_KEY) === '1';
    const urlHost = new URLSearchParams(window.location.search).get('host');
    if (urlHost === 'wp' || urlHost === 'modern') {
      hostMode = urlHost;
      window.sessionStorage.setItem(HOST_KEY, hostMode);
    } else {
      hostMode = window.sessionStorage.getItem(HOST_KEY) === 'wp' ? 'wp' : 'modern';
    }
    savedAccent = window.sessionStorage.getItem(ACCENT_KEY) || 'indigo';
  } catch {
    isFolded = false;
    hostMode = 'modern';
  }

  const wpCssLink = isTemplate
    ? [...document.querySelectorAll('link[rel="stylesheet"]')].find((l) =>
        (l.getAttribute('href') || '').includes('kiln-ui-wp')
      )
    : null;

  let collapseBtn = null;

  function syncFoldState() {
    const useWp = isTemplate && hostMode === 'wp';
    const folded = useWp && isFolded;
    document.body.classList.toggle('is-wp-folded', folded);
    if (collapseBtn) {
      collapseBtn.setAttribute('aria-expanded', String(!folded));
    }
  }

  function applyHostMode(mode) {
    hostMode = mode === 'wp' ? 'wp' : 'modern';
    const useWp = isTemplate && hostMode === 'wp';
    document.body.classList.toggle('wp-sim', useWp);
    if (wpCssLink) wpCssLink.disabled = !useWp;
    syncFoldState();
    try {
      if (isTemplate) window.sessionStorage.setItem(HOST_KEY, hostMode);
    } catch {
      // ignore storage errors
    }
  }

  document.body.classList.add('kiln-docs-shell');
  if (isTemplate) document.body.classList.add('kiln-wp-shell');
  applyHostMode(hostMode);

  const mapSearchItems = (groups, kind) =>
    groups.flatMap((group) =>
      group.items.map((item) => ({
        kind,
        groupLabel: group.label,
        label: item.label,
        slug: item.slug || '',
        template: item.template || '',
        href: item.template ? item.href : (isTemplate ? `${docsIndex}#${item.slug}` : `#${item.slug}`),
        hay: `${group.label} ${item.label} ${item.slug || ''} ${item.template || ''} ${item.keywords || ''}`.toLowerCase(),
      }))
    );

  const docSearchItems = mapSearchItems(DOCS_NAV_GROUPS, 'doc');
  const suiteSearchItems = mapSearchItems(ADMIN_SUITE_GROUPS, 'suite');

  const topbar = document.createElement('header');
  topbar.className = 'wp-sim__bar';
  topbar.innerHTML = `
    <div class="wp-sim__bar-left">
      <button type="button" class="kiln-docs__mobile-btn" id="docs-menu-toggle" aria-expanded="false" aria-controls="docs-sidebar">
        <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#menu"></use></svg>
        <span>菜单</span>
      </button>
      <a class="wp-sim__brand" href="${isTemplate ? `${tplBase}dashboard.html` : '#overview'}" ${isTemplate ? '' : 'data-doc-link="overview"'} title="${isTemplate ? '返回商城经营概览' : '返回 Kiln UI 概览'}">
        <span class="wp-sim__wp-logo">岚</span>
        <strong id="wp-sim-brand-name">${isTemplate ? '岚物生活商城' : 'Kiln UI'}</strong>
        <span class="wp-sim__ver" id="wp-sim-live-ver"></span>
      </a>
      ${isTemplate
        ? `<a class="wp-sim__back-link" href="${docsIndex}#overview" title="返回组件文档"><span aria-hidden="true">←</span><span class="wp-sim__back-full">组件文档</span><span class="wp-sim__back-short">文档</span></a>`
        : `<a class="wp-sim__suite-link" href="${tplBase}dashboard.html">商城后台 Demo →</a>`}
    </div>
    <div class="wp-sim__bar-right">
      ${isTemplate ? `
      <a class="wp-sim__role-chip" id="wp-sim-role-chip" href="${tplBase}entry-states.html" title="点击管理员工权限或切换登录岗位">
        <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#user"></use></svg>
        <span id="wp-sim-role-text">林溪 · 店长</span>
      </a>
      <button type="button" class="wp-sim__reset-btn" id="wp-sim-reset-demo" title="一键恢复全店初始商品、订单与财务数据">
        <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#rotate-ccw"></use></svg>
        <span>重置数据</span>
      </button>
      <div class="wp-sim__host-switch" role="group" aria-label="切换宿主外壳">
        <button type="button" class="wp-sim__host-btn${hostMode === 'modern' ? ' is-active' : ''}" data-host-mode="modern" aria-pressed="${hostMode === 'modern'}">现代后台</button>
        <button type="button" class="wp-sim__host-btn${hostMode === 'wp' ? ' is-active' : ''}" data-host-mode="wp" aria-pressed="${hostMode === 'wp'}">WordPress 后台</button>
      </div>` : ''}
      <div class="wp-sim__search" id="wp-bar-search-box">
        <svg class="kiln-icon kiln-icon--sm wp-sim__search-icon" aria-hidden="true"><use href="${iconBase}#search"></use></svg>
        <input class="wp-sim__search-input" id="docs-nav-search" type="search" placeholder="${isTemplate ? '搜商品名、订单号、买家或模块…' : '搜索组件或场景…'}" aria-label="快速搜索" aria-expanded="false" aria-controls="wp-bar-search-results" autocomplete="off">
        <kbd class="wp-sim__search-kbd" id="docs-nav-kbd" aria-hidden="true">/</kbd>
        <button type="button" class="wp-sim__search-clear" id="docs-nav-clear" aria-label="清空" hidden>
          <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#x"></use></svg>
        </button>
        <div class="wp-sim__search-results" id="wp-bar-search-results" hidden></div>
      </div>
      <div class="kiln-docs__swatches" aria-label="切换主题主色">
        <button type="button" class="kiln-docs__swatch is-active" data-accent-preset="indigo" title="靛蓝" aria-pressed="true" style="--sw:#3b5bdb"></button>
        <button type="button" class="kiln-docs__swatch" data-accent-preset="teal" title="墨青" aria-pressed="false" style="--sw:#087b78"></button>
        <button type="button" class="kiln-docs__swatch" data-accent-preset="amber" title="琥珀铜" aria-pressed="false" style="--sw:#b45309"></button>
        <button type="button" class="kiln-docs__swatch" data-accent-preset="crimson" title="绯红" aria-pressed="false" style="--sw:#be123c"></button>
        <button type="button" class="kiln-docs__swatch" data-accent-preset="wpblue" title="经典蓝" aria-pressed="false" style="--sw:#2271b1"></button>
        <button type="button" class="kiln-docs__swatch" data-accent-preset="slate" title="石墨" aria-pressed="false" style="--sw:#1e293b"></button>
      </div>
    </div>`;

  if (!isTemplate) {
    topbar.querySelector('.wp-sim__wp-logo').textContent = 'K';
    topbar.querySelector('#wp-sim-live-ver').textContent = window.KilnUI?.version || '2.0';
  } else {
    topbar.querySelector('#wp-sim-live-ver').textContent = '营业中';
  }

  const menuBack = document.createElement('div');
  menuBack.className = 'kiln-wp-menuback';
  menuBack.setAttribute('aria-hidden', 'true');

  const sidebar = document.createElement('aside');
  sidebar.className = 'kiln-docs__sidebar';
  sidebar.id = 'docs-sidebar';
  sidebar.setAttribute('aria-label', isTemplate ? '商城主导航' : '文档导航');

  const groupsHtml = NAV_GROUPS.map((group) => {
    const sep = group.sepBefore ? '<li class="kiln-wp-sep" aria-hidden="true"></li>' : '';
    const isGroupActive = isTemplate && group.items.some((item) => item.template === currentTemplate);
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
        const badgeSlot = item.badgeKey
          ? `<span class="wp-sim__nav-badge" data-nav-badge="${item.badgeKey}" hidden>0</span>`
          : '';
        return `<li><a class="kiln-docs__nav-link${active ? ' is-active' : ''}" href="${item.href}" data-template-link="${item.template}"${active ? ' aria-current="page"' : ''}><span>${item.label}</span>${badgeSlot}</a></li>`;
      }
      const href = isTemplate ? `${docsIndex}#${item.slug}` : `#${item.slug}`;
      const enSlot = item.en ? `<span class="kiln-docs__nav-en">${item.en}</span>` : '';
      return `<li><a class="kiln-docs__nav-link" href="${href}" data-doc-link="${item.slug}"><span class="kiln-docs__nav-zh">${item.label}</span>${enSlot}</a></li>`;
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

  const sidebarBackHtml = isTemplate
    ? `<li class="wp-sim__sidebar-back"><a class="kiln-docs__nav-link" href="${docsIndex}#overview"><span>← 返回组件文档</span></a></li>`
    : `<li class="wp-sim__sidebar-back"><a class="kiln-docs__nav-link" href="${tplBase}dashboard.html"><span>商城后台 Demo →</span></a></li>`;

  const sidebarToolsHtml = isTemplate
    ? `<li class="wp-sim__sidebar-tools">
        <div class="wp-sim__host-switch" role="group" aria-label="切换宿主外壳">
          <button type="button" class="wp-sim__host-btn${hostMode === 'modern' ? ' is-active' : ''}" data-host-mode="modern" aria-pressed="${hostMode === 'modern'}">现代后台</button>
          <button type="button" class="wp-sim__host-btn${hostMode === 'wp' ? ' is-active' : ''}" data-host-mode="wp" aria-pressed="${hostMode === 'wp'}">WP 后台</button>
        </div>
        <button type="button" class="wp-sim__reset-btn" data-wp-sim-reset title="一键恢复全店初始商品、订单与财务数据">
          <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#rotate-ccw"></use></svg>
          <span>重置演示数据</span>
        </button>
      </li>`
    : '';

  sidebar.innerHTML = `
    <ul class="kiln-wp-menu" role="list">
      ${sidebarBackHtml}
      ${groupsHtml}
      ${sidebarToolsHtml}
      <li class="kiln-wp-sep" aria-hidden="true"></li>
      <li class="kiln-wp-collapse-item">
        <button type="button" class="kiln-wp-collapse" id="wp-collapse-menu" aria-expanded="${isTemplate && hostMode === 'wp' && isFolded ? 'false' : 'true'}">
          <span class="kiln-wp-collapse__icon" aria-hidden="true">
            <svg class="kiln-icon"><use href="${iconBase}#chevron-left"></use></svg>
          </span>
          <span class="kiln-wp-collapse__label">收起菜单</span>
        </button>
      </li>
    </ul>`;

  const backdrop = document.createElement('div');
  backdrop.className = 'kiln-docs__backdrop';
  backdrop.id = 'docs-backdrop';
  backdrop.hidden = true;

  const tplMain = isTemplate ? document.querySelector('main.kiln-admin') : null;
  if (tplMain) tplMain.classList.add('wp-sim__content');

  document.body.prepend(backdrop);
  document.body.prepend(sidebar);
  document.body.prepend(menuBack);
  document.body.prepend(topbar);

  const groups = [...sidebar.querySelectorAll('.kiln-wp-group')];
  const menuBtn = topbar.querySelector('#docs-menu-toggle');
  collapseBtn = sidebar.querySelector('#wp-collapse-menu');
  syncFoldState();
  const navSearch = topbar.querySelector('#docs-nav-search');
  const navKbd = topbar.querySelector('#docs-nav-kbd');
  const navClear = topbar.querySelector('#docs-nav-clear');
  const searchResults = topbar.querySelector('#wp-bar-search-results');
  const searchBox = topbar.querySelector('#wp-bar-search-box');

  function syncStoreChrome() {
    if (!isTemplate || !window.StoreDB) return;
    const db = window.StoreDB.getState();
    const dash = window.StoreDB.computeDashboard('30d');
    const staff = window.StoreDB.currentStaff();
    const roleShort = window.StoreDB.ROLE_META[staff.role]?.short || '店长';

    const brandNameEl = topbar.querySelector('#wp-sim-brand-name');
    if (brandNameEl) brandNameEl.textContent = db.settings.storeName || '岚物生活商城';
    const logoEl = topbar.querySelector('.wp-sim__wp-logo');
    if (logoEl) logoEl.textContent = (db.settings.storeName || '岚').slice(0, 1);

    const verEl = topbar.querySelector('#wp-sim-live-ver');
    if (verEl) {
      verEl.textContent = db.settings.maintenance ? '打烊维护中' : `营业中 · ${dash.activeProductCount} 款在售`;
    }

    const roleEl = topbar.querySelector('#wp-sim-role-text');
    if (roleEl) {
      roleEl.textContent = db.session.authenticated ? `${staff.name} · ${roleShort}` : '未登录会话';
    }

    sidebar.querySelectorAll('[data-nav-badge]').forEach((el) => {
      const key = el.dataset.navBadge;
      const num = Number(dash[key] || 0);
      el.textContent = String(num);
      el.hidden = num <= 0;
    });
  }

  if (isTemplate) {
    window.addEventListener('DOMContentLoaded', syncStoreChrome);
    window.addEventListener('storedb:change', syncStoreChrome);
    const handleReset = async (e) => {
      if (!window.StoreDB || !window.KilnUI) return;
      const ok = await window.KilnUI.confirm({
        title: '恢复全店初始演示数据？',
        body: '将重置全部 10 款商品库存、12 笔订单、5 笔售后单、8 位会员客户、6 张优惠券与财务账户流水。',
        confirmLabel: '确认重置',
        danger: true,
      }, e.currentTarget);
      if (ok) {
        window.StoreDB.resetAll();
        window.KilnUI.toast.show({ type: 'success', title: '商城全部演示数据已恢复至初始状态' });
      }
    };
    topbar.querySelector('#wp-sim-reset-demo')?.addEventListener('click', handleReset);
    sidebar.querySelector('[data-wp-sim-reset]')?.addEventListener('click', handleReset);
  }

  document.querySelectorAll('[data-host-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.hostMode;
      applyHostMode(nextMode);
      document.querySelectorAll('[data-host-mode]').forEach((b) => {
        const active = b.dataset.hostMode === hostMode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      window.dispatchEvent(new Event('resize'));
    });
  });

  const presets = {
    indigo: { '--kiln-primary': '#3b5bdb', '--kiln-primary-hover': '#2f4cc4', '--kiln-primary-active': '#2640ab', '--kiln-primary-soft': 'rgba(59, 91, 219, 0.08)', '--kiln-primary-border': 'rgba(59, 91, 219, 0.24)', '--kiln-focus-color': '#2640ab', '--kiln-focus-ring': '0 0 0 3px rgba(59, 91, 219, 0.18)' },
    teal: { '--kiln-primary': '#087b78', '--kiln-primary-hover': '#066360', '--kiln-primary-active': '#054e4c', '--kiln-primary-soft': 'rgba(8, 123, 120, 0.09)', '--kiln-primary-border': 'rgba(8, 123, 120, 0.26)', '--kiln-focus-color': '#066360', '--kiln-focus-ring': '0 0 0 3px rgba(8, 123, 120, 0.18)' },
    amber: { '--kiln-primary': '#b45309', '--kiln-primary-hover': '#92400e', '--kiln-primary-active': '#78350f', '--kiln-primary-soft': 'rgba(180, 83, 9, 0.09)', '--kiln-primary-border': 'rgba(180, 83, 9, 0.26)', '--kiln-focus-color': '#92400e', '--kiln-focus-ring': '0 0 0 3px rgba(180, 83, 9, 0.18)' },
    crimson: { '--kiln-primary': '#be123c', '--kiln-primary-hover': '#9f1239', '--kiln-primary-active': '#881337', '--kiln-primary-soft': 'rgba(190, 18, 60, 0.08)', '--kiln-primary-border': 'rgba(190, 18, 60, 0.24)', '--kiln-focus-color': '#9f1239', '--kiln-focus-ring': '0 0 0 3px rgba(190, 18, 60, 0.18)' },
    wpblue: { '--kiln-primary': '#2271b1', '--kiln-primary-hover': '#135e96', '--kiln-primary-active': '#0a4b78', '--kiln-primary-soft': 'rgba(34, 113, 177, 0.09)', '--kiln-primary-border': 'rgba(34, 113, 177, 0.26)', '--kiln-focus-color': '#135e96', '--kiln-focus-ring': '0 0 0 3px rgba(34, 113, 177, 0.18)' },
    slate: { '--kiln-primary': '#1e293b', '--kiln-primary-hover': '#0f172a', '--kiln-primary-active': '#020617', '--kiln-primary-soft': 'rgba(30, 41, 59, 0.08)', '--kiln-primary-border': 'rgba(30, 41, 59, 0.22)', '--kiln-focus-color': '#0f172a', '--kiln-focus-ring': '0 0 0 3px rgba(30, 41, 59, 0.16)' },
  };

  function applyAccent(key) {
    const preset = presets[key];
    const root = document.querySelector('.kiln-admin');
    if (!preset || !root) return;
    Object.entries(preset).forEach(([k, v]) => root.style.setProperty(k, v));
    document.body.style.setProperty('--docs-primary', preset['--kiln-primary']);
    document.body.style.setProperty('--docs-primary-hover', preset['--kiln-primary-hover']);
    window.KilnUI?.syncTheme();
    document.querySelectorAll('[data-accent-preset]').forEach((b) => {
      const active = b.dataset.accentPreset === key;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    try {
      window.sessionStorage.setItem(ACCENT_KEY, key);
    } catch {
      // ignore storage errors
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-accent-preset]');
    if (!btn) return;
    applyAccent(btn.dataset.accentPreset);
    const label = btn.title || btn.textContent.trim() || btn.dataset.accentPreset;
    window.KilnUI?.toast?.show({ id: 'docs-theme', type: 'info', title: `主色已切换：${label}` });
  });
  if (presets[savedAccent] && savedAccent !== 'indigo') {
    applyAccent(savedAccent);
  }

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

  let foldAnimTimer = 0;
  collapseBtn?.addEventListener('click', () => {
    if (!(isTemplate && hostMode === 'wp')) return;
    isFolded = !isFolded;
    window.clearTimeout(foldAnimTimer);
    document.body.classList.add('is-wp-animating');
    syncFoldState();
    foldAnimTimer = window.setTimeout(() => {
      document.body.classList.remove('is-wp-animating');
    }, 260);
    try {
      window.sessionStorage.setItem(FOLD_KEY, isFolded ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event('resize'));
  });

  let onNavigateDoc = null;
  let selectedSearch = -1;
  function closeSearchResults() {
    searchResults.hidden = true;
    navSearch.setAttribute('aria-expanded', 'false');
  }

  function renderSearchResults() {
    const query = navSearch.value.trim().toLowerCase().replace(/^\./, '');
    navClear.hidden = !query;
    if (navKbd) navKbd.hidden = Boolean(query) || document.activeElement === navSearch;
    selectedSearch = -1;
    if (!query) {
      searchResults.replaceChildren();
      closeSearchResults();
      return;
    }

    const liveEntityMatches = [];
    if (isTemplate && window.StoreDB) {
      const db = window.StoreDB.getState();
      db.products
        .filter((p) => `${p.id} ${p.title} ${p.sku} ${p.tags}`.toLowerCase().includes(query))
        .slice(0, 3)
        .forEach((p) => {
          liveEntityMatches.push({
            label: `${p.title} (¥${p.price})`,
            groupLabel: '商品编辑',
            href: `${tplBase}workbench.html#${p.id}`,
            slug: '',
          });
        });
      db.orders
        .filter((o) => `${o.id} ${o.buyerName} ${o.buyerPhone} ${o.trackingNo}`.toLowerCase().includes(query))
        .slice(0, 3)
        .forEach((o) => {
          liveEntityMatches.push({
            label: `#${o.id} · ${o.buyerName}`,
            groupLabel: window.StoreDB.ORDER_STATUS[o.status]?.label || '订单',
            href: `${tplBase}detail-drawer.html#${o.id}`,
            slug: '',
          });
        });
      db.customers
        .filter((c) => `${c.name} ${c.phone} ${c.email} ${c.tags}`.toLowerCase().includes(query))
        .slice(0, 2)
        .forEach((c) => {
          liveEntityMatches.push({
            label: `${c.name} (${c.city})`,
            groupLabel: '客户档案',
            href: `${tplBase}compare.html#${c.id}`,
            slug: '',
          });
        });
    }

    const rankMatches = (items, limit) =>
      items
        .filter((item) => item.hay.includes(query))
        .sort((a, b) => Number(b.hay.split(' ').includes(query)) - Number(a.hay.split(' ').includes(query)))
        .slice(0, limit);

    const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const renderItem = (item) => `
      <a class="wp-sim__search-item" href="${escHtml(item.href)}" ${item.slug && !isTemplate ? `data-search-doc="${escHtml(item.slug)}"` : ''}>
        <span>${escHtml(item.label)}</span><span class="wp-sim__search-cat">${escHtml(item.groupLabel)}</span>
      </a>`;

    const sections = [];
    if (isTemplate) {
      if (liveEntityMatches.length) {
        sections.push({ title: '业务记录', items: liveEntityMatches });
      }
      const suiteHits = rankMatches(suiteSearchItems, 6);
      if (suiteHits.length) {
        sections.push({ title: '商城模块', items: suiteHits });
      }
      const docHits = rankMatches(docSearchItems, 3);
      if (docHits.length) {
        sections.push({ title: '组件文档 ↗', items: docHits });
      }
    } else {
      const docHits = rankMatches(docSearchItems, 8);
      if (docHits.length) {
        sections.push({ title: '', items: docHits });
      }
      const suiteHits = rankMatches(suiteSearchItems, 3);
      if (suiteHits.length) {
        sections.push({ title: '商城后台 Demo（跳转独立页）↗', items: suiteHits });
      }
    }

    const emptyText = isTemplate
      ? '未找到结果。试试搜「花洒」「许知夏」或「优惠券」。'
      : '未找到匹配组件。试试搜「按钮」「表格」或「抽屉」。';

    searchResults.innerHTML = sections.length
      ? sections.map((sec) => `${sec.title ? `<div class="wp-sim__search-group">${escHtml(sec.title)}</div>` : ''}${sec.items.map(renderItem).join('')}`).join('')
      : `<div class="wp-sim__search-empty">${emptyText}</div>`;
    searchResults.hidden = false;
    navSearch.setAttribute('aria-expanded', 'true');
  }

  searchResults.addEventListener('click', (event) => {
    const anyItem = event.target.closest('a.wp-sim__search-item');
    if (anyItem) {
      closeSearchResults();
      navSearch.value = '';
      navClear.hidden = true;
      if (navKbd) navKbd.hidden = false;
    }
    const match = event.target.closest('a[data-search-doc]');
    if (!match || isTemplate || !onNavigateDoc) return;
    event.preventDefault();
    onNavigateDoc(match.dataset.searchDoc);
  });
  navSearch.addEventListener('input', renderSearchResults);
  navSearch.addEventListener('focus', renderSearchResults);
  navSearch.addEventListener('blur', () => {
    if (navKbd) navKbd.hidden = Boolean(navSearch.value.trim());
  });
  navSearch.addEventListener('keydown', (event) => {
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

  window.KilnDocsShell = {
    isTemplate,
    navGroups: NAV_GROUPS,
    sidebar,
    topbar,
    groups,
    setDrawerOpen,
    applyHostMode,
    syncStoreChrome,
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
