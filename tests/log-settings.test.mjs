import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const script = fs.readFileSync(new URL('../docs/examples/log-settings.js', import.meta.url), 'utf8');

function fixture() {
  const calls = [];
  const handlers = {};
  const logging = { checked: false, focus() {} };
  const days = new EventTarget();
  const save = { focus() {} };
  const discard = { addEventListener: (_, handler) => { handlers.discard = handler; } };
  const notice = { dataset: {}, classList: { toggle() {} }, querySelector() { return this; } };
  const saved = { logging: true, days: 30 };
  let dirty = true;
  days.options = [7, 30, 90].map(value => ({
    get selected() { return days.value === String(value); },
    defaultSelected: value === 30,
    value: String(value),
  }));
  days.value = '90';
  const form = {
    dataset: { logSettings: 'async', draft: 'null' },
    elements: { logging, days },
    closest: () => ({ querySelector: () => notice }),
    querySelector: selector => selector === '[data-discard]' ? discard : save,
    addEventListener: (type, listener) => { handlers[type] = listener; },
    setAttribute() {},
    reset() {
      days.value = days.options.find(option => option.defaultSelected).value;
      logging.checked = logging.defaultChecked;
    },
  };
  const ui = {
    forms: { isDirty: () => dirty, markClean: () => { dirty = false; } },
    confirm: async () => true,
    toast: { show() {} },
  };
  const fetch = async (_, { method }) => {
    calls.push(method);
    if (method === 'POST') throw new Error('response lost');
    return { ok: true, json: async () => saved };
  };
  vm.runInNewContext(script, {
    document: { querySelector: () => form }, window: { KilnUI: ui, addEventListener() {} },
    FormData: class {
      has() { return logging.checked; }
      get() { return days.value; }
    },
    fetch, AbortSignal, Event,
  });
  return { calls, saved, handlers, days, logging, notice, save, submit: () => handlers.submit({ preventDefault() {} }) };
}

test('a lost response requires readback, double submit is ignored and discard uses the new defaults', async () => {
  const f = fixture();
  Object.assign(f.saved, { logging: false, days: 90 });
  await Promise.all([f.submit(), f.submit()]);
  assert.deepEqual(f.calls, ['POST', 'GET']);
  assert.equal(f.save.disabled, true);
  assert.match(f.notice.textContent, /已保存/);
  f.days.value = '7';
  f.logging.checked = true;
  await f.handlers.discard();
  assert.equal(f.days.value, '90');
  assert.equal(f.logging.checked, false);
  assert.equal(f.calls.length, 2);
});

test('a failed write keeps the draft dirty and leaves the last confirmed reset value alone', async () => {
  const f = fixture();
  await f.submit();
  assert.deepEqual(f.calls, ['POST', 'GET']);
  assert.equal(f.days.value, '90');
  assert.equal(f.save.disabled, false);
  assert.match(f.notice.textContent, /未保存/);
  await f.handlers.discard();
  assert.equal(f.days.value, '30');
});
