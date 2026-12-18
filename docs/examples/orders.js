/* Host-owned query, durable receipts and drafts. Kiln owns layout, selection and focus traps. */
(() => {
  const root = document.querySelector('[data-orders]');
  if (!root) return;
  const ui = window.KilnUI;
  const $ = selector => root.querySelector(selector);
  const list = $('[data-kiln-table-select]');
  const rows = $('[data-rows]');
  const filters = $('[data-query]');
  const fields = filters?.elements;
  const error = $('[data-list-error]');
  const task = $('[data-task]');
  const retry = $('[data-retry]');
  const archive = $('[data-archive]');
  const lab = $('#order-lab');
  const workspace = root.hasAttribute('data-edit-id');
  const editor = workspace ? root : $('#order-editor');
  const report = $('#order-report');
  const heading = $('#kiln-main');
  const money = cents => '¥' + (cents / 100).toFixed(2);
  const keys = ['q', 'status', 'sort', 'from', 'to', 'p'];
  const defaults = { q: '', status: '', sort: 'asc', from: '', to: '', p: 1 };
  let page, lastQuery, selected = [], reading = 0, stale = true, processing = false, opening = 0;
  let active, pending, conflict, saving = false;

  async function request(op, params = {}) {
    const response = await fetch(root.dataset.orders, {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: {
        'Content-Type': 'application/json', 'X-Kiln-Example': 'orders',
        'X-Kiln-Nonce': root.dataset.nonce, 'X-Request-ID': crypto.randomUUID(),
      },
      body: JSON.stringify({ op, generation: page?.generation, ...params }),
    });
    if (response.status === 403) return { denied: true, error: '无访问权限或登录已过期，请重新登录。' };
    if (!response.ok) throw new Error('读取失败，请重试。');
    const data = await response.json();
    if (!data || typeof data !== 'object') throw new Error('服务返回异常。');
    return data;
  }

  if (root.hasAttribute('data-overview')) {
    setupOverview();
    return;
  }

  const note = editor.querySelector('textarea');
  const form = editor.querySelector('form');
  const save = editor.querySelector('[type=submit]');
  const verify = editor.querySelector('[data-verify]');
  const saved = editor.querySelector('[data-save-state]');
  const detailBody = editor.querySelector('[data-detail-body]');
  const state = editor.querySelector('[data-detail-state]');
  const readAgain = editor.querySelector('[data-read-again]');

  function preview() {
    if (!workspace || !active) return;
    $('[data-preview-title]').textContent = active.title;
    const dirty = ui.forms.isDirty(form);
    $('[data-preview-status]').textContent = dirty ? '未保存' : active.readonly ? '仅查看' : '已保存';
    editor.querySelectorAll('[data-preview-field]').forEach(output => {
      const key = output.dataset.previewField;
      output.textContent = (form.elements.namedItem(key)?.value ?? active[key]) || '暂无备注';
    });
  }
  form.addEventListener('input', preview);
  form.addEventListener('change', preview);

  function controls() {
    const readonly = !!active?.readonly;
    note.readOnly = readonly || saving || !!pending;
    save.hidden = readonly || !active || !!pending;
    save.disabled = saving || !ui.forms.isDirty(form);
    verify.hidden = !pending || saving;
    if (workspace) {
      $('[data-kiln-preview-toggle]').hidden = !active;
      for (const field of [form.elements.method, form.elements.slot]) field.disabled = readonly;
      form.querySelector('[data-kiln-edit]').inert = saving || !!pending;
      preview();
    } else {
      form.querySelector('[data-kiln-drawer-close]').textContent = readonly ? '关闭' : '取消';
    }
    if (saving) editor.setAttribute('aria-busy', 'true');
    else editor.removeAttribute('aria-busy');
  }
  form.addEventListener('kiln:dirty-change', controls);
  async function read(id) {
    const token = ++opening;
    active = pending = conflict = null;
    detailBody.hidden = readAgain.hidden = true;
    saved.textContent = '';
    state.textContent = '正在读取订单…';
    controls();
    try {
      const row = await request(workspace ? 'open' : 'detail', { id });
      if (row.delay) await new Promise(resolve => setTimeout(resolve, 900));
      if (token !== opening) return;
      if (row.error || row.id !== id) {
        state.textContent = row.error || '无法读取这笔订单。';
        readAgain.hidden = !!(row.denied || row.missing);
        readAgain.onclick = () => read(id);
        return;
      }
      active = row;
      if (workspace) {
        page = { generation: row.generation };
        for (const key of ['method', 'slot']) {
          const field = form.elements.namedItem(key);
          field.value = row[key];
          field.disabled = row.readonly;
          field.dispatchEvent(new Event('change'));
        }
      } else {
        const url = new URL(location.href);
        url.searchParams.set('kiln_edit', row.id);
        url.hash = 'kiln-main';
        const link = editor.querySelector('[data-open-workspace]');
        link.href = url.href;
        link.textContent = row.readonly ? '打开交付单预览' : '打开独立编辑与预览';
      }
      state.textContent = row.date + ' · ' + row.buyer + (row.readonly ? ' · 仅查看' : '');
      editor.querySelector('[data-product]').textContent = row.title;
      editor.querySelector('.kiln-table__status').textContent = row.status;
      editor.querySelector('.kiln-table__value').textContent = money(row.amount);
      editor.querySelector('[data-dimensions]').hidden = !row.drawing;
      editor.querySelector('[data-dimensions] svg').toggleAttribute('hidden', row.missing);
      editor.querySelector('[data-dimension-label]').textContent = row.missing ? '暂无尺寸信息' : '净宽 1800 mm · 高 2000 mm · 向右开启';
      note.defaultValue = note.value = row.note;
      ui.forms.markClean(form);
      detailBody.hidden = false;
      if (!workspace) editor.querySelector('.kiln-drawer__body').scrollTop = 0;
      controls();
    } catch (err) {
      if (token !== opening) return;
      state.textContent = err.name === 'Error' ? err.message : '读取失败。';
      readAgain.hidden = false;
      readAgain.onclick = () => read(id);
    }
  }
  async function saveNote(checkOnly) {
    if (saving || !active || active.readonly || (!checkOnly && (pending || !ui.forms.isDirty(form)))) return;
    if (!checkOnly && conflict) {
      if (!await ui.confirm({ title: '覆盖最新更改？', body: (workspace ? conflict.method + ' · ' + conflict.slot + '。' : '') + '当前备注为“' + conflict.note + '”。确认用你的草稿替换？', confirmLabel: '保存我的修改', warning: true })) return;
      active = conflict;
      conflict = null;
    }
    saving = true;
    saved.hidden = false;
    saved.textContent = '正在核对更改…';
    if (!checkOnly) {
      pending = { id: active.id, version: active.version, note: note.value };
      if (workspace) Object.assign(pending, { method: form.elements.method.value, slot: form.elements.slot.value });
    }
    controls();
    try {
      if (!checkOnly) {
        const result = await request('save', pending).catch(() => ({ unknown: true }));
        if (result.error && !result.conflict) {
          active.readonly = !!(result.readonly || result.denied);
          pending = null;
          saved.textContent = result.error + ' 草稿已保留。';
          return;
        }
      }
      const row = await request('detail', { id: pending.id });
      if (row.error || row.id !== pending.id) throw new Error();
      const sameDelivery = !workspace || (row.method === pending.method && row.slot === pending.slot);
      if (sameDelivery && row.note === pending.note && row.version > pending.version) {
        active = row;
        note.defaultValue = row.note;
        ui.forms.markClean(form);
        saved.textContent = workspace ? '交付安排和备注已保存并核对。' : '备注已保存并核对。';
        const target = page.rows?.find(item => item.id === row.id);
        if (target) {
          Object.assign(target, row);
          rows.querySelector('[data-detail="' + row.id + '"]').closest('tr').querySelector('[data-note]').textContent = row.note || '—';
        }
      } else if (row.version !== pending.version) {
        conflict = row;
        saved.textContent = '订单已被修改，草稿已保留。再次保存前请核对最新内容。';
      } else {
        saved.textContent = '保存未完成，已核对原值。草稿已保留，可重试。';
      }
      pending = null;
    } catch {
      saved.textContent = '保存结果待核实，草稿已保留。请重新核对。';
    } finally {
      saving = false;
      controls();
      saved.focus();
    }
  }
  form.onsubmit = e => { e.preventDefault(); saveNote(false); };
  verify.onclick = () => saveNote(true);

  if (workspace) {
    const back = new URL(location.href);
    back.searchParams.delete('kiln_edit');
    back.hash = 'order-' + root.dataset.editId;
    $('[data-return]').href = back.href;
    read(root.dataset.editId);
    return;
  }

  function setupOverview() {
    const summary = $('[data-summary]');
    const notice = $('[data-overview-error]');
    const refresh = $('[data-refresh]');
    const reload = $('[data-reload]');
    const rowsFor = url => {
      const target = new URL(root.dataset.overview, location.origin);
      target.searchParams.set('kiln_origin', 'overview');
      for (const [key, value] of Object.entries(url)) target.searchParams.set('kiln_' + key, value);
      return target.href;
    };
    $('[data-all]').href = rowsFor({});
    async function update() {
      if (refresh.disabled) return;
      const retrying = !notice.hidden;
      refresh.disabled = true;
      root.setAttribute('aria-busy', 'true');
      notice.hidden = true;
      $('[data-loading]').hidden = !summary.hidden;
      try {
        const data = await request('overview');
        if (data.denied) {
          summary.remove();
          $('[data-scope]').textContent = '';
          notice.querySelector('p').textContent = data.error;
          notice.hidden = false;
          refresh.hidden = reload.hidden = true;
          return;
        }
        if (data.error) throw new Error(data.error);
        $('[data-scope]').textContent = '全部 ' + data.counts[''] + ' 笔 · 演示日期 ' + data.today;
        for (const link of summary.querySelectorAll('[data-metric]')) {
          const status = link.dataset.metric;
          link.textContent = data.counts[status];
          link.setAttribute('aria-label', status + ' ' + data.counts[status] + ' 笔，查看列表');
          link.href = rowsFor({ status });
        }
        for (const section of summary.querySelectorAll('[data-feed]')) {
          const items = data[section.dataset.feed];
          const ul = section.querySelector('ul');
          ul.replaceChildren();
          section.querySelector('.kiln-empty').hidden = items.length > 0;
          for (const row of items) {
            const item = $('[data-feed-row]').content.firstElementChild.cloneNode(true);
            item.querySelector('a').href = rowsFor({ q: row.id });
            item.querySelector('a').textContent = row.id + ' · ' + row.title;
            item.querySelector('p').textContent = row.date + ' · ' + row.status;
            item.querySelector('.kiln-num').textContent = money(row.amount);
            ul.append(item);
          }
        }
        summary.hidden = false;
        refresh.hidden = false;
        if (retrying) heading.focus();
      } catch {
        refresh.hidden = true;
        notice.hidden = false;
        if (retrying || !summary.hidden) reload.focus();
        notice.querySelector('p').textContent = summary.hidden ? '暂时无法读取订单概览。' : '刷新失败，仍显示上次读取的统计和订单。';
      } finally {
        refresh.disabled = false;
        root.removeAttribute('aria-busy');
        $('[data-loading]').hidden = true;
      }
    }
    reload.onclick = refresh.onclick = update;
    update();
  }

  function updateActions() {
    archive.disabled = stale || processing || !selected.length || !!page?.readonly;
    retry.disabled = stale || processing || !!page?.readonly;
    $('[data-refresh]').disabled = processing;
    list.inert = processing;
  }
  list.addEventListener('kiln:selection-change', e => {
    selected = e.detail.values;
    updateActions();
  });
  $('[data-kiln-bulk-clear]').onclick = () => $('[data-kiln-select-all]').focus();

  function renderTask() {
    const batch = page.task;
    task.hidden = !batch;
    if (!batch) return;
    const failures = Object.entries(batch.failed);
    task.classList.toggle('kiln-notice--warning', failures.length > 0);
    task.classList.toggle('kiln-notice--success', !failures.length);
    $('[data-task-title]').textContent = '已归档 ' + batch.done.length + ' 笔' +
      (failures.length ? '，另有 ' + failures.length + ' 笔失败' : '');
    $('[data-task-result]').textContent = [
      batch.done.length ? '成功 ' + batch.done.join('、') : '',
      ...failures.map(([id, message]) => id + ' ' + message),
    ].filter(Boolean).join(' · ');
    retry.hidden = page.readonly || !failures.length;
  }

  function rowFor(row, keep) {
    const tr = $('#order-row').content.firstElementChild.cloneNode(true);
    const cell = selector => tr.querySelector(selector);
    const check = cell('[data-kiln-row-check]');
    if (page.readonly) check.parentElement.remove();
    else {
      check.value = row.id;
      check.disabled = row.status === '已归档';
      check.checked = !check.disabled && keep.includes(row.id);
      check.setAttribute('aria-label', '选择订单 ' + row.id);
    }
    cell('[data-detail]').dataset.detail = row.id;
    cell('[data-detail]').id = 'order-' + row.id;
    cell('[data-detail]').textContent = row.id;
    cell('[data-title]').textContent = row.title;
    cell('.kiln-table__summary').textContent = row.buyer + ' · ' + row.date;
    cell('.kiln-status').textContent = row.status;
    cell('.kiln-status').classList.add({
      '已付款': 'kiln-status--success', '待处理': 'kiln-status--warning', '已归档': 'kiln-status--neutral',
    }[row.status]);
    cell('.kiln-table__value').textContent = money(row.amount);
    cell('[data-buyer]').textContent = row.buyer;
    cell('[data-date]').textContent = row.date;
    cell('[data-note]').textContent = row.note || '—';
    return tr;
  }

  function toggleDates(show) {
    $('#order-dates').hidden = !show;
    $('[data-date-toggle]').setAttribute('aria-expanded', String(show));
  }

  function render(keep) {
    const { query, counts, total, size } = page;
    const url = new URL(location.href);
    for (const key of keys) {
      const value = query[key];
      if (value === defaults[key]) url.searchParams.delete('kiln_' + key);
      else url.searchParams.set('kiln_' + key, value);
      if (key !== 'p') fields[key].value = value;
    }
    history.replaceState(history.state, '', url);
    for (const option of fields.status.options) {
      option.textContent = (option.value || '全部') + ' (' + counts[option.value] + ')';
    }
    for (const select of [fields.status, fields.sort]) select.dispatchEvent(new Event('change'));
    toggleDates(!!(query.from || query.to));
    $('[data-date-toggle] span').textContent = query.from || query.to ? '日期 · 已筛选' : '日期';
    $('#date-error').textContent = '';
    fields.to.removeAttribute('aria-invalid');
    lab.querySelector('select').value = page.scenario;
    lab.querySelector('select').dispatchEvent(new Event('change'));
    list.hidden = false;
    filters.hidden = page.empty;
    $('[data-master]').hidden = page.readonly;
    $('[data-kiln-select-all]').disabled = !page.rows.some(row => row.status !== '已归档') || page.readonly;
    rows.replaceChildren(...page.rows.map(row => rowFor(row, keep)));
    list.dispatchEvent(new Event('kiln:table-sync'));
    $('.kiln-table-wrap').hidden = !total;
    $('[data-empty]').hidden = !!total;
    $('[data-empty]').textContent = page.empty ? '暂无订单。' : '没有符合条件的订单，请调整条件或重置。';
    $('.kiln-table-foot').hidden = !total;
    $('[data-report]').hidden = !total;
    const start = (page.page - 1) * size;
    $('[data-range]').textContent = total ? (start + 1) + '–' + (start + page.rows.length) + ' / 共 ' + total + ' 笔' : '';
    $('[data-page]').textContent = page.page + ' / ' + page.pages;
    $('[data-prev]').disabled = page.page === 1;
    $('[data-next]').disabled = page.page >= page.pages;
    renderTask();
  }

  function forgetOrders() {
    ++opening;
    page = active = pending = conflict = null;
    selected = [];
    rows.replaceChildren();
    list.dispatchEvent(new Event('kiln:table-sync'));
    report.querySelector('tbody').replaceChildren();
    list.hidden = task.hidden = $('[data-report]').hidden = true;
    for (const selector of ['[data-task-title]', '[data-task-result]', '[data-range]', '[data-page]']) {
      $(selector).textContent = '';
    }
    for (const option of fields.status.options) option.textContent = option.value || '全部状态';
    fields.status.dispatchEvent(new Event('change'));
    editor.querySelector('h2').textContent = '订单详情';
    for (const element of editor.querySelectorAll('[data-product], .kiln-table__status, .kiln-table__value, [data-detail-state], [data-save-state]')) {
      element.textContent = '';
    }
    note.defaultValue = note.value = '';
    ui.forms.markClean(form);
  }

  function showError(message, denied = false) {
    if (denied) {
      forgetOrders();
      stale = true;
    }
    error.hidden = false;
    $('[data-error-text]').textContent = message;
    $('[data-reload]').hidden = denied;
    error.focus();
  }

  async function load(query, { focus, message = '', clear = false } = {}) {
    const token = ++reading;
    lastQuery = query;
    stale = true;
    updateActions();
    list.setAttribute('aria-busy', 'true');
    error.hidden = true;
    $('[data-loading]').hidden = !!page;
    try {
      const result = await request('list', { query });
      if (token !== reading) return;
      if (result.error) {
        if (result.denied) return showError(result.error, true);
        throw new Error(result.error);
      }
      const keep = !clear && page?.generation === result.generation &&
        JSON.stringify(page.query) === JSON.stringify(result.query) ? selected : [];
      page = result;
      stale = false;
      render(keep);
      if (message) showError(message);
      else if (focus === 'search') fields.q.focus();
      else if (focus === 'task' && page.task) task.focus();
      else if (focus === 'page') ($('[data-detail]') || heading).focus();
      else if (token === 1 && location.hash.startsWith('#order-')) {
        const target = document.getElementById(location.hash.slice(1)) || $('[data-detail]') || heading;
        target.focus();
        target.scrollIntoView({ block: 'center' });
      }
    } catch (err) {
      if (token !== reading) return;
      const previous = page ? '仍显示上次结果（第 ' + page.page + ' 页），已暂停归档。' : '';
      showError(message + (err.name === 'Error' ? err.message : '订单读取失败。') + previous);
    } finally {
      if (token === reading) {
        list.removeAttribute('aria-busy');
        $('[data-loading]').hidden = true;
        updateActions();
      }
    }
  }

  function applyQuery() {
    const query = Object.fromEntries(new FormData(filters));
    if (query.from && query.to && query.from > query.to) {
      toggleDates(true);
      fields.to.setAttribute('aria-invalid', 'true');
      $('#date-error').textContent = '结束日不能早于起始日。';
      fields.to.focus();
      return;
    }
    load({ ...query, p: 1 });
  }
  filters.onsubmit = e => { e.preventDefault(); applyQuery(); };
  filters.onchange = e => {
    if (e.target.matches('select')) applyQuery();
  };
  $('[data-date-toggle]').onclick = () => toggleDates($('#order-dates').hidden);
  root.querySelectorAll('[data-days]').forEach(button => {
    button.onclick = () => {
      const date = new Date(page.today + 'T00:00:00Z');
      fields.to.value = page.today;
      date.setUTCDate(date.getUTCDate() - Number(button.dataset.days) + 1);
      fields.from.value = date.toISOString().slice(0, 10);
      applyQuery();
    };
  });
  $('[data-clear]').onclick = () => load(defaults, { focus: 'search', clear: true });
  $('[data-refresh]').onclick = () => load(stale ? lastQuery : page?.query || lastQuery);
  $('[data-reload]').onclick = () => load(lastQuery, { focus: 'page' });
  $('[data-prev]').onclick = () => load({ ...page.query, p: page.page - 1 }, { focus: 'page' });
  $('[data-next]').onclick = () => load({ ...page.query, p: page.page + 1 }, { focus: 'page' });

  async function batch(again) {
    if (processing || stale || page.readonly) return;
    const ids = again ? Object.keys(page.task.failed) : [...selected];
    if (!ids.length) return;
    processing = true;
    try {
      if (!again && !await ui.confirm({
        title: '归档所选订单？', warning: true, confirmLabel: '确认归档',
        body: '将本页选中的 ' + ids.length + ' 笔订单移入已归档。归档后仅可查看。\n' + ids.join('、'),
      })) return;
      updateActions();
      const result = await request('archive', { ids, query: page.query, retry: again ? page.task.key : '' })
        .catch(() => ({ unknown: true }));
      if (result.denied) return showError(result.error, true);
      // Never replay an ambiguous write. Read the persisted receipt and row states.
      const before = page.task;
      await load(page.query, { focus: 'task', message: result.error, clear: true });
      if (result.unknown && page && !stale && (!page.task || JSON.stringify(before) === JSON.stringify(page.task))) {
        showError('归档结果待核实，请刷新核对订单状态。');
      }
    } finally {
      processing = false;
      updateActions();
    }
  }
  archive.onclick = () => batch(false);
  retry.onclick = () => batch(true);

  rows.onclick = e => {
    const button = e.target.closest('[data-detail]');
    if (!button || processing || list.getAttribute('aria-busy') === 'true') return;
    const id = button.dataset.detail;
    editor.querySelector('h2').textContent = '订单 ' + id;
    ui.drawer.open(editor, button);
    read(id);
  };
  editor.addEventListener('kiln:modal-close', () => {
    ++opening;
    if (active?.readonly && page && !page.readonly && active.status !== '已归档') load(page.query, { focus: 'page' });
  });

  $('[data-report]').onclick = e => {
    const body = report.querySelector('tbody');
    body.replaceChildren();
    for (const item of page.rows) {
      const tr = body.insertRow();
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = item.id;
      tr.append(th);
      const paid = item.paid ? item.amount : 0;
      for (const value of [item.amount, 0, 0, item.amount, paid, item.amount - paid]) {
        tr.insertCell().textContent = money(value);
      }
    }
    ui.modal.open(report, e.currentTarget);
    ui.init(report);
  };

  lab.querySelector('[data-reset]').onclick = async e => {
    const button = e.currentTarget;
    if (processing || button.disabled) return;
    button.disabled = true;
    lab.setAttribute('aria-busy', 'true');
    try {
      const result = await request('reset', { scenario: lab.querySelector('select').value });
      if (!result.reset) throw new Error();
      forgetOrders();
      lab.removeAttribute('aria-busy');
      ui.modal.close();
      await load(defaults, { focus: 'page', clear: true });
    } catch {
      lab.querySelector('[data-reset-error]').textContent = '复位失败，请重试。';
    } finally {
      lab.removeAttribute('aria-busy');
      button.disabled = false;
    }
  };

  const params = new URLSearchParams(location.search);
  load(Object.fromEntries(keys.map(key => [key, params.get('kiln_' + key) || defaults[key]])));
})();
