/* Kiln UI Homepage v4: Minimal porcelain product stage, real Drawer, subtle KilnUI.aiStage reveal, silent theme sync */
(() => {
  const RM = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const ACCENT_KEY = 'kiln_accent_preset';

  const PRESETS = {
    indigo: { primary: '#3b5bdb', hover: '#2f4cc4', active: '#2640ab', soft: 'rgba(59, 91, 219, 0.08)', border: 'rgba(59, 91, 219, 0.24)', focus: '#2640ab', ring: '0 0 0 3px rgba(59, 91, 219, 0.18)' },
    teal: { primary: '#087b78', hover: '#066360', active: '#054e4c', soft: 'rgba(8, 123, 120, 0.09)', border: 'rgba(8, 123, 120, 0.26)', focus: '#066360', ring: '0 0 0 3px rgba(8, 123, 120, 0.18)' },
    amber: { primary: '#b45309', hover: '#92400e', active: '#78350f', soft: 'rgba(180, 83, 9, 0.09)', border: 'rgba(180, 83, 9, 0.26)', focus: '#92400e', ring: '0 0 0 3px rgba(180, 83, 9, 0.18)' },
    crimson: { primary: '#be123c', hover: '#9f1239', active: '#881337', soft: 'rgba(190, 18, 60, 0.08)', border: 'rgba(190, 18, 60, 0.24)', focus: '#9f1239', ring: '0 0 0 3px rgba(190, 18, 60, 0.18)' },
    wpblue: { primary: '#2271b1', hover: '#135e96', active: '#0a4b78', soft: 'rgba(34, 113, 177, 0.09)', border: 'rgba(34, 113, 177, 0.26)', focus: '#135e96', ring: '0 0 0 3px rgba(34, 113, 177, 0.18)' },
    slate: { primary: '#1e293b', hover: '#0f172a', active: '#0c121e', soft: 'rgba(30, 41, 59, 0.08)', border: 'rgba(30, 41, 59, 0.22)', focus: '#0f172a', ring: '0 0 0 3px rgba(30, 41, 59, 0.16)' },
  };

  const ORDERS = {
    'ORD-2048': {
      id: 'ORD-2048',
      buyer: '林知夏',
      item: '手工粗陶手冲壶套装',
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
      item: '胡桃木桌面收纳托盘',
      amount: '¥265.00',
      status: '已揽收',
      statusClass: 'kiln-badge kiln-badge--info',
      channel: '会员直购',
      address: '深圳市南山区科技园南路 12 号',
      updated: '2026-12-24 19:26',
    },
  };

  const SCENE_META = {
    dashboard: { step: '经营看板', title: '正在切换至经营看板' },
    publish: { step: '商品发布', title: '正在切换至商品发布' },
    wp: { step: 'WordPress 插件', title: '正在切换至插件设置' },
  };

  let currentScene = 'dashboard';
  let activeStage = null;
  let stageTimer = 0;

  function applySavedAccent() {
    let key = 'indigo';
    try {
      key = window.sessionStorage.getItem(ACCENT_KEY) || 'indigo';
    } catch {
      key = 'indigo';
    }
    const resolved = PRESETS[key] ? key : 'indigo';
    const preset = PRESETS[resolved];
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
  }

  async function copyPrompt() {
    const text = document.getElementById('home-ai-prompt')?.textContent?.trim() || '';
    if (!text) return;
    try {
      if (typeof window.KilnUI?.copy === 'function') {
        await window.KilnUI.copy(text, { message: '已复制 Agent 指令' });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        window.KilnUI?.toast?.show({ type: 'success', title: '已复制 Agent 指令' });
      }
    } catch {
      window.KilnUI?.toast?.show({ type: 'warning', title: '请手动选择文本复制' });
    }
  }

  function showSceneImmediate(scene) {
    currentScene = SCENE_META[scene] ? scene : 'dashboard';
    document.querySelectorAll('[data-stage-pane]').forEach((pane) => {
      pane.hidden = pane.dataset.stagePane !== currentScene;
    });
    document.querySelectorAll('[data-stage-scene]').forEach((btn) => {
      const active = btn.dataset.stageScene === currentScene;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function cleanupStage() {
    if (stageTimer) {
      window.clearTimeout(stageTimer);
      stageTimer = 0;
    }
    if (activeStage) {
      activeStage.destroy?.();
      activeStage = null;
    }
  }

  function switchScene(scene) {
    const target = SCENE_META[scene] ? scene : 'dashboard';
    if (target === currentScene && !activeStage) return;
    const viewport = document.getElementById('home-stage');
    cleanupStage();

    document.querySelectorAll('[data-stage-scene]').forEach((btn) => {
      const active = btn.dataset.stageScene === target;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (RM || !viewport || typeof window.KilnUI?.aiStage?.mount !== 'function') {
      showSceneImmediate(target);
      return;
    }

    const meta = SCENE_META[target];
    try {
      const ctrl = window.KilnUI.aiStage.mount(viewport, {
        theme: 'light',
        palette: 'brand',
        stepLabel: meta.step,
        title: meta.title,
        showElapsed: false,
      });
      activeStage = ctrl;
      stageTimer = window.setTimeout(() => {
        stageTimer = 0;
        if (activeStage !== ctrl) return;
        ctrl.reveal(() => showSceneImmediate(target));
        window.setTimeout(() => {
          if (activeStage === ctrl) activeStage = null;
        }, 1050);
      }, 200);
    } catch {
      showSceneImmediate(target);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.KilnUI?.init?.(document);
    applySavedAccent();
    showSceneImmediate('dashboard');

    // Scene switching (bare tabs & stage sidebar)
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-stage-scene]');
      if (!btn) return;
      switchScene(btn.dataset.stageScene);
    });

    // Copy Agent instruction (hero & protocol section)
    document.getElementById('home-hero-copy')?.addEventListener('click', copyPrompt);
    document.getElementById('home-copy-prompt')?.addEventListener('click', copyPrompt);

    // Real order drawer
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-open-order]');
      if (!trigger) return;
      const order = ORDERS[trigger.dataset.openOrder];
      if (!order) return;
      const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      set('drawer-order-title', `订单 ${order.id}`);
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
      window.KilnUI?.drawer?.open?.('home-order-drawer', trigger);
    });

    document.getElementById('drawer-order-ship')?.addEventListener('click', () => {
      window.KilnUI?.drawer?.close?.();
      window.KilnUI?.toast?.show({ type: 'success', title: '状态已更新' });
    });

    // Scene 2: live publish preview
    const pubTitle = document.getElementById('wb-pub-title');
    const pubPrice = document.getElementById('wb-pub-price');
    const pubListed = document.getElementById('wb-pub-listed');
    const pubFreeShip = document.getElementById('wb-pub-freeship');
    const prevName = document.getElementById('wb-prev-name');
    const prevPrice = document.getElementById('wb-prev-price');
    const prevStatus = document.getElementById('wb-prev-status');
    const prevShip = document.getElementById('wb-prev-ship');

    function syncPreview() {
      if (prevName && pubTitle) prevName.textContent = pubTitle.value.trim() || '未命名商品';
      if (prevPrice && pubPrice) {
        const val = Number(pubPrice.value);
        prevPrice.textContent = Number.isFinite(val) && val >= 0 ? `¥${val.toFixed(2)}` : '¥0.00';
      }
      if (prevStatus && pubListed) {
        prevStatus.textContent = pubListed.checked ? '已上架' : '草稿';
        prevStatus.className = pubListed.checked ? 'kiln-badge kiln-badge--success' : 'kiln-badge';
      }
      if (prevShip && pubFreeShip) {
        prevShip.textContent = pubFreeShip.checked ? '全国包邮' : '按模板计费';
      }
    }

    pubTitle?.addEventListener('input', syncPreview);
    pubPrice?.addEventListener('input', syncPreview);
    pubListed?.addEventListener('change', syncPreview);
    pubFreeShip?.addEventListener('change', syncPreview);

    document.getElementById('wb-pub-save')?.addEventListener('click', () => {
      window.KilnUI?.toast?.show({ type: 'success', title: '商品草稿已保存' });
    });

    // Scene 3: WP plugin settings
    document.getElementById('wb-wp-save')?.addEventListener('click', () => {
      window.KilnUI?.toast?.show({ type: 'success', title: '设置已保存' });
    });

    document.getElementById('wb-wp-reset')?.addEventListener('click', async (event) => {
      if (typeof window.KilnUI?.confirm !== 'function') return;
      const ok = await window.KilnUI.confirm({
        title: '恢复默认设置？',
        body: '将恢复当前示例面板的默认开关与配置。',
        confirmLabel: '恢复默认',
        danger: true,
      }, event.currentTarget);
      if (ok) {
        window.KilnUI?.toast?.show({ type: 'info', title: '已恢复默认设置' });
      }
    });
  });
})();
