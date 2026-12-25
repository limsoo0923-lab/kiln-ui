document.addEventListener('DOMContentLoaded', () => {
  const store = window.StoreDB;
  if (!store) return;
  const esc = store.esc;

  const table = document.getElementById('tpl-list-table');
  const tbody = table.tBodies[0];
  const wrap = document.getElementById('tpl-table-wrap');
  const footer = document.getElementById('tpl-table-foot');
  const pager = document.getElementById('tpl-pagination');
  const summary = document.getElementById('tpl-table-summary');
  const empty = document.getElementById('tpl-empty-state');
  const search = document.getElementById('tpl-search');
  const payFilter = document.getElementById('ord-pay-filter');
  const channelFilter = document.getElementById('ord-channel-filter');
  const tabs = document.getElementById('tpl-status-tabs');
  const drawer = document.getElementById('tpl-detail-drawer');
  const drawerQuickShip = document.getElementById('tpl-drawer-quick-ship');
  const shipForm = document.getElementById('ord-ship-form');
  const createForm = document.getElementById('ord-create-form');
  const prodSelect = document.getElementById('ord-new-product');
  const variantSelect = document.getElementById('ord-new-variant');
  const couponInput = document.getElementById('ord-new-coupon');
  const couponPills = document.getElementById('ord-coupon-pills');
  const submitCreateBtn = document.getElementById('ord-submit-create-btn');

  const PAGE_SIZE = 6;
  let filter = 'all';
  let page = 1;
  let pageCount = 1;
  let sort;
  let currentMatches = [];
  let drawerOrderId = '';

  function applyHash() {
    const h = window.location.hash.replace(/^#/, '').trim();
    if (!h) return;
    if (h === 'create') {
      openCreateOrderModal(document.getElementById('ord-open-create-btn'));
      return;
    }
    if (h.startsWith('create-CUS-')) {
      const cid = h.slice('create-'.length);
      openCreateOrderModal(document.getElementById('ord-open-create-btn'), cid);
      return;
    }
    if (['all', 'unpaid', 'unshipped', 'shipped', 'completed', 'closed'].includes(h)) {
      filter = h;
      const tab = tabs.querySelector(`[data-value="${h}"]`);
      if (tab && !tab.classList.contains('is-active')) tab.click();
    }
  }

  function primaryActionFor(order) {
    if (order.status === 'unshipped') return ['立即发货', 'ship', 'kiln-btn--secondary'];
    if (order.status === 'unpaid') return ['改价优惠', 'reprice', 'kiln-btn--secondary'];
    if (order.status === 'shipped') return ['确认签收', 'complete', 'kiln-btn--secondary'];
    return ['订单详情', 'detail', 'kiln-btn--ghost'];
  }

  function renderRow(order) {
    const st = store.ORDER_STATUS[order.status] || store.ORDER_STATUS.unshipped;
    const [btnLabel, btnAct, btnCls] = primaryActionFor(order);
    const first = order.items[0];
    const extraCount = order.items.reduce((s, i) => s + i.qty, 0);
    const tr = tbody.insertRow();
    tr.dataset.orderId = order.id;

    const memoBadge = order.buyerMemo
      ? ' <span class="kiln-badge kiln-badge--warning kiln-badge--sm">有留言</span>'
      : '';

    tr.innerHTML = `
      <td class="is-check"><input type="checkbox" class="kiln-checkbox" data-kiln-row-check></td>
      <th scope="row" class="kiln-table__primary">
        <div class="tpl-media-cell">
          <span class="kiln-avatar kiln-avatar--square"><img src='${esc(first.thumb)}' alt='${esc(first.title)}'></span>
          <div class="tpl-media-cell__copy">
            <div class="kiln-table__cell-main">
              <button type="button" class="kiln-btn kiln-btn--link kiln-btn--sm" data-ord-drawer></button>${memoBadge}
            </div>
            <span class="kiln-table__summary"></span>
          </div>
        </div>
      </th>
      <td data-priority="2">
        <div class="kiln-table__cell-main" data-col-buyer></div>
        <div class="kiln-table__cell-sub" data-col-ch></div>
      </td>
      <td class="kiln-table__status"><span class="kiln-status kiln-status--${esc(st.tone)}">${esc(st.label)}</span></td>
      <td class="kiln-table__value is-numeric kiln-num">
        <strong data-col-paid></strong>
        <div class="kiln-hint" data-col-disc></div>
      </td>
      <td class="is-actions">
        <div class="kiln-table__row-actions">
          <button type="button" class="kiln-btn ${btnCls} kiln-btn--sm" data-ord-act="${btnAct}">${esc(btnLabel)}</button>
          <a class="kiln-btn kiln-btn--ghost kiln-btn--sm" href="detail-drawer.html#${esc(order.id)}">详情</a>
        </div>
      </td>`;

    const check = tr.querySelector('[data-kiln-row-check]');
    check.value = order.id;
    check.setAttribute('aria-label', `选择订单 ${order.id}`);
    tr.querySelector('[data-ord-drawer]').textContent = `#${order.id} · ${order.createdAt}`;
    tr.querySelector('.kiln-table__summary').textContent = `${first.title}（${first.spec}）等共 ${extraCount} 件`;
    tr.querySelector('[data-col-buyer]').textContent = `${order.buyerName} · ${order.city}`;
    tr.querySelector('[data-col-ch]').textContent = order.trackingNo
      ? `${order.courier} ${order.trackingNo}`
      : `${order.payMethod} · ${order.channel}`;
    tr.querySelector('[data-col-paid]').textContent = `¥${Number(order.paidAmount).toLocaleString()}`;
    tr.querySelector('[data-col-disc]').textContent = order.discountAmount > 0
      ? `已减 ¥${order.discountAmount}${order.couponCode ? ` (${order.couponCode})` : ''}`
      : (order.shippingFee === 0 ? '免运费' : `含运费 ¥${order.shippingFee}`);
  }

  function render() {
    const db = store.getState();
    const m = store.computeDashboard('30d');
    const orders = db.orders;

    document.getElementById('ord-kpi-paid').textContent = String(m.orderCount);
    document.getElementById('ord-kpi-gmv').textContent = '¥' + m.gmv.toLocaleString();
    document.getElementById('ord-kpi-unshipped').textContent = String(m.unshippedCount);
    const shipTag = document.getElementById('ord-kpi-ship-tag');
    shipTag.textContent = m.unshippedCount > 0 ? '待打单发运' : '已全部发完';
    shipTag.className = m.unshippedCount > 0 ? 'kiln-stat__delta is-down' : 'kiln-stat__delta is-up';
    document.getElementById('ord-kpi-unpaid').textContent = String(m.unpaidCount);
    document.getElementById('ord-kpi-shipped').textContent = String(m.shippedCount);
    document.getElementById('ord-kpi-done').textContent = `已完成 ${m.completedCount} 笔`;

    tabs.querySelectorAll('[data-value]').forEach((t) => {
      const v = t.dataset.value;
      const c = v === 'all' ? orders.length : orders.filter((o) => o.status === v).length;
      t.querySelector('.kiln-card__tab-count').textContent = String(c);
    });

    const q = search.value.trim().toLowerCase();
    const pf = payFilter.value;
    const cf = channelFilter.value;

    const matches = orders.filter((o) => {
      if (filter !== 'all' && o.status !== filter) return false;
      if (pf !== 'all' && o.payMethod !== pf) return false;
      if (cf !== 'all' && o.channel !== cf) return false;
      if (!q) return true;
      const itemNames = o.items.map((i) => `${i.title} ${i.spec} ${i.sku}`).join(' ');
      return `${o.id} ${o.buyerName} ${o.buyerPhone} ${o.city} ${o.trackingNo} ${itemNames}`.toLowerCase().includes(q);
    });

    if (sort) {
      matches.sort((a, b) => sort.direction * (sort.key === '1'
        ? a.id.localeCompare(b.id, 'zh-CN')
        : (Number(a.paidAmount) - Number(b.paidAmount))));
    }
    currentMatches = matches;

    pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
    page = Math.max(1, Math.min(pageCount, page));
    const start = (page - 1) * PAGE_SIZE;
    tbody.replaceChildren();
    matches.slice(start, start + PAGE_SIZE).forEach(renderRow);

    wrap.hidden = footer.hidden = !matches.length;
    empty.hidden = Boolean(matches.length);
    const matchedSum = matches.reduce((s, o) => s + (o.status === 'closed' ? 0 : Number(o.paidAmount || 0)), 0);
    summary.textContent = `第 ${start + 1}–${Math.min(matches.length, start + PAGE_SIZE)} 笔，共 ${matches.length} 笔订单（有效金额合计 ¥${matchedSum.toLocaleString()}）`;

    const next = pager.querySelector('[data-page-dir="1"]');
    pager.querySelectorAll('[data-page]').forEach((n) => n.remove());
    for (let i = 1; i <= pageCount; i += 1) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kiln-pagination__page';
      btn.textContent = btn.dataset.page = String(i);
      if (i === page) {
        btn.classList.add('is-active');
        btn.setAttribute('aria-current', 'page');
      }
      next.before(btn);
    }
    next.disabled = page >= pageCount;
    pager.querySelector('[data-page-dir="-1"]').disabled = page <= 1;
    table.closest('[data-kiln-table-select]').dispatchEvent(new Event('kiln:table-sync'));
  }

  function openShipModal(order, trigger) {
    document.getElementById('ord-ship-title').textContent = `订单发货 · #${order.id}`;
    document.getElementById('ord-ship-desc').textContent = `${order.channel} · 实付 ¥${order.paidAmount.toLocaleString()}`;
    shipForm.elements.orderId.value = order.id;
    shipForm.elements.trackingNo.value = '';
    document.getElementById('ship-kv-buyer').textContent = `${order.buyerName}（${order.buyerPhone}）`;
    document.getElementById('ship-kv-addr').textContent = order.address;
    document.getElementById('ship-kv-items').textContent = order.items.map((i) => `${i.title} [${i.spec}] ×${i.qty}`).join('；');
    window.KilnUI.modal.open('ord-ship-modal', trigger);
  }

  function populateVariantOptions() {
    const db = store.getState();
    const prod = db.products.find((p) => p.id === prodSelect.value) || db.products[0];
    if (!prod) return;
    variantSelect.innerHTML = prod.variants.map((v, idx) =>
      `<option value="${idx}"${v.stock <= 0 ? ' disabled' : ''}>${esc(v.name)}（${esc(v.sku)}）— ¥${v.price.toLocaleString()} · 余 ${v.stock} 件</option>`
    ).join('');
    const firstAvail = prod.variants.findIndex((v) => v.stock > 0);
    if (firstAvail >= 0) variantSelect.value = String(firstAvail);
  }

  function updateCreatePreview() {
    const db = store.getState();
    const prod = db.products.find((p) => p.id === prodSelect.value) || db.products[0];
    if (!prod) return;
    const vIdx = Math.max(0, Number(variantSelect.value) || 0);
    const variant = prod.variants[vIdx] || prod.variants[0];
    const qtyInput = document.getElementById('ord-new-qty');
    const qty = Math.max(1, Number(qtyInput.value) || 1);
    const stockHint = document.getElementById('ord-new-stock-hint');

    if (!variant || variant.stock <= 0) {
      stockHint.textContent = '该规格当前已售罄，请切换其他规格或先补货';
      submitCreateBtn.disabled = true;
    } else if (qty > variant.stock) {
      stockHint.textContent = `所选数量超出该规格库存（仅剩 ${variant.stock} 件）`;
      submitCreateBtn.disabled = true;
    } else {
      stockHint.textContent = `该规格当前可售库存 ${variant.stock} 件`;
      submitCreateBtn.disabled = false;
    }

    const unitPrice = variant ? variant.price : prod.price;
    const sub = unitPrice * qty;
    const baseShip = sub >= db.settings.freeShippingThreshold || prod.shippingType === 'free' ? 0 : db.settings.defaultShippingFee;
    const cpnCode = couponInput.value;
    const cpnRes = store.previewCoupon(cpnCode, sub, baseShip);
    const hint = document.getElementById('ord-new-coupon-hint');
    if (cpnCode.trim()) {
      hint.textContent = cpnRes.msg;
    } else {
      hint.textContent = baseShip === 0 ? '满足包邮条件（免运费）' : `运费 ¥${baseShip}（满 ¥${db.settings.freeShippingThreshold} 包邮）`;
    }
    const finalAmt = Math.max(1, sub - (cpnRes.valid ? cpnRes.discount : 0) + Math.max(0, baseShip - (cpnRes.valid ? cpnRes.shippingDiscount : 0)));
    document.getElementById('ord-new-preview-total').value = `¥${finalAmt.toLocaleString()}（商品 ¥${sub.toLocaleString()}）`;
  }

  function openCreateOrderModal(trigger, preselectCustomerId = '') {
    const db = store.getState();
    const custSelect = document.getElementById('ord-new-customer');
    custSelect.innerHTML = db.customers.map((c) =>
      `<option value="${esc(c.id)}">${esc(c.name)}（${esc(c.city)} · ${esc(store.VIP_META[c.tier]?.label || '会员')}）</option>`
    ).join('');
    if (preselectCustomerId && db.customers.some((c) => c.id === preselectCustomerId)) {
      custSelect.value = preselectCustomerId;
    }

    const activeProds = db.products.filter((p) => p.status === 'active');
    prodSelect.innerHTML = activeProds.map((p) =>
      `<option value="${esc(p.id)}"${p.stock <= 0 ? ' disabled' : ''}>${esc(p.title)} — ¥${p.price.toLocaleString()} 起（总余 ${p.stock} 件）</option>`
    ).join('');
    const firstInStock = activeProds.find((p) => p.stock > 0);
    if (firstInStock) prodSelect.value = firstInStock.id;
    populateVariantOptions();

    const activeCoupons = db.coupons.filter((c) => c.active);
    couponPills.innerHTML = activeCoupons.map((c) =>
      `<button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm kiln-mono" data-pick-cpn="${esc(c.code)}">${esc(c.code)}</button>`
    ).join('') + (activeCoupons.length ? '<button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-pick-cpn="">不使用优惠码</button>' : '');

    createForm.elements.qty.value = '1';
    createForm.elements.couponCode.value = '';
    createForm.elements.buyerMemo.value = '';
    updateCreatePreview();
    window.KilnUI.modal.open('ord-create-modal', trigger);
  }

  document.getElementById('ord-open-create-btn').addEventListener('click', (e) => {
    openCreateOrderModal(e.currentTarget);
  });

  prodSelect.addEventListener('change', () => {
    populateVariantOptions();
    updateCreatePreview();
  });

  couponPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-cpn]');
    if (!btn) return;
    couponInput.value = btn.dataset.pickCpn;
    updateCreatePreview();
  });

  createForm.addEventListener('input', updateCreatePreview);
  createForm.addEventListener('change', updateCreatePreview);

  createForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const [payMethod, payFlag] = document.getElementById('ord-new-paystate').value.split('|');
    const created = store.createManualOrder({
      customerId: createForm.elements.customerId.value,
      productId: createForm.elements.productId.value,
      variantIndex: Number(createForm.elements.variantIndex.value) || 0,
      qty: createForm.elements.qty.value,
      couponCode: createForm.elements.couponCode.value,
      payMethod,
      paid: payFlag === 'paid',
      buyerMemo: createForm.elements.buyerMemo.value,
    });
    if (created) {
      window.KilnUI.modal.close();
      filter = 'all';
      tabs.querySelector('[data-value="all"]').click();
      page = 1;
      render();
      window.KilnUI.toast.show({
        type: 'success',
        title: `订单 #${created.id} 创建成功`,
        message: `实付 ¥${created.paidAmount.toLocaleString()}（规格：${created.items[0]?.spec}），库存与财务流水已同步更新。`,
      });
    }
  });

  shipForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const shipped = store.shipOrder(
      shipForm.elements.orderId.value,
      shipForm.elements.courier.value,
      shipForm.elements.trackingNo.value
    );
    if (shipped) {
      window.KilnUI.modal.close();
      window.KilnUI.toast.show({
        type: 'success',
        title: `订单 #${shipped.id} 发货完成`,
        message: `${shipped.courier} 单号 ${shipped.trackingNo} 已录入。`,
      });
    }
  });

  document.getElementById('ord-export-csv').addEventListener('click', () => {
    if (!currentMatches.length) {
      window.KilnUI.toast.show({ type: 'warning', title: '当前筛选条件下没有可导出的订单' });
      return;
    }
    store.downloadCsv(
      `looma-orders-${filter}.csv`,
      ['订单编号', '下单时间', '订单状态', '买家姓名', '联系电话', '城市', '收货地址', '商品与规格明细', '商品总额', '优惠抵扣', '运费', '实付金额', '支付方式', '渠道', '承运快递', '运单号'],
      currentMatches.map((o) => [
        o.id,
        o.createdAt,
        store.ORDER_STATUS[o.status]?.label || o.status,
        o.buyerName,
        o.buyerPhone,
        o.city,
        o.address,
        o.items.map((i) => `${i.title}[${i.spec}]x${i.qty}`).join('; '),
        o.goodsAmount,
        o.discountAmount,
        o.shippingFee,
        o.paidAmount,
        o.payMethod,
        o.channel,
        o.courier || '',
        o.trackingNo || '',
      ])
    );
  });

  drawerQuickShip.addEventListener('click', (e) => {
    const order = store.findOrder(drawerOrderId);
    if (!order || order.status !== 'unshipped') return;
    window.KilnUI.drawer.close();
    openShipModal(order, e.currentTarget);
  });

  const resetToFirst = () => { page = 1; render(); };
  search.addEventListener('input', resetToFirst);
  payFilter.addEventListener('change', resetToFirst);
  channelFilter.addEventListener('change', resetToFirst);
  tabs.addEventListener('kiln:change', (e) => { filter = e.detail.value; resetToFirst(); });

  document.getElementById('tpl-reset-filter').addEventListener('click', () => {
    search.value = '';
    payFilter.value = 'all';
    channelFilter.value = 'all';
    filter = 'all';
    tabs.querySelector('[data-value="all"]').click();
    resetToFirst();
  });

  pager.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    page = btn.dataset.page ? Number(btn.dataset.page) : page + Number(btn.dataset.pageDir);
    render();
  });

  table.addEventListener('kiln:sort', (e) => {
    sort = { key: e.detail.key, direction: e.detail.direction === 'ascending' ? 1 : -1 };
    resetToFirst();
  });

  table.addEventListener('click', async (e) => {
    const drawerBtn = e.target.closest('[data-ord-drawer]');
    const actBtn = e.target.closest('[data-ord-act]');
    if (!drawerBtn && !actBtn) return;
    const order = store.findOrder(e.target.closest('tr')?.dataset.orderId);
    if (!order) return;

    if (drawerBtn) {
      drawerOrderId = order.id;
      store.setLastOrder(order.id);
      document.getElementById('tpl-drawer-title').textContent = `订单 #${order.id}`;
      document.getElementById('tpl-drawer-sub').textContent = `${order.channel} · ${store.ORDER_STATUS[order.status]?.label}`;
      drawer.querySelector('[data-d-id]').textContent = order.id;
      drawer.querySelector('[data-d-buyer]').textContent = `${order.buyerName}（${order.buyerPhone}）`;
      drawer.querySelector('[data-d-addr]').textContent = order.address;
      drawer.querySelector('[data-d-items]').textContent = order.items.map((i) => `${i.title} [${i.spec}] ×${i.qty}`).join('；');
      drawer.querySelector('[data-d-money]').textContent = `商品 ¥${order.goodsAmount} - 优惠 ¥${order.discountAmount} + 运费 ¥${order.shippingFee} = 实付 ¥${order.paidAmount}`;
      drawer.querySelector('[data-d-ship]').textContent = order.trackingNo ? `${order.courier} · ${order.trackingNo}` : '尚未录入快递单号';
      drawer.querySelector('[data-d-memo]').textContent = order.buyerMemo || '无买家留言';
      document.getElementById('tpl-drawer-full-link').href = `detail-drawer.html#${order.id}`;
      drawerQuickShip.hidden = order.status !== 'unshipped';
      window.KilnUI.drawer.open(drawer.id, drawerBtn);
      return;
    }

    const act = actBtn.dataset.ordAct;
    if (act === 'ship') {
      openShipModal(order, actBtn);
    } else if (act === 'reprice') {
      const cut = await window.KilnUI.prompt({
        title: `修改待付款订单 #${order.id} 优惠立减额`,
        description: `商品总价 ¥${order.goodsAmount}，当前立减 ¥${order.discountAmount}（应付 ¥${order.paidAmount}）。`,
        label: '新的整单立减优惠金额 (¥)',
        defaultValue: String(order.discountAmount + 30),
        confirmLabel: '确认改价',
        validate: (v) => {
          const trimmed = String(v ?? '').trim();
          if (!trimmed) return '请输入有效的立减优惠金额';
          const n = Number(trimmed);
          return (!Number.isNaN(n) && n >= 0 && n < order.goodsAmount) || '请输入小于商品总价的有效金额';
        },
      }, actBtn);
      if (cut !== null && store.adjustUnpaidOrderPrice(order.id, Number(cut), '客服手工改价促单')) {
        window.KilnUI.toast.show({ type: 'success', title: `订单 #${order.id} 已改价为 ¥${order.paidAmount}` });
      }
    } else if (act === 'complete') {
      if (store.markOrderCompleted(order.id)) {
        window.KilnUI.toast.show({ type: 'success', title: `订单 #${order.id} 已确认签收完成` });
      }
    } else {
      window.location.href = `detail-drawer.html#${order.id}`;
    }
  });

  document.getElementById('tpl-density-btn').addEventListener('click', (e) => {
    const compact = table.dataset.density !== 'compact';
    table.dataset.density = compact ? 'compact' : 'standard';
    e.currentTarget.textContent = compact ? '切换标准密度' : '切换紧凑密度';
  });

  function selectedIds() {
    return [...tbody.querySelectorAll('[data-kiln-row-check]:checked')].map((c) => c.value);
  }

  document.getElementById('ord-bulk-ship').addEventListener('click', () => {
    const count = store.batchShipUnshipped(selectedIds(), '顺丰速运');
    if (count > 0) {
      window.KilnUI.toast.show({ type: 'success', title: `已批量顺丰发出 ${count} 笔待发货订单` });
    } else {
      window.KilnUI.toast.show({ type: 'info', title: '所选订单中没有处于「待发货」状态的包裹' });
    }
  });

  document.getElementById('ord-bulk-close').addEventListener('click', async (e) => {
    const unpaidIds = selectedIds().filter((id) => store.findOrder(id)?.status === 'unpaid');
    if (!unpaidIds.length) {
      window.KilnUI.toast.show({ type: 'info', title: '仅待付款订单支持批量关闭，请先筛选待付款订单' });
      return;
    }
    const ok = await window.KilnUI.confirm({
      title: '关闭所选待付款订单？',
      body: `即将关闭所选 ${unpaidIds.length} 笔待付款订单并自动回补库存。`,
      confirmLabel: '确认关闭订单',
      danger: true,
    }, e.currentTarget);
    if (ok) {
      let closed = 0;
      unpaidIds.forEach((id) => { if (store.closeOrder(id, '商家批量关闭待付款订单')) closed += 1; });
      if (closed) window.KilnUI.toast.show({ type: 'warning', title: `已关闭 ${closed} 笔待付款订单` });
    }
  });

  window.addEventListener('hashchange', () => { applyHash(); render(); });
  window.addEventListener('storedb:change', render);
  render();
  applyHash();
});
