(() => {
  const root = document.getElementById('members');
  const byId = id => root.querySelector('#' + id);
  const rows = byId('rows');
  const search = byId('search');
  const statuses = byId('statuses');
  const drawer = byId('member-detail');
  // Kiln 将抽屉移到 Portal，后续打开仍应从抽屉内部查找字段。
  const detail = id => drawer.querySelector('#' + id);
  const form = detail('editor');
  const note = detail('note');
  const save = detail('save');
  const error = detail('save-error');
  const noteKey = member => 'members.note.' + member.id;
  const statusLabel = member => member.active ? '启用' : '停用';
  let members = [];
  let selected;
  let filter = 'all';

  function displayNote(member) {
    const preview = member.note || '暂无备注';
    member.row.querySelector('[data-note]').textContent = preview;
    member.row.querySelector('.kiln-table__summary').textContent = preview;
  }

  function createMember(record) {
    const row = byId('member-row').content.firstElementChild.cloneNode(true);
    const member = { ...record, row };
    const trigger = row.querySelector('button');
    trigger.textContent = member.name;
    trigger.setAttribute('aria-label', '查看 ' + member.name + ' 的详情');
    row.querySelector('.kiln-table__cell-sub').textContent = member.id;
    row.querySelector('.kiln-table__value').textContent = member.role;
    const status = row.querySelector('.kiln-status');
    status.textContent = statusLabel(member);
    status.classList.add(member.active ? 'kiln-status--success' : 'kiln-status--neutral');
    row.addEventListener('click', () => openDetail(member, trigger));
    displayNote(member);
    return member;
  }

  function filterRows() {
    const query = search.value.trim().toLowerCase();
    const counts = { all: 0, active: 0, inactive: 0 };
    for (const member of members) {
      const matches = [member.name, member.id, member.role].some(value => value.toLowerCase().includes(query));
      const state = member.active ? 'active' : 'inactive';
      if (matches) {
        counts.all++;
        counts[state]++;
      }
      member.row.hidden = !matches || (filter !== 'all' && filter !== state);
    }
    for (const tab of statuses.querySelectorAll('button')) {
      tab.querySelector('.kiln-card__tab-count').textContent = counts[tab.dataset.value];
    }
    byId('count').textContent = '共 ' + counts[filter] + ' 人';
    byId('table-wrap').hidden = counts[filter] === 0;
    byId('no-results').hidden = counts[filter] !== 0;
  }

  function readNotes() {
    try {
      const values = members.map(member => localStorage.getItem(noteKey(member)) ?? member.note);
      members.forEach((member, index) => {
        member.note = values[index];
        displayNote(member);
      });
      byId('storage-error').hidden = true;
    } catch {
      byId('storage-error').hidden = false;
    }
  }

  async function load() {
    byId('loading').hidden = false;
    byId('load-error').hidden = true;
    try {
      const response = await fetch('./members.json');
      if (!response.ok) throw new Error('成员列表请求失败');
      const records = await response.json();
      if (!Array.isArray(records) || records.some(m => !m.id || typeof m.active !== 'boolean' ||
        [m.id, m.name, m.role, m.note].some(value => typeof value !== 'string')) ||
        new Set(records.map(m => m.id)).size !== records.length) throw new Error('成员数据无效');
      members = records.map(createMember);
    } catch {
      byId('load-error').hidden = false;
      byId('retry').focus();
      return;
    } finally {
      byId('loading').hidden = true;
    }
    if (!members.length) {
      byId('empty').hidden = false;
      return;
    }
    readNotes();
    rows.append(...members.map(member => member.row));
    filterRows();
    byId('list').hidden = false;
    KilnUI.init(rows);
  }

  function openDetail(member, trigger) {
    selected = member;
    detail('name').textContent = member.name;
    detail('member-id').textContent = member.id;
    detail('role').textContent = member.role;
    detail('status').textContent = statusLabel(member);
    note.defaultValue = note.value = member.note;
    note.readOnly = !byId('storage-error').hidden;
    detail('note-hint').textContent = note.readOnly ? '本地备注读取失败，暂时只读。' : '仅保存在当前浏览器中。';
    error.hidden = true;
    save.disabled = true;
    save.hidden = note.readOnly;
    KilnUI.forms.markClean(form);
    KilnUI.drawer.open(drawer, trigger);
  }

  form.addEventListener('input', () => {
    save.disabled = note.readOnly || note.value === note.defaultValue;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!selected || save.disabled || note.readOnly) return;
    const key = noteKey(selected);
    const draft = note.value;
    try {
      localStorage.setItem(key, draft);
      if (localStorage.getItem(key) !== draft) throw new Error('备注回读不一致');
    } catch {
      error.hidden = false;
      note.focus();
      return;
    }
    selected.note = draft;
    displayNote(selected);
    note.defaultValue = draft;
    error.hidden = true;
    save.disabled = true;
    KilnUI.forms.markClean(form);
    KilnUI.drawer.requestClose();
    KilnUI.toast.show({ type: 'success', title: '备注已保存' });
  });

  search.addEventListener('input', filterRows);
  statuses.addEventListener('kiln:change', event => {
    filter = event.detail.value;
    filterRows();
  });
  byId('reset').addEventListener('click', () => {
    search.value = '';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    statuses.querySelector('[data-value="all"]').click();
    search.focus();
  });
  byId('retry').addEventListener('click', load);
  byId('read-notes').addEventListener('click', () => {
    readNotes();
    if (byId('storage-error').hidden) search.focus();
  });
  load();
})();
