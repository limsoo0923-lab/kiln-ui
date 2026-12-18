document.addEventListener('DOMContentLoaded', () => {
  const table = document.getElementById('tpl-list-table');
  const tbody = table.tBodies[0];
  const wrap = document.getElementById('tpl-table-wrap');
  const footer = document.getElementById('tpl-table-foot');
  const pager = document.getElementById('tpl-pagination');
  const summary = document.getElementById('tpl-table-summary');
  const empty = document.getElementById('tpl-empty-state');
  const search = document.getElementById('tpl-search');
  const tabs = document.getElementById('tpl-status-tabs');
  const drawer = document.getElementById('tpl-detail-drawer');
  const status = {
    active: ['运行中', 'success'], warning: ['存在失败', 'warning'], paused: ['已暂停', 'neutral'],
  };
  const rules = [
    ['订单支付完成通知', 'woocommerce_payment_complete', 'active', 2418],
    ['新文章发布同步搜索索引', 'publish_post', 'warning', 1890],
    ['会员注册同步 CRM', 'user_register', 'active', 612],
    ['夜间评论归档备份', 'kiln_nightly_archive', 'paused', 0],
    ['订单取消事件', 'woocommerce_order_cancelled', 'active', 194],
    ['库存变更通知', 'woocommerce_product_set_stock', 'active', 161],
    ['文章更新回调', 'post_updated', 'active', 57],
    ['评论审核通知', 'comment_post', 'paused', 0],
    ['用户角色同步', 'set_user_role', 'active', 90],
    ['附件处理失败', 'add_attachment', 'warning', 82],
    ['站点可用性回调', 'kiln_check_status', 'active', 51],
    ['商品资料同步', 'save_post_product', 'active', 17],
  ].map(([title, hook, state, count], index) => ({ id: 'rule-' + (index + 1), title, hook, state, count }));
  let filter = 'all';
  let page = 1;
  let nextId = rules.length + 1;
  let pageCount = 1;
  let sort;

  function row(rule) {
    const [label, color] = status[rule.state];
    // Only fixed role markup is interpolated. User values are written as text.
    const tr = tbody.insertRow();
    tr.innerHTML = `
      <td class="is-check"><input type="checkbox" class="kiln-checkbox" data-kiln-row-check></td>
      <th scope="row" class="kiln-table__primary"><button type="button" class="kiln-btn kiln-btn--link kiln-btn--sm" data-rule-detail></button><span class="kiln-table__summary"></span></th>
      <td data-priority="2"><code></code></td>
      <td class="kiln-table__status"><span class="kiln-status kiln-status--${color}">${label}</span></td>
      <td class="kiln-table__value is-numeric"></td>
      <td class="is-actions"><button type="button" class="kiln-btn kiln-btn--secondary kiln-btn--sm" data-rule-toggle>${rule.state === 'paused' ? '启用' : '暂停'}</button></td>`;
    tr.dataset.rule = rule.id;
    const check = tr.querySelector('input');
    check.value = rule.id;
    check.setAttribute('aria-label', '选择 ' + rule.title);
    tr.querySelector('[data-rule-detail]').textContent = rule.title;
    tr.querySelector('.kiln-table__summary').textContent = rule.hook;
    tr.querySelector('code').textContent = rule.hook;
    tr.cells[4].textContent = rule.count.toLocaleString();
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    const matches = rules.filter(rule => (filter === 'all' || filter === rule.state)
      && (rule.title + ' ' + rule.hook).toLowerCase().includes(query));
    if (sort) {
      matches.sort((a, b) => sort.direction * (sort.key === '1'
        ? a.title.localeCompare(b.title, 'zh-CN') : a.count - b.count));
    }
    pageCount = Math.max(1, Math.ceil(matches.length / 4));
    page = Math.max(1, Math.min(pageCount, page));
    const start = (page - 1) * 4;
    tbody.replaceChildren();
    matches.slice(start, start + 4).forEach(row);

    tabs.querySelectorAll('[data-value]').forEach(tab => {
      const count = rules.filter(rule => tab.dataset.value === 'all' || tab.dataset.value === rule.state).length;
      tab.querySelector('.kiln-card__tab-count').textContent = count;
    });

    wrap.hidden = footer.hidden = !matches.length;
    empty.hidden = Boolean(matches.length);
    summary.textContent = `第 ${start + 1}–${Math.min(matches.length, start + 4)} 条，共 ${matches.length} 条规则`;
    const next = pager.querySelector('[data-page-dir="1"]');
    pager.querySelectorAll('[data-page]').forEach(node => node.remove());
    for (let index = 1; index <= pageCount; index++) {
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'kiln-pagination__page';
      control.textContent = control.dataset.page = index;
      if (index === page) {
        control.classList.add('is-active');
        control.setAttribute('aria-current', 'page');
      }
      next.before(control);
    }
    next.disabled = page >= pageCount;
    pager.querySelector('[data-page-dir="-1"]').disabled = page <= 1;
    table.closest('[data-kiln-table-select]').dispatchEvent(new Event('kiln:table-sync'));
  }
  const filterPage = () => { page = 1; render(); };
  search.addEventListener('input', filterPage);
  tabs.addEventListener('kiln:change', event => { filter = event.detail.value; filterPage(); });
  document.getElementById('tpl-reset-filter').onclick = () => {
    search.value = '';
    filter = 'all';
    tabs.querySelector('[data-value="all"]').click();
    filterPage();
    search.focus();
  };
  pager.addEventListener('click', event => {
    const control = event.target.closest('button');
    if (!control || control.disabled) return;
    page = control.dataset.page ? Number(control.dataset.page) : page + Number(control.dataset.pageDir);
    render();
    pager.querySelector('[aria-current="page"]')?.focus();
  });
  table.addEventListener('kiln:sort', event => {
    sort = { key: event.detail.key, direction: event.detail.direction === 'ascending' ? 1 : -1 };
    filterPage();
  });
  table.addEventListener('click', event => {
    const trigger = event.target.closest('[data-rule-detail], [data-rule-toggle]');
    if (!trigger) return;
    const rule = rules.find(entry => entry.id === trigger.closest('tr').dataset.rule);
    if (trigger.hasAttribute('data-rule-detail')) {
      drawer.querySelector('h2').textContent = rule.title;
      drawer.querySelector('[data-rule-id]').textContent = rule.id;
      drawer.querySelector('[data-rule-status]').textContent = status[rule.state][0];
      drawer.querySelector('[data-rule-hook]').textContent = rule.hook;
      drawer.querySelector('[data-rule-endpoint]').textContent = rule.endpoint || '未填写';
      drawer.querySelector('[data-rule-count]').textContent = rule.count.toLocaleString();
      KilnUI.drawer.open(drawer.id, trigger);
    } else {
      rule.state = rule.state === 'paused' ? 'active' : 'paused';
      render();
      tbody.querySelector(`[data-rule="${rule.id}"] [data-rule-toggle]`)?.focus();
    }
  });
  document.getElementById('tpl-density-btn').onclick = event => {
    const compact = table.dataset.density !== 'compact';
    table.dataset.density = compact ? 'compact' : 'standard';
    event.currentTarget.textContent = compact ? '切换标准密度' : '切换紧凑密度';
  };

  function selectedRules() {
    return new Set([...tbody.querySelectorAll('[data-kiln-row-check]:checked')].map(check => check.value));
  }
  document.getElementById('tpl-bulk-pause').onclick = () => {
    const ids = selectedRules();
    rules.filter(rule => ids.has(rule.id)).forEach(rule => { rule.state = 'paused'; });
    render();
    search.focus();
  };
  document.getElementById('tpl-bulk-delete').onclick = async event => {
    const ids = selectedRules();
    if (!ids.size || !await KilnUI.confirm({
      title: '删除所选规则？', body: '将从此演示中移除 ' + ids.size + ' 条规则。', confirmLabel: '删除', danger: true,
    }, event.currentTarget)) return;
    for (let index = rules.length - 1; index >= 0; index--) {
      if (ids.has(rules[index].id)) rules.splice(index, 1);
    }
    render();
    search.focus();
  };
  document.getElementById('tpl-create-form').onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget;
    const title = form.elements.title.value.trim();
    if (!title) {
      form.elements.title.focus();
      return;
    }
    const rule = { id: 'rule-' + nextId++, title, hook: form.elements.hook.value, endpoint: form.elements.endpoint.value, state: 'active', count: 0 };
    rules.unshift(rule);
    search.value = '';
    filter = 'all';
    sort = undefined;
    table.querySelectorAll('[aria-sort]').forEach(cell => cell.setAttribute('aria-sort', 'none'));
    tabs.querySelector('[data-value="all"]').click();
    filterPage();
    form.reset();
    KilnUI.modal.close();
  };
  render();
});
