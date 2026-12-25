/* Kiln UI Homepage v5: Real Dashboard with Chart, Split Publish Workbench, Authentic WP Shell, Bento Live Previews */
(() => {
  const isReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const IS_ZH = /^zh/i.test(document.documentElement.lang || '');
  const ACCENT_KEY = 'kiln_accent_preset';

  const UI_TEXT = IS_ZH ? {
    themeSwitched: (label) => `主色已切换：${label}`,
    copied: '✓ 已复制',
    copyManual: '请手动选择文本复制',
    copiedAgentPrompt: '已复制 Agent 指令',
    copiedCliCmd: '已复制初始化命令',
    copiedToken: '已复制主色变量',
    previewTitle: (label) => `${label}为首页舞台演示项`,
    previewBody: '可切换上方「经营看板 / 商品发布 / WordPress 集成」体验实时交互。',
    portalTitle: '浮层门户已同步当前主色',
    portalBody: (label, primary) => `当前主题为「${label}」（${primary}），弹窗、抽屉与轻提示均自动继承主色变量。`,
    portalConfirm: '知道了',
    portalCancel: '关闭',
    orderTitle: (id) => `订单 ${id}`,
    orderDone: '已处理',
    orderMarkDone: '标记已处理',
    orderUpdated: '订单状态已更新',
    unnamedProduct: '未命名商品',
    noDesc: '暂无卖点描述',
    priceFmt: (n) => `¥${n.toFixed(2)}`,
    stockFmt: (n) => `库存 ${n} 件`,
    statusListed: '已上架',
    statusDraft: '草稿',
    freeShipTag: '全国包邮',
    dirtyWarn: '有未保存修改',
    statusSynced: '已同步',
    statusPublished: '已发布',
    toastPublished: '商品已发布',
    defaultTitle: '青瓷釉面办公马克杯',
    defaultDesc: '手工温润釉面，350ml 适配桌面手冲与茶饮',
    defaultPrice: '128',
    defaultTags: '手工粗陶,礼盒装',
    wpSaved: '插件设置已保存',
    wpResetTitle: '恢复默认设置？',
    wpResetBody: '将恢复当前面板的默认开关与日志保留天数。',
    wpResetConfirm: '恢复默认',
    wpResetDone: '已恢复默认设置',
    aiStageStep1: '正在解析业务数据与布局…',
    aiStageStep2: '正在校验组件与对比度…',
    aiStageTitle: 'AI 正在构建诊断视图',
    aiStreamThinking: '正在分析近期经营数据…',
    aiStreamChunks: [
      '**经营诊断建议**\n\n',
      '- 近 7 天成交额稳定上升，**晚间 20:00 至 22:00** 为下单高峰。\n',
      '- 3 款主力杯具库存低于安全线，建议优先补货并开启自动提醒。\n',
      '- 当前页面已通过 `audit-plugin.mjs` 静态检查，无越界样式。',
    ],
    aiStreamStatic: '<p><strong>经营诊断建议</strong></p><ul><li>近 7 天成交额稳定上升，<strong>晚间 20:00 至 22:00</strong> 为下单高峰。</li><li>3 款主力杯具库存低于安全线，建议优先补货并开启自动提醒。</li><li>当前页面已通过 <code>audit-plugin.mjs</code> 静态检查，无越界样式。</li></ul>',
  } : {
    themeSwitched: (label) => `Accent switched: ${label}`,
    copied: '✓ Copied',
    copyManual: 'Please copy the text manually',
    copiedAgentPrompt: 'Agent prompt copied',
    copiedCliCmd: 'CLI command copied',
    copiedToken: 'Primary token copied',
    previewTitle: (label) => `${label} is a preview item on the stage`,
    previewBody: 'Switch between Dashboard, Product Editor, and WordPress Admin above to try live controls.',
    portalTitle: 'Portal overlays synced to active accent',
    portalBody: (label, primary) => `Current theme is ${label} (${primary}). Modals, drawers, and toasts inherit these variables automatically.`,
    portalConfirm: 'Got it',
    portalCancel: 'Close',
    orderTitle: (id) => `Order ${id}`,
    orderDone: 'Processed',
    orderMarkDone: 'Mark processed',
    orderUpdated: 'Order status updated',
    unnamedProduct: 'Untitled product',
    noDesc: 'No highlights yet',
    priceFmt: (n) => `$${n.toFixed(2)}`,
    stockFmt: (n) => `${n} in stock`,
    statusListed: 'Active',
    statusDraft: 'Draft',
    freeShipTag: 'Free shipping',
    dirtyWarn: 'Unsaved changes',
    statusSynced: 'Synced',
    statusPublished: 'Published',
    toastPublished: 'Product published',
    defaultTitle: 'Celadon Glaze Desk Mug',
    defaultDesc: 'Hand-glazed stoneware, 350ml for pour-over coffee or loose-leaf tea',
    defaultPrice: '24',
    defaultTags: 'Stoneware,Gift Box',
    wpSaved: 'Plugin settings saved',
    wpResetTitle: 'Reset default settings?',
    wpResetBody: 'Restores the default toggles and log retention days for this screen.',
    wpResetConfirm: 'Reset defaults',
    wpResetDone: 'Defaults restored',
    aiStageStep1: 'Analyzing sales data and layout…',
    aiStageStep2: 'Checking components and contrast…',
    aiStageTitle: 'Building diagnostic view',
    aiStreamThinking: 'Analyzing recent store data…',
    aiStreamChunks: [
      '**Store summary**\n\n',
      '- Revenue climbed over the past 7 days, peaking between **8:00 PM and 10:00 PM**.\n',
      '- 3 core mug SKUs dropped below reorder levels. Restock soon and enable alerts.\n',
      '- This view passed `audit-plugin.mjs` with zero unexpected classes.',
    ],
    aiStreamStatic: '<p><strong>Store summary</strong></p><ul><li>Revenue climbed over the past 7 days, peaking between <strong>8:00 PM and 10:00 PM</strong>.</li><li>3 core mug SKUs dropped below reorder levels. Restock soon and enable alerts.</li><li>This view passed <code>audit-plugin.mjs</code> with zero unexpected classes.</li></ul>',
  };

  const PRESETS = {
    indigo: { label: IS_ZH ? '靛蓝' : 'Indigo', primary: '#3b5bdb', hover: '#2f4cc4', active: '#2640ab', soft: 'rgba(59, 91, 219, 0.08)', border: 'rgba(59, 91, 219, 0.24)', softPct: '8%', borderPct: '24%', focus: '#2640ab', ring: '0 0 0 3px rgba(59, 91, 219, 0.18)' },
    teal: { label: IS_ZH ? '墨青' : 'Teal', primary: '#087b78', hover: '#066360', active: '#054e4c', soft: 'rgba(8, 123, 120, 0.09)', border: 'rgba(8, 123, 120, 0.26)', softPct: '9%', borderPct: '26%', focus: '#066360', ring: '0 0 0 3px rgba(8, 123, 120, 0.18)' },
    amber: { label: IS_ZH ? '琥珀铜' : 'Amber', primary: '#b45309', hover: '#92400e', active: '#78350f', soft: 'rgba(180, 83, 9, 0.09)', border: 'rgba(180, 83, 9, 0.26)', softPct: '9%', borderPct: '26%', focus: '#92400e', ring: '0 0 0 3px rgba(180, 83, 9, 0.18)' },
    crimson: { label: IS_ZH ? '绯红' : 'Crimson', primary: '#be123c', hover: '#9f1239', active: '#881337', soft: 'rgba(190, 18, 60, 0.08)', border: 'rgba(190, 18, 60, 0.24)', softPct: '8%', borderPct: '24%', focus: '#9f1239', ring: '0 0 0 3px rgba(190, 18, 60, 0.18)' },
    wpblue: { label: IS_ZH ? '经典蓝' : 'WP Blue', primary: '#2271b1', hover: '#135e96', active: '#0a4b78', soft: 'rgba(34, 113, 177, 0.09)', border: 'rgba(34, 113, 177, 0.26)', softPct: '9%', borderPct: '26%', focus: '#135e96', ring: '0 0 0 3px rgba(34, 113, 177, 0.18)' },
    slate: { label: IS_ZH ? '石墨' : 'Slate', primary: '#1e293b', hover: '#0f172a', active: '#020617', soft: 'rgba(30, 41, 59, 0.08)', border: 'rgba(30, 41, 59, 0.22)', softPct: '8%', borderPct: '22%', focus: '#0f172a', ring: '0 0 0 3px rgba(30, 41, 59, 0.16)' },
  };

  const DASH_RANGES = IS_ZH ? {
    today: {
      sub: '今日实时汇总 · 岚物生活商城',
      gmv: '¥48,920',
      gmvDelta: '+14.2%',
      orders: '146',
      ordersDelta: '+9.6%',
      pending: '18',
      pendingDelta: '需处理',
      aov: '¥335',
      aovDelta: '+4.1%',
      chartTitle: '今日时段成交（单位：千元）',
      chartTotal: '合计 ¥48,920',
      labels: ['08时', '10时', '12时', '14时', '16时', '18时', '20时'],
      values: [3.12, 5.4, 8.2, 6.1, 6.8, 8.5, 10.8],
      wx: 68,
      ali: 32,
    },
    '7d': {
      sub: '近 7 天累计 · 岚物生活商城',
      gmv: '¥312,500',
      gmvDelta: '+18.5%',
      orders: '928',
      ordersDelta: '+12.4%',
      pending: '18',
      pendingDelta: '待发货',
      aov: '¥337',
      aovDelta: '+5.4%',
      chartTitle: '近 7 日成交趋势（单位：万元）',
      chartTotal: '合计 ¥312,500',
      labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      values: [3.45, 4.1, 3.8, 4.9, 5.3, 4.6, 5.1],
      wx: 71,
      ali: 29,
    },
    '30d': {
      sub: '近 30 天累计 · 岚物生活商城',
      gmv: '¥1,286,500',
      gmvDelta: '+22.1%',
      orders: '3,790',
      ordersDelta: '+16.8%',
      pending: '18',
      pendingDelta: '待发货',
      aov: '¥339',
      aovDelta: '+4.5%',
      chartTitle: '近 30 日分段成交（单位：万元）',
      chartTotal: '合计 ¥1,286,500',
      labels: ['1-4日', '5-8日', '9-12日', '13-16日', '17-20日', '21-24日', '25-30日'],
      values: [14.25, 16.8, 15.9, 19.4, 21.6, 18.8, 21.9],
      wx: 66,
      ali: 34,
    },
  } : {
    today: {
      sub: 'Live summary today · Looma Store',
      gmv: '$6,840',
      gmvDelta: '+14.2%',
      orders: '146',
      ordersDelta: '+9.6%',
      pending: '18',
      pendingDelta: 'Action needed',
      aov: '$46.85',
      aovDelta: '+4.1%',
      chartTitle: 'Hourly sales ($k)',
      chartTotal: 'Total $6,840',
      labels: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'],
      values: [0.44, 0.76, 1.15, 0.85, 0.95, 1.19, 1.5],
      wx: 68,
      ali: 32,
    },
    '7d': {
      sub: 'Last 7 days · Looma Store',
      gmv: '$43,800',
      gmvDelta: '+18.5%',
      orders: '928',
      ordersDelta: '+12.4%',
      pending: '18',
      pendingDelta: 'To ship',
      aov: '$47.20',
      aovDelta: '+5.4%',
      chartTitle: '7-day sales trend ($k)',
      chartTotal: 'Total $43,800',
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      values: [4.8, 5.7, 5.3, 6.9, 7.4, 6.5, 7.2],
      wx: 71,
      ali: 29,
    },
    '30d': {
      sub: 'Last 30 days · Looma Store',
      gmv: '$180,400',
      gmvDelta: '+22.1%',
      orders: '3,790',
      ordersDelta: '+16.8%',
      pending: '18',
      pendingDelta: 'To ship',
      aov: '$47.60',
      aovDelta: '+4.5%',
      chartTitle: '30-day sales trend ($k)',
      chartTotal: 'Total $180,400',
      labels: ['D1-4', 'D5-8', 'D9-12', 'D13-16', 'D17-20', 'D21-24', 'D25-30'],
      values: [20.1, 23.6, 22.4, 27.1, 30.2, 26.4, 30.6],
      wx: 66,
      ali: 34,
    },
  };

  const ORDERS = IS_ZH ? {
    'ORD-2048': {
      id: 'ORD-2048',
      buyer: '林知夏',
      item: '粗陶手冲壶套装',
      amount: '¥428.00',
      status: '待发货',
      statusClass: 'kiln-badge kiln-badge--warning',
      channel: '微信小程序',
      address: '上海市静安区愚园路 318 号',
      updated: '2026-12-25 09:12',
    },
    'ORD-2047': {
      id: 'ORD-2047',
      buyer: '周行简',
      item: '亚麻素色四件套',
      amount: '¥890.00',
      status: '已完成',
      statusClass: 'kiln-badge kiln-badge--success',
      channel: '网页商城',
      address: '杭州市西湖区天目山路 188 号',
      updated: '2026-12-25 08:40',
    },
    'ORD-2046': {
      id: 'ORD-2046',
      buyer: '陈明远',
      item: '胡桃木收纳托盘',
      amount: '¥265.00',
      status: '已揽收',
      statusClass: 'kiln-badge kiln-badge--info',
      channel: '会员直购',
      address: '深圳市南山区科技园南路 12 号',
      updated: '2026-12-24 19:26',
    },
  } : {
    'ORD-2048': {
      id: 'ORD-2048',
      buyer: 'Maya Lin',
      item: 'Stoneware pour-over set',
      amount: '$64.00',
      status: 'To ship',
      statusClass: 'kiln-badge kiln-badge--warning',
      channel: 'Online store',
      address: '318 Hayes St, San Francisco, CA',
      updated: '2026-12-25 09:12',
    },
    'ORD-2047': {
      id: 'ORD-2047',
      buyer: 'Noah Reed',
      item: 'Washed linen bedding set',
      amount: '$128.00',
      status: 'Completed',
      statusClass: 'kiln-badge kiln-badge--success',
      channel: 'Web checkout',
      address: '142 NW Flanders St, Portland, OR',
      updated: '2026-12-25 08:40',
    },
    'ORD-2046': {
      id: 'ORD-2046',
      buyer: 'Clara Brooks',
      item: 'Walnut desk tray',
      amount: '$39.00',
      status: 'In transit',
      statusClass: 'kiln-badge kiln-badge--info',
      channel: 'Member order',
      address: '88 Congress Ave, Austin, TX',
      updated: '2026-12-24 19:26',
    },
  };

  const VALID_SCENES = new Set(['dashboard', 'publish', 'wp']);

  let currentScene = 'dashboard';
  let currentPresetKey = 'indigo';
  let activeOrderId = null;
  let activeDemoStage = null;
  let demoStageTimers = [];
  let activeStream = null;
  let streamTimers = [];
  let userTriggeredAiCard = false;
  let updateParticleColor = null;
  let lockedStreamHeight = 0;

  function lockStreamBoxHeight() {
    const box = document.getElementById('home-stream-box');
    if (!box || box.childElementCount === 0) return;
    const h = Math.ceil(box.getBoundingClientRect().height);
    if (h > lockedStreamHeight) {
      lockedStreamHeight = h;
      box.style.minHeight = `${lockedStreamHeight}px`;
    }
  }

  function applyAccent(key, { notify = false } = {}) {
    const resolved = PRESETS[key] ? key : 'indigo';
    const preset = PRESETS[resolved];
    currentPresetKey = resolved;
    document.documentElement.setAttribute('data-home-accent', resolved);

    document.querySelectorAll('.kiln-admin').forEach((root) => {
      root.style.setProperty('--kiln-primary', preset.primary);
      root.style.setProperty('--kiln-primary-hover', preset.hover);
      root.style.setProperty('--kiln-primary-active', preset.active);
      root.style.setProperty('--kiln-primary-soft', preset.soft);
      root.style.setProperty('--kiln-primary-border', preset.border);
      root.style.setProperty('--kiln-focus-color', preset.focus);
      root.style.setProperty('--kiln-focus-ring', preset.ring);
    });
    window.KilnUI?.syncTheme?.();

    const setScale = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    setScale('home-primary-token', `--kiln-primary: ${preset.primary}`);
    setScale('home-scale-primary', preset.primary);
    setScale('home-scale-hover', preset.hover);
    setScale('home-scale-active', preset.active);
    setScale('home-scale-soft', preset.softPct);
    setScale('home-scale-border', preset.borderPct);
    updateParticleColor?.(preset.primary);

    document.querySelectorAll('[data-home-accent-btn]').forEach((btn) => {
      const active = btn.dataset.homeAccentBtn === resolved;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    try {
      window.sessionStorage.setItem(ACCENT_KEY, resolved);
    } catch {
      // ignore storage errors
    }

    if (notify) {
      window.KilnUI?.toast?.show({ id: 'home-theme', type: 'info', title: UI_TEXT.themeSwitched(preset.label) });
    }
  }

  function renderDashboardRange(rangeKey, { animate = false } = {}) {
    const d = DASH_RANGES[rangeKey] || DASH_RANGES.today;
    const set = (id, val, useCountUp = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (animate && useCountUp && typeof window.KilnUI?.countUp === 'function') {
        window.KilnUI.countUp(el, val);
      } else {
        el.textContent = val;
      }
    };
    set('dash-range-sub', d.sub);
    set('dash-gmv', d.gmv, true);
    set('dash-gmv-delta', d.gmvDelta);
    set('dash-orders', d.orders, true);
    set('dash-orders-delta', d.ordersDelta);
    set('dash-pending', d.pending, true);
    set('dash-pending-delta', d.pendingDelta);
    set('dash-aov', d.aov, true);
    set('dash-aov-delta', d.aovDelta);
    set('dash-chart-title', d.chartTitle);
    set('dash-chart-total', d.chartTotal);
    set('dash-wx-pct', `${d.wx}%`);
    set('dash-ali-pct', `${d.ali}%`);

    const wxBar = document.getElementById('dash-wx-bar');
    const aliBar = document.getElementById('dash-ali-bar');
    if (wxBar) wxBar.style.width = `${d.wx}%`;
    if (aliBar) aliBar.style.width = `${d.ali}%`;

    const chart = document.getElementById('dash-bar-chart');
    if (chart) {
      const maxVal = Math.max(...d.values, 1);
      chart.innerHTML = d.values.map((val, idx) => {
        const pct = Math.max(8, Math.round((val / maxVal) * 100));
        return `<div class="home-bar-col" title="${d.labels[idx]}：${val}"><div class="home-bar-track"><div class="home-bar-fill" style="--bar-h:${pct}%"></div></div><span class="home-bar-label">${d.labels[idx]}</span></div>`;
      }).join('');
    }
  }

  function showSceneImmediate(scene) {
    currentScene = VALID_SCENES.has(scene) ? scene : 'dashboard';
    const stageEl = document.getElementById('home-stage');
    if (stageEl) stageEl.classList.toggle('is-wp-shell', currentScene === 'wp');

    document.querySelectorAll('[data-stage-pane]').forEach((pane) => {
      pane.hidden = pane.dataset.stagePane !== currentScene;
    });
    document.querySelectorAll('[data-stage-scene]').forEach((btn) => {
      const active = btn.dataset.stageScene === currentScene;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function scrollStageIntoCenter() {
    const tabs = document.querySelector('.home-stage-tabs');
    const stage = document.getElementById('home-stage');
    if (!tabs || !stage) return;

    const navH = document.querySelector('.home-nav')?.getBoundingClientRect().height || 56;
    const tabsRect = tabs.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const availH = Math.max(200, vh - navH - 24);
    const blockTopDoc = tabsRect.top + window.scrollY;
    const blockBottomDoc = stageRect.bottom + window.scrollY;
    const blockHeight = blockBottomDoc - blockTopDoc;

    // Skip if already nicely framed in view
    if (blockHeight <= availH) {
      if (tabsRect.top >= navH + 8 && stageRect.bottom <= vh - 12) return;
    } else if (tabsRect.top >= navH + 8 && tabsRect.top <= navH + 90) {
      return;
    }

    const desiredY = blockHeight <= availH
      ? blockTopDoc - navH - Math.max(12, (availH - blockHeight) / 2)
      : blockTopDoc - navH - 20;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    const targetY = Math.max(0, Math.min(maxScroll, Math.round(desiredY)));

    if (Math.abs(targetY - window.scrollY) < 6) return;
    window.scrollTo({
      top: targetY,
      behavior: isReducedMotion() ? 'auto' : 'smooth',
    });
  }

  function switchScene(scene) {
    const target = VALID_SCENES.has(scene) ? scene : 'dashboard';
    if (target === currentScene) return;
    showSceneImmediate(target);
  }

  function cleanupAiDemoStage() {
    demoStageTimers.forEach((id) => window.clearTimeout(id));
    demoStageTimers = [];
    if (activeDemoStage) {
      activeDemoStage.destroy?.();
      activeDemoStage = null;
    }
    const demoBtn = document.getElementById('home-stage-demo');
    if (demoBtn) demoBtn.disabled = false;
  }

  function playAiStageDemo() {
    const host = document.getElementById('home-ai-demo-host');
    if (!host) return;
    lockStreamBoxHeight();
    cleanupAiDemoStage();
    clearStream();
    if (isReducedMotion() || typeof window.KilnUI?.aiStage?.mount !== 'function') {
      replayStream({ keepStage: true });
      return;
    }

    const demoBtn = document.getElementById('home-stage-demo');
    if (demoBtn) demoBtn.disabled = true;

    const ctrl = window.KilnUI.aiStage.mount(host, {
      theme: 'light',
      palette: 'aurora',
      step: UI_TEXT.aiStageStep1,
      title: UI_TEXT.aiStageTitle,
      elapsed: false,
    });
    if (!ctrl) {
      if (demoBtn) demoBtn.disabled = false;
      return;
    }
    activeDemoStage = ctrl;
    demoStageTimers.push(window.setTimeout(() => {
      if (activeDemoStage === ctrl) ctrl.setStep?.(UI_TEXT.aiStageStep2);
    }, 750));
    demoStageTimers.push(window.setTimeout(() => {
      if (activeDemoStage !== ctrl) return;
      ctrl.reveal(() => replayStream({ keepStage: true, skipThinking: true }));
      demoStageTimers.push(window.setTimeout(() => {
        if (activeDemoStage === ctrl) {
          activeDemoStage = null;
          if (demoBtn) demoBtn.disabled = false;
        }
      }, 1050));
    }, 1550));
  }

  async function copyTextWithFeedback(text, btn, successMessage) {
    if (!text) return;
    try {
      let ok = false;
      if (typeof window.KilnUI?.copy === 'function') {
        ok = Boolean(await window.KilnUI.copy(text, { successMessage }));
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        window.KilnUI?.toast?.show({ type: 'success', title: successMessage });
        ok = true;
      }
      if (!ok) return;
      if (btn) {
        const label = btn.querySelector('span') || btn;
        const prev = btn.dataset.origLabel || label.textContent;
        btn.dataset.origLabel = prev;
        if (!btn.dataset.origMinW && !btn.classList.contains('home-cmd-box__btn') && !btn.classList.contains('home-token-copy__btn')) {
          const rectW = Math.ceil(btn.getBoundingClientRect().width);
          if (rectW > 0) {
            btn.dataset.origMinW = String(rectW);
            btn.style.minWidth = `${rectW}px`;
          }
        }
        label.textContent = UI_TEXT.copied;
        window.clearTimeout(Number(btn.dataset.copyTimer || 0));
        btn.dataset.copyTimer = String(window.setTimeout(() => {
          label.textContent = prev;
          if (btn.dataset.origMinW) {
            btn.style.minWidth = '';
            delete btn.dataset.origMinW;
          }
        }, 2000));
      }
    } catch {
      window.KilnUI?.toast?.show({ type: 'warning', title: UI_TEXT.copyManual });
    }
  }

  function clearStream() {
    streamTimers.forEach((id) => window.clearTimeout(id));
    streamTimers = [];
    if (activeStream) {
      activeStream.destroy?.();
      activeStream = null;
    }
    const replayBtn = document.getElementById('home-stream-replay');
    if (replayBtn) replayBtn.disabled = false;
  }

  function replayStream({ keepStage = false, skipThinking = false } = {}) {
    const box = document.getElementById('home-stream-box');
    if (!box) return;
    if (!keepStage) cleanupAiDemoStage();
    lockStreamBoxHeight();
    clearStream();

    const chunks = UI_TEXT.aiStreamChunks;

    if (isReducedMotion() || typeof window.KilnUI?.aiStream !== 'function') {
      box.innerHTML = UI_TEXT.aiStreamStatic;
      return;
    }

    const replayBtn = document.getElementById('home-stream-replay');
    if (replayBtn) replayBtn.disabled = true;

    box.replaceChildren();
    activeStream = window.KilnUI.aiStream(box, {
      thinking: skipThinking ? undefined : UI_TEXT.aiStreamThinking,
      onComplete: () => {
        if (replayBtn) replayBtn.disabled = false;
      },
    });

    let delay = skipThinking ? 80 : 420;
    chunks.forEach((chunk) => {
      streamTimers.push(window.setTimeout(() => {
        activeStream?.push(chunk);
      }, delay));
      delay += 320;
    });
    streamTimers.push(window.setTimeout(() => {
      activeStream?.end();
    }, delay + 120));
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.KilnUI?.init?.(document);

    // Restore saved accent
    let savedAccent = 'indigo';
    try {
      savedAccent = window.sessionStorage.getItem(ACCENT_KEY) || 'indigo';
    } catch {
      savedAccent = 'indigo';
    }
    applyAccent(savedAccent);
    renderDashboardRange('today');
    showSceneImmediate('dashboard');

    // Preserve URL hash when switching language
    document.querySelectorAll('[data-lang-switch]').forEach((link) => {
      link.addEventListener('click', (event) => {
        const href = link.getAttribute('href');
        if (!href || !location.hash) return;
        event.preventDefault();
        location.href = `${href.split('#')[0]}${location.hash}`;
      });
    });

    // Theme pills in Bento panel
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-home-accent-btn]');
      if (!btn) return;
      applyAccent(btn.dataset.homeAccentBtn, { notify: true });
    });

    // Scene switching
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-stage-scene]');
      if (!btn) return;
      event.preventDefault();
      scrollStageIntoCenter();
      switchScene(btn.dataset.stageScene);
    });

    // Non-scene sidebar/action preview items in homepage stage
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-stage-preview]');
      if (!btn) return;
      event.preventDefault();
      const label = btn.dataset.stagePreview || (IS_ZH ? '该模块' : 'This module');
      window.KilnUI?.toast?.show({
        type: 'info',
        title: UI_TEXT.previewTitle(label),
        body: UI_TEXT.previewBody,
      });
    });

    // Dashboard range switch
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-dash-range]');
      if (!btn) return;
      document.querySelectorAll('[data-dash-range]').forEach((item) => {
        const active = item === btn;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      renderDashboardRange(btn.dataset.dashRange, { animate: true });
    });

    // Copy buttons with 2s check feedback
    document.getElementById('home-hero-copy')?.addEventListener('click', (e) => {
      const text = document.getElementById('home-ai-prompt')?.textContent?.trim() || '';
      copyTextWithFeedback(text, e.currentTarget, UI_TEXT.copiedAgentPrompt);
    });
    document.getElementById('home-copy-prompt')?.addEventListener('click', (e) => {
      const text = document.getElementById('home-ai-prompt')?.textContent?.trim() || '';
      copyTextWithFeedback(text, e.currentTarget, UI_TEXT.copiedAgentPrompt);
    });
    document.getElementById('home-copy-cli')?.addEventListener('click', (e) => {
      const text = document.getElementById('home-cli-cmd')?.textContent?.trim() || '';
      copyTextWithFeedback(text, e.currentTarget, UI_TEXT.copiedCliCmd);
    });
    document.getElementById('home-copy-token')?.addEventListener('click', (e) => {
      const text = document.getElementById('home-primary-token')?.textContent?.trim() || '';
      copyTextWithFeedback(text ? `${text};` : '', e.currentTarget, UI_TEXT.copiedToken);
    });

    // Real portal theme sync preview modal
    document.getElementById('home-preview-portal')?.addEventListener('click', async (event) => {
      const preset = PRESETS[currentPresetKey] || PRESETS.indigo;
      if (typeof window.KilnUI?.confirm !== 'function') return;
      await window.KilnUI.confirm({
        title: UI_TEXT.portalTitle,
        body: UI_TEXT.portalBody(preset.label, preset.primary),
        confirmLabel: UI_TEXT.portalConfirm,
        cancelLabel: UI_TEXT.portalCancel,
      }, event.currentTarget);
    });

    // Real order drawer
    const shipBtn = document.getElementById('drawer-order-ship');
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-open-order]');
      if (!trigger) return;
      const order = ORDERS[trigger.dataset.openOrder];
      if (!order) return;
      activeOrderId = order.id;
      const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      set('drawer-order-title', UI_TEXT.orderTitle(order.id));
      set('drawer-order-desc', `${order.channel} · ${order.updated}`);
      set('drawer-order-buyer', order.buyer);
      set('drawer-order-item', order.item);
      set('drawer-order-amount', order.amount);
      set('drawer-order-address', order.address);
      const badge = document.getElementById('drawer-order-status');
      if (badge) {
        badge.textContent = order.status;
        badge.className = order.statusClass;
      }
      const done = order.status === '已完成' || order.status === '已处理' || order.status === 'Completed' || order.status === 'Processed';
      if (shipBtn) {
        shipBtn.disabled = done;
        shipBtn.textContent = done ? UI_TEXT.orderDone : UI_TEXT.orderMarkDone;
      }
      window.KilnUI?.drawer?.open?.('home-order-drawer', trigger);
    });

    shipBtn?.addEventListener('click', () => {
      const order = activeOrderId ? ORDERS[activeOrderId] : null;
      if (order && order.status !== '已完成' && order.status !== '已处理' && order.status !== 'Completed' && order.status !== 'Processed') {
        order.status = UI_TEXT.orderDone;
        order.statusClass = 'kiln-badge kiln-badge--success';
        const rowBadge = document.querySelector(`[data-order-row="${order.id}"] .kiln-badge`);
        if (rowBadge) {
          rowBadge.textContent = order.status;
          rowBadge.className = order.statusClass;
        }
        const drawerBadge = document.getElementById('drawer-order-status');
        if (drawerBadge) {
          drawerBadge.textContent = order.status;
          drawerBadge.className = order.statusClass;
        }
        shipBtn.disabled = true;
        shipBtn.textContent = UI_TEXT.orderDone;
      }
      window.KilnUI?.drawer?.close?.();
      window.KilnUI?.toast?.show({ type: 'success', title: UI_TEXT.orderUpdated });
    });

    // Scene 2: Split Publish Workbench live bindings
    const pubPane = document.querySelector('[data-stage-pane="publish"]');
    const pubTitle = document.getElementById('wb-pub-title');
    const pubDesc = document.getElementById('wb-pub-desc');
    const pubPrice = document.getElementById('wb-pub-price');
    const pubStock = document.getElementById('wb-pub-stock');
    const pubListed = document.getElementById('wb-pub-listed');
    const pubFreeShip = document.getElementById('wb-pub-freeship');
    const pubTagsHost = document.getElementById('wb-pub-tags');
    const pubTitleAi = document.getElementById('wb-pub-title-ai');
    const pubDescAi = document.getElementById('wb-pub-desc-ai');
    const getPubTagVal = () => pubTagsHost?.querySelector('[data-kiln-tag-value]');
    const pubDirty = document.getElementById('wb-pub-dirty');
    const aiFieldTimers = new Map();
    let lastTagSnapshot = getPubTagVal()?.value || '';

    function setPubStatus(label, tone = '') {
      if (!pubDirty) return;
      pubDirty.textContent = label;
      pubDirty.className = tone ? `kiln-badge kiln-badge--${tone}` : 'kiln-badge';
    }

    function flashPreviewNode(id) {
      const node = document.getElementById(id);
      if (!node || isReducedMotion()) return;
      node.classList.remove('kiln-ai-flash');
      void node.offsetWidth;
      node.classList.add('kiln-ai-flash');
      node.addEventListener('animationend', () => node.classList.remove('kiln-ai-flash'), { once: true });
    }

    function syncPublishPreview({ markDirty = false } = {}) {
      const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      set('wb-prev-name', pubTitle?.value.trim() || UI_TEXT.unnamedProduct);
      set('wb-prev-desc', pubDesc?.value.trim() || UI_TEXT.noDesc);
      const price = Number(pubPrice?.value);
      set('wb-prev-price', Number.isFinite(price) && price >= 0 ? UI_TEXT.priceFmt(price) : UI_TEXT.priceFmt(0));
      const stock = Number(pubStock?.value);
      set('wb-prev-stock', Number.isFinite(stock) && stock >= 0 ? UI_TEXT.stockFmt(stock) : UI_TEXT.stockFmt(0));

      const statusEl = document.getElementById('wb-prev-status');
      if (statusEl && pubListed) {
        statusEl.textContent = pubListed.checked ? UI_TEXT.statusListed : UI_TEXT.statusDraft;
        statusEl.className = pubListed.checked ? 'kiln-badge kiln-badge--success' : 'kiln-badge';
      }

      const tagsWrap = document.getElementById('wb-prev-tags');
      if (tagsWrap) {
        const raw = (getPubTagVal()?.value || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 5);
        const nodes = raw.map((tagText) => {
          const span = document.createElement('span');
          span.className = 'kiln-badge';
          span.textContent = tagText;
          return span;
        });
        if (pubFreeShip?.checked) {
          const ship = document.createElement('span');
          ship.className = 'kiln-badge kiln-badge--info';
          ship.textContent = UI_TEXT.freeShipTag;
          nodes.push(ship);
        }
        tagsWrap.replaceChildren(...nodes);
      }

      if (markDirty) setPubStatus(UI_TEXT.dirtyWarn, 'warning');
    }

    [pubTitle, pubDesc, pubPrice, pubStock].forEach((el) => {
      el?.addEventListener('input', () => syncPublishPreview({ markDirty: true }));
      el?.addEventListener('change', () => syncPublishPreview({ markDirty: true }));
    });
    [pubListed, pubFreeShip].forEach((el) => {
      el?.addEventListener('change', () => syncPublishPreview({ markDirty: true }));
    });

    // Listen for KilnUI tag input mutations only when value truly changes
    const handleTagMutation = () => {
      const nextVal = getPubTagVal()?.value || '';
      if (nextVal === lastTagSnapshot) return;
      lastTagSnapshot = nextVal;
      syncPublishPreview({ markDirty: true });
    };
    pubTagsHost?.addEventListener('kiln:tags-change', handleTagMutation);
    pubTagsHost?.addEventListener('kiln:change', handleTagMutation);

    pubPane?.addEventListener('click', (e) => {
      if (e.target.closest('.kiln-number__btn')) {
        window.setTimeout(() => syncPublishPreview({ markDirty: true }), 0);
      }
    });

    // Latest Kiln UI native AI field lifecycle: shimmer sweep + breathing sparkles + flash glow + built-in undo
    const AI_FIELD_RESULTS = IS_ZH ? {
      'polish-title': {
        text: '青瓷温润釉面办公马克杯 · 350ml',
        previewId: 'wb-prev-name',
        toast: '已完成标题润色',
      },
      highlight: {
        text: '1280℃ 景德镇青瓷釉面，温润易洁不挂茶渍，350ml 桌边手冲刚刚好',
        previewId: 'wb-prev-desc',
        toast: '已提炼核心卖点',
      },
      shorten: {
        text: '手工青瓷温润釉面 · 350ml 桌面办公马克杯',
        previewId: 'wb-prev-desc',
        toast: '已精简卖点文案',
      },
    } : {
      'polish-title': {
        text: 'Celadon Glaze Desk Mug · 350ml',
        previewId: 'wb-prev-name',
        toast: 'Title updated',
      },
      highlight: {
        text: 'Kiln-fired celadon glaze resists tea stains; 350ml fits daily pour-over coffee',
        previewId: 'wb-prev-desc',
        toast: 'Highlights extracted',
      },
      shorten: {
        text: 'Hand-glazed celadon mug · 350ml stoneware',
        previewId: 'wb-prev-desc',
        toast: 'Copy shortened',
      },
    };

    pubPane?.addEventListener('kiln:ai-trigger', (event) => {
      const { field, action } = event.detail || {};
      if (!field) return;
      const spec = AI_FIELD_RESULTS[action] || (field === pubTitleAi ? AI_FIELD_RESULTS['polish-title'] : AI_FIELD_RESULTS.highlight);
      const prevTimer = aiFieldTimers.get(field);
      if (prevTimer) window.clearTimeout(prevTimer);

      window.KilnUI?.aiField?.setLoading?.(field, true);
      const delay = isReducedMotion() ? 0 : 720;
      const timerId = window.setTimeout(() => {
        aiFieldTimers.delete(field);
        window.KilnUI?.aiField?.setLoading?.(field, false);
        window.KilnUI?.aiField?.applyResult?.(field, spec.text);
        flashPreviewNode(spec.previewId);
        window.KilnUI?.toast?.show({ type: 'info', title: spec.toast });
      }, delay);
      aiFieldTimers.set(field, timerId);
    });

    document.getElementById('wb-pub-reset')?.addEventListener('click', () => {
      aiFieldTimers.forEach((timerId) => window.clearTimeout(timerId));
      aiFieldTimers.clear();
      [pubTitleAi, pubDescAi].forEach((field) => {
        if (!field) return;
        window.KilnUI?.aiField?.setLoading?.(field, false);
        field.classList.remove('has-undo');
        const undoBtn = field.querySelector('[data-kiln-ai-undo]');
        if (undoBtn) undoBtn.hidden = true;
      });
      if (pubTitle) pubTitle.value = UI_TEXT.defaultTitle;
      if (pubDesc) pubDesc.value = UI_TEXT.defaultDesc;
      if (pubPrice) pubPrice.value = UI_TEXT.defaultPrice;
      if (pubStock) {
        pubStock.value = '46';
        pubStock.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (pubListed) pubListed.checked = true;
      if (pubFreeShip) pubFreeShip.checked = true;
      if (pubTagsHost) {
        const tagInput = getPubTagVal();
        if (tagInput) tagInput.value = UI_TEXT.defaultTags;
        const tagList = pubTagsHost.querySelector('.kiln-tag-input__list');
        if (tagList) tagList.replaceChildren();
        const tagEntry = pubTagsHost.querySelector('.kiln-tag-input__entry');
        if (tagEntry) tagEntry.value = '';
        window.KilnUI?.destroy?.(pubTagsHost);
        window.KilnUI?.init?.(pubTagsHost);
        lastTagSnapshot = UI_TEXT.defaultTags;
      }
      syncPublishPreview({ markDirty: false });
      setPubStatus(UI_TEXT.statusSynced);
    });

    document.getElementById('wb-pub-save')?.addEventListener('click', () => {
      setPubStatus(UI_TEXT.statusPublished, 'success');
      window.KilnUI?.toast?.show({ type: 'success', title: UI_TEXT.toastPublished });
    });

    // Scene 3: WP plugin settings
    document.getElementById('wb-wp-save')?.addEventListener('click', () => {
      window.KilnUI?.toast?.show({ type: 'success', title: UI_TEXT.wpSaved });
    });

    document.getElementById('wb-wp-reset')?.addEventListener('click', async (event) => {
      if (typeof window.KilnUI?.confirm !== 'function') return;
      const ok = await window.KilnUI.confirm({
        title: UI_TEXT.wpResetTitle,
        body: UI_TEXT.wpResetBody,
        confirmLabel: UI_TEXT.wpResetConfirm,
        danger: true,
      }, event.currentTarget);
      if (ok) {
        const wpDays = document.getElementById('wp-log-days');
        if (wpDays) {
          wpDays.value = '30';
          wpDays.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const wpAutoSync = document.getElementById('wp-auto-sync');
        if (wpAutoSync) wpAutoSync.checked = true;
        const wpSyncTheme = document.getElementById('wp-sync-theme');
        if (wpSyncTheme) wpSyncTheme.checked = true;
        const wpSecret = document.getElementById('wp-secret-key');
        if (wpSecret) {
          wpSecret.value = 'whsec_9a8f4c12e7b3091d5a';
          wpSecret.type = 'password';
          const toggle = wpSecret.closest('.kiln-secret')?.querySelector('[data-kiln-secret-toggle]');
          if (toggle?.hasAttribute('aria-pressed')) {
            toggle.setAttribute('aria-pressed', 'false');
          }
        }
        window.KilnUI?.toast?.show({ type: 'info', title: UI_TEXT.wpResetDone });
      }
    });

    // Bento live AI Stream replay & on-demand aurora build stage demo
    document.getElementById('home-stream-replay')?.addEventListener('click', () => {
      userTriggeredAiCard = true;
      replayStream();
    });
    document.getElementById('home-stage-demo')?.addEventListener('click', () => {
      userTriggeredAiCard = true;
      playAiStageDemo();
    });

    // Elevated topbar on scroll
    const navEl = document.querySelector('.home-nav');
    const syncNavScroll = () => {
      if (!navEl) return;
      navEl.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    syncNavScroll();
    window.addEventListener('scroll', syncNavScroll, { passive: true });

    let lastWinWidth = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth === lastWinWidth) return;
      lastWinWidth = window.innerWidth;
      if (!activeDemoStage && !activeStream?.isStreaming?.()) {
        const box = document.getElementById('home-stream-box');
        if (box) box.style.minHeight = '';
        lockedStreamHeight = 0;
      }
    }, { passive: true });

    // Subtle theme-synced pixel-dust canvas behind closing section
    const initClosingParticles = () => {
      const canvas = document.getElementById('home-closing-particles');
      const section = canvas?.closest('.home-closing');
      if (!canvas || !section || !canvas.getContext) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const hexToRgb = (hex) => {
        const clean = String(hex || '#3b5bdb').replace('#', '');
        const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      };

      let rgb = hexToRgb((PRESETS[currentPresetKey] || PRESETS.indigo).primary);
      let width = 0;
      let height = 0;
      let inView = false;
      let rafId = 0;

      const COUNT = 54;
      const dots = Array.from({ length: COUNT }, (_, i) => {
        // Seeded pseudo-random centered spread (cluster near heading, fade outward)
        const angle = (i * 2.39996) % (Math.PI * 2);
        const radius = Math.pow(((i * 37 + 13) % 100) / 100, 0.72);
        return {
          bx: 0.5 + Math.cos(angle) * radius * 0.36,
          by: 0.46 + Math.sin(angle) * radius * 0.38,
          size: 2.5 + ((i * 19) % 16) / 10,
          alpha: 0.14 + ((i * 29) % 20) / 100,
          speed: 0.32 + ((i * 11) % 14) / 40,
          phase: i * 0.9,
          driftX: 6 + (i % 7) * 2.2,
          driftY: 5 + (i % 5) * 2.4,
        };
      });

      const resize = () => {
        const rect = section.getBoundingClientRect();
        width = Math.max(1, Math.round(rect.width));
        height = Math.max(1, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const drawFrame = (t) => {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < dots.length; i += 1) {
          const d = dots[i];
          const x = d.bx * width + Math.sin(t * d.speed + d.phase) * d.driftX;
          const y = d.by * height + Math.cos(t * d.speed * 0.85 + d.phase) * d.driftY;
          const pulse = 0.75 + 0.25 * Math.sin(t * 0.9 + d.phase);
          ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(d.alpha * pulse).toFixed(3)})`;
          ctx.fillRect(Math.round(x), Math.round(y), d.size, d.size);
        }
      };

      const stop = () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      const tick = (now) => {
        if (!inView || document.hidden) {
          rafId = 0;
          return;
        }
        drawFrame(now * 0.001);
        rafId = window.requestAnimationFrame(tick);
      };

      const start = () => {
        if (isReducedMotion()) {
          drawFrame(0);
          return;
        }
        if (!rafId && inView && !document.hidden) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      updateParticleColor = (hex) => {
        rgb = hexToRgb(hex);
        drawFrame(performance.now() * 0.001);
      };

      resize();
      drawFrame(0);
      window.addEventListener('resize', () => {
        resize();
        drawFrame(performance.now() * 0.001);
      }, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else start();
      });

      if (typeof IntersectionObserver === 'function') {
        const pObs = new IntersectionObserver((entries) => {
          inView = Boolean(entries[0]?.isIntersecting);
          if (inView) start();
          else stop();
        }, { threshold: 0.05 });
        pObs.observe(section);
      } else {
        inView = true;
        start();
      }
    };
    initClosingParticles();

    // Progressive scroll reveal + Card 1 auto-aurora + Card 3 staggered checkmarks
    if (!isReducedMotion() && typeof IntersectionObserver === 'function') {
      document.documentElement.classList.add('home-motion');

      const revealTargets = [...document.querySelectorAll('[data-home-reveal]')];
      const revealObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          revealObs.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      revealTargets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.96) el.classList.add('is-in');
        else revealObs.observe(el);
      });

      const auditSlice = document.getElementById('home-audit-slice');
      if (auditSlice) {
        const auditObs = new IntersectionObserver((entries) => {
          if (!entries[0]?.isIntersecting) return;
          auditSlice.classList.add('is-audit-in');
          auditObs.unobserve(auditSlice);
        }, { threshold: 0.3 });
        auditObs.observe(auditSlice);
      }

      const aiHost = document.getElementById('home-ai-demo-host');
      if (aiHost) {
        const aiObs = new IntersectionObserver((entries) => {
          if (!entries[0]?.isIntersecting) return;
          aiObs.unobserve(aiHost);
          if (!userTriggeredAiCard && !activeDemoStage) {
            playAiStageDemo();
          }
        }, { threshold: 0.45 });
        aiObs.observe(aiHost);
      }
    }
  });
})();
