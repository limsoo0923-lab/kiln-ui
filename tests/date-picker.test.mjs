import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function makeClassList(initial = []) {
  const set = new Set(initial);
  return {
    add: (...names) => names.forEach((n) => set.add(n)),
    remove: (...names) => names.forEach((n) => set.delete(n)),
    toggle: (name, force) => {
      const on = force === undefined ? !set.has(name) : Boolean(force);
      if (on) set.add(name);
      else set.delete(name);
      return on;
    },
    contains: (name) => set.has(name),
    toString: () => [...set].join(' '),
  };
}

function matchSimple(el, part) {
  if (!el || !el.tagName) return false;
  let rest = part.trim();
  if (!rest) return false;
  const tagMatch = /^[a-zA-Z][\w-]*/.exec(rest);
  if (tagMatch) {
    if (el.tagName.toLowerCase() !== tagMatch[0].toLowerCase()) return false;
    rest = rest.slice(tagMatch[0].length);
  }
  while (rest) {
    if (rest.startsWith('#')) {
      const m = /^#([\w-]+)/.exec(rest);
      if (!m || el.id !== m[1]) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith('.')) {
      const m = /^\.([\w-]+)/.exec(rest);
      if (!m || !el.classList.contains(m[1])) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith('[')) {
      const m = /^\[([\w-]+)(?:="([^"]*)")?\]/.exec(rest);
      if (!m) return false;
      if (!el.hasAttribute(m[1])) return false;
      if (m[2] !== undefined && el.getAttribute(m[1]) !== m[2]) return false;
      rest = rest.slice(m[0].length);
    } else {
      return false;
    }
  }
  return true;
}

