// One form, two transports. The HTML defaults always reflect the last verified read.
(() => {
  const form = document.querySelector('form[data-log-settings]');
  if (!form) return;
  const ui = window.KilnUI;
  const root = form.closest('.kiln-admin');
  const notice = root.querySelector('[data-result]');
  const { logging, days } = form.elements;
  const extra = form.elements.extended ? ['level', 'mask', 'limit', 'threshold'] : [];
  const save = form.querySelector('[type=submit]');
  const discard = form.querySelector('[data-discard]');
  let busy = false;

  function syncButtons() {
    save.disabled = discard.disabled = busy || !ui.forms.isDirty(form);
  }

  function setBusy(value) {
    busy = value;
    form.inert = value;
    form.setAttribute('aria-busy', String(value));
    save.textContent = value ? '正在保存…' : '保存更改';
    syncButtons();
  }

  function apply(values, confirmed) {
    logging.checked = values.logging;
    days.value = String(values.days);
    for (const name of extra) {
      const field = form.elements.namedItem(name);
      if (name === 'mask') {
        field.checked = values.mask;
        if (confirmed) field.defaultChecked = field.checked;
      } else {
        field.value = String(values[name]);
        if (field.options) {
          if (confirmed) for (const option of field.options) option.defaultSelected = option.selected;
          field.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (confirmed) field.defaultValue = field.value;
      }
    }
    if (confirmed) {
      logging.defaultChecked = logging.checked;
      for (const option of days.options) option.defaultSelected = option.selected;
      ui.forms.markClean(form);
    }
    days.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function report(success, message) {
    notice.classList.toggle('kiln-notice--success', success);
    notice.classList.toggle('kiln-notice--danger', !success);
    notice.querySelector('.kiln-notice__content').textContent = message;
    notice.hidden = false;
  }

  form.addEventListener('kiln:dirty-change', syncButtons);
  function clearNotice() {
    notice.hidden = true;
    if (!notice.dataset.field) return;
    const field = form.elements.namedItem(notice.dataset.field);
    field.removeAttribute('aria-invalid');
    form.querySelector('#log-error')?.remove();
    if (field.dataset.hint) field.setAttribute('aria-describedby', field.dataset.hint);
    else field.removeAttribute('aria-describedby');
    notice.dataset.field = '';
  }
  function focusError(name) {
    const field = form.elements.namedItem(name);
    if (!field) return;
    const group = field.closest('.kiln-field, .kiln-setting-row');
    const error = document.createElement('span');
    error.className = 'kiln-error';
    error.id = 'log-error';
    error.textContent = notice.querySelector('.kiln-notice__content').textContent;
    group.append(error);
    notice.dataset.field = name;
    field.dataset.hint = field.getAttribute('aria-describedby') || '';
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', error.id);
    const target = group.querySelector('.kiln-listbox__trigger') || field;
    target.focus();
    target.scrollIntoView({ block: 'center' });
  }

  function validate(data) {
    for (const [name, label] of [['limit', '日志上限'], ['threshold', '提醒阈值']]) {
      if (!/^[1-9][0-9]{0,4}$/.test(data.get(name))) return [name, label + '应为 1 至 99999 的整数。'];
    }
    if (Number(data.get('threshold')) > Number(data.get('limit'))) return ['threshold', '提醒阈值不能超过日志上限。'];
  }
  form.addEventListener('input', clearNotice);
  form.addEventListener('change', clearNotice);
  discard.addEventListener('click', async () => {
    if (busy || !(await ui.confirm({
      root, title: '放弃未保存的修改？', body: '将恢复上次保存的设置，不会删除已有日志。',
      confirmLabel: '放弃修改', cancelLabel: '继续编辑',
    }, discard))) return;
    form.reset();
    clearNotice();
    logging.focus();
    ui.toast.show({ root, type: 'info', title: '已恢复上次保存的设置' });
  });

  async function request(method, body) {
    const response = await fetch(form.action, {
      method, body, cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { 'X-Kiln-Example': 'logs' },
    });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }

  form.addEventListener('submit', async (event) => {
    if (busy || !ui.forms.isDirty(form)) {
      event.preventDefault();
      return;
    }
    const data = new FormData(form);
    clearNotice();
    const error = extra.length && validate(data);
    if (error) {
      event.preventDefault();
      report(false, error[1]);
      focusError(error[0]);
      return;
    }
    setBusy(true);
    if (form.dataset.logSettings === 'native') return;
    event.preventDefault();
    try {
      // A lost response can still mean the write was committed.
      try { await request('POST', data); } catch { /* read before retrying */ }
      const saved = await request('GET');
      const differs = extra.some(name => name === 'mask' ? saved.mask !== data.has(name) : String(saved[name]) !== data.get(name));
      if (differs || saved.logging !== data.has('logging') || saved.days !== Number(data.get('days'))) {
        report(false, '设置未保存，请重试。');
        return;
      }
      apply(saved, true);
      report(true, '日志设置已保存。');
    } catch {
      report(false, '暂时无法确认保存结果。请恢复连接后核对设置，当前输入已保留。');
    } finally {
      setBusy(false);
      (save.disabled ? logging : save).focus();
    }
  });

  function mount() {
    // The core has established the stored baseline before we restore a failed POST.
    const draft = JSON.parse(form.dataset.draft);
    if (draft) {
      const name = notice.dataset.field;
      notice.dataset.field = '';
      apply(draft, false);
      if (name) focusError(name);
      notice.hidden = false;
    }
    syncButtons();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
  window.addEventListener('pageshow', (event) => { if (event.persisted) setBusy(false); });
})();
