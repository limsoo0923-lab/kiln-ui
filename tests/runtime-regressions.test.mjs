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

class FakeElement extends EventTarget {
  constructor(tagName = 'div') {
    super();
    this.tagName = tagName.toUpperCase();
    this.attributes = new Map();
    this.dataset = {};
    this.children = [];
    this.parentNode = null;
    this.hidden = false;
    this.disabled = false;
    this.isConnected = true;
    this.offsetWidth = 80;
    this.offsetHeight = 32;
    this.offsetLeft = 10;
    this.offsetTop = 0;
    this.style = {
      _props: new Map(),
      setProperty(k, v) { this._props.set(k, v); },
      removeProperty(k) { this._props.delete(k); },
    };
    this.classList = makeClassList();
    this._matches = () => false;
    this._closest = () => null;
    this._qsa = () => [];
    this._qs = () => null;
  }

  set className(val) {
    this.classList = makeClassList(String(val || '').split(/\s+/).filter(Boolean));
  }
  get className() {
    return this.classList.toString();
  }
  hasAttribute(name) { return this.attributes.has(name); }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  removeAttribute(name) { this.attributes.delete(name); }
  matches(selector) { return this._matches(selector); }
  closest(selector) { return this._closest(selector); }
  querySelector(selector) { return this._qs(selector); }
  querySelectorAll(selector) { return this._qsa(selector); }
  appendChild(child) {
    child.parentNode = this;
    child.isConnected = this.isConnected;
    if (!this.children.includes(child)) this.children.push(child);
    return child;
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
  getBoundingClientRect() {
    return { left: 100, top: 100, right: 180, bottom: 132, width: 80, height: 32 };
  }
  focus() {}
}

test('tooltip Escape closes only tooltip when nested in modal, destroy(scope) hides active tooltip, and legacy data-tooltip is ignored', () => {
  const coreSrc = fs.readFileSync(path.join(rootDir, 'src/js/00-core.js'), 'utf8');
  const modalSrc = fs.readFileSync(path.join(rootDir, 'src/js/02-modal.js'), 'utf8');
  const tooltipSrc = fs.readFileSync(path.join(rootDir, 'src/js/07-tooltip.js'), 'utf8');

  const doc = new EventTarget();
  const body = new FakeElement('body');
  const documentElement = new FakeElement('html');
  documentElement.clientWidth = 1440;
  const modal = new FakeElement('div');
  modal.id = 'nested-modal';
  const trigger = new FakeElement('button');
  trigger.setAttribute('data-kiln-tooltip', '帮助说明');
  trigger._matches = (sel) => sel === '[data-kiln-tooltip]';
  trigger._closest = (sel) => (sel === '[data-kiln-tooltip]' ? trigger : null);
  modal.appendChild(trigger);

  const legacyTrigger = new FakeElement('button');
  legacyTrigger.setAttribute('data-tooltip', '旧属性');
  legacyTrigger._matches = () => false;
  legacyTrigger._closest = () => null;

  Object.assign(doc, {
    body,
    documentElement,
    activeElement: null,
    createElement: (tag) => new FakeElement(tag),
    getElementById: (id) => (id === 'nested-modal' ? modal : null),
    querySelector: () => null,
    querySelectorAll: () => [],
  });

  const win = Object.assign(new EventTarget(), {
    innerWidth: 1440,
    innerHeight: 900,
    KilnUIHost: {},
    requestAnimationFrame: (cb) => cb(),
    setTimeout,
    clearTimeout,
    matchMedia: (q) => ({ matches: q === '(hover: hover)' || q === '(prefers-reduced-motion: reduce)' }),
    getComputedStyle: () => ({ getPropertyValue: () => '', paddingRight: '0px' }),
  });

  const sandbox = {
    window: win,
    document: doc,
    Element: FakeElement,
    HTMLElement: FakeElement,
    Document: Object,
    Event,
    CustomEvent,
    AbortController,
    URL,
    console,
    setTimeout,
    clearTimeout,
  };

  const api = vm.runInNewContext(
    `${coreSrc}\n${modalSrc}\n${tooltipSrc}\n({ initAll, destroyScope, overlayEngine });`,
    sandbox
  );

  api.initAll(doc);
  api.overlayEngine.modal.open(modal);
  assert.equal(api.overlayEngine.modal.getActive(), modal);

  // Legacy data-tooltip must not open tooltip
  const legacyFocus = new Event('focusin');
  Object.defineProperty(legacyFocus, 'target', { value: legacyTrigger });
  doc.dispatchEvent(legacyFocus);
  assert.equal(body.children.find((el) => el.className.includes('kiln-portal'))?.children.find((el) => el.id === 'kiln-tooltip-layer'), undefined);

  // Open tooltip via focusin on data-kiln-tooltip trigger inside modal
  const focusEv = new Event('focusin');
  Object.defineProperty(focusEv, 'target', { value: trigger });
  doc.dispatchEvent(focusEv);

  const portal = body.children.find((el) => el.className.includes('kiln-portal'));
  assert.ok(portal, 'Tooltip must mount inside shared .kiln-portal');
  const tipLayer = portal.children.find((el) => el.id === 'kiln-tooltip-layer');
  assert.ok(tipLayer && tipLayer.hidden === false, 'Tooltip should be visible');
  assert.equal(trigger.getAttribute('aria-describedby'), 'kiln-tooltip-layer');

  // First Escape closes only the tooltip, leaving modal open
  const esc1 = new Event('keydown', { cancelable: true });
  esc1.key = 'Escape';
  doc.dispatchEvent(esc1);
  assert.equal(tipLayer.hidden, true, 'First Escape must hide tooltip');
  assert.equal(trigger.getAttribute('aria-describedby'), null, 'aria-describedby must be restored');
  assert.equal(api.overlayEngine.modal.getActive(), modal, 'Modal must stay open after tooltip Escape');

  // Second Escape closes the modal
  const esc2 = new Event('keydown', { cancelable: true });
  esc2.key = 'Escape';
  doc.dispatchEvent(esc2);
  assert.equal(api.overlayEngine.modal.getActive(), null, 'Second Escape must close modal');

  // destroyScope(scope) hides active tooltip when trigger is inside scope
  doc.dispatchEvent(focusEv);
  assert.equal(tipLayer.hidden, false);
  api.destroyScope(modal);
  assert.equal(tipLayer.hidden, true, 'destroyScope must hide active tooltip inside destroyed scope');
});

test('tabs support self-matching initAll(el) and clean up hashchange/click listeners and ink on destroyScope', () => {
  const coreSrc = fs.readFileSync(path.join(rootDir, 'src/js/00-core.js'), 'utf8');
  const tabsSrc = fs.readFileSync(path.join(rootDir, 'src/js/05-tabs.js'), 'utf8');

  const doc = new EventTarget();
  Object.assign(doc, {
    body: new FakeElement('body'),
    documentElement: new FakeElement('html'),
    activeElement: null,
    createElement: (tag) => new FakeElement(tag),
    querySelector: () => null,
    querySelectorAll: () => [],
  });

  const group = new FakeElement('div');
  group.setAttribute('data-kiln-tabs', '');
  group.setAttribute('data-kiln-tabs-hash', '');
  group._matches = (sel) => sel === '[data-kiln-tabs]';

  const list = new FakeElement('div');
  list.className = 'kiln-tabs__list';
  list._closest = (sel) => (sel === '[data-kiln-tabs]' ? group : null);

  const tabA = new FakeElement('button');
  tabA.dataset = { kilnTab: 'a' };
  tabA.className = 'kiln-tabs__tab is-active';
  tabA.setAttribute('aria-selected', 'true');
  tabA._closest = (sel) => (sel === '[data-kiln-tabs]' ? group : null);

  const tabB = new FakeElement('button');
  tabB.dataset = { kilnTab: 'b' };
  tabB.className = 'kiln-tabs__tab';
  tabB.setAttribute('aria-selected', 'false');
  tabB._closest = (sel) => (sel === '[data-kiln-tabs]' ? group : null);

  const panelA = new FakeElement('div');
  panelA.dataset = { kilnPanel: 'a' };
  panelA.hidden = false;
  panelA._closest = (sel) => (sel === '[data-kiln-tabs]' ? group : null);

  const panelB = new FakeElement('div');
  panelB.dataset = { kilnPanel: 'b' };
  panelB.hidden = true;
  panelB._closest = (sel) => (sel === '[data-kiln-tabs]' ? group : null);

  list.appendChild(tabA);
  list.appendChild(tabB);
  group.appendChild(list);
  group.appendChild(panelA);
  group.appendChild(panelB);

  group._qs = (sel) => (sel === '.kiln-tabs__list' ? list : null);
  group._qsa = (sel) => {
    if (sel === '[data-kiln-tabs]') return [];
    if (sel === '.kiln-tabs__list') return [list];
    if (sel === '[role="tab"][data-kiln-tab]') return [tabA, tabB];
    if (sel === '[role="tabpanel"][data-kiln-panel]') return [panelA, panelB];
    return [];
  };

  const win = Object.assign(new EventTarget(), {
    KilnUIHost: {},
    location: { hash: '' },
    history: { replaceState() {} },
    requestAnimationFrame: (cb) => cb(),
    matchMedia: () => ({ matches: true }),
    getComputedStyle: () => ({ flexDirection: 'row', getPropertyValue: () => '' }),
  });

  class FakeResizeObserver {
    observe() {}
    disconnect() {}
  }

  const { initAll, destroyScope } = vm.runInNewContext(
    `${coreSrc}\n${tabsSrc}\n({ initAll, destroyScope });`,
    {
      window: win,
      document: doc,
      Element: FakeElement,
      Document: Object,
      Event,
      CustomEvent,
      AbortController,
      ResizeObserver: FakeResizeObserver,
      URL,
      console,
    }
  );

  // Pass the tabs element directly to initAll(el) to verify queryAllWithSelf
  initAll(group);
  assert.equal(group.dataset.kilnTabsReady, 'true');
  assert.ok(list.children.some((el) => el.classList.contains('kiln-tabs__ink')), 'Ink bar should be mounted');

  let tabEvents = 0;
  group.addEventListener('kiln:tab-change', () => { tabEvents += 1; });

  tabB.dispatchEvent(new Event('click'));
  assert.equal(panelB.hidden, false);
  assert.equal(panelA.hidden, true);
  assert.equal(tabEvents, 1);

  win.location.hash = '#a';
  win.dispatchEvent(new Event('hashchange'));
  assert.equal(panelA.hidden, false);
  assert.equal(panelB.hidden, true);
  assert.equal(tabEvents, 2);

  // Destroy scope and verify listeners & ink are cleaned up without leaking
  destroyScope(group);
  assert.equal(group.dataset.kilnTabsReady, undefined);
  assert.equal(list.children.some((el) => el.classList.contains('kiln-tabs__ink')), false, 'Ink bar must be removed on destroy');
  assert.equal(list.classList.contains('has-ink'), false);

  tabB.dispatchEvent(new Event('click'));
  win.location.hash = '#b';
  win.dispatchEvent(new Event('hashchange'));
  assert.equal(panelA.hidden, false, 'Destroyed tabs must not react to click or hashchange');
  assert.equal(tabEvents, 2);
});

test('KilnUI.configure({ root }) isolates i18n/toastPosition, exposes getI18n(), and drops legacy window globals', () => {
  const js = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');

  const rootA = new FakeElement('div');
  rootA.className = 'kiln-admin app-a';
  rootA._closest = (sel) => (sel.includes('.kiln-admin') ? rootA : null);

  const rootB = new FakeElement('div');
  rootB.className = 'kiln-admin app-b';
  rootB._closest = (sel) => (sel.includes('.kiln-admin') ? rootB : null);

  const fakeDoc = new EventTarget();
  Object.assign(fakeDoc, {
    readyState: 'loading',
    currentScript: null,
    activeElement: null,
    body: new FakeElement('body'),
    documentElement: new FakeElement('html'),
    createElement: (tag) => new FakeElement(tag),
    querySelectorAll: () => [],
    querySelector: () => null,
    getElementById: () => null,
  });

  const sandbox = {
    window: null,
    document: fakeDoc,
    Element: FakeElement,
    Document: Object,
    Event,
    CustomEvent,
    AbortController,
    URL,
    console,
    setTimeout,
    clearTimeout,
  };
  sandbox.window = sandbox;

  vm.runInNewContext(js, sandbox);

  // Legacy global aliases removed in 2.0.0
  assert.equal(sandbox.KilnToast, undefined);
  assert.equal(sandbox.KilnModal, undefined);
  assert.equal(sandbox.KilnConfirm, undefined);

  // Default getI18n() exposes new Batch 2 i18n entries
  const baseI18n = sandbox.KilnUI.getI18n();
  for (const key of [
    'removeLabel', 'comboboxPlaceholder', 'comboboxSearchPlaceholder', 'comboboxEmptyText',
    'mediaEmptyName', 'mediaEmptyHint', 'meterGood', 'serpFallbackTitle', 'wpMediaUnavailable',
  ]) {
    assert.equal(typeof baseI18n[key], 'string', `Missing default i18n key: ${key}`);
    assert.ok(baseI18n[key].length > 0, `Empty default i18n key: ${key}`);
  }

  // Per-root configure({ root }) isolates i18n and validates toastPosition
  sandbox.KilnUI.configure({
    root: rootA,
    toastPosition: 'bottom-right',
    i18n: { confirmLabel: 'Confirm A', comboboxPlaceholder: 'Select item…' },
  });
  assert.equal(sandbox.KilnUI.getI18n(rootA).confirmLabel, 'Confirm A');
  assert.equal(sandbox.KilnUI.getI18n(rootA).comboboxPlaceholder, 'Select item…');
  assert.equal(sandbox.KilnUI.getI18n(rootB).confirmLabel, '确认');
  assert.equal(sandbox.KilnUI.getI18n(rootB).comboboxPlaceholder, baseI18n.comboboxPlaceholder);

  // Invalid toastPosition does not throw or break root config
  assert.doesNotThrow(() => sandbox.KilnUI.configure({ root: rootA, toastPosition: 'invalid-pos' }));
  assert.equal(sandbox.KilnUI.getI18n(rootA).confirmLabel, 'Confirm A');
});

test('Batch 2/3 CSS, JS, gallery, and template cleanup invariants hold', () => {
  const docsCss = fs.readFileSync(path.join(rootDir, 'docs/docs.css'), 'utf8');
  assert.equal(docsCss.includes(':not(.wp-sim)'), false, 'docs/docs.css must have 0 :not(.wp-sim) overrides');

  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.doesNotMatch(indexHtml, /kiln-ui-wp(\.min)?\.css/, 'index.html must not load kiln-ui-wp.css');
  assert.doesNotMatch(indexHtml, /kiln-toast--(?:info|success|warning|danger)/, 'index.html must not use internal .kiln-toast--* classes');
  assert.doesNotMatch(indexHtml, /kiln-modal__dialog--(?:sm|wide)/, 'index.html must not use removed modal dialog size classes');

  const distCss = fs.readFileSync(path.join(rootDir, 'dist/css/kiln-ui.css'), 'utf8');
  assert.doesNotMatch(distCss, /\.kiln-modal__dialog--(?:sm|wide)\b/, 'Removed modal dialog size classes must not be in dist CSS');
  for (const token of ['--kiln-focus-ring-danger', '--kiln-ink-text', '--kiln-serp-link', '--kiln-z-header']) {
    assert.ok(distCss.includes(token), `Missing new CSS token in dist: ${token}`);
  }

  const distJs = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  assert.doesNotMatch(distJs, /window\.Kiln(?:Toast|Modal|Confirm)\b/, 'Removed legacy window globals must not be in dist JS');
  assert.doesNotMatch(distJs, /(?<![a-z-])data-(?:tooltip|toast-on-load|unsaved-guard)\b/, 'Removed unprefixed legacy data attributes must not be in dist JS');

  const marketingHtml = fs.readFileSync(path.join(rootDir, 'docs/templates/marketing.html'), 'utf8');
  const cardBlocks = marketingHtml.match(/<section class="kiln-card">[\s\S]*?<\/section>/g) || [];
  for (const block of cardBlocks) {
    assert.doesNotMatch(block, /class="kiln-notice\b/, 'marketing.html must not nest .kiln-notice inside .kiln-card');
  }
});

/* --- Selector-aware DOM helper for micro-interaction & Date Range regressions --- */
function matchSimplePart(el, part) {
  let rem = part.trim();
  if (!rem) return true;
  if (rem.startsWith('#')) {
    const idMatch = /^#([\w-]+)/.exec(rem);
    if (!idMatch || el.id !== idMatch[1]) return false;
    rem = rem.slice(idMatch[0].length);
  } else if (/^[a-zA-Z][\w-]*/.test(rem)) {
    const tagMatch = /^([a-zA-Z][\w-]*)/.exec(rem);
    if (!tagMatch || el.tagName !== tagMatch[1].toUpperCase()) return false;
    rem = rem.slice(tagMatch[0].length);
  }
  while (rem.length > 0) {
    if (rem.startsWith('.')) {
      const clsMatch = /^\.([\w-]+)/.exec(rem);
      if (!clsMatch || !el.classList.contains(clsMatch[1])) return false;
      rem = rem.slice(clsMatch[0].length);
    } else if (rem.startsWith('#')) {
      const idMatch = /^#([\w-]+)/.exec(rem);
      if (!idMatch || el.id !== idMatch[1]) return false;
      rem = rem.slice(idMatch[0].length);
    } else if (rem.startsWith('[')) {
      const attrMatch = /^\[([\w-]+)(?:="([^"]*)")?\]/.exec(rem);
      if (!attrMatch) return false;
      const [, attrName, attrVal] = attrMatch;
      if (!el.hasAttribute(attrName)) return false;
      if (attrVal !== undefined && el.getAttribute(attrName) !== attrVal) return false;
      rem = rem.slice(attrMatch[0].length);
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
      if (!matchSimplePart(el, parts[parts.length - 1])) return false;
      let cur = el.parentNode;
      for (let i = parts.length - 2; i >= 0; i -= 1) {
        while (cur && cur.tagName && !matchSimplePart(cur, parts[i])) {
          cur = cur.parentNode;
        }
        if (!cur || !cur.tagName) return false;
        cur = cur.parentNode;
      }
      return true;
    });
}

class RichElement extends FakeElement {
  constructor(tagName = 'div') {
    super(tagName);
    this.id = '';
    this.value = '';
    this.type = '';
    this.checked = false;
    this.indeterminate = false;
    this._text = '';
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

  get textContent() {
    if (this.children.length === 0) return this._text;
    return this._text + this.children.map((c) => c.textContent || '').join('');
  }
  set textContent(v) {
    this.children = [];
    this._text = String(v ?? '');
  }

  setAttribute(name, value) {
    super.setAttribute(name, value);
    if (name === 'id') this.id = String(value);
    if (name === 'type') this.type = String(value);
    if (name === 'value' && !this._dirtyVal) this.value = String(value);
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

  append(...nodes) {
    nodes.forEach((n) => {
      if (n && typeof n === 'object') this.appendChild(n);
    });
  }

  replaceChildren(...nodes) {
    this.children = [];
    this._text = '';
    this.append(...nodes);
  }

  before(...nodes) {
    if (!this.parentNode) return;
    nodes.forEach((n) => this.parentNode.insertBefore(n, this));
  }

  replaceWith(node) {
    if (!this.parentNode) return;
    this.parentNode.insertBefore(node, this);
    this.remove();
  }

  matches(selector) {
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

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }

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

function createRichSandbox(extraWin = {}) {
  const doc = new EventTarget();
  const body = new RichElement('body');
  const documentElement = new RichElement('html');
  documentElement.clientWidth = 1440;
  body.parentNode = documentElement;
  documentElement.children.push(body);
  documentElement.parentNode = doc;

  Object.assign(doc, {
    body,
    documentElement,
    activeElement: null,
    createElement: (tag) => {
      const el = new RichElement(tag);
      el.focus = () => { doc.activeElement = el; };
      return el;
    },
    createElementNS: (_ns, tag) => new RichElement(tag),
    createComment: () => new RichElement('#comment'),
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
  const fakeClearTimeout = (id) => {
    timers.delete(id);
  };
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

  class FakeResizeObserver {
    observe() {}
    disconnect() {}
  }

  return {
    doc,
    win,
    timers,
    flushTimers,
    sandbox: {
      window: win,
      document: doc,
      Element: FakeElement,
      HTMLElement: FakeElement,
      HTMLInputElement: FakeElement,
      Document: Object,
      Event,
      CustomEvent,
      AbortController,
      ResizeObserver: FakeResizeObserver,
      MutationObserver: class { observe() {} disconnect() {} },
      URL,
      console,
      setTimeout: fakeSetTimeout,
      clearTimeout: fakeClearTimeout,
    },
  };
}

test('tooltip suppresses fast hover sweeps (<180ms), glides instantly in warm window, and stays synchronous on focusin', () => {
  const coreSrc = fs.readFileSync(path.join(rootDir, 'src/js/00-core.js'), 'utf8');
  const tooltipSrc = fs.readFileSync(path.join(rootDir, 'src/js/07-tooltip.js'), 'utf8');
  const { doc, flushTimers, sandbox } = createRichSandbox();

  const btnA = doc.createElement('button');
  btnA.setAttribute('data-kiln-tooltip', '提示 A');
  btnA.getBoundingClientRect = () => ({ left: 100, top: 100, right: 160, bottom: 132, width: 60, height: 32 });
  const btnB = doc.createElement('button');
  btnB.setAttribute('data-kiln-tooltip', '提示 B');
  btnB.getBoundingClientRect = () => ({ left: 180, top: 100, right: 240, bottom: 132, width: 60, height: 32 });
  doc.body.appendChild(btnA);
  doc.body.appendChild(btnB);

  const api = vm.runInNewContext(`${coreSrc}\n${tooltipSrc}\n({ initAll, destroyScope });`, sandbox);
  api.initAll(doc);

  // 1. Fast hover sweep (mouseenter -> immediate mouseleave before 180ms) must not show tooltip
  const enterA1 = new Event('mouseenter');
  Object.defineProperty(enterA1, 'target', { value: btnA });
  doc.dispatchEvent(enterA1);
  assert.equal(doc.getElementById('kiln-tooltip-layer'), null, 'Cold hover must wait for intent delay');

  const leaveA1 = new Event('mouseleave');
  Object.defineProperty(leaveA1, 'target', { value: btnA });
  doc.dispatchEvent(leaveA1);
  flushTimers(200);
  assert.equal(doc.getElementById('kiln-tooltip-layer'), null, 'Canceled sweep must never mount/flash tooltip');

  // 2. Sustained hover (>=180ms) opens tooltip
  const enterA2 = new Event('mouseenter');
  Object.defineProperty(enterA2, 'target', { value: btnA });
  doc.dispatchEvent(enterA2);
  flushTimers(180);
  const tip = doc.getElementById('kiln-tooltip-layer');
  assert.ok(tip && tip.hidden === false, 'Sustained hover should reveal tooltip');
  assert.equal(tip.textContent, '提示 A');
  assert.equal(tip.classList.contains('is-gliding'), false);

  // 3. Moving to adjacent trigger while warm switches in 0ms with .is-gliding
  const leaveA2 = new Event('mouseleave');
  Object.defineProperty(leaveA2, 'target', { value: btnA });
  doc.dispatchEvent(leaveA2);

  const enterB = new Event('mouseenter');
  Object.defineProperty(enterB, 'target', { value: btnB });
  doc.dispatchEvent(enterB);
  assert.equal(tip.hidden, false, 'Warm hover must switch in 0ms');
  assert.equal(tip.textContent, '提示 B');
  assert.equal(tip.classList.contains('is-gliding'), true, 'Warm switch should enable smooth gliding');

  // 4. Cold keyboard focusin stays 100% synchronous (0ms)
  api.destroyScope(doc.body);
  assert.equal(tip.hidden, true);
  const focusA = new Event('focusin');
  Object.defineProperty(focusA, 'target', { value: btnA });
  doc.dispatchEvent(focusA);
  assert.equal(tip.hidden, false, 'Keyboard focusin must open synchronously in 0ms');
  assert.equal(tip.textContent, '提示 A');
});

test('card tabs mount sliding thumb, table supports drag-swipe + memory tri-state select-all, tag undo restores in-place, and color guard darkens to AA', () => {
  const coreSrc = fs.readFileSync(path.join(rootDir, 'src/js/00-core.js'), 'utf8');
  const toastSrc = fs.readFileSync(path.join(rootDir, 'src/js/01-toast.js'), 'utf8');
  const modalSrc = fs.readFileSync(path.join(rootDir, 'src/js/02-modal.js'), 'utf8');
  const formsSrc = fs.readFileSync(path.join(rootDir, 'src/js/08-forms.js'), 'utf8');
  const patternsSrc = fs.readFileSync(path.join(rootDir, 'src/js/09-patterns.js'), 'utf8');
  const { doc, flushTimers, sandbox } = createRichSandbox();

  // A. Card Tabs
  const cardTabs = doc.createElement('div');
  cardTabs.setAttribute('data-kiln-card-tabs', '');
  const tabsList = doc.createElement('div');
  tabsList.className = 'kiln-card__tabs-list';
  const cTab1 = doc.createElement('button');
  cTab1.className = 'kiln-card__tab is-active';
  cTab1.setAttribute('data-value', 'all');
  cTab1.offsetLeft = 0;
  cTab1.offsetWidth = 72;
  cTab1.offsetHeight = 28;
  const cTab2 = doc.createElement('button');
  cTab2.className = 'kiln-card__tab';
  cTab2.setAttribute('data-value', 'pending');
  cTab2.offsetLeft = 78;
  cTab2.offsetWidth = 84;
  cTab2.offsetHeight = 28;
  tabsList.appendChild(cTab1);
  tabsList.appendChild(cTab2);
  cardTabs.appendChild(tabsList);
  doc.body.appendChild(cardTabs);

  // B. Table Select (4 rows)
  const tableWrap = doc.createElement('section');
  tableWrap.setAttribute('data-kiln-table-select', '');
  const bulkBar = doc.createElement('div');
  bulkBar.setAttribute('data-kiln-bulk-bar', '');
  bulkBar.hidden = true;
  const bulkCount = doc.createElement('span');
  bulkCount.setAttribute('data-kiln-bulk-count', '');
  const bulkClear = doc.createElement('button');
  bulkClear.setAttribute('data-kiln-bulk-clear', '');
  bulkBar.appendChild(bulkCount);
  bulkBar.appendChild(bulkClear);
  const table = doc.createElement('table');
  const thead = doc.createElement('thead');
  const headTr = doc.createElement('tr');
  const headTh = doc.createElement('th');
  headTh.className = 'is-check';
  const master = doc.createElement('input');
  master.setAttribute('type', 'checkbox');
  master.setAttribute('data-kiln-select-all', '');
  headTh.appendChild(master);
  headTr.appendChild(headTh);
  thead.appendChild(headTr);
  const tbody = doc.createElement('tbody');
  const rowChecks = [];
  const rowCells = [];
  for (let i = 0; i < 4; i += 1) {
    const tr = doc.createElement('tr');
    tr.getBoundingClientRect = () => ({ left: 0, top: 200 + i * 40, right: 600, bottom: 240 + i * 40, width: 600, height: 40 });
    const td = doc.createElement('td');
    td.className = 'is-check';
    const chk = doc.createElement('input');
    chk.setAttribute('type', 'checkbox');
    chk.setAttribute('data-kiln-row-check', '');
    chk.value = `r${i + 1}`;
    td.appendChild(chk);
    tr.appendChild(td);
    tbody.appendChild(tr);
    rowChecks.push(chk);
    rowCells.push(td);
  }
  table.appendChild(thead);
  table.appendChild(tbody);
  tableWrap.appendChild(bulkBar);
  tableWrap.appendChild(table);
  doc.body.appendChild(tableWrap);

  // C. Tag Input
  const tagWrap = doc.createElement('div');
  tagWrap.className = 'kiln-tag-input';
  tagWrap.setAttribute('data-kiln-tag-input', '');
  const tagList = doc.createElement('div');
  tagList.className = 'kiln-tag-input__list';
  const tagEntry = doc.createElement('input');
  tagEntry.className = 'kiln-tag-input__entry';
  const tagHidden = doc.createElement('input');
  tagHidden.setAttribute('type', 'hidden');
  tagHidden.setAttribute('data-kiln-tag-value', '');
  tagHidden.value = 'Alpha,Beta,Gamma';
  tagWrap.appendChild(tagList);
  tagWrap.appendChild(tagEntry);
  tagWrap.appendChild(tagHidden);
  doc.body.appendChild(tagWrap);

  // D. Color Input (with bright amber preset + second opt-out color input)
  const colorWrap = doc.createElement('div');
  colorWrap.className = 'kiln-color';
  colorWrap.setAttribute('data-kiln-color', '');
  const swatch = doc.createElement('span');
  swatch.className = 'kiln-color__swatch';
  const nativeColor = doc.createElement('input');
  nativeColor.setAttribute('type', 'color');
  nativeColor.value = '#3b5bdb';
  swatch.appendChild(nativeColor);
  const hexInput = doc.createElement('input');
  hexInput.className = 'kiln-color__hex';
  hexInput.value = '#3b5bdb';
  const amberPreset = doc.createElement('button');
  amberPreset.className = 'kiln-color__preset';
  amberPreset.setAttribute('data-kiln-color-preset', '#f59f00');
  colorWrap.appendChild(swatch);
  colorWrap.appendChild(hexInput);
  colorWrap.appendChild(amberPreset);
  doc.body.appendChild(colorWrap);

  const textColorWrap = doc.createElement('div');
  textColorWrap.className = 'kiln-color';
  textColorWrap.setAttribute('data-kiln-color', '');
  textColorWrap.setAttribute('data-kiln-color-guard', 'off');
  const textHex = doc.createElement('input');
  textHex.className = 'kiln-color__hex';
  textHex.value = '#ffffff';
  textColorWrap.appendChild(textHex);
  doc.body.appendChild(textColorWrap);

  const api = vm.runInNewContext(
    `${coreSrc}\n${toastSrc}\n${modalSrc}\n${formsSrc}\n${patternsSrc}\n({ initAll, destroyScope });`,
    sandbox
  );
  api.initAll(doc);

  // Verify A: Card Tabs sliding pill thumb
  const thumb = tabsList.querySelector('.kiln-card__tabs-thumb');
  assert.ok(thumb, 'Card tabs must mount .kiln-card__tabs-thumb');
  assert.equal(tabsList.classList.contains('has-thumb'), true);
  assert.equal(thumb.style.width, '72px');
  cTab2.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(thumb.style.width, '84px');
  assert.equal(thumb.style.transform, 'translate(78px, 0px)');

  // Verify B: Table drag-swipe check (row 0 -> fast jump to row 2 interpolates row 1!) + memory tri-state cycle
  const pDown = new Event('pointerdown', { bubbles: true });
  pDown.button = 0;
  rowCells[0].dispatchEvent(pDown);
  const pMove = new Event('pointermove', { bubbles: true });
  Object.defineProperty(pMove, 'target', { value: rowCells[2] });
  doc.dispatchEvent(pMove);
  doc.dispatchEvent(new Event('pointerup'));
  flushTimers(10);

  assert.deepEqual(rowChecks.map((c) => c.checked), [true, true, true, false], 'Swipe 0->2 must interpolate 0, 1, 2');
  assert.equal(master.indeterminate, true);
  assert.equal(bulkCount.textContent, '3');

  // Cycle 1: partial -> all
  master.dispatchEvent(new Event('change'));
  assert.deepEqual(rowChecks.map((c) => c.checked), [true, true, true, true]);
  assert.equal(master.checked, true);
  assert.equal(master.indeterminate, false);

  // Cycle 2: all -> none
  master.dispatchEvent(new Event('change'));
  assert.deepEqual(rowChecks.map((c) => c.checked), [false, false, false, false]);
  assert.equal(master.checked, false);
  assert.equal(master.indeterminate, false);

  // Cycle 3: none -> restored partial [true, true, true, false]!
  master.dispatchEvent(new Event('change'));
  assert.deepEqual(rowChecks.map((c) => c.checked), [true, true, true, false], '3rd click must restore remembered partial selection');
  assert.equal(master.indeterminate, true);

  // Bulk clear resets saved partial memory
  bulkClear.dispatchEvent(new Event('click'));
  assert.deepEqual(rowChecks.map((c) => c.checked), [false, false, false, false]);
  master.dispatchEvent(new Event('change'));
  assert.deepEqual(rowChecks.map((c) => c.checked), [true, true, true, true], 'After bulk clear, master selects all directly');

  // Verify C: Tag Input in-place undo slot & instant Backspace
  const betaTag = tagList.children.find((el) => el.dataset.tagVal === 'Beta');
  assert.ok(betaTag, 'Initial Beta tag mounted');
  betaTag.querySelector('.kiln-tag__remove').dispatchEvent(new Event('click'));
  assert.equal(tagHidden.value, 'Alpha,Gamma', 'Hidden input updates immediately on tag remove');
  const undoSlot = tagList.querySelector('[data-kiln-tag-undo]');
  assert.ok(undoSlot, 'Equal-width .kiln-tag-undo slot must appear in-place');
  assert.equal(tagList.children[1], undoSlot, 'Undo slot preserves exact position between Alpha and Gamma');

  // Click undo restores Beta at exact index 1
  undoSlot.dispatchEvent(new Event('click'));
  assert.equal(tagHidden.value, 'Alpha,Beta,Gamma');
  assert.equal(tagList.querySelector('[data-kiln-tag-undo]'), null);
  assert.equal(tagList.children[1].dataset.tagVal, 'Beta');

  // Backspace deletes last tag immediately without undo slot
  const bsEv = new Event('keydown', { cancelable: true });
  bsEv.key = 'Backspace';
  tagEntry.dispatchEvent(bsEv);
  assert.equal(tagHidden.value, 'Alpha,Beta');
  assert.equal(tagList.querySelector('[data-kiln-tag-undo]'), null, 'Keyboard Backspace must stay instant without undo slot');

  // Verify D: Color Input WCAG contrast guard & 1-click darken
  assert.equal(colorWrap.querySelector('.kiln-color__guard'), null, 'AA-compliant #3b5bdb shows no warning');
  assert.equal(textColorWrap.querySelector('.kiln-color__guard'), null, 'data-kiln-color-guard="off" suppresses warning on #ffffff');

  amberPreset.dispatchEvent(new Event('click'));
  const guard = colorWrap.querySelector('.kiln-color__guard');
  assert.ok(guard && guard.hidden === false, 'Low-contrast #f59f00 must display contrast guard');
  assert.match(guard.textContent, /2\.1:1/);

  let fixedColor = '';
  colorWrap.addEventListener('kiln:color-change', (e) => { fixedColor = e.detail.value; });
  guard.querySelector('.kiln-color__fix').dispatchEvent(new Event('click'));
  assert.match(fixedColor, /^#[0-9a-f]{6}$/);
  assert.notEqual(fixedColor, '#f59f00');
  assert.equal(hexInput.value, fixedColor);
  assert.equal(guard.hidden, true, 'Darkened color meets WCAG AA so warning hides immediately');

  // Cleanup check
  api.destroyScope(cardTabs);
  assert.equal(tabsList.querySelector('.kiln-card__tabs-thumb'), null);
});

test('date range picker supports presets, reversed-click auto-swap, Escape coordination inside modal, clear, and destroyScope', () => {
  const coreSrc = fs.readFileSync(path.join(rootDir, 'src/js/00-core.js'), 'utf8');
  const modalSrc = fs.readFileSync(path.join(rootDir, 'src/js/02-modal.js'), 'utf8');
  const dateRangeSrc = fs.readFileSync(path.join(rootDir, 'src/js/12-date-range.js'), 'utf8');
  const { doc, flushTimers, sandbox } = createRichSandbox();

  const modal = doc.createElement('div');
  modal.id = 'dr-modal';
  modal.className = 'kiln-modal';
  const picker = doc.createElement('div');
  picker.className = 'kiln-date-range';
  picker.setAttribute('data-kiln-date-range', '');
  picker.setAttribute('data-today', '2026-12-21');
  const startIn = doc.createElement('input');
  startIn.setAttribute('type', 'hidden');
  startIn.setAttribute('data-kiln-date-start', '');
  const endIn = doc.createElement('input');
  endIn.setAttribute('type', 'hidden');
  endIn.setAttribute('data-kiln-date-end', '');
  picker.appendChild(startIn);
  picker.appendChild(endIn);
  modal.appendChild(picker);
  doc.body.appendChild(modal);

  const api = vm.runInNewContext(`${coreSrc}\n${modalSrc}\n${dateRangeSrc}\n({ initAll, destroyScope, overlayEngine });`, sandbox);
  api.initAll(doc);
  api.overlayEngine.modal.open(modal);

  const trigger = picker.querySelector('.kiln-date-range__trigger');
  const clearBtn = picker.querySelector('.kiln-date-range__clear');
  const panel = doc.querySelector('.kiln-date-range__panel');
  assert.ok(trigger && clearBtn && panel, 'Date range trigger, clear button, and portal panel must mount');
  assert.equal(panel.hidden, true);

  const events = [];
  picker.addEventListener('kiln:date-range-change', (e) => events.push(e.detail));

  // 1. Open & pick "近 7 天" preset
  trigger.dispatchEvent(new Event('click'));
  assert.equal(panel.hidden, false);
  const preset7d = panel.querySelector('[data-preset="7d"]');
  assert.ok(preset7d);
  preset7d.dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(200);

  assert.equal(startIn.value, '2026-12-15');
  assert.equal(endIn.value, '2026-12-21');
  assert.equal(events.at(-1)?.days, 7);
  assert.equal(picker.querySelector('.kiln-date-range__badge').textContent, '7 天');
  assert.equal(clearBtn.hidden, false);
  assert.equal(panel.hidden, true);

  // 2. Re-open & click reversed dates (Dec 20 then Dec 10) -> auto-swap!
  trigger.dispatchEvent(new Event('click'));
  assert.equal(panel.hidden, false);
  const day20 = panel.querySelector('[data-date="2026-12-20"]');
  const day10 = panel.querySelector('[data-date="2026-12-10"]');
  day20.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(panel.hidden, false, 'First click selects draftStart and keeps panel open');
  day10.dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(200);

  assert.equal(startIn.value, '2026-12-10');
  assert.equal(endIn.value, '2026-12-20');
  assert.equal(events.at(-1)?.days, 11);
  assert.equal(panel.hidden, true);

  // 3. Escape while panel open inside modal closes ONLY date range panel, keeping modal open
  trigger.dispatchEvent(new Event('click'));
  assert.equal(panel.hidden, false);
  const esc = new Event('keydown', { bubbles: true, cancelable: true });
  esc.key = 'Escape';
  doc.dispatchEvent(esc);
  flushTimers(200);
  assert.equal(panel.hidden, true, 'First Escape closes date range panel');
  assert.equal(api.overlayEngine.modal.getActive(), modal, 'Modal must remain open');

  // 4. Inline clear resets range
  clearBtn.dispatchEvent(new Event('click'));
  assert.equal(startIn.value, '');
  assert.equal(endIn.value, '');
  assert.equal(events.at(-1)?.days, 0);
  assert.equal(clearBtn.hidden, true);

  // 5. destroyScope cleans up portal panel & trigger
  api.destroyScope(modal);
  assert.equal(doc.querySelector('.kiln-date-range__panel'), null);
  assert.equal(picker.querySelector('.kiln-date-range__trigger'), null);
});

test('Combobox inside <label> prevents native select activation and Confirm defaults warning/danger triangle-alert icon', async () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;

  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    }
    if (text) el.textContent = text;
    return el;
  };

  const root = mk('div', { class: 'kiln-admin' });
  doc.body.appendChild(root);

  const staticSvg = mk('svg', { class: 'kiln-icon' });
  staticSvg.appendChild(mk('use', { href: './dist/icons/kiln-ui.svg#check' }));
  root.appendChild(staticSvg);

  const fieldLabel = mk('label', { class: 'kiln-field' });
  fieldLabel.appendChild(mk('span', { class: 'kiln-label' }, '快递方案'));
  const select = mk('select', { class: 'kiln-select', 'data-kiln-combobox': '' });
  const opt1 = mk('option', { value: 'sf', selected: '' }, '顺丰标准快运');
  opt1.value = 'sf';
  opt1.selected = true;
  const opt2 = mk('option', { value: 'land' }, '普通陆运包邮');
  opt2.value = 'land';
  select.options = [opt1, opt2];
  select.selectedOptions = [opt1];
  select.appendChild(opt1);
  select.appendChild(opt2);
  fieldLabel.appendChild(select);
  root.appendChild(fieldLabel);

  api.init(root);

  const trigger = fieldLabel.querySelector('.kiln-combobox__trigger');
  assert.ok(trigger, 'Combobox trigger must mount inside wrapping label');

  const triggerClick = new Event('click', { bubbles: true, cancelable: true });
  trigger.dispatchEvent(triggerClick);
  assert.equal(triggerClick.defaultPrevented, true, 'Trigger click inside <label> must preventDefault native select activation');
  assert.equal(trigger.getAttribute('aria-expanded'), 'true', 'Custom Combobox menu must open');

  // Pre-mount #kiln-confirm-dialog structure (since RichElement does not parse innerHTML)
  const preModal = mk('div', { class: 'kiln-modal kiln-confirm', id: 'kiln-confirm-dialog', 'data-kiln-modal': '', 'aria-hidden': 'true' });
  const preDialog = mk('div', { class: 'kiln-modal__dialog', role: 'alertdialog' });
  const preTitle = mk('h2', { 'data-confirm-title': '' });
  const preBody = mk('div', { 'data-confirm-body': '' });
  const preIcon = mk('span', { class: 'kiln-confirm__icon', 'data-confirm-icon': '' });
  preIcon.hidden = true;
  const preSvg = mk('svg', { class: 'kiln-icon' });
  const preUse = mk('use', { href: '' });
  preSvg.appendChild(preUse);
  preIcon.appendChild(preSvg);
  const preSubmit = mk('button', { 'data-confirm-submit': '' });
  const preCancel = mk('button', { 'data-confirm-cancel': '' });
  preDialog.append(preIcon, preTitle, preBody, preCancel, preSubmit);
  preModal.appendChild(preDialog);
  root.appendChild(preModal);

  const confirmPromise = api.confirm({ title: '永久重置站点数据?', body: '此操作不可撤销。', danger: true });
  assert.equal(preIcon.hidden, false, 'Danger confirm must show default triangle-alert icon');
  assert.equal(preUse.getAttribute('href'), './dist/icons/kiln-ui.svg#triangle-alert');
  api.modal.close();
  await confirmPromise;
});

test('Command palette opens, filters groups/empty state, selects via Enter, and closes via Escape', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    if (text) el.textContent = text;
    return el;
  };

  const opener = mk('button', { type: 'button', 'data-kiln-command-open': 'cmd-demo' }, 'Open');
  const root = mk('div', { class: 'kiln-admin' });
  const panel = mk('div', { class: 'kiln-command', id: 'cmd-demo', 'data-kiln-command': 'default', 'aria-hidden': 'true' });
  panel.hidden = true;
  const input = mk('input', { type: 'search', class: 'kiln-command__input', 'data-kiln-command-input': '' });
  const grpA = mk('div', { class: 'kiln-command__group' });
  const itemA1 = mk('button', { type: 'button', class: 'kiln-command__item', 'data-value': 'orders', 'data-keywords': 'order 订单' }, '订单管理');
  grpA.appendChild(itemA1);
  const grpB = mk('div', { class: 'kiln-command__group' });
  const itemB1 = mk('button', { type: 'button', class: 'kiln-command__item', 'data-value': 'cache', 'data-keywords': 'flush 缓存' }, '刷新缓存');
  grpB.appendChild(itemB1);
  const empty = mk('div', { class: 'kiln-command__empty' }, '空');
  empty.hidden = true;

  panel.append(input, grpA, grpB, empty);
  root.append(opener, panel);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  let selected = null;
  panel.addEventListener('kiln:command-select', (e) => { selected = e.detail?.value; });

  assert.equal(api.command.open('cmd-demo', opener), true);
  assert.equal(panel.hidden, false);
  assert.equal(panel.getAttribute('aria-hidden'), 'false');

  const fireKey = (target, key) => {
    const ev = new Event('keydown', { bubbles: true, cancelable: true });
    Object.assign(ev, { key, metaKey: false, ctrlKey: false, isComposing: false });
    target.dispatchEvent(ev);
  };

  input.value = '缓存';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(itemA1.hidden, true);
  assert.equal(grpA.hidden, true);
  assert.equal(itemB1.hidden, false);
  assert.equal(empty.hidden, true);

  input.value = 'zzzz-not-found';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(grpA.hidden, true);
  assert.equal(grpB.hidden, true);
  assert.equal(empty.hidden, false);

  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  fireKey(doc, 'ArrowDown');
  fireKey(doc, 'Enter');
  assert.equal(selected, 'cache');
  assert.equal(panel.hidden, true);

  api.command.open('cmd-demo', opener);
  let focused = false;
  opener.focus = () => { focused = true; };
  fireKey(doc, 'Escape');
  assert.equal(panel.hidden, true);
  assert.equal(focused, true);
});

