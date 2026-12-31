/* Kiln UI Unified Shell: Modern Light Docs Shell (docs.html) + Complete 12-Page E-Commerce Store Admin Shell (docs/templates/*.html) */
(() => {
  const isTemplate = Boolean(document.body.dataset.wpTemplate);
  const currentTemplate = document.body.dataset.wpTemplate || '';
  const isZh = /^zh/i.test(document.documentElement.lang || '');
  const isZhDir = !isTemplate && /\/zh\/(?:docs\.html|index\.html)?$/i.test(window.location.pathname || '');
  const rootPrefix = isTemplate ? '../../' : (isZhDir ? '../' : './');
  const iconBase = `${rootPrefix}dist/icons/kiln-ui.svg`;
  const isFileProtocol = window.location.protocol === 'file:';
  const homeIndex = isTemplate
    ? (isFileProtocol ? '../../index.html' : '../../')
    : (isFileProtocol ? './index.html' : './');
  const docsIndex = isTemplate ? '../../docs.html' : './docs.html';
  const tplBase = isTemplate ? './' : `${rootPrefix}docs/templates/`;
  const langSwitchHref = isZhDir ? '../docs.html' : './zh/docs.html';
  const langSwitchHtml = isZhDir
    ? `<div class="wp-sim__lang-switch" role="group" aria-label="语言切换"><span class="wp-sim__lang-item is-active" aria-current="true">中文</span><a class="wp-sim__lang-item" href="${langSwitchHref}" hreflang="en" data-lang-switch>EN</a></div>`
    : `<div class="wp-sim__lang-switch" role="group" aria-label="Language"><a class="wp-sim__lang-item" href="${langSwitchHref}" hreflang="zh-CN" data-lang-switch>中文</a><span class="wp-sim__lang-item is-active" aria-current="true">EN</span></div>`;
  const GITHUB_URL = 'https://github.com/limsoo0923-lab/kiln-ui';
  const GITHUB_SVG = '<svg class="wp-sim__github-icon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.35.78 1.05.78 2.12 0 1.53-.01 2.77-.01 3.15 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>';
  const PALETTE_SVG = '<svg class="kiln-docs__accent-icon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8zM8.5 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM13.5 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM17.5 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM6.5 11a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>';
  const tr = (zh, en) => (isZh ? zh : en);
  const presetLabel = (key) => {
    const names = isZh
      ? { indigo: '靛蓝', teal: '墨青', amber: '琥珀铜', crimson: '绯红', wpblue: '经典蓝', slate: '石墨' }
      : { indigo: 'Indigo', teal: 'Teal', amber: 'Amber', crimson: 'Crimson', wpblue: 'WP Blue', slate: 'Slate' };
    return names[key] || key;
  };

  const DOCS_NAV_GROUPS = [
    {
      id: 'guide-start',
      channel: 'guide',
      label: tr('快速开始', 'Getting Started'),
      icon: 'book-open',
      items: [
        { slug: 'overview', label: tr('概览', 'Overview'), altLabel: tr('Overview', '概览'), keywords: 'overview home ai AGENTS prompt 一键接入' },
        { slug: 'choose', label: tr('场景选型', 'Choose Pattern'), altLabel: tr('Choose Pattern', '场景选型'), keywords: 'choose 日期范围 date range 未保存 保存失败 选型' },
        { slug: 'tokens', label: tr('设计变量', 'Design Tokens'), altLabel: tr('Design Tokens', '设计变量'), keywords: 'design tokens typography 主色 字号 圆角 排版 文本 truncate clamp 省略 等宽 数字 链接' },
        { slug: 'layout', label: tr('布局规范', 'Layout'), altLabel: tr('Layout', '布局规范'), keywords: 'layout flex grid stack cluster split shell divider affix sticky 画幅 栅格 弹性布局 分割线 虚线 固钉 吸顶' },
        { slug: 'config', label: tr('全局配置', 'Configuration'), altLabel: tr('Configuration', '全局配置'), keywords: 'config configure locale i18n brand theme utils syncTheme init destroy copy 全局配置 工具 Config & Utils' },
      ],
    },
    {
      id: 'guide-patterns',
      channel: 'guide',
      label: tr('页面模式', 'Page Patterns'),
      icon: 'sparkles',
      items: [
        { slug: 'shell', label: tr('后台框架', 'App Shell'), altLabel: tr('App Shell', '后台框架'), keywords: 'app shell entry 应用壳 登录 异常页 403 404 侧边栏' },
        { slug: 'page-header', label: tr('页头', 'Page Header'), altLabel: tr('Page Header', '页头'), keywords: 'page header app header editor bar section nav 页头 编辑页 吸顶 页签 未保存 canvas tabs dirty dot' },
        { slug: 'workbench', label: tr('编辑工作台', 'Workbench'), altLabel: tr('Workbench', '编辑工作台'), keywords: 'workbench kiln-workbench phone 手机预览 双栏 并排 实时预览 1120px 1121px' },
        { slug: 'savebar', label: tr('保存栏', 'Save Bar'), altLabel: tr('Save Bar', '保存栏'), keywords: 'save bar 未保存 保存失败 草稿 表单保护' },
        { slug: 'ai-effects', label: tr('AI 交互反馈', 'AI Feedback'), altLabel: tr('AI Feedback', 'AI 交互反馈'), keywords: 'ai effects stage waves aurora shimmer cursor reveal border beam 特效 流光 极光 扫波 揭幕 思考 流式 光标 构建 边框流光 边框光效 装饰 光束' },
        { slug: 'watermark', label: tr('水印', 'Watermark'), altLabel: tr('Watermark', '水印'), keywords: 'watermark 水印 防截屏 防删 隐私' },
        { slug: 'serp', label: tr('SEO 预览', 'SEO Preview'), altLabel: tr('SEO Preview', 'SEO 预览'), keywords: 'serp seo 计量条 字符长度 摘要 搜索预览' },
      ],
    },
    {
      id: 'comp-nav',
      channel: 'components',
      label: tr('通用与导航', 'General & Nav'),
      icon: 'compass',
      items: [
        { slug: 'button', label: tr('按钮', 'Button'), altLabel: tr('Button', '按钮'), keywords: 'button kiln-btn kiln-btn--danger-ghost 危险幽灵 危险轻按钮 danger ghost' },
        { slug: 'tabs', label: tr('标签页', 'Tabs'), altLabel: tr('Tabs', '标签页'), keywords: 'tabs vertical pills' },
        { slug: 'dropdown', label: tr('下拉菜单', 'Dropdown'), altLabel: tr('Dropdown', '下拉菜单'), keywords: 'dropdown menu' },
        { slug: 'breadcrumb', label: tr('面包屑', 'Breadcrumb'), altLabel: tr('Breadcrumb', '面包屑'), keywords: 'breadcrumb 返回 路径 层级 导航' },
        { slug: 'pagination', label: tr('分页', 'Pagination'), altLabel: tr('Pagination', '分页'), keywords: 'pagination 分页栏 页码 跳页 省略号 总数' },
        { slug: 'stepper', label: tr('步骤条', 'Stepper'), altLabel: tr('Stepper', '步骤条'), keywords: 'stepper steps wizard 向导 进度' },
        { slug: 'command', label: tr('命令面板', 'Command Palette'), altLabel: tr('Command Palette', '命令面板'), keywords: 'command palette ⌘k ctrl+k 快捷搜索 全局跳转' },
      ],
    },
    {
      id: 'comp-forms',
      channel: 'components',
      label: tr('表单录入', 'Forms & Inputs'),
      icon: 'file-text',
      items: [
        { slug: 'input', label: tr('输入框', 'Input'), altLabel: tr('Input', '输入框'), keywords: 'input textarea search field ai field 润色 翻译 sparkles' },
        { slug: 'number', label: tr('数字与滑块', 'Number & Slider'), altLabel: tr('Number & Slider', '数字与滑块'), keywords: 'number slider range inputnumber stepper 步进 数字 滑块 滑动条 库存 数量 temperature 阈值' },
        { slug: 'otp', label: tr('验证码', 'OTP Input'), altLabel: tr('OTP Input', '验证码'), keywords: 'otp code 2fa pin 验证码 动态码 激活码' },
        { slug: 'secret-copy', label: tr('密码与复制', 'Secret & Copy'), altLabel: tr('Secret & Copy', '密码与复制'), keywords: 'secret copy password token 密钥 密钥复制 复制' },
        { slug: 'date-range', label: tr('日期与范围', 'Date & Range'), altLabel: tr('Date & Range', '日期与范围'), keywords: 'date range picker datetime time calendar 日期区间 单日期 日期时间 日历 快捷预设 起止时间' },
        { slug: 'select', label: tr('下拉选择', 'Select & Combobox'), altLabel: tr('Select & Combobox', '下拉选择'), keywords: 'select listbox combobox multi search 选择器 单选下拉 搜索多选 kiln-select' },
        { slug: 'choice', label: tr('开关与选框', 'Choice & Switch'), altLabel: tr('Choice & Switch', '开关与选框'), keywords: 'switch choice checkbox radio 开关 复选 单选' },
        { slug: 'segmented', label: tr('分段切换', 'Segmented'), altLabel: tr('Segmented', '分段切换'), keywords: 'segmented control 分段切换' },
        { slug: 'tag-input', label: tr('标签输入', 'Tag Input'), altLabel: tr('Tag Input', '标签输入'), keywords: 'tag input chips 标签输入 词条' },
        { slug: 'color', label: tr('颜色选择', 'Color Picker'), altLabel: tr('Color Picker', '颜色选择'), keywords: 'color picker 取色 对比度 hex swatch' },
        { slug: 'dropzone', label: tr('文件上传', 'Dropzone'), altLabel: tr('Dropzone', '文件上传'), keywords: 'dropzone upload file 文件上传 拖拽' },
        { slug: 'media', label: tr('媒体选图', 'Media Picker'), altLabel: tr('Media Picker', '媒体选图'), keywords: 'media picker 相册 gallery 拖拽 裁切' },
        { slug: 'repeater', label: tr('动态表单行', 'Repeater'), altLabel: tr('Repeater', '动态表单行'), keywords: 'repeater rows 动态规则行 动态表单行' },
      ],
    },
    {
      id: 'comp-data',
      channel: 'components',
      label: tr('数据展示', 'Data Display'),
      icon: 'database',
      items: [
        { slug: 'card', label: tr('卡片与键值表', 'Card & KV'), altLabel: tr('Card & KV', '卡片与键值表'), keywords: 'card kv summary grid card-list meta-list 待办 卡片列表' },
        { slug: 'stat', label: tr('指标卡', 'Stat'), altLabel: tr('Stat', '指标卡'), keywords: 'stat metric kpi' },
        { slug: 'table', label: tr('数据表格', 'Table'), altLabel: tr('Table', '数据表格'), keywords: 'table kiln-table kiln-table--fixed 固定列宽 自适应 adaptive compare' },
        { slug: 'image', label: tr('图片与灯箱', 'Image & Lightbox'), altLabel: tr('Image & Lightbox', '图片与灯箱'), keywords: 'image lightbox 缩放 旋转 预览 破图 兜底 图片 灯箱' },
        { slug: 'avatar', label: tr('头像', 'Avatar'), altLabel: tr('Avatar', '头像'), keywords: 'avatar group 头像组 叠放 回退 首字母' },
        { slug: 'badge', label: tr('徽标与标签', 'Badge & Tag'), altLabel: tr('Badge & Tag', '徽标与标签'), keywords: 'badge indicator dot status tag chip 角标 红点 99+' },
        { slug: 'disclosure', label: tr('折叠面板', 'Disclosure'), altLabel: tr('Disclosure', '折叠面板'), keywords: 'disclosure accordion details' },
        { slug: 'tree', label: tr('树形控件', 'Tree'), altLabel: tr('Tree', '树形控件'), keywords: 'tree hierarchy permissions category checkbox 树 树形 权限树 分类树 勾选' },
        { slug: 'timeline', label: tr('时间线', 'Timeline'), altLabel: tr('Timeline', '时间线'), keywords: 'timeline activity log 图标 虚线 进行中 split' },
        { slug: 'diff-log', label: tr('对比与日志', 'Diff & Log'), altLabel: tr('Diff & Log', '对比与日志'), keywords: 'diff log viewer code block 代码块' },
      ],
    },
    {
      id: 'comp-feedback',
      channel: 'components',
      label: tr('反馈与浮层', 'Feedback & Overlays'),
      icon: 'bell',
      items: [
        { slug: 'notice', label: tr('提示横幅', 'Notice'), altLabel: tr('Notice', '提示横幅'), keywords: 'notice alert banner 内联横幅 提示横幅' },
        { slug: 'toast', label: tr('轻提示', 'Toast'), altLabel: tr('Toast', '轻提示'), keywords: 'toast 重试 操作按钮 action retry' },
        { slug: 'result', label: tr('结果状态', 'Result'), altLabel: tr('Result', '结果状态'), keywords: 'result 结果 状态 成功 失败 403 404 503 完成' },
        { slug: 'empty', label: tr('空状态', 'Empty'), altLabel: tr('Empty', '空状态'), keywords: 'empty state 无结果 紧凑 空状态' },
        { slug: 'loading', label: tr('加载与骨架屏', 'Loading & Skeleton'), altLabel: tr('Loading & Skeleton', '加载与骨架屏'), keywords: 'loading skeleton spinner dots overlay screen 加载 骨架屏 启动页 局部刷新 全屏加载' },
        { slug: 'progress', label: tr('进度与批处理', 'Progress & Batch'), altLabel: tr('Progress & Batch', '进度与批处理'), keywords: 'progress batch 进度条 批处理 批量任务 队列 同步' },
        { slug: 'modal', label: tr('弹窗', 'Modal'), altLabel: tr('Modal', '弹窗'), keywords: 'modal confirm prompt 实时预览 手机 工作台 确认框 KilnUI.confirm' },
        { slug: 'drawer', label: tr('抽屉', 'Drawer'), altLabel: tr('Drawer', '抽屉'), keywords: 'drawer 实时预览 手机 舞台 侧滑 中号抽屉 540px kiln-drawer--md kiln-drawer--sm kiln-drawer--lg' },
        { slug: 'popover', label: tr('气泡与提示', 'Popover & Tooltip'), altLabel: tr('Popover & Tooltip', '气泡与提示'), keywords: 'popover tooltip 气泡 提示' },
        { slug: 'popconfirm', label: tr('气泡确认', 'Popconfirm'), altLabel: tr('Popconfirm', '气泡确认'), keywords: 'popconfirm 气泡确认 删除 二次确认 行尾确认' },
      ],
    },
  ];

  // 独立频道页、同源子小节与元信息页的细粒度搜索入口（刻意使用 target 而非 slug）
  const EXTRA_DOC_SEARCH_ITEMS = [
    { target: 'icons', label: tr('图标库 Icons', 'Icons'), groupLabel: tr('图标', 'Icons'), keywords: 'icons lucide svg 图标 搜索 复制 brand' },
    { target: 'typography', label: tr('排版与文本 Typography', 'Typography'), groupLabel: tr('指南 · 设计变量', 'Guide · Tokens'), keywords: 'typography 字号 truncate clamp 省略 等宽 数字 链接' },
    { target: 'divider', label: tr('分割线 Divider', 'Divider'), groupLabel: tr('指南 · 布局规范', 'Guide · Layout'), keywords: 'divider 虚线 垂直 带文字 分隔' },
    { target: 'affix', label: tr('固钉 Affix', 'Affix'), groupLabel: tr('指南 · 布局规范', 'Guide · Layout'), keywords: 'affix sticky 固钉 吸顶 吸底 wpadminbar host-top' },
    { target: 'print', label: tr('通用打印 Print', 'Print Stylesheet'), groupLabel: tr('指南 · 布局规范', 'Guide · Layout'), keywords: 'print invoice slip no-print print-only 打印 装箱单 发票' },
    { target: 'border-beam', label: tr('边框流光 BorderBeam', 'Border Beam'), groupLabel: tr('指南 · AI 特效与流光', 'Guide · AI Effects'), keywords: 'border beam 边框流光 装饰 光束 ai 卡片 推荐' },
    { target: 'slider', label: tr('滑块 Slider', 'Slider'), groupLabel: tr('组件 · 数字与滑块', 'Components · Number & Slider'), keywords: 'slider range 滑块 滑动条 temperature 阈值' },
    { target: 'date-picker', label: tr('单日期与时间 DatePicker', 'Date & DateTime Picker'), groupLabel: tr('组件 · 日期与范围', 'Components · Date & Range'), keywords: 'date picker datetime time calendar 单日期 日期时间 时间选择' },
    { target: 'combobox', label: tr('搜索多选 Combobox', 'Combobox'), groupLabel: tr('组件 · 下拉选择', 'Components · Select & Combobox'), keywords: 'combobox multi select 搜索多选' },
    { target: 'credits', label: tr('致谢与开源', 'Credits'), groupLabel: tr('关于', 'About'), keywords: 'credits thanks 致谢 感谢 开源 lucide simple icons github' },
    { target: 'sponsor', label: tr('请喝杯咖啡', 'Sponsor'), groupLabel: tr('关于', 'About'), keywords: 'sponsor coffee 咖啡 赞助 打赏 支持' },
  ];

  const getChannelForSlug = (slug) => {
    if (slug === 'icons') return 'icons';
    for (const g of DOCS_NAV_GROUPS) {
      if (g.items.some((i) => i.slug === slug)) return g.channel;
    }
    return '';
  };

  const getChannelSlugs = (channel) => {
    if (channel === 'icons') return ['icons'];
    return DOCS_NAV_GROUPS
      .filter((g) => g.channel === channel)
      .flatMap((g) => g.items.map((i) => i.slug));
  };

  const DOC_LEGACY_SLUG_MAP = {
    'media-color': 'media',
    'seo-savebar': 'savebar',
    typography: 'tokens',
    divider: 'layout',
    affix: 'layout',
    print: 'layout',
    'border-beam': 'ai-effects',
    slider: 'number',
    'date-picker': 'date-range',
    listbox: 'select',
    combobox: 'select',
  };
  const KNOWN_DOC_SLUGS = new Set([
    ...DOCS_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.slug)),
    'choose',
    'credits',
    'sponsor',
    'icons',
  ]);
  const rawInitHash = !isTemplate ? window.location.hash.replace(/^#/, '').trim() : '';
  const mappedInitSlug = DOC_LEGACY_SLUG_MAP[rawInitHash] || rawInitHash;
  const initSlug = !isTemplate ? (KNOWN_DOC_SLUGS.has(mappedInitSlug) ? mappedInitSlug : 'overview') : '';
  const initChannel = !isTemplate ? getChannelForSlug(initSlug) : '';
  const initSidebarChannel = initChannel || 'guide';
  if (!isTemplate) {
    document.body.dataset.docChannel = initChannel;
    if (initChannel) document.documentElement.dataset.docChannel = initChannel;
    else delete document.documentElement.dataset.docChannel;
  }

  const ADMIN_SUITE_GROUPS = [
    {
      id: 'overview',
      label: 'Overview',
      icon: 'layout-dashboard',
      items: [
        { template: 'dashboard', label: 'Store Overview', href: `${tplBase}dashboard.html`, keywords: 'home revenue gmv bestseller todo overview dashboard' },
      ],
    },
    {
      id: 'catalog',
      label: 'Catalog & Stock',
      icon: 'shopping-bag',
      sepBefore: true,
      items: [
        { template: 'products', label: 'Products', href: `${tplBase}products.html`, badgeKey: 'lowStockCount', keywords: 'product sku publish unpublish price stock catalog products' },
        { template: 'workbench', label: 'Product Workbench', href: `${tplBase}workbench.html`, keywords: 'create edit variants gallery mobile preview workbench product editor' },
        { template: 'categories', label: 'Categories & Inventory', href: `${tplBase}categories.html`, keywords: 'category restock inbound stock count low stock inventory' },
      ],
    },
    {
      id: 'orders',
      label: 'Orders & Returns',
      icon: 'package',
      sepBefore: true,
      items: [
        { template: 'list', label: 'Orders', href: `${tplBase}list-page.html`, badgeKey: 'unshippedCount', keywords: 'orders fulfill ship adjust price tracking manual order' },
        { template: 'detail', label: 'Order Detail', href: `${tplBase}detail-drawer.html`, keywords: 'order detail parcel tracking shipping address notes' },
        { template: 'refunds', label: 'Refunds & Disputes', href: `${tplBase}refunds.html`, badgeKey: 'pendingRefundCount', keywords: 'refund return dispute approve after-sales refunds' },
      ],
    },
    {
      id: 'crm',
      label: 'Customers & Promos',
      icon: 'users',
      sepBefore: true,
      items: [
        { template: 'compare', label: 'Customers & VIP', href: `${tplBase}compare.html`, keywords: 'member customer vip black points tier benefits customers' },
        { template: 'marketing', label: 'Coupons & Campaigns', href: `${tplBase}marketing.html`, keywords: 'coupon discount promo code campaign banner marketing' },
      ],
    },
    {
      id: 'finance',
      label: 'Finance',
      icon: 'wallet',
      sepBefore: true,
      items: [
        { template: 'finance', label: 'Ledger & Payouts', href: `${tplBase}finance.html`, keywords: 'finance balance payout withdraw ledger revenue settlement' },
      ],
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: 'settings',
      sepBefore: true,
      items: [
        { template: 'settings', label: 'Store & Payments', href: `${tplBase}settings-page.html`, keywords: 'settings store name payments stripe shipping rules free shipping' },
        { template: 'entry', label: 'Staff & Access', href: `${tplBase}entry-states.html`, keywords: 'staff owner support roles login maintenance auth access' },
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
    document.documentElement.toggleAttribute('data-wp-folded', folded);
    if (collapseBtn) {
      collapseBtn.setAttribute('aria-expanded', String(!folded));
    }
  }

  function applyHostMode(mode) {
    hostMode = mode === 'wp' ? 'wp' : 'modern';
    const useWp = isTemplate && hostMode === 'wp';
    document.body.classList.toggle('wp-sim', useWp);
    document.documentElement.toggleAttribute('data-wp-sim', useWp);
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
        hay: `${group.label} ${item.label} ${item.altLabel || ''} ${item.slug || ''} ${item.template || ''} ${item.keywords || ''}`.toLowerCase(),
      }))
    );

  const docSearchItems = [
    ...mapSearchItems(DOCS_NAV_GROUPS, 'doc'),
    ...EXTRA_DOC_SEARCH_ITEMS.map((item) => ({
      kind: 'doc',
      groupLabel: item.groupLabel,
      label: item.label,
      target: item.target,
      template: '',
      href: isTemplate ? `${docsIndex}#${item.target}` : `#${item.target}`,
      hay: `${item.groupLabel} ${item.label} ${item.target} ${item.keywords || ''}`.toLowerCase(),
    })),
  ];
  const suiteSearchItems = mapSearchItems(ADMIN_SUITE_GROUPS, 'suite');

  const ACCENT_SWATCH_DEFS = [
    ['indigo', '#3b5bdb'],
    ['teal', '#087b78'],
    ['amber', '#b45309'],
    ['crimson', '#be123c'],
    ['wpblue', '#2271b1'],
    ['slate', '#1e293b'],
  ];
  const initialAccentPreset = /^#[0-9a-f]{6}$/i.test(savedAccent)
    ? 'custom'
    : (ACCENT_SWATCH_DEFS.some(([k]) => k === savedAccent) ? savedAccent : 'indigo');
  const renderAccentSwatches = () =>
    ACCENT_SWATCH_DEFS.map(([key, sw]) => {
      const active = initialAccentPreset === key;
      const label = presetLabel(key);
      return `<button type="button" class="kiln-docs__swatch${active ? ' is-active' : ''}" data-accent-preset="${key}" title="${label}" aria-label="${label}" aria-pressed="${active}" style="--sw:${sw}"></button>`;
    }).join('');

  const topbar = document.createElement('header');
  topbar.className = 'wp-sim__bar';
  topbar.innerHTML = `
    <div class="wp-sim__bar-left">
      <button type="button" class="kiln-docs__mobile-btn" id="docs-menu-toggle" aria-expanded="false" aria-controls="docs-sidebar">
        <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#menu"></use></svg>
        <span>${tr('菜单', 'Menu')}</span>
      </button>
      <a class="wp-sim__brand" href="${isTemplate ? `${tplBase}dashboard.html` : homeIndex}" title="${isTemplate ? 'Back to Store Overview' : tr('返回 Kiln UI 官网首页', 'Back to Kiln UI home')}">
        <span class="wp-sim__wp-logo">L</span>
        <strong id="wp-sim-brand-name">${isTemplate ? 'Looma Living' : 'Kiln UI'}</strong>
        <span class="wp-sim__ver" id="wp-sim-live-ver"></span>
      </a>
      ${isTemplate
        ? `<a class="wp-sim__back-link" href="${docsIndex}#overview" title="Back to Component Docs"><span aria-hidden="true">←</span><span class="wp-sim__back-full">Docs</span><span class="wp-sim__back-short">Docs</span></a>
        <a class="wp-sim__back-link wp-sim__back-home" href="${homeIndex}" title="Back to Kiln UI Home"><span class="wp-sim__back-full">Home</span><span class="wp-sim__back-short">Home</span></a>`
        : `<nav class="docs-top-nav" aria-label="${tr('文档频道', 'Docs channels')}">
        <a class="docs-top-nav__link${initChannel === 'guide' ? ' is-active' : ''}" href="#overview" data-doc-channel="guide"${initChannel === 'guide' ? ' aria-current="true"' : ''}>${tr('指南', 'Guide')}</a>
        <a class="docs-top-nav__link${initChannel === 'components' ? ' is-active' : ''}" href="#button" data-doc-channel="components"${initChannel === 'components' ? ' aria-current="true"' : ''}>${tr('组件', 'Components')}</a>
        <a class="docs-top-nav__link${initChannel === 'icons' ? ' is-active' : ''}" href="#icons" data-doc-channel="icons"${initChannel === 'icons' ? ' aria-current="true"' : ''}>${tr('图标', 'Icons')}</a>
        <a class="docs-top-nav__link docs-top-nav__link--ext" href="${tplBase}dashboard.html">${tr('商城 Demo', 'Store Demo')}<span aria-hidden="true"> ↗</span></a>
        <span class="docs-top-nav__pill is-instant" aria-hidden="true"></span>
      </nav>`}
    </div>
    <div class="wp-sim__bar-right">
      ${isTemplate ? `
      <a class="wp-sim__role-chip" id="wp-sim-role-chip" href="${tplBase}entry-states.html" title="Manage staff roles or switch account">
        <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#user"></use></svg>
        <span id="wp-sim-role-text">Hannah Lin · Owner</span>
      </a>
      <button type="button" class="wp-sim__reset-btn" id="wp-sim-reset-demo" title="Reset all products, orders, and ledger demo data">
        <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#rotate-ccw"></use></svg>
        <span>Reset Data</span>
      </button>
      <div class="wp-sim__host-switch" role="group" aria-label="Switch admin shell">
        <button type="button" class="wp-sim__host-btn${hostMode === 'modern' ? ' is-active' : ''}" data-host-mode="modern" aria-pressed="${hostMode === 'modern'}">Modern Admin</button>
        <button type="button" class="wp-sim__host-btn${hostMode === 'wp' ? ' is-active' : ''}" data-host-mode="wp" aria-pressed="${hostMode === 'wp'}">WordPress Shell</button>
      </div>` : ''}
      <div class="wp-sim__search" id="wp-bar-search-box">
        <svg class="kiln-icon kiln-icon--sm wp-sim__search-icon" aria-hidden="true"><use href="${iconBase}#search"></use></svg>
        <input class="wp-sim__search-input" id="docs-nav-search" type="search" placeholder="${tr('搜索…', 'Search…')}" aria-label="${tr('快速搜索', 'Quick search')}" aria-expanded="false" aria-controls="wp-bar-search-results" autocomplete="off">
        <kbd class="wp-sim__search-kbd" id="docs-nav-kbd" aria-hidden="true">/</kbd>
        <button type="button" class="wp-sim__search-clear" id="docs-nav-clear" aria-label="${tr('清空', 'Clear')}" hidden>
          <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#x"></use></svg>
        </button>
        <div class="wp-sim__search-results" id="wp-bar-search-results" hidden></div>
      </div>
      ${!isTemplate ? langSwitchHtml : ''}
      <div class="kiln-docs__swatches" id="docs-accent-picker">
        <button type="button" class="kiln-docs__accent-trigger" id="docs-accent-trigger" aria-haspopup="true" aria-expanded="false" aria-controls="docs-accent-popover" aria-label="${tr('切换主题主色', 'Switch accent color')}" title="${tr('切换主题主色', 'Switch accent color')}">
          ${PALETTE_SVG}
        </button>
        <div class="kiln-docs__accent-popover" id="docs-accent-popover" role="group" aria-label="${tr('选择主题主色', 'Choose accent color')}" hidden>
          <span class="kiln-docs__accent-title">${tr('主题色', 'Accent')}</span>
          <div class="kiln-docs__accent-grid">
            ${renderAccentSwatches()}
          </div>
        </div>
      </div>
      <a class="wp-sim__github-link" href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer" aria-label="${tr('在 GitHub 查看 Kiln UI', 'View Kiln UI on GitHub')}" title="${tr('GitHub 仓库', 'GitHub')}">${GITHUB_SVG}</a>
    </div>`;

  if (!isTemplate) {
    const logoEl = topbar.querySelector('.wp-sim__wp-logo');
    logoEl.classList.add('wp-sim__wp-logo--mark');
    logoEl.innerHTML =
      '<svg class="wp-sim__kiln-mark" viewBox="0 0 32 32" aria-hidden="true">' +
      '<path fill="var(--docs-primary-active, #2640ab)" d="M 3 15 A 13 13 0 0 1 10.5 3.22 V 30 H 6.5 A 3.5 3.5 0 0 1 3 26.5 Z"/>' +
      '<path fill="var(--docs-primary, #3b5bdb)" d="M 13.5 2.24 A 13 13 0 0 1 23.96 4.72 L 13.5 15.18 Z"/>' +
      '<path fill="var(--docs-primary, #3b5bdb)" d="M 26.10 6.82 A 13 13 0 0 1 29 15 V 26.28 L 17.82 15.10 Z"/>' +
      '<path fill="var(--docs-primary, #3b5bdb)" d="M 15.70 17.22 L 27.70 29.22 A 3.5 3.5 0 0 1 25.5 30 H 13.5 V 19.42 Z"/>' +
      '</svg>';
    topbar.querySelector('#wp-sim-live-ver').textContent = window.KilnUI?.version || '2.0';
  } else {
    topbar.querySelector('#wp-sim-live-ver').textContent = 'Live';
  }

  const menuBack = document.createElement('div');
  menuBack.className = 'kiln-wp-menuback';
  menuBack.setAttribute('aria-hidden', 'true');

  const sidebar = document.createElement('aside');
  sidebar.className = 'kiln-docs__sidebar';
  sidebar.id = 'docs-sidebar';
  sidebar.setAttribute('aria-label', isTemplate ? 'Store navigation' : tr('文档导航', 'Docs navigation'));

  const groupsHtml = NAV_GROUPS.map((group) => {
    const sep = group.sepBefore ? '<li class="kiln-wp-sep" aria-hidden="true"></li>' : '';
    const isGroupActive = isTemplate
      ? group.items.some((item) => item.template === currentTemplate)
      : group.items.some((item) => item.slug === initSlug);
    const isGroupHidden = !isTemplate && group.channel !== initSidebarChannel;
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
      const active = !isTemplate && item.slug === initSlug;
      const href = isTemplate ? `${docsIndex}#${item.slug}` : `#${item.slug}`;
      return `<li><a class="kiln-docs__nav-link${active ? ' is-active' : ''}" href="${href}" data-doc-link="${item.slug}"${active ? ' aria-current="page"' : ''}><span class="kiln-docs__nav-zh">${item.label}</span></a></li>`;
    }).join('');

    const channelAttr = !isTemplate && group.channel ? ` data-doc-channel="${group.channel}"` : '';

    return `${sep}
      <li class="kiln-wp-group${isGroupActive ? ' is-active' : ''}" data-wp-group="${group.id}"${channelAttr}${isGroupHidden ? ' hidden' : ''}>
        ${isTemplate
          ? `<a class="kiln-wp-parent" href="${parentHref}" ${parentDataAttr}>
          <span class="kiln-wp-parent__icon" aria-hidden="true">
            <svg class="kiln-icon"><use href="${iconBase}#${group.icon}"></use></svg>
          </span>
          <span class="kiln-wp-parent__name">${group.label}</span>
        </a>`
          : `<div class="kiln-wp-parent"><span class="kiln-wp-parent__name">${group.label}</span></div>`}
        <ul class="kiln-wp-sub">
          <li class="kiln-wp-sub__head" aria-hidden="true">${group.label}</li>
          ${linksHtml}
        </ul>
      </li>`;
  }).join('');

  const sidebarHeadHtml = `<li class="wp-sim__sidebar-head"><span class="wp-sim__sidebar-title">${isTemplate ? 'Looma Living' : tr('文档导航', 'Docs Menu')}</span><button type="button" class="wp-sim__sidebar-close" id="docs-drawer-close" aria-label="${tr('关闭菜单', 'Close menu')}"><svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#x"></use></svg></button></li>`;

  const sidebarBackHtml = isTemplate
    ? `${sidebarHeadHtml}
       <li class="wp-sim__sidebar-back"><a class="kiln-docs__nav-link" href="${docsIndex}#overview"><span>← Component Docs</span></a></li>
       <li class="wp-sim__sidebar-back"><a class="kiln-docs__nav-link" href="${homeIndex}"><span>← Kiln UI Home</span></a></li>`
    : `${sidebarHeadHtml}
       <li class="wp-sim__sidebar-back">
        <div class="docs-mobile-channels" role="tablist" aria-label="${tr('切换文档频道', 'Switch docs channel')}">
          <a class="docs-mobile-channels__item${initChannel === 'guide' ? ' is-active' : ''}" href="#overview" data-doc-channel="guide" data-doc-channel-switch${initChannel === 'guide' ? ' aria-current="true"' : ''}>${tr('指南', 'Guide')}</a>
          <a class="docs-mobile-channels__item${initChannel === 'components' ? ' is-active' : ''}" href="#button" data-doc-channel="components" data-doc-channel-switch${initChannel === 'components' ? ' aria-current="true"' : ''}>${tr('组件', 'Components')}</a>
          <a class="docs-mobile-channels__item${initChannel === 'icons' ? ' is-active' : ''}" href="#icons" data-doc-channel="icons" data-doc-channel-switch${initChannel === 'icons' ? ' aria-current="true"' : ''}>${tr('图标', 'Icons')}</a>
        </div>
        <div class="docs-mobile-back-links">
          <a class="kiln-docs__nav-link" href="${homeIndex}"><span>${tr('← 官网首页', '← Home')}</span></a>
          <a class="kiln-docs__nav-link" href="${tplBase}dashboard.html"><span>${tr('商城 Demo →', 'Store Demo →')}</span></a>
        </div>
      </li>`;

  const mobileSwatchesHtml = `
    <div class="wp-sim__sidebar-swatches" aria-label="${tr('切换主题主色', 'Switch accent color')}">
      ${renderAccentSwatches()}
    </div>`;

  const sidebarGithubHtml = `<a class="wp-sim__sidebar-github" href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer">${GITHUB_SVG}<span>${tr('GitHub 仓库', 'GitHub')}</span></a>`;

  const sidebarToolsHtml = isTemplate
    ? `<li class="wp-sim__sidebar-tools">
        ${mobileSwatchesHtml}
        <div class="wp-sim__host-switch" role="group" aria-label="Switch admin shell">
          <button type="button" class="wp-sim__host-btn${hostMode === 'modern' ? ' is-active' : ''}" data-host-mode="modern" aria-pressed="${hostMode === 'modern'}">Modern Admin</button>
          <button type="button" class="wp-sim__host-btn${hostMode === 'wp' ? ' is-active' : ''}" data-host-mode="wp" aria-pressed="${hostMode === 'wp'}">WP Shell</button>
        </div>
        <button type="button" class="wp-sim__reset-btn" data-wp-sim-reset title="Reset all products, orders, and ledger demo data">
          <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#rotate-ccw"></use></svg>
          <span>Reset Demo Data</span>
        </button>
        ${sidebarGithubHtml}
      </li>`
    : `<li class="wp-sim__sidebar-tools wp-sim__sidebar-tools--docs">${mobileSwatchesHtml}<div class="wp-sim__sidebar-lang-wrap">${langSwitchHtml}</div>${sidebarGithubHtml}</li><li class="docs-sidebar-meta"><div class="docs-sidebar-meta__bar" role="group" aria-label="${tr('致谢与支持', 'Credits and support')}"><a class="docs-sidebar-meta__btn${initSlug === 'credits' ? ' is-active' : ''}" href="#credits" data-doc-link="credits"${initSlug === 'credits' ? ' aria-current="page"' : ''}><svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#award"></use></svg><span>${tr('致谢', 'Credits')}</span></a><a class="docs-sidebar-meta__btn${initSlug === 'sponsor' ? ' is-active' : ''}" href="#sponsor" data-doc-link="sponsor"${initSlug === 'sponsor' ? ' aria-current="page"' : ''}><svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="${iconBase}#heart"></use></svg><span>${tr('请喝咖啡', 'Sponsor')}</span></a></div></li>`;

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
          <span class="kiln-wp-collapse__label">${tr('收起菜单', 'Collapse menu')}</span>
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

  const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const topNav = !isTemplate ? topbar.querySelector('.docs-top-nav') : null;
  const topNavPill = topNav?.querySelector('.docs-top-nav__pill') || null;
  let topNavHasMeasured = false;
  let topNavAnimUntil = 0;

  function syncTopNavPill(instant = false) {
    if (!topNav || !topNavPill) return;
    const activeLink = topNav.querySelector('.docs-top-nav__link[data-doc-channel].is-active');
    if (!activeLink || topNav.offsetWidth === 0 || activeLink.offsetWidth === 0) {
      topNavPill.style.opacity = '0';
      return;
    }
    const useInstant = instant || !topNavHasMeasured || topNavPill.style.opacity === '0' || reducedMotion();
    if (useInstant) {
      topNavPill.classList.add('is-instant');
    } else {
      topNavPill.classList.remove('is-instant');
      topNavAnimUntil = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 280;
    }
    topNav.classList.add('has-pill');
    topNavPill.style.width = `${activeLink.offsetWidth}px`;
    topNavPill.style.height = `${activeLink.offsetHeight}px`;
    topNavPill.style.transform = `translate3d(${activeLink.offsetLeft}px, ${activeLink.offsetTop}px, 0)`;
    topNavPill.style.opacity = '1';
    topNavHasMeasured = true;
    if (useInstant) {
      requestAnimationFrame(() => {
        topNavPill.classList.remove('is-instant');
      });
    }
  }

  if (topNav) {
    syncTopNavPill(true);
    const handleTopNavResize = () => {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      syncTopNavPill(now >= topNavAnimUntil);
    };
    if (typeof ResizeObserver === 'function') {
      const topNavRo = new ResizeObserver(handleTopNavResize);
      topNavRo.observe(topNav);
    } else {
      window.addEventListener('resize', handleTopNavResize);
    }
  }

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
    const roleShort = window.StoreDB.ROLE_META[staff.role]?.short || 'Owner';

    const brandNameEl = topbar.querySelector('#wp-sim-brand-name');
    if (brandNameEl) brandNameEl.textContent = db.settings.storeName || 'Looma Living';
    const logoEl = topbar.querySelector('.wp-sim__wp-logo');
    if (logoEl) logoEl.textContent = (db.settings.storeName || 'L').slice(0, 1);

    const verEl = topbar.querySelector('#wp-sim-live-ver');
    if (verEl) {
      verEl.textContent = db.settings.maintenance ? 'Maintenance' : `Live · ${dash.activeProductCount} active`;
    }

    const roleEl = topbar.querySelector('#wp-sim-role-text');
    if (roleEl) {
      roleEl.textContent = db.session.authenticated ? `${staff.name} · ${roleShort}` : 'Signed out';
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
        title: 'Reset all demo data?',
        body: 'This will restore all 10 products, 12 orders, 5 refund requests, 8 customers, 6 coupons, and the finance ledger to their initial state.',
        confirmLabel: 'Reset Data',
        danger: true,
      }, e.currentTarget);
      if (ok) {
        window.StoreDB.resetAll();
        window.KilnUI.toast.show({ type: 'success', title: 'Store demo data restored to initial state' });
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

  let accentState = { preset: 'indigo', hex: presets.indigo['--kiln-primary'] };

  function darkenHex(hex, ratio) {
    const num = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.round(((num >> 16) & 255) * (1 - ratio)));
    const g = Math.max(0, Math.round(((num >> 8) & 255) * (1 - ratio)));
    const b = Math.max(0, Math.round((num & 255) * (1 - ratio)));
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  }

  function hexToRgbTuple(hex) {
    const num = parseInt(hex.slice(1), 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  const DOCS_THEME_PROPS = [
    '--docs-primary',
    '--docs-primary-hover',
    '--docs-primary-active',
    '--docs-primary-soft',
    '--docs-primary-border',
  ];

  function applyThemeVars(vars, state) {
    const root = document.querySelector('.kiln-admin');
    if (!root) return false;
    document.getElementById('kiln-boot-accent')?.remove();
    if (state.preset === 'indigo') {
      document.documentElement.removeAttribute('data-kiln-accent');
      Object.keys(vars).forEach((k) => root.style.removeProperty(k));
      DOCS_THEME_PROPS.forEach((k) => document.body.style.removeProperty(k));
    } else {
      document.documentElement.setAttribute('data-kiln-accent', state.preset);
      Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
      document.body.style.setProperty('--docs-primary', vars['--kiln-primary']);
      document.body.style.setProperty('--docs-primary-hover', vars['--kiln-primary-hover']);
      document.body.style.setProperty('--docs-primary-active', vars['--kiln-primary-active']);
      document.body.style.setProperty('--docs-primary-soft', vars['--kiln-primary-soft']);
      document.body.style.setProperty('--docs-primary-border', vars['--kiln-primary-border']);
    }
    window.KilnUI?.syncTheme();
    accentState = state;
    document.querySelectorAll('[data-accent-preset]').forEach((b) => {
      const active = state.preset !== 'custom' && b.dataset.accentPreset === state.preset;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    document.dispatchEvent(new CustomEvent('kiln:docs-accent-change', { detail: { ...state } }));
    return true;
  }

  function applyAccent(key) {
    const preset = presets[key];
    if (!preset) return;
    if (!applyThemeVars(preset, { preset: key, hex: preset['--kiln-primary'] })) return;
    try {
      window.sessionStorage.setItem(ACCENT_KEY, key);
    } catch {
      // ignore storage errors
    }
  }

  function applyCustomAccent(rawHex) {
    const hex = String(rawHex || '').trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(hex)) return;
    const hover = darkenHex(hex, 0.14);
    const active = darkenHex(hex, 0.26);
    const [r, g, b] = hexToRgbTuple(hex);
    const vars = {
      '--kiln-primary': hex,
      '--kiln-primary-hover': hover,
      '--kiln-primary-active': active,
      '--kiln-primary-soft': `rgba(${r}, ${g}, ${b}, 0.09)`,
      '--kiln-primary-border': `rgba(${r}, ${g}, ${b}, 0.26)`,
      '--kiln-focus-color': hover,
      '--kiln-focus-ring': `0 0 0 3px rgba(${r}, ${g}, ${b}, 0.18)`,
    };
    if (!applyThemeVars(vars, { preset: 'custom', hex })) return;
    try {
      window.sessionStorage.setItem(ACCENT_KEY, hex);
    } catch {
      // ignore storage errors
    }
  }

  const accentPicker = topbar.querySelector('#docs-accent-picker');
  const accentTrigger = topbar.querySelector('#docs-accent-trigger');
  const accentPopover = topbar.querySelector('#docs-accent-popover');
  let accentOpen = false;
  let accentCloseTimer = 0;

  function setAccentOpen(open) {
    if (!accentPopover || !accentTrigger) return;
    const next = Boolean(open);
    if (next === accentOpen && (next ? !accentPopover.hidden : true)) return;
    accentOpen = next;
    window.clearTimeout(accentCloseTimer);
    accentCloseTimer = 0;
    accentTrigger.setAttribute('aria-expanded', String(next));
    if (next) {
      const wasHidden = accentPopover.hidden;
      accentPopover.hidden = false;
      if (!reducedMotion() && wasHidden) {
        void accentPopover.offsetWidth;
      }
      accentPopover.classList.add('is-open');
    } else {
      accentPopover.classList.remove('is-open');
      if (reducedMotion()) {
        accentPopover.hidden = true;
      } else {
        accentCloseTimer = window.setTimeout(() => {
          accentCloseTimer = 0;
          if (!accentOpen) accentPopover.hidden = true;
        }, 165);
      }
    }
  }

  accentTrigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    setAccentOpen(!accentOpen);
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-accent-preset]');
    if (btn) {
      applyAccent(btn.dataset.accentPreset);
      return;
    }
    if (accentOpen && !accentPicker?.contains(e.target)) {
      setAccentOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && accentOpen) {
      setAccentOpen(false);
      accentTrigger?.focus();
    }
  });
  document.querySelectorAll('[data-lang-switch]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href');
      if (!href || !location.hash) return;
      event.preventDefault();
      location.href = `${href.split('#')[0]}${location.hash}`;
    });
  });
  if (/^#[0-9a-f]{6}$/i.test(savedAccent)) {
    applyCustomAccent(savedAccent);
  } else if (presets[savedAccent] && savedAccent !== 'indigo') {
    applyAccent(savedAccent);
  }

  function setDrawerOpen(open) {
    sidebar.classList.toggle('is-open', open);
    if (open) sidebar.scrollTop = 0;
    backdrop.hidden = !open;
    backdrop.classList.toggle('is-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
  }

  menuBtn?.addEventListener('click', () => {
    setDrawerOpen(!sidebar.classList.contains('is-open'));
  });
  sidebar.querySelector('#docs-drawer-close')?.addEventListener('click', () => {
    setDrawerOpen(false);
    menuBtn?.focus();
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
            label: `${p.title} ($${p.price})`,
            groupLabel: 'Product',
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
            groupLabel: window.StoreDB.ORDER_STATUS[o.status]?.label || 'Order',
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
            groupLabel: 'Customer',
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
    const renderItem = (item) => {
      const docTarget = item.slug || item.target || '';
      return `
      <a class="wp-sim__search-item" href="${escHtml(item.href)}" ${docTarget && !isTemplate ? `data-search-doc="${escHtml(docTarget)}"` : ''}>
        <span>${escHtml(item.label)}</span><span class="wp-sim__search-cat">${escHtml(item.groupLabel)}</span>
      </a>`;
    };

    const sections = [];
    if (isTemplate) {
      if (liveEntityMatches.length) {
        sections.push({ title: 'Records', items: liveEntityMatches });
      }
      const suiteHits = rankMatches(suiteSearchItems, 6);
      if (suiteHits.length) {
        sections.push({ title: 'Store Modules', items: suiteHits });
      }
      const docHits = rankMatches(docSearchItems, 3);
      if (docHits.length) {
        sections.push({ title: 'Component Docs ↗', items: docHits });
      }
    } else {
      const docHits = rankMatches(docSearchItems, 8);
      if (docHits.length) {
        sections.push({ title: '', items: docHits });
      }
    }

    const emptyTitle = isTemplate ? 'No matching results' : tr('未找到匹配组件', 'No matching components');
    const emptyHints = isTemplate ? ['Aura', 'VIP', 'Coupon'] : (isZh ? ['按钮', '表格', '抽屉'] : ['Button', 'Table', 'Drawer']);
    const emptyHintLabel = tr('试试搜', 'Try');

    searchResults.innerHTML = sections.length
      ? sections.map((sec) => `${sec.title ? `<div class="wp-sim__search-group">${escHtml(sec.title)}</div>` : ''}${sec.items.map(renderItem).join('')}`).join('')
      : `<div class="wp-sim__search-empty"><div class="wp-sim__search-empty-title">${emptyTitle}</div><div class="wp-sim__search-empty-hints"><span class="wp-sim__search-empty-label">${emptyHintLabel}</span>${emptyHints.map((hint) => `<button type="button" class="wp-sim__search-chip" data-search-hint="${escHtml(hint)}">${escHtml(hint)}</button>`).join('')}</div></div>`;
    searchResults.hidden = false;
    navSearch.setAttribute('aria-expanded', 'true');
  }

  searchResults.addEventListener('click', (event) => {
    const hintBtn = event.target.closest('button[data-search-hint]');
    if (hintBtn) {
      event.preventDefault();
      event.stopPropagation();
      navSearch.value = hintBtn.dataset.searchHint || '';
      renderSearchResults();
      navSearch.focus();
      return;
    }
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
      menuBtn?.focus();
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

  let currentDocChannel = initChannel;
  let currentSidebarChannel = initSidebarChannel;

  window.KilnDocsShell = {
    isTemplate,
    isZh,
    rootPrefix,
    iconBase,
    navGroups: NAV_GROUPS,
    sidebar,
    topbar,
    groups,
    setDrawerOpen,
    applyHostMode,
    syncStoreChrome,
    applyAccent,
    applyCustomAccent,
    getAccentState: () => ({ ...accentState }),
    setDocNavigator(fn) {
      onNavigateDoc = fn;
    },
    getChannelForSlug,
    getChannelSlugs,
    setActiveDoc(slug) {
      const channel = !isTemplate ? getChannelForSlug(slug) : '';
      const sidebarChannel = channel || 'guide';
      const channelChanged = !isTemplate && channel !== currentDocChannel;
      const sidebarChannelChanged = !isTemplate && sidebarChannel !== currentSidebarChannel;
      currentDocChannel = channel;
      currentSidebarChannel = sidebarChannel;

      if (!isTemplate) {
        document.body.dataset.docChannel = channel;
        if (channel) document.documentElement.dataset.docChannel = channel;
        else delete document.documentElement.dataset.docChannel;
        document.querySelectorAll('[data-doc-channel]').forEach((el) => {
          if (el.classList.contains('kiln-wp-group')) return;
          const active = Boolean(channel) && el.dataset.docChannel === channel;
          el.classList.toggle('is-active', active);
          if (active) el.setAttribute('aria-current', 'true');
          else el.removeAttribute('aria-current');
        });
        if (channelChanged) {
          syncTopNavPill(false);
        } else if (!topNavHasMeasured) {
          syncTopNavPill(true);
        }
      }

      const navLinks = [...sidebar.querySelectorAll('.kiln-docs__nav-link[data-doc-link]')];
      let activeGroup = null;
      let activeLink = null;
      navLinks.forEach((link) => {
        const active = link.dataset.docLink === slug;
        link.classList.toggle('is-active', active);
        if (active) {
          link.setAttribute('aria-current', 'page');
          activeGroup = link.closest('.kiln-wp-group');
          activeLink = link;
        } else {
          link.removeAttribute('aria-current');
        }
      });

      groups.forEach((group) => {
        const isCurrent = group === activeGroup;
        group.classList.toggle('is-active', isCurrent);
        if (!isTemplate) {
          const shouldHide = group.dataset.docChannel !== sidebarChannel;
          group.hidden = shouldHide;
          if (!shouldHide && sidebarChannelChanged && !reducedMotion() && typeof group.animate === 'function') {
            group.getAnimations?.().forEach((a) => a.cancel());
            group.animate(
              [
                { opacity: 0, transform: 'translateY(4px)' },
                { opacity: 1, transform: 'translateY(0)' },
              ],
              { duration: 180, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
            );
          }
        }
      });

      const metaLinks = [...sidebar.querySelectorAll('.docs-sidebar-meta a[data-doc-link]')];
      metaLinks.forEach((link) => {
        const active = link.dataset.docLink === slug;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });

      if (activeLink && activeLink.getClientRects().length > 0) {
        activeLink.scrollIntoView?.({ block: 'nearest' });
      }
    },
  };
})();
