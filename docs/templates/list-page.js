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
  const dateRange = document.getElementById('ord-date-range');
  const dateStartInput = document.getElementById('ord-date-start');
  const dateEndInput = document.getElementById('ord-date-end');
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
  let dateStart = '';
  let dateEnd = '';
  let page = 1;
  let pageCount = 1;
  let pagedMinHeight = 0;
  let sort;
  let currentMatches = [];
  let drawerOrderId = '';
  const resetPagedHeight = () => {
    pagedMinHeight = 0;
    wrap.style.minHeight = '';
  };

  function localIsoOffset(daysOffset = 0) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + daysOffset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function resolveOrderIsoDate(order) {
    const raw = String(order.createdAt || '').trim();
    if (/^today\b/i.test(raw)) return localIsoOffset(0);
    if (/^yesterday\b/i.test(raw)) return localIsoOffset(-1);
    const ago = raw.match(/^(\d+)\s+days?\s+ago\b/i);
    if (ago) return localIsoOffset(-Number(ago[1]));
    const iso = raw.match(/^(\d{4}-\d{2}-\d{2})/);
    if (iso) return iso[1];
    const sn = String(order.id || '').match(/^SN(\d{4})(\d{2})(\d{2})/);
    if (sn) return `${sn[1]}-${sn[2]}-${sn[3]}`;
    return localIsoOffset(0);
  }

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
    if (order.status === 'unshipped') return ['Ship now', 'ship', 'kiln-btn--secondary'];
    if (order.status === 'unpaid') return ['Adjust price', 'reprice', 'kiln-btn--secondary'];
    if (order.status === 'shipped') return ['Mark delivered', 'complete', 'kiln-btn--secondary'];
    return ['Details', 'detail', 'kiln-btn--ghost'];
  }

  function renderRow(order) {
    const st = store.ORDER_STATUS[order.status] || store.ORDER_STATUS.unshipped;
    const [btnLabel, btnAct, btnCls] = primaryActionFor(order);
    const first = order.items[0];
    const extraCount = order.items.reduce((s, i) => s + i.qty, 0);
    const tr = tbody.insertRow();
    tr.dataset.orderId = order.id;

    const memoBadge = order.buyerMemo
      ? ' <span class="kiln-badge kiln-badge--warning kiln-badge--sm">Note</span>'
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
          <a class="kiln-btn kiln-btn--ghost kiln-btn--sm" href="detail-drawer.html#${esc(order.id)}">View</a>
        </div>
      </td>`;

    const check = tr.querySelector('[data-kiln-row-check]');
    check.value = order.id;
    check.setAttribute('aria-label', `Select order ${order.id}`);
    tr.querySelector('[data-ord-drawer]').textContent = `#${order.id} · ${order.createdAt}`;
    const summaryText = `${first.title} (${first.spec}) · ${extraCount} item${extraCount === 1 ? '' : 's'} total`;
    const summaryEl = tr.querySelector('.kiln-table__summary');
    summaryEl.textContent = summaryText;
    summaryEl.title = summaryText;
    const buyerText = `${order.buyerName} · ${order.city}`;
    const buyerEl = tr.querySelector('[data-col-buyer]');
    buyerEl.textContent = buyerText;
    buyerEl.title = buyerText;
    const chText = order.trackingNo
      ? `${order.courier} ${order.trackingNo}`
      : `${order.payMethod} · ${order.channel}`;
    const chEl = tr.querySelector('[data-col-ch]');
    chEl.textContent = chText;
    chEl.title = chText;
    tr.querySelector('[data-col-paid]').textContent = `$${Number(order.paidAmount).toLocaleString()}`;
    tr.querySelector('[data-col-disc]').textContent = order.discountAmount > 0
      ? `Saved $${order.discountAmount}${order.couponCode ? ` (${order.couponCode})` : ''}`
      : (order.shippingFee === 0 ? 'Free shipping' : `Shipping $${order.shippingFee}`);
  }

  function render() {
    const db = store.getState();
    const m = store.computeDashboard('30d');
    const orders = db.orders;

    document.getElementById('ord-kpi-paid').textContent = String(m.orderCount);
    document.getElementById('ord-kpi-gmv').textContent = '$' + m.gmv.toLocaleString();
    document.getElementById('ord-kpi-unshipped').textContent = String(m.unshippedCount);
    const shipTag = document.getElementById('ord-kpi-ship-tag');
    shipTag.textContent = m.unshippedCount > 0 ? 'Ready to pack' : 'All shipped';
    shipTag.className = m.unshippedCount > 0 ? 'kiln-stat__delta is-down' : 'kiln-stat__delta is-up';
    document.getElementById('ord-kpi-unpaid').textContent = String(m.unpaidCount);
    document.getElementById('ord-kpi-shipped').textContent = String(m.shippedCount);
    document.getElementById('ord-kpi-done').textContent = `${m.completedCount} completed`;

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
      if (dateStart && dateEnd) {
        const orderDate = resolveOrderIsoDate(o);
        if (orderDate < dateStart || orderDate > dateEnd) return false;
      }
      if (!q) return true;
      const itemNames = o.items.map((i) => `${i.title} ${i.spec} ${i.sku}`).join(' ');
      return `${o.id} ${o.buyerName} ${o.buyerPhone} ${o.city} ${o.trackingNo} ${itemNames}`.toLowerCase().includes(q);
    });

    if (sort) {
      matches.sort((a, b) => sort.direction * (sort.key === '1'
        ? a.id.localeCompare(b.id, 'en-US')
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
    if (pageCount > 1 && matches.length) {
      const naturalH = table.offsetHeight;
      if (naturalH > pagedMinHeight) pagedMinHeight = naturalH;
      if (pagedMinHeight > 0) wrap.style.minHeight = `${pagedMinHeight}px`;
    } else if (pagedMinHeight) {
      resetPagedHeight();
    }
    const matchedSum = matches.reduce((s, o) => s + (o.status === 'closed' ? 0 : Number(o.paidAmount || 0)), 0);
    summary.textContent = `Showing ${start + 1}-${Math.min(matches.length, start + PAGE_SIZE)} of ${matches.length} orders (active total $${matchedSum.toLocaleString()})`;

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
    document.getElementById('ord-ship-title').textContent = `Ship Order · #${order.id}`;
    document.getElementById('ord-ship-desc').textContent = `${order.channel} · Paid $${order.paidAmount.toLocaleString()}`;
    shipForm.elements.orderId.value = order.id;
    shipForm.elements.trackingNo.value = '';
    document.getElementById('ship-kv-buyer').textContent = `${order.buyerName} (${order.buyerPhone})`;
    document.getElementById('ship-kv-addr').textContent = order.address;
    document.getElementById('ship-kv-items').textContent = order.items.map((i) => `${i.title} [${i.spec}] x${i.qty}`).join('; ');
    window.KilnUI.modal.open('ord-ship-modal', trigger);
  }

  function populateVariantOptions() {
    const db = store.getState();
    const prod = db.products.find((p) => p.id === prodSelect.value) || db.products[0];
    if (!prod) return;
    const firstAvail = prod.variants.findIndex((v) => v.stock > 0);
    const selectedIdx = firstAvail >= 0 ? firstAvail : 0;
    variantSelect.innerHTML = prod.variants.map((v, idx) =>
      `<option value="${idx}"${v.stock <= 0 ? ' disabled' : ''}${idx === selectedIdx ? ' selected' : ''}>${esc(v.name)} (${esc(v.sku)}) — $${v.price.toLocaleString()} · ${v.stock} in stock</option>`
    ).join('');
    variantSelect.value = String(selectedIdx);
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
      stockHint.textContent = 'This variant is sold out. Choose another variant or restock first.';
      submitCreateBtn.disabled = true;
    } else if (qty > variant.stock) {
      stockHint.textContent = `Requested quantity exceeds stock (only ${variant.stock} left).`;
      submitCreateBtn.disabled = true;
    } else {
      stockHint.textContent = `${variant.stock} units available for this variant.`;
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
      hint.textContent = baseShip === 0 ? 'Eligible for free shipping' : `Shipping $${baseShip} (free over $${db.settings.freeShippingThreshold})`;
    }
    const finalAmt = Math.max(1, sub - (cpnRes.valid ? cpnRes.discount : 0) + Math.max(0, baseShip - (cpnRes.valid ? cpnRes.shippingDiscount : 0)));
    document.getElementById('ord-new-preview-total').value = `$${finalAmt.toLocaleString()} (Items $${sub.toLocaleString()})`;
  }

  function openCreateOrderModal(trigger, preselectCustomerId = '') {
    const db = store.getState();
    const custSelect = document.getElementById('ord-new-customer');
    const selectedCustId = (preselectCustomerId && db.customers.some((c) => c.id === preselectCustomerId))
      ? preselectCustomerId
      : (db.customers[0]?.id || '');
    custSelect.innerHTML = db.customers.map((c) =>
      `<option value="${esc(c.id)}"${c.id === selectedCustId ? ' selected' : ''}>${esc(c.name)} (${esc(c.city)} · ${esc(store.VIP_META[c.tier]?.label || 'Member')})</option>`
    ).join('');
    if (selectedCustId) custSelect.value = selectedCustId;

    const activeProds = db.products.filter((p) => p.status === 'active');
    const firstInStock = activeProds.find((p) => p.stock > 0) || activeProds[0];
    const selectedProdId = firstInStock ? firstInStock.id : '';
    prodSelect.innerHTML = activeProds.map((p) =>
      `<option value="${esc(p.id)}"${p.stock <= 0 ? ' disabled' : ''}${p.id === selectedProdId ? ' selected' : ''}>${esc(p.title)} — from $${p.price.toLocaleString()} (${p.stock} total)</option>`
    ).join('');
    if (selectedProdId) prodSelect.value = selectedProdId;
    populateVariantOptions();

    const activeCoupons = db.coupons.filter((c) => c.active);
    couponPills.innerHTML = activeCoupons.map((c) =>
      `<button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm kiln-mono" data-pick-cpn="${esc(c.code)}">${esc(c.code)}</button>`
    ).join('') + (activeCoupons.length ? '<button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-pick-cpn="">No promo code</button>' : '');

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
        title: `Order #${created.id} created`,
        message: `Total $${created.paidAmount.toLocaleString()} (Variant: ${created.items[0]?.spec}). Inventory and ledger updated.`,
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
        title: `Order #${shipped.id} shipped`,
        message: `${shipped.courier} tracking ${shipped.trackingNo} saved.`,
      });
    }
  });

  document.getElementById('ord-export-csv').addEventListener('click', () => {
    if (!currentMatches.length) {
      window.KilnUI.toast.show({ type: 'warning', title: 'No orders match the current filters' });
      return;
    }
    store.downloadCsv(
      `looma-orders-${filter}.csv`,
      ['Order ID', 'Created At', 'Status', 'Customer Name', 'Phone', 'City', 'Shipping Address', 'Items & Variants', 'Subtotal', 'Discount', 'Shipping', 'Total Paid', 'Payment Method', 'Channel', 'Carrier', 'Tracking No.'],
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

  const resetToFirst = () => { page = 1; resetPagedHeight(); render(); };
  search.addEventListener('input', resetToFirst);
  payFilter.addEventListener('change', resetToFirst);
  channelFilter.addEventListener('change', resetToFirst);
  if (dateRange) {
    dateRange.addEventListener('kiln:date-range-change', (e) => {
      dateStart = e.detail?.start || '';
      dateEnd = e.detail?.end || '';
      resetToFirst();
    });
  }
  tabs.addEventListener('kiln:change', (e) => { filter = e.detail.value; resetToFirst(); });

  document.getElementById('tpl-reset-filter').addEventListener('click', () => {
    search.value = '';
    payFilter.value = 'all';
    channelFilter.value = 'all';
    payFilter.dispatchEvent(new Event('change'));
    channelFilter.dispatchEvent(new Event('change'));
    dateStart = '';
    dateEnd = '';
    if (dateStartInput) dateStartInput.value = '';
    if (dateEndInput) {
      dateEndInput.value = '';
      dateEndInput.dispatchEvent(new Event('change'));
    }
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
      document.getElementById('tpl-drawer-title').textContent = `Order #${order.id}`;
      document.getElementById('tpl-drawer-sub').textContent = `${order.channel} · ${store.ORDER_STATUS[order.status]?.label}`;
      drawer.querySelector('[data-d-id]').textContent = order.id;
      drawer.querySelector('[data-d-buyer]').textContent = `${order.buyerName} (${order.buyerPhone})`;
      drawer.querySelector('[data-d-addr]').textContent = order.address;
      drawer.querySelector('[data-d-items]').textContent = order.items.map((i) => `${i.title} [${i.spec}] x${i.qty}`).join('; ');
      drawer.querySelector('[data-d-money]').textContent = `Items $${order.goodsAmount} - Discount $${order.discountAmount} + Shipping $${order.shippingFee} = Total $${order.paidAmount}`;
      drawer.querySelector('[data-d-ship]').textContent = order.trackingNo ? `${order.courier} · ${order.trackingNo}` : 'No tracking number added yet';
      drawer.querySelector('[data-d-memo]').textContent = order.buyerMemo || 'No buyer note';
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
        title: `Adjust discount for pending order #${order.id}`,
        description: `Items subtotal $${order.goodsAmount}, current discount $${order.discountAmount} (amount due $${order.paidAmount}).`,
        label: 'New order discount amount ($)',
        defaultValue: String(order.discountAmount + 30),
        confirmLabel: 'Apply discount',
        validate: (v) => {
          const trimmed = String(v ?? '').trim();
          if (!trimmed) return 'Please enter a valid discount amount.';
          const n = Number(trimmed);
          return (!Number.isNaN(n) && n >= 0 && n < order.goodsAmount) || 'Enter an amount less than the items subtotal.';
        },
      }, actBtn);
      if (cut !== null && store.adjustUnpaidOrderPrice(order.id, Number(cut), 'Manual support price adjustment')) {
        window.KilnUI.toast.show({ type: 'success', title: `Order #${order.id} updated to $${order.paidAmount}` });
      }
    } else if (act === 'complete') {
      if (store.markOrderCompleted(order.id)) {
        window.KilnUI.toast.show({ type: 'success', title: `Order #${order.id} marked as delivered` });
      }
    } else {
      window.location.href = `detail-drawer.html#${order.id}`;
    }
  });

  document.getElementById('tpl-density-btn').addEventListener('click', (e) => {
    const compact = table.dataset.density !== 'compact';
    table.dataset.density = compact ? 'compact' : 'standard';
    e.currentTarget.textContent = compact ? 'Standard density' : 'Compact density';
    resetPagedHeight();
  });

  function selectedIds() {
    return [...tbody.querySelectorAll('[data-kiln-row-check]:checked')].map((c) => c.value);
  }

  document.getElementById('ord-bulk-ship').addEventListener('click', () => {
    const count = store.batchShipUnshipped(selectedIds(), 'SF Express');
    if (count > 0) {
      window.KilnUI.toast.show({ type: 'success', title: `Shipped ${count} order${count === 1 ? '' : 's'} via SF Express` });
    } else {
      window.KilnUI.toast.show({ type: 'info', title: 'None of the selected orders are in "To Ship" status' });
    }
  });

  document.getElementById('ord-bulk-close').addEventListener('click', async (e) => {
    const unpaidIds = selectedIds().filter((id) => store.findOrder(id)?.status === 'unpaid');
    if (!unpaidIds.length) {
      window.KilnUI.toast.show({ type: 'info', title: 'Only pending payment orders can be closed in bulk.' });
      return;
    }
    const ok = await window.KilnUI.confirm({
      title: 'Close selected pending orders?',
      body: `This will close ${unpaidIds.length} pending payment order${unpaidIds.length === 1 ? '' : 's'} and automatically restore reserved inventory.`,
      confirmLabel: 'Close orders',
      danger: true,
    }, e.currentTarget);
    if (ok) {
      let closed = 0;
      unpaidIds.forEach((id) => { if (store.closeOrder(id, 'Bulk closed by admin')) closed += 1; });
      if (closed) window.KilnUI.toast.show({ type: 'warning', title: `Closed ${closed} pending payment order${closed === 1 ? '' : 's'}` });
    }
  });

  window.addEventListener('resize', resetPagedHeight);
  window.addEventListener('hashchange', () => { applyHash(); render(); });
  window.addEventListener('storedb:change', render);
  render();
  applyHash();
});