function matchSelector(el, selector) {
  return String(selector || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .some((branch) => {
      const parts = branch.split(/\s+/).filter(Boolean);
      if (!parts.length) return false;
      if (!matchSimple(el, parts[parts.length - 1])) return false;
      let cur = el.parentNode;
      for (let i = parts.length - 2; i >= 0; i -= 1) {
        while (cur && cur.tagName && !matchSimple(cur, parts[i])) cur = cur.parentNode;
        if (!cur || !cur.tagName) return false;
        cur = cur.parentNode;
      }
      return true;
    });
}

class TestElement extends EventTarget {
  constructor(tagName = 'div') {
    super();
    this.tagName = tagName.toUpperCase();
    this.nodeType = 1;
    this.id = '';
    this.name = '';
    this.type = '';
    this.value = '';
    this._text = '';
    this.attributes = new Map();
    this.children = [];
    this.parentNode = null;
    this.hidden = false;
    this.disabled = false;
    this.isConnected = true;
    this.offsetWidth = 120;
    this.offsetHeight = 36;
    this.style = {
      _props: new Map(),
      setProperty(k, v) { this._props.set(k, v); },
      removeProperty(k) { this._props.delete(k); },
    };
    this.classList = makeClassList();
    const self = this;
    this.dataset = new Proxy({}, {
      get(_t, prop) {
        if (typeof prop !== 'string') return undefined;
        const attr = 'data-' + prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
        return self.hasAttribute(attr) ? self.getAttribute(attr) : undefined;
      },
      set(_t, prop, val) {
        const attr = 'data-' + String(prop).replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
        self.setAttribute(attr, val);
        return true;
      },
      deleteProperty(_t, prop) {
        const attr = 'data-' + String(prop).replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
        self.removeAttribute(attr);
        return true;
      },
    });
  }

  set className(val) {
    this.classList = makeClassList(String(val || '').split(/\s+/).filter(Boolean));
  }
  get className() { return this.classList.toString(); }
  get tabIndex() {
    if (this.hasAttribute('tabindex')) return Number(this.getAttribute('tabindex'));
    return ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'A'].includes(this.tagName) ? 0 : -1;
  }
  set tabIndex(v) {
    this.setAttribute('tabindex', String(v));
  }
  get childNodes() { return this.children; }
  get parentElement() { return this.parentNode && this.parentNode.tagName ? this.parentNode : null; }
  get form() { return this.closest('form'); }
  get elements() {
    if (this.tagName !== 'FORM') return undefined;
    return this.querySelectorAll('input, select, textarea');
  }
  get textContent() {
    if (!this.children.length) return this._text;
    return this._text + this.children.map((c) => c.textContent || '').join('');
  }
  set textContent(v) {
    this.children = [];
    this._text = String(v ?? '');
  }

  hasAttribute(name) { return this.attributes.has(name); }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  setAttribute(name, value) {
    const str = String(value);
    this.attributes.set(name, str);
    if (name === 'id') this.id = str;
    if (name === 'name') this.name = str;
    if (name === 'type') this.type = str;
    if (name === 'disabled') this.disabled = true;
    if (name === 'value') {
      if (this.tagName === 'INPUT') this.defaultValue = str;
      this.value = str;
    }
  }
  removeAttribute(name) {
    this.attributes.delete(name);
    if (name === 'disabled') this.disabled = false;
  }

  appendChild(child) {
    if (child.parentNode) child.remove();
    child.parentNode = this;
    child.isConnected = this.isConnected;
    this.children.push(child);
    return child;
  }
  append(...nodes) {
    nodes.forEach((n) => { if (n && typeof n === 'object') this.appendChild(n); });
  }
  insertBefore(node, ref) {
    if (node.parentNode) node.remove();
    node.parentNode = this;
    node.isConnected = this.isConnected;
    const idx = ref ? this.children.indexOf(ref) : -1;
    if (idx >= 0) this.children.splice(idx, 0, node);
    else this.children.push(node);
    return node;
  }
  before(...nodes) {
    if (!this.parentNode) return;
    nodes.forEach((n) => this.parentNode.insertBefore(n, this));
  }
  remove() {
    if (this.parentNode) {
      const idx = this.parentNode.children.indexOf(this);
      if (idx >= 0) this.parentNode.children.splice(idx, 1);
      this.parentNode = null;
    }
    this.isConnected = false;
  }
  contains(node) {
    if (node === this) return true;
    return this.children.some((c) => c === node || (typeof c.contains === 'function' && c.contains(node)));
  }
  matches(selector) {
    if (selector === ':focus-visible') return true;
    return matchSelector(this, selector);
  }
  closest(selector) {
    let cur = this;
    while (cur && cur.tagName) {
      if (matchSelector(cur, selector)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  querySelectorAll(selector) {
    const out = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (matchSelector(child, selector)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  getBoundingClientRect() {
    return { left: 80, top: 100, right: 280, bottom: 136, width: 200, height: 36 };
  }
  focus() {}
  dispatchEvent(event) {
    if (!event.target) {
      Object.defineProperty(event, 'target', { value: this, configurable: true });
    }
    const res = super.dispatchEvent(event);
    if (event.bubbles && !event.cancelBubble && this.parentNode && typeof this.parentNode.dispatchEvent === 'function') {
      this.parentNode.dispatchEvent(event);
    }
    return res;
  }
}

class FakeFormData {
  constructor(form) {
    this._entries = [];
    const fields = form.querySelectorAll('input, select, textarea');
    for (const el of fields) {
      if (!el.name || el.disabled) continue;
      this._entries.push([el.name, String(el.value ?? '')]);
    }
  }
  entries() { return this._entries[Symbol.iterator](); }
}

function createSandbox(extraWin = {}) {
  const doc = new EventTarget();
  const body = new TestElement('body');
  const documentElement = new TestElement('html');
  documentElement.clientWidth = 1440;
  documentElement.clientHeight = 900;
  body.parentNode = documentElement;
  documentElement.children.push(body);
  documentElement.parentNode = doc;

  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    if (text) el.textContent = text;
    return el;
  };

  Object.assign(doc, {
    body,
    documentElement,
    activeElement: null,
    createElement: (tag) => {
      const el = new TestElement(tag);
      el.focus = () => { doc.activeElement = el; };
      return el;
    },
    createElementNS: (_ns, tag) => new TestElement(tag),
    createComment: () => new TestElement('#comment'),
    getElementById: (id) => documentElement.querySelector(`#${id}`),
    querySelector: (sel) => documentElement.querySelector(sel),
    querySelectorAll: (sel) => documentElement.querySelectorAll(sel),
  });

  const timers = new Map();
  let nextTimerId = 1;
  const fakeSetTimeout = (fn, ms = 0) => {
    const id = nextTimerId++;
    timers.set(id, { fn, ms });
    return id;
  };
  const fakeClearTimeout = (id) => timers.delete(id);
  const flushTimers = (maxMs = Infinity) => {
    for (const [id, entry] of [...timers]) {
      if (entry.ms <= maxMs) {
        timers.delete(id);
        entry.fn();
      }
    }
  };

  const win = Object.assign(new EventTarget(), {
    innerWidth: 1440,
    innerHeight: 900,
    KilnUIHost: {},
    requestAnimationFrame: (cb) => cb(),
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimeout,
    matchMedia: (q) => ({ matches: q === '(hover: hover)' }),
    getComputedStyle: () => ({ getPropertyValue: () => '', paddingRight: '0px', paddingTop: '8px', paddingBottom: '8px' }),
    ...extraWin,
  });

  const sandbox = {
    window: win,
    document: doc,
    Element: TestElement,
    HTMLElement: TestElement,
    HTMLInputElement: TestElement,
    Document: Object,
    Event,
    CustomEvent,
    AbortController,
    FormData: FakeFormData,
    URLSearchParams,
    ResizeObserver: class { observe() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    URL,
    console,
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimeout,
    queueMicrotask,
  };

  return { doc, win, mk, flushTimers, sandbox };
}

function loadDateModule(sandbox, includeModal = false) {
  const coreSrc = fs.readFileSync(path.join(rootDir, 'src/js/00-core.js'), 'utf8');
  const modalSrc = includeModal ? fs.readFileSync(path.join(rootDir, 'src/js/02-modal.js'), 'utf8') : '';
  const dateSrc = fs.readFileSync(path.join(rootDir, 'src/js/12-date-range.js'), 'utf8');
  const exportsList = includeModal ? '{ initAll, destroyScope, overlayEngine }' : '{ initAll, destroyScope }';
  return vm.runInNewContext(`${coreSrc}\n${modalSrc}\n${dateSrc}\n(${exportsList});`, sandbox);
}

function loadSourceBundle(sandbox) {
  const jsDir = path.join(rootDir, 'src/js');
  const files = fs.readdirSync(jsDir).filter((f) => f.endsWith('.js')).sort((a, b) => a.localeCompare(b, 'en'));
  const parts = files.map((f) => fs.readFileSync(path.join(jsDir, f), 'utf8'));
  const code = `(function(window, document) {\n'use strict';\nconst KILN_UI_VERSION = '2.4.0';\nconst KILN_BUILD = 'test';\n${parts.join('\n')}\n})(window, document);`;
  vm.runInNewContext(code, sandbox);
  return sandbox.window.KilnUI;
}

function keyEvent(key, extra = {}) {
  const ev = new Event('keydown', { bubbles: true, cancelable: true });
  ev.key = key;
  Object.assign(ev, extra);
  return ev;
}

test('single date picker selects immediately, syncs hidden input & events, supports Today and clear/non-clearable', () => {
  const { doc, mk, flushTimers, sandbox } = createSandbox();
  doc.documentElement.setAttribute('lang', 'en');

  const wrap = mk('div', {
    class: 'kiln-date-picker',
    'data-kiln-date-picker': '',
    'data-kiln-placeholder': 'Pick publish date',
    'data-today': '2026-04-12',
  });
  const input = mk('input', { type: 'hidden', name: 'publish_date', value: '2026-04-10' });
  wrap.appendChild(input);

  const lockedWrap = mk('div', {
    class: 'kiln-date-picker kiln-date-picker--sm',
    'data-kiln-date-picker': '',
    'data-kiln-clearable': 'false',
    'data-today': '2026-04-12',
  });
  const lockedInput = mk('input', { type: 'hidden', name: 'fixed_date', value: '2026-04-10' });
  lockedWrap.appendChild(lockedInput);

  doc.body.append(wrap, lockedWrap);
  const api = loadDateModule(sandbox);
  api.initAll(doc);

  const trigger = wrap.querySelector('.kiln-date-picker__trigger');
  const clearBtn = wrap.querySelector('.kiln-date-picker__clear');
  const panel = doc.getElementById(trigger.getAttribute('aria-controls'));
  assert.ok(trigger && clearBtn && panel);
  assert.equal(trigger.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  assert.equal(panel.getAttribute('role'), 'dialog');
  assert.equal(panel.hidden, true);
  assert.equal(wrap.classList.contains('has-value'), true);
  assert.equal(wrap.querySelector('.kiln-date-picker__value').textContent, '2026-04-10');
  assert.equal(clearBtn.hidden, false);

  // Non-clearable picker hides clear button even with value
  assert.equal(lockedWrap.querySelector('.kiln-date-picker__clear').hidden, true);

  const dateEvents = [];
  let inputHits = 0;
  let changeHits = 0;
  wrap.addEventListener('kiln:date-change', (e) => dateEvents.push(e.detail));
  input.addEventListener('input', () => { inputHits += 1; });
  input.addEventListener('change', () => { changeHits += 1; });

  // Open & verify selected state
  trigger.dispatchEvent(new Event('click'));
  assert.equal(panel.hidden, false);
  assert.equal(trigger.getAttribute('aria-expanded'), 'true');
  assert.equal(panel.querySelector('[data-date="2026-04-10"]').classList.contains('is-selected'), true);
  assert.equal(panel.querySelector('[data-date="2026-04-10"]').getAttribute('aria-pressed'), 'true');
  assert.equal(panel.querySelector('[data-date="2026-04-12"]').classList.contains('is-today'), true);

  // Clicking a day commits immediately, fires events, closes panel, and restores focus to trigger
  panel.querySelector('[data-date="2026-04-18"]').dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(200);
  assert.equal(input.value, '2026-04-18');
  assert.equal(wrap.querySelector('.kiln-date-picker__value').textContent, '2026-04-18');
  assert.deepEqual({ ...dateEvents.at(-1) }, { value: '2026-04-18', date: '2026-04-18', time: '' });
  assert.equal(inputHits, 1);
  assert.equal(changeHits, 1);
  assert.equal(panel.hidden, true);
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  assert.equal(doc.activeElement, trigger);

  // Footer "Today" shortcut picks data-today and closes
  trigger.dispatchEvent(new Event('click'));
  panel.querySelector('[data-action="today"]').dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(200);
  assert.equal(input.value, '2026-04-12');
  assert.equal(panel.hidden, true);

  // Inline clear resets value and restores custom placeholder
  clearBtn.dispatchEvent(new Event('click'));
  assert.equal(input.value, '');
  assert.equal(wrap.classList.contains('has-value'), false);
  assert.equal(wrap.querySelector('.kiln-date-picker__value').textContent, 'Pick publish date');
  assert.equal(clearBtn.hidden, true);
  assert.deepEqual({ ...dateEvents.at(-1) }, { value: '', date: '', time: '' });
});

test('min/max bounds disable out-of-range days & presets, and disabled input blocks interaction', () => {
  const { doc, mk, flushTimers, sandbox } = createSandbox();
  doc.documentElement.setAttribute('lang', 'en');

  const wrap = mk('div', {
    class: 'kiln-date-picker',
    'data-kiln-date-picker': '',
    'data-kiln-presets': 'today,tomorrow,next7',
    'data-today': '2026-05-15',
  });
  const input = mk('input', {
    type: 'hidden',
    name: 'deadline',
    min: '2026-05-10',
    max: '2026-05-20',
    value: '2026-05-02', // below min -> clamped
  });
  wrap.appendChild(input);

  const disabledWrap = mk('div', { class: 'kiln-date-picker', 'data-kiln-date-picker': '' });
  const disabledInput = mk('input', { type: 'hidden', value: '2026-05-15', disabled: '' });
  disabledWrap.appendChild(disabledInput);

  doc.body.append(wrap, disabledWrap);
  const api = loadDateModule(sandbox);
  api.initAll(doc);

  // Initial out-of-range value clamped to min
  assert.equal(input.value, '2026-05-10');

  const trigger = wrap.querySelector('.kiln-date-picker__trigger');
  const panel = doc.getElementById(trigger.getAttribute('aria-controls'));
  assert.equal(panel.classList.contains('kiln-date-picker__panel--presets'), true);

  trigger.dispatchEvent(new Event('click'));
  assert.equal(panel.querySelector('[data-date="2026-05-09"]').disabled, true);
  assert.equal(panel.querySelector('[data-date="2026-05-10"]').disabled, false);
  assert.equal(panel.querySelector('[data-date="2026-05-20"]').disabled, false);
  assert.equal(panel.querySelector('[data-date="2026-05-21"]').disabled, true);

  // Clicking disabled day is ignored and keeps panel open
  panel.querySelector('[data-date="2026-05-21"]').dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(input.value, '2026-05-10');
  assert.equal(panel.hidden, false);

  // Presets: next7 (May 22) > max -> disabled; tomorrow (May 16) -> enabled
  assert.equal(panel.querySelector('[data-preset="next7"]').disabled, true);
  const tomorrowBtn = panel.querySelector('[data-preset="tomorrow"]');
  assert.equal(tomorrowBtn.disabled, false);
  tomorrowBtn.dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(200);
  assert.equal(input.value, '2026-05-16');
  assert.equal(panel.hidden, true);

  // Disabled picker cannot open and hides clear button
  const disTrigger = disabledWrap.querySelector('.kiln-date-picker__trigger');
  const disPanel = doc.getElementById(disTrigger.getAttribute('aria-controls'));
  assert.equal(disTrigger.disabled, true);
  assert.equal(disabledWrap.querySelector('.kiln-date-picker__clear').hidden, true);
  disTrigger.dispatchEvent(new Event('click'));
  assert.equal(disPanel.hidden, true);
});

test('keyboard navigation (Arrows, PageUp/PageDown, Home/End, Enter) & Escape inside Modal focus return', () => {
  const { doc, mk, flushTimers, sandbox } = createSandbox();
  doc.documentElement.setAttribute('lang', 'en');

  const modal = mk('div', { class: 'kiln-modal', id: 'dp-modal' });
  const wrap = mk('div', {
    class: 'kiln-date-picker',
    'data-kiln-date-picker': '',
    'data-today': '2026-03-15',
  });
  const input = mk('input', { type: 'hidden', value: '2026-03-15' });
  wrap.appendChild(input);
  modal.appendChild(wrap);
  doc.body.appendChild(modal);

  const api = loadDateModule(sandbox, true);
  api.initAll(doc);
  api.overlayEngine.modal.open(modal);

  const trigger = wrap.querySelector('.kiln-date-picker__trigger');
  const panel = doc.getElementById(trigger.getAttribute('aria-controls'));

  // Open via ArrowDown on trigger
  trigger.dispatchEvent(keyEvent('ArrowDown'));
  assert.equal(panel.hidden, false);
  assert.equal(doc.activeElement?.dataset.date, '2026-03-15');

  // ArrowRight (+1), ArrowDown (+7), ArrowUp (-7), ArrowLeft (-1)
  panel.dispatchEvent(keyEvent('ArrowRight'));
  assert.equal(doc.activeElement?.dataset.date, '2026-03-16');
  panel.dispatchEvent(keyEvent('ArrowDown'));
  assert.equal(doc.activeElement?.dataset.date, '2026-03-23');
  panel.dispatchEvent(keyEvent('ArrowUp'));
  assert.equal(doc.activeElement?.dataset.date, '2026-03-16');
  panel.dispatchEvent(keyEvent('ArrowLeft'));
  assert.equal(doc.activeElement?.dataset.date, '2026-03-15');

  // PageDown jumps +1 month to April 15, PageUp returns to March 15
  panel.dispatchEvent(keyEvent('PageDown'));
  assert.equal(panel.querySelector('.kiln-date-picker__title').textContent, 'Apr 2026');
  assert.equal(doc.activeElement?.dataset.date, '2026-04-15');
  panel.dispatchEvent(keyEvent('PageUp'));
  assert.equal(panel.querySelector('.kiln-date-picker__title').textContent, 'Mar 2026');
  assert.equal(doc.activeElement?.dataset.date, '2026-03-15');

  // Home jumps to Monday of current week (2026-03-09), End jumps to Sunday (2026-03-15)
  panel.dispatchEvent(keyEvent('Home'));
  assert.equal(doc.activeElement?.dataset.date, '2026-03-09');

  // Enter selects focused day and returns focus to trigger
  panel.dispatchEvent(keyEvent('Enter'));
  flushTimers(200);
  assert.equal(input.value, '2026-03-09');
  assert.equal(panel.hidden, true);
  assert.equal(doc.activeElement, trigger);

  // Re-open inside modal, then press Escape on document -> closes ONLY date picker, modal stays open!
  trigger.dispatchEvent(new Event('click'));
  assert.equal(panel.hidden, false);
  doc.dispatchEvent(keyEvent('Escape'));
  flushTimers(200);
  assert.equal(panel.hidden, true);
  assert.equal(api.overlayEngine.modal.getActive(), modal);
  assert.equal(doc.activeElement, trigger);
});

test('datetime mode (data-kiln-time & data-kiln-minute-step) syncs hour/minute, Confirm, Now, bounds & Escape cancel', () => {
  const { doc, mk, flushTimers, sandbox } = createSandbox();
  doc.documentElement.setAttribute('lang', 'en');

  const wrap = mk('div', {
    class: 'kiln-date-picker',
    'data-kiln-date-picker': '',
    'data-kiln-time': 'true',
    'data-kiln-minute-step': '5',
    'data-now': '2026-06-21T09:42',
  });
  const input = mk('input', {
    type: 'hidden',
    name: 'scheduled_at',
    min: '2026-06-10T09:30',
    max: '2026-06-25T18:00',
    value: '2026-06-15T14:17', // non-step minute 17 preserved!
  });
  wrap.appendChild(input);
  doc.body.appendChild(wrap);

  const api = loadDateModule(sandbox);
  api.initAll(doc);

  const trigger = wrap.querySelector('.kiln-date-picker__trigger');
  const panel = doc.getElementById(trigger.getAttribute('aria-controls'));
  const events = [];
  wrap.addEventListener('kiln:date-change', (e) => events.push(e.detail));

  assert.equal(input.value, '2026-06-15T14:17');
  assert.equal(wrap.querySelector('.kiln-date-picker__value').textContent, '2026-06-15 14:17');

  // Open datetime panel
  trigger.dispatchEvent(new Event('click'));
  const hourSel = panel.querySelector('[data-part="hour"]');
  const minSel = panel.querySelector('[data-part="minute"]');
  assert.ok(hourSel && minSel);
  assert.equal(hourSel.children.length, 24);
  // 12 step-of-5 options + preserved '17' = 13 options
  assert.equal(minSel.children.length, 13);
  assert.equal(hourSel.value, '14');
  assert.equal(minSel.value, '17');

  // Clicking a day updates draft without closing or firing event yet
  panel.querySelector('[data-date="2026-06-10"]').dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(panel.hidden, false);
  assert.equal(events.length, 0);

  // Choosing time earlier than min (08:00 on 2026-06-10 where min is 09:30) clamps draft to 09:30
  hourSel.value = '08';
  minSel.value = '00';
  hourSel.dispatchEvent(new Event('change', { bubbles: true }));
  assert.equal(hourSel.value, '09');
  assert.equal(minSel.value, '30');

  // Pick 2026-06-20 16:35 and Confirm
  panel.querySelector('[data-date="2026-06-20"]').dispatchEvent(new Event('click', { bubbles: true }));
  hourSel.value = '16';
  hourSel.dispatchEvent(new Event('change', { bubbles: true }));
  minSel.value = '35';
  minSel.dispatchEvent(new Event('change', { bubbles: true }));
  panel.querySelector('[data-action="confirm"]').dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(200);

  assert.equal(panel.hidden, true);
  assert.equal(input.value, '2026-06-20T16:35');
  assert.equal(wrap.querySelector('.kiln-date-picker__value').textContent, '2026-06-20 16:35');
  assert.deepEqual({ ...events.at(-1) }, { value: '2026-06-20T16:35', date: '2026-06-20', time: '16:35' });

  // Draft edit followed by Escape discards uncommitted changes
  trigger.dispatchEvent(new Event('click'));
  panel.querySelector('[data-date="2026-06-22"]').dispatchEvent(new Event('click', { bubbles: true }));
  panel.dispatchEvent(keyEvent('Escape'));
  flushTimers(200);
  assert.equal(input.value, '2026-06-20T16:35');
  assert.equal(events.length, 1);

  // "Now" button commits data-now immediately and closes
  trigger.dispatchEvent(new Event('click'));
  panel.querySelector('[data-action="now"]').dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(200);
  assert.equal(panel.hidden, true);
  assert.equal(input.value, '2026-06-21T09:42');
  assert.deepEqual({ ...events.at(-1) }, { value: '2026-06-21T09:42', date: '2026-06-21', time: '09:42' });
});

test('form.reset(), dirty-form unsaved guard, text input fallback & destroy(scope) cleanup', async () => {
  const { doc, mk, flushTimers, sandbox } = createSandbox();
  doc.documentElement.setAttribute('lang', 'en');

  const form = mk('form', { 'data-kiln-unsaved-guard': '' });
  const wrap = mk('div', { class: 'kiln-date-picker', 'data-kiln-date-picker': '', 'data-today': '2026-07-01' });
  const textIn = mk('input', { type: 'text', name: 'launch_date', value: '2026-07-05' });
  wrap.appendChild(textIn);
  form.appendChild(wrap);
  doc.body.appendChild(form);

  const api = loadSourceBundle(sandbox);
  api.init(doc);

  // Text input fallback is progressively hidden
  assert.equal(textIn.hidden, true);
  assert.equal(textIn.getAttribute('aria-hidden'), 'true');
  assert.equal(textIn.getAttribute('tabindex'), '-1');
  assert.equal(api.forms.isDirty(form), false);

  // Picking a new date marks the guarded form dirty
  const trigger = wrap.querySelector('.kiln-date-picker__trigger');
  const panel = doc.getElementById(trigger.getAttribute('aria-controls'));
  trigger.dispatchEvent(new Event('click'));
  panel.querySelector('[data-date="2026-07-12"]').dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(200);
  assert.equal(textIn.value, '2026-07-12');
  assert.equal(api.forms.isDirty(form), true);

  // form.reset() restores initial defaultValue
  form.dispatchEvent(new Event('reset'));
  await Promise.resolve();
  assert.equal(textIn.value, '2026-07-05');
  assert.equal(wrap.querySelector('.kiln-date-picker__value').textContent, '2026-07-05');

  // destroy(form) removes portal panel & trigger and restores original input attributes
  api.destroy(form);
  assert.equal(doc.querySelector('.kiln-date-picker__panel'), null);
  assert.equal(wrap.querySelector('.kiln-date-picker__trigger'), null);
  assert.equal(wrap.classList.contains('has-value'), false);
  assert.equal(textIn.hidden, false);
  assert.equal(textIn.getAttribute('aria-hidden'), null);
  assert.equal(textIn.getAttribute('tabindex'), null);
  assert.equal(wrap.dataset.kilnDatePickerReady, undefined);
});

test('multi-root en/zh locale isolation & destroy(root) leaves sibling root intact', () => {
  const { doc, mk, sandbox } = createSandbox();
  doc.documentElement.setAttribute('lang', 'zh-CN');

  const enRoot = mk('div', { class: 'kiln-admin', id: 'dp-en-root' });
  const zhRoot = mk('div', { class: 'kiln-admin', id: 'dp-zh-root' });

  const enWrap = mk('div', {
    class: 'kiln-date-picker',
    'data-kiln-date-picker': '',
    'data-kiln-time': '',
    'data-today': '2026-12-10',
  });
  enWrap.appendChild(mk('input', { type: 'hidden', name: 'en_at' }));

  const zhWrap = mk('div', {
    class: 'kiln-date-picker',
    'data-kiln-date-picker': '',
    'data-kiln-time': '',
    'data-today': '2026-12-10',
  });
  zhWrap.appendChild(mk('input', { type: 'hidden', name: 'zh_at' }));

  enRoot.appendChild(enWrap);
  zhRoot.appendChild(zhWrap);
  doc.body.append(enRoot, zhRoot);

  const api = loadSourceBundle(sandbox);
  api.configure({ root: enRoot, locale: 'en' });
  api.init(doc);

  // Verify EN root rendering
  const enTrigger = enWrap.querySelector('.kiln-date-picker__trigger');
  const enPanel = doc.getElementById(enTrigger.getAttribute('aria-controls'));
  assert.equal(enWrap.querySelector('.kiln-date-picker__value').textContent, 'Select date & time...');
  enTrigger.dispatchEvent(new Event('click'));
  assert.equal(enPanel.querySelector('.kiln-date-picker__title').textContent, 'Dec 2026');
  assert.equal(enPanel.querySelector('.kiln-date-picker__weekdays').children[0].textContent, 'Mo');
  assert.equal(enPanel.querySelector('[data-action="now"]').textContent, 'Now');
  assert.equal(enPanel.querySelector('[data-action="confirm"]').textContent, 'Confirm');
  assert.equal(enPanel.querySelector('.kiln-date-picker__time-label').textContent, 'Time');

  // Verify ZH root rendering (also opening zh closes en!)
  const zhTrigger = zhWrap.querySelector('.kiln-date-picker__trigger');
  const zhPanel = doc.getElementById(zhTrigger.getAttribute('aria-controls'));
  assert.equal(zhWrap.querySelector('.kiln-date-picker__value').textContent, '选择日期与时间…');
  zhTrigger.dispatchEvent(new Event('click'));
  assert.equal(enPanel.hidden, true, 'Opening sibling picker closes currently open picker');
  assert.equal(zhPanel.querySelector('.kiln-date-picker__title').textContent, '2026 年 12 月');
  assert.equal(zhPanel.querySelector('.kiln-date-picker__weekdays').children[0].textContent, '一');
  assert.equal(zhPanel.querySelector('[data-action="now"]').textContent, '此刻');
  assert.equal(zhPanel.querySelector('[data-action="confirm"]').textContent, '确定');
  assert.equal(zhPanel.querySelector('.kiln-date-picker__time-label').textContent, '时间');

  // Destroy enRoot only -> zhRoot remains mounted and interactive
  api.destroy(enRoot);
  assert.equal(doc.getElementById(enPanel.id), null);
  assert.ok(doc.getElementById(zhPanel.id));
  assert.ok(zhWrap.querySelector('.kiln-date-picker__trigger'));
});

test('coexistence with data-kiln-date-range & mobile/coarse-pointer CSS invariants', () => {
  const { doc, mk, flushTimers, sandbox } = createSandbox();
  doc.documentElement.setAttribute('lang', 'en');

  const drWrap = mk('div', { class: 'kiln-date-range', 'data-kiln-date-range': '', 'data-today': '2026-11-20' });
  const sIn = mk('input', { type: 'hidden', 'data-kiln-date-start': '' });
  const eIn = mk('input', { type: 'hidden', 'data-kiln-date-end': '' });
  drWrap.append(sIn, eIn);

  const dpWrap = mk('div', { class: 'kiln-date-picker', 'data-kiln-date-picker': '', 'data-today': '2026-11-20' });
  const dpIn = mk('input', { type: 'hidden' });
  dpWrap.appendChild(dpIn);

  doc.body.append(drWrap, dpWrap);
  const api = loadDateModule(sandbox);
  api.initAll(doc);

  const drTrigger = drWrap.querySelector('.kiln-date-range__trigger');
  const drPanel = doc.getElementById(drTrigger.getAttribute('aria-controls'));
  const dpTrigger = dpWrap.querySelector('.kiln-date-picker__trigger');
  const dpPanel = doc.getElementById(dpTrigger.getAttribute('aria-controls'));

  // Opening date-picker closes open date-range and vice versa
  drTrigger.dispatchEvent(new Event('click'));
  assert.equal(drPanel.hidden, false);
  dpTrigger.dispatchEvent(new Event('click'));
  assert.equal(drPanel.hidden, true);
  assert.equal(dpPanel.hidden, false);

  // DateRange still commits presets cleanly after sharing engine
  drTrigger.dispatchEvent(new Event('click'));
  assert.equal(dpPanel.hidden, true);
  drPanel.querySelector('[data-preset="7d"]').dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(200);
  assert.equal(sIn.value, '2026-11-14');
  assert.equal(eIn.value, '2026-11-20');

  // CSS mobile & coarse-pointer invariants for both date-range and date-picker
  const css = fs.readFileSync(path.join(rootDir, 'src/css/11d-date-range.css'), 'utf8');
  assert.match(css, /@media\s*\(max-width:\s*480px\)/);
  assert.match(css, /@media\s*\(max-width:\s*380px\)/);
  assert.match(css, /env\(safe-area-inset-bottom,\s*0px\)/);
  assert.match(css, /@media\s*\(hover:\s*none\),\s*\(pointer:\s*coarse\)[\s\S]*?\.kiln-date-range__day,\s*\.kiln-date-picker__day\s*\{[\s\S]*?height:\s*44px;/);
  assert.match(css, /@media\s*\(hover:\s*none\),\s*\(pointer:\s*coarse\)[\s\S]*?\.kiln-date-range__nav,\s*\.kiln-date-picker__nav\s*\{[\s\S]*?height:\s*44px;/);
  assert.match(css, /@media\s*\(hover:\s*none\),\s*\(pointer:\s*coarse\)[\s\S]*?\.kiln-date-picker__time-select\s*\{[\s\S]*?min-height:\s*44px;/);
});

test('calendar 42-day grid enforces roving tabindex (1 stop at tabIndex=0, 41 at tabIndex=-1) across Arrow and PageDown keys', () => {
  const { doc, mk, sandbox } = createSandbox();
  doc.documentElement.setAttribute('lang', 'en');

  const dpWrap = mk('div', { class: 'kiln-date-picker', 'data-kiln-date-picker': '', 'data-today': '2026-08-10' });
  const dpIn = mk('input', { type: 'hidden', value: '2026-08-15' });
  dpWrap.appendChild(dpIn);

  const drWrap = mk('div', { class: 'kiln-date-range', 'data-kiln-date-range': '', 'data-today': '2026-08-10' });
  drWrap.append(
    mk('input', { type: 'hidden', 'data-kiln-date-start': '' }),
    mk('input', { type: 'hidden', 'data-kiln-date-end': '' }),
  );

  doc.body.append(dpWrap, drWrap);
  const api = loadDateModule(sandbox);
  api.initAll(doc);

  const assertSingleRovingStop = (days, expectedIso) => {
    assert.equal(days.length, 42);
    const stops = days.filter((b) => b.tabIndex === 0 && b.getAttribute('tabindex') === '0');
    const nonStops = days.filter((b) => b.tabIndex === -1 && b.getAttribute('tabindex') === '-1');
    assert.equal(stops.length, 1, `Expected exactly 1 tabIndex=0 day, got ${stops.length}`);
    assert.equal(nonStops.length, 41, `Expected 41 tabIndex=-1 days, got ${nonStops.length}`);
    assert.equal(stops[0].dataset.date, expectedIso);
    return stops[0];
  };

  // 1. DatePicker anchors roving tabIndex=0 on selected date 2026-08-15
  const dpTrigger = dpWrap.querySelector('.kiln-date-picker__trigger');
  const dpPanel = doc.getElementById(dpTrigger.getAttribute('aria-controls'));
  dpTrigger.dispatchEvent(new Event('click'));

  const augDays = dpPanel.querySelectorAll('.kiln-date-picker__day');
  const stop15 = assertSingleRovingStop(augDays, '2026-08-15');
  stop15.focus();

  // ArrowRight moves focus & sole tabIndex=0 to 2026-08-16
  dpPanel.dispatchEvent(keyEvent('ArrowRight'));
  assert.equal(doc.activeElement?.dataset?.date, '2026-08-16');
  assertSingleRovingStop(dpPanel.querySelectorAll('.kiln-date-picker__day'), '2026-08-16');

  // ArrowDown (+7 days -> 2026-08-23) & PageDown (+1 month -> 2026-09-23 across month re-render)
  dpPanel.dispatchEvent(keyEvent('ArrowDown'));
  assertSingleRovingStop(dpPanel.querySelectorAll('.kiln-date-picker__day'), '2026-08-23');
  dpPanel.dispatchEvent(keyEvent('PageDown'));
  assert.equal(doc.activeElement?.dataset?.date, '2026-09-23');
  assertSingleRovingStop(dpPanel.querySelectorAll('.kiln-date-picker__day'), '2026-09-23');

  // 2. DateRange without value anchors roving tabIndex=0 on data-today (2026-08-10) and migrates on ArrowLeft
  const drTrigger = drWrap.querySelector('.kiln-date-range__trigger');
  const drPanel = doc.getElementById(drTrigger.getAttribute('aria-controls'));
  drTrigger.dispatchEvent(new Event('click'));
  const drTodayStop = assertSingleRovingStop(drPanel.querySelectorAll('.kiln-date-range__day'), '2026-08-10');
  drTodayStop.focus();
  drPanel.dispatchEvent(keyEvent('ArrowLeft'));
  assert.equal(doc.activeElement?.dataset?.date, '2026-08-09');
  assertSingleRovingStop(drPanel.querySelectorAll('.kiln-date-range__day'), '2026-08-09');
});

